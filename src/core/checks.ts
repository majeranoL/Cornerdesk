// Checks from your fixes: a mistake you pointed out becomes something every later ticket has to pass, with no AI in it.
// A test is a file in the project. A words check only counts words in a ticket's changes, so it runs nothing and works
// in every project. Either one has to catch the old version and let the fix through before you are asked to keep it.
import { randomUUID } from "node:crypto";
import { existsSync } from "node:fs";
import { rm } from "node:fs/promises";
import { join } from "node:path";
import { z } from "zod";
import { alike, mayLearn } from "./aboutyou.js";
import { inTurn, readShared, writeAtomic } from "./files.js";
import { git } from "./git.js";
import { linkDependencies, unlinkFolders } from "./packages.js";
import { type CommandResult, prepareCopy, runCommand, type TestSuite } from "./qa.js";
import type { Finding } from "./schemas.js";
import { localDir, STATE_DIR } from "./store.js";

/** It goes into a command line, so only plain names: no spaces, no way up, and nothing that reads as an option. */
const TestPath = z.string().max(200).regex(/^(?!.*(?:^|\/)\.\.?(?:\/|$))[\w@][\w@.-]*(?:\/[\w@.][\w@.-]*)*$/);
const Idea = z.discriminatedUnion("kind", [
  z.object({ kind: z.literal("test"), say: z.string(), test: TestPath }),
  /** words: null when the files themselves are off limits. */
  z.object({ kind: z.literal("words"), say: z.string(), files: z.string(), words: z.string().nullable() }),
]);
export type Idea = z.infer<typeof Idea>;
const More = z.object({ id: z.string(), ticket: z.string().nullable(), run: z.string(), at: z.string(), /** What it found in the old version. */ saw: z.string() });
const Check = z.intersection(Idea, More);
export type Check = z.infer<typeof Check>;
const LogLine = z.object({ at: z.string(), check: z.string(), run: z.string(), what: z.enum(["kept", "caught", "alarm"]) });
const Saved = z.object({
  checks: z.array(Check).default([]),
  /** Proven, and waiting for your Keep. */
  waiting: z.array(Check).default([]),
  /** Tests of checks you took out. They leave with the next ticket. */
  gone: z.array(TestPath).default([]),
  log: z.array(LogLine).default([]),
});
type Saved = z.infer<typeof Saved>;

export const MAX_CHECKS = 20;
const MAX_WAITING = 5, MAX_LOG = 1000, MAX_SAY = 160, MAX_WORDS = 100;
/** After this many tickets you kept past the same check, it is likely wrong. */
const WRONG = 2;

// ---- What an AI offers ------------------------------------------------------------------------

const TEST_MARK = /^test:\s*/i, WORDS_MARK = /^never:\s*/i;

/** Goes only with a fix you asked for, after the line that asks for a rule. */
export function checkAsk(tests: boolean): string {
  return [
    "If a check without an AI could have caught this mistake, add one too. Leave it out for taste, looks and wording, which is usual.",
    ...(tests
      ? ['- The app did something wrong: write one small test in a new test file of its own, beside the other tests, that fails without your fix. Add to lessons "Test: <path of that file> | <what it guards, at most 12 plain words>".']
      : []),
    `- ${tests ? "Otherwise, words" : "Words"} that don't belong in the code, or a file to leave alone: add to lessons "Never: <file ending like .tsx, or a path> | <the exact words, or - when the file itself is off limits> | <what to do instead, at most 12 plain words>".`,
  ].join("\n");
}

/** Takes the checks an AI offered out of its lessons. A line in the wrong shape is dropped. */
export function takeIdeas(lessons: readonly string[]): { lessons: string[]; ideas: Idea[] } {
  const rest: string[] = [], ideas: Idea[] = [];
  for (const line of lessons.map((l) => l.trim())) {
    const test = TEST_MARK.test(line);
    if (!test && !WORDS_MARK.test(line)) {
      rest.push(line);
      continue;
    }
    const parts = line.replace(test ? TEST_MARK : WORDS_MARK, "").split(" | ").map((p) => p.trim());
    const say = parts.at(-1)!.replace(/\s+/g, " ").slice(0, MAX_SAY);
    const plain = (t: string) => t.replace(/^`([^`]*)`$/, "$1"), files = plain(parts[0]!).replace(/\\/g, "/").replace(/^\.\//, ""), words = plain(parts.slice(1, -1).join(" | "));
    if (parts.length < (test ? 2 : 3) || !say || !mayLearn(line)) continue;
    const idea = Idea.safeParse(test ? { kind: "test", say, test: files } : { kind: "words", say, files: files.replace(/^(\*\*\/)?\*(?=\.)/, ""), words: words === "-" ? null : words });
    if (!idea.success) continue;
    // Two letters are in everything, and an ending with no words would close off half the project.
    if (idea.data.kind === "words" && (!idea.data.files || (idea.data.words === null ? /^\.\w+$/.test(idea.data.files) : idea.data.words.length < 3 || idea.data.words.length > MAX_WORDS))) continue;
    ideas.push(idea.data);
  }
  return { lessons: rest, ideas };
}

// ---- Words ------------------------------------------------------------------------------------

/** One changed file: its lines that came and went. */
interface FileChange {
  file: string;
  added: Array<{ line: number; text: string }>;
  gone: string[];
}

/** What changed between two versions, line by line. A file that moved counts as gone from one place and new in the other. */
async function changes(repo: string, from: string, to: string): Promise<FileChange[]> {
  const opts = ["--no-renames", "--no-ext-diff", "--no-textconv", "--no-color"];
  const names = (await git(repo, ["diff", "--name-only", "-z", ...opts, from, to])).split("\0").filter(Boolean);
  const out = new Map(names.map((file) => [file, { file, added: [], gone: [] } as FileChange]));
  const text = await git(repo, ["-c", "core.quotepath=off", "diff", "-U0", "--src-prefix=a/", "--dst-prefix=b/", ...opts, from, to]);
  let now: FileChange | undefined, old = "", minus = 0, plus = 0, line = 0;
  for (const l of text.split("\n")) {
    if (minus && l.startsWith("-")) minus--, now?.gone.push(l.slice(1));
    else if (plus && l.startsWith("+")) plus--, now?.added.push({ line: line++, text: l.slice(1) });
    else if (l.startsWith("--- ")) old = l.slice(6).replace(/\t$/, "");
    else if (l.startsWith("+++ ")) now = out.get(l === "+++ /dev/null" ? old : l.slice(6).replace(/\t$/, ""));
    else {
      const at = /^@@ -\d+(?:,(\d+))? \+(\d+)(?:,(\d+))? @@/.exec(l);
      if (at) (minus = Number(at[1] ?? 1)), (line = Number(at[2])), (plus = Number(at[3] ?? 1));
    }
  }
  return [...out.values()];
}

/** .tsx: every file with that ending. src/old/: all in that folder. Anything else: that file, or one with that name in any folder. */
function covers(files: string, file: string): boolean {
  return file === files || (files.endsWith("/") ? file.startsWith(files) : file.endsWith(files.startsWith(".") ? files : `/${files}`));
}

const count = (text: string, words: string) => text.split(words).length - 1;

/** Where the changes break a words check, or null. Only more of the words than before counts, so old code never stops a ticket. */
function broken(c: Extract<Idea, { kind: "words" }>, all: readonly FileChange[]): string | null {
  const its = all.filter((f) => covers(c.files, f.file)), words = c.words;
  if (words === null) return its[0]?.file ?? null;
  const more = its.reduce((n, f) => n + f.added.reduce((m, l) => m + count(l.text, words), 0) - f.gone.reduce((m, l) => m + count(l, words), 0), 0);
  if (more <= 0) return null;
  const f = its.find((x) => x.added.some((l) => l.text.includes(words)))!;
  return `${words} in ${f.file}, line ${f.added.find((l) => l.text.includes(words))!.line}`;
}

// ---- Proof ------------------------------------------------------------------------------------

/** The command that runs one test file, or the whole suite's where the tool's way to pick a file isn't known. */
export function oneTest(suites: readonly TestSuite[], file: string): TestSuite | null {
  const s = [...suites].sort((a, b) => b.dir.length - a.dir.length).find((x) => !x.dir || file.startsWith(`${x.dir}/`));
  if (!s) return null;
  const at = s.dir ? file.slice(s.dir.length + 1) : file;
  const pick = /^npm (?:run )?test$|^npm t$/.test(s.command) ? `${s.command} -- ${at}` : /^(?:pnpm|yarn|bun) (?:run )?test$|^(?:npx )?(?:vitest(?: run)?|jest)$|^(?:python -m )?pytest(?: -q)?$/.test(s.command) ? `${s.command} ${at}` : s.command;
  return { dir: s.dir, command: pick };
}

/** The line that says why a test failed, for you to judge. */
export function whyFailed(output: string): string {
  const lines = output.split("\n").map((l) => l.trim()).filter(Boolean);
  // Jest puts what it wanted and what it got on two lines.
  const got = lines.find((l) => /^Received\b/.test(l)), wanted = lines.find((l) => /^Expected\b/.test(l));
  if (got && wanted) return `${wanted}, ${got.replace(/^R/, "r")}`.slice(0, 200);
  return (lines.find((l) => /^(?:\w*Error|Expected|expected|assert|E\s)\b/.test(l)) ?? lines.find((l) => /error|fail/i.test(l)) ?? "It failed.").slice(0, 200);
}

const PROOF_MS = 5 * 60_000;

/**
 * Runs a new test on the fix and on the version before it, in a copy that is thrown away, never in the ticket's own.
 * It has to pass on the first and fail on the second. Answers with why it failed there, or null when it proves nothing.
 */
async function proveTest(o: { repo: string; run: string; base: string; before: string; now: string; test: string; suites: readonly TestSuite[]; signal?: AbortSignal }): Promise<string | null> {
  const has = (tree: string) => git(o.repo, ["cat-file", "-e", `${tree}:${o.test}`]).then(() => true, () => false);
  const suite = oneTest(o.suites, o.test);
  // One in a file that was there already can't be told apart from the tests beside it, or taken out alone.
  if (!suite || !(await has(o.now)) || (await has(o.before)) || (await has(o.base))) return null;
  const copy = join(o.repo, STATE_DIR, "worktrees", `${o.run}--check`);
  const drop = async () => {
    // A link that stays would lead git into your own packages, so then the folder stays too.
    if (existsSync(copy) && !(await unlinkFolders(copy).then(() => true, () => false))) return;
    await git(o.repo, ["worktree", "remove", "--force", copy]).catch(() => rm(copy, { recursive: true, force: true }));
    await git(o.repo, ["worktree", "prune"]).catch(() => undefined);
  };
  const put = (tree: string) => git(copy, ["read-tree", "--reset", "-u", tree]);
  const run = async (): Promise<CommandResult> => {
    await prepareCopy(copy, o.signal).catch(() => null);
    return runCommand(suite.command, join(copy, suite.dir), PROOF_MS, {}, o.signal);
  };
  await drop();
  try {
    await git(o.repo, ["worktree", "add", "--detach", copy, o.base]);
    await put(o.now);
    await linkDependencies(copy, o.repo).catch(() => false);
    if (!(await run()).passed) return null;
    await put(o.before);
    // git won't write through a link an AI made, so the test lands in the copy or nowhere.
    await git(copy, ["checkout", o.now, "--", o.test]);
    const old = await run();
    return old.passed || old.missing || old.timedOut || o.signal?.aborted ? null : whyFailed(old.output);
  } finally {
    await drop();
  }
}

// ---- What is saved ----------------------------------------------------------------------------

/** A kept check that a ticket's changes don't pass. changed: the ticket changes or deletes a kept test. */
export interface Hit {
  id: string;
  say: string;
  where: string;
  changed?: boolean;
}

/** Hits as findings, for whoever builds. They say what to do instead, since that is all the builder needs. */
export const hitFindings = (hits: readonly Hit[]): Finding[] => hits.map((h) => ({ severity: "blocking", file: null, note: `${h.say} (${h.where})` }));

export class CheckBook {
  constructor(private readonly repo: string) {}

  private get file(): string {
    return join(this.repo, STATE_DIR, "local", "checks.json");
  }

  async all(): Promise<Saved> {
    try {
      return Saved.parse(JSON.parse(await readShared(this.file)));
    } catch {
      return Saved.parse({}); // none yet, or not a file of ours
    }
  }

  private change<T>(edit: (s: Saved) => T): Promise<T> {
    return inTurn(this.file, async () => {
      const s = await this.all(), out = edit(s);
      s.log = s.log.slice(-MAX_LOG);
      await localDir(this.repo);
      await writeAtomic(this.file, JSON.stringify(s, null, 1) + "\n");
      return out;
    });
  }

  /** Tries what an AI offered on the version you sent back and on the fix, and offers you what catches the first and passes the second. */
  async prove(ideas: readonly Idea[], o: { run: string; ticket: string | null; base: string; before: string; now: string; suites: readonly TestSuite[]; signal?: AbortSignal }): Promise<void> {
    const [was, is] = await Promise.all([changes(this.repo, o.base, o.before), changes(this.repo, o.base, o.now)]);
    for (const idea of ideas) {
      const { checks, waiting } = await this.all(), twin = (c: Check) => (idea.kind === "words" ? c.kind === "words" && c.files === idea.files && c.words === idea.words : c.kind === "test" && (c.test === idea.test || alike(c.say, idea.say)));
      if (waiting.length >= MAX_WAITING || [...checks, ...waiting].some(twin)) continue;
      const saw = idea.kind === "test" ? await proveTest({ ...o, repo: this.repo, test: idea.test }).catch(() => null) : broken(idea, is) ? null : broken(idea, was);
      if (saw) await this.change((s) => void s.waiting.push({ ...idea, id: randomUUID(), ticket: o.ticket, run: o.run, at: new Date().toISOString(), saw }));
    }
  }

  async keep(id: string): Promise<void> {
    await this.change((s) => {
      const c = s.waiting.find((x) => x.id === id);
      if (!c) throw new Error("That check isn't waiting any more.");
      if (s.checks.length >= MAX_CHECKS) throw new Error(`This project has ${MAX_CHECKS} checks. Take one out on the Memory page first.`);
      s.waiting = s.waiting.filter((x) => x !== c);
      s.checks.push(c);
      s.log.push({ at: new Date().toISOString(), check: c.id, run: c.run, what: "kept" });
    });
  }

  /** You don't want it, or it turned out wrong. Its test goes out of the ticket at hand, and out of the project with the next one. */
  async drop(id: string, during?: string): Promise<Check> {
    return this.change((s) => {
      const c = [...s.checks, ...s.waiting].find((x) => x.id === id);
      if (!c) throw new Error("That check is gone already.");
      s.checks = s.checks.filter((x) => x !== c);
      s.waiting = s.waiting.filter((x) => x !== c);
      if (c.kind === "test" && !s.gone.includes(c.test)) s.gone.push(c.test);
      if (during) s.log.push({ at: new Date().toISOString(), check: c.id, run: during, what: "alarm" });
      return c;
    });
  }

  /** Takes the tests of checks you removed out of a ticket's copy, so they leave the project when you keep it. */
  async clear(copy: string, base: string): Promise<void> {
    const { gone } = await this.all();
    if (!gone.length) return;
    // git, since it won't delete through a link.
    for (const f of gone) await git(copy, ["rm", "-q", "-f", "--ignore-unmatch", "--", f]).catch(() => undefined);
    const left = await Promise.all(gone.map((f) => git(this.repo, ["cat-file", "-e", `${base}:${f}`]).then(() => true, () => false)));
    if (left.includes(false)) await this.change((s) => void (s.gone = s.gone.filter((f) => left[gone.indexOf(f)] !== false)));
  }

  /** Which kept checks a ticket's changes break. A test is run with the project's own, so here it only counts when it was changed. */
  async hits(base: string, now: string): Promise<Hit[]> {
    const { checks } = await this.all();
    if (!checks.length) return [];
    const all = await changes(this.repo, base, now), out: Hit[] = [];
    for (const c of checks) {
      if (c.kind === "words") {
        const where = broken(c, all);
        if (where) out.push({ id: c.id, say: c.say, where });
      } else if (all.some((f) => f.file === c.test) && (await git(this.repo, ["cat-file", "-e", `${base}:${c.test}`]).then(() => true, () => false))) out.push({ id: c.id, say: c.say, where: c.test, changed: true });
    }
    return out;
  }

  /** The kept tests that a failed run names. */
  async failed(output: string): Promise<Hit[]> {
    const { checks } = await this.all();
    return checks.flatMap((c) => (c.kind === "test" && output.replace(/\\/g, "/").includes(c.test.split("/").pop()!) ? [{ id: c.id, say: c.say, where: c.test }] : []));
  }

  /** Once for each check and ticket. */
  async note(what: "caught" | "alarm", hits: readonly Pick<Hit, "id">[], run: string): Promise<void> {
    if (!hits.length) return;
    await this.change((s) => {
      for (const h of hits) if (!s.log.some((l) => l.what === what && l.check === h.id && l.run === run)) s.log.push({ at: new Date().toISOString(), check: h.id, run, what });
    });
  }

  /** For the Memory page and Results. One you kept the ticket past was no real mistake, so it counts as a false alarm only. */
  async view() {
    const { checks, waiting, log } = await this.all();
    const alarm = (l: z.infer<typeof LogLine>) => log.some((a) => a.what === "alarm" && a.check === l.check && a.run === l.run);
    const n = (id: string | null) => {
      const its = log.filter((l) => id === null || l.check === id);
      return { caught: its.filter((l) => l.what === "caught" && !alarm(l)).length, alarms: its.filter((l) => l.what === "alarm").length };
    };
    return {
      list: checks.map((c) => ({ ...c, ...n(c.id), wrong: n(c.id).alarms >= WRONG })),
      waiting,
      counts: { kept: log.filter((l) => l.what === "kept").length, ...n(null) },
    };
  }
}

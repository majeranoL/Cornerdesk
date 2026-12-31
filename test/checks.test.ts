import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, symlinkSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import type { StepRequest } from "../src/adapters/types.js";
import { initCommand } from "../src/cli/commands.js";
import { CheckBook, checkAsk, oneTest, takeIdeas, whyFailed } from "../src/core/checks.js";
import { Recipe, loadRecipe, RECIPE_FILE, recipeToYaml } from "../src/core/recipe.js";
import { Runner } from "../src/core/runner.js";
import { startApp, type AppServer } from "../src/desktop/server.js";
import { appWindow } from "./app-window.js";
import { FakeAgent, ok, review, tempDir, tempGitRepo, work } from "./helpers.js";

let app: AppServer | undefined;
afterEach(async () => {
  await app?.close();
  app = undefined;
});

const put = (dir: string, files: Record<string, string | null>) => {
  for (const [f, text] of Object.entries(files)) {
    if (text === null) execFileSync("git", ["rm", "-q", "-f", "--", f], { cwd: dir });
    else mkdirSync(dirname(join(dir, f)), { recursive: true }), writeFileSync(join(dir, f), text);
  }
};
const commit = (dir: string, msg = "more") => execFileSync("git", ["-c", "user.name=T", "-c", "user.email=t@example.com", "commit", "-qam", msg], { cwd: dir });
/** A project whose tests are Node's own, so nothing has to be installed. */
function shop(): string {
  const dir = tempGitRepo();
  put(dir, { "package.json": JSON.stringify({ name: "shop", scripts: { test: "node --test" } }), "src/total.js": "exports.total = (n) => n;\n", "src/old.js": "alert('old');\n", "test/total.test.js": 'require("node:test")("total", () => {});\n' });
  execFileSync("git", ["add", "-A"], { cwd: dir });
  commit(dir);
  return dir;
}

const BAD = "exports.total = (n, off = 0) => n;\n", GOOD = "exports.total = (n, off = 0) => n - off;\n";
const GUARD = 'const { total } = require("../src/total.js");\nrequire("node:test")("discount", () => require("node:assert").equal(total(10, 3), 7));\n';
const SAY = "A discount comes off the total";
const TEST_LINE = `Test: test/discount.test.js | ${SAY}`;
const WORDS_LINE = "Never: .js | alert( | Show a message on the page instead of a pop-up";

type Turn = { files?: Record<string, string | null>; lessons?: string[] };
const TEAM = { members: [{ name: "Mia", title: "Project manager", agent: "claude", roles: ["plan", "answer", "code"] }] };
const one = Recipe.parse({ team: TEAM, pm: { on: true, qa: false }, saving: { on: true, oneSession: true, lightStart: true } });
/** One agent that does these turns, on a project. */
function office(dir: string, turns: Turn[]) {
  const claude = new FakeAgent("claude");
  for (const t of turns) claude.then((req) => (put(req.cwd, t.files ?? {}), ok({ outcome: "done", size: "small", why: "", touches: [], plan: "", questions: [], estimateTokens: 0, summary: "Done.", filesChanged: [], decisions: [], lessons: t.lessons ?? [] }, { sessionId: "one" })));
  const runner = new Runner({ repoDir: dir, adapters: { claude, codex: new FakeAgent("codex") }, retryWaitsMs: [0, 0] });
  return { claude, start: (task = "T-1 · Discounts") => runner.start(task, one, { pm: { size: null } }), more: (id: string, more = "the discount isn't taken off") => runner.resume(id, { more }), go: (id: string) => runner.resume(id, { approve: true }) };
}
const book = (dir: string) => new CheckBook(dir);
/** A project with one check kept, from a fix. */
async function kept(line: string, before: Record<string, string>, after: Record<string, string>) {
  const dir = shop(), o = office(dir, [{ files: before }, { files: after, lessons: [line] }]);
  const run = await o.more((await o.start()).id);
  const [c] = (await book(dir).all()).waiting;
  await book(dir).keep(c!.id);
  return { dir, check: c!, run };
}

describe("what an AI offers", () => {
  it("is a test, or words that don't belong, and leaves the other lessons alone", () => {
    expect(takeIdeas(["The tests need Node 22", TEST_LINE, "Never: `*.tsx` | `a | b` | Use c", "Never: package.json | - | Leave the packages alone"])).toEqual({
      lessons: ["The tests need Node 22"],
      ideas: [
        { kind: "test", test: "test/discount.test.js", say: SAY },
        { kind: "words", files: ".tsx", words: "a | b", say: "Use c" },
        { kind: "words", files: "package.json", words: null, say: "Leave the packages alone" },
      ],
    });
  });

  it("is dropped when it could run something, leave the project, stop everything or hold a secret", () => {
    for (const bad of ["Test: a.test.js; rm -rf x | say", "Test: ../a.test.js | say", "Test: a/../../b.js | say", "Test: /etc/a.js | say", "Test: --config=x | say", "Test: a/-x.js | say", "Test: $(x).js | say", "Test: a b.js | say", "Test: a.js", "Never: .ts | - | No code", "Never: .ts | a | Too short", "Never: .ts | foo(", `Never: .ts | foo( | Use key sk-ant-${"x".repeat(30)}`]) expect([bad, takeIdeas([bad]).ideas]).toEqual([bad, []]);
  });

  it("runs only its own file where the tool can", () => {
    expect(oneTest([{ dir: "", command: "npm test" }], "test/a.test.js")).toEqual({ dir: "", command: "npm test -- test/a.test.js" });
    expect(oneTest([{ dir: "back", command: "pnpm test" }, { dir: "front", command: "npm test" }], "front/a.test.ts")).toEqual({ dir: "front", command: "npm test -- a.test.ts" });
    expect(oneTest([{ dir: "", command: "make test" }], "a.test.js")).toEqual({ dir: "", command: "make test" });
    expect(oneTest([{ dir: "back", command: "npm test" }], "front/a.test.ts")).toBeNull();
  });
});

describe("why the old version failed", () => {
  it("keeps what was wanted and what came, the way Jest prints them", () => {
    expect(whyFailed("FAIL a.spec.ts\n\n    Expected: false\n    Received: true\n")).toBe("Expected: false, received: true");
    expect(whyFailed("x\nAssertionError: expected 10 to be 7\n")).toBe("AssertionError: expected 10 to be 7");
  });
});

describe("a check from your fix", () => {
  it("is asked for only with the fix, and a test only where the project has tests", async () => {
    const dir = shop(), o = office(dir, [{ files: { "src/total.js": BAD } }, { files: { "src/total.js": GOOD } }]);
    await o.more((await o.start()).id);
    expect(o.claude.calls.map((c) => c.prompt.includes(checkAsk(true)))).toEqual([false, true]);
    const bare = tempGitRepo(), b = office(bare, [{ files: { "a.js": "1\n" } }, { files: { "a.js": "2\n" } }]);
    await b.more((await b.start()).id);
    expect(b.claude.calls[1]!.prompt).toContain(checkAsk(false));
  });

  it("is offered when its test fails on the old version and passes on the fix, and waits for you", async () => {
    const dir = shop(), o = office(dir, [{ files: { "src/total.js": BAD } }, { files: { "src/total.js": GOOD, "test/discount.test.js": GUARD }, lessons: [TEST_LINE] }]);
    const run = await o.more((await o.start()).id);
    expect(run.status).toBe("done");
    const { waiting, checks } = await book(dir).all();
    expect(waiting).toMatchObject([{ kind: "test", test: "test/discount.test.js", say: SAY, ticket: "T-1" }]);
    expect(waiting[0]!.saw).toMatch(/10|7|Expected|Assertion/);
    expect(checks).toEqual([]);
    // The ticket's own copy was never touched, and the throwaway one is gone.
    expect(readFileSync(join(run.worktree!.path, "src/total.js"), "utf8")).toBe(GOOD);
    expect(execFileSync("git", ["worktree", "list"], { cwd: dir, encoding: "utf8" })).not.toContain("--check");
    expect(readFileSync(join(dir, ".ai-connectors", "brain", "AI Office", "Memory", "Lessons.md"), { encoding: "utf8", flag: "a+" })).not.toContain("Test:");
  });

  it("isn't offered when its test passes on the old version, fails on the fix, or isn't there", async () => {
    for (const [files, path] of [[{ "test/discount.test.js": 'require("node:test")("x", () => {});\n' }, "test/discount.test.js"], [{}, "test/nowhere.test.js"], [{ "test/total.test.js": GUARD }, "test/total.test.js"]] as Array<[Record<string, string>, string]>) {
      const dir = shop(), o = office(dir, [{ files: { "src/total.js": BAD } }, { files: { "src/total.js": GOOD, ...files }, lessons: [`Test: ${path} | ${SAY}`] }]);
      expect((await o.more((await o.start()).id)).status).toBe("done");
      expect([path, (await book(dir).all()).waiting]).toEqual([path, []]);
    }
  });

  it("can be words, proven on the changes without running anything", async () => {
    const dir = tempGitRepo(), o = office(dir, [{ files: { "a.js": "alert('hi');\n" } }, { files: { "a.js": "show('hi');\n" }, lessons: [WORDS_LINE, "Never: .js | confirm( | Not in the old version"] }]);
    await o.more((await o.start()).id, "no pop-ups please");
    expect((await book(dir).all()).waiting).toMatchObject([{ kind: "words", files: ".js", words: "alert(", saw: "alert( in a.js, line 1" }]);
  });
});

describe("a check you kept", () => {
  it("sends a later ticket back once, with what to do instead, and counts", async () => {
    const { dir, check } = await kept(WORDS_LINE, { "src/a.js": "alert(1);\n" }, { "src/a.js": "show(1);\n" });
    const o = office(dir, [{ files: { "src/b.js": "x();\nalert(2);\n" } }, { files: { "src/b.js": "x();\nshow(2);\n" } }]);
    const run = await o.start("T-2 · Pop-ups");
    expect([run.status, run.checkHits]).toEqual(["done", undefined]);
    expect(o.claude.calls[1]!.prompt).toContain("Show a message on the page instead of a pop-up (alert( in src/b.js, line 2)");
    expect((await book(dir).view()).list).toMatchObject([{ id: check.id, caught: 1, alarms: 0 }]);
  });

  it("ignores old code, also when it moves to another file", async () => {
    const { dir } = await kept(WORDS_LINE, { "src/a.js": "alert(1);\n" }, { "src/a.js": "show(1);\n" });
    const o = office(dir, [{ files: { "src/old.js": null, "lib/new.js": "alert('old');\n" } }]);
    expect(await o.start("T-2 · Move it")).toMatchObject({ status: "done" });
    expect((await book(dir).view()).counts).toEqual({ kept: 1, caught: 0, alarms: 0 });
  });

  it("can close off a file", async () => {
    const { dir } = await kept("Never: package.json | - | Leave the packages alone", { "package.json": "{}\n", "a.js": "1\n" }, { "package.json": JSON.stringify({ name: "shop", scripts: { test: "node --test" } }) });
    const o = office(dir, [{ files: { "package.json": "{}\n" } }, {}]);
    const run = await o.start("T-2 · Packages");
    expect([run.status, run.checkHits]).toMatchObject(["done", [{ where: "package.json" }]]);
  });

  it("lets the ticket reach you marked when one round of fixes didn't help", async () => {
    const { dir, check } = await kept(WORDS_LINE, { "src/a.js": "alert(1);\n" }, { "src/a.js": "show(1);\n" });
    const o = office(dir, [{ files: { "src/b.js": "alert(2);\n" } }, {}]);
    const run = await o.start("T-2 · Pop-ups");
    expect([run.status, run.checkHits, o.claude.calls.length]).toEqual(["done", [{ id: check.id, say: check.say, where: "alert( in src/b.js, line 1" }], 2]);
  });

  it("says so when a ticket changes a kept test, and names the check when its test fails", async () => {
    const { dir, check, run } = await kept(TEST_LINE, { "src/total.js": BAD }, { "src/total.js": GOOD, "test/discount.test.js": GUARD });
    put(dir, { "src/total.js": GOOD, "test/discount.test.js": GUARD });
    execFileSync("git", ["add", "-A", "src", "test"], { cwd: dir });
    commit(dir);
    const loose = office(dir, [{ files: { "test/discount.test.js": 'require("node:test")("x", () => {});\n' } }]);
    expect((await loose.start("T-2 · Loosen")).checkHits).toEqual([{ id: check.id, say: SAY, where: "test/discount.test.js", changed: true }]);

    const breaks = office(dir, [{ files: { "src/total.js": BAD } }, {}, {}]);
    const stuck = await breaks.start("T-3 · Break");
    expect(stuck.pm!.ask!.text).toContain(`It fails a check you kept: ${SAY}`);
    expect((await book(dir).view()).list[0]).toMatchObject({ caught: 1 });
    // Taken out as wrong, its test leaves the ticket's copy, and the ticket goes on.
    await book(dir).drop(check.id, stuck.id);
    const after = await breaks.go(stuck.id);
    expect([after.status, existsSync(join(after.worktree!.path, "test/discount.test.js"))]).toEqual(["done", false]);
    expect((await book(dir).view()).counts).toEqual({ kept: 1, caught: 0, alarms: 1 });
    expect(run.status).toBe("done");
  });

  it("never deletes through a link", async () => {
    const dir = shop(), away = tempDir();
    writeFileSync(join(away, "a.test.js"), "mine\n");
    symlinkSync(away, join(dir, "link"), process.platform === "win32" ? "junction" : "dir");
    mkdirSync(join(dir, ".ai-connectors", "local"), { recursive: true });
    writeFileSync(join(dir, ".ai-connectors", "local", "checks.json"), JSON.stringify({ gone: ["link/a.test.js"] }));
    await book(dir).clear(dir, "HEAD");
    expect(readFileSync(join(away, "a.test.js"), "utf8")).toBe("mine\n");
  });
});

describe("in the app", () => {
  /** A team without a project manager, whose builds change these files in turn. */
  async function open(turns: Turn[]) {
    const agent = (name: "claude" | "codex") => {
      const a = new FakeAgent(name);
      for (let i = 0; i < 30; i++) a.then((req: StepRequest) => {
        const props = (req.schema as { properties?: Record<string, unknown> }).properties ?? {}, wrote = "doneWhen" in props ? { title: "A page", doneWhen: ["It shows"], ask: [] } : {};
        if ("findings" in props) return ok(review());
        if (req.access !== "write") return ok(work({ plan: "1. Do it", ...wrote }));
        const t = turns.shift() ?? {};
        put(req.cwd, t.files ?? {});
        return ok(work({ lessons: t.lessons ?? [], ...wrote }));
      });
      return a;
    };
    const agents = { claude: agent("claude"), codex: agent("codex") };
    app = await startApp({ configDir: tempDir(), key: "k", adapters: () => agents });
    const dir = shop(), engine = app.engine;
    await initCommand(dir, { classic: true }, () => {});
    writeFileSync(join(dir, RECIPE_FILE), recipeToYaml(await loadRecipe(dir)));
    const { id } = await engine.addProject(dir);
    const say = async (text: string, conversation: string | null = null) => {
      const r = await engine.chat(id, text, conversation);
      await engine.settle(id);
      return r.conversation;
    };
    const ticket = async (n: string) => (await engine.tickets(id)).tickets.find((t) => t.id === n)!;
    return { engine, id, dir, say, ticket, learned: async () => (await engine.projects())[0]!.learned as any[] };
  }

  it("offers it, keeps it, holds the next ticket to it, and counts the one you keep anyway as a false alarm", async () => {
    const p = await open([{ files: { "a.js": "alert(1);\n" } }, { files: { "a.js": "show(1);\n" }, lessons: [WORDS_LINE] }, { files: { "b.js": "alert(2);\n" } }, {}]);
    await p.say("use a line on the page, not a pop-up", await p.say("add a greeting to the page"));
    const [offer] = await p.learned();
    expect(offer).toMatchObject({ rule: false, ticket: "T-1", saw: "alert( in a.js, line 1", test: null });
    await p.engine.setCheck(p.id, { do: "keep", id: offer.check });
    expect([await p.learned(), (await p.engine.rules(p.id)).checks]).toMatchObject([[], [{ say: "Show a message on the page instead of a pop-up" }]]);
    await p.engine.approveTicket(p.id, "T-1", {});
    await p.say("add a farewell to the page");
    const t = await p.ticket("T-2");
    expect([t.status, t.checkHits]).toMatchObject(["needs-approval", [{ where: "alert( in b.js, line 1" }]]);
    expect(t.history.at(-1)!.note).toContain("It doesn't pass a check you kept.");
    await p.engine.approveTicket(p.id, "T-2", {});
    expect((await p.engine.results(p.id)).checks).toEqual({ kept: 1, caught: 0, alarms: 1 });
  });

  it("takes a test you don't want out of its ticket, and a wrong check off the ticket it stops", async () => {
    const p = await open([{ files: { "src/total.js": BAD } }, { files: { "src/total.js": GOOD, "test/discount.test.js": GUARD }, lessons: [TEST_LINE] }]);
    await p.say("fix the total so the discount comes off", await p.say("add a discount to the total"));
    const [offer] = await p.learned(), run = (await p.ticket("T-1")).run!;
    const file = join(p.dir, ".ai-connectors", "worktrees", run, "test/discount.test.js");
    expect([offer.test, existsSync(file)]).toEqual(["test/discount.test.js", true]);
    await p.engine.setCheck(p.id, { do: "drop", id: offer.check });
    expect([existsSync(file), await p.learned()]).toEqual([false, []]);
    await expect(p.engine.setCheck(p.id, { do: "keep", id: offer.check })).rejects.toThrow("isn't waiting");
  });

  it("shows the offer on the page and does what you press", async () => {
    const w = await appWindow((_m, path) => (path === "/api/projects" ? [{ id: "shop", name: "shop", path: "/shop", exists: true, setUp: true, offices: [], tickets: null, shares: [], learned: [{ text: "No <pop-ups>", rule: false, ticket: "T-1", check: "c1", saw: "alert( in a.js, line 1", test: null }] }] : {}), { stored: { "aic.project": "shop" } });
    expect([w.$("learned").hidden, w.$("learnedhead").textContent, w.$("learnedtext").textContent, w.$("learnedevery").hidden]).toEqual([false, "A check from your fix?", "No <pop-ups>", true]);
    expect(w.$("learnedhelp").textContent).toContain("alert( in a.js, line 1");
    await w.click("learnedkeep");
    await w.click("learnedno");
    expect(w.calls.filter((c) => c.path === "/api/projects/shop/check").map((c) => c.body)).toEqual([{ do: "keep", id: "c1" }, { do: "drop", id: "c1" }]);
  });
});

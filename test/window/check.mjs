// Opens the real app and uses it like a person, with a stand-in for Claude Code, so no plan or key is touched.
//
//   node test/window/check.mjs app                      the app from this checkout, in a home folder of its own
//   node test/window/check.mjs installer <old> <new>    installs <old>, updates it to <new>, uses it, uninstalls (Windows, CI only)
//
// The window is driven over Chromium's own debugging port, which works on an installed app too. Pictures and logs go
// to window-check/.
import assert from "node:assert/strict";
import { execFileSync, spawn } from "node:child_process";
import { createWriteStream, existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, realpathSync, rmSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { createServer } from "node:net";
import { homedir, tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";

const root = resolve(import.meta.dirname, "..", "..");
const out = join(root, "window-check");
const win = process.platform === "win32";
const KEY = "sk-made-up-for-the-window-check-0001";
const pause = (ms) => new Promise((r) => setTimeout(r, ms));
const say = (text) => console.log(`${new Date().toISOString().slice(11, 19)} ${text}`);
const powershell = (script) => execFileSync("powershell.exe", ["-NoProfile", "-NonInteractive", "-Command", script], { encoding: "utf8" }).trim();

async function until(what, look, ms = 30_000) {
  let last;
  for (const end = Date.now() + ms; Date.now() < end; await pause(200)) {
    try {
      const got = await look();
      if (got) return got;
      last = undefined;
    } catch (err) {
      last = err;
    }
  }
  throw new Error(`Waited ${ms / 1000} seconds for ${what}${last ? `: ${last.message}` : ""}`);
}

const freePort = () => new Promise((done) => {
  const s = createServer().listen(0, "127.0.0.1", () => {
    const { port } = s.address();
    s.close(() => done(port));
  });
});

let running = null; // the app that is open now, for the picture and the clean-up when a check fails

/** Starts the app and waits for its window. `home` is where it keeps projects, keys and its log. */
async function open(program, args, home, ownHome) {
  const port = await freePort();
  const env = {
    ...process.env,
    ...(ownHome ? { HOME: home, USERPROFILE: home } : {}),
    AI_CONNECTORS_CLAUDE_BIN: join(root, "test", "fixtures", "bin", "fake-claude.mjs"),
    AI_CONNECTORS_CODEX_BIN: join(root, "no-codex-here"),
    AI_CONNECTORS_NO_UPDATE_CHECK: "1",
    GIT_AUTHOR_NAME: "Test", GIT_AUTHOR_EMAIL: "test@example.com", GIT_COMMITTER_NAME: "Test", GIT_COMMITTER_EMAIL: "test@example.com",
  };
  const child = spawn(program, [...args, `--remote-debugging-port=${port}`], { env, stdio: ["ignore", "pipe", "pipe"] });
  const log = createWriteStream(join(out, "output.log"), { flags: "a" });
  child.stdout.pipe(log);
  child.stderr.pipe(log);
  let ended = null;
  child.on("error", (err) => (ended = err.message));
  child.on("exit", (code, signal) => (ended = `exit code ${code ?? signal}`));
  running = { child, home };

  const page = await until("the app's window", async () => {
    if (ended) return { ended };
    const pages = await (await fetch(`http://127.0.0.1:${port}/json/list`)).json();
    return pages.find((p) => p.type === "page" && p.url.startsWith("http://127.0.0.1"));
  }, 60_000);
  if (page.ended) throw new Error(`The app stopped before its window opened: ${page.ended}`);

  const socket = new WebSocket(page.webSocketDebuggerUrl);
  await new Promise((ok, no) => ((socket.onopen = ok), (socket.onerror = () => no(new Error("The window's debugging port refused the connection")))));
  const waiting = new Map(), errors = [];
  let n = 0;
  socket.onclose = () => { for (const { no } of waiting.values()) no(new Error("The window closed")); waiting.clear(); };
  socket.onmessage = ({ data }) => {
    const m = JSON.parse(data);
    if (m.id) {
      const w = waiting.get(m.id);
      waiting.delete(m.id);
      return m.error ? w.no(new Error(m.error.message)) : w.ok(m.result);
    }
    if (m.method === "Runtime.exceptionThrown") errors.push(m.params.exceptionDetails.exception?.description ?? m.params.exceptionDetails.text);
    if (m.method === "Runtime.consoleAPICalled" && m.params.type === "error") errors.push(m.params.args.map((a) => a.value ?? a.description).join(" "));
    if (m.method === "Log.entryAdded" && m.params.entry.level === "error") errors.push(`${m.params.entry.text} ${m.params.entry.url ?? ""}`);
    if (m.method === "Page.javascriptDialogOpening") void send("Page.handleJavaScriptDialog", { accept: true });
  };
  const send = (method, params = {}) => new Promise((ok, no) => {
    waiting.set(++n, { ok, no });
    socket.send(JSON.stringify({ id: n, method, params }));
  });
  for (const part of ["Runtime", "Log", "Page"]) await send(`${part}.enable`);

  const js = async (code) => {
    const r = await send("Runtime.evaluate", { expression: code, awaitPromise: true, returnByValue: true, userGesture: true });
    if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description ?? r.exceptionDetails.text);
    return r.result.value;
  };
  const q = JSON.stringify;
  const app = {
    child, home, js, errors,
    /** Waits until something a person can see matches, and says what text it holds. */
    see: (css, words = "", ms) => until(`${css} to show "${words}"`, () => js(`(() => { const e = [...document.querySelectorAll(${q(css)})].find((e) => e.checkVisibility() && e.innerText.includes(${q(words)})); return e ? e.innerText || " " : ""; })()`), ms),
    click: (css, words = "", ms) => until(`${css} "${words}" to be ready to press`, () => js(`(() => { const e = [...document.querySelectorAll(${q(css)})].find((e) => e.checkVisibility() && !e.disabled && e.innerText.includes(${q(words)})); if (e) e.click(); return !!e; })()`), ms),
    async type(css, text) {
      await until(`${css} to type in`, () => js(`(() => { const e = document.querySelector(${q(css)}); if (!e || !e.checkVisibility()) return false; e.focus(); e.select(); return document.activeElement === e; })()`));
      await send("Input.insertText", { text });
      await until(`the text to be in ${css}`, () => js(`document.querySelector(${q(css)}).value === ${q(text)}`), 5_000);
    },
    async picture(name) {
      await pause(600); // let it settle
      writeFileSync(join(out, `${name}.png`), Buffer.from((await send("Page.captureScreenshot")).data, "base64"));
    },
    /** Closes the window the way its X does, and checks nothing went wrong while it was open. */
    async close() {
      await send("Page.close").catch(() => undefined);
      await until("the app to end after its window closed", () => ended, 20_000);
      running = null;
      assert.equal(ended, "exit code 0");
      assert.deepEqual(errors, [], "errors in the window");
      const problems = join(home, ".ai-connectors", "logs", "app.log");
      assert.equal(existsSync(problems) ? readFileSync(problems, "utf8") : "", "", "the app's own problem log");
    },
  };
  running = app;
  await app.see("#nav, #none, #firstrun");
  if (win) await until("Windows to show the window", () => powershell(`(Get-Process -Id ${child.pid}).MainWindowTitle`));
  return app;
}

function sampleProject(home) {
  const dir = join(home, "Shop Site");
  mkdirSync(dir);
  writeFileSync(join(dir, "README.md"), "# Shop\n");
  const git = (...args) => execFileSync("git", ["-c", "user.name=Test", "-c", "user.email=test@example.com", ...args], { cwd: dir, encoding: "utf8" });
  git("init", "-q", "-b", "main");
  git("add", ".");
  git("commit", "-q", "-m", "Start");
  return { dir, git };
}

/** Sends what the page sends, for what a script can't press. Answers with the reply. */
const ask = (app, method, path, body) => app.js(`fetch("/api/projects${path}", { method: "${method}", headers: { "content-type": "application/json" }, body: ${JSON.stringify(JSON.stringify(body))} }).then((r) => { if (!r.ok) throw new Error("${method} ${path} answered " + r.status); return r.json(); })`);

/** The folder window is Windows' own, so the project goes in the way the page sends it once a folder was picked. */
async function addProject(app, dir) {
  const { id } = await ask(app, "POST", "", { path: dir });
  // The reload comes after this answer, so the answer isn't lost with the page.
  await app.js("setTimeout(() => location.reload(), 50) && 0");
  await app.see("#pname", "Shop Site");
  await app.click("#dosetup");
  return id;
}

const KEY_ROW = '#keyrows form[data-provider="deepseek"]';
const tab = (app, name) => app.click(`#nav button[data-view="${name}"]`);

/** The boxes for keys are in a fold on the Settings page. */
async function keyRow(app) {
  await tab(app, "settings");
  await until("the fold with the AI keys", () => app.js(`document.getElementById("keyscard").open = !!document.querySelector('${KEY_ROW}')`));
}

async function saveKey(app) {
  await keyRow(app);
  await app.type(`${KEY_ROW} input[type=password]`, KEY);
  // The page draws itself again when its settings come in, and what you typed meanwhile must stay.
  await app.js(`document.querySelector('${KEY_ROW}').dataset.old = "1"`);
  await tab(app, "settings");
  await until("the page to be drawn again", () => app.js(`!document.querySelector('${KEY_ROW}').dataset.old`));
  assert.equal(await app.js(`document.querySelector('${KEY_ROW} input[type=password]').value`), KEY, "the key typed before the page was drawn again");
  await app.click(`${KEY_ROW} button[type=submit]`);
  await app.see(KEY_ROW, "Saved on this computer");
}

/** The key is sealed on disk, and this start of the app could open it: a key it can't open shows as not saved. */
async function keyOpens(app, home) {
  const file = readFileSync(join(home, ".ai-connectors", "keys.json"), "utf8");
  assert.ok(!file.includes(KEY), "the key is on the disk as plain text");
  assert.match(file, /"enc:v1:/);
  await keyRow(app);
  await app.see(KEY_ROW, "Saved on this computer");
}

/** Every tab shows what it is for, and the 3D office is really drawn. */
async function tabs(app, name) {
  await tab(app, "office");
  await until("the 3D office to be drawn", () => app.js(`(() => {
    const c = document.getElementById("office").contentDocument.querySelector(".stage canvas");
    const d = c.getContext("2d").getImageData(0, 0, c.width, c.height).data, colors = new Set();
    for (let i = 0; i < d.length; i += 4 * 97) colors.add(d[i] + "," + d[i + 1] + "," + d[i + 2]);
    return colors.size > 20;
  })()`));
  await app.picture(`${name}-office`);
  for (const [view, css, words] of [["tickets", "#view-tickets", "Ticket"], ["team", "#view-team h2", "Your team"], ["memory", "#view-memory h2", "Your rules"], ["settings", "#view-settings h2", "Your AIs"]]) {
    await tab(app, view);
    await app.see(css, words);
    await app.picture(`${name}-${view}`);
  }
}

/** A change asked for in the chat, built by the stand-in, and kept. */
async function ticket(app, project, name) {
  await tab(app, "office");
  await app.click("#gTeam");
  await app.see("#chatmsg", "ready");
  await app.type("#message", "Add a file that says hello");
  await app.click("#send");
  await app.see("#chat button.primary", "Keep", 90_000);
  await app.picture(`${name}-ticket`);
  await app.click("#chat button.primary", "Keep");
  await until("the change to be on main", () => existsSync(join(project.dir, "from-claude.txt")));
}

async function checkApp() {
  const home = realpathSync.native(mkdtempSync(join(tmpdir(), "cornerdesk-window-")));
  const electron = createRequire(import.meta.url)("electron");
  const args = [join(root, "dist", "desktop", "main.js"), `--user-data-dir=${join(home, "data")}`];
  const start = () => open(electron, args, home, true);
  say("Opening the app from the checkout");
  let app = await start();
  await app.picture("app-first-start");
  const project = sampleProject(home);
  await addProject(app, project.dir);
  await saveKey(app);
  say("One ticket, from the chat to Keep");
  await ticket(app, project, "app");
  await app.close();
  say("Starting it again: the project, the key and every tab");
  app = await start();
  await app.see("#pname", "Shop Site");
  await keyOpens(app, home);
  await tabs(app, "app");
  await app.close();
  rmSync(home, { recursive: true, force: true, maxRetries: 5, retryDelay: 500 });
}

/** What Windows lists under installed apps for Cornerdesk, under the old name too. */
const installed = () => JSON.parse(powershell(`ConvertTo-Json -InputObject @(Get-ItemProperty HKCU:\\Software\\Microsoft\\Windows\\CurrentVersion\\Uninstall\\* | Where-Object { $_.DisplayName -match '^(Cornerdesk|ai-connectors)' } | Select-Object DisplayName, DisplayIcon, UninstallString)`) || "[]");
const shortcuts = () => JSON.parse(powershell(`ConvertTo-Json -InputObject @(Get-ChildItem -Recurse -Include Cornerdesk*.lnk, ai-connectors*.lnk ([Environment]::GetFolderPath('Desktop')), ([Environment]::GetFolderPath('Programs')) | ForEach-Object { $_.Name })`) || "[]");

function install(file) {
  say(`Installing ${file}`);
  execFileSync(resolve(file), ["/S"], { timeout: 180_000 });
  const apps = installed();
  assert.equal(apps.length, 1, `one installed app, not ${JSON.stringify(apps)}`);
  return { ...apps[0], program: apps[0].DisplayIcon.replace(/,\d+$/, "").replaceAll('"', "") };
}

async function checkInstaller(older, newer) {
  assert.ok(win && process.env.CI, "This installs and uninstalls Cornerdesk and uses the real home folder, so it runs only on GitHub's Windows machines.");
  const home = homedir();
  let it = install(older);
  assert.match(it.DisplayName, /^ai-connectors/);
  let app = await open(it.program, [], home, false);
  const id = await addProject(app, sampleProject(home).dir);
  await ask(app, "PUT", `/${id}/keys/deepseek`, { key: KEY });
  await keyOpens(app, home);
  await app.close();

  it = install(newer);
  assert.match(it.DisplayName, /^Cornerdesk/);
  assert.deepEqual(shortcuts().sort(), ["Cornerdesk.lnk", "Cornerdesk.lnk"]);
  say("The new version, over what the old one saved");
  app = await open(it.program, [], home, false);
  await app.see("#pname", "Shop Site");
  await keyOpens(app, home);
  await tabs(app, "installed");
  await app.close();

  say("Uninstalling");
  execFileSync("cmd.exe", ["/d", "/s", "/c", `"${it.UninstallString} /S"`], { windowsVerbatimArguments: true });
  // The uninstaller goes on from a copy of itself, so it is done when what it removes is gone.
  await until("everything the installer added to be gone", () => !installed().length && !shortcuts().length && (!existsSync(dirname(it.program)) || !readdirSync(dirname(it.program)).length), 60_000);
  assert.ok(existsSync(join(home, ".ai-connectors", "keys.json")), "uninstalling leaves your projects and keys alone");
}

mkdirSync(out, { recursive: true });
const [what, ...files] = process.argv.slice(2);
try {
  if (what === "app") await checkApp();
  else if (what === "installer" && files.length === 2) await checkInstaller(...files);
  else throw new Error("Use: check.mjs app, or check.mjs installer <old.exe> <new.exe>");
  say("All good.");
} catch (err) {
  console.error(err);
  process.exitCode = 1;
  if (running?.errors?.length) console.error("Errors in the window:", running.errors);
  const page = await running?.js?.("document.body.innerText").catch(() => "");
  if (page) console.error(`What the window says:\n${page}`);
  const problems = running?.home && join(running.home, ".ai-connectors", "logs", "app.log");
  if (problems && existsSync(problems)) console.error(`The app's problem log:\n${readFileSync(problems, "utf8")}`);
  if (existsSync(join(out, "output.log"))) console.error(`What the app printed:\n${readFileSync(join(out, "output.log"), "utf8").slice(-4000)}`);
  await running?.picture?.(`${what}-failed`).catch(() => undefined);
  // The whole screen too: a box from Windows or the app itself isn't in the window's own picture.
  if (win) try {
    powershell(`Add-Type -AssemblyName System.Windows.Forms, System.Drawing; $b = [Windows.Forms.SystemInformation]::VirtualScreen; $p = New-Object Drawing.Bitmap $b.Width, $b.Height; [Drawing.Graphics]::FromImage($p).CopyFromScreen($b.Location, [Drawing.Point]::Empty, $b.Size); $p.Save('${join(out, `${what}-failed-screen.png`).replaceAll("'", "''")}')`);
  } catch { /* the rest still says what went wrong */ }
  running?.child.kill();
}

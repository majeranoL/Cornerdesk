# The app

[All guides](../README.md#guides)

The window does everything the [command line](command-line.md) does, and both save to the same `ai-connectors.yaml` and shared memory.

## Opening it

```sh
npm run app              # from a clone: builds, then opens the app window (Electron)
ai-connectors app        # or open the same screens in your browser
```

The app window needs Node.js 22.12 or newer. `ai-connectors app` prints a link with a one-time key; open it once and the browser keeps the key as a cookie. The app only listens on 127.0.0.1, and only the window that opened that link can use it. It starts the real `claude` and `codex` programs on your computer.

## The first start

1. **Claude Code or Codex.** The app looks for them and for Git. **Install** shows the maker's own command and runs it after your OK, and **Connect** starts the program's own sign-in. **Check again** picks up a tool you installed meanwhile. You need Claude Code or Codex (or both) to make changes; DeepSeek, Kimi and MiMo run through Claude Code with your API key.
2. **A project folder.** Search your folders by name (it looks under your home folder, Desktop and Documents included), or browse from Home, Desktop, Documents or a drive. Folders with a Git repository are marked, and you can still paste a full path. Then press **Set it up**, which adds `ai-connectors.yaml`, the memory, `AGENTS.md` and `CLAUDE.md`. The app warns you if the folder is Cornerdesk's own code.
3. **Your team.** A short guide above the chat asks which AI does the work, takes a provider's key right there, suggests a ready-made team if you want one, and shows who the Software office needs: a project manager first, a developer and QA if you want them, each with an **Add** button.
4. **A first task.** Type what to build in the chat.

## Ask, look, keep

Ask for a change in the chat and it becomes a [ticket](tickets.md#tickets-from-the-chat). A big change shows its plan first, with **Go ahead** and **Change the plan** (or just reply "yes", or say what to change). All of it happens on the ticket's card in the chat.

The team works on its own branch. When it's done, the ticket lists the files it changed, shows the diff, and has two buttons:

- **Keep** merges the work into the branch your project is on, as a commit under your own git name, with no AI attribution lines. If an agent or member has **Writes the commit message** ticked, it writes the message from the diff, in the style of your recent commits.
- **Throw it away** discards it.

**When something is in the way.** If your own uncommitted work or a clash would get in the way, nothing is merged and the card says why. When the changes clash with what's on your branch now (say another office's work was kept first), the card says so before you press Keep and offers **Bring them up to date**: your branch is merged into the ticket's own branch, and where both changed the same lines, the member who built the changes sorts the conflicts out. Your checkout isn't touched, and if any conflict is left, nothing changes.

**The safety check.** Before anything is merged, the app looks for a file that seems to hold a password or a key (`.env`, `*.pem`, a credentials file), a new line that looks like an API key or a private key, a file over 5 MB, or installed packages like `node_modules`. Any it finds are listed on the card, and keeping them takes a second yes. A ticket with any of them never ships on its own.

**The memory's own files** (`AGENTS.md`, `CLAUDE.md`, anything under `.ai-connectors/`, and your Obsidian vault if it sits inside the project) don't count as your work, so they never block Keep. They stay as the run left them, for you to commit when you like.

**Push and deploy.** Under **More** on a finished ticket are the boxes to send it to GitHub and to run your deploy command. Both start unticked every time: Keep alone only merges on your computer. The push box names the remote, the branch and the commits already waiting to go with it, and the deploy box names the command. **Push to GitHub** above the chat pushes later: it shows every commit that would go, and pushes only when you press Push. It never forces: if GitHub has commits you don't, it says to pull first. If the branch moved between your look and your press with a box ticked, nothing is kept, pushed or deployed; if it moved during the keep, the changes are kept and the push waits for you.

**Where the changes show up.** While a ticket runs, click a desk in the office to see the files that member changed. When it's done, the card lists every file with who changed it. After Keep, you see them in your editor and in git.

Every plan, approval, keep, throw-away and push is written to `Decisions.md` in the shared memory, beside the agents' own decisions.

## While a ticket works

While a ticket works, its card in the chat, the Tickets page and the desk in the office show one live line, like "Editing login.tsx", "Running the tests" or "QA: reading the changes". Press it for the last 10 steps with their times. It is read from what Claude Code and Codex print anyway, so it uses no tokens. It shows file names and the kind of command, never the command itself, its output or what is in a file, and it is kept only in memory while the ticket works. An AI that prints nothing until it is done shows only that it is working.

**Tell it now** sits beside **Send** while the conversation's ticket works. **Send** waits until the work so far is done. **Tell it now** interrupts: the edit or command going on gets up to 10 seconds to end, the session stops, and the same session goes on with your words, told to check its last edit first. What it changed stays on the ticket's branch.

- While it plans, your words change the plan. While the tests or QA run, those stop, the builder hears you, and they run again.
- With workers, every one that was busy stops, and the project manager decides what to hand out again.
- It never approves a plan, keeps, pushes or deploys, whatever you type, and it never goes past the usage pause: there your words wait for **Go on**.
- If the session can't be picked up again, a new one starts from the work on the branch, and the ticket says so.
- It works the same with Codex as the main agent. Codex doesn't say which worker does a step, so there the live line speaks of "a helper", and its tokens show once the work ends.
- It costs about one more message in the same session, and more when tests lead to fixes or QA has to check again. All of it counts toward the ticket's limits.

## What waits for you

A ticket waits on you in its own card in the chat. Work with no ticket (started on the command line, or before changes became tickets) and a push or a deploy you open show in one bar just above where you type. One card is open at a time; the others fold to a single line you can click open. **Ctrl+Enter** approves the plan you're reading (or sends the changes you typed to it) and keeps the changes, while you're in that card (click it first).

When something waits on you, the project in the list on the left says so ("Needs you: approve the plan"), the window's title counts how many projects are waiting, and if you're in another window the app shows a desktop notice and flashes its taskbar button. The list of projects is a thin strip, two letters for each project, so the chat and the office have more room: the arrow on top opens it, and it stays the way you leave it. Pushes you haven't made yet don't count as waiting.

Tick **Always show me the plan first** in Settings to see the plan of small changes too. On the command line, `approvePlan: true` in the recipe does the same: `ai-connectors resume <run>` approves, and `--change "..."` sends the plan back.

## The pages

- **Office:** the chat, in a panel you can hide, beside the [3D office](office.md). **Details** opens the desks, usage and history. **Options** under the box picks what should happen, or leave it on Auto. Each step shows under your message while it works, and Stop pauses it. Older conversations are in the picker, and **Pick up where it stopped** goes on with a message that paused. With more than one office, a menu picks the office a message goes to. While offices work at the same time, each step that may change files is told what the other offices are working on and which files they've changed so far, so they stay out of each other's way.
- **Tickets:** the board, described in [Tickets](tickets.md).
- **Team:** who works for you, and on which AI. Press **Add a worker** and pick a job (the app suggests the one your team needs next). The job fills in what the worker does, its skills and how it works, plus a name you can change. Workers sit under their office's name, with **Main agent** on the one that runs it. Press one to change its name, job, AI or model, or to remove it; **More** has the effort, what it does, its office, instructions, skills and who writes commit messages. **Start with a ready-made team** has one worker for Claude Pro, the software team, a whole office on DeepSeek, Kimi or MiMo, and **Turn the team off**. The menus offer only the AIs you have connected: signed in, or with a saved key. With one, there is no AI menu. **+ Worker** in the office does the same from there. **Connect another AI** opens Settings, and a worker whose AI is no longer connected stays and says so. With no team, the page shows Claude's and Codex's own model, helpers and skills instead. More in [Your team](team.md).
- **Memory:** your rules, with one line to add another for this project or for every project, and what the AI learned, with a search. Notes that may disagree are listed. **Where it's kept, and past changes** has your Obsidian vault, the notes as text, and Undo on each change. More in [The shared memory](memory.md).
- **Settings:** your plan, how tickets are done, your AIs with their keys, and look and replies. **Testing**, **Deploy** and **Help and this project** are folded below. The last one checks that `claude`, `codex` and git are ready, tries each AI with **Test with real AI**, copies a problem report, and can remove a project from the list without touching its files. Finer tuning is in [`ai-connectors.yaml`](command-line.md#the-recipe-ai-connectorsyaml).

**Copy a problem report** copies your versions and the newest errors from the app's log (`~/.ai-connectors/logs/app.log`, with keys blanked out), ready to paste into an [issue](https://github.com/majeranoL/cornerdesk/issues).

## Installers and updates

There is no release to download yet. `npm run dist:app` builds an installer for your own system into `release/`: a Windows `.exe` (which lets you pick the install folder and adds Start menu and desktop shortcuts), a macOS `.dmg` or a Linux `.AppImage`. The Release workflow builds all three when started from the Actions tab.

They are not code-signed, so macOS and Windows warn the first time you open them. On Windows, SmartScreen says it "protected your PC": press **More info**, then **Run anyway**. If Edge says a downloaded file "isn't commonly downloaded", open its downloads list, press **…** next to the file, then **Keep** and **Keep anyway**.

When a newer version is out, a note at the top of the app links to it. The app asks GitHub's public releases page at most once a day, with nothing about you or your projects; set `AI_CONNECTORS_NO_UPDATE_CHECK=1` to turn it off.

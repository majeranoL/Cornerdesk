# The shared memory

[All guides](../README.md#guides)

The brain is a folder of plain Markdown notes with YAML frontmatter and `[[wikilinks]]`, so Obsidian's graph, search and Dataview work on it. By default it lives in `.ai-connectors/brain`; open that folder as a vault, or set `brain.vault` to a vault you already use.

In a vault, each project has a folder of its own, named after the project (`AI Office/<project>`), so notes from one project never reach the AI in another. Projects set up before that may share the `AI Office` folder: the app names them and offers **Give each its own copy**. To share one memory on purpose, give the projects the same folder on the Memory page, under Where it's kept.

```
AI Office/
  Office.md                   every run, with status and a link to its baton
  Memory/                     shared memory; both agents read it before every step
    Conventions.md            project rules (yours, or saved with memory add --rule)
    Lessons.md                lessons the agents saved for next time
  Decisions.md                decisions the agents made, across all runs
  Team.md                     each agent or member, its model, roles, skills and what it does
  Runs/<run>/Baton.md         the baton for one run, linked to its plan and steps
  Runs/<run>/Plan.md
  Runs/<run>/Steps/01 plan author (claude).md …
  Conversations/<id>.md       each chat, with who wrote and who checked every answer
```

Put how you like things done in `Memory/` ("use pnpm", "never touch the billing module"). Both agents get it, along with the latest entries from `Decisions.md`, so a decision made in one run carries into the next.

## One memory, in every session

Claude Code reads `CLAUDE.md` and Codex reads `AGENTS.md` whenever they start, including when you open them yourself without Cornerdesk. So Cornerdesk keeps a copy of `Memory/` in `AGENTS.md`, between `<!-- ai-connectors:memory start -->` and `<!-- ai-connectors:memory end -->`, and `CLAUDE.md` imports `AGENTS.md`. If your `CLAUDE.md` doesn't import it, the copy goes in `CLAUDE.md` too. Everything outside the markers is yours and stays as it is.

The copy is refreshed by `init`, at the end of every run, by `memory add`, and by `memory sync`. Turn it off with `brain.agentFiles: false`.

Because Claude Code and Codex read that copy by themselves, a step whose folder already holds today's whole memory gets only the decisions in its prompt, plus a line pointing to the file, so the notes aren't sent twice. A step in a branch copy made before the memory last changed, or memory too long to copy whole, still gets the notes in the prompt, and an API-only agent (DeepSeek, Kimi and the like) always does.

When the memory outgrows `memoryBudget`, your rules (`Conventions.md`) stay whole and the oldest lines of the other notes are the ones left out, never the newest lessons. The Memory page says when that's happening, so you can tidy the lines you no longer need.

## What it knows about you

An AI that learns something about you that holds in all your projects (how you want work done, the kind of work you do) hands it back as a line that starts with `You:`. It isn't used until you press **Keep**, in the chat or under **Your rules** on the Memory page. A rule you add there for **Every project** joins the same lines. What you keep goes to every AI, in every project, up to 20 lines. It lives in `~/.ai-connectors/about-you.json`, next to your keys, so it is never in a project, a vault, `AGENTS.md` or git. A task made from someone else's words, like a GitHub issue, neither adds to it nor sees it.

Turn off **Learn from this project** (Memory, under Where it's kept, or `brain.learn: false`) and nothing its tasks learn is saved, about the project or about you. No lesson is saved that holds a key, a password, an email address, a phone number or a long number. A person's name can still slip through, so look at the lines now and then: **Undo** takes one back.

## Checks from your fixes

A rule is something the AI can forget. A check isn't: every later ticket in the project is held to it, with no AI and no tokens.

- **Where one comes from:** you send a finished ticket back and say what's wrong. Whoever fixes it may add one check, of the first kind that fits. Most fixes need none, and nothing checks taste or looks.
  - **A test** in a file of its own, for something the app did wrong. Only in projects whose tests the app runs.
  - **Words** that don't belong in some files, like `alert(` in `.js`, or a file to leave alone, like `package.json`. This one only reads the changes. It runs nothing, so it works in every project.
- **It has to prove itself first.** It must catch the version you sent back and pass the fix. For a test, the app runs that file on both versions in a copy it throws away, with your packages and without your `.env` files. What proves nothing isn't offered, and you aren't told. A test can fail on the old version for a poor reason, like a file that wasn't there yet, so the card shows what it said.
- **You decide.** Nothing is held to it until you press **Keep**. **No thanks** takes a test out of the ticket it came with.
- **When a later ticket breaks one**, the builder hears what to do instead and gets one round of fixes. If that doesn't help, the ticket comes to you with the check in red, and **Keep anyway** and **Remove this check** beside it. It never ships by itself. A kept test that fails is treated like your other tests, and the ticket names the check.
- **Old code never stops a ticket.** Words count only when there are more of them than before.
- **A ticket that changes a kept test** says so above **Keep**.
- **To take one out**, press **Remove** in the list on the Memory page. A removed test's file leaves the project with the next ticket you keep.

A project has at most 20. **Tickets > Results** counts how many you kept, the mistakes they caught before you saw them, and the false alarms: tickets you kept past a check, or where you removed it. They are saved in `.ai-connectors/local/checks.json`, on your computer only. A ticket made from a GitHub issue never adds one.

## A map of the project

Before it looks at any file, every AI gets a short map of the code: the main folders, the files most others use, the database tables (Prisma, TypeORM, Django, Frappe and SQL files) and the main tools. The app makes it on your computer with no AI, from the files git knows, and makes it again when they change. It is at most about 200 tokens, reads JavaScript, TypeScript and Python, and shows on the Memory page. The idea comes from [Graphify](https://github.com/Graphify-Labs/graphify), which maps far more for its own tool.

## How the memory grows

Both agents can add to the memory:

- **In a run**, every step can hand back `lessons`: a project rule, a gotcha or a command that works. New ones go into `Memory/Lessons.md`, the log says who saved what, and both agents read them from the next step on.
- **In a session you opened yourself**, the copy in `AGENTS.md` tells the agent to save a lesson with `ai-connectors memory add "<one line>" --from claude` (or `--from codex`).
- **You** add a rule with `ai-connectors memory add "Use pnpm, not npm" --rule`, or edit the notes in Obsidian.

Lessons are cleaned to one line each, duplicates are skipped, and a step can save at most five. Read `Lessons.md` now and then: anything an agent saves becomes an instruction both agents follow, so delete what's wrong.

## Search, history and undo

- **Search.** `ai-connectors memory search "auth tests"` finds lines across `Memory/`, `Decisions.md`, the runs' steps and the conversations, memory first. Every word has to be in the line; quote a phrase to keep it together.
- **Who changed what.** Every change to `Memory/` is kept in the brain's `.history/memory.jsonl` (the last 200): who made it, when, and what it was. An edit you make in Obsidian is noticed the next time Cornerdesk writes, and listed as an edit outside Cornerdesk. `ai-connectors memory history` lists them.
- **Undo.** `ai-connectors memory undo 12` takes change 12 back. If the note has changed since, only that change's lines come out (or go back in), so later edits stay. An undo is a change too, so it can be undone.
- **Notes that may disagree.** When one line says to use something and another says not to ("Use pnpm, not npm" and "Run npm test before you push"), `memory show`, the app and every step's prompt list the pair, and the agents are asked to say so rather than quietly pick one. It's a simple check on wording, so it can miss a real clash or flag a harmless one.

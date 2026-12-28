# Command line

[All guides](../README.md#guides)

Everything in the app works from the command line too, and both use the same `ai-connectors.yaml` and shared memory (the brain). This page also lists every command and every setting in the file.

```sh
# not on npm yet: install from source (once it's published, npm install -g ai-connectors)
git clone https://github.com/majeranoL/cornerdesk.git && cd cornerdesk && npm install && npm run build && npm link

cd your-project
ai-connectors init          # ai-connectors.yaml, AGENTS.md + CLAUDE.md, and the brain (five empty offices, no agents yet)
ai-connectors team jobs     # the jobs a new agent can take: project manager, front-end developer, ...
ai-connectors team add "Sage" --as pm --cli claude
ai-connectors team add "Echo" --as fullstack --cli codex
ai-connectors team add "Hawk" --as reviewer --cli claude
ai-connectors doctor        # checks claude, codex, git and the recipe
ai-connectors doctor --live # tries a real step with each agent (uses a little of each plan)
ai-connectors run "Add rate limiting to the login endpoint" --office
```

`--office` prints a local address (http://127.0.0.1:4317). Open it to watch the run.

## One AI: chat

Rather than pick an agent and a command, just talk to it. Claude and Codex answer as one assistant, called Cornerdesk, with one conversation and one memory:

```sh
ai-connectors chat "How does the login endpoint check passwords?"
ai-connectors chat "Add a 5-per-minute rate limit to it"
ai-connectors chat          # no message: keep chatting until you type exit
```

Each message is routed for you:

- **Questions** go to Claude (by default), which reads the repo and answers without editing anything.
- **Changes** go to Codex (by default), which edits your checkout, and then Claude checks the work once. In the desktop app every change becomes a [ticket](tickets.md#tickets-from-the-chat) and goes on its own branch for you to keep or throw away. On the command line it goes straight into your checkout, or with `approvePlan: true` waits for your yes to a short plan first.
- **Big tasks** (a long message, a list of steps, or words like "migrate", "redesign" or "from scratch") run the full recipe: plan, build and review.
- **Usage limits:** when one agent is near its limit, the other one takes the message, so you keep going. If the reviewer is near its limit, the change goes through without a review.
- **With a team** (see [Your team](team.md)), the roles decide instead: questions go to a member who answers, changes to a member who codes, and a member who reviews checks them, on the other CLI when there is one. Big tasks go to the whole team.

You can steer it: start a message with `@claude`, `@codex` or a team member's name (`@Astra`, `@Opus planner`) to pick who answers, or with `/ask`, `/do` or `/plan` to pick the kind of work. The project manager takes every ticket, and hears whom you named. Say "go on" to pick up a message that stopped on a limit or that you stopped.

- **Watch and stop.** Each step shows as it happens: in the terminal as a line, in the app as a list under the message. Ctrl+C in the terminal, or Stop in the app, ends the agents' programs and pauses the work where it was. Say "go on" to carry on.
- **Remember things from the chat.** "remember that the staging server is slow on Mondays" saves a lesson to the shared memory straight away, without asking an agent. "make it a rule that every PR has a test" (or `/rule ...`) saves a rule. A question like "remember that bug we fixed?" is still a question. If the new line seems to disagree with a note already there, the reply says which one. "forget that" (or `/forget`) takes back the newest change to the memory.

Every answer carries a small tag with who wrote it and who checked it. Both agents see the recent conversation and the shared memory, so a switch from one to the other keeps the context. Conversations are saved in `.ai-connectors/chat/`, and a readable copy goes in the brain under `Conversations/`. `--new` starts a fresh conversation, and `--conversation <id>` goes back to an older one.

The idea is close to a gateway like [OmniRoute](https://github.com/diegosouzapw/OmniRoute), which routes requests across providers and falls back on quota. The difference is the level it works at: Cornerdesk routes whole tasks between the two coding agents, each signed in with its own CLI, and shares the repo, the conversation and the memory between them. It isn't an API proxy.

## Quick asks

Not every change needs a plan. `ai-connectors ask "Fix the typo on the signup page"` has one agent do it and the other review it once, still on its own branch unless you add `--here`. The memory works the same way as in a full run.

## Commands

| Command | What it does |
| --- | --- |
| `ai-connectors init [--vault <path>] [--classic]` | Writes `ai-connectors.yaml` with five offices and no agents yet, sets up `AGENTS.md`/`CLAUDE.md`, creates the brain. `--vault` points the brain at an existing Obsidian vault; `--classic` starts with Claude and Codex sharing the work instead. |
| `ai-connectors chat ["<message>"]` | Talks to Claude and Codex as one assistant (see [One AI: chat](#one-ai-chat)). With no message it keeps chatting. `--new` starts a new conversation, `--conversation <id>` continues an older one. |
| `ai-connectors ask "<task>"` | A quick task: one agent does it and the other reviews it once, with no plan step. `--by claude` picks who does it, `--no-review` skips the review, `--here` works in your checkout instead of a separate branch. Same as `run --quick`. |
| `ai-connectors memory [show\|add\|search\|history\|undo\|sync]` | Shows the memory both agents share, saves a line to it (`add "Use pnpm" --rule`, or a lesson with `--from claude`), searches it with runs and conversations (`search "auth tests"`), lists who changed what (`history`), takes one change back (`undo 12`), or copies it into `AGENTS.md`/`CLAUDE.md` again. |
| `ai-connectors team` | Shows or changes your team: who plans, codes, reviews and answers, on which CLI and model, with each member's skills and what it does. See [Your team](team.md). |
| `ai-connectors offices [list\|add\|remove]` | Lists the project's offices, adds one (`add social --name "Social media"`) or removes one, whose members move to the main office. `run`, `ask` and `chat` take `--in <office>`. |
| `ai-connectors limits [show\|allow\|together\|turns\|one\|keep\|plan]` | Shows who works on your plan: one agent on Pro, and what you allowed on top. `allow "Dev"` adds a worker, `together` lets offices work at the same time, `one` goes back to one agent. |
| `ai-connectors best [on\|off]` | Best quality on normal and big tickets, which uses more of your limit. |
| `ai-connectors qa [on\|off\|test\|app\|deploy\|run]` | What QA checks by itself after each build. Shows the test command (set or found), sets it (`test "npm test"`), turns on the app check (`app "npm run dev" http://localhost:3000`), sets the deploy command (`deploy "npm run deploy"`), or runs the checks now on your folder (`run`, no tokens used). See [Tests, QA and deploy](testing.md). |
| `ai-connectors deploy [--yes]` | Runs your deploy command in your project folder: shows the command, branch and commit first and asks, unless you pass `--yes`. Never runs on its own. |
| `ai-connectors push [--yes]` | Pushes your branch to the remote it tracks (usually GitHub): lists the commits that would go and asks first, unless you pass `--yes`. Never forces. |
| `ai-connectors skills` | Lists the skills on this computer that agents and team members can be given, and where each one comes from. |
| `ai-connectors run "<task>"` | Runs the recipe. `--max-rounds <n>` caps review rounds, `--no-swap` pauses instead of swapping on limits, `--office` opens the office view. `--claude-model`/`--codex-model` and the helper flags pick models and helpers for this run. `--lean` saves tokens for this run, `--budget 300k` stops it before it passes 300,000 tokens, and `--full` runs the whole plan even when token saving would make it a quick ask. |
| `ai-connectors saving [on\|off\|budget <tokens>]` | Token saving for small plans like Claude Pro, and a token budget per run. With no action it shows what it does and what a full run and a quick ask will likely use. See [Saving tokens](tokens.md). |
| `ai-connectors agents [list\|add\|remove\|model\|git\|only]` | Lists each desk and its model, adds or removes a helper (`add claude --model haiku`), sets a desk's model (`model "codex 2" luna`), picks who writes commit messages (`git claude`, or `none`), or uses one AI only (`only claude`, `only codex`, or `only both`). |
| `ai-connectors status [run]` | Lists runs, or shows one: phase, round, steps, usage per member (a share of the plan, or cost for members on a paid API key), open findings, branch. |
| `ai-connectors resume [run]` | Continues a paused, failed or stopped run. `--extra-rounds <n>` gives a stopped run more review rounds; `--pick <n>` chooses one of the plans a team wrote; `--budget <tokens>` (or `none`) gives a run that stopped on its budget a new one. |
| `ai-connectors usage` | Shows how much of Claude's and Codex's plan limits are used, as a percentage, with when each window resets. |
| `ai-connectors app [--port <n>]` | Opens the app's screens in your browser (port 4318 by default). |
| `ai-connectors office [--port <n>]` | Opens the AI Office for this repo. It only reads run files, so it can watch a run started in another terminal. |
| `ai-connectors doctor [--live]` | Checks both CLIs, git and the recipe, and lists each desk's model. `--live` also sends each agent two tiny prompts in an empty folder, one of them resuming the session, to prove a real step works. It uses a little of each plan. In the app, it's **Test with real AI** in Settings, under **Help and this project**. |

Ctrl+C during `run`, `ask`, `chat` or `resume` ends the agents' programs and pauses the run where it was, so `resume` (or "go on" in the chat) picks it up. A second Ctrl+C quits at once.

## The recipe: `ai-connectors.yaml`

```yaml
version: 1
phases:
  - name: plan
    kind: plan          # the author only reads the repo and writes a plan
    author: claude
    reviewer: codex     # leave out (or null) to skip review
    maxRounds: 2
  - name: build
    kind: build         # the author edits files, in its own worktree
    author: codex
    reviewer: claude
    maxRounds: 2
    worktree: true
swapOnLimit: true
approvePlan: false      # true: stop after every plan until you approve it; the desktop app always asks for a big change
test: npm test          # the author is asked to run it; Claude may run it without asking
agents:
  claude: { model: null, extraArgs: [], timeoutMinutes: 30, budgetTokens: null, budgetUsd: null, helpers: 0, helperModels: [], subagents: null }
  codex: { model: null, extraArgs: [], timeoutMinutes: 30, budgetTokens: null, budgetUsd: null, helpers: 0, helperModels: [], subagents: null }
usage:
  warnAt: 80            # warn when an agent passes this % of its limit or budget
  swapAt: 95            # hand the next step to the other agent past this %; null turns it off
  pauseTicketAt: 5      # a ticket asks you after it moved your 5-hour Claude limit this much; null turns it off. Left out: 5 on Pro, else off
brain:
  vault: null           # e.g. ~/Documents/Obsidian/Work. Default: .ai-connectors/brain
  folder: AI Office
  memoryBudget: 12000   # characters of memory notes put in each prompt
  agentFiles: true      # keep a copy of the memory in AGENTS.md and CLAUDE.md
  learn: true           # save what the agents learn while they work here
chat:
  answer: claude        # who answers questions: claude, codex, or auto (whoever has more usage left)
  change: codex         # who makes changes: claude, codex, or auto
  review: true          # the other agent checks each change once
  here: true            # changes go into your checkout; false uses a separate branch (only the main office; other development offices always use a branch)
  bigTasks: plan        # plan: big tasks run the phases above; change: treat them as a normal change
  history: 12           # how many recent messages both agents see
  replies: short        # how answers read: short (plain words) or caveman; both keep warnings, errors and asked-for explanations whole
```

Swap the agents around, drop a review, or add phases (for example a second `plan` phase for a design review).

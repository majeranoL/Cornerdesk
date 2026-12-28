# Saving tokens

[All guides](../README.md#guides)

More agents use more tokens, but only the members that work on a step spend any. On a small plan like Claude Pro, pick **Pro** in Settings, or turn token saving on with `ai-connectors saving on` or the one-agent preset.

**Your plan**, at the top of Settings, sets everything together. A press shows what it changes in this project, and nothing is saved until you press Save.

| | Pro | Max |
|---|---|---|
| Token saving and light start | on | off |
| Who works a ticket | one agent, with a small check apart | a session for each member who works on it |
| The PM's model in project manager mode | Sonnet | Opus |
| Everyone else's model in project manager mode | Sonnet | Sonnet |
| QA's model, checking apart | Haiku | as everyone else |
| Token limit, small ticket | 200k, by price | 500k, every token |
| Token limit, normal ticket | 600k, by price | 4 million, every token |
| Usage brake | a ticket asks at 5% of your 5-hour limit | off |

Pressing Pro also makes Claude the only AI, turns project manager mode on, adds one agent if there's nobody yet, moves members on Opus or Fable to Sonnet and the ones who only check to Haiku, and drops the plan you approve before a small change in the chat (you still look over every change before it's kept). Max leaves those as they are. A model you set on the Team page afterwards wins, so Opus is one menu away.

The same settings are in `ai-connectors.yaml`, one by one. Any other mix of them stays as you saved it, and Settings calls it **My own**. A new project starts with Pro's settings in the table (`init --classic` keeps the older defaults), and a project from before keeps its own until you press a plan. A project that already worked in one session, as Pro does, gets the usage brake without a new press.

**One agent at a time.** On a Pro plan a project works with one agent in one office. It plans and builds, the app runs your tests, and a small check on Haiku follows on normal and big tickets, and on small ones about logins, payments, deleting data or the database (turn it off with **Check the work before I see it** in Settings, or with `pm.qa: false`).

- Each worker or office you add asks first. It says what it adds, that all of them share the same 5-hour and weekly limits, what your last tickets used, and the cheaper choice. Nothing is added until you tick **I understand this uses more of my limit** and press **Add anyway**.
- Settings lists what you allowed. **Back to 1 agent** undoes it: the others stay saved, but rest.
- A second office waits for the first to finish, until you let offices work at the same time.
- A project that had more workers asks once whether they keep working.
- The limit counts in the terminal too: `ai-connectors limits` shows who works, and `limits allow "Dev"`, `limits together` and `limits one` change it. A worker written into the file by hand rests until you allow it. Your yeses are kept on this computer, not in git.
- The app asks Claude Code which plan you're on (`claude auth status`, on your computer, no tokens). No answer counts as Pro. When it says something else than Settings, the app asks you which is right. Max and API keys have no such limit. Codex doesn't say its plan, so there Settings decides.

**Best quality.** Off at the start. Turn it on under **How tickets are done** in Settings, or with `ai-connectors best on`, and it says first what it does to your limit. Small tickets stay as they are. A normal or big ticket:

- Starts with a cheap look on Sonnet that picks the size, then a plan on Opus in the same session, a build on Sonnet and a check on Sonnet. With a developer you allowed, the project manager stays on Opus and the developer builds on Sonnet. `pm.bestPlan` picks another model for the plan, and a model set on the Team page is the one that builds.
- Can open any skill installed for Claude Code, in full, when the work needs it.
- Can search the web, and open pages on the documentation sites Claude Code trusts by itself.
- Can use the connected tools (MCP servers) you tick in Settings. The list shows the ones set up for Claude Code for you or for this project, not the connectors on claude.ai or inside plugins. A ticked tool does everything it offers without asking you. When its settings change, it needs a new tick. Ticks stay on this computer.
- For a new feature, asks its questions first and shows you a short spec. It builds after your yes.

A ticket made from a GitHub issue gets no web and no connected tools, since a stranger wrote it. The ticket pause at 5% stays on.

Your rules are one list, on the Memory page: add one for this project or for every project, and take any out. Rules under `pm.rules` in `ai-connectors.yaml` are in the same list, and whoever builds reads them on every ticket. A rule can name a skill, like "Use the tdd skill for new logic"; the skill itself opens at best quality only.

**The usage brake.** Once your 5-hour Claude limit has moved 5% since a ticket started, the ticket's session stops, its work stays on its branch, and the ticket waits for you, on its card in the chat and on the Tickets page. While it works, the ticket shows how far it is, like "3% of its 5% used", or "3% of your 5-hour limit used" with the brake off. **Go on** gives it 5% more and picks the same session up where it stopped. **Stop here** ends the ticket and says where the work is saved. It never goes on by itself, and the next ticket in that office waits for your answer too, since it would use a share of its own (while **Keep working while I'm away** is on, the next one starts). Set the share, or turn it off, in Settings under **Your plan**, **Pause a ticket when it has used** (`usage.pauseTicketAt` in the recipe).

- It reads the percentages Claude Code sends while it works, so it uses no tokens.
- Your other Claude use at the same time moves the same percentage, so a ticket may pause early. What you use while the ticket waits for more than ten minutes doesn't count.
- It can pass 5% a little: Claude Code decides when it sends a reading, usually in whole percents. The first reading comes after Claude's first answer, so that answer only counts when the app has a reading from the ten minutes before. With no reading there is no brake, and the token limit still stops the ticket.
- When the 5-hour limit resets while a ticket works, it counts on in the new window, on top of what the ticket used before.
- It covers tickets only, not chat questions, and the 5-hour limit only, not the weekly one.

With token saving on, every run:

- **Uses one member per step**, picked by job: frontend changes go to the frontend developer and are reviewed by the reviewer whose job fits, instead of every planner and reviewer working at once. Helpers and the CLIs' own subagents stay off, and reviews stop after two rounds.
- **Reads less.** Each prompt carries your rules in full but only the lessons that share words with the task, the newest 10 decisions, a shorter baton (its newest 5 history lines), up to 2,500 characters of each skill, and the newest 4 chat messages. Agents are asked to open only the files the step needs and keep reports short.
- **Runs small tasks as quick asks**: one member does it and one checks it, with no plan step. Big tasks still get a plan. `run --full` runs the whole plan anyway.

**A light start.** `saving.lightStart: true` starts every Claude Code step with only the built-in tools it needs and no MCP servers. Their descriptions are otherwise in the first tokens of every session. Leave it off if your agents work with an MCP server.

**One session for the whole team.** `saving.oneSession: true` has one Claude session do every member's part of a PM-mode ticket. Starting a session and reading the code are most of what a ticket costs, so five members in one session cost about what one does. The session sizes the ticket, asks you when something is missing or the ticket is big, builds it, and fixes what the app's tests and QA find, all in the same conversation. The office shows whose part it's on by the files it changes. QA is the one check that stays apart, with fresh eyes, from the change alone: on every normal and big ticket, and on small ones that touch `pm.alwaysQa`. `pm.qaModel: haiku` makes that check cheap; the topics in `alwaysQa` still get `pm.workerModel`. It needs everyone who builds to be on the PM's Claude Code account; other teams work as before.

**A budget per run.** `ai-connectors saving budget 300k` (or `--budget 300k` on one run) shows what the run will likely use when it starts, from the average step of your own earlier runs with the same light start and one session settings, and pauses it before a step that would likely pass the budget. Picking it up in the app gives it the same budget again; `resume <run> --budget 600k` sets a new one. Token counts are what the CLIs report, cache reads included, so check one real run before you pick a number.

**One agent for software.** `ai-connectors team preset software-lean`, or **One worker, for Claude Pro** on the Team page, sets up one project manager on Sonnet that plans and builds, with a small check on Haiku after. It also sets everything pressing **Pro** sets, Claude as the only AI included, and the Team page lists that before you save.

Each member gets one skill for its job, when it's installed. Short replies are built in, so nobody needs the caveman skill for them.

## Usage tracker

Cornerdesk shows how much of each agent's usage is gone, as a percentage, so you can see a limit coming instead of finding out when a step fails.

Where the number comes from, in this order:

1. **Your plan's real limits, from the agent's own CLI.** Claude Code reports them in `rate_limit_event` messages for claude.ai subscriptions (the 5-hour and weekly windows). Codex writes them to its session log (`~/.codex/sessions/…/rollout-*.jsonl`, or under `$CODEX_HOME`) for ChatGPT plans; Cornerdesk reads only the rate-limit numbers from the log of the session it just ran. The office and the app show the 5-hour limit first, with the others after it, and the highest live window when there is no 5-hour number. Warnings and swaps, and `ai-connectors usage`, go by the highest live window.
2. **A budget you set.** If a CLI reports no plan limits (for example when it runs on an API key), set `budgetTokens` or `budgetUsd` for that agent and the percentage is measured against your budget for the run. It is labelled as your budget, not your plan.
3. **Nothing.** With neither, it shows tokens used and no percentage, rather than a made-up one.

**Plan or paid key.** Cornerdesk is built to run on the subscriptions you already have, so usage is shown as a share of your plan, not as money. Cost is shown only for members on a paid API key:

- **Claude and Codex on your own sign-in** count as a plan. The dollar figure Claude Code prints is an estimate at API prices, which a Pro or Max plan doesn't pay, so it isn't shown for them. If Claude Code's start-up message says it runs on an API key (`apiKeySource` is `ANTHROPIC_API_KEY`, `apiKeyHelper` or a Console login's key), or Codex's rate limits say `plan_type: api`, that agent is shown by cost instead. When Codex names the plan (`plus`, `pro` and so on), the office shows it, like "ChatGPT Plus".
- **Members on a provider** (DeepSeek, Kimi, MiMo, OpenRouter and the like) pay per token, so they show what the run cost them, from the `price` you set. A provider on this computer, like Ollama, costs nothing.
- Before a project's first run, the office still shows each plan's last reading from `usage.json`, since plan limits belong to the account.

What it does with the number:

- Warns once when an agent passes `warnAt`, and again past `swapAt`.
- Past `swapAt`, gives the next step to the other agent if that one has room. This sits in front of the existing swap, which still kicks in when a CLI actually reports a limit.
- Keeps the newest reading per agent in `.ai-connectors/usage.json`, because plan limits belong to your account, not to one run. A new run starts from it, and readings drop out once their window resets.

The readings shown update after each step. The usage brake follows Claude Code's own while it works. `ai-connectors usage`, `status` and the office all show them.

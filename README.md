<p align="center"><img src="docs/readme/office.webp" width="100%" alt="Cornerdesk: give your AI coding agents an office. Three agents plan, build and check a ticket in a 3D office, then you press Keep."></p>

<p align="center"><b>A team of AI agents that plan, build and check your code, while you watch them work in a 3D office.</b></p>

<p align="center"><a href="https://majeranol.github.io/Cornerdesk/">Website</a> &nbsp;·&nbsp; <a href="#get-started">Get started</a> &nbsp;·&nbsp; <a href="#guides">Guides</a> &nbsp;·&nbsp; <a href="CHANGELOG.md">What's new</a> &nbsp;·&nbsp; <a href="https://github.com/majeranoL/cornerdesk/issues">Report a problem</a></p>

It's for you if you build with Claude Code or Codex and you're tired of copying plans and review comments from one window to another. Say what you want in a chat. A project manager plans it and builds it on its own branch, your tests run, and on bigger changes a separate check follows. It works with [Claude Code](https://code.claude.com/docs) and [Codex](https://developers.openai.com/codex), or with an API key for DeepSeek, Kimi, Xiaomi MiMo and others.

<table>
<tr>
<td width="33%" valign="top"><img src="docs/readme/keep.webp" alt="A finished ticket with its changed lines and two buttons, Keep and Throw it away"><br><b>You have the last word</b><br>Look over each change, then press Keep or Throw it away.</td>
<td width="33%" valign="top"><img src="docs/readme/plan.webp" alt="A bar for the 5-hour limit with its first 5 percent filled"><br><b>One AI plan is enough</b><br>On the Pro settings, a ticket stops and asks at about 5% of your 5-hour limit.</td>
<td width="33%" valign="top"><img src="docs/readme/memory.webp" alt="The glowing sphere in the office that stands for the shared notes"><br><b>They remember</b><br>What the team learns goes into notes they share, which you can open in <a href="https://obsidian.md">Obsidian</a>.</td>
</tr>
</table>

## Get started

There is no installer to download yet, so for now you run it from the code. You need [Git](https://git-scm.com) and [Node.js](https://nodejs.org) 22.12 or newer.

```sh
git clone https://github.com/majeranoL/cornerdesk.git
cd cornerdesk
npm install
npm run app
```

The app takes it from there:

1. **Connect Claude Code or Codex.** The app can install either one and start its sign-in.
2. **Choose your project folder**, then press **Set it up**.
3. **Pick your AI** and add a project manager. That's all the team needs.
4. **Ask for something small** in the chat, and look over what comes back.

## What waits for you

- **Your code:** in a project with Git, nothing is merged into your branch until you press **Keep**. A folder without Git has no such step, and the app offers to start Git for you.
- **GitHub and deploys:** nothing goes out until you tick or press it. A switch in Settings lets finished tickets be kept, pushed and deployed without asking, and it starts off.
- **Your sign-ins:** the app never reads or keeps them. API keys stay on your computer, outside your projects, and the app encrypts them where your system can.

## Make the office your own

![Five offices on one floor, each in its own style, with a break room](docs/readme/offices.webp)

A new project opens with five empty offices, and you hire who you need. Each office runs on one AI: orange shirts are Claude, blue ones are Codex. [Draw rooms, move desks and pick colors](docs/office-design.md).

## How finished it is

Version 0.2 is still being built, and nothing is released yet. Every change is tested on Windows and Linux, but with stand-in AIs, because real ones would use up a plan. Expect some rough edges, and please [report what breaks](https://github.com/majeranoL/cornerdesk/issues). Mac isn't tested yet.

## Guides

| Guide | What's in it |
| --- | --- |
| [The app](docs/app.md) | Every page of the window, Keep, push and deploy |
| [Tickets](docs/tickets.md) | How a change goes from asked to kept, and [project manager mode](docs/tickets.md#project-manager-mode-one-pm-with-subagents) |
| [Your team](docs/team.md) | Offices, jobs, models and skills |
| [Other AIs](docs/providers.md) | DeepSeek, Kimi, MiMo and more, with your own key |
| [The shared memory](docs/memory.md) | Rules, lessons and your Obsidian vault |
| [Saving tokens](docs/tokens.md) | Pro and Max settings, limits and usage |
| [Tests, QA and deploy](docs/testing.md) | What is checked before you see a change |
| [The 3D office](docs/office.md) | Reading the office, and [designing your own](docs/office-design.md) |
| [Command line](docs/command-line.md) | Every command, and the `ai-connectors.yaml` file |
| [How it works](docs/how-it-works.md) | What happens underneath, and what each agent may do |

[CHANGELOG.md](CHANGELOG.md) lists what's new.

## Good to know

Cornerdesk was called ai-connectors. The `ai-connectors` command, `ai-connectors.yaml` and the `.ai-connectors` folders keep that name, so older projects, teams and keys open as before.

Want to help? Start with [CONTRIBUTING.md](CONTRIBUTING.md). The license is [Apache-2.0](LICENSE).

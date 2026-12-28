# Bring your own AI: DeepSeek, Kimi, MiMo and more

[All guides](../README.md#guides)

Claude and Codex aren't the only agents. Add your own on a provider you have a key for. Every agent gets the same jobs: plan, build, review and answer.

## In the app, with no terminal

1. **Add your key.** Open **Settings**, and under **Your AIs** open **Other AIs with an API key**. Paste your DeepSeek key (or Kimi, MiMo, OpenRouter) and press **Save key**. The row then says *Saved on this computer*. The app never shows the key again; paste a new one to replace it, or press **Remove**.
2. **Set up the team.** On the **Team** page, press **Run the whole office on DeepSeek**, look over what it sets up, and press **Save the DeepSeek office**. The project manager and developers use `deepseek-v4-pro`, the designer, QA and DevOps use `deepseek-flash`, DeepSeek becomes the only AI in the project, and token saving turns on. Kimi and MiMo have the same button.
3. **Check and run.** In Settings, under **Help and this project**, **Run the checks** confirms Claude Code is installed and the key is there. Then send a task from the Office as usual.

The app still needs Claude Code installed, because DeepSeek's models work through it.

**Where the key is kept.** In one file in your home folder, `~/.ai-connectors/keys.json` (`C:\Users\<you>\.ai-connectors\keys.json` on Windows), readable only by you. It is never written into a project, `ai-connectors.yaml`, the shared memory, git or a log, and the app's page never receives it after you save it. The app window also encrypts it with the system's own key store, where there is one. The command line can't open a key encrypted that way, so set the provider's environment variable there. Only the agent that needs a key gets it, when its step starts. If the provider's environment variable (like `DEEPSEEK_API_KEY`) is set, it wins over a saved key. `AI_CONNECTORS_KEYS_FILE` moves the file, for a portable setup.

## In ai-connectors.yaml and the CLI

```yaml
agents:
  ds-pro:   { provider: deepseek, model: deepseek-v4-pro,  price: { inputPerM: 0.5, outputPerM: 2 } }
  ds-flash: { provider: deepseek, model: deepseek-flash }
  kimi-rev: { provider: kimi, type: custom-api, model: kimi-k3.1-pro }
usage:
  fallback: [ds-pro, ds-flash]   # who takes over near a limit, in order
```

- **Two ways to run.** A provider with an Anthropic-style address (DeepSeek, Kimi, MiMo, OpenRouter, Ollama) runs through Claude Code, so its models read files, edit, run your tests and use subagents like Claude does. `type: custom-api` uses the provider's plain OpenAI-style API instead: it plans, reviews and answers, but can't edit files, so Cornerdesk puts the build's changes in its prompt. A provider with only an OpenAI-style API is always text-only, and the recipe check won't give it build or code jobs.
- **Keys.** Save one in the app (above), or set the provider's environment variable, like `DEEPSEEK_API_KEY`, `MOONSHOT_API_KEY`, `MIMO_API_KEY` or `OPENROUTER_API_KEY`. Nothing writes a key to `ai-connectors.yaml`, the brain or the logs, and addresses must be `https://` unless they're on this computer (Ollama).
- **Any other service.** Add it under `providers` with `baseUrl` (and `anthropicUrl` if it has one), `apiKeyEnv`, and `json: schema`, `object` or `prompt` for how it returns JSON. Once it's in `ai-connectors.yaml`, it gets its own key box in the app too.
- **Cost.** Plan limits are Claude's and Codex's own. For a provider, set `price` and `budgetUsd`, and the usage tracker counts cost from the tokens each step used. Cost is the only usage these members show, since a paid key has no plan limit; `status` and the office list it per member by name.
- **Chat.** `@ds-pro` asks a particular agent. A change asked of a text-only agent goes to one that can edit files.
- **The whole office on one provider.** `ai-connectors team preset deepseek` does what the Team page's button does. `kimi` and `mimo` work the same way.

`ai-connectors doctor` (or **Run the checks** in the app) checks each added agent: Claude Code and the key for one that runs through Claude Code, or the provider's model list for a plain API, which costs nothing.

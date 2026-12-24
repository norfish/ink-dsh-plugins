# Sidecar chat (`@inkai/dsh-sidecar-chat`)

Select text inside a DeepSeek Harness conversation and open a small **side conversation in the right sidebar** — like Codex side chat — without branching or interrupting the main thread.

![Select text to open a sidecar chat in the right sidebar](docs/preview.svg)

## Features

- **Selection-triggered**: Select any text in a chat message; the floating selection pill gains an **Ask aside** (`侧边提问`) button right beside **Quote text**.
- **Side conversation without splitting the main chat**: Creates a side-origin fork from the current conversation's latest completed turn, opens it in DSH's right-sidebar chat tab, and pre-quotes the selected text directly in the side composer.
- **Keep working in parallel**: The main conversation can keep running while you ask small follow-up questions or clarify a detail in the sidebar.
- **No clutter, no surprises**: Side conversations are hidden from the workspace session list; closing the sidebar tab leaves the main conversation untouched.
- **No extra LLM calls**: The plugin only creates the local DSH session fork and opens the built-in sidebar chat; only messages you send in the side chat call a model.

## Usage

1. Select text in any conversation message.
2. In the floating selection pill, click **Ask aside** (`侧边提问`).
3. The right sidebar opens with a side chat — the selected text is quoted in the side composer; type your question and send.
4. Continue the main conversation normally. Close the right-sidebar tab when done.

> The side chat forks the latest **completed** turn of the current conversation. If the current turn has not produced any completed reply yet, wait for it to finish and try again.
>
> The **Ask aside** action lives in DSH's built-in **Quote text** (`@deepseek-ai/dsh-message-quotes`) selection pill — keep that built-in plugin enabled to see it. Side conversations are hidden from the workspace session list; closing the sidebar tab removes the visible entry to that side chat. No extra model calls are made until you send a message in the side chat.

## Install

### From npm

```bash
dsh plugin --profile web add @inkai/dsh-sidecar-chat
```

### From Git

```bash
dsh plugin --profile web add "git+https://github.com/norfish/ink-dsh-plugins.git&path:/packages/dsh-sidecar-chat"
```

> Replace `--profile web` with `--profile desktop` when installing into the Desktop app profile.

## Listing Statement

This project authorizes [DSH Plugin](https://dsh-plugin.org/) to list this repository and display its plugin information.

## License

MIT

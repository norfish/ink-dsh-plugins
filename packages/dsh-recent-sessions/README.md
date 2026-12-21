# Recent sessions (`@inkai/dsh-recent-sessions`)

Adds a **Recent sessions** entry to the DeepSeek Harness left sidebar navigation so you can browse all sessions across every workspace ordered by latest activity, without replacing the grouped workspace tree.

![Global recent sessions view accessible from the left sidebar navigation](docs/preview.svg)

## Features

- **Cross-workspace recency view**: View every session sorted by most recent activity, grouped by time buckets (**Today**, **Yesterday**, **Last 7 days**, **Earlier**) or as a flat chronological list.
- **Fast filtering & search**: Filter by status (**All**, **Active / Attention**, **Pinned**, **Archived**) and by workspace, or press `/` to search session titles, workspace names, paths, and full conversation history.
- **Quick lifecycle actions**: Jump into any session, start a new session in the filtered workspace, or archive / stop-and-archive / restore sessions with undo support.
- **Zero extra model calls**: Runs locally in the browser against existing DSH session and workspace streams; disabling the plugin removes only the sidebar entry and leaves sessions untouched.

## Installation

### From npm

```bash
dsh plugin --profile web add @inkai/dsh-recent-sessions
```

### From Git

```bash
dsh plugin --profile web add "git+https://github.com/norfish/ink-dsh-plugins.git&path:/packages/dsh-recent-sessions"
```

> Replace `--profile web` with `--profile desktop` when installing into the Desktop app profile.

## Listing Statement

This project authorizes [DSH Plugin](https://dsh-plugin.org/) to list this repository and display its plugin information.

## License

MIT

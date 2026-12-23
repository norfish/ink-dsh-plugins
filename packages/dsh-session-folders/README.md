# Workspace folders (`@inkai/dsh-session-folders`)

Adds collapsible secondary folders (session groups) inside each DeepSeek Harness workspace so you can organize long-running or topic-based conversations without crowding your pinned list.

![Workspace secondary folders tree, drag-and-drop grouping, and session context menu preview](docs/preview.svg)

## Features

- **Per-workspace secondary folders**: Create color-coded, collapsible folders scoped to each workspace (`Workspace → Folder → Sessions`). Reorder, rename, recolor, or delete folders anytime — deleting a folder never deletes or archives its sessions.
- **Native sidebar context-menu integration**:
  - Right-click (or click `...`) any **workspace header** → **New folder…**
  - Right-click (or click `...`) any **session row** → **Move to folder** submenu (one-click move, remove from folder, or create-and-move)
  - Moving a pinned session into a folder offers a one-click **Also unpin** toast action to immediately declutter your pinned list.
- **Drag-and-drop from the sidebar**: Drag any session row from the left workspace tree and drop it directly onto a folder card in the **Folders** view.
- **Batch organization & pinned-session migration**: Open **Add sessions** on any folder to select multiple sessions (with pinned ungrouped sessions highlighted first and an optional **Unpin after moving** checkbox), or filter the Folders view by **Pinned only**.
- **Start a session inside a folder**: Click **New session in folder** to start a conversation in that workspace and automatically place it in the folder.
- **Subtle row & hover indicators**: Grouped sessions show a compact color-coded folder icon in `sidebar.session.row.trailing` and their folder name in the hover card (`sidebar.session.row.hover`).
- **Durable Host storage + Agent tool**: Stored in DSH's profile KV storage with live SSE sync across windows, zero extra LLM calls, and an optional `session_folders` agent tool.

## Installation

### From npm

```bash
dsh plugin --profile web add @inkai/dsh-session-folders
```

### From Git

```bash
dsh plugin --profile web add "git+https://github.com/norfish/ink-dsh-plugins.git&path:/packages/dsh-session-folders"
```

> Replace `--profile web` with `--profile desktop` when installing into the Desktop app profile.

## Listing Statement

This project authorizes [DSH Plugin](https://dsh-plugin.org/) to list this repository and display its plugin information.

## License

MIT

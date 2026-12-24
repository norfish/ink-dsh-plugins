# ink-dsh-plugins

Monorepo of productivity plugins and an official **format 1** plugin market index for [DeepSeek Harness (DSH)](https://github.com/deepseek-ai/deepseek-harness).

## Plugins

### 1. Dock badge & notifications (`@inkai/dsh-dock-notifications`)

macOS Dock unread badge, clickable desktop notifications, subtle chimes, window-title counter, and sidebar notification center. → [Docs](packages/dsh-dock-notifications/README.md)

![Dock badge & notifications preview](packages/dsh-dock-notifications/docs/preview.svg)

### 2. Recent sessions (`@inkai/dsh-recent-sessions`)

Cross-workspace **Recent sessions** sidebar view with time buckets, status/workspace filters, history search, and quick archive/restore. → [Docs](packages/dsh-recent-sessions/README.md)

![Recent sessions preview](packages/dsh-recent-sessions/docs/preview.svg)

### 3. Workspace folders (`@inkai/dsh-session-folders`)

Collapsible secondary folders inside each workspace to group long-running tasks without crowding pinned sessions, with sidebar context menus, drag-and-drop, and batch pinned-session migration. → [Docs](packages/dsh-session-folders/README.md)

> Currently indexed from Git (`packages/dsh-session-folders`) until its first npm publish.

![Workspace folders preview](packages/dsh-session-folders/docs/preview.svg)

### 4. Next prompt predictor (`@inkai/dsh-next-prompt`)

Inline ghost-text next-prompt prediction in the composer after each turn (`Tab` to fill, `Esc` to dismiss, `/predict` command & tool). → [Docs](packages/dsh-next-prompt/README.md)

![Next prompt predictor preview](packages/dsh-next-prompt/docs/preview.svg)

### 5. Sidecar chat (`@inkai/dsh-sidecar-chat`)

Select any text in a conversation to open a side chat in the right sidebar — a side-origin fork with the selected text auto-quoted in its composer, without interrupting the main thread. → [Docs](packages/dsh-sidecar-chat/README.md)

> Currently indexed from Git (`packages/dsh-sidecar-chat`) until its first npm publish.

![Sidecar chat preview](packages/dsh-sidecar-chat/docs/preview.svg)

## Install via DSH Discover (Recommended)

1. In DeepSeek Harness, open **Plugins** → **Experimental plugins** and enable **Custom plugin indexes** (`自定义插件索引`).
2. Switch to the **Discover** (`发现`) tab → **Add index source** (`添加索引源`).
3. Paste either index URL:
   - **Git repository source**: `https://github.com/norfish/ink-dsh-plugins`
   - **GitHub Pages static JSON**: `https://norfish.github.io/ink-dsh-plugins/index.json`
4. Search and install any plugin with one click.

## Direct Installation

### From npm

```bash
dsh plugin --profile web add @inkai/dsh-dock-notifications
dsh plugin --profile web add @inkai/dsh-recent-sessions
dsh plugin --profile web add @inkai/dsh-session-folders
dsh plugin --profile web add @inkai/dsh-next-prompt
dsh plugin --profile web add @inkai/dsh-sidecar-chat
```

### From Git

```bash
dsh plugin --profile web add "git+https://github.com/norfish/ink-dsh-plugins.git&path:/packages/dsh-dock-notifications"
dsh plugin --profile web add "git+https://github.com/norfish/ink-dsh-plugins.git&path:/packages/dsh-recent-sessions"
dsh plugin --profile web add "git+https://github.com/norfish/ink-dsh-plugins.git&path:/packages/dsh-session-folders"
dsh plugin --profile web add "git+https://github.com/norfish/ink-dsh-plugins.git&path:/packages/dsh-next-prompt"
dsh plugin --profile web add "git+https://github.com/norfish/ink-dsh-plugins.git&path:/packages/dsh-sidecar-chat"
```

> Replace `--profile web` with `--profile desktop` when installing into the Desktop app profile.

## Development & Publishing Workflow

### Add a new plugin

```bash
node scripts/new-plugin.mjs my-feature
```

This scaffolds `packages/dsh-my-feature` (`@inkai/dsh-my-feature`) with manifest, `cordis.patch.yml`, Host/Client entry points, `locale/en.json` & `locale/zh.json`, `docs/DETAIL.md`, `docs/DETAIL.zh.md`, `docs/preview.svg`, `icon.svg`, `README.md`, and `LICENSE`.

### Validate all plugins & index

```bash
pnpm run check
pnpm run check:pack
```

### Regenerate `index.json`

- **npm-sourced index** (default per `market.config.json`, preserves previous versions in `index.json`):
  ```bash
  pnpm run index:build
  ```
- **Git-sourced index** (pins current `HEAD` commit SHA, useful before publishing a new plugin to npm):
  ```bash
  pnpm run index:build -- --source git
  ```

### Publish a plugin to public npm

Each package sets `publishConfig.registry` to `https://registry.npmjs.org/` and `access: "public"`.

- **Local isolated publish (`npm-pub`)**:
  ```bash
  (cd packages/dsh-dock-notifications && npm-pub publish --access public)
  (cd packages/dsh-recent-sessions && npm-pub publish --access public)
  (cd packages/dsh-next-prompt && npm-pub publish --access public)
  ```
- **Automated OIDC Trusted Publishing**: push a tag `dsh-<slug>@v<version>` (e.g. `dsh-dock-notifications@v1.0.1`) or run the **Release plugin to npm** workflow in GitHub Actions after binding `norfish / ink-dsh-plugins / release.yml` as a Trusted Publisher on npmjs.org.

## Listing Statement

This project authorizes [DSH Plugin](https://dsh-plugin.org/) to list this repository and display its plugin information.

## License

MIT

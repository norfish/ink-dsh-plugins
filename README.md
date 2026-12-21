# ink-dsh-plugins

Monorepo of productivity plugins and an official **format 1** plugin market index for [DeepSeek Harness (DSH)](https://github.com/deepseek-ai/deepseek-harness).

## Plugins

### 1. Dock badge & notifications (`ink-dsh-dock-notifications`)

macOS Dock unread badge, clickable desktop notifications, subtle chimes, window-title counter, and sidebar notification center. → [Docs](packages/dsh-dock-notifications/README.md)

![Dock badge & notifications preview](packages/dsh-dock-notifications/docs/preview.svg)

### 2. Recent sessions (`ink-dsh-recent-sessions`)

Cross-workspace **Recent sessions** sidebar view with time buckets, status/workspace filters, history search, and quick archive/restore. → [Docs](packages/dsh-recent-sessions/README.md)

![Recent sessions preview](packages/dsh-recent-sessions/docs/preview.svg)

### 3. Next prompt predictor (`ink-dsh-next-prompt`)

Inline ghost-text next-prompt prediction in the composer after each turn (`Tab` to fill, `Esc` to dismiss, `/predict` command & tool). → [Docs](packages/dsh-next-prompt/README.md)

![Next prompt predictor preview](packages/dsh-next-prompt/docs/preview.svg)

## Install via DSH Discover (Recommended)

1. In DeepSeek Harness, open **Plugins** → **Experimental plugins** and enable **Custom plugin indexes** (`自定义插件索引`).
2. Switch to the **Discover** (`发现`) tab → **Add index source** (`添加索引源`).
3. Paste either index URL:
   - **Git repository source**: `https://github.com/norfish/ink-dsh-plugins`
   - **GitHub Pages static JSON**: `https://norfish.github.io/ink-dsh-plugins/index.json`
4. Search and install any plugin with one click.

## Direct Installation

### From npm (after publishing packages)

```bash
dsh plugin --profile web add ink-dsh-dock-notifications
dsh plugin --profile web add ink-dsh-recent-sessions
dsh plugin --profile web add ink-dsh-next-prompt
```

### From Git

```bash
dsh plugin --profile web add "git+https://github.com/norfish/ink-dsh-plugins.git&path:/packages/dsh-dock-notifications"
dsh plugin --profile web add "git+https://github.com/norfish/ink-dsh-plugins.git&path:/packages/dsh-recent-sessions"
dsh plugin --profile web add "git+https://github.com/norfish/ink-dsh-plugins.git&path:/packages/dsh-next-prompt"
```

> Replace `--profile web` with `--profile desktop` when installing into the Desktop app profile.

## Development & Publishing Workflow

### Add a new plugin

```bash
node scripts/new-plugin.mjs my-feature
```

This scaffolds `packages/dsh-my-feature` (`ink-dsh-my-feature`) with manifest, `cordis.patch.yml`, Host/Client entry points, `locale/en.json` & `locale/zh.json`, `icon.svg`, `README.md`, and `LICENSE`.

### Validate all plugins & index

```bash
pnpm run check
pnpm run check:pack
```

### Regenerate `index.json`

- **Git-sourced index** (uses current `HEAD` commit SHA, works immediately after `git push` without npm):
  ```bash
  pnpm run index:build
  ```
- **npm-sourced index** (after publishing packages to `https://registry.npmjs.org/`):
  ```bash
  pnpm run index:build:npm
  ```

### Publish a plugin to public npm

Each package sets `publishConfig.registry` to `https://registry.npmjs.org/` so publishing never hits an internal registry by mistake:

```bash
npm login --registry=https://registry.npmjs.org/
pnpm --filter ink-dsh-dock-notifications publish --access public
```

## Listing Statement

This project authorizes [DSH Plugin](https://dsh-plugin.org/) to list this repository and display its plugin information.

## License

MIT

# Dock badge & notifications (`@inkai/dsh-dock-notifications`)

macOS Dock unread badge, clickable OS desktop notifications, subtle sound chimes, window-title unread counter, and quick notification center for DeepSeek Harness.

![Dock badge, desktop notification banner, and sidebar notification center preview](docs/preview.svg)

## Features

- **Dock / App icon badge**: Updates the macOS Dock icon badge (and taskbar/launcher badge on supported platforms) in real time via `navigator.setAppBadge()` / `navigator.clearAppBadge()`, driven by DeepSeek Harness's authoritative `sessionStatus` unread and pending-interaction state. Supports numeric count (`1`, `2`, `3`…) or dot style.
- **Clickable OS desktop notifications**: Fires native notifications when a top-level non-archived session finishes a turn, hits an error, or waits for your approval / answer / plan review. Clicking a notification brings DeepSeek Harness to focus and jumps directly to that session.
- **Subtle sound chimes**: Distinct Web Audio chimes for task completion, pending interaction, and errors, with automatic cooldown and graceful OS fallback.
- **Window title unread prefix**: Optionally prefixes the document/window title with `(N)` while unread items exist.
- **Quick notification center**: Adds a compact **Notifications** button at the left sidebar foot with a live unread pill, portalled popover list of all unread/pending sessions, one-click jump, **Mark all read**, and quick **Do Not Disturb** toggle.
- **Native settings integration**: Contributes preferences directly to **Settings → General → Notifications**, including a **Test notification & badge** button.

## Installation

### From npm

```bash
dsh plugin --profile web add @inkai/dsh-dock-notifications
```

### From Git

```bash
dsh plugin --profile web add "git+https://github.com/norfish/ink-dsh-plugins.git&path:/packages/dsh-dock-notifications"
```

> Replace `--profile web` with `--profile desktop` when installing into the Desktop app profile.

## Notes

- Subagent, side, blank, and archived sessions are excluded from badge counts and notifications.
- No modifications to `DeepSeek Harness.app` or `app.asar` are required.
- Dock badge and desktop notifications update while a DeepSeek Harness window remains open (including minimized or in the background). macOS banner presentation follows **System Settings → Notifications → DeepSeek Harness**.

## Listing Statement

This project authorizes [DSH Plugin](https://dsh-plugin.org/) to list this repository and display its plugin information.

## License

MIT

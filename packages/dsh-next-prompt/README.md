# Next prompt predictor (`@inkai/dsh-next-prompt`)

Predicts your likely next follow-up prompt after each completed conversation turn and displays it inline in the empty composer editor.

![Inline next-prompt ghost text in the composer with Tab-to-fill and quick dock controls](docs/preview.svg)

## Usage

- **Accept with keyboard**: When a predicted prompt appears in the empty composer input, press **Tab** to fill it into the draft (it is not auto-sent so you can review or edit before pressing **Enter**).
- **Hide or dismiss**: Typing hides the ghost suggestion while the draft is non-empty (clearing the draft back to empty restores it); press **Escape** in the empty focused input or click **Dismiss suggestion** below the composer to clear it completely.
- **Regenerate or trigger manually**: Click **Regenerate suggestion** / **Predict next** below the composer, or run `/predict` in the input bar.
- **Toggle auto-prediction & model**: Run `/predict on`, `/predict off`, `/predict clear`, `/predict status`, `/predict model` (list models), `/predict model <id>` (switch dedicated fast model), or `/predict model auto` (follow the session model).

## Installation

### From npm

```bash
dsh plugin --profile web add @inkai/dsh-next-prompt
```

### From Git

```bash
dsh plugin --profile web add "git+https://github.com/norfish/ink-dsh-plugins.git&path:/packages/dsh-next-prompt"
```

> Replace `--profile web` with `--profile desktop` when installing into the Desktop app profile.

## Configuration

Optional keys in `cordis.patch.yml`:

- `enabled` (`boolean`, default `true`): default auto-prediction state before any runtime toggle is persisted.
- `provider` / `model` (`string`, optional pair, default `auto`): optional dedicated lightweight model for prediction; falls back to the session's active model when omitted or unavailable.
- `maxOutputTokens` (`number`, default `4096`): runaway ceiling for prediction calls (reasoning models that cannot disable thinking count reasoning tokens toward output, while short predictions stop naturally).
- `timeoutMs` (`number`, default `45000`): timeout per prediction request.
- `maxInputChars` (`number`, default `8000`): conversation digest budget sent to the predictor.

## Listing Statement

This project authorizes [DSH Plugin](https://dsh-plugin.org/) to list this repository and display its plugin information.

## License

MIT

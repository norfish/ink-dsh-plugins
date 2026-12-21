window.__ModuleLoader__.load({
  id: '@inkai/dsh-next-prompt',
  factory(require) {
    const React = require('react');
    const h = React.createElement;
    const { useState, useEffect, useRef, useCallback } = React;

    const NS = 'local.nextPrompt';
    const BASE_PATH = '/api/local-next-prompt';

    const zh = {
      'status.loading': '正在预测下一步…',
      'action.fill': '填充建议',
      'action.regenerate': '换一条建议',
      'action.dismiss': '忽略建议',
      'action.cancel': '取消预测',
      'action.predict': '预测下一步',
      'action.autoOn': '自动预测：开（点击暂停）',
      'action.autoOff': '自动预测：关（点击开启）',
      'action.autoOffShort': '自动预测已关',
      'action.retry': '重试',
      'error.failed': '预测失败',
      'hint.accept': '按 Tab 填充，Esc 忽略',
    };

    const en = {
      'status.loading': 'Predicting next step…',
      'action.fill': 'Fill suggestion',
      'action.regenerate': 'Regenerate suggestion',
      'action.dismiss': 'Dismiss suggestion',
      'action.cancel': 'Cancel prediction',
      'action.predict': 'Predict next',
      'action.autoOn': 'Auto-predict: on (click to pause)',
      'action.autoOff': 'Auto-predict: off (click to enable)',
      'action.autoOffShort': 'Auto-predict off',
      'action.retry': 'Retry',
      'error.failed': 'Prediction failed',
      'hint.accept': 'Press Tab to fill, Esc to dismiss',
    };

    const STYLES = [
      '.dsh-np-placeholder {',
      '  display: inline-flex;',
      '  align-items: center;',
      '  gap: 6px;',
      '  max-width: 100%;',
      '  vertical-align: top;',
      '}',
      '.dsh-np-placeholder-text {',
      '  min-width: 0;',
      '  overflow: hidden;',
      '  text-overflow: ellipsis;',
      '  white-space: nowrap;',
      '  color: inherit;',
      '}',
      '.dsh-np-kbd {',
      '  flex: none;',
      '  display: inline-flex;',
      '  align-items: center;',
      '  justify-content: center;',
      '  height: 18px;',
      '  padding: 0 5px;',
      '  border: 1px solid var(--dsw-alias-border-l2);',
      '  border-radius: 4px;',
      '  background: color-mix(in srgb, var(--dsw-alias-label-primary) 6%, transparent);',
      '  color: var(--dsw-alias-label-secondary);',
      '  font-family: inherit;',
      '  font-size: 11px;',
      '  font-weight: 500;',
      '  line-height: 1;',
      '  letter-spacing: 0.01em;',
      '  box-sizing: border-box;',
      '}',
      '.dsh-np-dock {',
      '  display: inline-flex;',
      '  align-items: center;',
      '  gap: 2px;',
      '  flex: none;',
      '  max-width: 100%;',
      '  font-size: calc(var(--dsh-content-font-size-secondary, 13px) - 1px);',
      '  line-height: calc(20px + var(--dsh-content-font-delta-secondary, 0px));',
      '  color: var(--dsw-alias-label-secondary);',
      '}',
      '.dsh-np-btn {',
      '  display: inline-flex;',
      '  align-items: center;',
      '  gap: 5px;',
      '  padding: 1px 7px;',
      '  border: none;',
      '  border-radius: 6px;',
      '  background: transparent;',
      '  color: var(--dsw-alias-label-secondary);',
      '  font-family: inherit;',
      '  font-size: inherit;',
      '  line-height: inherit;',
      '  white-space: nowrap;',
      '  cursor: pointer;',
      '  transition: background-color 120ms ease, color 120ms ease, opacity 120ms ease;',
      '}',
      '.dsh-np-btn:focus-visible {',
      '  outline: 1.5px solid var(--dsw-alias-brand-primary);',
      '  outline-offset: 1px;',
      '}',
      '.dsh-np-icon-btn {',
      '  display: inline-flex;',
      '  align-items: center;',
      '  justify-content: center;',
      '  width: 22px;',
      '  height: 22px;',
      '  padding: 0;',
      '  border: none;',
      '  border-radius: 6px;',
      '  background: transparent;',
      '  color: var(--dsw-alias-label-secondary);',
      '  cursor: pointer;',
      '  transition: background-color 120ms ease, color 120ms ease, opacity 120ms ease;',
      '}',
      '.dsh-np-icon-btn:focus-visible {',
      '  outline: 1.5px solid var(--dsw-alias-brand-primary);',
      '  outline-offset: 1px;',
      '}',
      '@media (hover: hover) {',
      '  .dsh-np-btn:hover,',
      '  .dsh-np-icon-btn:hover {',
      '    background: color-mix(in srgb, var(--dsw-alias-label-primary) 7%, transparent);',
      '    color: var(--dsw-alias-label-primary);',
      '  }',
      '  .dsh-np-muted:hover {',
      '    opacity: 1;',
      '  }',
      '}',
      '.dsh-np-kbd-sm {',
      '  display: inline-flex;',
      '  align-items: center;',
      '  justify-content: center;',
      '  height: 16px;',
      '  padding: 0 4px;',
      '  border: 1px solid var(--dsw-alias-border-l2);',
      '  border-radius: 4px;',
      '  background: color-mix(in srgb, var(--dsw-alias-label-primary) 6%, transparent);',
      '  color: var(--dsw-alias-label-secondary);',
      '  font-size: 10px;',
      '  font-weight: 500;',
      '  line-height: 1;',
      '}',
      '.dsh-np-loading {',
      '  display: inline-flex;',
      '  align-items: center;',
      '  gap: 6px;',
      '  padding: 1px 7px;',
      '  color: var(--dsw-alias-label-secondary);',
      '  opacity: 0.85;',
      '  white-space: nowrap;',
      '}',
      '.dsh-np-dot {',
      '  width: 6px;',
      '  height: 6px;',
      '  border-radius: 50%;',
      '  background: var(--dsw-alias-brand-primary);',
      '  animation: dsh-np-pulse 1.1s ease-in-out infinite alternate;',
      '}',
      '@keyframes dsh-np-pulse {',
      '  from { opacity: 0.3; }',
      '  to { opacity: 1; }',
      '}',
      '@media (prefers-reduced-motion: reduce) {',
      '  .dsh-np-dot { animation: none; opacity: 0.75; }',
      '}',
      '.dsh-np-error {',
      '  display: inline-flex;',
      '  align-items: center;',
      '  max-width: 240px;',
      '  overflow: hidden;',
      '  text-overflow: ellipsis;',
      '  padding: 1px 6px;',
      '  color: var(--dsw-alias-state-error-primary);',
      '  white-space: nowrap;',
      '}',
      '.dsh-np-muted {',
      '  opacity: 0.74;',
      '}',
      '.dsh-np-paused {',
      '  opacity: 0.78;',
      '  color: var(--dsw-alias-state-idle-primary);',
      '}',
    ].join('\n');

    function sparkleIcon() {
      return h(
        'svg',
        {
          viewBox: '0 0 16 16',
          width: 12,
          height: 12,
          fill: 'none',
          'aria-hidden': 'true',
          style: { flex: 'none', display: 'block' },
        },
        h('path', {
          d: 'M8 1.75L9.45 5.95L13.75 7.4L9.45 8.85L8 13.05L6.55 8.85L2.25 7.4L6.55 5.95L8 1.75Z',
          stroke: 'currentColor',
          strokeWidth: '1.35',
          strokeLinejoin: 'round',
        }),
      );
    }

    function refreshIcon() {
      return h(
        'svg',
        {
          viewBox: '0 0 16 16',
          width: 12,
          height: 12,
          fill: 'none',
          'aria-hidden': 'true',
          style: { display: 'block' },
        },
        h('path', {
          d: 'M13.25 8A5.25 5.25 0 1 1 11.7 4.28M13.25 2.75V5.5H10.5',
          stroke: 'currentColor',
          strokeWidth: '1.4',
          strokeLinecap: 'round',
          strokeLinejoin: 'round',
        }),
      );
    }

    function closeIcon() {
      return h(
        'svg',
        {
          viewBox: '0 0 16 16',
          width: 12,
          height: 12,
          fill: 'none',
          'aria-hidden': 'true',
          style: { display: 'block' },
        },
        h('path', {
          d: 'M4.5 4.5L11.5 11.5M11.5 4.5L4.5 11.5',
          stroke: 'currentColor',
          strokeWidth: '1.4',
          strokeLinecap: 'round',
        }),
      );
    }

    function pauseIcon() {
      return h(
        'svg',
        {
          viewBox: '0 0 16 16',
          width: 12,
          height: 12,
          fill: 'none',
          'aria-hidden': 'true',
          style: { display: 'block' },
        },
        h('path', {
          d: 'M6 4V12M10 4V12',
          stroke: 'currentColor',
          strokeWidth: '1.5',
          strokeLinecap: 'round',
        }),
      );
    }

    function focusComposerFromDock(el) {
      try {
        const dock = el && el.closest ? el.closest('[data-composer-dock]') : null;
        const root = dock && dock.parentElement;
        const input = root && root.querySelector ? root.querySelector('[data-composer-card] [data-composer-input]') : null;
        if (input && typeof input.focus === 'function') {
          input.focus({ preventScroll: true });
        }
      } catch {
        // ignore
      }
    }

    function createPredictionStore() {
      let enabled = true;
      let configuredModel = 'auto';
      let version = 0;
      const entries = new Map();
      const reqSeqBySession = new Map();
      const listeners = new Set();
      const placeholderListeners = new Set();
      let es = null;
      let reconnectTimer = null;
      let disposed = false;

      function bumpReqSeq(sessionId) {
        const next = (reqSeqBySession.get(sessionId) || 0) + 1;
        reqSeqBySession.set(sessionId, next);
        return next;
      }

      function readySignature(entry) {
        return entry && entry.status === 'ready' && entry.text ? entry.text : '';
      }

      function emit(placeholderChanged) {
        version += 1;
        for (const fn of [...listeners]) {
          try {
            fn();
          } catch {
            // ignore
          }
        }
        if (placeholderChanged) {
          for (const fn of [...placeholderListeners]) {
            try {
              fn();
            } catch {
              // ignore
            }
          }
        }
      }

      function applySnapshot(payload) {
        if (!payload || typeof payload !== 'object') return;
        let placeholderChanged = false;
        if (typeof payload.enabled === 'boolean') {
          enabled = payload.enabled;
        }
        if (typeof payload.configuredModel === 'string' && payload.configuredModel) {
          configuredModel = payload.configuredModel;
        }
        const incoming = payload.predictions && typeof payload.predictions === 'object' ? payload.predictions : {};
        const nextIds = new Set(Object.keys(incoming));

        for (const [sid, oldEntry] of [...entries.entries()]) {
          if (!nextIds.has(sid)) {
            if (readySignature(oldEntry) !== '') placeholderChanged = true;
            entries.delete(sid);
          }
        }
        for (const sid of nextIds) {
          const nextEntry = incoming[sid];
          const oldEntry = entries.get(sid);
          if (readySignature(oldEntry) !== readySignature(nextEntry)) {
            placeholderChanged = true;
          }
          if (!nextEntry || nextEntry.status === 'idle') {
            entries.delete(sid);
          } else {
            entries.set(sid, nextEntry);
          }
        }
        emit(placeholderChanged);
      }

      function applyEntry(sessionId, entry) {
        if (!sessionId) return;
        const oldEntry = entries.get(sessionId);
        const placeholderChanged = readySignature(oldEntry) !== readySignature(entry);
        if (!entry || entry.status === 'idle') {
          entries.delete(sessionId);
        } else {
          entries.set(sessionId, entry);
        }
        emit(placeholderChanged);
      }

      function closeStream() {
        if (reconnectTimer !== null) {
          clearTimeout(reconnectTimer);
          reconnectTimer = null;
        }
        if (es !== null) {
          try {
            es.close();
          } catch {
            // ignore
          }
          es = null;
        }
      }

      function connect() {
        if (disposed) return;
        closeStream();
        try {
          const stream = new EventSource(`${BASE_PATH}/events`);
          es = stream;
          stream.addEventListener('snapshot', (ev) => {
            if (disposed) return;
            try {
              applySnapshot(JSON.parse(ev.data));
            } catch {
              // ignore
            }
          });
          stream.addEventListener('update', (ev) => {
            if (disposed) return;
            try {
              const msg = JSON.parse(ev.data);
              if (msg && typeof msg.sessionId === 'string') {
                applyEntry(msg.sessionId, msg.entry);
              }
            } catch {
              // ignore
            }
          });
          stream.addEventListener('config', (ev) => {
            if (disposed) return;
            try {
              const msg = JSON.parse(ev.data);
              let changed = false;
              if (msg && typeof msg.enabled === 'boolean') {
                enabled = msg.enabled;
                changed = true;
              }
              if (msg && typeof msg.configuredModel === 'string' && msg.configuredModel) {
                configuredModel = msg.configuredModel;
                changed = true;
              }
              if (changed) emit(false);
            } catch {
              // ignore
            }
          });
          stream.onerror = () => {
            if (disposed) return;
            closeStream();
            reconnectTimer = setTimeout(() => {
              reconnectTimer = null;
              connect();
            }, 2500);
          };
        } catch {
          reconnectTimer = setTimeout(() => {
            reconnectTimer = null;
            connect();
          }, 3000);
        }
      }

      async function dismiss(sessionId) {
        if (!sessionId) return;
        bumpReqSeq(sessionId);
        applyEntry(sessionId, null);
        try {
          await fetch(`${BASE_PATH}/dismiss`, {
            method: 'POST',
            credentials: 'same-origin',
            headers: { 'content-type': 'application/json' },
            body: JSON.stringify({ sessionId }),
          });
        } catch {
          // ignore
        }
      }

      async function predict(sessionId, force) {
        if (!sessionId) return;
        const seq = bumpReqSeq(sessionId);
        applyEntry(sessionId, {
          sessionId,
          status: 'loading',
          text: '',
          updatedAt: Date.now(),
          turn: 0,
        });
        try {
          const res = await fetch(`${BASE_PATH}/predict`, {
            method: 'POST',
            credentials: 'same-origin',
            headers: { 'content-type': 'application/json' },
            body: JSON.stringify({ sessionId, force: force !== false }),
          });
          if (disposed || reqSeqBySession.get(sessionId) !== seq) return;
          const data = await res.json().catch(() => null);
          if (disposed || reqSeqBySession.get(sessionId) !== seq) return;
          if (!res.ok || !data || !data.ok) {
            if (data && data.error === 'cancelled') return;
            applyEntry(sessionId, {
              sessionId,
              status: 'error',
              text: '',
              updatedAt: Date.now(),
              turn: 0,
              error: (data && data.error) || `HTTP ${res.status}`,
            });
            return;
          }
          if (data.entry) {
            applyEntry(sessionId, data.entry);
          } else {
            applyEntry(sessionId, null);
          }
        } catch (err) {
          if (disposed || reqSeqBySession.get(sessionId) !== seq) return;
          applyEntry(sessionId, {
            sessionId,
            status: 'error',
            text: '',
            updatedAt: Date.now(),
            turn: 0,
            error: err instanceof Error ? err.message : String(err),
          });
        }
      }

      async function setEnabled(next) {
        const prev = enabled;
        enabled = Boolean(next);
        emit(false);
        try {
          const res = await fetch(`${BASE_PATH}/toggle`, {
            method: 'POST',
            credentials: 'same-origin',
            headers: { 'content-type': 'application/json' },
            body: JSON.stringify({ enabled }),
          });
          if (!res.ok && !disposed) {
            enabled = prev;
            emit(false);
          }
        } catch {
          if (!disposed) {
            enabled = prev;
            emit(false);
          }
        }
      }

      connect();

      return {
        get(sessionId) {
          return sessionId ? entries.get(sessionId) || null : null;
        },
        isEnabled() {
          return enabled;
        },
        getConfiguredModel() {
          return configuredModel;
        },
        getVersion() {
          return version;
        },
        subscribe(fn) {
          listeners.add(fn);
          return () => {
            listeners.delete(fn);
          };
        },
        onPlaceholderChange(fn) {
          placeholderListeners.add(fn);
          return () => {
            placeholderListeners.delete(fn);
          };
        },
        reconnect() {
          connect();
        },
        dismiss,
        predict,
        setEnabled,
        dispose() {
          disposed = true;
          closeStream();
          listeners.clear();
          placeholderListeners.clear();
          entries.clear();
          reqSeqBySession.clear();
        },
      };
    }

    function useStoreTick(store) {
      const [, setTick] = useState(() => store.getVersion());
      useEffect(() => {
        setTick(store.getVersion());
        return store.subscribe(() => {
          setTick(store.getVersion());
        });
      }, [store]);
    }

    return {
      inject: ['slots', 'locale'],
      apply(ctx) {
        ctx.effect(() => ctx.locale.register(NS, 'zh', zh));
        ctx.effect(() => ctx.locale.register(NS, 'en', en));

        ctx.effect(() => {
          const styleEl = document.createElement('style');
          styleEl.setAttribute('data-plugin', '@inkai/dsh-next-prompt');
          styleEl.textContent = STYLES;
          document.head.appendChild(styleEl);
          return () => {
            styleEl.remove();
          };
        });

        const store = createPredictionStore();
        ctx.effect(() => () => {
          store.dispose();
        });

        ctx.on('connection/reset', () => {
          store.reconnect();
        });

        function PlaceholderPrediction(props) {
          const { sessionId, matched, useSession, useInput, inputActions } = props;
          const running = useSession((s) => s.running);
          const draft = useInput((s) => s.draft);
          const attachmentsCount = useInput((s) => s.attachmentIds.length);
          const phase = useInput((s) => s.phase);
          const markerRef = useRef(null);

          const text = matched && typeof matched.text === 'string' ? matched.text : '';
          const canAccept =
            Boolean(text) && !running && draft === '' && attachmentsCount === 0 && phase === 'plain';

          const acceptRef = useRef({ canAccept, text, sessionId, inputActions });
          acceptRef.current = { canAccept, text, sessionId, inputActions };

          useEffect(() => {
            if (!canAccept) return;
            const onKeyDown = (event) => {
              const cur = acceptRef.current;
              if (!cur.canAccept || !cur.text) return;
              if (event.key !== 'Tab' && event.key !== 'Escape') return;
              if (
                event.isComposing ||
                event.keyCode === 229 ||
                event.shiftKey ||
                event.ctrlKey ||
                event.metaKey ||
                event.altKey
              ) {
                return;
              }
              const active = document.activeElement;
              if (!active || typeof active.matches !== 'function' || !active.matches('[data-composer-input]')) {
                return;
              }
              // Respect Lexical's Safari post-compositionend guard attribute.
              if (active.hasAttribute('data-composer-composing')) return;

              const card = active.closest('[data-composer-card]');
              if (!card) return;
              // Strictly verify this keystroke belongs to the exact composer hosting this placeholder.
              if (!markerRef.current || !card.contains(markerRef.current)) return;

              // Never steal Tab or Escape when a slash/mention/command menu or popup is open.
              const overlay = card.querySelector('[data-composer-overlay]');
              if (overlay && overlay.querySelector('[role="listbox"], [role="menu"]')) return;
              if (card.querySelector('[aria-expanded="true"]')) return;

              if (event.key === 'Tab') {
                event.preventDefault();
                event.stopPropagation();
                event.stopImmediatePropagation();
                cur.inputActions.setDraft(cur.text);
                void store.dismiss(cur.sessionId);
                return;
              }

              if (event.key === 'Escape') {
                // Leave Escape to any portaled dialog or menu above the page.
                if (document.querySelector('[role="dialog"], [role="menu"]')) return;
                event.preventDefault();
                event.stopPropagation();
                void store.dismiss(cur.sessionId);
              }
            };

            window.addEventListener('keydown', onKeyDown, true);
            return () => {
              window.removeEventListener('keydown', onKeyDown, true);
            };
          }, [canAccept]);

          if (!canAccept) return null;

          return h(
            'span',
            { ref: markerRef, className: 'dsh-np-placeholder' },
            h('span', { className: 'dsh-np-placeholder-text' }, text),
            h('span', { className: 'dsh-np-kbd', 'aria-hidden': 'true' }, 'Tab'),
          );
        }

        function DockControls(props) {
          const { sessionId, useSession, useInput, inputActions, t } = props;
          useStoreTick(store);

          const running = useSession((s) => s.running);
          const blank = useSession((s) => s.blank);
          const removed = useSession((s) => s.removed);
          const draft = useInput((s) => s.draft);
          const attachmentsCount = useInput((s) => s.attachmentIds.length);
          const phase = useInput((s) => s.phase);

          const entry = store.get(sessionId);
          const autoEnabled = store.isEnabled();
          const configuredModel = store.getConfiguredModel();
          const shortModel = configuredModel && configuredModel !== 'auto'
            ? configuredModel.split('/').pop()
            : '';

          const keepFocus = useCallback((e) => {
            e.preventDefault();
          }, []);

          const onFill = useCallback(
            (e) => {
              if (!entry || !entry.text) return;
              // Focus BEFORE setDraft so Lexical places the DOM caret at the end of the filled text.
              focusComposerFromDock(e.currentTarget);
              inputActions.setDraft(entry.text);
              void store.dismiss(sessionId);
            },
            [entry, inputActions, sessionId],
          );

          const onRegenerate = useCallback(() => {
            void store.predict(sessionId, true);
          }, [sessionId]);

          const onDismiss = useCallback(() => {
            void store.dismiss(sessionId);
          }, [sessionId]);

          const onToggleAuto = useCallback(() => {
            void store.setEnabled(!autoEnabled);
          }, [autoEnabled]);

          if (removed || blank || running || phase !== 'plain') return null;
          if (draft !== '' || attachmentsCount > 0) return null;

          if (entry && entry.status === 'loading') {
            return h(
              'span',
              { className: 'dsh-np-dock', role: 'status', 'aria-live': 'polite' },
              h(
                'span',
                { className: 'dsh-np-loading' },
                h('span', { className: 'dsh-np-dot', 'aria-hidden': 'true' }),
                t('status.loading'),
              ),
              h(
                'button',
                {
                  type: 'button',
                  className: 'dsh-np-icon-btn',
                  title: t('action.cancel'),
                  'aria-label': t('action.cancel'),
                  onMouseDown: keepFocus,
                  onClick: onDismiss,
                },
                closeIcon(),
              ),
            );
          }

          if (entry && entry.status === 'ready' && entry.text) {
            return h(
              'span',
              { className: 'dsh-np-dock' },
              h(
                'button',
                {
                  type: 'button',
                  className: 'dsh-np-btn',
                  title: `${entry.text} (${t('hint.accept')})`,
                  onMouseDown: keepFocus,
                  onClick: onFill,
                },
                h('span', { className: 'dsh-np-kbd-sm', 'aria-hidden': 'true' }, 'Tab'),
                t('action.fill'),
              ),
              h(
                'button',
                {
                  type: 'button',
                  className: 'dsh-np-icon-btn',
                  title: t('action.regenerate'),
                  'aria-label': t('action.regenerate'),
                  onMouseDown: keepFocus,
                  onClick: onRegenerate,
                },
                refreshIcon(),
              ),
              h(
                'button',
                {
                  type: 'button',
                  className: 'dsh-np-icon-btn',
                  title: t('action.dismiss'),
                  'aria-label': t('action.dismiss'),
                  onMouseDown: keepFocus,
                  onClick: onDismiss,
                },
                closeIcon(),
              ),
            );
          }

          if (entry && entry.status === 'error') {
            const detail = entry.error ? `${t('error.failed')}: ${entry.error}` : t('error.failed');
            return h(
              'span',
              { className: 'dsh-np-dock', role: 'status' },
              h('span', { className: 'dsh-np-error', title: detail }, detail),
              h(
                'button',
                {
                  type: 'button',
                  className: 'dsh-np-btn',
                  onMouseDown: keepFocus,
                  onClick: onRegenerate,
                },
                t('action.retry'),
              ),
              h(
                'button',
                {
                  type: 'button',
                  className: 'dsh-np-icon-btn',
                  title: t('action.dismiss'),
                  'aria-label': t('action.dismiss'),
                  onMouseDown: keepFocus,
                  onClick: onDismiss,
                },
                closeIcon(),
              ),
            );
          }

          return h(
            'span',
            { className: 'dsh-np-dock' },
            h(
              'button',
              {
                type: 'button',
                className: 'dsh-np-btn dsh-np-muted',
                title: shortModel ? `${t('action.predict')} (${shortModel})` : t('action.predict'),
                onMouseDown: keepFocus,
                onClick: onRegenerate,
              },
              sparkleIcon(),
              t('action.predict'),
            ),
            autoEnabled
              ? h(
                  'button',
                  {
                    type: 'button',
                    className: 'dsh-np-icon-btn dsh-np-muted',
                    title: t('action.autoOn'),
                    'aria-label': t('action.autoOn'),
                    'aria-pressed': 'false',
                    onMouseDown: keepFocus,
                    onClick: onToggleAuto,
                  },
                  pauseIcon(),
                )
              : h(
                  'button',
                  {
                    type: 'button',
                    className: 'dsh-np-btn dsh-np-paused',
                    title: t('action.autoOff'),
                    'aria-label': t('action.autoOff'),
                    'aria-pressed': 'true',
                    onMouseDown: keepFocus,
                    onClick: onToggleAuto,
                  },
                  t('action.autoOffShort'),
                ),
          );
        }

        // Register dynamic chain entry for the built-in empty composer placeholder.
        ctx.slots.inject('conversation.input.placeholder', () => {
          let active = true;
          const registerEntry = () =>
            ctx.slots.register(
              {
                name: 'conversation.input.placeholder',
                select(owner) {
                  if (!owner || !owner.sessionId) return null;
                  const entry = store.get(owner.sessionId);
                  if (!entry || entry.status !== 'ready' || !entry.text) return null;
                  return entry;
                },
              },
              PlaceholderPrediction,
            );

          let disposeReg = registerEntry();
          const unsubPlaceholder = store.onPlaceholderChange(() => {
            if (!active) return;
            const prev = disposeReg;
            disposeReg = registerEntry();
            if (typeof prev === 'function') prev();
          });

          return () => {
            active = false;
            unsubPlaceholder();
            if (typeof disposeReg === 'function') disposeReg();
          };
        });

        // Register ambient controls below the composer card (beside ContextMeter).
        ctx.slots.inject('conversation.composer.dock', () =>
          ctx.slots.register(
            {
              name: 'conversation.composer.dock',
              id: 'next-prompt-controls',
              order: 10,
              locale: NS,
            },
            DockControls,
          ),
        );
      },
    };
  },
});

window.__ModuleLoader__.load({
  id: '@inkai/dsh-sidecar-ask',
  factory(require) {
    const React = require('react');
    const h = React.createElement;
    const { useState } = React;

    const NS = 'ink.sidecarAsk';
    const CHAT_ADDRESS_PREFIX = 'dsh-resource://subagentchat/session/';
    const REF_HOLD_MS = 5000;

    const zh = {
      'action.label': '侧边提问',
      'action.busy': '正在打开…',
      'action.aria': '在右侧边栏打开侧边对话，并引用选中的文字',
      'toast.noCompletedTurn': '当前对话还没有已完成的回复，请等这一轮完成后再试。',
      'toast.openFailed': '无法打开侧边对话：{message}',
      'toast.notMounted': '原对话当前不在主视图，请回到原对话后重试。',
      'toast.openedInSource': '已创建侧边对话，请在原对话的右侧边栏查看。',
      'toast.draftBlocked': '侧边对话已打开，但选中的文字未能自动引用到输入框。',
      'side.titlePrefix': '侧边',
      'side.untitled': '未命名对话',
    };

    const en = {
      'action.label': 'Ask aside',
      'action.busy': 'Opening…',
      'action.aria': 'Open a side conversation in the right sidebar with the selected text',
      'toast.noCompletedTurn': 'This conversation has no completed reply yet. Wait for the current turn to finish and try again.',
      'toast.openFailed': 'Could not open the side conversation: {message}',
      'toast.notMounted': 'The source conversation is no longer in the main view. Return to it and try again.',
      'toast.openedInSource': 'Side conversation created — view it in the source conversation\'s right sidebar.',
      'toast.draftBlocked': 'Opened the side conversation, but could not prefill the selected text into its composer.',
      'side.titlePrefix': 'Aside',
      'side.untitled': 'Untitled conversation',
    };

    const STYLES = [
      '.sc-action {',
      '  padding: 5px 10px;',
      '  border: 0;',
      '  border-left: 1px solid var(--dsw-alias-border-l3, var(--dsw-alias-border-l2));',
      '  border-radius: 0;',
      '  background: transparent;',
      '  color: var(--dsw-alias-label-primary);',
      '  font: var(--dsw-font-xs-13);',
      '  white-space: nowrap;',
      '  cursor: pointer;',
      '}',
      '.sc-action:disabled {',
      '  opacity: 0.6;',
      '  cursor: default;',
      '}',
      '.sc-action:focus-visible {',
      '  background: var(--dsw-alias-button-floating-hover);',
      '}',
      '@media (hover: hover) {',
      '  .sc-action:hover:not(:disabled) {',
      '    background: var(--dsw-alias-button-floating-hover);',
      '  }',
      '}',
    ].join('\n');

    function errorCode(err) {
      if (!err || typeof err !== 'object') return '';
      if (err.rpcError && typeof err.rpcError.code === 'string') return err.rpcError.code;
      if (typeof err.code === 'string') return err.code;
      return '';
    }

    function errorText(err) {
      if (!err) return 'unknown error';
      if (err.rpcError && typeof err.rpcError.message === 'string') return err.rpcError.message;
      if (typeof err.message === 'string') return err.message;
      return String(err);
    }

    function formatQuotedDraft(text) {
      const normalized = String(text || '').replace(/\r\n?/g, '\n').trim();
      if (!normalized) return '';
      const quoted = normalized
        .split('\n')
        .map((line) => `> ${line}`)
        .join('\n');
      return `${quoted}\n\n`;
    }

    function SidecarSelectionAction({
      sessionId,
      readText,
      clearSelection,
      dismiss,
      useSessions,
      openSidecar,
      t,
    }) {
      const summary = useSessions((state) => state.byId[sessionId]);
      const [busy, setBusy] = useState(false);

      if (!summary || summary.blank || summary.origin === 'side' || summary.origin === 'subagent') {
        return null;
      }

      const handleClick = async () => {
        if (busy) return;
        const text = readText();
        if (text === null) {
          dismiss();
          return;
        }
        setBusy(true);
        try {
          const opened = await openSidecar(sessionId, text);
          if (opened) {
            if (readText() === text) clearSelection();
            dismiss();
          }
        } finally {
          setBusy(false);
        }
      };

      return h(
        'button',
        {
          type: 'button',
          className: 'sc-action',
          'aria-label': t('action.aria'),
          'aria-busy': busy ? 'true' : undefined,
          title: t('action.aria'),
          disabled: busy,
          onPointerDown: (event) => { event.preventDefault(); },
          onClick: () => { void handleClick(); },
        },
        busy ? t('action.busy') : t('action.label'),
      );
    }

    return {
      inject: [
        'slots',
        'locale',
        'sessions',
        'sidebarRight',
        'conversation',
        'contextMenus',
        'uiWorkspace',
      ],
      apply(ctx) {
        ctx.effect(() => {
          const dZh = ctx.locale.register(NS, 'zh', zh);
          const dEn = ctx.locale.register(NS, 'en', en);
          return () => {
            dEn();
            dZh();
          };
        }, 'sidecar-ask: dictionaries');

        ctx.effect(() => {
          if (typeof document === 'undefined' || !document.head) return () => {};
          const styleEl = document.createElement('style');
          styleEl.setAttribute('data-plugin-style', 'dsh-sidecar-ask');
          styleEl.textContent = STYLES;
          document.head.appendChild(styleEl);
          return () => { styleEl.remove(); };
        }, 'sidecar-ask: styles');

        const t = ctx.locale.bind(NS);
        const heldReferences = new Map();

        ctx.effect(() => () => {
          for (const [ref, timer] of heldReferences.entries()) {
            if (timer !== undefined) window.clearTimeout(timer);
            try { ref.release(); } catch {}
          }
          heldReferences.clear();
        }, 'sidecar-ask: retained reference cleanup');

        const releaseReference = (ref) => {
          const timer = heldReferences.get(ref);
          if (timer !== undefined) window.clearTimeout(timer);
          heldReferences.delete(ref);
          try { ref.release(); } catch {}
        };

        const holdReference = (ref) => {
          const timer = window.setTimeout(() => {
            heldReferences.delete(ref);
            try { ref.release(); } catch {}
          }, REF_HOLD_MS);
          heldReferences.set(ref, timer);
        };

        const openSidecar = async (sourceSessionId, selectedText) => {
          let childId;
          try {
            // DSH 0.4 removed `origin: 'side'` from the public session/fork Remote.
            // The Host half forks through the Session Controller's Host forkSession.
            const res = await fetch('/api/ink-sidecar-ask/fork', {
              method: 'POST',
              credentials: 'same-origin',
              headers: { 'content-type': 'application/json' },
              body: JSON.stringify({ sessionId: sourceSessionId }),
            });
            const data = await res.json().catch(() => null);
            if (!res.ok || !data || data.ok !== true || typeof data.sessionId !== 'string') {
              const err = new Error(data && data.message ? data.message : `HTTP ${res.status}`);
              err.code = data && data.code ? data.code : '';
              throw err;
            }
            childId = data.sessionId;
          } catch (err) {
            const code = errorCode(err);
            const message = errorText(err);
            if (code === 'session/fork-unavailable' || message.includes('no completed turn')) {
              ctx.contextMenus.notify(t('toast.noCompletedTurn'), false);
            } else {
              ctx.contextMenus.notify(t('toast.openFailed', { message }), false);
            }
            return false;
          }

          const list = ctx.sessions.list.getSnapshot();
          const sourceSummary = list.byId[sourceSessionId];
          const rawSourceTitle = sourceSummary && (sourceSummary.title || sourceSummary.displayTitle);
          const sourceTitle = String(rawSourceTitle || t('side.untitled')).replace(/\s+/g, ' ').trim().slice(0, 80);
          const sideTitle = `${t('side.titlePrefix')} · ${sourceTitle}`;
          const draft = formatQuotedDraft(selectedText);
          const address = `${CHAT_ADDRESS_PREFIX}${encodeURIComponent(childId)}`;
          const openOptions = { kind: 'subagentchat', destination: 'sidebar' };

          let reference = null;
          try {
            reference = ctx.sessions.retain(childId, {
              source: 'sidecarAsk',
              facets: { conversation: true },
            });
            await reference.ready;

            try {
              const renamed = await reference.binding.session.rename(sideTitle);
              if (renamed && renamed.ok === false) {
                // Renaming is cosmetic; still open the side chat.
              }
            } catch {
              // Renaming is cosmetic; still open the side chat.
            }

            let draftResult = 'blocked';
            try {
              draftResult = ctx.conversation.input.requestDraftInitialization(reference.binding, {
                prompt: draft,
                whenDraftExists: 'replace',
              });
            } catch {
              // Fall through to the visible warning below.
            }

            let opened = false;
            if (ctx.sidebarRight.mounted.getSnapshot() === sourceSessionId) {
              ctx.sidebarRight.openResource(address, openOptions);
              opened = true;
            } else if (typeof ctx.sidebarRight.openResourceIn === 'function') {
              ctx.sidebarRight.openResourceIn(sourceSessionId, address, openOptions);
              if (typeof ctx.sidebarRight.tabsIn === 'function') {
                const sourceTabs = ctx.sidebarRight.tabsIn(sourceSessionId) || [];
                opened = sourceTabs.some((tab) => tab && tab.contentId === address);
              }
              if (opened) ctx.contextMenus.notify(t('toast.openedInSource'), true);
            }

            if (!opened) {
              try { ctx.uiWorkspace.openSession(sourceSessionId); } catch {}
              for (let attempt = 0; attempt < 12; attempt += 1) {
                if (ctx.sidebarRight.mounted.getSnapshot() === sourceSessionId) break;
                await new Promise((resolve) => window.setTimeout(resolve, 25));
              }
              if (ctx.sidebarRight.mounted.getSnapshot() === sourceSessionId) {
                ctx.sidebarRight.openResource(address, openOptions);
                opened = true;
              }
            }

            if (!opened) {
              releaseReference(reference);
              ctx.contextMenus.notify(t('toast.openFailed', { message: t('toast.notMounted') }), false);
              return false;
            }

            holdReference(reference);

            if (draftResult !== 'applied') {
              ctx.contextMenus.notify(t('toast.draftBlocked'), false);
            }
            return true;
          } catch (err) {
            if (reference) releaseReference(reference);
            ctx.contextMenus.notify(t('toast.openFailed', { message: errorText(err) }), false);
            return false;
          }
        };

        ctx.slots.inject('conversation.chat.selection-actions', () => ctx.slots.register({
          name: 'conversation.chat.selection-actions',
          id: 'sidecar-ask',
          order: 10,
          locale: NS,
          inject: () => ({ openSidecar }),
        }, SidecarSelectionAction));
      },
    };
  },
});

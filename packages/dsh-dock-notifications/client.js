window.__ModuleLoader__.load({
  id: '@inkai/dsh-dock-notifications',
  factory(require) {
    const React = require('react');
    const h = React.createElement;
    const { useState, useEffect, useLayoutEffect, useRef, useCallback } = React;

    const NS = 'local.dockNotifications';
    const STORAGE_KEY = 'dsh.local.dockNotifications.prefs.v1';
    const ALERT_DEDUP_KEY = 'dsh.local.dockNotifications.lastAlert.v1';
    const STYLE_ATTR = 'dsh-dock-notifications';
    const SOUND_COOLDOWN_MS = 1500;
    const ALERT_DEDUP_TTL_MS = 3000;
    const PREVIEW_BADGE_MS = 4000;

    const DEFAULT_PREFS = Object.freeze({
      dockBadgeEnabled: true,
      dockBadgeStyle: 'count', // 'count' | 'dot'
      includePendingInteraction: true,
      desktopNotifyEnabled: true,
      notifyOnComplete: true,
      notifyOnError: true,
      notifyOnPending: true,
      onlyWhenBackground: true,
      soundEnabled: true,
      titleBadgeEnabled: true,
      muted: false,
    });

    const zh = {
      'sidebar.trigger': '通知',
      'sidebar.triggerAria': '打开通知中心',
      'sidebar.triggerAriaCount': '打开通知中心（{count} 条待处理）',
      'popover.title': '通知中心',
      'popover.count': '{count} 条待处理',
      'popover.emptyTitle': '全部已读',
      'popover.emptyHint': '任务完成、出错或需要审批/回答时，会在这里和程序坞（Dock）角标提醒你。',
      'popover.markAllRead': '全部已读',
      'popover.markRead': '标为已读',
      'popover.mute': '免打扰',
      'popover.unmute': '取消免打扰',
      'popover.mutedHint': '免打扰已开启：已暂停系统横幅与提示音，Dock 角标仍会更新。',
      'popover.test': '测试通知',
      'popover.settingsHint': '设置 → 通用设置 → 通知',
      'status.approval': '等待审批',
      'status.question': '等待回答',
      'status.planReview': '计划待确认',
      'status.pending': '等待处理',
      'status.failed': '运行出错',
      'status.unread': '有新回复',
      'session.untitled': '未命名会话',
      'workspace.default': '默认工作区',
      'workspace.ungrouped': '未分组',
      'time.now': '刚刚',
      'time.minutes': '{n} 分钟前',
      'time.hours': '{n} 小时前',
      'time.days': '{n} 天前',
      'notify.complete.title': '任务已完成',
      'notify.error.title': '任务运行出错',
      'notify.approval.title': '需要你的审批',
      'notify.question.title': '需要你回答问题',
      'notify.plan.title': '计划待确认',
      'notify.pending.title': '需要你的处理',
      'notify.test.title': 'DeepSeek Harness 通知测试',
      'notify.test.body': 'Dock 角标、系统桌面通知与提示音工作正常。',
      'settings.summary.unread': '当前待处理：{total}（未读 {unread} · 待交互 {pending}）',
      'settings.summary.badgeSupported': 'Dock 角标接口可用',
      'settings.summary.badgeUnsupported': '当前浏览器不支持应用图标角标',
      'settings.summary.permGranted': '系统通知已就绪',
      'settings.summary.permDefault': '系统通知未授权',
      'settings.summary.permDenied': '系统通知已被系统拦截',
      'settings.summary.permUnsupported': '当前环境不支持系统通知',
      'settings.action.requestPerm': '请求通知权限',
      'settings.action.test': '测试通知与角标',
      'settings.action.markAllRead': '全部标为已读',
      'settings.dockBadge.title': 'Dock / 应用图标角标',
      'settings.dockBadge.desc': '在 macOS 程序坞（Dock）或任务栏图标上显示未读会话数量，阅读后自动消减。',
      'settings.dockStyle.title': '角标样式',
      'settings.dockStyle.desc': '选择在应用图标上显示具体未读数字，或仅显示小红点。',
      'settings.dockStyle.count': '数字',
      'settings.dockStyle.dot': '圆点',
      'settings.includePending.title': '计入等待审批与提问的会话',
      'settings.includePending.desc': 'Agent 等待工具审批、提问回答或计划确认时，也计入角标数量并高亮展示。',
      'settings.desktopNotify.title': '系统桌面通知',
      'settings.desktopNotify.desc': '会话完成、运行出错或等待你操作时发送系统横幅通知，点击直接跳转到对应会话。',
      'settings.triggers.title': '桌面通知触发场景',
      'settings.triggers.desc': '按需勾选哪些事件会触发系统横幅与提示音。',
      'settings.triggers.complete': '任务完成',
      'settings.triggers.pending': '审批 / 提问',
      'settings.triggers.error': '运行出错',
      'settings.onlyBackground.title': '仅在窗口处于后台时提醒',
      'settings.onlyBackground.desc': '当你正在前台查看 DeepSeek Harness 时不弹出系统横幅与提示音，减少打扰。',
      'settings.sound.title': '提示音',
      'settings.sound.desc': '任务完成、待交互与出错时播放不同音色的轻柔提示音。',
      'settings.titleBadge.title': '窗口标题显示未读数',
      'settings.titleBadge.desc': '有未读会话时在窗口或标签页标题前显示 (N) 标记。',
      'settings.muted.title': '免打扰模式',
      'settings.muted.desc': '临时静音桌面横幅与提示音，同时保留 Dock 角标数字更新。',
      'feedback.testSent': '测试结果：{badgeNote}；{notifyNote}',
      'feedback.badgePreviewed': 'Dock 角标已预览 1（4 秒后恢复）',
      'feedback.badgeActive': 'Dock 角标已刷新（当前 {count}）',
      'feedback.badgeDisabled': 'Dock 角标开关当前已关闭',
      'feedback.badgeUnavailable': '当前环境不支持 setAppBadge',
      'feedback.notifySent': '已提交系统通知（若未弹出请检查 macOS 系统设置 → 通知 → DeepSeek Harness）',
      'feedback.notifyDenied': '系统通知未授权，请检查 macOS 系统设置 → 通知 → DeepSeek Harness',
      'feedback.notifyOff': '桌面通知开关当前已关闭',
      'feedback.notifyUnsupported': '当前环境不支持系统桌面通知',
      'feedback.markedAllRead': '已将 {count} 个会话标为已读。',
      'feedback.markFailed': '标记已读失败，请稍后重试。',
    };

    const en = {
      'sidebar.trigger': 'Notifications',
      'sidebar.triggerAria': 'Open notifications',
      'sidebar.triggerAriaCount': 'Open notifications ({count} waiting)',
      'popover.title': 'Notifications',
      'popover.count': '{count} waiting',
      'popover.emptyTitle': 'All caught up',
      'popover.emptyHint': 'Finished turns, errors, approvals, and questions appear here and on your Dock badge.',
      'popover.markAllRead': 'Mark all read',
      'popover.markRead': 'Mark as read',
      'popover.mute': 'Mute',
      'popover.unmute': 'Unmute',
      'popover.mutedHint': 'Do Not Disturb is on: desktop banners and chimes are paused while the Dock badge stays live.',
      'popover.test': 'Test',
      'popover.settingsHint': 'Settings → General → Notifications',
      'status.approval': 'Approval needed',
      'status.question': 'Question',
      'status.planReview': 'Plan review',
      'status.pending': 'Action needed',
      'status.failed': 'Failed',
      'status.unread': 'Unread reply',
      'session.untitled': 'Untitled session',
      'workspace.default': 'Default workspace',
      'workspace.ungrouped': 'Ungrouped',
      'time.now': 'Just now',
      'time.minutes': '{n}m ago',
      'time.hours': '{n}h ago',
      'time.days': '{n}d ago',
      'notify.complete.title': 'Task completed',
      'notify.error.title': 'Task failed',
      'notify.approval.title': 'Approval required',
      'notify.question.title': 'Question waiting',
      'notify.plan.title': 'Plan ready for review',
      'notify.pending.title': 'Action needed',
      'notify.test.title': 'DeepSeek Harness test notification',
      'notify.test.body': 'Dock badge, desktop notifications, and sound chimes are working.',
      'settings.summary.unread': 'Attention queue: {total} ({unread} unread · {pending} waiting)',
      'settings.summary.badgeSupported': 'Dock badge API available',
      'settings.summary.badgeUnsupported': 'App badge API unavailable here',
      'settings.summary.permGranted': 'Desktop notifications ready',
      'settings.summary.permDefault': 'Desktop notifications not authorized',
      'settings.summary.permDenied': 'Desktop notifications blocked by OS',
      'settings.summary.permUnsupported': 'Desktop notifications unsupported',
      'settings.action.requestPerm': 'Enable notifications',
      'settings.action.test': 'Test notification & badge',
      'settings.action.markAllRead': 'Mark all read',
      'settings.dockBadge.title': 'Dock / app icon badge',
      'settings.dockBadge.desc': 'Show the unread session count on the macOS Dock (or taskbar) icon until you read each session.',
      'settings.dockStyle.title': 'Badge style',
      'settings.dockStyle.desc': 'Display the exact unread count or a minimal dot on the app icon.',
      'settings.dockStyle.count': 'Count',
      'settings.dockStyle.dot': 'Dot',
      'settings.includePending.title': 'Include pending approvals & questions',
      'settings.includePending.desc': 'Count sessions waiting for tool approval, question answers, or plan review in the badge.',
      'settings.desktopNotify.title': 'Desktop notifications',
      'settings.desktopNotify.desc': 'Show an OS banner when a session finishes, fails, or needs input. Click to jump straight to it.',
      'settings.triggers.title': 'Notification triggers',
      'settings.triggers.desc': 'Choose which session events trigger desktop banners and sound chimes.',
      'settings.triggers.complete': 'Completed',
      'settings.triggers.pending': 'Approvals / Questions',
      'settings.triggers.error': 'Errors',
      'settings.onlyBackground.title': 'Only notify in background',
      'settings.onlyBackground.desc': 'Stay quiet with banners and sound while DeepSeek Harness is focused in the foreground.',
      'settings.sound.title': 'Sound chimes',
      'settings.sound.desc': 'Play distinct subtle chimes for completions, pending actions, and errors.',
      'settings.titleBadge.title': 'Window title unread count',
      'settings.titleBadge.desc': 'Prefix the window or tab title with (N) while unread sessions are waiting.',
      'settings.muted.title': 'Do Not Disturb',
      'settings.muted.desc': 'Temporarily silence banners and chimes while keeping the Dock badge count up to date.',
      'feedback.testSent': 'Test result: {badgeNote}; {notifyNote}',
      'feedback.badgePreviewed': 'Dock badge previewing 1 (resets in 4s)',
      'feedback.badgeActive': 'Dock badge refreshed (live count {count})',
      'feedback.badgeDisabled': 'Dock badge toggle is currently off',
      'feedback.badgeUnavailable': 'setAppBadge is unavailable here',
      'feedback.notifySent': 'desktop notification dispatched (if hidden, check macOS System Settings → Notifications → DeepSeek Harness)',
      'feedback.notifyDenied': 'notification blocked—check macOS System Settings → Notifications → DeepSeek Harness',
      'feedback.notifyOff': 'desktop notifications toggle is currently off',
      'feedback.notifyUnsupported': 'desktop notifications are unsupported in this environment',
      'feedback.markedAllRead': 'Marked {count} session(s) as read.',
      'feedback.markFailed': 'Could not mark sessions as read. Please try again.',
    };

    const STYLES = [
      '.dn-layer {',
      '  position: relative;',
      '  flex: 1 1 0;',
      '  min-width: 0;',
      '  display: flex;',
      '  align-items: center;',
      '  height: 42px;',
      '  margin: 4px 0 0;',
      '}',
      '.dn-layer.dn-rail {',
      '  flex: none;',
      '  width: 36px;',
      '  height: 36px;',
      '  margin: 0;',
      '}',
      '.dn-trigger {',
      '  position: relative;',
      '  display: inline-flex;',
      '  align-items: center;',
      '  gap: 8px;',
      '  width: 100%;',
      '  min-width: 0;',
      '  height: 42px;',
      '  padding: 0 calc(var(--dsh-sidebar-row-padding, 12px) - var(--dsh-sidebar-paint-inset, 3px));',
      '  border: 0;',
      '  border-inline: var(--dsh-sidebar-paint-inset, 3px) solid transparent;',
      '  border-radius: var(--dsw-radius-md, 12px);',
      '  background: transparent;',
      '  background-clip: padding-box;',
      '  color: var(--dsw-alias-label-primary);',
      '  font-family: inherit;',
      '  font-size: 14px;',
      '  cursor: pointer;',
      '  overflow: hidden;',
      '  box-sizing: border-box;',
      '}',
      '.dn-rail .dn-trigger {',
      '  justify-content: center;',
      '  gap: 0;',
      '  width: 36px;',
      '  height: 36px;',
      '  padding: 0;',
      '  border-inline: none;',
      '  border-radius: var(--dsw-radius-md, 12px);',
      '  overflow: visible;',
      '}',
      '@media (hover: hover) {',
      '  .dn-trigger:hover {',
      '    background: var(--dsw-alias-interactive-bg-hover, var(--dsw-alias-bg-layer-2));',
      '  }',
      '}',
      '.dn-trigger[data-open="true"] {',
      '  background: var(--dsw-alias-interactive-bg-hover, var(--dsw-alias-bg-layer-2));',
      '}',
      '.dn-trigger:focus-visible,',
      '.dn-mini-btn:focus-visible,',
      '.dn-item-main:focus-visible,',
      '.dn-item-check:focus-visible,',
      '.dn-btn:focus-visible,',
      '.dn-segment-btn:focus-visible,',
      '.dn-chip-toggle:focus-visible {',
      '  outline: var(--dsw-focus-ring-width, 2px) solid var(--dsw-focus-ring-color, var(--dsw-alias-state-business-primary, var(--dsw-alias-brand-primary)));',
      '  outline-offset: 1px;',
      '}',
      '.dn-trigger-icon {',
      '  position: relative;',
      '  display: inline-flex;',
      '  align-items: center;',
      '  justify-content: center;',
      '  flex: none;',
      '  color: var(--dsw-alias-label-secondary);',
      '}',
      '.dn-trigger[data-has-unread="true"] .dn-trigger-icon {',
      '  color: var(--dsw-alias-label-primary);',
      '}',
      '.dn-trigger-label {',
      '  min-width: 0;',
      '  overflow: hidden;',
      '  text-overflow: ellipsis;',
      '  white-space: nowrap;',
      '}',
      '.dn-pill {',
      '  flex: none;',
      '  margin-left: auto;',
      '  min-width: 18px;',
      '  height: 18px;',
      '  padding: 0 5px;',
      '  border-radius: 999px;',
      '  corner-shape: round;',
      '  background: var(--dsw-alias-state-error-primary);',
      '  color: var(--dsw-alias-label-on-color, #ffffff);',
      '  font-size: 11px;',
      '  font-weight: 600;',
      '  line-height: 18px;',
      '  text-align: center;',
      '  font-variant-numeric: tabular-nums;',
      '  box-sizing: border-box;',
      '}',
      '.dn-pill-muted {',
      '  background: var(--dsw-alias-interactive-bg-hover, var(--dsw-alias-bg-layer-2));',
      '  color: var(--dsw-alias-label-secondary);',
      '}',
      '.dn-rail-badge {',
      '  position: absolute;',
      '  top: -1px;',
      '  right: -2px;',
      '  min-width: 15px;',
      '  height: 15px;',
      '  padding: 0 4px;',
      '  border-radius: 999px;',
      '  corner-shape: round;',
      '  background: var(--dsw-alias-state-error-primary);',
      '  color: var(--dsw-alias-label-on-color, #ffffff);',
      '  box-shadow: 0 0 0 1.5px var(--dsw-specific-sidebar-fill, var(--dsw-alias-bg-base));',
      '  font-size: 10px;',
      '  font-weight: 600;',
      '  line-height: 15px;',
      '  text-align: center;',
      '  font-variant-numeric: tabular-nums;',
      '  box-sizing: border-box;',
      '  pointer-events: none;',
      '}',
      '.dn-rail-badge-muted {',
      '  background: var(--dsw-alias-interactive-bg-hover, var(--dsw-alias-bg-layer-2));',
      '  color: var(--dsw-alias-label-secondary);',
      '}',
      '.dn-panel {',
      '  position: fixed;',
      '  isolation: isolate;',
      '  z-index: 80;',
      '  display: flex;',
      '  flex-direction: column;',
      '  width: 360px;',
      '  max-width: calc(100vw - 24px);',
      '  overflow: hidden;',
      '  border: 0.5px solid var(--dsw-alias-border-l2);',
      '  border-radius: var(--dsw-radius-lg, 12px);',
      '  box-shadow: var(--dsw-elevation-prominent, 0 12px 32px rgba(0, 0, 0, 0.22));',
      '  color: var(--dsw-alias-label-primary);',
      '}',
      '.dn-panel::before {',
      '  position: absolute;',
      '  z-index: -1;',
      '  inset: 0;',
      '  border-radius: inherit;',
      '  background: var(--dsw-specific-menu, var(--dsw-alias-bg-overlay));',
      '  backdrop-filter: var(--dsw-menu-backdrop-filter, blur(20px));',
      '  -webkit-backdrop-filter: var(--dsw-menu-backdrop-filter, blur(20px));',
      '  content: "";',
      '  pointer-events: none;',
      '}',
      '.dn-panel-head {',
      '  flex: none;',
      '  display: flex;',
      '  align-items: center;',
      '  justify-content: space-between;',
      '  gap: 8px;',
      '  padding: 10px 12px;',
      '  border-bottom: 0.5px solid var(--dsw-alias-border-l2);',
      '}',
      '.dn-panel-title-wrap {',
      '  display: flex;',
      '  align-items: baseline;',
      '  gap: 8px;',
      '  min-width: 0;',
      '}',
      '.dn-panel-title {',
      '  font-size: 14px;',
      '  font-weight: 500;',
      '  line-height: 20px;',
      '  color: var(--dsw-alias-label-primary);',
      '}',
      '.dn-panel-sub {',
      '  font-size: 12px;',
      '  line-height: 16px;',
      '  color: var(--dsw-alias-label-secondary);',
      '  font-variant-numeric: tabular-nums;',
      '}',
      '.dn-panel-head-actions {',
      '  display: inline-flex;',
      '  align-items: center;',
      '  gap: 4px;',
      '  flex: none;',
      '}',
      '.dn-mini-btn {',
      '  display: inline-flex;',
      '  align-items: center;',
      '  gap: 4px;',
      '  height: 26px;',
      '  padding: 0 8px;',
      '  border: 0.5px solid var(--dsw-alias-border-l3, var(--dsw-alias-border-l2));',
      '  border-radius: 7px;',
      '  background: transparent;',
      '  color: var(--dsw-alias-label-secondary);',
      '  font-family: inherit;',
      '  font-size: 12px;',
      '  line-height: 16px;',
      '  cursor: pointer;',
      '  white-space: nowrap;',
      '}',
      '@media (hover: hover) {',
      '  .dn-mini-btn:hover:not(:disabled) {',
      '    background: var(--dsw-alias-interactive-bg-hover, var(--dsw-alias-bg-layer-2));',
      '    color: var(--dsw-alias-label-primary);',
      '  }',
      '}',
      '.dn-mini-btn[data-active="true"] {',
      '  border-color: var(--dsw-alias-border-l3, var(--dsw-alias-border-l2));',
      '  background: var(--dsw-alias-interactive-bg-hover, var(--dsw-alias-bg-layer-2));',
      '  color: var(--dsw-alias-label-primary);',
      '  font-weight: 500;',
      '}',
      '.dn-mini-btn:disabled {',
      '  opacity: 0.45;',
      '  cursor: default;',
      '}',
      '.dn-muted-banner {',
      '  flex: none;',
      '  padding: 7px 12px;',
      '  border-bottom: 0.5px solid var(--dsw-alias-border-l2);',
      '  background: var(--dsw-alias-interactive-bg-hover, var(--dsw-alias-bg-layer-1));',
      '  color: var(--dsw-alias-label-secondary);',
      '  font-size: 12px;',
      '  line-height: 16px;',
      '}',
      '.dn-popover-feedback {',
      '  flex: none;',
      '  padding: 6px 12px;',
      '  border-bottom: 0.5px solid var(--dsw-alias-border-l2);',
      '  color: var(--dsw-alias-label-secondary);',
      '  font-size: 12px;',
      '  line-height: 16px;',
      '}',
      '.dn-panel-body {',
      '  flex: 1;',
      '  min-height: 0;',
      '  overflow-y: auto;',
      '  padding: 6px;',
      '}',
      '.dn-empty {',
      '  display: flex;',
      '  flex-direction: column;',
      '  align-items: center;',
      '  text-align: center;',
      '  gap: 6px;',
      '  padding: 26px 18px;',
      '}',
      '.dn-empty-title {',
      '  margin: 0;',
      '  font-size: 13px;',
      '  font-weight: 500;',
      '  color: var(--dsw-alias-label-primary);',
      '}',
      '.dn-empty-hint {',
      '  margin: 0;',
      '  font-size: 12px;',
      '  line-height: 18px;',
      '  color: var(--dsw-alias-label-secondary);',
      '}',
      '.dn-list {',
      '  list-style: none;',
      '  margin: 0;',
      '  padding: 0;',
      '  display: flex;',
      '  flex-direction: column;',
      '  gap: 2px;',
      '}',
      '.dn-item {',
      '  display: flex;',
      '  align-items: center;',
      '  gap: 6px;',
      '  border-radius: 8px;',
      '}',
      '@media (hover: hover) {',
      '  .dn-item:hover {',
      '    background: var(--dsw-alias-interactive-bg-hover, var(--dsw-alias-bg-layer-2));',
      '  }',
      '}',
      '.dn-item-main {',
      '  flex: 1;',
      '  min-width: 0;',
      '  display: flex;',
      '  align-items: flex-start;',
      '  gap: 8px;',
      '  padding: 8px 8px;',
      '  border: none;',
      '  border-radius: 8px;',
      '  background: transparent;',
      '  color: inherit;',
      '  font-family: inherit;',
      '  text-align: left;',
      '  cursor: pointer;',
      '}',
      '.dn-dot {',
      '  flex: none;',
      '  width: 8px;',
      '  height: 8px;',
      '  margin-top: 5px;',
      '  border-radius: 50%;',
      '  corner-shape: round;',
      '  background: var(--dsw-alias-state-business-primary, var(--dsw-alias-brand-primary));',
      '}',
      '.dn-dot[data-tone="warn"] {',
      '  background: var(--dsw-alias-state-warn-primary);',
      '}',
      '.dn-dot[data-tone="error"] {',
      '  background: var(--dsw-alias-state-error-primary);',
      '}',
      '.dn-item-text {',
      '  flex: 1;',
      '  min-width: 0;',
      '  display: flex;',
      '  flex-direction: column;',
      '  gap: 2px;',
      '}',
      '.dn-item-title {',
      '  font-size: 13px;',
      '  font-weight: 500;',
      '  line-height: 18px;',
      '  color: var(--dsw-alias-label-primary);',
      '  overflow: hidden;',
      '  text-overflow: ellipsis;',
      '  white-space: nowrap;',
      '}',
      '.dn-item-meta {',
      '  display: flex;',
      '  align-items: center;',
      '  gap: 6px;',
      '  font-size: 11px;',
      '  line-height: 16px;',
      '  color: var(--dsw-alias-label-secondary);',
      '  min-width: 0;',
      '}',
      '.dn-item-tag {',
      '  flex: none;',
      '  font-weight: 500;',
      '  color: var(--dsw-alias-state-business-primary, var(--dsw-alias-brand-primary));',
      '}',
      '.dn-item-tag[data-tone="warn"] {',
      '  color: var(--dsw-alias-state-warn-primary);',
      '}',
      '.dn-item-tag[data-tone="error"] {',
      '  color: var(--dsw-alias-state-error-primary);',
      '}',
      '.dn-item-ws {',
      '  min-width: 0;',
      '  overflow: hidden;',
      '  text-overflow: ellipsis;',
      '  white-space: nowrap;',
      '}',
      '.dn-item-check {',
      '  flex: none;',
      '  display: inline-flex;',
      '  align-items: center;',
      '  justify-content: center;',
      '  width: 26px;',
      '  height: 26px;',
      '  margin-right: 6px;',
      '  border: none;',
      '  border-radius: 6px;',
      '  background: transparent;',
      '  color: var(--dsw-alias-label-secondary);',
      '  cursor: pointer;',
      '}',
      '@media (hover: hover) {',
      '  .dn-item-check:hover:not(:disabled) {',
      '    background: var(--dsw-alias-interactive-bg-hover, var(--dsw-alias-bg-layer-2));',
      '    color: var(--dsw-alias-label-primary);',
      '  }',
      '}',
      '.dn-item-check:disabled {',
      '  opacity: 0.4;',
      '  cursor: default;',
      '}',
      '.dn-panel-foot {',
      '  flex: none;',
      '  display: flex;',
      '  align-items: center;',
      '  justify-content: space-between;',
      '  gap: 8px;',
      '  padding: 8px 12px;',
      '  border-top: 0.5px solid var(--dsw-alias-border-l2);',
      '}',
      '.dn-foot-hint {',
      '  font-size: 11px;',
      '  line-height: 16px;',
      '  color: var(--dsw-alias-label-secondary);',
      '  min-width: 0;',
      '  overflow: hidden;',
      '  text-overflow: ellipsis;',
      '  white-space: nowrap;',
      '}',
      /* Settings rows inside Settings -> General -> Notifications */
      '.dn-settings-wrap {',
      '  display: flex;',
      '  flex-direction: column;',
      '  width: 100%;',
      '}',
      '.dn-row {',
      '  display: flex;',
      '  align-items: center;',
      '  justify-content: space-between;',
      '  gap: 16px 20px;',
      '  padding: 16px 0;',
      '  border-bottom: 0.5px solid var(--dsw-alias-border-l2);',
      '}',
      '.dn-row:last-child {',
      '  border-bottom: none;',
      '}',
      '.dn-row-text {',
      '  flex: 1 1 200px;',
      '  min-width: 0;',
      '}',
      '.dn-row-title {',
      '  font-size: 14px;',
      '  line-height: 20px;',
      '  color: var(--dsw-alias-label-primary);',
      '}',
      '.dn-row-desc {',
      '  margin-top: 4px;',
      '  font-size: 12px;',
      '  line-height: 18px;',
      '  color: var(--dsw-alias-label-secondary);',
      '}',
      '@media (max-width: 560px) {',
      '  .dn-row-wrap-narrow {',
      '    flex-direction: column;',
      '    align-items: stretch;',
      '  }',
      '  .dn-row-wrap-narrow .dn-checks {',
      '    justify-content: flex-start;',
      '  }',
      '}',
      '.dn-status-bar {',
      '  display: flex;',
      '  flex-wrap: wrap;',
      '  align-items: center;',
      '  justify-content: space-between;',
      '  gap: 10px 16px;',
      '  padding: 14px 0;',
      '  border-bottom: 0.5px solid var(--dsw-alias-border-l2);',
      '}',
      '.dn-status-pills {',
      '  display: flex;',
      '  flex-wrap: wrap;',
      '  align-items: center;',
      '  gap: 6px 10px;',
      '  font-size: 12px;',
      '  line-height: 18px;',
      '  color: var(--dsw-alias-label-secondary);',
      '}',
      '.dn-status-chip {',
      '  display: inline-flex;',
      '  align-items: center;',
      '  gap: 5px;',
      '  padding: 2px 8px;',
      '  border: 0.5px solid var(--dsw-alias-border-l2);',
      '  border-radius: 999px;',
      '  corner-shape: round;',
      '  background: var(--dsw-alias-interactive-bg-hover, var(--dsw-alias-bg-layer-2));',
      '  color: var(--dsw-alias-label-primary);',
      '  font-size: 12px;',
      '  line-height: 18px;',
      '}',
      '.dn-status-dot {',
      '  width: 6px;',
      '  height: 6px;',
      '  border-radius: 50%;',
      '  corner-shape: round;',
      '  background: var(--dsw-alias-state-success-primary);',
      '}',
      '.dn-status-dot[data-tone="warn"] {',
      '  background: var(--dsw-alias-state-warn-primary);',
      '}',
      '.dn-status-dot[data-tone="error"] {',
      '  background: var(--dsw-alias-state-error-primary);',
      '}',
      '.dn-status-actions {',
      '  display: inline-flex;',
      '  flex-wrap: wrap;',
      '  align-items: center;',
      '  gap: 8px;',
      '}',
      '.dn-btn {',
      '  display: inline-flex;',
      '  align-items: center;',
      '  justify-content: center;',
      '  height: 30px;',
      '  padding: 0 12px;',
      '  border: 0.5px solid var(--dsw-alias-border-l3, var(--dsw-alias-border-l2));',
      '  border-radius: 8px;',
      '  background: transparent;',
      '  color: var(--dsw-alias-label-primary);',
      '  font-family: inherit;',
      '  font-size: 12px;',
      '  font-weight: 500;',
      '  line-height: 16px;',
      '  cursor: pointer;',
      '  white-space: nowrap;',
      '}',
      '@media (hover: hover) {',
      '  .dn-btn:hover:not(:disabled) {',
      '    background: var(--dsw-alias-interactive-bg-hover, var(--dsw-alias-bg-layer-2));',
      '  }',
      '}',
      '.dn-btn:disabled {',
      '  opacity: 0.45;',
      '  cursor: default;',
      '}',
      '.dn-btn-primary {',
      '  border-color: transparent;',
      '  background: var(--dsw-alias-button-primary-fill, var(--dsw-alias-brand-primary));',
      '  color: var(--dsw-alias-label-primary-foreground);',
      '}',
      '@media (hover: hover) {',
      '  .dn-btn-primary:hover:not(:disabled) {',
      '    background: var(--dsw-alias-button-primary-hover, var(--dsw-alias-brand-primary));',
      '  }',
      '}',
      '.dn-feedback {',
      '  flex: 1 0 100%;',
      '  padding-top: 2px;',
      '  font-size: 12px;',
      '  line-height: 18px;',
      '  color: var(--dsw-alias-label-secondary);',
      '}',
      '.dn-switch {',
      '  box-sizing: border-box;',
      '  position: relative;',
      '  flex: 0 0 auto;',
      '  width: 36px;',
      '  height: 20px;',
      '  padding: 2px;',
      '  border: 0;',
      '  border-radius: 999px;',
      '  corner-shape: round;',
      '  background: var(--dsw-alias-border-l3, var(--dsw-alias-border-l2));',
      '  cursor: pointer;',
      '  transition: background-color 120ms ease;',
      '}',
      '.dn-switch[aria-checked="true"] {',
      '  background: var(--dsw-alias-brand-primary);',
      '}',
      '.dn-switch:disabled {',
      '  cursor: default;',
      '  opacity: 0.5;',
      '}',
      '.dn-switch:focus-visible {',
      '  outline: var(--dsw-focus-ring-width, 2px) solid var(--dsw-focus-ring-color, var(--dsw-alias-state-business-primary, var(--dsw-alias-brand-primary)));',
      '  outline-offset: 2px;',
      '}',
      '.dn-switch-thumb {',
      '  display: block;',
      '  width: 16px;',
      '  height: 16px;',
      '  border-radius: 50%;',
      '  corner-shape: round;',
      '  background: var(--dsw-alias-switch-thumb, var(--dsw-alias-label-primary-foreground));',
      '  transition: transform 120ms ease;',
      '}',
      '.dn-switch[aria-checked="true"] .dn-switch-thumb {',
      '  background: var(--dsw-alias-label-primary-foreground);',
      '  transform: translateX(16px);',
      '}',
      '.dn-segment {',
      '  display: inline-flex;',
      '  align-items: center;',
      '  padding: 2px;',
      '  border-radius: 8px;',
      '  background: var(--dsw-alias-interactive-bg-hover, var(--dsw-alias-bg-layer-2));',
      '  border: 0.5px solid var(--dsw-alias-border-l2);',
      '  flex: none;',
      '}',
      '.dn-segment-btn {',
      '  height: 26px;',
      '  padding: 0 10px;',
      '  border: none;',
      '  border-radius: 6px;',
      '  background: transparent;',
      '  color: var(--dsw-alias-label-secondary);',
      '  font-family: inherit;',
      '  font-size: 12px;',
      '  font-weight: 500;',
      '  cursor: pointer;',
      '}',
      '.dn-segment-btn[aria-pressed="true"] {',
      '  background: var(--dsw-alias-bg-layer-1, var(--dsw-alias-bg-base));',
      '  color: var(--dsw-alias-label-primary);',
      '  box-shadow: var(--dsw-elevation-soft, 0 1px 2px rgba(0, 0, 0, 0.1));',
      '}',
      '.dn-segment-btn:disabled {',
      '  opacity: 0.45;',
      '  cursor: default;',
      '}',
      '.dn-checks {',
      '  display: inline-flex;',
      '  flex-wrap: wrap;',
      '  align-items: center;',
      '  justify-content: flex-end;',
      '  gap: 6px;',
      '}',
      '.dn-chip-toggle {',
      '  display: inline-flex;',
      '  align-items: center;',
      '  gap: 5px;',
      '  height: 28px;',
      '  padding: 0 10px;',
      '  border: 0.5px solid var(--dsw-alias-border-l3, var(--dsw-alias-border-l2));',
      '  border-radius: 999px;',
      '  corner-shape: round;',
      '  background: transparent;',
      '  color: var(--dsw-alias-label-secondary);',
      '  font-family: inherit;',
      '  font-size: 12px;',
      '  cursor: pointer;',
      '}',
      '@media (hover: hover) {',
      '  .dn-chip-toggle:hover:not(:disabled) {',
      '    background: var(--dsw-alias-interactive-bg-hover, var(--dsw-alias-bg-layer-2));',
      '    color: var(--dsw-alias-label-primary);',
      '  }',
      '}',
      '.dn-chip-toggle[aria-pressed="true"] {',
      '  border-color: var(--dsw-alias-brand-primary);',
      '  background: var(--dsw-alias-interactive-bg-hover, var(--dsw-alias-bg-layer-2));',
      '  color: var(--dsw-alias-label-primary);',
      '  font-weight: 500;',
      '}',
      '.dn-chip-toggle:disabled {',
      '  opacity: 0.45;',
      '  cursor: default;',
      '}',
      '@media (prefers-reduced-motion: reduce) {',
      '  .dn-switch,',
      '  .dn-switch-thumb {',
      '    transition: none;',
      '  }',
      '}',
    ].join('\n');

    function loadPrefs() {
      try {
        const raw = window.localStorage.getItem(STORAGE_KEY);
        if (!raw) return { ...DEFAULT_PREFS };
        const parsed = JSON.parse(raw);
        if (!parsed || typeof parsed !== 'object') return { ...DEFAULT_PREFS };
        return {
          dockBadgeEnabled: typeof parsed.dockBadgeEnabled === 'boolean' ? parsed.dockBadgeEnabled : DEFAULT_PREFS.dockBadgeEnabled,
          dockBadgeStyle: parsed.dockBadgeStyle === 'dot' ? 'dot' : 'count',
          includePendingInteraction: typeof parsed.includePendingInteraction === 'boolean'
            ? parsed.includePendingInteraction
            : DEFAULT_PREFS.includePendingInteraction,
          desktopNotifyEnabled: typeof parsed.desktopNotifyEnabled === 'boolean'
            ? parsed.desktopNotifyEnabled
            : DEFAULT_PREFS.desktopNotifyEnabled,
          notifyOnComplete: typeof parsed.notifyOnComplete === 'boolean' ? parsed.notifyOnComplete : DEFAULT_PREFS.notifyOnComplete,
          notifyOnError: typeof parsed.notifyOnError === 'boolean' ? parsed.notifyOnError : DEFAULT_PREFS.notifyOnError,
          notifyOnPending: typeof parsed.notifyOnPending === 'boolean' ? parsed.notifyOnPending : DEFAULT_PREFS.notifyOnPending,
          onlyWhenBackground: typeof parsed.onlyWhenBackground === 'boolean' ? parsed.onlyWhenBackground : DEFAULT_PREFS.onlyWhenBackground,
          soundEnabled: typeof parsed.soundEnabled === 'boolean' ? parsed.soundEnabled : DEFAULT_PREFS.soundEnabled,
          titleBadgeEnabled: typeof parsed.titleBadgeEnabled === 'boolean' ? parsed.titleBadgeEnabled : DEFAULT_PREFS.titleBadgeEnabled,
          muted: typeof parsed.muted === 'boolean' ? parsed.muted : DEFAULT_PREFS.muted,
        };
      } catch (_err) {
        return { ...DEFAULT_PREFS };
      }
    }

    function savePrefs(prefs) {
      try {
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify(prefs));
      } catch (_err) {
        // Ignore storage quota or private-mode failures.
      }
    }

    /** Best-effort cross-tab deduplication so multiple open windows do not double-fire alerts. */
    function claimCrossTabAlert(dedupKey) {
      try {
        const now = Date.now();
        const raw = window.localStorage.getItem(ALERT_DEDUP_KEY);
        if (raw) {
          const parsed = JSON.parse(raw);
          if (parsed && parsed.key === dedupKey && now - parsed.at < ALERT_DEDUP_TTL_MS) {
            return false;
          }
        }
        window.localStorage.setItem(ALERT_DEDUP_KEY, JSON.stringify({ key: dedupKey, at: now }));
      } catch (_err) {
        // If localStorage is unavailable, allow the alert.
      }
      return true;
    }

    function basenameOf(filePath) {
      if (!filePath || typeof filePath !== 'string') return '';
      const trimmed = filePath.replace(/[\\/]+$/, '');
      const idx = Math.max(trimmed.lastIndexOf('/'), trimmed.lastIndexOf('\\'));
      return idx >= 0 ? trimmed.slice(idx + 1) : trimmed;
    }

    function formatRelativeTime(timestamp, now, t) {
      if (!timestamp || !Number.isFinite(timestamp)) return '';
      const diffMs = Math.max(0, now - timestamp);
      const mins = Math.floor(diffMs / 60_000);
      if (mins < 1) return t('time.now');
      if (mins < 60) return t('time.minutes', { n: mins });
      const hours = Math.floor(mins / 60);
      if (hours < 24) return t('time.hours', { n: hours });
      const days = Math.floor(hours / 24);
      return t('time.days', { n: days });
    }

    function classifyPendingKind(kind) {
      const k = String(kind || '').toLowerCase();
      if (k.includes('approval') || k.includes('permission')) return 'approval';
      if (k.includes('question') || k.includes('ask')) return 'question';
      if (k.includes('plan')) return 'plan';
      return 'pending';
    }

    function pendingStatusLabel(kind, t) {
      const cls = classifyPendingKind(kind);
      if (cls === 'approval') return t('status.approval');
      if (cls === 'question') return t('status.question');
      if (cls === 'plan') return t('status.planReview');
      return t('status.pending');
    }

    function pendingNotifyTitle(kind, t) {
      const cls = classifyPendingKind(kind);
      if (cls === 'approval') return t('notify.approval.title');
      if (cls === 'question') return t('notify.question.title');
      if (cls === 'plan') return t('notify.plan.title');
      return t('notify.pending.title');
    }

    function resolveItemTitle(item, t) {
      return item.rawTitle || t('session.untitled');
    }

    function resolveWorkspaceTitle(item, t) {
      if (item.workspaceKind === 'default') return t('workspace.default');
      if (item.workspaceKind === 'named') return item.workspaceName;
      return t('workspace.ungrouped');
    }

    function formatFeedbackMessage(fb, t) {
      if (!fb) return '';
      if (fb.type === 'test') {
        const badgeNote = fb.badgeStatus === 'previewed'
          ? t('feedback.badgePreviewed')
          : fb.badgeStatus === 'active'
            ? t('feedback.badgeActive', { count: fb.liveCount })
            : fb.badgeStatus === 'disabled'
              ? t('feedback.badgeDisabled')
              : t('feedback.badgeUnavailable');
        const notifyNote = fb.notifyStatus === 'sent'
          ? t('feedback.notifySent')
          : fb.notifyStatus === 'denied'
            ? t('feedback.notifyDenied')
            : fb.notifyStatus === 'unsupported'
              ? t('feedback.notifyUnsupported')
              : t('feedback.notifyOff');
        return t('feedback.testSent', { badgeNote, notifyNote });
      }
      if (fb.type === 'markedAll') {
        return fb.failed ? t('feedback.markFailed') : t('feedback.markedAllRead', { count: fb.count });
      }
      if (fb.type === 'markFailed') {
        return t('feedback.markFailed');
      }
      return '';
    }

    function isPageInBackground() {
      if (typeof document === 'undefined') return false;
      return document.visibilityState !== 'visible' || !document.hasFocus();
    }

    function supportsAppBadge() {
      return typeof navigator !== 'undefined'
        && typeof navigator.setAppBadge === 'function'
        && typeof navigator.clearAppBadge === 'function';
    }

    function getNotificationPermission() {
      if (typeof window === 'undefined' || typeof window.Notification === 'undefined') return 'unsupported';
      try {
        return window.Notification.permission || 'default';
      } catch (_err) {
        return 'unsupported';
      }
    }

    function IconBell({ size = 16, muted = false }) {
      if (muted) {
        return h(
          'svg',
          {
            width: size,
            height: size,
            viewBox: '0 0 24 24',
            fill: 'none',
            stroke: 'currentColor',
            strokeWidth: 1.8,
            strokeLinecap: 'round',
            strokeLinejoin: 'round',
            'aria-hidden': 'true',
          },
          h('path', { d: 'M13.73 21a2 2 0 0 1-3.46 0' }),
          h('path', { d: 'M18.63 13A17.89 17.89 0 0 1 18 8' }),
          h('path', { d: 'M6.26 6.26A5.86 5.86 0 0 0 6 8c0 7-3 9-3 9h14' }),
          h('path', { d: 'M18 8a6 6 0 0 0-9.33-5' }),
          h('line', { x1: '2', y1: '2', x2: '22', y2: '22' }),
        );
      }
      return h(
        'svg',
        {
          width: size,
          height: size,
          viewBox: '0 0 24 24',
          fill: 'none',
          stroke: 'currentColor',
          strokeWidth: 1.8,
          strokeLinecap: 'round',
          strokeLinejoin: 'round',
          'aria-hidden': 'true',
        },
        h('path', { d: 'M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9' }),
        h('path', { d: 'M13.73 21a2 2 0 0 1-3.46 0' }),
      );
    }

    function IconCheck({ size = 14 }) {
      return h(
        'svg',
        {
          width: size,
          height: size,
          viewBox: '0 0 24 24',
          fill: 'none',
          stroke: 'currentColor',
          strokeWidth: 2,
          strokeLinecap: 'round',
          strokeLinejoin: 'round',
          'aria-hidden': 'true',
        },
        h('polyline', { points: '20 6 9 17 4 12' }),
      );
    }

    function SwitchControl({ checked, onChange, label, disabled = false }) {
      return h(
        'button',
        {
          type: 'button',
          role: 'switch',
          'aria-checked': Boolean(checked),
          'aria-label': label,
          disabled,
          className: 'dn-switch',
          onClick: () => { onChange(!checked); },
        },
        h('span', { className: 'dn-switch-thumb' }),
      );
    }

    /** Synthesizes gentle Web Audio chimes with zero external audio assets. */
    class ChimePlayer {
      constructor() {
        this.audioCtx = null;
        this.lastPlayedAt = 0;
      }

      /** Plays a chime and returns true only when Web Audio actually ran. */
      async play(kind, force = false) {
        if (typeof window === 'undefined') return false;
        const now = Date.now();
        if (!force && now - this.lastPlayedAt < SOUND_COOLDOWN_MS) return false;
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (!AudioCtx) return false;
        try {
          if (!this.audioCtx || this.audioCtx.state === 'closed') {
            this.audioCtx = new AudioCtx();
          }
          const ctx = this.audioCtx;
          if (ctx.state === 'suspended') {
            await ctx.resume().catch(() => {});
          }
          if (ctx.state !== 'running') return false;
          this.lastPlayedAt = now;
          const start = ctx.currentTime + 0.01;
          const notes = kind === 'error'
            ? [
                { freq: 392.0, offset: 0, dur: 0.14, gain: 0.08, type: 'triangle' },
                { freq: 311.13, offset: 0.12, dur: 0.22, gain: 0.075, type: 'triangle' },
              ]
            : kind === 'pending'
              ? [
                  { freq: 659.25, offset: 0, dur: 0.11, gain: 0.07, type: 'sine' },
                  { freq: 880.0, offset: 0.11, dur: 0.18, gain: 0.075, type: 'sine' },
                ]
              : [
                  { freq: 523.25, offset: 0, dur: 0.12, gain: 0.065, type: 'sine' },
                  { freq: 659.25, offset: 0.10, dur: 0.20, gain: 0.07, type: 'sine' },
                ];

          for (const note of notes) {
            const osc = ctx.createOscillator();
            const gain = ctx.createGain();
            osc.type = note.type;
            osc.frequency.setValueAtTime(note.freq, start + note.offset);
            gain.gain.setValueAtTime(0.0001, start + note.offset);
            gain.gain.exponentialRampToValueAtTime(note.gain, start + note.offset + 0.018);
            gain.gain.exponentialRampToValueAtTime(0.0001, start + note.offset + note.dur);
            osc.connect(gain);
            gain.connect(ctx.destination);
            osc.start(start + note.offset);
            osc.stop(start + note.offset + note.dur + 0.02);
          }
          return true;
        } catch (_err) {
          return false;
        }
      }

      dispose() {
        if (this.audioCtx && this.audioCtx.state !== 'closed') {
          void this.audioCtx.close().catch(() => {});
        }
        this.audioCtx = null;
      }
    }

    /** Core reactive engine coordinating Dock badge, title counter, desktop banners, and sound. */
    class NotificationEngine {
      constructor(ctx, t) {
        this.ctx = ctx;
        this.t = t;
        this.prefs = loadPrefs();
        this.listeners = new Set();
        this.chime = new ChimePlayer();
        this.disposed = false;
        this.hasInitialBaseline = false;
        this.prevBySession = new Map();
        this.activeNotifications = new Map();
        this.lastBadgeKey = null;
        this.previewCount = null;
        this.previewTimer = null;
        this.appliedPrefix = '';
        this.baseTitle = typeof document !== 'undefined'
          ? String(document.title || 'DeepSeek Harness')
          : 'DeepSeek Harness';
        this.titleObserver = null;
        this.updatingTitle = false;
        this.snapshot = {
          prefs: this.prefs,
          items: [],
          unreadCount: 0,
          pendingCount: 0,
          badgeCount: 0,
          readingReady: false,
          badgeSupported: supportsAppBadge(),
          notificationPermission: getNotificationPermission(),
        };
      }

      start() {
        const sessionStatus = this.ctx.uiSession.sessionStatus;
        const sessionsList = this.ctx.sessions.list;
        const workspacesList = this.ctx.workspaces.list;

        const onUpdate = () => {
          if (this.disposed) return;
          this.reconcile();
        };

        const unsubStatus = sessionStatus.subscribe(onUpdate);
        const unsubReady = sessionStatus.readingReady.subscribe(onUpdate);
        const unsubSessions = sessionsList.subscribe(onUpdate);
        const unsubWorkspaces = workspacesList.subscribe(onUpdate);
        const unsubLocale = typeof this.ctx.locale.subscribe === 'function'
          ? this.ctx.locale.subscribe(onUpdate)
          : () => {};

        const onFocus = () => {
          if (this.disposed) return;
          this.reconcile();
        };
        const onStorage = (event) => {
          if (this.disposed || event.key !== STORAGE_KEY) return;
          this.prefs = loadPrefs();
          this.reconcile();
        };
        const onPageHide = () => {
          this.clearDockBadge();
        };

        window.addEventListener('focus', onFocus);
        document.addEventListener('visibilitychange', onFocus);
        window.addEventListener('storage', onStorage);
        window.addEventListener('pagehide', onPageHide);

        // Observe <title> or <head> updates so our exact prefix stays accurate without stripping real titles.
        if (typeof MutationObserver !== 'undefined' && document.head) {
          const syncTitleFromDom = () => {
            if (this.disposed || this.updatingTitle) return;
            const current = String(document.title || '');
            const stripped = this.appliedPrefix && current.startsWith(this.appliedPrefix)
              ? current.slice(this.appliedPrefix.length)
              : current;
            if (stripped && stripped !== this.baseTitle) {
              this.baseTitle = stripped;
            }
            this.applyDocumentTitle(this.snapshot.badgeCount);
          };
          const titleEl = document.querySelector('title');
          this.titleObserver = new MutationObserver(syncTitleFromDom);
          if (titleEl) {
            this.titleObserver.observe(titleEl, { childList: true, characterData: true, subtree: true });
          } else {
            this.titleObserver.observe(document.head, { childList: true, subtree: true });
          }
        }

        this.reconcile();

        return () => {
          this.disposed = true;
          unsubStatus();
          unsubReady();
          unsubSessions();
          unsubWorkspaces();
          unsubLocale();
          window.removeEventListener('focus', onFocus);
          document.removeEventListener('visibilitychange', onFocus);
          window.removeEventListener('storage', onStorage);
          window.removeEventListener('pagehide', onPageHide);
          if (this.titleObserver) {
            this.titleObserver.disconnect();
            this.titleObserver = null;
          }
          if (this.previewTimer !== null) {
            window.clearTimeout(this.previewTimer);
            this.previewTimer = null;
          }
          for (const notif of this.activeNotifications.values()) {
            try { notif.close(); } catch (_err) {}
          }
          this.activeNotifications.clear();
          this.chime.dispose();
          this.clearDockBadge();
          this.restoreDocumentTitle();
        };
      }

      getSnapshot() {
        return this.snapshot;
      }

      subscribe(listener) {
        this.listeners.add(listener);
        return () => {
          this.listeners.delete(listener);
        };
      }

      emit() {
        for (const fn of this.listeners) {
          try {
            fn();
          } catch (_err) {
            // Isolate subscriber errors.
          }
        }
      }

      updatePrefs(patch) {
        this.prefs = { ...this.prefs, ...patch };
        savePrefs(this.prefs);
        this.reconcile();
      }

      async requestNotificationPermission() {
        if (typeof window === 'undefined' || typeof window.Notification === 'undefined') {
          return 'unsupported';
        }
        try {
          const result = await window.Notification.requestPermission();
          this.reconcile();
          return result;
        } catch (_err) {
          this.reconcile();
          return getNotificationPermission();
        }
      }

      async markSessionRead(sessionId) {
        const sessionStatus = this.ctx.uiSession.sessionStatus;
        await sessionStatus.mark(sessionId, false);
        const existing = this.activeNotifications.get(sessionId);
        if (existing) {
          try { existing.close(); } catch (_err) {}
          this.activeNotifications.delete(sessionId);
        }
      }

      async markAllRead() {
        const sessionStatus = this.ctx.uiSession.sessionStatus;
        const unreadIds = this.snapshot.items.filter((it) => it.unread).map((it) => it.id);
        let okCount = 0;
        let failed = false;
        for (const id of unreadIds) {
          try {
            await sessionStatus.mark(id, false);
            okCount += 1;
            const existing = this.activeNotifications.get(id);
            if (existing) {
              try { existing.close(); } catch (_err) {}
              this.activeNotifications.delete(id);
            }
          } catch (_err) {
            failed = true;
          }
        }
        return { count: okCount, failed };
      }

      openSession(sessionId) {
        try {
          window.focus();
        } catch (_err) {}
        this.ctx.uiWorkspace.openSession(sessionId);
      }

      async sendTestNotification() {
        const badgeSupported = supportsAppBadge();
        let badgeStatus = 'unsupported';
        if (badgeSupported) {
          if (!this.prefs.dockBadgeEnabled) {
            badgeStatus = 'disabled';
          } else {
            const liveCount = this.snapshot.badgeCount;
            if (liveCount === 0) {
              badgeStatus = 'previewed';
              this.previewCount = 1;
              if (this.previewTimer !== null) window.clearTimeout(this.previewTimer);
              this.applyDockBadge(1, true);
              this.previewTimer = window.setTimeout(() => {
                this.previewTimer = null;
                this.previewCount = null;
                if (!this.disposed) this.applyDockBadge(this.snapshot.badgeCount, true);
              }, PREVIEW_BADGE_MS);
            } else {
              badgeStatus = 'active';
              this.applyDockBadge(liveCount, true);
            }
          }
        }

        let chimePlayed = false;
        if (this.prefs.soundEnabled) {
          chimePlayed = await this.chime.play('complete', true);
        }

        let notifyStatus = 'off';
        if (!this.prefs.desktopNotifyEnabled) {
          notifyStatus = 'off';
        } else if (typeof window === 'undefined' || typeof window.Notification === 'undefined') {
          notifyStatus = 'unsupported';
        } else {
          let perm = getNotificationPermission();
          if (perm === 'default') {
            perm = await this.requestNotificationPermission();
          }
          if (perm === 'granted') {
            try {
              const notif = new window.Notification(this.t('notify.test.title'), {
                body: this.t('notify.test.body'),
                tag: 'dsh-dock-notifications-test',
                silent: chimePlayed,
              });
              notif.onclick = () => {
                try { window.focus(); } catch (_err) {}
                try { notif.close(); } catch (_err) {}
              };
              notifyStatus = 'sent';
            } catch (_err) {
              notifyStatus = 'denied';
            }
          } else {
            notifyStatus = 'denied';
          }
        }

        return {
          badgeStatus,
          liveCount: this.snapshot.badgeCount,
          notifyStatus,
        };
      }

      reconcile() {
        const sessionStatus = this.ctx.uiSession.sessionStatus;
        const statusMap = sessionStatus.getSnapshot();
        const readingReady = Boolean(sessionStatus.readingReady.getSnapshot());
        const sessionsState = this.ctx.sessions.list.getSnapshot();
        const workspacesState = this.ctx.workspaces.list.getSnapshot();

        const archivedSet = new Set((workspacesState && workspacesState.archivedSessionIds) || []);
        const wsItems = (workspacesState && workspacesState.items) || [];
        const sessionToWsMeta = new Map();
        for (const ws of wsItems) {
          const rawTitle = ws && ws.title ? ws.title.trim() : '';
          const meta = rawTitle === 'default-workspace'
            ? { kind: 'default', name: '' }
            : (rawTitle || basenameOf(ws && ws.path))
              ? { kind: 'named', name: rawTitle || basenameOf(ws && ws.path) }
              : { kind: 'ungrouped', name: '' };
          const sids = (ws && ws.sessionIds) || [];
          for (const sid of sids) {
            if (!sessionToWsMeta.has(sid)) sessionToWsMeta.set(sid, meta);
          }
        }

        const byId = (sessionsState && sessionsState.byId) || {};
        const sessionsPhaseReady = sessionsState && sessionsState.phase === 'ready';
        const includePending = Boolean(this.prefs.includePendingInteraction);

        const nextTracked = new Map();
        const attentionItems = [];
        let unreadCount = 0;
        let pendingCount = 0;
        let badgeCount = 0;

        if (statusMap && typeof statusMap.forEach === 'function') {
          statusMap.forEach((st, id) => {
            if (!st) return;
            const summary = byId[id];
            if (!summary) return;
            if (summary.origin === 'subagent' || summary.origin === 'side') return;
            if (summary.blank) return;
            if (archivedSet.has(id)) return;

            const unread = Boolean(st.completionUnread);
            const failed = Boolean(st.completionFailed);
            const pending = st.pendingInteraction || null;
            const pendingKey = pending && pending.key ? String(pending.key) : '';
            const pendingKind = pending && pending.kind ? String(pending.kind) : '';

            nextTracked.set(id, { unread, failed, pendingKey, pendingKind });

            if (unread) unreadCount += 1;
            if (pending) pendingCount += 1;

            const countsForBadge = unread || (includePending && Boolean(pending));
            if (countsForBadge) {
              badgeCount += 1;
              const rawTitle = summary.title && typeof summary.title === 'string' ? summary.title.trim() : '';
              const wsMeta = sessionToWsMeta.get(id)
                || (summary.cwd ? { kind: 'named', name: basenameOf(summary.cwd) } : { kind: 'ungrouped', name: '' });
              attentionItems.push({
                id,
                rawTitle,
                workspaceKind: wsMeta.kind,
                workspaceName: wsMeta.name,
                unread,
                failed,
                pendingKind,
                pendingKey,
                updatedAt: Number.isFinite(summary.updatedAt) ? summary.updatedAt : 0,
              });
            }
          });
        }

        // Priority sort: pending interactions first, then failed, then unread completions; newest first within group.
        attentionItems.sort((a, b) => {
          const rankA = a.pendingKind ? 0 : (a.failed ? 1 : 2);
          const rankB = b.pendingKind ? 0 : (b.failed ? 1 : 2);
          if (rankA !== rankB) return rankA - rankB;
          if (a.updatedAt !== b.updatedAt) return b.updatedAt - a.updatedAt;
          return a.id < b.id ? -1 : a.id > b.id ? 1 : 0;
        });

        // Cold-start baseline gating: avoid spamming on mount, while preserving prevBySession across transient drops.
        const fullyReady = readingReady && sessionsPhaseReady;
        if (!this.hasInitialBaseline) {
          this.prevBySession = nextTracked;
          if (fullyReady) this.hasInitialBaseline = true;
        } else if (fullyReady) {
          this.handleTransitions(nextTracked, byId, sessionToWsMeta);
          this.prevBySession = nextTracked;
        }

        // Clean up any orphaned OS notifications (e.g. session archived, deleted, or read).
        for (const [id, notif] of this.activeNotifications.entries()) {
          const curr = nextTracked.get(id);
          if (!curr || (!curr.unread && !curr.pendingKey)) {
            try { notif.close(); } catch (_err) {}
            this.activeNotifications.delete(id);
          }
        }

        this.snapshot = {
          prefs: this.prefs,
          items: attentionItems,
          unreadCount,
          pendingCount,
          badgeCount,
          readingReady,
          badgeSupported: supportsAppBadge(),
          notificationPermission: getNotificationPermission(),
        };

        const effectiveBadgeCount = this.previewCount !== null && badgeCount === 0
          ? this.previewCount
          : badgeCount;
        this.applyDockBadge(effectiveBadgeCount, false);
        this.applyDocumentTitle(badgeCount);
        this.emit();
      }

      handleTransitions(nextTracked, byId, sessionToWsMeta) {
        for (const [id, curr] of nextTracked.entries()) {
          const prev = this.prevBySession.get(id) || { unread: false, failed: false, pendingKey: '', pendingKind: '' };
          const summary = byId[id];
          const rawTitle = summary && typeof summary.title === 'string' ? summary.title.trim() : '';
          const sessionTitle = rawTitle || this.t('session.untitled');
          const wsMeta = sessionToWsMeta.get(id)
            || (summary && summary.cwd ? { kind: 'named', name: basenameOf(summary.cwd) } : null);
          const wsTitle = wsMeta
            ? (wsMeta.kind === 'default' ? this.t('workspace.default') : wsMeta.name)
            : '';
          const body = wsTitle ? `${sessionTitle} · ${wsTitle}` : sessionTitle;

          if (curr.pendingKey && curr.pendingKey !== prev.pendingKey) {
            if (this.prefs.notifyOnPending) {
              void this.dispatchAlert({
                sessionId: id,
                dedupKey: `pending:${id}:${curr.pendingKey}`,
                kind: 'pending',
                title: pendingNotifyTitle(curr.pendingKind, this.t),
                body,
              });
            }
            continue;
          }

          if (curr.unread && curr.failed && (!prev.unread || !prev.failed)) {
            if (this.prefs.notifyOnError) {
              void this.dispatchAlert({
                sessionId: id,
                dedupKey: `error:${id}:${summary && summary.updatedAt ? summary.updatedAt : '1'}`,
                kind: 'error',
                title: this.t('notify.error.title'),
                body,
              });
            }
            continue;
          }

          if (curr.unread && !curr.failed && !prev.unread) {
            if (this.prefs.notifyOnComplete) {
              void this.dispatchAlert({
                sessionId: id,
                dedupKey: `complete:${id}:${summary && summary.updatedAt ? summary.updatedAt : '1'}`,
                kind: 'complete',
                title: this.t('notify.complete.title'),
                body,
              });
            }
          }
        }
      }

      async dispatchAlert({ sessionId, dedupKey, kind, title, body }) {
        if (this.disposed || this.prefs.muted) return;
        if (this.prefs.onlyWhenBackground && !isPageInBackground()) return;
        if (!claimCrossTabAlert(dedupKey)) return;

        let chimePlayed = false;
        if (this.prefs.soundEnabled) {
          chimePlayed = await this.chime.play(kind, false);
        }

        if (this.disposed || !this.prefs.desktopNotifyEnabled) return;
        if (typeof window === 'undefined' || typeof window.Notification === 'undefined') return;
        if (getNotificationPermission() !== 'granted') return;

        try {
          const prevNotif = this.activeNotifications.get(sessionId);
          if (prevNotif) {
            try { prevNotif.close(); } catch (_err) {}
          }
          const notif = new window.Notification(title, {
            body,
            tag: `dsh-session-${sessionId}`,
            silent: chimePlayed,
          });
          this.activeNotifications.set(sessionId, notif);
          notif.onclick = () => {
            try { window.focus(); } catch (_err) {}
            this.openSession(sessionId);
            try { notif.close(); } catch (_err) {}
            if (this.activeNotifications.get(sessionId) === notif) {
              this.activeNotifications.delete(sessionId);
            }
          };
          notif.onclose = () => {
            if (this.activeNotifications.get(sessionId) === notif) {
              this.activeNotifications.delete(sessionId);
            }
          };
        } catch (_err) {
          // Notification API may throw if blocked by OS settings.
        }
      }

      applyDockBadge(count, force) {
        if (!supportsAppBadge()) return;
        const enabled = Boolean(this.prefs.dockBadgeEnabled);
        const style = this.prefs.dockBadgeStyle === 'dot' ? 'dot' : 'count';
        const effective = enabled && count > 0 ? (style === 'dot' ? 'dot' : String(count)) : 'clear';
        if (!force && effective === this.lastBadgeKey) return;
        this.lastBadgeKey = effective;
        try {
          if (effective === 'clear') {
            void navigator.clearAppBadge().catch(() => {});
          } else if (effective === 'dot') {
            void navigator.setAppBadge().catch(() => {});
          } else {
            void navigator.setAppBadge(count).catch(() => {});
          }
        } catch (_err) {
          // Ignore platform badge failures.
        }
      }

      clearDockBadge() {
        this.lastBadgeKey = 'clear';
        if (!supportsAppBadge()) return;
        try {
          void navigator.clearAppBadge().catch(() => {});
        } catch (_err) {}
      }

      applyDocumentTitle(count) {
        if (typeof document === 'undefined') return;
        const nextPrefix = this.prefs.titleBadgeEnabled && count > 0 ? `(${count}) ` : '';
        const desired = `${nextPrefix}${this.baseTitle}`;
        if (document.title === desired && this.appliedPrefix === nextPrefix) return;
        this.updatingTitle = true;
        try {
          this.appliedPrefix = nextPrefix;
          document.title = desired;
        } finally {
          this.updatingTitle = false;
        }
      }

      restoreDocumentTitle() {
        if (typeof document === 'undefined') return;
        this.updatingTitle = true;
        try {
          this.appliedPrefix = '';
          document.title = this.baseTitle;
        } finally {
          this.updatingTitle = false;
        }
      }
    }

    function useEngineSnapshot(engine) {
      const [snap, setSnap] = useState(() => engine.getSnapshot());
      useEffect(() => {
        setSnap(engine.getSnapshot());
        return engine.subscribe(() => {
          setSnap(engine.getSnapshot());
        });
      }, [engine]);
      return snap;
    }

    function SidebarNotificationsAction({ wide, useDocumentPortal, engine, t }) {
      const DocumentPortal = useDocumentPortal();
      const snap = useEngineSnapshot(engine);
      const [open, setOpen] = useState(false);
      const [anchor, setAnchor] = useState(null);
      const [busyAll, setBusyAll] = useState(false);
      const [busyRowId, setBusyRowId] = useState(null);
      const [popoverFeedback, setPopoverFeedback] = useState(null);
      const [now, setNow] = useState(() => Date.now());
      const rootRef = useRef(null);
      const triggerRef = useRef(null);
      const panelRef = useRef(null);

      useEffect(() => {
        if (!open) {
          setPopoverFeedback(null);
          return;
        }
        setNow(Date.now());
        const interval = window.setInterval(() => { setNow(Date.now()); }, 30_000);
        return () => { window.clearInterval(interval); };
      }, [open]);

      useEffect(() => {
        if (!popoverFeedback) return;
        const timer = window.setTimeout(() => { setPopoverFeedback(null); }, 4500);
        return () => { window.clearTimeout(timer); };
      }, [popoverFeedback]);

      const computeAnchor = useCallback(() => {
        const el = rootRef.current;
        if (!el) return;
        const rect = el.getBoundingClientRect();
        const left = Math.max(12, Math.min(rect.left, window.innerWidth - 372));
        const bottom = Math.max(12, window.innerHeight - rect.top + 8);
        const maxHeight = Math.min(480, Math.max(180, Math.floor(rect.top - 20)));
        setAnchor({ left: `${left}px`, bottom: `${bottom}px`, maxHeight: `${maxHeight}px` });
      }, []);

      useLayoutEffect(() => {
        if (!open) return;
        computeAnchor();
        window.addEventListener('resize', computeAnchor);
        return () => { window.removeEventListener('resize', computeAnchor); };
      }, [open, wide, computeAnchor]);

      useEffect(() => {
        if (!open) return;
        // Move keyboard focus into the opened dialog container.
        if (panelRef.current) panelRef.current.focus({ preventScroll: true });
        const onPointerDown = (event) => {
          const target = event.target;
          if (rootRef.current && rootRef.current.contains(target)) return;
          if (panelRef.current && panelRef.current.contains(target)) return;
          setOpen(false);
        };
        document.addEventListener('pointerdown', onPointerDown, true);
        return () => {
          document.removeEventListener('pointerdown', onPointerDown, true);
        };
      }, [open]);

      const handlePortalKeyDownCapture = useCallback((event) => {
        if (event.key === 'Escape') {
          event.stopPropagation();
          setOpen(false);
          if (triggerRef.current) triggerRef.current.focus();
        }
      }, []);

      const count = snap.badgeCount;
      const badgeLabel = count > 99 ? '99+' : String(count);
      const triggerAria = count > 0
        ? t('sidebar.triggerAriaCount', { count })
        : t('sidebar.triggerAria');

      const handleMarkAll = async () => {
        setBusyAll(true);
        try {
          const res = await engine.markAllRead();
          setPopoverFeedback({ type: 'markedAll', count: res.count, failed: res.failed });
        } finally {
          setBusyAll(false);
        }
      };

      const handleMarkOne = async (sessionId) => {
        if (busyRowId === sessionId || !snap.readingReady) return;
        setBusyRowId(sessionId);
        try {
          await engine.markSessionRead(sessionId);
        } catch (_err) {
          setPopoverFeedback({ type: 'markFailed' });
        } finally {
          setBusyRowId((curr) => (curr === sessionId ? null : curr));
        }
      };

      const handleToggleMute = () => {
        engine.updatePrefs({ muted: !snap.prefs.muted });
      };

      const handleTest = async () => {
        const res = await engine.sendTestNotification();
        setPopoverFeedback({ type: 'test', ...res });
      };

      const feedbackText = formatFeedbackMessage(popoverFeedback, t);

      return h(
        'div',
        {
          ref: rootRef,
          className: wide ? 'dn-layer' : 'dn-layer dn-rail',
        },
        open && anchor && h(
          DocumentPortal,
          { onKeyDownCapture: handlePortalKeyDownCapture },
          h(
            'section',
            {
              ref: panelRef,
              tabIndex: -1,
              className: 'dn-panel',
              style: anchor,
              role: 'dialog',
              'aria-label': t('popover.title'),
            },
            h(
              'header',
              { className: 'dn-panel-head' },
              h(
                'div',
                { className: 'dn-panel-title-wrap' },
                h('span', { className: 'dn-panel-title' }, t('popover.title')),
                count > 0 && h('span', { className: 'dn-panel-sub' }, t('popover.count', { count })),
              ),
              h(
                'div',
                { className: 'dn-panel-head-actions' },
                h(
                  'button',
                  {
                    type: 'button',
                    className: 'dn-mini-btn',
                    'data-active': snap.prefs.muted ? 'true' : undefined,
                    onClick: handleToggleMute,
                  },
                  snap.prefs.muted ? t('popover.unmute') : t('popover.mute'),
                ),
                snap.unreadCount > 0 && h(
                  'button',
                  {
                    type: 'button',
                    className: 'dn-mini-btn',
                    disabled: busyAll || !snap.readingReady,
                    onClick: () => { void handleMarkAll(); },
                  },
                  t('popover.markAllRead'),
                ),
              ),
            ),
            snap.prefs.muted && h(
              'div',
              { className: 'dn-muted-banner' },
              t('popover.mutedHint'),
            ),
            feedbackText && h(
              'div',
              { className: 'dn-popover-feedback', role: 'status' },
              feedbackText,
            ),
            h(
              'div',
              { className: 'dn-panel-body' },
              snap.items.length === 0
                ? h(
                    'div',
                    { className: 'dn-empty' },
                    h('p', { className: 'dn-empty-title' }, t('popover.emptyTitle')),
                    h('p', { className: 'dn-empty-hint' }, t('popover.emptyHint')),
                  )
                : h(
                    'ul',
                    { className: 'dn-list' },
                    snap.items.map((item) => {
                      const tone = item.pendingKind ? 'warn' : (item.failed ? 'error' : 'info');
                      const statusLabel = item.pendingKind
                        ? pendingStatusLabel(item.pendingKind, t)
                        : (item.failed ? t('status.failed') : t('status.unread'));
                      const titleText = resolveItemTitle(item, t);
                      const wsTitle = resolveWorkspaceTitle(item, t);
                      const relTime = formatRelativeTime(item.updatedAt, now, t);
                      return h(
                        'li',
                        { key: item.id, className: 'dn-item' },
                        h(
                          'button',
                          {
                            type: 'button',
                            className: 'dn-item-main',
                            onClick: () => {
                              setOpen(false);
                              engine.openSession(item.id);
                            },
                          },
                          h('span', { className: 'dn-dot', 'data-tone': tone }),
                          h(
                            'span',
                            { className: 'dn-item-text' },
                            h('span', { className: 'dn-item-title', title: titleText }, titleText),
                            h(
                              'span',
                              { className: 'dn-item-meta' },
                              h('span', { className: 'dn-item-tag', 'data-tone': tone }, statusLabel),
                              wsTitle && h('span', null, '·'),
                              wsTitle && h('span', { className: 'dn-item-ws', title: wsTitle }, wsTitle),
                              relTime && h('span', null, '·'),
                              relTime && h('span', { style: { flex: 'none' } }, relTime),
                            ),
                          ),
                        ),
                        item.unread && h(
                          'button',
                          {
                            type: 'button',
                            className: 'dn-item-check',
                            disabled: !snap.readingReady || busyRowId === item.id,
                            title: t('popover.markRead'),
                            'aria-label': t('popover.markRead'),
                            onClick: (event) => {
                              event.stopPropagation();
                              void handleMarkOne(item.id);
                            },
                          },
                          h(IconCheck, { size: 14 }),
                        ),
                      );
                    }),
                  ),
            ),
            h(
              'footer',
              { className: 'dn-panel-foot' },
              h('span', { className: 'dn-foot-hint', title: t('popover.settingsHint') }, t('popover.settingsHint')),
              h(
                'button',
                {
                  type: 'button',
                  className: 'dn-mini-btn',
                  onClick: () => { void handleTest(); },
                },
                t('popover.test'),
              ),
            ),
          ),
        ),
        h(
          'button',
          {
            ref: triggerRef,
            type: 'button',
            className: 'dn-trigger',
            'data-open': open ? 'true' : undefined,
            'data-has-unread': count > 0 ? 'true' : undefined,
            'aria-label': triggerAria,
            'aria-expanded': open,
            title: wide ? undefined : triggerAria,
            onClick: () => { setOpen((prev) => !prev); },
          },
          h(
            'span',
            { className: 'dn-trigger-icon' },
            h(IconBell, { size: wide ? 16 : 18, muted: snap.prefs.muted }),
          ),
          wide && h('span', { className: 'dn-trigger-label' }, t('sidebar.trigger')),
          wide && count > 0 && h(
            'span',
            { className: snap.prefs.muted ? 'dn-pill dn-pill-muted' : 'dn-pill' },
            badgeLabel,
          ),
          !wide && count > 0 && h(
            'span',
            { className: snap.prefs.muted ? 'dn-rail-badge dn-rail-badge-muted' : 'dn-rail-badge' },
            badgeLabel,
          ),
        ),
      );
    }

    function SettingsNotificationRows({ engine, t }) {
      const snap = useEngineSnapshot(engine);
      const prefs = snap.prefs;
      const [feedback, setFeedback] = useState(null);
      const [busy, setBusy] = useState(false);

      const perm = snap.notificationPermission;
      const permLabel = perm === 'granted'
        ? t('settings.summary.permGranted')
        : perm === 'denied'
          ? t('settings.summary.permDenied')
          : perm === 'default'
            ? t('settings.summary.permDefault')
            : t('settings.summary.permUnsupported');
      const permTone = perm === 'granted' ? 'ok' : (perm === 'denied' ? 'error' : 'warn');

      const handleTest = async () => {
        setBusy(true);
        try {
          const result = await engine.sendTestNotification();
          setFeedback({ type: 'test', ...result });
        } finally {
          setBusy(false);
        }
      };

      const handleMarkAll = async () => {
        setBusy(true);
        try {
          const res = await engine.markAllRead();
          setFeedback({ type: 'markedAll', count: res.count, failed: res.failed });
        } finally {
          setBusy(false);
        }
      };

      const handleRequestPerm = async () => {
        await engine.requestNotificationPermission();
      };

      const feedbackText = formatFeedbackMessage(feedback, t);

      return h(
        'div',
        { className: 'dn-settings-wrap' },

        /* Live status & quick actions */
        h(
          'div',
          { className: 'dn-status-bar' },
          h(
            'div',
            { className: 'dn-status-pills' },
            h(
              'span',
              { className: 'dn-status-chip' },
              h('span', { className: 'dn-status-dot', 'data-tone': snap.badgeSupported ? 'ok' : 'warn' }),
              snap.badgeSupported ? t('settings.summary.badgeSupported') : t('settings.summary.badgeUnsupported'),
            ),
            h(
              'span',
              { className: 'dn-status-chip' },
              h('span', { className: 'dn-status-dot', 'data-tone': permTone }),
              permLabel,
            ),
            h(
              'span',
              null,
              t('settings.summary.unread', {
                total: snap.badgeCount,
                unread: snap.unreadCount,
                pending: snap.pendingCount,
              }),
            ),
          ),
          h(
            'div',
            { className: 'dn-status-actions' },
            perm === 'default' && h(
              'button',
              { type: 'button', className: 'dn-btn', onClick: () => { void handleRequestPerm(); } },
              t('settings.action.requestPerm'),
            ),
            snap.unreadCount > 0 && h(
              'button',
              {
                type: 'button',
                className: 'dn-btn',
                disabled: busy || !snap.readingReady,
                onClick: () => { void handleMarkAll(); },
              },
              t('settings.action.markAllRead'),
            ),
            h(
              'button',
              {
                type: 'button',
                className: 'dn-btn dn-btn-primary',
                disabled: busy,
                onClick: () => { void handleTest(); },
              },
              t('settings.action.test'),
            ),
          ),
          feedbackText && h('div', { className: 'dn-feedback', role: 'status' }, feedbackText),
        ),

        /* Row 1: Dock badge toggle */
        h(
          'div',
          { className: 'dn-row' },
          h(
            'div',
            { className: 'dn-row-text' },
            h('div', { className: 'dn-row-title' }, t('settings.dockBadge.title')),
            h('div', { className: 'dn-row-desc' }, t('settings.dockBadge.desc')),
          ),
          h(SwitchControl, {
            checked: prefs.dockBadgeEnabled,
            label: t('settings.dockBadge.title'),
            onChange: (next) => { engine.updatePrefs({ dockBadgeEnabled: next }); },
          }),
        ),

        /* Row 2: Dock badge style (Count vs Dot) */
        h(
          'div',
          { className: 'dn-row' },
          h(
            'div',
            { className: 'dn-row-text' },
            h('div', { className: 'dn-row-title' }, t('settings.dockStyle.title')),
            h('div', { className: 'dn-row-desc' }, t('settings.dockStyle.desc')),
          ),
          h(
            'div',
            { className: 'dn-segment', role: 'group', 'aria-label': t('settings.dockStyle.title') },
            h(
              'button',
              {
                type: 'button',
                className: 'dn-segment-btn',
                disabled: !prefs.dockBadgeEnabled,
                'aria-pressed': prefs.dockBadgeStyle === 'count',
                onClick: () => { engine.updatePrefs({ dockBadgeStyle: 'count' }); },
              },
              t('settings.dockStyle.count'),
            ),
            h(
              'button',
              {
                type: 'button',
                className: 'dn-segment-btn',
                disabled: !prefs.dockBadgeEnabled,
                'aria-pressed': prefs.dockBadgeStyle === 'dot',
                onClick: () => { engine.updatePrefs({ dockBadgeStyle: 'dot' }); },
              },
              t('settings.dockStyle.dot'),
            ),
          ),
        ),

        /* Row 3: Include pending interactions */
        h(
          'div',
          { className: 'dn-row' },
          h(
            'div',
            { className: 'dn-row-text' },
            h('div', { className: 'dn-row-title' }, t('settings.includePending.title')),
            h('div', { className: 'dn-row-desc' }, t('settings.includePending.desc')),
          ),
          h(SwitchControl, {
            checked: prefs.includePendingInteraction,
            label: t('settings.includePending.title'),
            onChange: (next) => { engine.updatePrefs({ includePendingInteraction: next }); },
          }),
        ),

        /* Row 4: Desktop OS notifications */
        h(
          'div',
          { className: 'dn-row' },
          h(
            'div',
            { className: 'dn-row-text' },
            h('div', { className: 'dn-row-title' }, t('settings.desktopNotify.title')),
            h('div', { className: 'dn-row-desc' }, t('settings.desktopNotify.desc')),
          ),
          h(SwitchControl, {
            checked: prefs.desktopNotifyEnabled,
            label: t('settings.desktopNotify.title'),
            onChange: (next) => {
              engine.updatePrefs({ desktopNotifyEnabled: next });
              if (next && getNotificationPermission() === 'default') {
                void engine.requestNotificationPermission();
              }
            },
          }),
        ),

        /* Row 5: Event trigger chips */
        h(
          'div',
          { className: 'dn-row dn-row-wrap-narrow' },
          h(
            'div',
            { className: 'dn-row-text' },
            h('div', { className: 'dn-row-title' }, t('settings.triggers.title')),
            h('div', { className: 'dn-row-desc' }, t('settings.triggers.desc')),
          ),
          h(
            'div',
            { className: 'dn-checks', role: 'group', 'aria-label': t('settings.triggers.title') },
            h(
              'button',
              {
                type: 'button',
                className: 'dn-chip-toggle',
                'aria-pressed': prefs.notifyOnComplete,
                disabled: !prefs.desktopNotifyEnabled && !prefs.soundEnabled,
                onClick: () => { engine.updatePrefs({ notifyOnComplete: !prefs.notifyOnComplete }); },
              },
              t('settings.triggers.complete'),
            ),
            h(
              'button',
              {
                type: 'button',
                className: 'dn-chip-toggle',
                'aria-pressed': prefs.notifyOnPending,
                disabled: !prefs.desktopNotifyEnabled && !prefs.soundEnabled,
                onClick: () => { engine.updatePrefs({ notifyOnPending: !prefs.notifyOnPending }); },
              },
              t('settings.triggers.pending'),
            ),
            h(
              'button',
              {
                type: 'button',
                className: 'dn-chip-toggle',
                'aria-pressed': prefs.notifyOnError,
                disabled: !prefs.desktopNotifyEnabled && !prefs.soundEnabled,
                onClick: () => { engine.updatePrefs({ notifyOnError: !prefs.notifyOnError }); },
              },
              t('settings.triggers.error'),
            ),
          ),
        ),

        /* Row 6: Only when background */
        h(
          'div',
          { className: 'dn-row' },
          h(
            'div',
            { className: 'dn-row-text' },
            h('div', { className: 'dn-row-title' }, t('settings.onlyBackground.title')),
            h('div', { className: 'dn-row-desc' }, t('settings.onlyBackground.desc')),
          ),
          h(SwitchControl, {
            checked: prefs.onlyWhenBackground,
            label: t('settings.onlyBackground.title'),
            onChange: (next) => { engine.updatePrefs({ onlyWhenBackground: next }); },
          }),
        ),

        /* Row 7: Sound chimes */
        h(
          'div',
          { className: 'dn-row' },
          h(
            'div',
            { className: 'dn-row-text' },
            h('div', { className: 'dn-row-title' }, t('settings.sound.title')),
            h('div', { className: 'dn-row-desc' }, t('settings.sound.desc')),
          ),
          h(SwitchControl, {
            checked: prefs.soundEnabled,
            label: t('settings.sound.title'),
            onChange: (next) => { engine.updatePrefs({ soundEnabled: next }); },
          }),
        ),

        /* Row 8: Window title badge */
        h(
          'div',
          { className: 'dn-row' },
          h(
            'div',
            { className: 'dn-row-text' },
            h('div', { className: 'dn-row-title' }, t('settings.titleBadge.title')),
            h('div', { className: 'dn-row-desc' }, t('settings.titleBadge.desc')),
          ),
          h(SwitchControl, {
            checked: prefs.titleBadgeEnabled,
            label: t('settings.titleBadge.title'),
            onChange: (next) => { engine.updatePrefs({ titleBadgeEnabled: next }); },
          }),
        ),

        /* Row 9: Do Not Disturb */
        h(
          'div',
          { className: 'dn-row' },
          h(
            'div',
            { className: 'dn-row-text' },
            h('div', { className: 'dn-row-title' }, t('settings.muted.title')),
            h('div', { className: 'dn-row-desc' }, t('settings.muted.desc')),
          ),
          h(SwitchControl, {
            checked: prefs.muted,
            label: t('settings.muted.title'),
            onChange: (next) => { engine.updatePrefs({ muted: next }); },
          }),
        ),
      );
    }

    return {
      inject: [
        'slots',
        'locale',
        'sessions',
        'workspaces',
        'uiWorkspace',
        'uiSession',
        'uiSession.sessionStatus',
      ],
      apply(ctx) {
        ctx.effect(() => {
          const dEn = ctx.locale.register(NS, 'en', en);
          const dZh = ctx.locale.register(NS, 'zh', zh);
          return () => {
            dZh();
            dEn();
          };
        }, 'dock-notifications: dictionaries');

        ctx.effect(() => {
          if (typeof document === 'undefined' || !document.head) return () => {};
          const styleEl = document.createElement('style');
          styleEl.setAttribute('data-plugin-style', STYLE_ATTR);
          styleEl.textContent = STYLES;
          document.head.appendChild(styleEl);
          return () => {
            styleEl.remove();
          };
        }, 'dock-notifications: styles');

        const t = ctx.locale.bind(NS);
        const engine = new NotificationEngine(ctx, t);

        ctx.effect(() => engine.start(), 'dock-notifications: engine');

        ctx.slots.inject('sidebar.footer.action', () => ctx.slots.register({
          name: 'sidebar.footer.action',
          id: 'dock-notifications',
          order: -5,
          locale: NS,
          label: () => t('sidebar.trigger'),
          inject: () => ({ engine }),
        }, SidebarNotificationsAction));

        ctx.slots.inject('settings.general.group.notifications.item', () => ctx.slots.register({
          name: 'settings.general.group.notifications.item',
          id: 'dock-notifications',
          order: 10,
          locale: NS,
          inject: () => ({ engine }),
        }, SettingsNotificationRows));
      },
    };
  },
});

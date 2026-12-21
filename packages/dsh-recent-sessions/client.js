window.__ModuleLoader__.load({
  id: '@inkai/dsh-recent-sessions',
  factory(require) {
    const React = require('react');
    const h = React.createElement;
    const { useState, useEffect, useMemo, useRef, useCallback } = React;

    const NS = 'local.recentSessions';
    const PANEL_ID = 'recent-sessions';
    const STORAGE_KEY_GROUPING = 'dsh.local.recentSessions.grouping.v1';
    const SEARCH_DEBOUNCE_MS = 250;
    const SEARCH_MAX_CODE_UNITS = 500;

    const zh = {
      'panel.title': '最近会话',
      'page.subtitle': '按最近活跃时间跨工作区浏览全部会话',
      'page.count': '{n} 个会话',
      'action.newSession': '新会话',
      'action.open': '打开会话',
      'action.archive': '归档',
      'action.unarchive': '恢复',
      'action.undo': '撤销',
      'action.stopAndArchive': '停止并归档',
      'action.clearSearch': '清除搜索',
      'action.resetFilters': '重置筛选',
      'action.allWorkspaces': '查看全部工作区',
      'action.dismiss': '关闭提示',
      'filter.all': '全部',
      'filter.active': '进行中 / 待处理',
      'filter.pinned': '已置顶',
      'filter.archived': '已归档',
      'workspace.all': '全部工作区',
      'workspace.filterAria': '按工作区筛选',
      'workspace.default': '默认工作区',
      'workspace.ungrouped': '未分组',
      'grouping.aria': '列表展示方式',
      'grouping.time': '按时间分组',
      'grouping.flat': '纯时间平铺',
      'search.placeholder': '搜索会话标题、工作区、路径或对话内容…',
      'search.searching': '正在检索对话历史…',
      'search.remoteError': '对话正文检索暂时不可用，当前仅展示标题、工作区与路径匹配结果',
      'search.hasMore': '内容检索仅展示前部分结果，可继续细化关键词',
      'bucket.today': '今天',
      'bucket.yesterday': '昨天',
      'bucket.last7Days': '最近 7 天',
      'bucket.earlier': '更早',
      'session.untitled': '未命名',
      'session.new': '新会话',
      'session.current': '当前',
      'session.pinned': '已置顶',
      'session.archived': '已归档',
      'status.running': '进行中',
      'status.approval': '待审批',
      'status.planReview': '计划待审',
      'status.question': '待回答',
      'status.unread': '未读',
      'status.failed': '运行出错',
      'status.idle': '空闲',
      'time.now': '刚刚',
      'time.minutes': '{n} 分钟前',
      'time.hours': '{n} 小时前',
      'time.days': '{n} 天前',
      'empty.loading': '正在加载会话列表…',
      'empty.noSessions': '暂无会话记录',
      'empty.noSessionsHint': '点击右上角“新会话”开始一段新对话。',
      'empty.noMatches': '没有符合条件的会话',
      'empty.noMatchesHint': '尝试更换关键词，或重置状态与工作区筛选。',
      'notice.archived': '已归档会话“{title}”',
      'notice.stoppedAndArchived': '已停止工作并归档“{title}”',
      'notice.unarchived': '已恢复会话“{title}”',
      'notice.archiveActive': '“{title}”仍有进行中的任务，需要先停止任务后再归档。',
      'notice.archivedNotOpenable': '已归档会话暂不可直接打开，请点击右侧“恢复”按钮取消归档。',
      'notice.actionFailed': '操作失败：{message}',
      'trailing.activeAria': '{n} 个活跃或待处理会话',
      'search.shortcutHint': '按 / 聚焦，Enter 打开首项',
    };

    const en = {
      'panel.title': 'Recent sessions',
      'page.subtitle': 'Browse sessions across every workspace by latest activity',
      'page.count': '{n} sessions',
      'action.newSession': 'New session',
      'action.open': 'Open session',
      'action.archive': 'Archive',
      'action.unarchive': 'Restore',
      'action.undo': 'Undo',
      'action.stopAndArchive': 'Stop and archive',
      'action.clearSearch': 'Clear search',
      'action.resetFilters': 'Reset filters',
      'action.allWorkspaces': 'Show all workspaces',
      'action.dismiss': 'Dismiss notice',
      'filter.all': 'All',
      'filter.active': 'Active / Attention',
      'filter.pinned': 'Pinned',
      'filter.archived': 'Archived',
      'workspace.all': 'All workspaces',
      'workspace.filterAria': 'Filter by workspace',
      'workspace.default': 'Default workspace',
      'workspace.ungrouped': 'Ungrouped',
      'grouping.aria': 'List layout',
      'grouping.time': 'By time',
      'grouping.flat': 'Flat list',
      'search.placeholder': 'Search titles, workspaces, paths, or message history…',
      'search.searching': 'Searching message history…',
      'search.remoteError': 'Message-history search is unavailable; showing title, workspace, and path matches only.',
      'search.hasMore': 'Content search returned a subset; refine your query for more.',
      'bucket.today': 'Today',
      'bucket.yesterday': 'Yesterday',
      'bucket.last7Days': 'Last 7 days',
      'bucket.earlier': 'Earlier',
      'session.untitled': 'Untitled',
      'session.new': 'New session',
      'session.current': 'Current',
      'session.pinned': 'Pinned',
      'session.archived': 'Archived',
      'status.running': 'Running',
      'status.approval': 'Approval',
      'status.planReview': 'Plan review',
      'status.question': 'Answer',
      'status.unread': 'Unread',
      'status.failed': 'Failed',
      'status.idle': 'Idle',
      'time.now': 'Just now',
      'time.minutes': '{n}m ago',
      'time.hours': '{n}h ago',
      'time.days': '{n}d ago',
      'empty.loading': 'Loading sessions…',
      'empty.noSessions': 'No sessions yet',
      'empty.noSessionsHint': 'Start a new conversation from the New session button above.',
      'empty.noMatches': 'No matching sessions',
      'empty.noMatchesHint': 'Try a different keyword or reset the active filters.',
      'notice.archived': 'Archived "{title}"',
      'notice.stoppedAndArchived': 'Stopped active work and archived "{title}"',
      'notice.unarchived': 'Restored "{title}"',
      'notice.archiveActive': '"{title}" has active work that must be stopped before archiving.',
      'notice.archivedNotOpenable': 'Archived sessions cannot be opened directly. Click Restore first.',
      'notice.actionFailed': 'Action failed: {message}',
      'trailing.activeAria': '{n} active or attention-needed sessions',
      'search.shortcutHint': 'Press / to search, Enter to open first',
    };

    const PAGE_CSS = [
      '.rs-page {',
      '  display: flex;',
      '  flex-direction: column;',
      '  width: 100%;',
      '  height: 100%;',
      '  min-width: 0;',
      '  min-height: 0;',
      '  overflow: hidden;',
      '  color: var(--dsw-alias-label-primary);',
      '  background: var(--dsw-alias-bg-base);',
      '  font-size: 14px;',
      '  line-height: 1.5;',
      '}',
      '.rs-scroll {',
      '  flex: 1;',
      '  min-height: 0;',
      '  overflow-x: hidden;',
      '  overflow-y: auto;',
      '  scrollbar-gutter: stable;',
      '  --dsh-scrollbar-width: 9px;',
      '  --dsh-scrollbar-thumb-border: 2px;',
      '}',
      '.rs-content {',
      '  max-width: calc(960px + 2 * clamp(24px, 4vw, 48px));',
      '  margin: 0 auto;',
      '  padding: 0 clamp(24px, 4vw, 48px) 48px;',
      '  box-sizing: border-box;',
      '  display: flex;',
      '  flex-direction: column;',
      '  min-height: 100%;',
      '}',
      '@media (max-width: 767px) {',
      '  .rs-content { padding-inline: 20px; }',
      '}',
      '.rs-head {',
      '  display: flex;',
      '  flex-wrap: wrap;',
      '  align-items: center;',
      '  justify-content: space-between;',
      '  gap: 12px 16px;',
      '  padding-top: 28px;',
      '  margin-bottom: 18px;',
      '}',
      '[data-platform="darwin"] .rs-head {',
      '  padding-top: calc(28px + var(--dsh-frame-top-clearance, 0px));',
      '}',
      '.rs-title-group {',
      '  display: flex;',
      '  flex-direction: column;',
      '  gap: 2px;',
      '  min-width: 0;',
      '}',
      '.rs-title-row {',
      '  display: flex;',
      '  align-items: baseline;',
      '  gap: 10px;',
      '}',
      '.rs-title {',
      '  margin: 0;',
      '  font-size: 20px;',
      '  line-height: 28px;',
      '  font-weight: 500;',
      '  color: var(--dsw-alias-label-primary);',
      '}',
      '.rs-count {',
      '  font-size: 13px;',
      '  line-height: 20px;',
      '  color: var(--dsw-alias-label-tertiary);',
      '  font-variant-numeric: tabular-nums;',
      '}',
      '.rs-subtitle {',
      '  margin: 0;',
      '  font-size: 13px;',
      '  line-height: 20px;',
      '  color: var(--dsw-alias-label-secondary);',
      '}',
      '.rs-primary-btn {',
      '  display: inline-flex;',
      '  align-items: center;',
      '  gap: 6px;',
      '  height: 32px;',
      '  padding: 0 12px;',
      '  border: 0;',
      '  border-radius: var(--dsw-radius-md, 12px);',
      '  background: var(--dsw-alias-button-primary-fill);',
      '  color: var(--dsw-alias-label-primary-foreground);',
      '  font: inherit;',
      '  font-size: 13px;',
      '  font-weight: 500;',
      '  line-height: 20px;',
      '  cursor: pointer;',
      '  white-space: nowrap;',
      '  transition: background-color 0.15s ease;',
      '}',
      '@media (hover: hover) {',
      '  .rs-primary-btn:hover {',
      '    background: var(--dsw-alias-button-primary-hover);',
      '  }',
      '}',
      '.rs-primary-btn:focus-visible,',
      '.rs-tab:focus-visible,',
      '.rs-seg-btn:focus-visible,',
      '.rs-select:focus-visible,',
      '.rs-row-main:focus-visible,',
      '.rs-icon-btn:focus-visible,',
      '.rs-text-btn:focus-visible {',
      '  outline: var(--dsw-focus-ring-width, 2px) solid var(--dsw-focus-ring-color, var(--dsw-alias-state-business-primary));',
      '  outline-offset: 1px;',
      '}',
      '.rs-controls {',
      '  display: flex;',
      '  flex-wrap: wrap;',
      '  align-items: center;',
      '  justify-content: space-between;',
      '  gap: 8px 12px;',
      '  margin-bottom: 12px;',
      '}',
      '.rs-tabs {',
      '  display: flex;',
      '  flex-wrap: wrap;',
      '  align-items: center;',
      '  gap: 4px;',
      '}',
      '.rs-tab {',
      '  display: inline-flex;',
      '  align-items: center;',
      '  gap: 6px;',
      '  height: 28px;',
      '  padding: 0 10px;',
      '  border: 0;',
      '  border-radius: var(--dsw-radius-sm, 8px);',
      '  background: transparent;',
      '  color: var(--dsw-alias-label-tertiary);',
      '  font: inherit;',
      '  font-size: 13px;',
      '  line-height: 20px;',
      '  white-space: nowrap;',
      '  cursor: pointer;',
      '  transition: background-color 0.12s ease, color 0.12s ease;',
      '}',
      '@media (hover: hover) {',
      '  .rs-tab:hover {',
      '    background: var(--dsw-alias-interactive-bg-hover);',
      '    color: var(--dsw-alias-label-primary);',
      '  }',
      '}',
      '.rs-tab[data-active="true"] {',
      '  background: var(--dsw-alias-interactive-bg-hover);',
      '  color: var(--dsw-alias-label-primary);',
      '  font-weight: 500;',
      '}',
      '.rs-tab-count {',
      '  font-size: 12px;',
      '  color: var(--dsw-alias-label-tertiary);',
      '  font-variant-numeric: tabular-nums;',
      '}',
      '.rs-right-controls {',
      '  display: flex;',
      '  flex-wrap: wrap;',
      '  align-items: center;',
      '  gap: 8px;',
      '}',
      '.rs-select {',
      '  height: 28px;',
      '  max-width: 210px;',
      '  padding: 0 24px 0 10px;',
      '  border: 0.5px solid var(--dsw-alias-border-l3);',
      '  border-radius: var(--dsw-radius-sm, 8px);',
      '  background-color: var(--dsw-alias-bg-layer-1);',
      '  background-image: linear-gradient(45deg, transparent 50%, var(--dsw-alias-label-tertiary) 50%), linear-gradient(135deg, var(--dsw-alias-label-tertiary) 50%, transparent 50%);',
      '  background-position: calc(100% - 13px) 50%, calc(100% - 9px) 50%;',
      '  background-size: 4px 4px, 4px 4px;',
      '  background-repeat: no-repeat;',
      '  appearance: none;',
      '  -webkit-appearance: none;',
      '  color: var(--dsw-alias-label-primary);',
      '  font: inherit;',
      '  font-size: 13px;',
      '  line-height: 20px;',
      '  cursor: pointer;',
      '  transition: border-color 0.15s ease;',
      '}',
      'body[data-ds-dark-theme] .rs-select {',
      '  color-scheme: dark;',
      '}',
      '@media (hover: hover) {',
      '  .rs-select:hover {',
      '    border-color: var(--dsw-alias-border-l2);',
      '  }',
      '}',
      '.rs-seg {',
      '  display: inline-flex;',
      '  align-items: center;',
      '  padding: 2px;',
      '  border-radius: var(--dsw-radius-sm, 8px);',
      '  background: var(--dsw-alias-interactive-bg-hover);',
      '  gap: 2px;',
      '}',
      '.rs-seg-btn {',
      '  height: 24px;',
      '  padding: 0 9px;',
      '  border: 0.5px solid transparent;',
      '  border-radius: calc(var(--dsw-radius-sm, 8px) - 2px);',
      '  background: transparent;',
      '  color: var(--dsw-alias-label-secondary);',
      '  font: inherit;',
      '  font-size: 12px;',
      '  line-height: 18px;',
      '  cursor: pointer;',
      '  white-space: nowrap;',
      '}',
      '.rs-seg-btn[data-active="true"] {',
      '  background: var(--dsw-alias-bg-layer-1);',
      '  border-color: var(--dsw-alias-border-l2);',
      '  color: var(--dsw-alias-label-primary);',
      '  font-weight: 500;',
      '}',
      '.rs-search-wrap {',
      '  display: flex;',
      '  align-items: center;',
      '  gap: 8px;',
      '  height: 36px;',
      '  padding: 0 10px;',
      '  margin-bottom: 14px;',
      '  box-sizing: border-box;',
      '  border: 0.5px solid var(--dsw-alias-border-l3);',
      '  border-radius: var(--dsw-radius-md, 12px);',
      '  background: var(--dsw-alias-bg-layer-1);',
      '  color: var(--dsw-alias-label-tertiary);',
      '  transition: border-color 0.15s ease;',
      '}',
      '@media (hover: hover) {',
      '  .rs-search-wrap:hover {',
      '    border-color: var(--dsw-alias-border-l2);',
      '  }',
      '}',
      '.rs-search-wrap:focus-within {',
      '  border-color: var(--dsw-alias-state-business-primary);',
      '}',
      '.rs-search-input {',
      '  flex: 1;',
      '  min-width: 0;',
      '  height: 100%;',
      '  padding: 0;',
      '  border: 0;',
      '  background: transparent;',
      '  color: var(--dsw-alias-label-primary);',
      '  font: inherit;',
      '  font-size: 14px;',
      '  outline: none;',
      '}',
      '@media (pointer: coarse) {',
      '  .rs-search-input { font-size: 16px; }',
      '}',
      '.rs-search-input::placeholder {',
      '  color: var(--dsw-alias-label-tertiary);',
      '}',
      '.rs-search-input::-webkit-search-cancel-button {',
      '  display: none;',
      '}',
      '.rs-kbd {',
      '  flex: none;',
      '  display: inline-flex;',
      '  align-items: center;',
      '  justify-content: center;',
      '  min-width: 20px;',
      '  height: 20px;',
      '  padding: 0 5px;',
      '  border: 0.5px solid var(--dsw-alias-border-l2);',
      '  border-radius: 5px;',
      '  background: var(--dsw-alias-card-fill);',
      '  color: var(--dsw-alias-label-tertiary);',
      '  font-size: 11px;',
      '  line-height: 1;',
      '  pointer-events: none;',
      '}',
      '.rs-search-status {',
      '  margin: -6px 0 12px;',
      '  font-size: 12px;',
      '  color: var(--dsw-alias-label-tertiary);',
      '}',
      '.rs-notice {',
      '  display: flex;',
      '  align-items: center;',
      '  justify-content: space-between;',
      '  gap: 12px;',
      '  padding: 8px 12px;',
      '  margin-bottom: 12px;',
      '  border-radius: var(--dsw-radius-md, 12px);',
      '  border: 0.5px solid var(--dsw-alias-border-l2);',
      '  background: var(--dsw-alias-card-fill);',
      '  color: var(--dsw-alias-label-primary);',
      '  font-size: 13px;',
      '}',
      '.rs-notice-actions {',
      '  flex: none;',
      '  display: inline-flex;',
      '  align-items: center;',
      '  gap: 6px;',
      '}',
      '.rs-notice[data-tone="warn"] {',
      '  border-color: var(--dsw-alias-state-warn-primary);',
      '}',
      '.rs-notice[data-tone="error"] {',
      '  border-color: var(--dsw-alias-state-error-primary);',
      '}',
      '.rs-bucket {',
      '  display: flex;',
      '  flex-direction: column;',
      '  margin-bottom: 18px;',
      '}',
      '.rs-bucket-head {',
      '  display: flex;',
      '  align-items: center;',
      '  gap: 8px;',
      '  padding: 4px 8px 6px;',
      '  font-size: 12px;',
      '  font-weight: 500;',
      '  color: var(--dsw-alias-label-tertiary);',
      '}',
      '.rs-list {',
      '  display: flex;',
      '  flex-direction: column;',
      '  gap: 2px;',
      '  margin: 0;',
      '  padding: 0;',
      '  list-style: none;',
      '}',
      '.rs-row {',
      '  position: relative;',
      '  display: flex;',
      '  align-items: center;',
      '  gap: 8px;',
      '  border-radius: var(--dsw-radius-md, 12px);',
      '  transition: background-color 0.12s ease;',
      '}',
      '@media (hover: hover) {',
      '  .rs-row:hover {',
      '    background: var(--dsw-alias-interactive-bg-hover);',
      '  }',
      '}',
      '.rs-row[data-current="true"] {',
      '  background: var(--dsw-alias-interactive-bg-hover);',
      '}',
      '.rs-row[data-archived="true"] {',
      '  opacity: 0.72;',
      '}',
      '.rs-row-main {',
      '  flex: 1;',
      '  min-width: 0;',
      '  display: flex;',
      '  align-items: flex-start;',
      '  gap: 11px;',
      '  padding: 9px 10px;',
      '  border: 0;',
      '  border-radius: var(--dsw-radius-md, 12px);',
      '  background: transparent;',
      '  color: inherit;',
      '  font: inherit;',
      '  text-align: left;',
      '  cursor: pointer;',
      '}',
      '.rs-row-main:disabled {',
      '  cursor: default;',
      '}',
      '.rs-dot-wrap {',
      '  flex: none;',
      '  width: 16px;',
      '  height: 22px;',
      '  display: inline-flex;',
      '  align-items: center;',
      '  justify-content: center;',
      '}',
      '.rs-dot {',
      '  width: 8px;',
      '  height: 8px;',
      '  border-radius: 50%;',
      '  background: var(--dsw-alias-state-idle-primary);',
      '}',
      '.rs-dot[data-state="running"] {',
      '  background: var(--dsw-alias-state-business-primary);',
      '  animation: rs-pulse 1.5s ease-in-out infinite;',
      '}',
      '.rs-dot[data-state="attention"] {',
      '  background: var(--dsw-alias-state-warn-primary);',
      '}',
      '.rs-dot[data-state="unread"] {',
      '  background: var(--dsw-alias-state-success-primary);',
      '}',
      '.rs-dot[data-state="failed"] {',
      '  background: var(--dsw-alias-state-error-primary);',
      '}',
      '@keyframes rs-pulse {',
      '  0%, 100% { opacity: 1; transform: scale(1); }',
      '  50% { opacity: 0.45; transform: scale(0.85); }',
      '}',
      '@media (prefers-reduced-motion: reduce) {',
      '  .rs-dot[data-state="running"] { animation: none; }',
      '}',
      '.rs-row-body {',
      '  flex: 1;',
      '  min-width: 0;',
      '  display: flex;',
      '  flex-direction: column;',
      '  gap: 3px;',
      '}',
      '.rs-row-top {',
      '  display: flex;',
      '  align-items: center;',
      '  gap: 8px;',
      '  min-width: 0;',
      '}',
      '.rs-row-title {',
      '  flex: 0 1 auto;',
      '  min-width: 0;',
      '  overflow: hidden;',
      '  text-overflow: ellipsis;',
      '  white-space: nowrap;',
      '  font-size: 14px;',
      '  font-weight: 500;',
      '  line-height: 22px;',
      '  color: var(--dsw-alias-label-primary);',
      '}',
      '.rs-pill {',
      '  flex: none;',
      '  display: inline-flex;',
      '  align-items: center;',
      '  height: 18px;',
      '  padding: 0 6px;',
      '  border-radius: 999px;',
      '  font-size: 11px;',
      '  font-weight: 500;',
      '  line-height: 18px;',
      '  white-space: nowrap;',
      '}',
      '.rs-pill-current {',
      '  background: var(--dsw-alias-state-business-tertiary);',
      '  color: var(--dsw-alias-state-business-primary);',
      '}',
      '.rs-pill-warn {',
      '  background: var(--dsw-alias-state-warn-tertiary);',
      '  color: var(--dsw-alias-state-warn-label);',
      '}',
      '.rs-pill-running {',
      '  background: var(--dsw-alias-state-business-tertiary);',
      '  color: var(--dsw-alias-state-business-primary);',
      '}',
      '.rs-pill-failed {',
      '  background: var(--dsw-alias-interactive-bg-hover-danger);',
      '  color: var(--dsw-alias-state-error-primary);',
      '}',
      '.rs-pill-archived {',
      '  background: var(--dsw-alias-interactive-bg-hover);',
      '  color: var(--dsw-alias-label-tertiary);',
      '}',
      '.rs-row-meta {',
      '  display: flex;',
      '  align-items: center;',
      '  gap: 8px;',
      '  min-width: 0;',
      '  font-size: 12px;',
      '  line-height: 18px;',
      '  color: var(--dsw-alias-label-tertiary);',
      '}',
      '.rs-ws-badge {',
      '  flex: 0 1 auto;',
      '  max-width: 220px;',
      '  display: inline-flex;',
      '  align-items: center;',
      '  gap: 4px;',
      '  padding: 0 6px;',
      '  height: 18px;',
      '  border-radius: 5px;',
      '  background: var(--dsw-alias-card-fill);',
      '  border: 0.5px solid var(--dsw-alias-border-l1);',
      '  color: var(--dsw-alias-label-secondary);',
      '  overflow: hidden;',
      '  text-overflow: ellipsis;',
      '  white-space: nowrap;',
      '}',
      '.rs-path {',
      '  flex: 1;',
      '  min-width: 0;',
      '  overflow: hidden;',
      '  text-overflow: ellipsis;',
      '  white-space: nowrap;',
      '  color: var(--dsw-alias-label-tertiary);',
      '}',
      '.rs-snippet {',
      '  margin-top: 2px;',
      '  font-size: 12px;',
      '  line-height: 18px;',
      '  color: var(--dsw-alias-label-secondary);',
      '  overflow: hidden;',
      '  text-overflow: ellipsis;',
      '  white-space: nowrap;',
      '}',
      '.rs-row-right {',
      '  flex: none;',
      '  display: flex;',
      '  align-items: center;',
      '  gap: 6px;',
      '  padding-right: 10px;',
      '}',
      '.rs-time {',
      '  font-size: 12px;',
      '  line-height: 18px;',
      '  color: var(--dsw-alias-label-tertiary);',
      '  white-space: nowrap;',
      '  font-variant-numeric: tabular-nums;',
      '}',
      '.rs-pin-mark {',
      '  color: var(--dsw-alias-label-tertiary);',
      '  display: inline-flex;',
      '  align-items: center;',
      '}',
      '.rs-row-actions {',
      '  display: inline-flex;',
      '  align-items: center;',
      '  gap: 4px;',
      '}',
      '@media (hover: hover) {',
      '  .rs-row-actions {',
      '    opacity: 0;',
      '    transition: opacity 0.12s ease;',
      '  }',
      '  .rs-row:hover .rs-row-actions,',
      '  .rs-row:focus-within .rs-row-actions,',
      '  .rs-row[data-archived="true"] .rs-row-actions {',
      '    opacity: 1;',
      '  }',
      '}',
      '.rs-icon-btn {',
      '  display: inline-flex;',
      '  align-items: center;',
      '  justify-content: center;',
      '  width: 28px;',
      '  height: 28px;',
      '  padding: 0;',
      '  border: 0;',
      '  border-radius: var(--dsw-radius-sm, 8px);',
      '  background: transparent;',
      '  color: var(--dsw-alias-label-secondary);',
      '  cursor: pointer;',
      '}',
      '@media (hover: hover) {',
      '  .rs-icon-btn:hover {',
      '    background: var(--dsw-alias-interactive-bg-active);',
      '    color: var(--dsw-alias-label-primary);',
      '  }',
      '}',
      '.rs-icon-btn:disabled {',
      '  opacity: 0.45;',
      '  cursor: default;',
      '}',
      '.rs-text-btn {',
      '  display: inline-flex;',
      '  align-items: center;',
      '  height: 28px;',
      '  padding: 0 10px;',
      '  border: 0.5px solid var(--dsw-alias-border-l2);',
      '  border-radius: var(--dsw-radius-sm, 8px);',
      '  background: var(--dsw-alias-bg-layer-1);',
      '  color: var(--dsw-alias-label-primary);',
      '  font: inherit;',
      '  font-size: 13px;',
      '  cursor: pointer;',
      '}',
      '@media (hover: hover) {',
      '  .rs-text-btn:hover {',
      '    background: var(--dsw-alias-interactive-bg-hover);',
      '  }',
      '}',
      '.rs-empty {',
      '  flex: 1;',
      '  display: flex;',
      '  flex-direction: column;',
      '  align-items: center;',
      '  justify-content: center;',
      '  gap: 8px;',
      '  padding: 56px 16px;',
      '  text-align: center;',
      '  color: var(--dsw-alias-label-secondary);',
      '}',
      '.rs-empty-title {',
      '  margin: 0;',
      '  font-size: 15px;',
      '  font-weight: 500;',
      '  color: var(--dsw-alias-label-primary);',
      '}',
      '.rs-empty-hint {',
      '  margin: 0;',
      '  font-size: 13px;',
      '  color: var(--dsw-alias-label-tertiary);',
      '}',
    ].join('\n');

    function sanitizeSearchQuery(value) {
      const clean = value.replaceAll('\0', '');
      if (clean.length <= SEARCH_MAX_CODE_UNITS) return clean;
      let end = SEARCH_MAX_CODE_UNITS;
      const last = clean.charCodeAt(end - 1);
      const next = clean.charCodeAt(end);
      if (last >= 0xD800 && last <= 0xDBFF && next >= 0xDC00 && next <= 0xDFFF) end -= 1;
      return clean.slice(0, end);
    }

    function abbreviatePath(cwd) {
      if (!cwd) return '';
      return cwd.replace(/^\/Users\/[^/]+(?=\/|$)/, '~').replace(/^\/home\/[^/]+(?=\/|$)/, '~');
    }

    function basenameOf(cwd) {
      if (!cwd) return '';
      const trimmed = cwd.replace(/[\\/]+$/, '');
      if (!trimmed) return cwd;
      const parts = trimmed.split(/[\\/]/);
      return parts[parts.length - 1] || trimmed;
    }

    function resolveCurrentRowSessionId(sessionsState) {
      const byId = sessionsState && sessionsState.byId ? sessionsState.byId : {};
      let current = Object.values(byId).find((row) => row && row.retainedBy && (row.retainedBy.mainView || 0) > 0);
      const seen = new Set();
      while (
        current
        && (current.origin === 'subagent' || current.origin === 'side')
        && current.parentId
        && !seen.has(current.id)
      ) {
        seen.add(current.id);
        const parent = byId[current.parentId];
        if (!parent) break;
        current = parent;
      }
      return current ? current.id : undefined;
    }

    function formatRelativeTime(updatedAt, now, t, localeId) {
      if (!updatedAt || !Number.isFinite(updatedAt)) return '';
      const diffMs = Math.max(0, now - updatedAt);
      const minutes = Math.floor(diffMs / 60000);
      if (minutes < 1) return t('time.now');
      if (minutes < 60) return t('time.minutes', { n: minutes });
      const hours = Math.floor(minutes / 60);
      if (hours < 24) return t('time.hours', { n: hours });
      const days = Math.floor(hours / 24);
      if (days < 7) return t('time.days', { n: days });
      try {
        const d = new Date(updatedAt);
        const sameYear = d.getFullYear() === new Date(now).getFullYear();
        const intlLocale = String(localeId || 'en').startsWith('zh') ? 'zh-CN' : (localeId || 'en-US');
        return new Intl.DateTimeFormat(intlLocale, sameYear
          ? { month: 'short', day: 'numeric' }
          : { year: 'numeric', month: 'short', day: 'numeric' }).format(d);
      } catch (_e) {
        return new Date(updatedAt).toLocaleDateString();
      }
    }

    function formatFullDateTime(updatedAt, localeId) {
      if (!updatedAt || !Number.isFinite(updatedAt)) return '';
      try {
        const intlLocale = String(localeId || 'en').startsWith('zh') ? 'zh-CN' : (localeId || 'en-US');
        return new Intl.DateTimeFormat(intlLocale, {
          year: 'numeric',
          month: '2-digit',
          day: '2-digit',
          hour: '2-digit',
          minute: '2-digit',
        }).format(new Date(updatedAt));
      } catch (_e) {
        return new Date(updatedAt).toLocaleString();
      }
    }

    function timeBucketOf(updatedAt, now) {
      const ref = new Date(now);
      const y = ref.getFullYear();
      const m = ref.getMonth();
      const d = ref.getDate();
      const todayMs = new Date(y, m, d).getTime();
      if (updatedAt >= todayMs) return 'today';
      if (updatedAt >= new Date(y, m, d - 1).getTime()) return 'yesterday';
      if (updatedAt >= new Date(y, m, d - 6).getTime()) return 'last7Days';
      return 'earlier';
    }

    function countRunningSubagents(sessionsState, sessionId, statusMap) {
      const proj = sessionsState && sessionsState.projectionsBySession
        ? sessionsState.projectionsBySession[sessionId]
        : undefined;
      const catalog = proj && proj.values ? proj.values.subagentCatalog : undefined;
      if (!catalog || typeof catalog !== 'object') return 0;
      const entries = Array.isArray(catalog)
        ? catalog
        : (Array.isArray(catalog.entries) ? catalog.entries : Object.values(catalog));
      let count = 0;
      for (const entry of entries) {
        if (!entry || typeof entry !== 'object') continue;
        const childId = entry.sessionId || entry.id;
        const st = childId && statusMap && statusMap.get ? statusMap.get(childId) : undefined;
        const running = (st && st.running !== undefined)
          ? st.running
          : Boolean(entry.running || entry.status === 'running');
        if (running) count += 1;
      }
      return count;
    }

    function readGroupingPreference() {
      try {
        const saved = window.localStorage.getItem(STORAGE_KEY_GROUPING);
        if (saved === 'flat' || saved === 'time') return saved;
      } catch (_e) {}
      return 'time';
    }

    function writeGroupingPreference(mode) {
      try {
        window.localStorage.setItem(STORAGE_KEY_GROUPING, mode);
      } catch (_e) {}
    }

    /** Direct SVG glyph for sidebar.panellist (distinct list + recency arc silhouette). */
    function RecentSessionsIcon({ size }) {
      const edge = size || 16;
      return h(
        'svg',
        {
          width: edge,
          height: edge,
          viewBox: '0 0 16 16',
          fill: 'none',
          'aria-hidden': true,
        },
        h('path', {
          d: 'M2.7 5.2A4.8 4.8 0 0 1 11.4 3.6',
          stroke: 'currentColor',
          strokeWidth: '1.4',
          strokeLinecap: 'round',
        }),
        h('path', {
          d: 'M2.3 2.9v2.5h2.5',
          stroke: 'currentColor',
          strokeWidth: '1.4',
          strokeLinecap: 'round',
          strokeLinejoin: 'round',
        }),
        h('path', {
          d: 'M3.5 8.2h9M3.5 11.1h6.8M3.5 13.8h4.5',
          stroke: 'currentColor',
          strokeWidth: '1.4',
          strokeLinecap: 'round',
        }),
      );
    }

    /** Optional compact active-session counter in sidebar.panellist.trailing. */
    function RecentSessionsTrailing({ wide, useSessions, useWorkspaces, useSessionStatus, t }) {
      const sessionsState = useSessions((s) => s);
      const workspacesState = useWorkspaces((s) => s);
      const statusMap = useSessionStatus((s) => s);

      const summary = useMemo(() => {
        const archived = new Set((workspacesState && workspacesState.archivedSessionIds) || []);
        const ids = (sessionsState && sessionsState.ids) || [];
        const byId = (sessionsState && sessionsState.byId) || {};
        let count = 0;
        let hasAttention = false;
        for (const id of ids) {
          if (archived.has(id)) continue;
          const row = byId[id];
          if (!row || row.blank || row.origin === 'subagent' || row.origin === 'side') continue;
          const st = statusMap && statusMap.get ? statusMap.get(id) : undefined;
          const ownRunning = (st && st.running !== undefined) ? st.running : Boolean(row.running);
          const subRunning = countRunningSubagents(sessionsState, id, statusMap) > 0;
          const isRunning = ownRunning || subRunning;
          const hasPending = Boolean(st && st.pendingInteraction);
          if (hasPending) hasAttention = true;
          if (isRunning || hasPending) count += 1;
        }
        return { count, hasAttention };
      }, [sessionsState, workspacesState, statusMap]);

      if (summary.count === 0) return null;

      const srOnlyStyle = {
        position: 'absolute',
        width: '1px',
        height: '1px',
        overflow: 'hidden',
        clip: 'rect(0 0 0 0)',
        whiteSpace: 'nowrap',
      };
      const accentBg = summary.hasAttention
        ? 'var(--dsw-alias-state-warn-tertiary)'
        : 'var(--dsw-alias-state-business-tertiary)';
      const accentFg = summary.hasAttention
        ? 'var(--dsw-alias-state-warn-label)'
        : 'var(--dsw-alias-state-business-primary)';
      const dotColor = summary.hasAttention
        ? 'var(--dsw-alias-state-warn-primary)'
        : 'var(--dsw-alias-state-business-primary)';

      if (!wide) {
        return h(
          React.Fragment,
          null,
          h('span', {
            'aria-hidden': true,
            style: {
              display: 'inline-block',
              width: '7px',
              height: '7px',
              borderRadius: '50%',
              background: dotColor,
              boxShadow: '0 0 0 1.5px var(--dsw-specific-sidebar-fill)',
            },
          }),
          h('span', { style: srOnlyStyle }, t('trailing.activeAria', { n: summary.count })),
        );
      }

      return h(
        React.Fragment,
        null,
        h(
          'span',
          {
            'aria-hidden': true,
            style: {
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              minWidth: '18px',
              height: '18px',
              padding: '0 5px',
              borderRadius: '999px',
              background: accentBg,
              color: accentFg,
              fontSize: '11px',
              fontWeight: 500,
              lineHeight: '18px',
              fontVariantNumeric: 'tabular-nums',
            },
          },
          String(summary.count),
        ),
        h('span', { style: srOnlyStyle }, t('trailing.activeAria', { n: summary.count })),
      );
    }

    function IconSearch() {
      return h(
        'svg',
        { width: 14, height: 14, viewBox: '0 0 16 16', fill: 'none', 'aria-hidden': true },
        h('circle', { cx: '7.2', cy: '7.2', r: '4.7', stroke: 'currentColor', strokeWidth: '1.4' }),
        h('path', { d: 'M10.8 10.8L13.8 13.8', stroke: 'currentColor', strokeWidth: '1.4', strokeLinecap: 'round' }),
      );
    }

    function IconClose() {
      return h(
        'svg',
        { width: 14, height: 14, viewBox: '0 0 16 16', fill: 'none', 'aria-hidden': true },
        h('path', { d: 'M4.5 4.5L11.5 11.5M11.5 4.5L4.5 11.5', stroke: 'currentColor', strokeWidth: '1.4', strokeLinecap: 'round' }),
      );
    }

    function IconPlus() {
      return h(
        'svg',
        { width: 14, height: 14, viewBox: '0 0 16 16', fill: 'none', 'aria-hidden': true },
        h('path', { d: 'M8 3.2v9.6M3.2 8h9.6', stroke: 'currentColor', strokeWidth: '1.5', strokeLinecap: 'round' }),
      );
    }

    function IconFolder() {
      return h(
        'svg',
        { width: 11, height: 11, viewBox: '0 0 16 16', fill: 'none', 'aria-hidden': true },
        h('path', {
          d: 'M2.2 4.3c0-.72.58-1.3 1.3-1.3h2.9l1.3 1.4h4.8c.72 0 1.3.58 1.3 1.3v6c0 .72-.58 1.3-1.3 1.3H3.5c-.72 0-1.3-.58-1.3-1.3v-7.4Z',
          stroke: 'currentColor',
          strokeWidth: '1.4',
          strokeLinejoin: 'round',
        }),
      );
    }

    function IconPin() {
      return h(
        'svg',
        { width: 12, height: 12, viewBox: '0 0 16 16', fill: 'none', 'aria-hidden': true },
        h('path', {
          d: 'M9.8 2.4L13.6 6.2l-1.2 1.2-1-.2-2.4 2.4.4 1.8-1 1-2.5-2.5-2.7 2.7-.8-.8 2.7-2.7-2.5-2.5 1-1 1.8.4 2.4-2.4-.2-1 1.2-1.2Z',
          stroke: 'currentColor',
          strokeWidth: '1.25',
          strokeLinejoin: 'round',
        }),
      );
    }

    function IconArchive() {
      return h(
        'svg',
        { width: 14, height: 14, viewBox: '0 0 16 16', fill: 'none', 'aria-hidden': true },
        h('rect', { x: '2.2', y: '3', width: '11.6', height: '2.8', rx: '0.8', stroke: 'currentColor', strokeWidth: '1.3' }),
        h('path', { d: 'M3.2 5.8v6.2c0 .66.54 1.2 1.2 1.2h7.2c.66 0 1.2-.54 1.2-1.2V5.8', stroke: 'currentColor', strokeWidth: '1.3' }),
        h('path', { d: 'M6.4 8.8h3.2', stroke: 'currentColor', strokeWidth: '1.3', strokeLinecap: 'round' }),
      );
    }

    function IconRestore() {
      return h(
        'svg',
        { width: 14, height: 14, viewBox: '0 0 16 16', fill: 'none', 'aria-hidden': true },
        h('path', { d: 'M3.2 6.8A5 5 0 1 1 4.5 11.4', stroke: 'currentColor', strokeWidth: '1.35', strokeLinecap: 'round' }),
        h('path', { d: 'M2.6 4.2v2.8h2.8', stroke: 'currentColor', strokeWidth: '1.35', strokeLinecap: 'round', strokeLinejoin: 'round' }),
      );
    }

    function pendingLabel(kind, t) {
      if (kind === 'approval') return t('status.approval');
      if (kind === 'plan-review') return t('status.planReview');
      if (kind === 'question') return t('status.question');
      return t('status.question');
    }

    function SessionRow({
      item, now, localeId, busy, useSessionAccess, onOpen, onOpenArchived, onArchive, onUnarchive, t,
    }) {
      const canToggleArchive = useSessionAccess(
        item.id,
        item.archived ? 'workspace/unarchiveSession' : 'workspace/archiveSession',
      );
      const dotState = item.pendingKind
        ? 'attention'
        : item.running
          ? 'running'
          : item.failed
            ? 'failed'
            : item.unread
              ? 'unread'
              : 'idle';

      const statusText = item.pendingKind
        ? pendingLabel(item.pendingKind, t)
        : item.running
          ? t('status.running')
          : item.failed
            ? t('status.failed')
            : item.unread
              ? t('status.unread')
              : t('status.idle');

      const relTime = formatRelativeTime(item.updatedAt, now, t, localeId);
      const fullTime = formatFullDateTime(item.updatedAt, localeId);
      const shortPath = abbreviatePath(item.cwd);

      return h(
        'li',
        {
          className: 'rs-row',
          'data-current': item.isCurrent ? 'true' : undefined,
          'data-archived': item.archived ? 'true' : undefined,
        },
        h(
          'button',
          {
            type: 'button',
            className: 'rs-row-main',
            'aria-disabled': item.archived ? true : undefined,
            title: item.archived ? t('notice.archivedNotOpenable') : undefined,
            onClick: () => {
              if (item.archived) onOpenArchived();
              else onOpen(item.id);
            },
          },
          h(
            'span',
            { className: 'rs-dot-wrap', title: statusText, 'aria-label': statusText },
            h('span', { className: 'rs-dot', 'data-state': dotState }),
          ),
          h(
            'span',
            { className: 'rs-row-body' },
            h(
              'span',
              { className: 'rs-row-top' },
              h('span', { className: 'rs-row-title', title: item.title }, item.title),
              item.isCurrent && h('span', { className: 'rs-pill rs-pill-current' }, t('session.current')),
              item.pendingKind && h('span', { className: 'rs-pill rs-pill-warn' }, pendingLabel(item.pendingKind, t)),
              !item.pendingKind && item.running && h('span', { className: 'rs-pill rs-pill-running' }, t('status.running')),
              !item.pendingKind && !item.running && item.failed && h('span', { className: 'rs-pill rs-pill-failed' }, t('status.failed')),
              item.archived && h('span', { className: 'rs-pill rs-pill-archived' }, t('session.archived')),
            ),
            h(
              'span',
              { className: 'rs-row-meta' },
              h(
                'span',
                { className: 'rs-ws-badge', title: item.cwd || item.workspaceTitle },
                h(IconFolder),
                h('span', { style: { overflow: 'hidden', textOverflow: 'ellipsis' } }, item.workspaceTitle),
              ),
              shortPath && h('span', { className: 'rs-path', title: item.cwd }, shortPath),
            ),
            item.snippet && h('span', { className: 'rs-snippet', title: item.snippet }, item.snippet),
          ),
        ),
        h(
          'div',
          { className: 'rs-row-right' },
          item.pinned && !item.archived && h(
            'span',
            { className: 'rs-pin-mark', title: t('session.pinned'), 'aria-label': t('session.pinned') },
            h(IconPin),
          ),
          h('span', { className: 'rs-time', title: fullTime }, relTime),
          !item.blank && canToggleArchive && h(
            'div',
            { className: 'rs-row-actions' },
            item.archived
              ? h(
                  'button',
                  {
                    type: 'button',
                    className: 'rs-icon-btn',
                    disabled: busy,
                    title: t('action.unarchive'),
                    'aria-label': t('action.unarchive'),
                    onClick: () => { onUnarchive(item); },
                  },
                  h(IconRestore),
                )
              : h(
                  'button',
                  {
                    type: 'button',
                    className: 'rs-icon-btn',
                    disabled: busy,
                    title: t('action.archive'),
                    'aria-label': t('action.archive'),
                    onClick: () => { onArchive(item); },
                  },
                  h(IconArchive),
                ),
          ),
        ),
      );
    }

    function WorkspaceNewSessionButton({ workspaceId, useWorkspaceAccess, onStart, label }) {
      const allowed = useWorkspaceAccess(workspaceId, 'session/create');
      if (!allowed) return null;
      return h(
        'button',
        {
          type: 'button',
          className: 'rs-primary-btn',
          onClick: () => { onStart(workspaceId); },
        },
        h(IconPlus),
        h('span', null, label),
      );
    }

    function RecentSessionsPage({
      useSessions,
      useWorkspaces,
      useSessionStatus,
      useRemoteAccess,
      useSessionAccess,
      useWorkspaceAccess,
      openSession,
      startSession,
      archiveSession,
      unarchiveSession,
      searchSessions,
      getLocaleId,
      t,
    }) {
      const sessionsState = useSessions((s) => s);
      const workspacesState = useWorkspaces((s) => s);
      const statusMap = useSessionStatus((s) => s);
      const canCreateSession = useRemoteAccess('session/create');

      const [filter, setFilter] = useState('all'); // 'all' | 'active' | 'pinned' | 'archived'
      const [workspaceFilter, setWorkspaceFilter] = useState('__all__');
      const [grouping, setGrouping] = useState(readGroupingPreference);
      const [query, setQuery] = useState('');
      const [remoteSearch, setRemoteSearch] = useState({
        query: '',
        status: 'idle',
        snippetsById: {},
        hasMore: false,
      });
      const [busyId, setBusyId] = useState(null);
      const [notice, setNotice] = useState(null);
      const [now, setNow] = useState(() => Date.now());
      const searchInputRef = useRef(null);

      const localeId = getLocaleId();

      useEffect(() => {
        const timer = window.setInterval(() => { setNow(Date.now()); }, 60000);
        const onVisibility = () => {
          if (!document.hidden) setNow(Date.now());
        };
        document.addEventListener('visibilitychange', onVisibility);
        return () => {
          window.clearInterval(timer);
          document.removeEventListener('visibilitychange', onVisibility);
        };
      }, []);

      useEffect(() => {
        if (!notice || notice.autoDismissMs === undefined) return;
        const timer = window.setTimeout(() => { setNotice(null); }, notice.autoDismissMs);
        return () => { window.clearTimeout(timer); };
      }, [notice]);

      useEffect(() => {
        const onKeyDown = (event) => {
          if (event.defaultPrevented || event.isComposing) return;
          if (event.key !== '/' || event.metaKey || event.ctrlKey || event.altKey) return;
          if (document.querySelector('[role="dialog"], [aria-modal="true"]')) return;
          const target = event.target;
          if (
            target
            && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.tagName === 'SELECT' || target.isContentEditable)
          ) {
            return;
          }
          event.preventDefault();
          if (searchInputRef.current) searchInputRef.current.focus();
        };
        window.addEventListener('keydown', onKeyDown);
        return () => { window.removeEventListener('keydown', onKeyDown); };
      }, []);

      const normalizedQuery = query.trim();

      useEffect(() => {
        if (!normalizedQuery) {
          setRemoteSearch({ query: '', status: 'idle', snippetsById: {}, hasMore: false });
          return;
        }
        const controller = new AbortController();
        setRemoteSearch((prev) => ({
          query: normalizedQuery,
          status: 'loading',
          snippetsById: prev.query === normalizedQuery ? prev.snippetsById : {},
          hasMore: false,
        }));
        const timer = window.setTimeout(() => {
          searchSessions(normalizedQuery, controller.signal)
            .then((result) => {
              if (controller.signal.aborted) return;
              const map = {};
              const items = (result && result.items) || [];
              for (const hit of items) {
                if (hit && hit.sessionId && !(hit.sessionId in map)) {
                  map[hit.sessionId] = hit.snippet || '';
                }
              }
              setRemoteSearch({
                query: normalizedQuery,
                status: 'ready',
                snippetsById: map,
                hasMore: Boolean(result && result.hasMore),
              });
            })
            .catch(() => {
              if (controller.signal.aborted) return;
              setRemoteSearch({ query: normalizedQuery, status: 'error', snippetsById: {}, hasMore: false });
            });
        }, SEARCH_DEBOUNCE_MS);
        return () => {
          window.clearTimeout(timer);
          controller.abort();
        };
      }, [normalizedQuery, searchSessions]);

      const changeGrouping = useCallback((mode) => {
        setGrouping(mode);
        writeGroupingPreference(mode);
      }, []);

      // Map each sessionId -> owning workspace metadata.
      const workspaceInfo = useMemo(() => {
        const items = (workspacesState && workspacesState.items) || [];
        const sessionToWorkspace = new Map();
        const byId = new Map();
        for (const ws of items) {
          const rawTitle = ws.title ? ws.title.trim() : '';
          const title = rawTitle === 'default-workspace'
            ? t('workspace.default')
            : (rawTitle || basenameOf(ws.path) || ws.workspaceId);
          const entry = { id: ws.workspaceId, title, path: ws.path || '' };
          byId.set(ws.workspaceId, entry);
          const memberIds = ws.sessionIds || [];
          for (const sid of memberIds) {
            if (!sessionToWorkspace.has(sid)) sessionToWorkspace.set(sid, entry);
          }
        }
        return { sessionToWorkspace, byId, items };
      }, [workspacesState, t]);

      // Build unified, recency-sorted global session records.
      const allRecords = useMemo(() => {
        const ids = (sessionsState && sessionsState.ids) || [];
        const byId = (sessionsState && sessionsState.byId) || {};
        const archivedSet = new Set((workspacesState && workspacesState.archivedSessionIds) || []);
        const pinnedSet = new Set((workspacesState && workspacesState.pinnedSessionIds) || []);
        const currentId = resolveCurrentRowSessionId(sessionsState);

        const list = [];
        for (const id of ids) {
          const summary = byId[id];
          if (!summary) continue;
          if (summary.origin === 'subagent' || summary.origin === 'side') continue;
          if (summary.blank && id !== currentId) continue;

          const st = statusMap && statusMap.get ? statusMap.get(id) : undefined;
          const ownRunning = (st && st.running !== undefined) ? st.running : Boolean(summary.running);
          const runningSubagents = countRunningSubagents(sessionsState, id, statusMap);
          const running = ownRunning || runningSubagents > 0;
          const pendingKind = st && st.pendingInteraction ? st.pendingInteraction.kind : undefined;
          const unread = Boolean(st && st.completionUnread);
          const failed = Boolean(st && st.completionFailed);
          const archived = archivedSet.has(id);
          const pinned = !archived && pinnedSet.has(id);

          const ws = workspaceInfo.sessionToWorkspace.get(id);
          const workspaceId = ws ? ws.id : '__ungrouped__';
          const workspaceTitle = ws
            ? ws.title
            : (summary.cwd ? basenameOf(summary.cwd) : t('workspace.ungrouped'));

          const rawTitle = summary.blank ? t('session.new') : ((summary.title && summary.title.trim()) || '');
          const title = rawTitle || t('session.untitled');

          list.push({
            id,
            title,
            blank: Boolean(summary.blank),
            cwd: summary.cwd || (ws ? ws.path : ''),
            workspaceId,
            workspaceTitle,
            updatedAt: Number.isFinite(summary.updatedAt) ? summary.updatedAt : 0,
            running,
            pendingKind,
            unread,
            failed,
            archived,
            pinned,
            isCurrent: id === currentId,
            attention: !archived && (running || Boolean(pendingKind) || unread || failed),
          });
        }

        list.sort((a, b) => {
          if (a.updatedAt !== b.updatedAt) return b.updatedAt - a.updatedAt;
          return a.id < b.id ? -1 : a.id > b.id ? 1 : 0;
        });

        return list;
      }, [sessionsState, workspacesState, statusMap, workspaceInfo, t]);

      const tabCounts = useMemo(() => {
        let all = 0;
        let active = 0;
        let pinned = 0;
        let archived = 0;
        for (const item of allRecords) {
          if (workspaceFilter !== '__all__' && item.workspaceId !== workspaceFilter) continue;
          if (item.archived) {
            archived += 1;
          } else {
            all += 1;
            if (item.attention) active += 1;
            if (item.pinned) pinned += 1;
          }
        }
        return { all, active, pinned, archived };
      }, [allRecords, workspaceFilter]);

      const workspaceOptions = useMemo(() => {
        const counts = new Map();
        for (const item of allRecords) {
          if (filter === 'archived' ? !item.archived : item.archived) continue;
          counts.set(item.workspaceId, (counts.get(item.workspaceId) || 0) + 1);
        }
        const titleFreq = new Map();
        for (const ws of workspaceInfo.items) {
          const entry = workspaceInfo.byId.get(ws.workspaceId);
          if (!entry) continue;
          titleFreq.set(entry.title, (titleFreq.get(entry.title) || 0) + 1);
        }
        const opts = [];
        for (const ws of workspaceInfo.items) {
          const entry = workspaceInfo.byId.get(ws.workspaceId);
          if (!entry) continue;
          const c = counts.get(ws.workspaceId) || 0;
          if (c > 0 || workspaceFilter === ws.workspaceId) {
            const needsDisambig = (titleFreq.get(entry.title) || 0) > 1 && entry.path;
            const label = needsDisambig ? entry.title + ' — ' + abbreviatePath(entry.path) : entry.title;
            opts.push({ id: ws.workspaceId, title: label, count: c });
          }
        }
        const ungroupedCount = counts.get('__ungrouped__') || 0;
        if (ungroupedCount > 0 || workspaceFilter === '__ungrouped__') {
          opts.push({ id: '__ungrouped__', title: t('workspace.ungrouped'), count: ungroupedCount });
        }
        return opts;
      }, [allRecords, filter, workspaceFilter, workspaceInfo, t]);

      const filteredRecords = useMemo(() => {
        const terms = normalizedQuery ? normalizedQuery.toLowerCase().split(/\s+/).filter(Boolean) : [];
        const remoteSnippets = remoteSearch.query === normalizedQuery ? remoteSearch.snippetsById : {};

        return allRecords
          .filter((item) => {
            if (filter === 'archived') {
              if (!item.archived) return false;
            } else {
              if (item.archived) return false;
              if (filter === 'active' && !item.attention) return false;
              if (filter === 'pinned' && !item.pinned) return false;
            }
            if (workspaceFilter !== '__all__' && item.workspaceId !== workspaceFilter) return false;
            if (terms.length === 0) return true;
            if (item.id in remoteSnippets) return true;
            const haystack = (item.title + ' ' + item.workspaceTitle + ' ' + item.cwd + ' ' + item.id).toLowerCase();
            return terms.every((term) => haystack.includes(term));
          })
          .map((item) => (
            normalizedQuery && (item.id in remoteSnippets)
              ? Object.assign({}, item, { snippet: remoteSnippets[item.id] })
              : item
          ));
      }, [allRecords, filter, workspaceFilter, normalizedQuery, remoteSearch]);

      const buckets = useMemo(() => {
        if (grouping !== 'time') return null;
        const order = ['today', 'yesterday', 'last7Days', 'earlier'];
        const grouped = { today: [], yesterday: [], last7Days: [], earlier: [] };
        for (const item of filteredRecords) {
          grouped[timeBucketOf(item.updatedAt, now)].push(item);
        }
        return order
          .filter((key) => grouped[key].length > 0)
          .map((key) => ({ key, label: t('bucket.' + key), items: grouped[key] }));
      }, [filteredRecords, grouping, now, t]);

      const handleArchive = useCallback(async (item, stopActivity) => {
        setBusyId(item.id);
        setNotice(null);
        try {
          await archiveSession(item.id, stopActivity ? { stopActivity: true } : undefined);
          setNotice({
            tone: 'info',
            text: t(stopActivity ? 'notice.stoppedAndArchived' : 'notice.archived', { title: item.title }),
            undoItem: item,
            autoDismissMs: 5000,
          });
        } catch (err) {
          const code = (err && err.rpcError && err.rpcError.code) || (err && err.code);
          if (code === 'workspace/session-active' && !stopActivity) {
            setNotice({
              tone: 'warn',
              text: t('notice.archiveActive', { title: item.title }),
              stopArchiveItem: item,
            });
          } else {
            const msg = (err && err.message) ? err.message : String(err);
            setNotice({ tone: 'error', text: t('notice.actionFailed', { message: msg }) });
          }
        } finally {
          setBusyId(null);
        }
      }, [archiveSession, t]);

      const handleUnarchive = useCallback(async (item) => {
        setBusyId(item.id);
        setNotice(null);
        try {
          await unarchiveSession(item.id);
          setNotice({
            tone: 'info',
            text: t('notice.unarchived', { title: item.title }),
            autoDismissMs: 4000,
          });
        } catch (err) {
          const msg = (err && err.message) ? err.message : String(err);
          setNotice({ tone: 'error', text: t('notice.actionFailed', { message: msg }) });
        } finally {
          setBusyId(null);
        }
      }, [unarchiveSession, t]);

      const handleResetFilters = useCallback(() => {
        setFilter('all');
        setWorkspaceFilter('__all__');
        setQuery('');
      }, []);

      const handleOpenArchived = useCallback(() => {
        setNotice({ tone: 'info', text: t('notice.archivedNotOpenable'), autoDismissMs: 4000 });
      }, [t]);

      const isLoading = (sessionsState && sessionsState.phase === 'pending')
        || (workspacesState && workspacesState.phase === 'pending');

      const hasActiveFilters = filter !== 'all' || workspaceFilter !== '__all__' || normalizedQuery !== '';

      const renderRows = (rows) => h(
        'ul',
        { className: 'rs-list' },
        rows.map((item) => h(SessionRow, {
          key: item.id,
          item,
          now,
          localeId,
          busy: busyId === item.id,
          useSessionAccess,
          onOpen: openSession,
          onOpenArchived: handleOpenArchived,
          onArchive: handleArchive,
          onUnarchive: handleUnarchive,
          t,
        })),
      );

      return h(
        'div',
        { className: 'rs-page' },
        h('style', null, PAGE_CSS),
        h(
          'div',
          { className: 'rs-scroll' },
          h(
            'div',
            { className: 'rs-content' },
            h(
              'header',
              { className: 'rs-head', 'data-window-drag': '' },
              h(
                'div',
                { className: 'rs-title-group' },
                h(
                  'div',
                  { className: 'rs-title-row' },
                  h('h1', { className: 'rs-title' }, t('panel.title')),
                  h('span', { className: 'rs-count' }, t('page.count', { n: filteredRecords.length })),
                ),
                h('p', { className: 'rs-subtitle' }, t('page.subtitle')),
              ),
              workspaceFilter !== '__all__' && workspaceFilter !== '__ungrouped__'
                ? h(WorkspaceNewSessionButton, {
                    workspaceId: workspaceFilter,
                    useWorkspaceAccess,
                    onStart: startSession,
                    label: t('action.newSession'),
                  })
                : canCreateSession && h(
                    'button',
                    {
                      type: 'button',
                      className: 'rs-primary-btn',
                      onClick: () => { startSession(undefined); },
                    },
                    h(IconPlus),
                    h('span', null, t('action.newSession')),
                  ),
            ),
            h(
              'div',
              { className: 'rs-controls' },
              h(
                'div',
                { className: 'rs-tabs', role: 'group', 'aria-label': t('panel.title') },
                [
                  { id: 'all', label: t('filter.all'), count: tabCounts.all },
                  { id: 'active', label: t('filter.active'), count: tabCounts.active },
                  { id: 'pinned', label: t('filter.pinned'), count: tabCounts.pinned },
                  { id: 'archived', label: t('filter.archived'), count: tabCounts.archived },
                ].map((tab) => h(
                  'button',
                  {
                    key: tab.id,
                    type: 'button',
                    'aria-pressed': filter === tab.id,
                    'data-active': filter === tab.id ? 'true' : undefined,
                    className: 'rs-tab',
                    onClick: () => {
                      setFilter(tab.id);
                      setNotice(null);
                    },
                  },
                  h('span', null, tab.label),
                  h('span', { className: 'rs-tab-count' }, String(tab.count)),
                )),
              ),
              h(
                'div',
                { className: 'rs-right-controls' },
                h(
                  'select',
                  {
                    className: 'rs-select',
                    value: workspaceFilter,
                    'aria-label': t('workspace.filterAria'),
                    onChange: (e) => {
                      setWorkspaceFilter(e.target.value);
                      setNotice(null);
                    },
                  },
                  h('option', { value: '__all__' }, t('workspace.all')),
                  workspaceOptions.map((opt) => h(
                    'option',
                    { key: opt.id, value: opt.id },
                    opt.title + ' (' + opt.count + ')',
                  )),
                ),
                h(
                  'div',
                  { className: 'rs-seg', role: 'group', 'aria-label': t('grouping.aria') },
                  h(
                    'button',
                    {
                      type: 'button',
                      className: 'rs-seg-btn',
                      'aria-pressed': grouping === 'time',
                      'data-active': grouping === 'time' ? 'true' : undefined,
                      onClick: () => { changeGrouping('time'); },
                    },
                    t('grouping.time'),
                  ),
                  h(
                    'button',
                    {
                      type: 'button',
                      className: 'rs-seg-btn',
                      'aria-pressed': grouping === 'flat',
                      'data-active': grouping === 'flat' ? 'true' : undefined,
                      onClick: () => { changeGrouping('flat'); },
                    },
                    t('grouping.flat'),
                  ),
                ),
              ),
            ),
            h(
              'div',
              { className: 'rs-search-wrap' },
              h(IconSearch),
              h('input', {
                ref: searchInputRef,
                type: 'search',
                className: 'rs-search-input',
                value: query,
                placeholder: t('search.placeholder'),
                'aria-label': t('search.placeholder'),
                onChange: (e) => { setQuery(sanitizeSearchQuery(e.target.value)); },
                onKeyDown: (e) => {
                  if (e.key === 'Escape' && query) {
                    e.stopPropagation();
                    setQuery('');
                  } else if (e.key === 'Enter' && normalizedQuery) {
                    const firstOpenable = filteredRecords.find((item) => !item.archived);
                    if (firstOpenable) {
                      e.preventDefault();
                      openSession(firstOpenable.id);
                    }
                  }
                },
              }),
              !query && h('span', { className: 'rs-kbd', title: t('search.shortcutHint'), 'aria-hidden': true }, '/'),
              query && h(
                'button',
                {
                  type: 'button',
                  className: 'rs-icon-btn',
                  title: t('action.clearSearch'),
                  'aria-label': t('action.clearSearch'),
                  onClick: () => {
                    setQuery('');
                    if (searchInputRef.current) searchInputRef.current.focus();
                  },
                },
                h(IconClose),
              ),
            ),
            normalizedQuery && remoteSearch.status === 'loading' && h(
              'div',
              { className: 'rs-search-status', role: 'status' },
              t('search.searching'),
            ),
            normalizedQuery && remoteSearch.status === 'ready' && remoteSearch.hasMore && h(
              'div',
              { className: 'rs-search-status' },
              t('search.hasMore'),
            ),
            normalizedQuery && remoteSearch.status === 'error' && h(
              'div',
              { className: 'rs-search-status', role: 'status' },
              t('search.remoteError'),
            ),
            notice && h(
              'div',
              { className: 'rs-notice', 'data-tone': notice.tone, role: 'status' },
              h('span', null, notice.text),
              h(
                'div',
                { className: 'rs-notice-actions' },
                notice.undoItem && h(
                  'button',
                  {
                    type: 'button',
                    className: 'rs-text-btn',
                    onClick: () => { handleUnarchive(notice.undoItem); },
                  },
                  t('action.undo'),
                ),
                notice.stopArchiveItem && h(
                  'button',
                  {
                    type: 'button',
                    className: 'rs-text-btn',
                    onClick: () => { handleArchive(notice.stopArchiveItem, true); },
                  },
                  t('action.stopAndArchive'),
                ),
                h(
                  'button',
                  {
                    type: 'button',
                    className: 'rs-icon-btn',
                    title: t('action.dismiss'),
                    'aria-label': t('action.dismiss'),
                    onClick: () => { setNotice(null); },
                  },
                  h(IconClose),
                ),
              ),
            ),
            isLoading
              ? h('div', { className: 'rs-empty' }, h('p', { className: 'rs-empty-hint' }, t('empty.loading')))
              : filteredRecords.length === 0
                ? h(
                    'div',
                    { className: 'rs-empty' },
                    h('p', { className: 'rs-empty-title' }, hasActiveFilters ? t('empty.noMatches') : t('empty.noSessions')),
                    h('p', { className: 'rs-empty-hint' }, hasActiveFilters ? t('empty.noMatchesHint') : t('empty.noSessionsHint')),
                    hasActiveFilters && h(
                      'div',
                      { style: { display: 'inline-flex', gap: '8px', flexWrap: 'wrap', justifyContent: 'center' } },
                      workspaceFilter !== '__all__' && h(
                        'button',
                        { type: 'button', className: 'rs-text-btn', onClick: () => { setWorkspaceFilter('__all__'); } },
                        t('action.allWorkspaces'),
                      ),
                      h(
                        'button',
                        { type: 'button', className: 'rs-text-btn', onClick: handleResetFilters },
                        t('action.resetFilters'),
                      ),
                    ),
                  )
                : grouping === 'time'
                  ? buckets.map((bucket) => h(
                      'section',
                      { key: bucket.key, className: 'rs-bucket', 'aria-label': bucket.label },
                      h(
                        'div',
                        { className: 'rs-bucket-head' },
                        h('span', null, bucket.label),
                        h('span', { className: 'rs-tab-count' }, String(bucket.items.length)),
                      ),
                      renderRows(bucket.items),
                    ))
                  : renderRows(filteredRecords),
          ),
        ),
      );
    }

    return {
      inject: ['slots', 'locale', 'uiWorkspace', 'sessions'],
      apply(ctx) {
        ctx.effect(() => {
          const dEn = ctx.locale.register(NS, 'en', en);
          const dZh = ctx.locale.register(NS, 'zh', zh);
          return () => {
            dZh();
            dEn();
          };
        }, 'recent-sessions: dictionaries');

        const t = ctx.locale.bind(NS);
        const uiWorkspace = ctx.uiWorkspace;
        const sessions = ctx.sessions;

        ctx.slots.inject('sidebar.panellist', () => ctx.slots.register({
          name: 'sidebar.panellist',
          id: PANEL_ID,
          order: -10,
          locale: NS,
          label: () => t('panel.title'),
        }, RecentSessionsIcon));

        ctx.slots.inject('sidebar.panellist.trailing', () => ctx.slots.register({
          name: 'sidebar.panellist.trailing',
          id: PANEL_ID,
          order: 0,
          locale: NS,
        }, RecentSessionsTrailing));

        ctx.slots.inject('main', () => ctx.slots.register({
          name: 'main',
          key: PANEL_ID,
          locale: NS,
          inject: () => ({
            openSession: (id) => uiWorkspace.openSession(id),
            startSession: (workspaceId) => uiWorkspace.startSession(workspaceId),
            archiveSession: (id, options) => uiWorkspace.archiveSession(id, options),
            unarchiveSession: (id) => uiWorkspace.unarchiveSession(id),
            searchSessions: async (query, signal) => {
              const result = await sessions.search(query, signal);
              if (!result.ok) {
                throw new Error(result.error && result.error.message ? result.error.message : 'search failed');
              }
              return result.value;
            },
            getLocaleId: () => {
              const snap = ctx.locale.getLocale();
              return snap && snap.active ? snap.active : 'en';
            },
          }),
        }, RecentSessionsPage));
      },
    };
  },
});

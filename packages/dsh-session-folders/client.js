window.__ModuleLoader__.load({
  id: '@inkai/dsh-session-folders',
  factory(require) {
    const React = require('react');
    const h = React.createElement;
    const { useState, useEffect, useMemo, useRef, useCallback } = React;

    const NS = 'ink.sessionFolders';
    const PANEL_ID = 'session-folders';
    const BASE_PATH = '/api/ink-session-folders';
    const STYLE_ATTR = 'dsh-session-folders';
    const DRAG_MIME = 'application/x-dsh-session';

    const COLORS = [
      { id: 'blue', hex: '#4F7CF0' },
      { id: 'emerald', hex: '#1EA684' },
      { id: 'amber', hex: '#D98A1A' },
      { id: 'rose', hex: '#E05A66' },
      { id: 'violet', hex: '#8B68E8' },
      { id: 'slate', hex: '#768396' },
    ];
    const COLOR_MAP = Object.fromEntries(COLORS.map((c) => [c.id, c.hex]));

    const zh = {
      'panel.title': '工作区目录',
      'page.subtitle': '在工作区内用二级目录聚合长期任务，释放顶部置顶空间',
      'page.stats': '{folders} 个目录 · {grouped} 个已归类会话',
      'action.newFolder': '新建目录',
      'action.newFolderInWs': '新建二级目录…',
      'action.newFolderAndMove': '新建目录并移入…',
      'action.moveToFolder': '移至二级目录',
      'action.removeFromFolder': '移出当前目录',
      'action.addSessions': '添加会话',
      'action.newSessionInFolder': '在此目录新建会话',
      'action.rename': '重命名 / 换色',
      'action.moveUp': '上移',
      'action.moveDown': '下移',
      'action.deleteFolder': '删除目录',
      'action.unpin': '取消置顶',
      'action.alsoUnpin': '同时取消置顶',
      'action.save': '保存',
      'action.create': '创建',
      'action.confirmDelete': '确认删除',
      'action.cancel': '取消',
      'action.close': '关闭',
      'action.clearSearch': '清除搜索',
      'action.openFolders': '打开工作区目录',
      'action.selectPinned': '全选已置顶',
      'action.unselectAll': '取消全选',
      'filter.all': '全部',
      'filter.attention': '进行中 / 待处理',
      'filter.pinned': '仅已置顶',
      'workspace.all': '全部工作区',
      'workspace.default': '默认工作区',
      'workspace.ungrouped': '未分组工作区',
      'search.placeholder': '搜索目录名或会话标题…（按 / 聚焦）',
      'session.untitled': '未命名会话',
      'session.pinned': '已置顶',
      'session.current': '当前',
      'status.running': '进行中',
      'status.approval': '待审批',
      'status.planReview': '计划待审',
      'status.question': '待回答',
      'status.failed': '出错',
      'time.now': '刚刚',
      'time.minutes': '{n} 分钟前',
      'time.hours': '{n} 小时前',
      'time.days': '{n} 天前',
      'folder.empty': '目录为空，可点击「添加会话」或直接从左侧边栏拖入会话到此卡片。',
      'folder.dropHint': '松开鼠标即可移入「{name}」',
      'folder.ungroupedTitle': '未归类会话',
      'folder.ungroupedPinnedHint': '（含 {n} 个已置顶，适合归类到二级目录后取消置顶）',
      'folder.noneInWorkspace': '该工作区还没有二级目录，点击右上角「新建目录」开始聚合长期任务。',
      'folder.noneAll': '还没有创建任何工作区二级目录',
      'folder.noneAllHint': '点击右上角「新建目录」，或在左侧任意工作区 / 会话右键菜单中选择「新建二级目录」「移至二级目录」。',
      'folder.noMatches': '没有符合条件的目录或会话',
      'folder.noMatchesHint': '尝试更换关键词，或切换回「全部」筛选。',
      'folder.hoverLabel': '目录：{name}',
      'folder.rowBadgeTitle': '所属目录：{name}',
      'modal.createTitle': '新建二级目录',
      'modal.editTitle': '编辑目录',
      'modal.workspaceLabel': '所属工作区',
      'modal.nameLabel': '目录名称',
      'modal.namePlaceholder': '例如：商城首页 SSR 优化、长期巡检、周报与复盘…',
      'modal.colorLabel': '目录颜色',
      'modal.unpinAfterMove': '移入目录后自动取消该会话的置顶',
      'modal.assignTitle': '向「{name}」添加会话',
      'modal.assignHint': '勾选该工作区下的会话加入此目录；已置顶的长期会话优先列在上方。',
      'modal.assignPinnedGroup': '已置顶会话（优先整理）',
      'modal.assignOtherGroup': '其他未归类 / 其他目录会话',
      'modal.assignUnpinCheck': '移入目录后同时取消这些会话的置顶',
      'modal.assignEmpty': '该工作区暂无可添加的其他会话。',
      'modal.assignSubmit': '移入所选（{n}）',
      'modal.searchPlaceholder': '筛选会话标题…',
      'modal.deleteTitle': '删除目录「{name}」？',
      'modal.deleteDesc': '仅删除目录分组本身，目录内的 {n} 个会话会完整保留在原工作区中，不会被删除或归档。',
      'toast.moved': '已移入目录「{name}」',
      'toast.movedPinned': '已移入目录「{name}」（该会话当前仍处于置顶状态）',
      'toast.removed': '已移出目录',
      'toast.created': '已创建目录「{name}」',
      'toast.updated': '已更新目录「{name}」',
      'toast.deleted': '已删除目录「{name}」',
      'toast.unpinned': '已取消置顶',
      'toast.unpinFailed': '取消置顶失败，请稍后重试',
      'toast.moveFailed': '移动到目录失败，请稍后重试',
      'toast.removeFailed': '移出目录失败，请稍后重试',
      'toast.sessionInFolder': '当前会话已关联到目录「{name}」',
      'toast.unpinPartialFailed': '已移入目录，但有部分会话取消置顶失败',
      'toast.openFolders': '查看目录',
      'toast.crossWorkspaceBlocked': '会话「{title}」不属于该目录所在工作区，已跳过。',
      'toast.failed': '操作失败：{message}',
      'color.blue': '蓝色',
      'color.emerald': '翠绿',
      'color.amber': '琥珀',
      'color.rose': '玫红',
      'color.violet': '紫罗兰',
      'color.slate': '石板灰',
    };

    const en = {
      'panel.title': 'Folders',
      'page.subtitle': 'Group long-running sessions into secondary folders per workspace to keep pinned sessions uncluttered',
      'page.stats': '{folders} folders · {grouped} grouped sessions',
      'action.newFolder': 'New folder',
      'action.newFolderInWs': 'New folder…',
      'action.newFolderAndMove': 'New folder & move…',
      'action.moveToFolder': 'Move to folder',
      'action.removeFromFolder': 'Remove from folder',
      'action.addSessions': 'Add sessions',
      'action.newSessionInFolder': 'New session in folder',
      'action.rename': 'Rename / color',
      'action.moveUp': 'Move up',
      'action.moveDown': 'Move down',
      'action.deleteFolder': 'Delete folder',
      'action.unpin': 'Unpin',
      'action.alsoUnpin': 'Also unpin',
      'action.save': 'Save',
      'action.create': 'Create',
      'action.confirmDelete': 'Delete folder',
      'action.cancel': 'Cancel',
      'action.close': 'Close',
      'action.clearSearch': 'Clear search',
      'action.openFolders': 'Open workspace folders',
      'action.selectPinned': 'Select pinned',
      'action.unselectAll': 'Clear selection',
      'filter.all': 'All',
      'filter.attention': 'Active / Attention',
      'filter.pinned': 'Pinned only',
      'workspace.all': 'All workspaces',
      'workspace.default': 'Default workspace',
      'workspace.ungrouped': 'Ungrouped',
      'search.placeholder': 'Search folders or session titles… (press /)',
      'session.untitled': 'Untitled session',
      'session.pinned': 'Pinned',
      'session.current': 'Current',
      'status.running': 'Running',
      'status.approval': 'Approval',
      'status.planReview': 'Plan review',
      'status.question': 'Answer',
      'status.failed': 'Failed',
      'time.now': 'Just now',
      'time.minutes': '{n}m ago',
      'time.hours': '{n}h ago',
      'time.days': '{n}d ago',
      'folder.empty': 'Empty folder. Click "Add sessions" or drag any session row from the left sidebar onto this card.',
      'folder.dropHint': 'Drop to move into "{name}"',
      'folder.ungroupedTitle': 'Ungrouped sessions',
      'folder.ungroupedPinnedHint': '({n} pinned — great candidates to file into a folder and unpin)',
      'folder.noneInWorkspace': 'No folders in this workspace yet. Click "New folder" to group long-running tasks.',
      'folder.noneAll': 'No workspace folders yet',
      'folder.noneAllHint': 'Click "New folder" above, or right-click any workspace / session in the left sidebar to create and assign folders.',
      'folder.noMatches': 'No matching folders or sessions',
      'folder.noMatchesHint': 'Try another keyword or switch back to the "All" filter.',
      'folder.hoverLabel': 'Folder: {name}',
      'folder.rowBadgeTitle': 'Folder: {name}',
      'modal.createTitle': 'New workspace folder',
      'modal.editTitle': 'Edit folder',
      'modal.workspaceLabel': 'Workspace',
      'modal.nameLabel': 'Folder name',
      'modal.namePlaceholder': 'e.g. SSR performance, Long-term patrol, Weekly reports…',
      'modal.colorLabel': 'Accent color',
      'modal.unpinAfterMove': 'Unpin this session after moving into the folder',
      'modal.assignTitle': 'Add sessions to "{name}"',
      'modal.assignHint': 'Select sessions from this workspace to move into the folder. Pinned sessions appear first.',
      'modal.assignPinnedGroup': 'Pinned sessions (declutter first)',
      'modal.assignOtherGroup': 'Other sessions in workspace',
      'modal.assignUnpinCheck': 'Also unpin selected sessions after moving',
      'modal.assignEmpty': 'No other sessions available in this workspace.',
      'modal.assignSubmit': 'Move selected ({n})',
      'modal.searchPlaceholder': 'Filter session titles…',
      'modal.deleteTitle': 'Delete folder "{name}"?',
      'modal.deleteDesc': 'Only the folder group is removed. All {n} session(s) stay untouched in their workspace.',
      'toast.moved': 'Moved to "{name}"',
      'toast.movedPinned': 'Moved to "{name}" (session is still pinned)',
      'toast.removed': 'Removed from folder',
      'toast.created': 'Created folder "{name}"',
      'toast.updated': 'Updated folder "{name}"',
      'toast.deleted': 'Deleted folder "{name}"',
      'toast.unpinned': 'Session unpinned',
      'toast.unpinFailed': 'Failed to unpin. Please try again.',
      'toast.moveFailed': 'Failed to move to folder. Please try again.',
      'toast.removeFailed': 'Failed to remove from folder. Please try again.',
      'toast.sessionInFolder': 'Current session linked to folder "{name}"',
      'toast.unpinPartialFailed': 'Moved into folder, but some sessions could not be unpinned',
      'toast.openFolders': 'Open folders',
      'toast.crossWorkspaceBlocked': '"{title}" belongs to a different workspace and was skipped.',
      'toast.failed': 'Action failed: {message}',
      'color.blue': 'Blue',
      'color.emerald': 'Emerald',
      'color.amber': 'Amber',
      'color.rose': 'Rose',
      'color.violet': 'Violet',
      'color.slate': 'Slate',
    };

    const STYLES = [
      '.sf-page {',
      '  width: 100%;',
      '  height: 100%;',
      '  overflow-y: auto;',
      '  scrollbar-gutter: stable;',
      '  color: var(--dsw-alias-label-primary);',
      '  box-sizing: border-box;',
      '}',
      '.sf-content {',
      '  max-width: calc(960px + 2 * clamp(20px, 4vw, 44px));',
      '  margin: 0 auto;',
      '  padding: 0 clamp(20px, 4vw, 44px) 52px;',
      '  box-sizing: border-box;',
      '  display: flex;',
      '  flex-direction: column;',
      '  min-height: 100%;',
      '}',
      '.sf-head {',
      '  display: flex;',
      '  flex-wrap: wrap;',
      '  align-items: center;',
      '  justify-content: space-between;',
      '  gap: 12px 16px;',
      '  padding-top: 28px;',
      '  margin-bottom: 18px;',
      '}',
      '[data-platform="darwin"] .sf-head {',
      '  padding-top: calc(28px + var(--dsh-frame-top-clearance, 0px));',
      '}',
      '.sf-title-group {',
      '  display: flex;',
      '  flex-direction: column;',
      '  gap: 3px;',
      '  min-width: 0;',
      '}',
      '.sf-title-row {',
      '  display: flex;',
      '  align-items: baseline;',
      '  gap: 10px;',
      '  flex-wrap: wrap;',
      '}',
      '.sf-title {',
      '  margin: 0;',
      '  font-size: 20px;',
      '  line-height: 28px;',
      '  font-weight: 500;',
      '  color: var(--dsw-alias-label-primary);',
      '}',
      '.sf-stats {',
      '  font-size: 12px;',
      '  line-height: 18px;',
      '  color: var(--dsw-alias-label-secondary);',
      '  font-variant-numeric: tabular-nums;',
      '}',
      '.sf-subtitle {',
      '  margin: 0;',
      '  font-size: 13px;',
      '  line-height: 20px;',
      '  color: var(--dsw-alias-label-secondary);',
      '}',
      '.sf-toolbar {',
      '  display: flex;',
      '  flex-wrap: wrap;',
      '  align-items: center;',
      '  gap: 10px;',
      '  margin-bottom: 14px;',
      '}',
      '.sf-search-wrap {',
      '  position: relative;',
      '  flex: 1 1 240px;',
      '  min-width: 0;',
      '}',
      '.sf-search-icon {',
      '  position: absolute;',
      '  left: 11px;',
      '  top: 50%;',
      '  transform: translateY(-50%);',
      '  color: var(--dsw-alias-label-secondary);',
      '  pointer-events: none;',
      '  display: inline-flex;',
      '}',
      '.sf-search {',
      '  width: 100%;',
      '  height: 34px;',
      '  padding: 0 30px 0 32px;',
      '  border: 0.5px solid var(--dsw-alias-border-l3, var(--dsw-alias-border-l2));',
      '  border-radius: 10px;',
      '  background: var(--dsw-alias-bg-layer-1, var(--dsw-alias-bg-base));',
      '  color: var(--dsw-alias-label-primary);',
      '  font-family: inherit;',
      '  font-size: 13px;',
      '  box-sizing: border-box;',
      '}',
      '.sf-search::-webkit-search-cancel-button {',
      '  -webkit-appearance: none;',
      '  display: none;',
      '}',
      '.sf-search:focus-visible {',
      '  outline: var(--dsw-focus-ring-width, 2px) solid var(--dsw-focus-ring-color, var(--dsw-alias-state-business-primary, var(--dsw-alias-brand-primary)));',
      '  outline-offset: 1px;',
      '}',
      '.sf-search-clear {',
      '  position: absolute;',
      '  right: 6px;',
      '  top: 50%;',
      '  transform: translateY(-50%);',
      '  width: 22px;',
      '  height: 22px;',
      '  border: none;',
      '  border-radius: 6px;',
      '  background: transparent;',
      '  color: var(--dsw-alias-label-secondary);',
      '  cursor: pointer;',
      '  display: inline-flex;',
      '  align-items: center;',
      '  justify-content: center;',
      '}',
      '.sf-ws-tabs {',
      '  display: flex;',
      '  flex-wrap: wrap;',
      '  align-items: center;',
      '  gap: 6px;',
      '  margin-bottom: 18px;',
      '}',
      '.sf-tab {',
      '  display: inline-flex;',
      '  align-items: center;',
      '  gap: 6px;',
      '  height: 30px;',
      '  padding: 0 11px;',
      '  border: 0.5px solid var(--dsw-alias-border-l3, var(--dsw-alias-border-l2));',
      '  border-radius: 999px;',
      '  corner-shape: round;',
      '  background: transparent;',
      '  color: var(--dsw-alias-label-secondary);',
      '  font-family: inherit;',
      '  font-size: 12px;',
      '  font-weight: 500;',
      '  cursor: pointer;',
      '  white-space: nowrap;',
      '}',
      '@media (hover: hover) {',
      '  .sf-tab:hover {',
      '    background: var(--dsw-alias-interactive-bg-hover, var(--dsw-alias-bg-layer-2));',
      '    color: var(--dsw-alias-label-primary);',
      '  }',
      '}',
      '.sf-tab[aria-pressed="true"] {',
      '  border-color: var(--dsw-alias-brand-primary);',
      '  background: var(--dsw-alias-interactive-bg-hover, var(--dsw-alias-bg-layer-2));',
      '  color: var(--dsw-alias-label-primary);',
      '}',
      '.sf-tab-count {',
      '  font-size: 11px;',
      '  color: var(--dsw-alias-label-secondary);',
      '  font-variant-numeric: tabular-nums;',
      '}',
      '.sf-seg {',
      '  display: inline-flex;',
      '  align-items: center;',
      '  padding: 2px;',
      '  border-radius: 9px;',
      '  border: 0.5px solid var(--dsw-alias-border-l2);',
      '  background: var(--dsw-alias-interactive-bg-hover, var(--dsw-alias-bg-layer-2));',
      '  flex: none;',
      '}',
      '.sf-seg-btn {',
      '  height: 26px;',
      '  padding: 0 10px;',
      '  border: none;',
      '  border-radius: 7px;',
      '  background: transparent;',
      '  color: var(--dsw-alias-label-secondary);',
      '  font-family: inherit;',
      '  font-size: 12px;',
      '  font-weight: 500;',
      '  cursor: pointer;',
      '  white-space: nowrap;',
      '}',
      '.sf-seg-btn[aria-pressed="true"] {',
      '  background: var(--dsw-alias-bg-layer-1, var(--dsw-alias-bg-base));',
      '  color: var(--dsw-alias-label-primary);',
      '  box-shadow: var(--dsw-elevation-soft, 0 1px 2px rgba(0, 0, 0, 0.1));',
      '}',
      '.sf-btn {',
      '  display: inline-flex;',
      '  align-items: center;',
      '  justify-content: center;',
      '  gap: 6px;',
      '  height: 32px;',
      '  padding: 0 12px;',
      '  border: 0.5px solid var(--dsw-alias-border-l3, var(--dsw-alias-border-l2));',
      '  border-radius: 8px;',
      '  background: transparent;',
      '  color: var(--dsw-alias-label-primary);',
      '  font-family: inherit;',
      '  font-size: 13px;',
      '  font-weight: 500;',
      '  cursor: pointer;',
      '  white-space: nowrap;',
      '}',
      '@media (hover: hover) {',
      '  .sf-btn:hover:not(:disabled) {',
      '    background: var(--dsw-alias-interactive-bg-hover, var(--dsw-alias-bg-layer-2));',
      '  }',
      '}',
      '.sf-btn:disabled {',
      '  opacity: 0.45;',
      '  cursor: default;',
      '}',
      '.sf-btn-primary {',
      '  border-color: transparent;',
      '  background: var(--dsw-alias-button-primary-fill, var(--dsw-alias-brand-primary));',
      '  color: var(--dsw-alias-label-primary-foreground);',
      '}',
      '@media (hover: hover) {',
      '  .sf-btn-primary:hover:not(:disabled) {',
      '    background: var(--dsw-alias-button-primary-hover, var(--dsw-alias-brand-primary));',
      '  }',
      '}',
      '.sf-btn-danger {',
      '  border-color: transparent;',
      '  background: var(--dsw-alias-state-error-primary);',
      '  color: var(--dsw-alias-label-on-color, #ffffff);',
      '}',
      '@media (hover: hover) {',
      '  .sf-btn-danger:hover:not(:disabled) {',
      '    background: color-mix(in srgb, var(--dsw-alias-state-error-primary) 88%, black);',
      '  }',
      '}',
      '.sf-btn-sm {',
      '  height: 26px;',
      '  padding: 0 8px;',
      '  font-size: 12px;',
      '  border-radius: 7px;',
      '}',
      '.sf-icon-btn {',
      '  display: inline-flex;',
      '  align-items: center;',
      '  justify-content: center;',
      '  width: 26px;',
      '  height: 26px;',
      '  padding: 0;',
      '  border: none;',
      '  border-radius: 7px;',
      '  background: transparent;',
      '  color: var(--dsw-alias-label-secondary);',
      '  cursor: pointer;',
      '  flex: none;',
      '}',
      '@media (hover: hover) {',
      '  .sf-icon-btn:hover:not(:disabled) {',
      '    background: var(--dsw-alias-interactive-bg-hover, var(--dsw-alias-bg-layer-2));',
      '    color: var(--dsw-alias-label-primary);',
      '  }',
      '}',
      '.sf-icon-btn:disabled {',
      '  opacity: 0.35;',
      '  cursor: default;',
      '}',
      '.sf-btn:focus-visible, .sf-icon-btn:focus-visible, .sf-tab:focus-visible, .sf-seg-btn:focus-visible, .sf-folder-toggle:focus-visible, .sf-row-main:focus-visible, .sf-color-swatch:focus-visible, .sf-select:focus-visible, .sf-search-clear:focus-visible {',
      '  outline: var(--dsw-focus-ring-width, 2px) solid var(--dsw-focus-ring-color, var(--dsw-alias-state-business-primary, var(--dsw-alias-brand-primary)));',
      '  outline-offset: 1px;',
      '}',
      '.sf-color-swatch:focus-visible { outline-offset: 4px; }',
      '.sf-notice {',
      '  display: flex;',
      '  align-items: center;',
      '  justify-content: space-between;',
      '  gap: 10px;',
      '  padding: 9px 12px;',
      '  margin-bottom: 14px;',
      '  border-radius: 10px;',
      '  border: 0.5px solid var(--dsw-alias-border-l2);',
      '  background: var(--dsw-alias-interactive-bg-hover, var(--dsw-alias-bg-layer-2));',
      '  font-size: 12px;',
      '  line-height: 18px;',
      '}',
      '.sf-notice[data-tone="error"] {',
      '  border-color: var(--dsw-alias-state-error-primary);',
      '  color: var(--dsw-alias-state-error-primary);',
      '}',
      '.sf-ws-section {',
      '  display: flex;',
      '  flex-direction: column;',
      '  gap: 10px;',
      '  margin-bottom: 24px;',
      '}',
      '.sf-ws-head {',
      '  display: flex;',
      '  align-items: center;',
      '  justify-content: space-between;',
      '  gap: 10px;',
      '  padding: 2px 2px;',
      '}',
      '.sf-ws-head-left {',
      '  display: flex;',
      '  align-items: baseline;',
      '  gap: 8px;',
      '  min-width: 0;',
      '}',
      '.sf-ws-title {',
      '  margin: 0;',
      '  font-size: 14px;',
      '  font-weight: 600;',
      '  line-height: 20px;',
      '  color: var(--dsw-alias-label-primary);',
      '  overflow: hidden;',
      '  text-overflow: ellipsis;',
      '  white-space: nowrap;',
      '}',
      '.sf-ws-path {',
      '  font-size: 12px;',
      '  color: var(--dsw-alias-label-secondary);',
      '  overflow: hidden;',
      '  text-overflow: ellipsis;',
      '  white-space: nowrap;',
      '}',
      '.sf-folder-card {',
      '  border: 0.5px solid var(--dsw-alias-border-l2);',
      '  border-radius: var(--dsw-radius-lg, 12px);',
      '  background: var(--dsw-alias-settings-card-fill, var(--dsw-alias-bg-layer-1));',
      '  overflow: hidden;',
      '  transition: border-color 120ms ease, box-shadow 120ms ease;',
      '}',
      '.sf-folder-card[data-drag-over="true"] {',
      '  border-color: var(--dsw-alias-state-business-primary, var(--dsw-alias-brand-primary));',
      '  box-shadow: 0 0 0 2px color-mix(in srgb, var(--dsw-alias-state-business-primary, #4F7CF0) 24%, transparent);',
      '}',
      '.sf-folder-head {',
      '  display: flex;',
      '  align-items: center;',
      '  justify-content: space-between;',
      '  gap: 8px;',
      '  padding: 8px 10px 8px 8px;',
      '}',
      '.sf-folder-toggle {',
      '  flex: 1;',
      '  min-width: 0;',
      '  display: inline-flex;',
      '  align-items: center;',
      '  gap: 8px;',
      '  padding: 4px 6px;',
      '  border: none;',
      '  border-radius: 8px;',
      '  background: transparent;',
      '  color: var(--dsw-alias-label-primary);',
      '  font-family: inherit;',
      '  font-size: 14px;',
      '  font-weight: 500;',
      '  text-align: left;',
      '  cursor: pointer;',
      '}',
      '@media (hover: hover) {',
      '  .sf-folder-toggle:hover {',
      '    background: var(--dsw-alias-interactive-bg-hover, var(--dsw-alias-bg-layer-2));',
      '  }',
      '}',
      '.sf-folder-name {',
      '  min-width: 0;',
      '  overflow: hidden;',
      '  text-overflow: ellipsis;',
      '  white-space: nowrap;',
      '}',
      '.sf-folder-count {',
      '  flex: none;',
      '  padding: 1px 7px;',
      '  border-radius: 999px;',
      '  corner-shape: round;',
      '  background: var(--dsw-alias-interactive-bg-hover, var(--dsw-alias-bg-layer-2));',
      '  color: var(--dsw-alias-label-secondary);',
      '  font-size: 11px;',
      '  font-weight: 500;',
      '  font-variant-numeric: tabular-nums;',
      '}',
      '.sf-folder-actions {',
      '  display: inline-flex;',
      '  align-items: center;',
      '  gap: 2px;',
      '  flex: none;',
      '}',
      '.sf-drop-banner {',
      '  padding: 6px 14px;',
      '  font-size: 12px;',
      '  color: var(--dsw-alias-state-business-primary, var(--dsw-alias-brand-primary));',
      '  border-top: 0.5px dashed var(--dsw-alias-border-l2);',
      '}',
      '.sf-folder-body {',
      '  border-top: 0.5px solid var(--dsw-alias-border-l2);',
      '  padding: 4px 6px 6px;',
      '}',
      '.sf-folder-empty {',
      '  margin: 0;',
      '  padding: 12px 10px;',
      '  font-size: 12px;',
      '  line-height: 18px;',
      '  color: var(--dsw-alias-label-secondary);',
      '}',
      '.sf-list {',
      '  list-style: none;',
      '  margin: 0;',
      '  padding: 0;',
      '  display: flex;',
      '  flex-direction: column;',
      '  gap: 2px;',
      '}',
      '.sf-row {',
      '  display: flex;',
      '  align-items: center;',
      '  gap: 6px;',
      '  border-radius: 8px;',
      '}',
      '@media (hover: hover) {',
      '  .sf-row:hover {',
      '    background: var(--dsw-alias-interactive-bg-hover, var(--dsw-alias-bg-layer-2));',
      '  }',
      '}',
      '.sf-row[data-current="true"] {',
      '  background: var(--dsw-alias-interactive-bg-hover, var(--dsw-alias-bg-layer-2));',
      '}',
      '.sf-row-main {',
      '  flex: 1;',
      '  min-width: 0;',
      '  display: flex;',
      '  align-items: center;',
      '  gap: 9px;',
      '  padding: 7px 8px;',
      '  border: none;',
      '  border-radius: 8px;',
      '  background: transparent;',
      '  color: inherit;',
      '  font-family: inherit;',
      '  text-align: left;',
      '  cursor: pointer;',
      '}',
      '.sf-dot {',
      '  flex: none;',
      '  width: 7px;',
      '  height: 7px;',
      '  border-radius: 50%;',
      '  corner-shape: round;',
      '  background: var(--dsw-alias-state-idle-primary);',
      '}',
      '.sf-dot[data-state="running"] { background: var(--dsw-alias-state-success-primary); }',
      '.sf-dot[data-state="warn"] { background: var(--dsw-alias-state-warn-primary); }',
      '.sf-dot[data-state="error"] { background: var(--dsw-alias-state-error-primary); }',
      '.sf-dot[data-state="unread"] { background: var(--dsw-alias-state-business-primary, var(--dsw-alias-brand-primary)); }',
      '.sf-row-title {',
      '  min-width: 0;',
      '  overflow: hidden;',
      '  text-overflow: ellipsis;',
      '  white-space: nowrap;',
      '  font-size: 13px;',
      '  line-height: 19px;',
      '  color: var(--dsw-alias-label-primary);',
      '}',
      '.sf-tag {',
      '  flex: none;',
      '  padding: 1px 6px;',
      '  border-radius: 999px;',
      '  corner-shape: round;',
      '  font-size: 11px;',
      '  line-height: 16px;',
      '  background: var(--dsw-alias-interactive-bg-hover, var(--dsw-alias-bg-layer-2));',
      '  color: var(--dsw-alias-label-secondary);',
      '}',
      '.sf-tag[data-tone="warn"] { color: var(--dsw-alias-state-warn-primary); }',
      '.sf-tag[data-tone="error"] { color: var(--dsw-alias-state-error-primary); }',
      '.sf-tag[data-tone="running"] { color: var(--dsw-alias-state-success-primary); }',
      '.sf-row-right {',
      '  display: inline-flex;',
      '  align-items: center;',
      '  gap: 6px;',
      '  padding-right: 6px;',
      '  flex: none;',
      '}',
      '.sf-time {',
      '  font-size: 11px;',
      '  color: var(--dsw-alias-label-secondary);',
      '  font-variant-numeric: tabular-nums;',
      '  white-space: nowrap;',
      '}',
      '.sf-select {',
      '  height: 26px;',
      '  max-width: 150px;',
      '  padding: 0 6px;',
      '  border: 0.5px solid var(--dsw-alias-border-l3, var(--dsw-alias-border-l2));',
      '  border-radius: 6px;',
      '  background: var(--dsw-alias-bg-layer-1, var(--dsw-alias-bg-base));',
      '  color: var(--dsw-alias-label-primary);',
      '  font-family: inherit;',
      '  font-size: 11px;',
      '  cursor: pointer;',
      '}',
      '.sf-select option, select.sf-input option {',
      '  background: var(--dsw-alias-bg-overlay, var(--dsw-alias-bg-layer-2));',
      '  color: var(--dsw-alias-label-primary);',
      '}',
      '.sf-empty {',
      '  display: flex;',
      '  flex-direction: column;',
      '  align-items: center;',
      '  text-align: center;',
      '  gap: 8px;',
      '  padding: 48px 24px;',
      '  border: 0.5px dashed var(--dsw-alias-border-l2);',
      '  border-radius: 14px;',
      '}',
      '.sf-empty-title {',
      '  margin: 0;',
      '  font-size: 15px;',
      '  font-weight: 500;',
      '  color: var(--dsw-alias-label-primary);',
      '}',
      '.sf-empty-hint {',
      '  margin: 0;',
      '  max-width: 460px;',
      '  font-size: 13px;',
      '  line-height: 20px;',
      '  color: var(--dsw-alias-label-secondary);',
      '}',
      /* Sidebar row trailing badge & hover badge */
      '.sf-row-trailing-icon {',
      '  display: inline-flex;',
      '  align-items: center;',
      '  justify-content: center;',
      '  flex: none;',
      '  width: 14px;',
      '  height: 14px;',
      '}',
      '.sf-hover-row {',
      '  display: inline-flex;',
      '  align-items: center;',
      '  gap: 6px;',
      '  font-size: 12px;',
      '  line-height: 18px;',
      '  color: var(--dsw-alias-label-secondary);',
      '}',
      '.sf-hover-dot {',
      '  width: 7px;',
      '  height: 7px;',
      '  border-radius: 50%;',
      '  corner-shape: round;',
      '  flex: none;',
      '}',
      '.sf-nav-trailing {',
      '  font-size: 11px;',
      '  line-height: 16px;',
      '  color: var(--dsw-alias-label-secondary);',
      '  font-variant-numeric: tabular-nums;',
      '}',
      /* Portalled modal */
      '.sf-modal-backdrop {',
      '  position: fixed;',
      '  inset: 0;',
      '  z-index: 1050;',
      '  display: flex;',
      '  align-items: center;',
      '  justify-content: center;',
      '  padding: max(24px, var(--dsh-frame-overlay-top, 24px)) 24px;',
      '  background: var(--dsw-alias-bg-mask-1, rgba(0, 0, 0, 0.38));',
      '  backdrop-filter: blur(4px);',
      '  -webkit-backdrop-filter: blur(4px);',
      '}',
      '.sf-modal {',
      '  width: 440px;',
      '  max-width: calc(100vw - 32px);',
      '  max-height: min(560px, 82vh);',
      '  display: flex;',
      '  flex-direction: column;',
      '  overflow: hidden;',
      '  border: 0.5px solid var(--dsw-alias-border-l2);',
      '  border-radius: 14px;',
      '  background: var(--dsw-alias-bg-overlay, var(--dsw-alias-bg-base));',
      '  color: var(--dsw-alias-label-primary);',
      '  box-shadow: var(--dsw-elevation-prominent, 0 18px 42px rgba(0, 0, 0, 0.28));',
      '}',
      '.sf-modal-head {',
      '  display: flex;',
      '  align-items: center;',
      '  justify-content: space-between;',
      '  padding: 14px 16px;',
      '  border-bottom: 0.5px solid var(--dsw-alias-border-l2);',
      '}',
      '.sf-modal-title {',
      '  margin: 0;',
      '  font-size: 15px;',
      '  font-weight: 500;',
      '  line-height: 22px;',
      '}',
      '.sf-modal-body {',
      '  flex: 1;',
      '  min-height: 0;',
      '  overflow-y: auto;',
      '  padding: 16px;',
      '  display: flex;',
      '  flex-direction: column;',
      '  gap: 14px;',
      '}',
      '.sf-field {',
      '  display: flex;',
      '  flex-direction: column;',
      '  gap: 6px;',
      '}',
      '.sf-label {',
      '  font-size: 12px;',
      '  font-weight: 500;',
      '  color: var(--dsw-alias-label-secondary);',
      '}',
      '.sf-input {',
      '  width: 100%;',
      '  height: 36px;',
      '  padding: 0 10px;',
      '  border: 0.5px solid var(--dsw-alias-border-l3, var(--dsw-alias-border-l2));',
      '  border-radius: 8px;',
      '  background: var(--dsw-alias-bg-layer-1, var(--dsw-alias-bg-base));',
      '  color: var(--dsw-alias-label-primary);',
      '  font-family: inherit;',
      '  font-size: 13px;',
      '  box-sizing: border-box;',
      '}',
      '.sf-input:focus-visible {',
      '  outline: var(--dsw-focus-ring-width, 2px) solid var(--dsw-focus-ring-color, var(--dsw-alias-state-business-primary, var(--dsw-alias-brand-primary)));',
      '  outline-offset: 1px;',
      '}',
      '.sf-colors {',
      '  display: flex;',
      '  align-items: center;',
      '  gap: 10px;',
      '}',
      '.sf-color-swatch {',
      '  width: 24px;',
      '  height: 24px;',
      '  border-radius: 50%;',
      '  corner-shape: round;',
      '  border: 2px solid transparent;',
      '  padding: 0;',
      '  cursor: pointer;',
      '  box-sizing: border-box;',
      '}',
      '.sf-color-swatch[aria-pressed="true"] {',
      '  box-shadow: 0 0 0 2px var(--dsw-alias-bg-overlay, var(--dsw-alias-bg-base)), 0 0 0 4px var(--dsw-alias-label-primary);',
      '}',
      '.sf-check-row {',
      '  display: flex;',
      '  align-items: center;',
      '  gap: 8px;',
      '  font-size: 13px;',
      '  color: var(--dsw-alias-label-primary);',
      '  cursor: pointer;',
      '}',
      '.sf-pick-group-title {',
      '  font-size: 11px;',
      '  font-weight: 600;',
      '  color: var(--dsw-alias-label-secondary);',
      '  margin: 4px 0 4px;',
      '}',
      '.sf-pick-list {',
      '  display: flex;',
      '  flex-direction: column;',
      '  gap: 4px;',
      '}',
      '.sf-pick-item {',
      '  display: flex;',
      '  align-items: center;',
      '  gap: 8px;',
      '  padding: 7px 8px;',
      '  border-radius: 8px;',
      '  border: 0.5px solid var(--dsw-alias-border-l2);',
      '  cursor: pointer;',
      '  font-size: 13px;',
      '}',
      '.sf-pick-item:hover {',
      '  background: var(--dsw-alias-interactive-bg-hover, var(--dsw-alias-bg-layer-2));',
      '}',
      '.sf-pick-title {',
      '  flex: 1;',
      '  min-width: 0;',
      '  overflow: hidden;',
      '  text-overflow: ellipsis;',
      '  white-space: nowrap;',
      '}',
      '.sf-modal-foot {',
      '  display: flex;',
      '  align-items: center;',
      '  justify-content: flex-end;',
      '  gap: 8px;',
      '  padding: 12px 16px;',
      '  border-top: 0.5px solid var(--dsw-alias-border-l2);',
      '}',
      '.sf-error {',
      '  font-size: 12px;',
      '  color: var(--dsw-alias-state-error-primary);',
      '}',
      '.sf-folder-toggle .sf-stats {',
      '  min-width: 0;',
      '  overflow: hidden;',
      '  text-overflow: ellipsis;',
      '  white-space: nowrap;',
      '}',
      '@media (max-width: 600px) {',
      '  .sf-folder-head { flex-wrap: wrap; }',
      '  .sf-row-right .sf-time { display: none; }',
      '  .sf-row-right .sf-select { max-width: 112px; }',
      '}',
      '@media (prefers-reduced-motion: reduce) {',
      '  .sf-folder-card { transition: none; }',
      '}',
    ].join('\n');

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

    function pendingLabel(kind, t) {
      const k = String(kind || '').toLowerCase();
      if (k.includes('approval') || k.includes('permission')) return t('status.approval');
      if (k.includes('plan')) return t('status.planReview');
      return t('status.question');
    }

    function workspaceTitleOf(ws, t) {
      const raw = ws && ws.title ? ws.title.trim() : '';
      if (raw === 'default-workspace') return t('workspace.default');
      return raw || basenameOf(ws && ws.path) || (ws && ws.workspaceId) || t('workspace.ungrouped');
    }

    function resolveCurrentSessionId(sessionsState) {
      if (!sessionsState || !sessionsState.byId) return null;
      const rows = Object.values(sessionsState.byId);
      const found = rows.find((r) => r && r.retainedBy && (r.retainedBy.mainView || 0) > 0);
      return found ? found.id : null;
    }

    // ---- Icons ----
    function IconFolder({ size = 16, color = 'currentColor', filled = false }) {
      return h(
        'svg',
        {
          width: size,
          height: size,
          viewBox: '0 0 24 24',
          fill: filled ? color : 'none',
          stroke: color,
          strokeWidth: filled ? 1.4 : 1.8,
          strokeLinecap: 'round',
          strokeLinejoin: 'round',
          'aria-hidden': 'true',
          style: { flex: 'none', display: 'block' },
        },
        h('path', {
          d: 'M3 7a2 2 0 0 1 2-2h4.2a2 2 0 0 1 1.6.8l1.2 1.6a1 1 0 0 0 .8.4H19a2 2 0 0 1 2 2v7.2a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7Z',
        }),
      );
    }

    function IconFolderPlus({ size = 15 }) {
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
          style: { flex: 'none', display: 'block' },
        },
        h('path', {
          d: 'M3 7a2 2 0 0 1 2-2h4.2a2 2 0 0 1 1.6.8l1.2 1.6a1 1 0 0 0 .8.4H19a2 2 0 0 1 2 2v7.2a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7Z',
        }),
        h('path', { d: 'M12 11v6M9 14h6' }),
      );
    }

    function IconChevron({ open, size = 14 }) {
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
          style: {
            flex: 'none',
            transform: open ? 'rotate(90deg)' : 'rotate(0deg)',
            transition: 'transform 120ms ease',
          },
        },
        h('polyline', { points: '9 6 15 12 9 18' }),
      );
    }

    function IconPlus({ size = 14 }) {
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
          'aria-hidden': 'true',
        },
        h('path', { d: 'M12 5v14M5 12h14' }),
      );
    }

    function IconEdit({ size = 14 }) {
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
        h('path', { d: 'M12 20h9' }),
        h('path', { d: 'M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4 12.5-12.5Z' }),
      );
    }

    function IconTrash({ size = 14 }) {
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
        h('polyline', { points: '3 6 5 6 21 6' }),
        h('path', { d: 'M8 6V4a1 1 0 0 1 1-1h6a1 1 0 0 1 1 1v2' }),
        h('path', { d: 'M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6' }),
      );
    }

    function IconArrow({ dir = 'up', size = 13 }) {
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
        h('polyline', { points: dir === 'up' ? '18 15 12 9 6 15' : '6 9 12 15 18 9' }),
      );
    }

    function IconClose({ size = 14 }) {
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
          'aria-hidden': 'true',
        },
        h('path', { d: 'M18 6L6 18M6 6l12 12' }),
      );
    }

    function IconSearch({ size = 14 }) {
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
          'aria-hidden': 'true',
        },
        h('circle', { cx: '11', cy: '11', r: '7' }),
        h('path', { d: 'M20 20l-3.5-3.5' }),
      );
    }

    function IconPin({ size = 12 }) {
      return h(
        'svg',
        {
          width: size,
          height: size,
          viewBox: '0 0 24 24',
          fill: 'none',
          stroke: 'currentColor',
          strokeWidth: 1.9,
          strokeLinecap: 'round',
          strokeLinejoin: 'round',
          'aria-hidden': 'true',
        },
        h('path', { d: 'M12 17v5' }),
        h('path', { d: 'M9 3h6l1 7 3 2v2H5v-2l3-2 1-7Z' }),
      );
    }

    function IconNewChat({ size = 14 }) {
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
        h('path', { d: 'M21 12a8.5 8.5 0 0 1-8.5 8.5H6l-3 2 1-4.2A8.5 8.5 0 1 1 21 12Z' }),
        h('path', { d: 'M12 8.5v7M8.5 12h7' }),
      );
    }

    // ---- Reactive Folder Store backed by Host REST + SSE ----
    class FolderStore {
      constructor() {
        this.snapshot = {
          folders: [],
          assignments: {},
          revision: 0,
          updatedAt: 0,
          loaded: false,
          modal: null,
        };
        this.listeners = new Set();
        this.es = null;
        this.reconnectTimer = null;
        this.reconnectAttempt = 0;
        this.disposed = false;
      }

      getSnapshot = () => this.snapshot;

      subscribe = (listener) => {
        this.listeners.add(listener);
        return () => { this.listeners.delete(listener); };
      };

      emit() {
        for (const fn of [...this.listeners]) {
          try { fn(); } catch {}
        }
      }

      applyServerState(payload) {
        if (!payload || typeof payload !== 'object') return;
        const nextRevision = Number.isFinite(payload.revision) ? payload.revision : this.snapshot.revision;
        if (this.snapshot.loaded && nextRevision < (this.snapshot.revision || 0)) return;
        this.snapshot = {
          ...this.snapshot,
          folders: Array.isArray(payload.folders) ? payload.folders : [],
          assignments: payload.assignments && typeof payload.assignments === 'object' ? payload.assignments : {},
          revision: nextRevision,
          updatedAt: Number.isFinite(payload.updatedAt) ? payload.updatedAt : Date.now(),
          loaded: true,
        };
        this.emit();
      }

      openModal(modal) {
        this.snapshot = { ...this.snapshot, modal };
        this.emit();
      }

      closeModal() {
        if (!this.snapshot.modal) return;
        this.snapshot = { ...this.snapshot, modal: null };
        this.emit();
      }

      folderOfSession(sessionId) {
        const fid = this.snapshot.assignments[sessionId];
        if (!fid) return null;
        return this.snapshot.folders.find((f) => f.id === fid) || null;
      }

      foldersInWorkspace(workspaceId) {
        return this.snapshot.folders
          .filter((f) => f.workspaceId === workspaceId)
          .sort((a, b) => a.order - b.order || a.createdAt - b.createdAt);
      }

      start() {
        this.disposed = false;
        void this.fetchState();
        this.connectSse();
        return () => {
          this.disposed = true;
          this.closeSse();
        };
      }

      closeSse() {
        if (this.reconnectTimer !== null) {
          window.clearTimeout(this.reconnectTimer);
          this.reconnectTimer = null;
        }
        if (this.es) {
          try { this.es.close(); } catch {}
          this.es = null;
        }
      }

      connectSse() {
        if (this.disposed || typeof EventSource === 'undefined') return;
        this.closeSse();
        try {
          const stream = new EventSource(`${BASE_PATH}/events`);
          this.es = stream;
          stream.addEventListener('state', (ev) => {
            if (this.disposed) return;
            this.reconnectAttempt = 0;
            try {
              this.applyServerState(JSON.parse(ev.data));
            } catch {}
          });
          stream.onerror = () => {
            if (this.disposed) return;
            this.closeSse();
            const delay = Math.min(15000, 2000 * (2 ** this.reconnectAttempt));
            this.reconnectAttempt += 1;
            this.reconnectTimer = window.setTimeout(() => {
              this.reconnectTimer = null;
              this.connectSse();
            }, delay);
          };
        } catch {}
      }

      async fetchState() {
        try {
          const res = await fetch(`${BASE_PATH}/state`, { credentials: 'same-origin' });
          if (!res.ok) return;
          const data = await res.json();
          if (!this.disposed) this.applyServerState(data);
        } catch {}
      }

      async post(subpath, body) {
        const res = await fetch(`${BASE_PATH}${subpath}`, {
          method: 'POST',
          credentials: 'same-origin',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify(body),
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok) {
          throw new Error(data && data.message ? data.message : `HTTP ${res.status}`);
        }
        if (data && data.state) this.applyServerState(data.state);
        return data;
      }

      createFolder(input) {
        return this.post('/folders', input);
      }

      updateFolder(input) {
        return this.post('/folders/update', input);
      }

      deleteFolder(id) {
        return this.post('/folders/delete', { id });
      }

      assignSessions(sessionIds, folderId) {
        return this.post('/assign', { sessionIds, folderId });
      }
    }

    function useFolderStore(store) {
      const [snap, setSnap] = useState(() => store.getSnapshot());
      useEffect(() => {
        setSnap(store.getSnapshot());
        return store.subscribe(() => setSnap(store.getSnapshot()));
      }, [store]);
      return snap;
    }

    // ---- Sidebar Nav Icon & Trailing Count ----
    function FoldersNavIcon({ size }) {
      return h(IconFolder, { size: size || 16 });
    }

    function FoldersNavTrailing({ wide, store, useWorkspaces }) {
      const snap = useFolderStore(store);
      const workspacesState = useWorkspaces((s) => s);
      const wsIdSet = useMemo(
        () => new Set(((workspacesState && workspacesState.items) || []).map((w) => w.workspaceId)),
        [workspacesState],
      );
      const count = snap.folders.filter((f) => wsIdSet.has(f.workspaceId)).length;
      if (!wide || count === 0) return null;
      return h('span', { className: 'sf-nav-trailing', 'aria-hidden': 'true' }, String(count));
    }

    // ---- Session Row Trailing Badge & Hover Badge ----
    function SessionRowFolderBadge({ sessionId, store, t }) {
      const snap = useFolderStore(store);
      const fid = snap.assignments[sessionId];
      if (!fid) return null;
      const folder = snap.folders.find((f) => f.id === fid);
      if (!folder) return null;
      const colorHex = COLOR_MAP[folder.color] || COLOR_MAP.blue;
      return h(
        'span',
        {
          className: 'sf-row-trailing-icon',
          role: 'img',
          title: t('folder.rowBadgeTitle', { name: folder.name }),
          'aria-label': t('folder.rowBadgeTitle', { name: folder.name }),
        },
        h(IconFolder, { size: 12, color: colorHex, filled: true }),
      );
    }

    function SessionRowHoverFolder({ sessionId, store, t }) {
      const snap = useFolderStore(store);
      const fid = snap.assignments[sessionId];
      if (!fid) return null;
      const folder = snap.folders.find((f) => f.id === fid);
      if (!folder) return null;
      const colorHex = COLOR_MAP[folder.color] || COLOR_MAP.blue;
      return h(
        'div',
        { className: 'sf-hover-row' },
        h('span', { className: 'sf-hover-dot', style: { background: colorHex } }),
        h('span', null, t('folder.hoverLabel', { name: folder.name })),
      );
    }

    // ---- Global Portalled Modals (Create / Edit / Batch Assign / Delete) ----
    function FolderModalsOverlay({
      useDocumentPortal,
      useWorkspaces,
      useSessions,
      store,
      unpinSession,
      notifyToast,
      openFoldersPanel,
      t,
    }) {
      const DocumentPortal = useDocumentPortal();
      const snap = useFolderStore(store);
      const workspacesState = useWorkspaces((s) => s);
      const sessionsState = useSessions((s) => s);
      const modal = snap.modal;

      const [nameVal, setNameVal] = useState('');
      const [colorVal, setColorVal] = useState('blue');
      const [wsIdVal, setWsIdVal] = useState('');
      const [unpinChecked, setUnpinChecked] = useState(true);
      const [pickedIds, setPickedIds] = useState(() => new Set());
      const [pickQuery, setPickQuery] = useState('');
      const [busy, setBusy] = useState(false);
      const [errMsg, setErrMsg] = useState('');
      const inputRef = useRef(null);
      const modalRef = useRef(null);
      const previousFocusRef = useRef(null);

      const wsItems = (workspacesState && workspacesState.items) || [];
      const pinnedSet = useMemo(
        () => new Set((workspacesState && workspacesState.pinnedSessionIds) || []),
        [workspacesState],
      );
      const archivedSet = useMemo(
        () => new Set((workspacesState && workspacesState.archivedSessionIds) || []),
        [workspacesState],
      );

      useEffect(() => {
        if (!modal) return;
        previousFocusRef.current = typeof document !== 'undefined' ? document.activeElement : null;
        setErrMsg('');
        setBusy(false);
        setPickQuery('');
        if (modal.kind === 'create') {
          setNameVal('');
          setColorVal('blue');
          setWsIdVal(modal.workspaceId || (wsItems[0] ? wsItems[0].workspaceId : ''));
          setUnpinChecked(Boolean(modal.sessionId && pinnedSet.has(modal.sessionId)));
          window.setTimeout(() => { if (inputRef.current) inputRef.current.focus(); }, 20);
        } else if (modal.kind === 'edit') {
          setNameVal(modal.folder.name || '');
          setColorVal(modal.folder.color || 'blue');
          window.setTimeout(() => {
            if (inputRef.current) {
              inputRef.current.focus();
              inputRef.current.select();
            }
          }, 20);
        } else if (modal.kind === 'assign') {
          setPickedIds(new Set());
          setUnpinChecked(true);
        }
        return () => {
          const prev = previousFocusRef.current;
          previousFocusRef.current = null;
          if (prev && typeof prev.focus === 'function' && document.body.contains(prev)) {
            try { prev.focus(); } catch {}
          }
        };
      }, [modal]);

      useEffect(() => {
        if (modal && modal.kind === 'create' && !wsIdVal && wsItems.length > 0) {
          setWsIdVal(modal.workspaceId || wsItems[0].workspaceId);
        }
      }, [modal, wsIdVal, wsItems]);

      useEffect(() => {
        if (!modal || !modal.folder) return;
        if (snap.loaded && !snap.folders.some((f) => f.id === modal.folder.id)) {
          store.closeModal();
        }
      }, [modal, snap.loaded, snap.folders, store]);

      const handleKeyDown = useCallback((event) => {
        if (event.defaultPrevented || event.isComposing || event.keyCode === 229) return;
        if (event.key === 'Escape') {
          if (event.ctrlKey || event.altKey || event.metaKey) return;
          event.preventDefault();
          store.closeModal();
          return;
        }
        if (event.key === 'Tab' && modalRef.current) {
          const root = modalRef.current;
          const nodes = Array.from(
            root.querySelectorAll(
              'button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), a[href], [tabindex]:not([tabindex="-1"])',
            ),
          ).filter((el) => el.offsetParent !== null || el === document.activeElement);
          if (nodes.length === 0) return;
          const first = nodes[0];
          const last = nodes[nodes.length - 1];
          const active = document.activeElement;
          if (event.shiftKey) {
            if (active === first || !root.contains(active)) {
              event.preventDefault();
              last.focus();
            }
          } else if (active === last || !root.contains(active)) {
            event.preventDefault();
            first.focus();
          }
        }
      }, [store]);

      if (!modal) return null;

      const liveFolder = modal.folder ? (snap.folders.find((f) => f.id === modal.folder.id) || null) : null;
      const modalFolder = liveFolder || modal.folder || null;
      if (modal.kind !== 'create' && !modalFolder) return null;

      const handleBackdropClick = (event) => {
        if (event.target === event.currentTarget) store.closeModal();
      };

      const renderColorPicker = () =>
        h(
          'div',
          { className: 'sf-field' },
          h('span', { className: 'sf-label' }, t('modal.colorLabel')),
          h(
            'div',
            { className: 'sf-colors', role: 'group', 'aria-label': t('modal.colorLabel') },
            COLORS.map((c) =>
              h('button', {
                key: c.id,
                type: 'button',
                className: 'sf-color-swatch',
                style: { background: c.hex },
                'aria-label': t(`color.${c.id}`),
                'aria-pressed': colorVal === c.id,
                onClick: () => setColorVal(c.id),
              }),
            ),
          ),
        );

      let content = null;

      if (modal.kind === 'create') {
        const showUnpinOption = Boolean(modal.sessionId && pinnedSet.has(modal.sessionId));
        const handleCreate = async (event) => {
          event.preventDefault();
          const trimmed = nameVal.trim();
          if (!trimmed || !wsIdVal) return;
          setBusy(true);
          setErrMsg('');
          try {
            await store.createFolder({
              workspaceId: wsIdVal,
              name: trimmed,
              color: colorVal,
              sessionIds: modal.sessionId ? [modal.sessionId] : undefined,
            });
            let unpinFailed = false;
            if (showUnpinOption && unpinChecked && modal.sessionId) {
              try {
                await unpinSession(modal.sessionId);
              } catch {
                unpinFailed = true;
              }
            }
            notifyToast(
              unpinFailed
                ? t('toast.unpinPartialFailed')
                : (modal.sessionId
                  ? t('toast.moved', { name: trimmed })
                  : t('toast.created', { name: trimmed })),
              true,
              {
                label: t('toast.openFolders'),
                run: () => { openFoldersPanel(); },
                failureLabel: t('toast.failed', { message: 'open folders' }),
              },
            );
            store.closeModal();
          } catch (err) {
            setErrMsg(err instanceof Error ? err.message : String(err));
          } finally {
            setBusy(false);
          }
        };

        content = h(
          'form',
          { ref: modalRef, className: 'sf-modal', role: 'dialog', 'aria-modal': 'true', 'aria-label': t('modal.createTitle'), onSubmit: handleCreate },
          h(
            'header',
            { className: 'sf-modal-head' },
            h('h2', { className: 'sf-modal-title' }, t('modal.createTitle')),
            h('button', { type: 'button', className: 'sf-icon-btn', 'aria-label': t('action.close'), onClick: () => store.closeModal() }, h(IconClose)),
          ),
          h(
            'div',
            { className: 'sf-modal-body' },
            !modal.lockWorkspace && wsItems.length > 0 && h(
              'label',
              { className: 'sf-field' },
              h('span', { className: 'sf-label' }, t('modal.workspaceLabel')),
              h(
                'select',
                {
                  className: 'sf-input',
                  value: wsIdVal,
                  onChange: (e) => setWsIdVal(e.target.value),
                },
                wsItems.map((ws) =>
                  h('option', { key: ws.workspaceId, value: ws.workspaceId }, workspaceTitleOf(ws, t)),
                ),
              ),
            ),
            h(
              'label',
              { className: 'sf-field' },
              h('span', { className: 'sf-label' }, t('modal.nameLabel')),
              h('input', {
                ref: inputRef,
                type: 'text',
                className: 'sf-input',
                maxLength: 80,
                placeholder: t('modal.namePlaceholder'),
                value: nameVal,
                onChange: (e) => setNameVal(e.target.value),
              }),
            ),
            renderColorPicker(),
            showUnpinOption && h(
              'label',
              { className: 'sf-check-row' },
              h('input', {
                type: 'checkbox',
                checked: unpinChecked,
                onChange: (e) => setUnpinChecked(e.target.checked),
              }),
              h('span', null, t('modal.unpinAfterMove')),
            ),
            errMsg && h('div', { className: 'sf-error', role: 'alert' }, errMsg),
          ),
          h(
            'footer',
            { className: 'sf-modal-foot' },
            h('button', { type: 'button', className: 'sf-btn', onClick: () => store.closeModal() }, t('action.cancel')),
            h('button', { type: 'submit', className: 'sf-btn sf-btn-primary', disabled: busy || !nameVal.trim() || !wsIdVal }, t('action.create')),
          ),
        );
      } else if (modal.kind === 'edit') {
        const handleEdit = async (event) => {
          event.preventDefault();
          const trimmed = nameVal.trim();
          if (!trimmed) return;
          setBusy(true);
          setErrMsg('');
          try {
            await store.updateFolder({ id: modal.folder.id, name: trimmed, color: colorVal });
            notifyToast(t('toast.updated', { name: trimmed }), true);
            store.closeModal();
          } catch (err) {
            setErrMsg(err instanceof Error ? err.message : String(err));
          } finally {
            setBusy(false);
          }
        };

        content = h(
          'form',
          { ref: modalRef, className: 'sf-modal', role: 'dialog', 'aria-modal': 'true', 'aria-label': t('modal.editTitle'), onSubmit: handleEdit },
          h(
            'header',
            { className: 'sf-modal-head' },
            h('h2', { className: 'sf-modal-title' }, t('modal.editTitle')),
            h('button', { type: 'button', className: 'sf-icon-btn', 'aria-label': t('action.close'), onClick: () => store.closeModal() }, h(IconClose)),
          ),
          h(
            'div',
            { className: 'sf-modal-body' },
            h(
              'label',
              { className: 'sf-field' },
              h('span', { className: 'sf-label' }, t('modal.nameLabel')),
              h('input', {
                ref: inputRef,
                type: 'text',
                className: 'sf-input',
                maxLength: 80,
                value: nameVal,
                onChange: (e) => setNameVal(e.target.value),
              }),
            ),
            renderColorPicker(),
            errMsg && h('div', { className: 'sf-error', role: 'alert' }, errMsg),
          ),
          h(
            'footer',
            { className: 'sf-modal-foot' },
            h('button', { type: 'button', className: 'sf-btn', onClick: () => store.closeModal() }, t('action.cancel')),
            h('button', { type: 'submit', className: 'sf-btn sf-btn-primary', disabled: busy || !nameVal.trim() }, t('action.save')),
          ),
        );
      } else if (modal.kind === 'assign') {
        const folder = modalFolder;
        const ws = wsItems.find((w) => w.workspaceId === folder.workspaceId);
        const byId = (sessionsState && sessionsState.byId) || {};
        const candidates = [];
        const wsSessionIds = (ws && ws.sessionIds) || [];
        for (const sid of wsSessionIds) {
          if (archivedSet.has(sid)) continue;
          if (snap.assignments[sid] === folder.id) continue;
          const summary = byId[sid];
          if (!summary || summary.blank || summary.origin === 'subagent' || summary.origin === 'side') continue;
          const rawTitle = summary.title && summary.title.trim();
          const currentFolder = store.folderOfSession(sid);
          candidates.push({
            id: sid,
            title: rawTitle || t('session.untitled'),
            pinned: pinnedSet.has(sid),
            currentFolderName: currentFolder ? currentFolder.name : '',
            updatedAt: Number.isFinite(summary.updatedAt) ? summary.updatedAt : 0,
          });
        }
        candidates.sort((a, b) => b.updatedAt - a.updatedAt);
        const queryLower = pickQuery.trim().toLowerCase();
        const filteredCandidates = queryLower
          ? candidates.filter((c) => c.title.toLowerCase().includes(queryLower))
          : candidates;
        const pinnedCandidates = filteredCandidates.filter((c) => c.pinned);
        const otherCandidates = filteredCandidates.filter((c) => !c.pinned);
        const allPinnedIds = candidates.filter((c) => c.pinned).map((c) => c.id);
        const allPinnedSelected = allPinnedIds.length > 0 && allPinnedIds.every((id) => pickedIds.has(id));
        const selectedPinnedCount = [...pickedIds].filter((id) => pinnedSet.has(id)).length;

        const toggleId = (id) => {
          setPickedIds((prev) => {
            const next = new Set(prev);
            if (next.has(id)) next.delete(id);
            else next.add(id);
            return next;
          });
        };

        const toggleAllPinned = () => {
          setPickedIds((prev) => {
            const next = new Set(prev);
            if (allPinnedSelected) {
              for (const id of allPinnedIds) next.delete(id);
            } else {
              for (const id of allPinnedIds) next.add(id);
            }
            return next;
          });
        };

        const handleAssign = async () => {
          const ids = [...pickedIds];
          if (ids.length === 0) return;
          setBusy(true);
          setErrMsg('');
          try {
            await store.assignSessions(ids, folder.id);
            let unpinFailed = 0;
            if (unpinChecked) {
              for (const id of ids) {
                if (pinnedSet.has(id)) {
                  try {
                    await unpinSession(id);
                  } catch {
                    unpinFailed += 1;
                  }
                }
              }
            }
            notifyToast(
              unpinFailed > 0 ? t('toast.unpinPartialFailed') : t('toast.moved', { name: folder.name }),
              true,
            );
            store.closeModal();
          } catch (err) {
            setErrMsg(err instanceof Error ? err.message : String(err));
          } finally {
            setBusy(false);
          }
        };

        const renderPickRow = (c) =>
          h(
            'label',
            { key: c.id, className: 'sf-pick-item' },
            h('input', {
              type: 'checkbox',
              checked: pickedIds.has(c.id),
              onChange: () => toggleId(c.id),
            }),
            h('span', { className: 'sf-pick-title', title: c.title }, c.title),
            c.pinned && h('span', { className: 'sf-tag' }, t('session.pinned')),
            c.currentFolderName && h('span', { className: 'sf-tag' }, c.currentFolderName),
          );

        content = h(
          'div',
          { ref: modalRef, className: 'sf-modal', role: 'dialog', 'aria-modal': 'true', 'aria-label': t('modal.assignTitle', { name: folder.name }) },
          h(
            'header',
            { className: 'sf-modal-head' },
            h('h2', { className: 'sf-modal-title' }, t('modal.assignTitle', { name: folder.name })),
            h('button', { type: 'button', className: 'sf-icon-btn', 'aria-label': t('action.close'), onClick: () => store.closeModal() }, h(IconClose)),
          ),
          h(
            'div',
            { className: 'sf-modal-body' },
            h('p', { className: 'sf-subtitle' }, t('modal.assignHint')),
            candidates.length > 0 && h(
              'div',
              { className: 'sf-toolbar', style: { marginBottom: '0' } },
              h(
                'div',
                { className: 'sf-search-wrap' },
                h('span', { className: 'sf-search-icon' }, h(IconSearch, { size: 14 })),
                h('input', {
                  type: 'text',
                  className: 'sf-search',
                  placeholder: t('modal.searchPlaceholder'),
                  value: pickQuery,
                  onChange: (e) => setPickQuery(e.target.value),
                }),
              ),
              allPinnedIds.length > 0 && h(
                'button',
                {
                  type: 'button',
                  className: 'sf-btn sf-btn-sm',
                  onClick: toggleAllPinned,
                },
                t(allPinnedSelected ? 'action.unselectAll' : 'action.selectPinned'),
              ),
            ),
            candidates.length === 0
              ? h('p', { className: 'sf-folder-empty' }, t('modal.assignEmpty'))
              : filteredCandidates.length === 0
                ? h('p', { className: 'sf-folder-empty' }, t('folder.noMatches'))
                : h(
                    React.Fragment,
                    null,
                    pinnedCandidates.length > 0 && h(
                      'div',
                      null,
                      h('div', { className: 'sf-pick-group-title' }, t('modal.assignPinnedGroup')),
                      h('div', { className: 'sf-pick-list' }, pinnedCandidates.map(renderPickRow)),
                    ),
                    otherCandidates.length > 0 && h(
                      'div',
                      null,
                      h('div', { className: 'sf-pick-group-title' }, t('modal.assignOtherGroup')),
                      h('div', { className: 'sf-pick-list' }, otherCandidates.map(renderPickRow)),
                    ),
                  ),
            selectedPinnedCount > 0 && h(
              'label',
              { className: 'sf-check-row' },
              h('input', {
                type: 'checkbox',
                checked: unpinChecked,
                onChange: (e) => setUnpinChecked(e.target.checked),
              }),
              h('span', null, t('modal.assignUnpinCheck')),
            ),
            errMsg && h('div', { className: 'sf-error', role: 'alert' }, errMsg),
          ),
          h(
            'footer',
            { className: 'sf-modal-foot' },
            h('button', { type: 'button', className: 'sf-btn', onClick: () => store.closeModal() }, t('action.cancel')),
            h(
              'button',
              { type: 'button', className: 'sf-btn sf-btn-primary', disabled: busy || pickedIds.size === 0, onClick: () => { void handleAssign(); } },
              t('modal.assignSubmit', { n: pickedIds.size }),
            ),
          ),
        );
      } else if (modal.kind === 'delete') {
        const folder = modalFolder;
        const folderWs = wsItems.find((w) => w.workspaceId === folder.workspaceId);
        const wsSessionIds = (folderWs && folderWs.sessionIds) || [];
        const byId = (sessionsState && sessionsState.byId) || {};
        let memberCount = 0;
        for (const sid of wsSessionIds) {
          if (snap.assignments[sid] !== folder.id) continue;
          if (archivedSet.has(sid)) continue;
          const summary = byId[sid];
          if (!summary || summary.blank || summary.origin === 'subagent' || summary.origin === 'side') continue;
          memberCount += 1;
        }
        const handleDelete = async () => {
          setBusy(true);
          setErrMsg('');
          try {
            await store.deleteFolder(folder.id);
            notifyToast(t('toast.deleted', { name: folder.name }), true);
            store.closeModal();
          } catch (err) {
            setErrMsg(err instanceof Error ? err.message : String(err));
          } finally {
            setBusy(false);
          }
        };

        content = h(
          'div',
          { ref: modalRef, className: 'sf-modal', role: 'dialog', 'aria-modal': 'true', 'aria-label': t('modal.deleteTitle', { name: folder.name }) },
          h(
            'header',
            { className: 'sf-modal-head' },
            h('h2', { className: 'sf-modal-title' }, t('modal.deleteTitle', { name: folder.name })),
            h('button', { type: 'button', className: 'sf-icon-btn', 'aria-label': t('action.close'), onClick: () => store.closeModal() }, h(IconClose)),
          ),
          h(
            'div',
            { className: 'sf-modal-body' },
            h('p', { className: 'sf-subtitle' }, t('modal.deleteDesc', { n: memberCount })),
            errMsg && h('div', { className: 'sf-error', role: 'alert' }, errMsg),
          ),
          h(
            'footer',
            { className: 'sf-modal-foot' },
            h('button', { type: 'button', className: 'sf-btn', onClick: () => store.closeModal() }, t('action.cancel')),
            h('button', { type: 'button', className: 'sf-btn sf-btn-danger', disabled: busy, onClick: () => { void handleDelete(); } }, t('action.confirmDelete')),
          ),
        );
      }

      return h(
        DocumentPortal,
        { onKeyDown: handleKeyDown },
        h('div', { className: 'sf-modal-backdrop', onClick: handleBackdropClick }, content),
      );
    }

    // ---- Main Folders Page ----
    function SessionFoldersPage({
      useSessions,
      useWorkspaces,
      useSessionStatus,
      store,
      openSession,
      openWorkspaceAndAssign,
      unpinSession,
      t,
    }) {
      const folderSnap = useFolderStore(store);
      const sessionsState = useSessions((s) => s);
      const workspacesState = useWorkspaces((s) => s);
      const statusMap = useSessionStatus((s) => s);

      const [workspaceFilter, setWorkspaceFilter] = useState('__all__');
      const [statusFilter, setStatusFilter] = useState('all'); // 'all' | 'attention' | 'pinned'
      const [query, setQuery] = useState('');
      const [ungroupedOpen, setUngroupedOpen] = useState(() => ({}));
      const [dragOverFolderId, setDragOverFolderId] = useState(null);
      const [dragOverUngroupedWs, setDragOverUngroupedWs] = useState(null);
      const [notice, setNotice] = useState(null);
      const [now, setNow] = useState(() => Date.now());
      const searchRef = useRef(null);

      useEffect(() => {
        const timer = window.setInterval(() => setNow(Date.now()), 60_000);
        return () => window.clearInterval(timer);
      }, []);

      useEffect(() => {
        if (!notice) return;
        const timer = window.setTimeout(() => setNotice(null), 5000);
        return () => window.clearTimeout(timer);
      }, [notice]);

      useEffect(() => {
        const onKeyDown = (event) => {
          if (event.defaultPrevented || event.isComposing) return;
          if (event.key !== '/' || event.metaKey || event.ctrlKey || event.altKey) return;
          if (document.querySelector('[role="dialog"], [aria-modal="true"]')) return;
          const target = event.target;
          if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.tagName === 'SELECT' || target.isContentEditable)) {
            return;
          }
          event.preventDefault();
          if (searchRef.current) searchRef.current.focus();
        };
        window.addEventListener('keydown', onKeyDown);
        return () => window.removeEventListener('keydown', onKeyDown);
      }, []);

      const currentSessionId = resolveCurrentSessionId(sessionsState);
      const wsItems = (workspacesState && workspacesState.items) || [];
      const archivedSet = useMemo(
        () => new Set((workspacesState && workspacesState.archivedSessionIds) || []),
        [workspacesState],
      );
      const pinnedSet = useMemo(
        () => new Set((workspacesState && workspacesState.pinnedSessionIds) || []),
        [workspacesState],
      );
      const byId = (sessionsState && sessionsState.byId) || {};

      const sessionToWs = useMemo(() => {
        const map = new Map();
        for (const ws of wsItems) {
          for (const sid of ws.sessionIds || []) {
            if (!map.has(sid)) map.set(sid, ws.workspaceId);
          }
        }
        return map;
      }, [wsItems]);

      const wsIdSet = useMemo(
        () => new Set(wsItems.map((ws) => ws.workspaceId)),
        [wsItems],
      );
      const visibleFolders = useMemo(
        () => folderSnap.folders.filter((f) => wsIdSet.has(f.workspaceId)),
        [folderSnap.folders, wsIdSet],
      );

      useEffect(() => {
        if (workspaceFilter !== '__all__' && !wsIdSet.has(workspaceFilter)) {
          setWorkspaceFilter('__all__');
        }
      }, [workspaceFilter, wsIdSet]);

      const buildSessionRow = useCallback((sid) => {
        if (archivedSet.has(sid)) return null;
        const summary = byId[sid];
        if (!summary || summary.blank || summary.origin === 'subagent' || summary.origin === 'side') return null;
        const st = statusMap && statusMap.get ? statusMap.get(sid) : undefined;
        const running = Boolean((st && st.running !== undefined) ? st.running : summary.running);
        const pendingKind = st && st.pendingInteraction ? st.pendingInteraction.kind : '';
        const unread = Boolean(st && st.completionUnread);
        const failed = Boolean(st && st.completionFailed);
        const rawTitle = summary.title && summary.title.trim();
        return {
          id: sid,
          title: rawTitle || t('session.untitled'),
          updatedAt: Number.isFinite(summary.updatedAt) ? summary.updatedAt : 0,
          running,
          pendingKind,
          unread,
          failed,
          pinned: pinnedSet.has(sid),
          isCurrent: sid === currentSessionId,
          attention: running || Boolean(pendingKind) || unread || failed,
        };
      }, [archivedSet, byId, statusMap, pinnedSet, currentSessionId, t]);

      const normalizedQuery = query.trim().toLowerCase();

      const workspaceSections = useMemo(() => {
        const list = [];
        for (const ws of wsItems) {
          if (workspaceFilter !== '__all__' && ws.workspaceId !== workspaceFilter) continue;
          const wsTitle = workspaceTitleOf(ws, t);
          const wsFolders = store.foldersInWorkspace(ws.workspaceId);

          const allSessions = [];
          for (const sid of ws.sessionIds || []) {
            const row = buildSessionRow(sid);
            if (row) allSessions.push(row);
          }
          allSessions.sort((a, b) => b.updatedAt - a.updatedAt);

          const folderBlocks = [];
          const assignedIds = new Set();

          for (const folder of wsFolders) {
            const folderNameMatches = !normalizedQuery || folder.name.toLowerCase().includes(normalizedQuery);
            const rawMembers = allSessions.filter((s) => folderSnap.assignments[s.id] === folder.id);
            for (const m of rawMembers) assignedIds.add(m.id);

            const filteredMembers = rawMembers.filter((s) => {
              if (statusFilter === 'attention' && !s.attention) return false;
              if (statusFilter === 'pinned' && !s.pinned) return false;
              if (normalizedQuery && !folderNameMatches && !s.title.toLowerCase().includes(normalizedQuery)) return false;
              return true;
            });

            if (normalizedQuery && !folderNameMatches && filteredMembers.length === 0) continue;
            if (statusFilter !== 'all' && filteredMembers.length === 0) continue;

            const attentionState = rawMembers.some((s) => s.pendingKind)
              ? 'warn'
              : rawMembers.some((s) => s.running)
                ? 'running'
                : rawMembers.some((s) => s.failed)
                  ? 'error'
                  : rawMembers.some((s) => s.unread)
                    ? 'unread'
                    : null;
            folderBlocks.push({
              folder,
              totalCount: rawMembers.length,
              members: filteredMembers,
              attentionState,
            });
          }

          const ungroupedRaw = allSessions.filter((s) => !assignedIds.has(s.id));
          const ungroupedPinnedCount = ungroupedRaw.filter((s) => s.pinned).length;
          const ungroupedFiltered = ungroupedRaw.filter((s) => {
            if (statusFilter === 'attention' && !s.attention) return false;
            if (statusFilter === 'pinned' && !s.pinned) return false;
            if (normalizedQuery && !s.title.toLowerCase().includes(normalizedQuery)) return false;
            return true;
          });

          list.push({
            ws,
            wsTitle,
            allFolders: wsFolders,
            folderBlocks,
            ungroupedTotal: ungroupedRaw.length,
            ungroupedPinnedCount,
            ungrouped: ungroupedFiltered,
          });
        }
        return list;
      }, [wsItems, workspaceFilter, folderSnap, buildSessionRow, statusFilter, normalizedQuery, store, t]);

      const totalGroupedCount = useMemo(() => {
        let count = 0;
        for (const [sid, fid] of Object.entries(folderSnap.assignments)) {
          const folder = folderSnap.folders.find((f) => f.id === fid);
          if (!folder || !wsIdSet.has(folder.workspaceId)) continue;
          if (sessionToWs.get(sid) !== folder.workspaceId) continue;
          if (!buildSessionRow(sid)) continue;
          count += 1;
        }
        return count;
      }, [folderSnap, wsIdSet, sessionToWs, buildSessionRow]);

      const handleUpdateFolder = async (patch) => {
        try {
          await store.updateFolder(patch);
        } catch (err) {
          setNotice({ tone: 'error', text: t('toast.failed', { message: err instanceof Error ? err.message : String(err) }) });
        }
      };

      const handleDropOnFolder = async (event, folder) => {
        event.preventDefault();
        event.stopPropagation();
        setDragOverFolderId(null);
        const sid = event.dataTransfer.getData(DRAG_MIME);
        if (!sid) return;
        const ownerWs = sessionToWs.get(sid);
        if (!ownerWs || ownerWs !== folder.workspaceId) {
          const summary = byId[sid];
          const title = (summary && summary.title && summary.title.trim()) || t('session.untitled');
          setNotice({ tone: 'error', text: t('toast.crossWorkspaceBlocked', { title }) });
          return;
        }
        try {
          await store.assignSessions([sid], folder.id);
          const isPinned = pinnedSet.has(sid);
          setNotice({
            tone: 'info',
            text: isPinned ? t('toast.movedPinned', { name: folder.name }) : t('toast.moved', { name: folder.name }),
            unpinId: isPinned ? sid : null,
          });
        } catch (err) {
          setNotice({ tone: 'error', text: t('toast.failed', { message: err instanceof Error ? err.message : String(err) }) });
        }
      };

      const handleDropOnUngrouped = async (event, wsId) => {
        event.preventDefault();
        setDragOverUngroupedWs(null);
        const sid = event.dataTransfer.getData(DRAG_MIME);
        if (!sid) return;
        if (sessionToWs.get(sid) !== wsId) {
          const summary = byId[sid];
          const title = (summary && summary.title && summary.title.trim()) || t('session.untitled');
          setNotice({ tone: 'error', text: t('toast.crossWorkspaceBlocked', { title }) });
          return;
        }
        try {
          await store.assignSessions([sid], null);
          setNotice({ tone: 'info', text: t('toast.removed') });
        } catch (err) {
          setNotice({ tone: 'error', text: t('toast.failed', { message: err instanceof Error ? err.message : String(err) }) });
        }
      };

      const handleQuickAssign = async (sid, targetFolderId, wsFolders) => {
        try {
          const nextFid = targetFolderId || null;
          await store.assignSessions([sid], nextFid);
          if (!nextFid) {
            setNotice({ tone: 'info', text: t('toast.removed') });
            return;
          }
          const folder = wsFolders.find((f) => f.id === nextFid);
          const fname = folder ? folder.name : '';
          const isPinned = pinnedSet.has(sid);
          setNotice({
            tone: 'info',
            text: isPinned ? t('toast.movedPinned', { name: fname }) : t('toast.moved', { name: fname }),
            unpinId: isPinned ? sid : null,
          });
        } catch (err) {
          setNotice({ tone: 'error', text: t('toast.failed', { message: err instanceof Error ? err.message : String(err) }) });
        }
      };

      const handleUnpin = async (sid) => {
        try {
          await unpinSession(sid);
          setNotice({ tone: 'info', text: t('toast.unpinned') });
        } catch (err) {
          setNotice({ tone: 'error', text: t('toast.failed', { message: err instanceof Error ? err.message : String(err) }) });
        }
      };

      const renderSessionRow = (item, currentFolderId, wsFolders) => {
        const dotState = item.pendingKind
          ? 'warn'
          : item.running
            ? 'running'
            : item.failed
              ? 'error'
              : item.unread
                ? 'unread'
                : 'idle';
        const relTime = formatRelativeTime(item.updatedAt, now, t);

        return h(
          'li',
          {
            key: item.id,
            className: 'sf-row',
            'data-current': item.isCurrent ? 'true' : undefined,
            draggable: true,
            onDragStart: (e) => {
              e.dataTransfer.setData(DRAG_MIME, item.id);
              e.dataTransfer.setData('text/plain', item.id);
              e.dataTransfer.effectAllowed = 'copyMove';
            },
          },
          h(
            'button',
            {
              type: 'button',
              className: 'sf-row-main',
              onClick: () => openSession(item.id),
            },
            h('span', { className: 'sf-dot', 'data-state': dotState }),
            h('span', { className: 'sf-row-title', title: item.title }, item.title),
            item.isCurrent && h('span', { className: 'sf-tag' }, t('session.current')),
            item.pendingKind && h('span', { className: 'sf-tag', 'data-tone': 'warn' }, pendingLabel(item.pendingKind, t)),
            !item.pendingKind && item.running && h('span', { className: 'sf-tag', 'data-tone': 'running' }, t('status.running')),
            !item.pendingKind && !item.running && item.failed && h('span', { className: 'sf-tag', 'data-tone': 'error' }, t('status.failed')),
            item.pinned && h('span', { className: 'sf-tag', title: t('session.pinned') }, h(IconPin, { size: 11 })),
          ),
          h(
            'div',
            { className: 'sf-row-right' },
            relTime && h('span', { className: 'sf-time' }, relTime),
            item.pinned && currentFolderId && h(
              'button',
              {
                type: 'button',
                className: 'sf-btn sf-btn-sm',
                onClick: () => { void handleUnpin(item.id); },
              },
              t('action.unpin'),
            ),
            wsFolders.length > 0 && h(
              'select',
              {
                className: 'sf-select',
                'aria-label': t('action.moveToFolder'),
                value: currentFolderId || '',
                onChange: (e) => { void handleQuickAssign(item.id, e.target.value, wsFolders); },
              },
              h('option', { value: '' }, currentFolderId ? t('action.removeFromFolder') : t('action.moveToFolder')),
              wsFolders.map((f) => h('option', { key: f.id, value: f.id }, f.name)),
            ),
          ),
        );
      };

      const defaultWsForNewFolder = workspaceFilter !== '__all__'
        ? workspaceFilter
        : (wsItems[0] ? wsItems[0].workspaceId : '');

      const hasAnyVisibleContent = workspaceSections.some(
        (sec) => sec.folderBlocks.length > 0 || sec.ungrouped.length > 0,
      );

      return h(
        'div',
        { className: 'sf-page' },
        h(
          'div',
          { className: 'sf-content' },
          h(
            'header',
            { className: 'sf-head' },
            h(
              'div',
              { className: 'sf-title-group' },
              h(
                'div',
                { className: 'sf-title-row' },
                h('h1', { className: 'sf-title' }, t('panel.title')),
                h('span', { className: 'sf-stats' }, t('page.stats', { folders: visibleFolders.length, grouped: totalGroupedCount })),
              ),
              h('p', { className: 'sf-subtitle' }, t('page.subtitle')),
            ),
            wsItems.length > 0 && h(
              'button',
              {
                type: 'button',
                className: 'sf-btn sf-btn-primary',
                onClick: () => store.openModal({ kind: 'create', workspaceId: defaultWsForNewFolder }),
              },
              h(IconFolderPlus, { size: 15 }),
              h('span', null, t('action.newFolder')),
            ),
          ),

          /* Search + status filter toolbar */
          h(
            'div',
            { className: 'sf-toolbar' },
            h(
              'div',
              { className: 'sf-search-wrap' },
              h('span', { className: 'sf-search-icon' }, h(IconSearch, { size: 14 })),
              h('input', {
                ref: searchRef,
                type: 'search',
                className: 'sf-search',
                placeholder: t('search.placeholder'),
                value: query,
                onChange: (e) => setQuery(e.target.value),
              }),
              query && h(
                'button',
                { type: 'button', className: 'sf-search-clear', 'aria-label': t('action.clearSearch'), onClick: () => setQuery('') },
                h(IconClose, { size: 12 }),
              ),
            ),
            h(
              'div',
              { className: 'sf-seg', role: 'group' },
              ['all', 'attention', 'pinned'].map((key) =>
                h(
                  'button',
                  {
                    key,
                    type: 'button',
                    className: 'sf-seg-btn',
                    'aria-pressed': statusFilter === key,
                    onClick: () => setStatusFilter(key),
                  },
                  t(`filter.${key}`),
                ),
              ),
            ),
          ),

          /* Workspace selector chips */
          wsItems.length > 1 && h(
            'div',
            { className: 'sf-ws-tabs', role: 'group', 'aria-label': t('modal.workspaceLabel') },
            h(
              'button',
              {
                type: 'button',
                className: 'sf-tab',
                'aria-pressed': workspaceFilter === '__all__',
                onClick: () => setWorkspaceFilter('__all__'),
              },
              h('span', null, t('workspace.all')),
              h('span', { className: 'sf-tab-count' }, String(visibleFolders.length)),
            ),
            wsItems.map((ws) => {
              const count = folderSnap.folders.filter((f) => f.workspaceId === ws.workspaceId).length;
              return h(
                'button',
                {
                  key: ws.workspaceId,
                  type: 'button',
                  className: 'sf-tab',
                  'aria-pressed': workspaceFilter === ws.workspaceId,
                  onClick: () => setWorkspaceFilter(ws.workspaceId),
                },
                h('span', null, workspaceTitleOf(ws, t)),
                count > 0 && h('span', { className: 'sf-tab-count' }, String(count)),
              );
            }),
          ),

          /* Inline feedback notice */
          notice && h(
            'div',
            { className: 'sf-notice', 'data-tone': notice.tone, role: 'status' },
            h('span', null, notice.text),
            h(
              'div',
              { style: { display: 'inline-flex', alignItems: 'center', gap: '6px' } },
              notice.unpinId && h(
                'button',
                {
                  type: 'button',
                  className: 'sf-btn sf-btn-sm sf-btn-primary',
                  onClick: () => { void handleUnpin(notice.unpinId); },
                },
                t('action.alsoUnpin'),
              ),
              h(
                'button',
                { type: 'button', className: 'sf-icon-btn', 'aria-label': t('action.close'), onClick: () => setNotice(null) },
                h(IconClose, { size: 12 }),
              ),
            ),
          ),

          /* Empty states or Workspace sections */
          !hasAnyVisibleContent && (normalizedQuery || statusFilter !== 'all')
            ? h(
                'div',
                { className: 'sf-empty' },
                h('p', { className: 'sf-empty-title' }, t('folder.noMatches')),
                h('p', { className: 'sf-empty-hint' }, t('folder.noMatchesHint')),
              )
            : visibleFolders.length === 0 && !normalizedQuery && statusFilter === 'all' && workspaceSections.every((s) => s.ungrouped.length === 0)
              ? h(
                  'div',
                  { className: 'sf-empty' },
                  h('p', { className: 'sf-empty-title' }, t('folder.noneAll')),
                  h('p', { className: 'sf-empty-hint' }, t('folder.noneAllHint')),
                )
              : workspaceSections.map((sec) => {
                  const hasExplicitUngroupedState = Object.prototype.hasOwnProperty.call(ungroupedOpen, sec.ws.workspaceId);
                  const isUngroupedExpanded = statusFilter === 'pinned' || Boolean(normalizedQuery)
                    ? true
                    : (hasExplicitUngroupedState
                      ? Boolean(ungroupedOpen[sec.ws.workspaceId])
                      : (sec.allFolders.length === 0 && sec.ungroupedPinnedCount > 0));

                  return h(
                    'section',
                    { key: sec.ws.workspaceId, className: 'sf-ws-section' },
                    h(
                      'div',
                      { className: 'sf-ws-head' },
                      h(
                        'div',
                        { className: 'sf-ws-head-left' },
                        h('h2', { className: 'sf-ws-title' }, sec.wsTitle),
                        sec.ws.path && h('span', { className: 'sf-ws-path', title: sec.ws.path }, sec.ws.path),
                      ),
                      h(
                        'button',
                        {
                          type: 'button',
                          className: 'sf-btn sf-btn-sm',
                          onClick: () => store.openModal({ kind: 'create', workspaceId: sec.ws.workspaceId, lockWorkspace: true }),
                        },
                        h(IconPlus, { size: 13 }),
                        h('span', null, t('action.newFolder')),
                      ),
                    ),

                    sec.folderBlocks.length === 0 && !normalizedQuery && statusFilter === 'all' && h(
                      'p',
                      { className: 'sf-folder-empty' },
                      t('folder.noneInWorkspace'),
                    ),

                    sec.folderBlocks.map((block, idx) => {
                      const folder = block.folder;
                      const colorHex = COLOR_MAP[folder.color] || COLOR_MAP.blue;
                      const isExpanded = !folder.collapsed || Boolean(normalizedQuery) || statusFilter !== 'all';
                      const isDragOver = dragOverFolderId === folder.id;

                      return h(
                        'div',
                        {
                          key: folder.id,
                          className: 'sf-folder-card',
                          'data-drag-over': isDragOver ? 'true' : undefined,
                          onDragOver: (e) => {
                            if (!Array.from(e.dataTransfer.types || []).includes(DRAG_MIME)) return;
                            e.preventDefault();
                            e.dataTransfer.dropEffect = 'copy';
                            if (dragOverFolderId !== folder.id) setDragOverFolderId(folder.id);
                          },
                          onDragLeave: (e) => {
                            if (!e.currentTarget.contains(e.relatedTarget)) {
                              setDragOverFolderId((curr) => (curr === folder.id ? null : curr));
                            }
                          },
                          onDrop: (e) => { void handleDropOnFolder(e, folder); },
                        },
                        h(
                          'div',
                          { className: 'sf-folder-head' },
                          h(
                            'button',
                            {
                              type: 'button',
                              className: 'sf-folder-toggle',
                              'aria-expanded': isExpanded,
                              onClick: () => { void handleUpdateFolder({ id: folder.id, collapsed: !folder.collapsed }); },
                            },
                            h(IconChevron, { open: isExpanded, size: 14 }),
                            h(IconFolder, { size: 16, color: colorHex, filled: true }),
                            h('span', { className: 'sf-folder-name', title: folder.name }, folder.name),
                            h('span', { className: 'sf-folder-count' }, String(block.totalCount)),
                            block.attentionState && h('span', { className: 'sf-dot', 'data-state': block.attentionState }),
                          ),
                          h(
                            'div',
                            { className: 'sf-folder-actions' },
                            h(
                              'button',
                              {
                                type: 'button',
                                className: 'sf-btn sf-btn-sm',
                                onClick: () => store.openModal({ kind: 'assign', folder }),
                              },
                              h(IconPlus, { size: 12 }),
                              h('span', null, t('action.addSessions')),
                            ),
                            h(
                              'button',
                              {
                                type: 'button',
                                className: 'sf-icon-btn',
                                title: t('action.newSessionInFolder'),
                                'aria-label': t('action.newSessionInFolder'),
                                onClick: () => { void openWorkspaceAndAssign(folder.workspaceId, folder.id); },
                              },
                              h(IconNewChat, { size: 14 }),
                            ),
                            h(
                              'button',
                              {
                                type: 'button',
                                className: 'sf-icon-btn',
                                title: t('action.moveUp'),
                                'aria-label': t('action.moveUp'),
                                disabled: Boolean(normalizedQuery) || statusFilter !== 'all' || idx === 0,
                                onClick: () => { void handleUpdateFolder({ id: folder.id, direction: 'up' }); },
                              },
                              h(IconArrow, { dir: 'up' }),
                            ),
                            h(
                              'button',
                              {
                                type: 'button',
                                className: 'sf-icon-btn',
                                title: t('action.moveDown'),
                                'aria-label': t('action.moveDown'),
                                disabled: Boolean(normalizedQuery) || statusFilter !== 'all' || idx === sec.folderBlocks.length - 1,
                                onClick: () => { void handleUpdateFolder({ id: folder.id, direction: 'down' }); },
                              },
                              h(IconArrow, { dir: 'down' }),
                            ),
                            h(
                              'button',
                              {
                                type: 'button',
                                className: 'sf-icon-btn',
                                title: t('action.rename'),
                                'aria-label': t('action.rename'),
                                onClick: () => store.openModal({ kind: 'edit', folder }),
                              },
                              h(IconEdit, { size: 14 }),
                            ),
                            h(
                              'button',
                              {
                                type: 'button',
                                className: 'sf-icon-btn',
                                title: t('action.deleteFolder'),
                                'aria-label': t('action.deleteFolder'),
                                onClick: () => store.openModal({ kind: 'delete', folder }),
                              },
                              h(IconTrash, { size: 14 }),
                            ),
                          ),
                        ),
                        isDragOver && h('div', { className: 'sf-drop-banner' }, t('folder.dropHint', { name: folder.name })),
                        isExpanded && h(
                          'div',
                          { className: 'sf-folder-body' },
                          block.members.length === 0
                            ? h('p', { className: 'sf-folder-empty' }, t('folder.empty'))
                            : h('ul', { className: 'sf-list' }, block.members.map((m) => renderSessionRow(m, folder.id, sec.allFolders))),
                        ),
                      );
                    }),

                    /* Collapsible Ungrouped section per workspace */
                    sec.ungrouped.length > 0 && h(
                      'div',
                      {
                        className: 'sf-folder-card',
                        'data-drag-over': dragOverUngroupedWs === sec.ws.workspaceId ? 'true' : undefined,
                        onDragOver: (e) => {
                          if (!Array.from(e.dataTransfer.types || []).includes(DRAG_MIME)) return;
                          e.preventDefault();
                          e.dataTransfer.dropEffect = 'copy';
                          if (dragOverUngroupedWs !== sec.ws.workspaceId) setDragOverUngroupedWs(sec.ws.workspaceId);
                        },
                        onDragLeave: (e) => {
                          if (!e.currentTarget.contains(e.relatedTarget)) {
                            setDragOverUngroupedWs((curr) => (curr === sec.ws.workspaceId ? null : curr));
                          }
                        },
                        onDrop: (e) => { void handleDropOnUngrouped(e, sec.ws.workspaceId); },
                      },
                      h(
                        'div',
                        { className: 'sf-folder-head' },
                        h(
                          'button',
                          {
                            type: 'button',
                            className: 'sf-folder-toggle',
                            'aria-expanded': isUngroupedExpanded,
                            onClick: () => setUngroupedOpen((prev) => ({
                              ...prev,
                              [sec.ws.workspaceId]: !isUngroupedExpanded,
                            })),
                          },
                          h(IconChevron, { open: isUngroupedExpanded, size: 14 }),
                          h('span', { className: 'sf-folder-name' }, t('folder.ungroupedTitle')),
                          h('span', { className: 'sf-folder-count' }, String(sec.ungrouped.length)),
                          sec.ungroupedPinnedCount > 0 && h(
                            'span',
                            { className: 'sf-stats' },
                            t('folder.ungroupedPinnedHint', { n: sec.ungroupedPinnedCount }),
                          ),
                        ),
                      ),
                      dragOverUngroupedWs === sec.ws.workspaceId && h('div', { className: 'sf-drop-banner' }, t('action.removeFromFolder')),
                      isUngroupedExpanded && h(
                        'div',
                        { className: 'sf-folder-body' },
                        h('ul', { className: 'sf-list' }, sec.ungrouped.map((m) => renderSessionRow(m, null, sec.allFolders))),
                      ),
                    ),
                  );
                }),
        ),
      );
    }

    return {
      inject: [
        'slots',
        'locale',
        'contextMenus',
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
        }, 'session-folders: dictionaries');

        ctx.effect(() => {
          if (typeof document === 'undefined' || !document.head) return () => {};
          const styleEl = document.createElement('style');
          styleEl.setAttribute('data-plugin-style', STYLE_ATTR);
          styleEl.textContent = STYLES;
          document.head.appendChild(styleEl);
          return () => { styleEl.remove(); };
        }, 'session-folders: styles');

        const t = ctx.locale.bind(NS);
        const store = new FolderStore();
        ctx.effect(() => store.start(), 'session-folders: store');

        const notifyToast = (text, success, action) => {
          if (ctx.contextMenus && typeof ctx.contextMenus.notify === 'function') {
            ctx.contextMenus.notify(text, success, action);
          }
        };

        const unpinSession = (sessionId) => ctx.workspaces.unpinSession(sessionId);

        const openFoldersPanel = () => {
          const layout = ctx.get ? ctx.get('layout') : undefined;
          if (layout && typeof layout.selectPanel === 'function') {
            layout.selectPanel(PANEL_ID);
          }
        };

        const openWorkspaceAndAssign = async (workspaceId, folderId) => {
          let sessionId = null;
          try {
            await ctx.uiWorkspace.openWorkspace(workspaceId, (id) => {
              sessionId = id;
            });
            if (!sessionId) return;
            await store.assignSessions([sessionId], folderId);
            const folder = store.getSnapshot().folders.find((f) => f.id === folderId);
            notifyToast(t('toast.sessionInFolder', { name: folder ? folder.name : '' }), true);
          } catch (err) {
            notifyToast(t('toast.failed', { message: err instanceof Error ? err.message : String(err) }), false);
          }
        };

        const findWorkspaceOfSession = (sessionId) => {
          const wsState = ctx.workspaces.list.getSnapshot();
          const items = (wsState && wsState.items) || [];
          for (const ws of items) {
            if (Array.isArray(ws.sessionIds) && ws.sessionIds.includes(sessionId)) {
              return ws.workspaceId;
            }
          }
          return null;
        };

        // 1. Register icons for native context menu items
        ctx.slots.inject('contextMenu.icon', () => ctx.slots.register({
          name: 'contextMenu.icon',
          key: 'ink-folders.folder',
        }, () => h(IconFolder, { size: 15 })));

        ctx.slots.inject('contextMenu.icon', () => ctx.slots.register({
          name: 'contextMenu.icon',
          key: 'ink-folders.new',
        }, () => h(IconFolderPlus, { size: 15 })));

        // 2. Workspace header right-click / "..." menu: "New folder…" + "Open workspace folders"
        ctx.effect(() => ctx.contextMenus.register({
          id: 'ink-folders.workspace-new',
          target: 'workspace',
          order: 150,
          observe: () => [ctx.locale],
          resolve: (target) => [
            {
              id: 'new-folder',
              label: t('action.newFolderInWs'),
              icon: { key: 'ink-folders.new' },
              separatorBefore: true,
              run: () => {
                store.openModal({
                  kind: 'create',
                  workspaceId: target.workspaceId,
                  lockWorkspace: true,
                });
              },
            },
            {
              id: 'open-folders',
              label: t('action.openFolders'),
              icon: { key: 'ink-folders.folder' },
              run: () => { openFoldersPanel(); },
            },
          ],
        }), 'session-folders: workspace context menu');

        // 3. Session row right-click / "..." menu: "Move to folder" submenu
        ctx.effect(() => ctx.contextMenus.register({
          id: 'ink-folders.session-move',
          target: 'session',
          order: 150,
          observe: () => [store, ctx.workspaces.list, ctx.locale],
          resolve: (target) => {
            const wsState = ctx.workspaces.list.getSnapshot();
            if (wsState && Array.isArray(wsState.archivedSessionIds) && wsState.archivedSessionIds.includes(target.sessionId)) {
              return [];
            }
            const workspaceId = findWorkspaceOfSession(target.sessionId);
            if (!workspaceId) return [];
            const folders = store.foldersInWorkspace(workspaceId);
            const currentFolder = store.folderOfSession(target.sessionId);
            const isPinned = Boolean(wsState && Array.isArray(wsState.pinnedSessionIds) && wsState.pinnedSessionIds.includes(target.sessionId));

            const children = folders.map((folder) => {
              const isCurrent = Boolean(currentFolder && currentFolder.id === folder.id);
              return {
                id: `folder-${folder.id}`,
                label: isCurrent ? `✓ ${folder.name}` : folder.name,
                icon: { key: 'ink-folders.folder' },
                failureLabel: isCurrent ? t('toast.removeFailed') : t('toast.moveFailed'),
                run: async () => {
                  if (isCurrent) {
                    await store.assignSessions([target.sessionId], null);
                    notifyToast(t('toast.removed'), true);
                    return;
                  }
                  await store.assignSessions([target.sessionId], folder.id);
                  if (isPinned) {
                    notifyToast(t('toast.movedPinned', { name: folder.name }), true, {
                      label: t('action.alsoUnpin'),
                      run: async () => {
                        await unpinSession(target.sessionId);
                        notifyToast(t('toast.unpinned'), true);
                      },
                      failureLabel: t('toast.unpinFailed'),
                    });
                  } else {
                    notifyToast(t('toast.moved', { name: folder.name }), true);
                  }
                },
              };
            });

            if (currentFolder) {
              children.push({
                id: 'remove-from-folder',
                label: t('action.removeFromFolder'),
                separatorBefore: children.length > 0,
                failureLabel: t('toast.removeFailed'),
                run: async () => {
                  await store.assignSessions([target.sessionId], null);
                  notifyToast(t('toast.removed'), true);
                },
              });
            }

            children.push({
              id: 'create-and-move',
              label: t('action.newFolderAndMove'),
              icon: { key: 'ink-folders.new' },
              separatorBefore: children.length > 0,
              run: () => {
                store.openModal({
                  kind: 'create',
                  workspaceId,
                  lockWorkspace: true,
                  sessionId: target.sessionId,
                });
              },
            });

            return [
              {
                id: 'move-to-folder',
                label: currentFolder
                  ? `${t('action.moveToFolder')} (${currentFolder.name})`
                  : t('action.moveToFolder'),
                icon: { key: 'ink-folders.folder' },
                children,
              },
            ];
          },
        }), 'session-folders: session context menu');

        // 4. Session row trailing folder indicator & hover card folder label
        ctx.slots.inject('sidebar.session.row.trailing', () => ctx.slots.register({
          name: 'sidebar.session.row.trailing',
          id: 'session-folder-badge',
          order: 10,
          locale: NS,
          inject: () => ({ store }),
        }, SessionRowFolderBadge));

        ctx.slots.inject('sidebar.session.row.hover', () => ctx.slots.register({
          name: 'sidebar.session.row.hover',
          id: 'session-folder-hover',
          order: 5,
          locale: NS,
          inject: () => ({ store }),
        }, SessionRowHoverFolder));

        // 5. Left sidebar top navigation entry + Main Folders page
        ctx.slots.inject('sidebar.panellist', () => ctx.slots.register({
          name: 'sidebar.panellist',
          id: PANEL_ID,
          order: -8,
          locale: NS,
          label: () => t('panel.title'),
        }, FoldersNavIcon));

        ctx.slots.inject('sidebar.panellist.trailing', () => ctx.slots.register({
          name: 'sidebar.panellist.trailing',
          id: PANEL_ID,
          order: 0,
          locale: NS,
          inject: () => ({ store }),
        }, FoldersNavTrailing));

        ctx.slots.inject('main', () => ctx.slots.register({
          name: 'main',
          key: PANEL_ID,
          locale: NS,
          inject: () => ({
            store,
            openSession: (id) => ctx.uiWorkspace.openSession(id),
            openWorkspaceAndAssign,
            unpinSession,
          }),
        }, SessionFoldersPage));

        // 6. Global portalled modals (Create / Edit / Batch Assign / Delete)
        ctx.slots.inject('shell.overlay', () => ctx.slots.register({
          name: 'shell.overlay',
          id: 'session-folders-modals',
          order: 40,
          locale: NS,
          inject: () => ({
            store,
            unpinSession,
            notifyToast,
            openFoldersPanel,
          }),
        }, FolderModalsOverlay));
      },
    };
  },
});

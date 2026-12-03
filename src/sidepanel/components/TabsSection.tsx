import { useCallback, useEffect, useState } from 'preact/hooks';
import { send } from '@shared/messages';
import { hostOf, localLabel } from '@shared/url';
import { currentDrag, dropPositionFor, endDrag, startDrag, type DropPosition } from '../lib/dnd';
import { openContextMenu } from '../lib/contextMenu';
import { addToFavoritesItems } from '../lib/favMenu';
import { useChromeEvents, useDragPayload, type BookmarkNode } from '../lib/hooks';
import { leaveViaPip } from '../lib/pip';
import { getVivaldiTiles, onVivaldiTilesChanged, pruneVivaldiTiles, reconcileVivaldiTiles, splitKeyOf, unsplitTab, type VivaldiTiles } from '../lib/split';
import { Favicon } from './Favicon';
import { Audio, Chevron, Close, Muted, Pin, TabsMark } from './Icons';
import { Section } from './Section';
import { moveTab } from '../lib/tabMove';

const TAB_EVENTS = [
  chrome.tabs.onCreated,
  chrome.tabs.onRemoved,
  chrome.tabs.onUpdated,
  chrome.tabs.onActivated,
  chrome.tabs.onMoved,
  chrome.tabs.onAttached,
  chrome.tabs.onDetached,
  chrome.tabs.onReplaced,
  chrome.tabGroups.onCreated,
  chrome.tabGroups.onRemoved,
  chrome.tabGroups.onUpdated,
  chrome.tabGroups.onMoved,
];

const GROUP_COLORS: Record<string, string> = {
  grey: '#8a8f98',
  blue: '#3b82f6',
  red: '#ef4444',
  yellow: '#eab308',
  green: '#22c55e',
  pink: '#ec4899',
  purple: '#a855f7',
  cyan: '#06b6d4',
  orange: '#f97316',
};

interface Props {
  favoritesFolders: BookmarkNode[];
  windowId: number | undefined;
  collapsed: boolean;
  onToggle: () => void;
}

type Block = { kind: 'tab'; tab: chrome.tabs.Tab } | { kind: 'group'; group: chrome.tabGroups.TabGroup; tabs: chrome.tabs.Tab[] };

export function TabsSection({ favoritesFolders, windowId, collapsed, onToggle }: Props) {
  const [tabs, setTabs] = useState<chrome.tabs.Tab[]>([]);
  const [groups, setGroups] = useState<Map<number, chrome.tabGroups.TabGroup>>(new Map());
  // お気に入りに対応しているタブ。Arc の固定タブと同じで、一覧には出さずタイルの印で表す
  const [favTabIds, setFavTabIds] = useState<Set<number>>(new Set());
  // 自分で作った Vivaldi のタイル（Vivaldi はタイル情報を拡張に見せないので、こちらで覚えている分）
  const [vivTiles, setVivTiles] = useState<VivaldiTiles>({});
  // 並べ替えのドラッグ中、挿入位置を見せる行。key はタブ ID か、グループの見出しなら `g${id}`
  const [drop, setDrop] = useState<{ key: string; pos: DropPosition } | null>(null);
  const dragPayload = useDragPayload();
  const draggingTabId = dragPayload?.kind === 'tab' ? dragPayload.tabId : null;
  useEffect(() => {
    if (draggingTabId === null) setDrop(null);
  }, [draggingTabId]);
  useEffect(() => {
    const load = () => void getVivaldiTiles().then(setVivTiles);
    load();
    return onVivaldiTilesChanged(load);
  }, []);
  // Vivaldi 側でタイルを解除されても通知は来ない。タイルがある間だけ、ときどき確かめる
  const hasVivTiles = Object.keys(vivTiles).length > 0;
  useEffect(() => {
    if (!hasVivTiles) return;
    const timer = setInterval(() => void reconcileVivaldiTiles(), 1000);
    return () => clearInterval(timer);
  }, [hasVivTiles]);


  const reload = useCallback(() => {
    if (windowId === undefined) return;
    void Promise.all([
      chrome.tabs.query({ windowId }),
      chrome.tabGroups.query({ windowId }),
      send({ type: 'fav:state' }).catch(() => ({})),
    ]).then(([t, g, fav]) => {
      setTabs(t.sort((a, b) => a.index - b.index));
      void pruneVivaldiTiles();
      setGroups(new Map(g.map((x) => [x.id, x])));
      setFavTabIds(new Set(Object.values(fav).map((s) => s.tabId)));
    });
  }, [windowId]);
  useEffect(reload, [reload]);
  useChromeEvents(TAB_EVENTS, reload, 80);

  // 連続した同じグループのタブをひとまとめにする
  const visible = tabs.filter((t) => t.id === undefined || !favTabIds.has(t.id));
  const blocks: Block[] = [];
  for (const tab of visible) {
    const gid = tab.groupId ?? -1;
    const group = gid >= 0 ? groups.get(gid) : undefined;
    const last = blocks[blocks.length - 1];
    if (group) {
      if (last?.kind === 'group' && last.group.id === group.id) last.tabs.push(tab);
      else blocks.push({ kind: 'group', group, tabs: [tab] });
    } else {
      blocks.push({ kind: 'tab', tab });
    }
  }

  const activate = (tab: chrome.tabs.Tab) => {
    const id = tab.id;
    if (id === undefined) return;
    void leaveViaPip(windowId, id).then(() => chrome.tabs.update(id, { active: true }));
  };
  const close = (tab: chrome.tabs.Tab) => {
    if (tab.id !== undefined) void chrome.tabs.remove(tab.id);
  };

  /** いまドラッグ中のタブ ID。タブ以外（ブックマークなど）や、自分自身の上なら null。 */
  const draggedTabOver = (selfId?: number): number | null => {
    const p = currentDrag();
    if (p?.kind !== 'tab' || p.tabId < 0 || p.tabId === selfId) return null;
    return p.tabId;
  };
  const markDrop = (key: string, pos: DropPosition) => setDrop((prev) => (prev?.key === key && prev.pos === pos ? prev : { key, pos }));
  const clearDrop = (e: DragEvent, key: string) => {
    if (drop?.key === key && !(e.currentTarget as HTMLElement).contains(e.relatedTarget as Node | null)) setDrop(null);
  };
  const runMove = (p: Promise<void>) => void p.catch((err) => console.warn('[engawa] tab move failed', err));

  const renderTab = (tab: chrome.tabs.Tab) => {
    const url = tab.url ?? tab.pendingUrl ?? '';
    const title = tab.title || hostOf(url) || 'New tab';
    const split = splitKeyOf(tab, vivTiles);
    const local = localLabel(url);
    return (
      <div
        key={tab.id}
        class={`row ${tab.active ? 'active-tab' : ''} ${split ? 'in-split' : ''} ${draggingTabId === tab.id ? 'dragging' : ''} ${
          drop?.key === String(tab.id) ? `drop-${drop.pos}` : ''
        }`}
        role="button"
        tabIndex={-1}
        data-nav
        title={`${title}\n${url}`}
        draggable
        onClick={() => activate(tab)}
        onAuxClick={(e) => {
          if (e.button === 1) close(tab);
        }}
        onDragStart={(e) => startDrag(e, { kind: 'tab', tabId: tab.id ?? -1, url, title })}
        onDragEnd={() => {
          setDrop(null);
          endDrag();
        }}
        onDragOver={(e) => {
          if (draggedTabOver(tab.id) === null) return;
          e.preventDefault();
          if (e.dataTransfer) e.dataTransfer.dropEffect = 'move';
          markDrop(String(tab.id), dropPositionFor(e, e.currentTarget as HTMLElement, false));
        }}
        onDragLeave={(e) => clearDrop(e, String(tab.id))}
        onDrop={(e) => {
          const dragId = draggedTabOver(tab.id);
          setDrop(null);
          if (dragId === null || tab.id === undefined) return;
          e.preventDefault();
          const pos = dropPositionFor(e, e.currentTarget as HTMLElement, false);
          runMove(moveTab(dragId, tab.id, pos === 'before' ? 'before' : 'after'));
        }}
        onContextMenu={(e) =>
          openContextMenu(e, [
            ...addToFavoritesItems(favoritesFolders, { title, url }, !/^https?:/.test(url)),
            { label: tab.pinned ? 'Unpin' : 'Pin', onSelect: () => chrome.tabs.update(tab.id!, { pinned: !tab.pinned }) },
            { label: tab.mutedInfo?.muted ? 'Unmute' : 'Mute', onSelect: () => chrome.tabs.update(tab.id!, { muted: !tab.mutedInfo?.muted }) },
            { label: 'Reload', onSelect: () => chrome.tabs.reload(tab.id!) },
            { label: 'Duplicate', onSelect: () => chrome.tabs.duplicate(tab.id!) },
            ...(split ? [{ label: 'Unsplit', onSelect: () => unsplitTab(tab) }] : []),
            { separator: true },
            { label: 'Copy URL', disabled: !url, onSelect: () => navigator.clipboard.writeText(url) },
            { label: 'Close', danger: true, onSelect: () => close(tab) },
          ])
        }
      >
        {tab.pinned && <Pin class="pin" />}
        <Favicon url={url} src={tab.favIconUrl} />
        <span class="title">{title}</span>
        {local && (
          <span class="local-badge" title="Running on this machine">
            {local}
          </span>
        )}
        {tab.mutedInfo?.muted ? <Muted class="audio" /> : tab.audible ? <Audio class="audio" /> : null}
        <button
          class="hover-btn"
          title="Close"
          onClick={(e) => {
            e.stopPropagation();
            close(tab);
          }}
        >
          <Close />
        </button>
      </div>
    );
  };

  return (
    <Section title="Tabs" icon={<TabsMark />} count={visible.length} collapsed={collapsed} onToggle={onToggle}>
      {blocks.map((b) =>
        b.kind === 'tab' ? (
          renderTab(b.tab)
        ) : (
          <div
            key={`g${b.group.id}`}
            class={`tab-group ${b.group.collapsed ? '' : 'open'}`}
            style={{ '--group-color': GROUP_COLORS[b.group.color] ?? '#8a8f98' } as Record<string, string>}
          >
            <div
              class={`tab-group-head ${drop?.key === `g${b.group.id}` ? `drop-${drop.pos}` : ''}`}
              role="button"
              tabIndex={-1}
              data-nav
              onClick={() => void chrome.tabGroups.update(b.group.id, { collapsed: !b.group.collapsed })}
              // 見出しの上側＝グループの手前（グループの外）、それ以外＝グループの先頭に入れる
              onDragOver={(e) => {
                if (draggedTabOver() === null) return;
                e.preventDefault();
                if (e.dataTransfer) e.dataTransfer.dropEffect = 'move';
                const pos = dropPositionFor(e, e.currentTarget as HTMLElement, true);
                markDrop(`g${b.group.id}`, pos === 'before' ? 'before' : 'into');
              }}
              onDragLeave={(e) => clearDrop(e, `g${b.group.id}`)}
              onDrop={(e) => {
                const dragId = draggedTabOver();
                setDrop(null);
                if (dragId === null) return;
                e.preventDefault();
                const into = dropPositionFor(e, e.currentTarget as HTMLElement, true) !== 'before';
                // 基準はグループの先頭のタブ（自分が先頭なら、その次）
                const first = b.tabs.find((t) => t.id !== undefined && t.id !== dragId);
                if (first?.id !== undefined) runMove(moveTab(dragId, first.id, 'before', into));
                else if (!into) runMove(chrome.tabs.ungroup(dragId));
              }}
            >
              <Chevron />
              <span class="title">{b.group.title || 'Untitled group'}</span>
              <span class="count">{b.tabs.length}</span>
            </div>
            {!b.group.collapsed && b.tabs.map(renderTab)}
          </div>
        ),
      )}
    </Section>
  );
}

import { useCallback, useEffect, useState } from 'preact/hooks';
import { isMeetUrl, meetPipStatus } from '@shared/pip';
import { useChromeEvents } from '../lib/hooks';
import { openPipFromPanel } from '../lib/pip';

const EVENTS = [chrome.tabs.onActivated, chrome.tabs.onUpdated, chrome.tabs.onRemoved, chrome.windows.onRemoved, chrome.windows.onCreated];
// 押してから小窓が出るまでの待ち。出たかどうかはそのあとで確かめ直す
const RECHECK_MS = 4200;

/**
 * 通話中の Meet が裏のタブにあって小窓が出ていないとき、小窓を出すボタンをパネルの上に置く。
 * 小窓は「本物の操作」の直後にしか開けない。他のアプリのリンクで新しいタブが開いたときなど、
 * Meet を離れるきっかけが Engawa の外にあると自動では開けないので、ここを押して開く。
 */
export function MeetPipButton() {
  const [tabId, setTabId] = useState<number | null>(null);

  const check = useCallback(() => {
    void (async () => {
      const tabs = await chrome.tabs.query({ url: 'https://meet.google.com/*' });
      for (const tab of tabs) {
        // 見ている Meet には要らない（戻ったら小窓は閉じる）
        if (tab.id === undefined || tab.active || !isMeetUrl(tab.url)) continue;
        const status = await meetPipStatus(tab.id);
        // handler=yes は通話に入っている印。待合室やトップには小窓にするものが無い
        if (status.includes('handler=yes') && status.includes('open=false')) return setTabId(tab.id);
      }
      setTabId(null);
    })().catch(() => setTabId(null));
  }, []);
  useEffect(check, [check]);
  useChromeEvents(EVENTS, check, 300);

  if (tabId === null) return null;
  return (
    <button
      class="meet-pip-btn"
      title="Open the Meet mini window"
      onClick={() => {
        // 最初に呼ぶ。クリックの権利が残っているうちに Meet のページへ届ける
        void openPipFromPanel(tabId);
        setTabId(null);
        setTimeout(check, RECHECK_MS);
      }}
    >
      Show Meet mini window
    </button>
  );
}

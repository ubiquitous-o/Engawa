import { useEffect, useState } from 'preact/hooks';

const SHOW_MS = 1500;

/**
 * 見ているページの拡大率を変えたとき（Cmd + / Cmd − / Cmd 0）、パネルの右上に「110%」と少しのあいだ出す。
 * ページの上には出さない（全サイトへの権限が要るため）。
 * 拡大率はサイトごとに覚えられているので、拡大率の違うサイトへ移ったときにも出る。
 */
export function ZoomBadge({ windowId }: { windowId: number | undefined }) {
  const [shown, setShown] = useState<{ percent: number; n: number } | null>(null);

  useEffect(() => {
    if (windowId === undefined) return;
    let n = 0;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const onZoom = (info: chrome.tabs.ZoomChangeInfo) => {
      if (info.oldZoomFactor === info.newZoomFactor) return;
      void chrome.tabs
        .get(info.tabId)
        .then((tab) => {
          // このウィンドウで今見ているタブだけ
          if (tab.windowId !== windowId || !tab.active) return;
          setShown({ percent: Math.round(info.newZoomFactor * 100), n: ++n });
          clearTimeout(timer);
          timer = setTimeout(() => setShown(null), SHOW_MS);
        })
        .catch(() => {
          // タブがもう無い
        });
    };
    chrome.tabs.onZoomChange.addListener(onZoom);
    return () => {
      chrome.tabs.onZoomChange.removeListener(onZoom);
      clearTimeout(timer);
    };
  }, [windowId]);

  if (!shown) return null;
  // key を変えて、続けて変えたときも出現の動きをやり直す
  return (
    <div class="zoom-badge" role="status" key={shown.n}>
      {shown.percent}%
    </div>
  );
}

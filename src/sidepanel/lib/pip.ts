import { meetPipStatus, openMeetPip, openMeetPipBeforeLeaving } from '@shared/pip';

/**
 * タブを切り替える・新しく開く操作の最初に呼ぶ。いま Meet を見ていれば小窓を開き始めてから先へ進む。
 * クリックの「本物の操作」の権利が残っているうちに呼ぶ必要があるので、他の await より前に置くこと。
 * タブ切り替えは待たせない（長くても 0.4 秒ほど）。開けたかどうかは少し後で確かめて、コンソールに残す。
 */
export async function leaveViaPip(windowId: number | undefined, goingToTabId?: number): Promise<void> {
  const { tabId, result } = await openMeetPipBeforeLeaving(windowId, goingToTabId);
  if (tabId === undefined || result === 'already') return;
  followUp(tabId, result);
}

/**
 * 裏にある Meet のタブの小窓を、パネルのボタンから開く。クリックの処理の最初に呼ぶこと。
 * 経過は離れるときと同じように残す。
 */
export async function openPipFromPanel(tabId: number): Promise<void> {
  const result = await openMeetPip(tabId);
  if (result !== 'already') followUp(tabId, `panel-button ${result}`);
}

/** 開き始めた小窓が実際に出たかを少し後で確かめて、記録に残す。 */
function followUp(tabId: number, result: string): void {
  // 拡張を更新した直後の Meet タブでは受け口がまだ無い。タブを再読み込みすれば直る。パネルには出さない
  if (result.endsWith('not-loaded')) return console.warn('[engawa] meet pip: not loaded. Reload the Meet tab once to enable it');
  setTimeout(() => {
    void meetPipStatus(tabId).then((status) => {
      // 経過はコンソールにだけ残す。開けなかったときもパネルには出さない
      // （失敗の見分けが確実でなく、出ても利用者にできることが無いため）
      // 一度開いてから閉じた場合（すぐ Meet に戻った、自分で閉じた）は失敗ではない
      const opened = status.includes('open=true') || status.includes('opened-by=');
      // 直近の経過を残す。設定画面のいちばん下に出る（小窓が開かない、真っ白になる、を調べる手がかり）
      void chrome.storage.local.get('meetPipLog').then((r) => {
        const lines = (r.meetPipLog as string[] | undefined) ?? [];
        lines.push(`${new Date().toLocaleString()} ${result}; ${status}`);
        return chrome.storage.local.set({ meetPipLog: lines.slice(-8) });
      });
      // 会議に入っていない Meet のページ（待合室、トップ、退出後）には小窓にするものが無い。失敗ではない
      const nothingToShow = status.includes('handler=no') && status.includes('no-video');
      // 切り替えてすぐ Meet に戻ったので途中でやめた。これも失敗ではない
      const cancelled = status.includes('cancelled');
      if (opened || nothingToShow || cancelled) console.debug('[engawa] meet pip:', result, status);
      else console.warn('[engawa] meet pip did not open:', result, status);
    });
  }, 4000);
}

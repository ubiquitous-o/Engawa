/**
 * タブ一覧のドラッグによる並べ替え。
 *
 * dragId のタブを targetId のタブの前か後ろへ動かす。
 * joinGroup が true なら、相手と同じグループ（相手がグループの外なら外）に合わせる。
 * false なら必ずグループの外に出す（グループの見出しの上＝グループの手前に置くとき）。
 * ピン留めは相手に合わせる。ピン留めのタブとそうでないタブは混ぜて並べられないため。
 */
export async function moveTab(dragId: number, targetId: number, pos: 'before' | 'after', joinGroup = true): Promise<void> {
  if (dragId === targetId) return;
  let [drag, target] = await Promise.all([chrome.tabs.get(dragId), chrome.tabs.get(targetId)]);
  if (drag.windowId !== target.windowId) return;

  if (drag.pinned !== target.pinned) await chrome.tabs.update(dragId, { pinned: target.pinned });

  // 先にグループを合わせる。グループの途中へ index だけで動かすと、Chrome が位置をずらすことがある
  const wantGroup = joinGroup ? (target.groupId ?? -1) : -1;
  const haveGroup = (await chrome.tabs.get(dragId)).groupId ?? -1;
  if (haveGroup !== wantGroup) {
    if (wantGroup >= 0) await chrome.tabs.group({ tabIds: dragId, groupId: wantGroup });
    else await chrome.tabs.ungroup(dragId);
  }

  // ピン留めやグループの変更で位置が変わるので、取り直してから動かす
  [drag, target] = await Promise.all([chrome.tabs.get(dragId), chrome.tabs.get(targetId)]);
  const targetAfter = drag.index < target.index ? target.index - 1 : target.index;
  const dest = pos === 'before' ? targetAfter : targetAfter + 1;
  if (drag.index !== dest) await chrome.tabs.move(dragId, { index: dest });
}

// Google Meet のページ本体（MAIN world）で document_start に動く。
//
// Chrome は Meet のタブから離れると自動で小窓（Picture-in-Picture）を出すが、Vivaldi ではその合図が届かない。
// Meet は「小窓を開いて」という依頼を受け取る関数を mediaSession に登録しているので、それを控えておき、
// Engawa がタブを切り替える直前に呼べるようにする。呼ぶ側は src/sidepanel/lib/pip.ts。
(() => {
  if (window.__engawaPip) return;
  let handler = null;
  try {
    const proto = MediaSession.prototype;
    const original = proto.setActionHandler;
    proto.setActionHandler = function (action, fn) {
      if (action === 'enterpictureinpicture') handler = fn;
      return original.call(this, action, fn);
    };
  } catch (_) {
    // mediaSession が無い環境では何もしない
  }

  // 調べもの用。Meet が小窓をどう頼んだか、何回頼んだか
  let asked = '';
  let requestCount = 0;
  const docPip = () => (window.documentPictureInPicture ? window.documentPictureInPicture.window : null);

  // 小窓の大きさを覚える。
  // Meet は開くたびに決まった（小さい）大きさを指定するので、開く命令を横取りして、
  // 最後に使っていた大きさに差し替える。大きさは利用者が変えるたびに Meet のページの localStorage に残す。
  // 手で開いたときも、Engawa が開いたときも同じように効く。
  // 位置はページからは指定できないので、拡張のバックグラウンド（src/background/pipWindow.ts）が受け持つ。
  // （ブラウザ自身の「前回の位置で開く」記憶に乗る方法も試したが、Vivaldi では効かなかった）
  const SIZE_KEY = 'engawa:pipSize';
  const readSize = () => {
    try {
      const v = JSON.parse(localStorage.getItem(SIZE_KEY) || 'null');
      return v && v.w >= 120 && v.h >= 120 && v.w <= 4000 && v.h <= 4000 ? v : null;
    } catch (_) {
      return null;
    }
  };
  try {
    const proto = DocumentPictureInPicture.prototype;
    const originalRequest = proto.requestWindow;
    proto.requestWindow = async function (options) {
      const opts = { ...(options || {}) };
      try {
        // 項目の名前と、数の値だけを残す（文字の値は残さない）
        asked = Object.keys(options || {})
          .sort()
          .slice(0, 8)
          .map((k) => (typeof options[k] === 'number' || typeof options[k] === 'boolean' ? `${k}:${options[k]}` : k))
          .join(',');
      } catch (_) {
        asked = 'unreadable';
      }
      requestCount++;
      const size = readSize();
      if (size) {
        opts.width = size.w;
        opts.height = size.h;
        // これが付いていると、ブラウザは大きさと位置を毎回初期値に戻す
        delete opts.preferInitialWindowPlacement;
      }
      const win = await originalRequest.call(this, opts);
      win.addEventListener('resize', () => {
        try {
          if (win.innerWidth > 0 && win.innerHeight > 0) {
            localStorage.setItem(SIZE_KEY, JSON.stringify({ w: win.innerWidth, h: win.innerHeight }));
          }
        } catch (_) {
          // 保存できなくても小窓は開く
        }
      });
      return win;
    };
  } catch (_) {
    // Document Picture-in-Picture が無い環境では何もしない
  }

  // 描画の合図（requestAnimationFrame）を小窓から回す。
  //
  // Vivaldi は、裏に回ったタブを「隠れた」ことにはしないのに、描画の合図は止める。
  // Meet は小窓を開いて見た目の準備をしたあと、中身を入れる作業をこの合図に乗せて予約する。
  // 合図が来ないので、作業は予約されたまま動かず、小窓は真っ白のままになる（エラーも出ない）。
  // 小窓の側の合図は動いているので、小窓が開いているあいだ、Meet のページの予約をそちらで実行する。
  //
  // 予約を自分で覚えておく必要があるので、ページの requestAnimationFrame を最初から包んでおく。
  // ふだんはブラウザの合図にそのまま渡すだけで、動きは変わらない。
  const pendingFrames = new Map();
  let frameSeq = 0;
  let bridged = 0;
  let driveFramesFrom = null;
  // ブラウザ本来の合図。調べもの（合図が止まっているかの計測）にも使う
  let nativeFrame = (cb) => window.requestAnimationFrame(cb);
  try {
    const nativeRaf = window.requestAnimationFrame.bind(window);
    nativeFrame = nativeRaf;
    const nativeCancel = window.cancelAnimationFrame.bind(window);
    window.requestAnimationFrame = function (cb) {
      const id = ++frameSeq;
      const nativeId = nativeRaf((t) => {
        if (pendingFrames.delete(id)) cb(t);
      });
      pendingFrames.set(id, { cb, nativeId });
      return id;
    };
    window.cancelAnimationFrame = function (id) {
      const entry = pendingFrames.get(id);
      if (!entry) return;
      pendingFrames.delete(id);
      nativeCancel(entry.nativeId);
    };
    // 小窓 w が開いているあいだ、たまっている予約を小窓の合図で実行する
    driveFramesFrom = (w) => {
      const tick = () => {
        if (docPip() !== w) return;
        for (const [id, entry] of [...pendingFrames]) {
          if (!pendingFrames.delete(id)) continue;
          nativeCancel(entry.nativeId);
          bridged++;
          try {
            entry.cb(performance.now());
          } catch (e) {
            // 1 つ失敗しても残りは続ける。失敗はふつうのエラーとして見えるようにする
            setTimeout(() => {
              throw e;
            });
          }
        }
        w.requestAnimationFrame(tick);
      };
      w.requestAnimationFrame(tick);
    };
  } catch (_) {
    // 包めなければ何もしない
  }

  // Meet が依頼を受け付けていないときの代わり: いちばん大きく映っている映像 1 枚を小窓にする
  const biggestVideo = () => {
    let best = null;
    let bestArea = 0;
    for (const v of document.querySelectorAll('video')) {
      const r = v.getBoundingClientRect();
      const area = r.width * r.height;
      if (v.readyState >= 2 && area > bestArea) {
        best = v;
        bestArea = area;
      }
    }
    if (best) best.disablePictureInPicture = false; // Meet は映像に「小窓禁止」を付けているので外す
    return best;
  };

  const isOpen = () => !!(docPip() || document.pictureInPictureElement);
  // 記録に残すのはエラーの種類の名前だけ（NotAllowedError など）。文章は残さない
  const errorName = (e) => (e && typeof e.name === 'string' ? e.name.slice(0, 40) : e === undefined ? 'unknown' : typeof e);
  // 直近の open() の経過。status() で Engawa に返す
  let last = 'idle';
  let activationAtOpen = 'unknown';

  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const waitOpen = async (ms) => {
    const until = Date.now() + ms;
    while (Date.now() < until) {
      if (isOpen()) return true;
      await sleep(50);
    }
    return isOpen();
  };
  const callHandler = async (label) => {
    try {
      await handler({ action: 'enterpictureinpicture' });
      last += ` ${label}=resolved`;
    } catch (e) {
      last += ` ${label}=error:${errorName(e)}`;
    }
  };

  // Vivaldi は裏に回ったタブを「隠れた」ことにしない（document.hidden が false のまま）。
  // Meet の関数は隠れているときだけ小窓を開くので、隠れているように見せて呼ぶ。
  // Vivaldi 8.3 で確認: そのまま呼ぶと何も開かず、こうして呼ぶと Meet 本来の小窓（Document PiP）が開く。
  //
  // 小窓が開いたあとも、閉じるまで隠れたふりを続ける。
  // ふりを始めるときとやめるときには「見え方が変わった」という知らせ（visibilitychange）も送る。
  // 知らせを送らずに呼ぶと、複数人の会議で小窓は開くのに中身が 1 つも入らず、真っ白になった（Vivaldi 8.3 で確認）。
  let stopPretending = null;
  const pretendHidden = () => {
    if (stopPretending) return;
    const restore = [];
    const pretend = (obj, key, value) => {
      try {
        Object.defineProperty(obj, key, { configurable: true, get: () => value });
        restore.push(() => delete obj[key]);
      } catch (_) {
        // 上書きできなければそのまま
      }
    };
    pretend(document, 'hidden', true);
    pretend(document, 'visibilityState', 'hidden');
    stopPretending = () => {
      stopPretending = null;
      for (const undo of restore) undo();
      announceVisibility();
    };
    // Chrome が本当にタブを隠すときは、まず「見え方が変わった」という知らせが飛び、そのあと小窓の依頼が来る。
    // Meet は知らせを受けて自分の状態を切り替えているようなので、同じ順で知らせる
    announceVisibility();
  };
  const announceVisibility = () => {
    try {
      document.dispatchEvent(new Event('visibilitychange'));
    } catch (_) {
      // 知らせられなくても続ける
    }
  };
  const endPretend = () => {
    if (stopPretending) stopPretending();
  };

  // 順に試す。Engawa はこれを待たずにタブを切り替える。操作の権利は数秒しか残らないので手早く
  //  1. Meet の関数をそのまま呼ぶ
  //  2. 隠れているように見せて呼ぶ
  //  3. いちばん大きい映像 1 枚を小窓にする
  // Meet の画面のボタンを代わりに押す、という手は使わない（画面が変わると壊れるし、勝手に UI を操作したくない）
  //
  // 途中で close() が来たら（切り替えてすぐ Meet に戻ったとき）、そこで打ち切る。
  // 打ち切らないと、戻ったあとに小窓が開いたり、隠れたふりが残ったりする
  let cancelled = false;
  const OPEN_WAIT_MS = 3000;
  const abandon = () => {
    last += ' cancelled';
    endPretend();
    const w = docPip();
    if (w) w.close();
  };
  const attempt = async () => {
    if (handler) {
      await callHandler('now');
      const openedNow = await waitOpen(200);
      if (cancelled) return abandon();
      if (openedNow) {
        last += ' opened-by=now';
        return;
      }
      pretendHidden();
      const askedAt = Date.now();
      await callHandler('pretend-hidden');
      // 人数の多い会議では、小窓が開くまでに時間がかかる。
      // 待ちきれずにふりをやめると、あとから開いた小窓に Meet が中身を入れず、真っ白になる。
      // 開くまで（長くても 3 秒）ふりを続けて待つ
      await waitOpen(OPEN_WAIT_MS);
      if (cancelled) return abandon();
      const w = docPip();
      if (w) {
        last += ` opened-by=pretend-hidden open-ms=${Date.now() - askedAt}`;
        // 小窓が閉じたら（自分で閉じた、Meet に戻って Engawa が閉じた）、ふりをやめる
        w.addEventListener('pagehide', endPretend);
        if (driveFramesFrom) driveFramesFrom(w);
        return;
      }
      endPretend();
      if (isOpen()) {
        last += ' opened-by=pretend-hidden';
        return;
      }
    }
    const video = biggestVideo();
    if (!video) {
      last += ' no-video';
      return;
    }
    last += ' video=pending';
    try {
      await video.requestPictureInPicture();
      last += ' video=resolved opened-by=video';
    } catch (e) {
      last += ` video=error:${errorName(e)}`;
    }
  };

  // キーボードでタブを切り替えるとき（Ctrl+Tab / Ctrl+Shift+Tab）。
  // このときは Engawa のパネルを通らないので、パネルからは小窓を開けない。
  // でも、キーを押したこと自体が「本物の操作」なので、キーがこのページに届くなら、ここで開ける。
  // ブラウザがキーをページに渡さずに自分で処理する場合は届かず、何も起きない（Chrome はそう）。
  // 調べもの用。開き始めてから数秒のあいだ、小窓の様子と、Meet のページで起きたエラーを残す。status() で返す
  //   t500:0c/37h/+12-3  …  0.5 秒の時点で body の子 0 個、head の子 37 個、それまでに足された要素 12、消された要素 3
  let diag = '';
  let pipInfo = '';
  let watching = false;
  const errors = [];
  // 残すのは「どこで」「どの種類のエラーか」だけ。エラーの文章は残さない
  // （Meet が書き出す文章には、会議や参加者にかかわる内容が混ざりうるため）
  const noteError = (where, err) => {
    if (!watching) return;
    errors.push(`${where}:${errorName(err)}`);
    if (errors.length > 6) errors.shift();
  };
  window.addEventListener('error', (e) => noteError('error', e.error));
  window.addEventListener('unhandledrejection', (e) => noteError('rejection', e.reason));
  // Meet は失敗を自分で捕まえて console に書くことが多いので、調べているあいだだけ「書かれた」ことを数える（元の出力はそのまま通す）
  for (const level of ['error', 'warn']) {
    const original = console[level];
    console[level] = function (...args) {
      try {
        if (watching) noteError(`console-${level}`, args.find((a) => a instanceof Error));
      } catch (_) {
        // 写しが取れなくても元の出力は通す
      }
      return original.apply(this, args);
    };
  }
  const watchPip = () => {
    diag = '';
    errors.length = 0;
    watching = true;
    let added = 0;
    let removed = 0;
    let observed = null;
    const observe = () => {
      const w = docPip();
      if (!w || w === observed) return;
      observed = w;
      try {
        new w.MutationObserver((list) => {
          for (const m of list) {
            added += m.addedNodes.length;
            removed += m.removedNodes.length;
          }
        }).observe(w.document, { childList: true, subtree: true });
        w.addEventListener('error', (e) => noteError('pip-error', e.error));
      } catch (e) {
        noteError('observe', e);
      }
    };
    const poll = setInterval(observe, 50);
    // 小窓そのものの状態。小窓の中で描画の合図（rAF）が回っているか、見た目の部品が読み込めたか
    let pipRaf = 0;
    let mainRaf = 0;
    let rafWin = null;
    const countRaf = () => {
      const w = docPip();
      if (w && w !== rafWin) {
        rafWin = w;
        const tick = () => {
          pipRaf++;
          if (watching && docPip() === w) w.requestAnimationFrame(tick);
        };
        w.requestAnimationFrame(tick);
      }
    };
    const rafPoll = setInterval(countRaf, 50);
    const mainTick = () => {
      mainRaf++;
      if (watching) nativeFrame(mainTick);
    };
    nativeFrame(mainTick);
    pipInfo = '';
    setTimeout(() => {
      clearInterval(rafPoll);
      try {
        const w = docPip();
        if (!w) {
          pipInfo = 'closed';
          return;
        }
        const d = w.document;
        const links = [...d.querySelectorAll('link[rel~="stylesheet"]')];
        const loaded = links.filter((l) => l.sheet).length;
        pipInfo = `vis:${d.visibilityState},focus:${d.hasFocus()},ready:${d.readyState},raf:${pipRaf}/main${mainRaf},links:${loaded}/${links.length},styles:${d.querySelectorAll('style').length},fonts:${d.fonts ? d.fonts.status : '?'},body-attrs:${d.body.attributes.length},html-class:${(d.documentElement.className || '').length}`;
      } catch (e) {
        pipInfo = `error:${errorName(e)}`;
      }
    }, 3600);
    for (const ms of [500, 1500, 3500]) {
      setTimeout(() => {
        try {
          const w = docPip();
          diag += ` t${ms}:${w ? `${w.document.body.childElementCount}c/${w.document.head.childElementCount}h/+${added}-${removed}` : 'closed'}`;
        } catch (_) {
          // 読めなくても続ける
        }
      }, ms);
    }
    setTimeout(() => {
      clearInterval(poll);
      watching = false;
    }, 3800);
  };
  let keyOpens = 0;
  let attempting = false;
  window.addEventListener(
    'keydown',
    (e) => {
      if (e.key !== 'Tab' || !e.ctrlKey || e.metaKey || e.altKey || e.repeat) return;
      keyOpens++;
      console.debug('[engawa] meet pip: Ctrl+Tab reached the page');
      window.__engawaPip.open();
    },
    true,
  );

  // Meet の中のリンク（チャットなど）を押して新しいタブへ移るとき。
  // 小窓を開く命令は本物の操作の直後にしか通らず、新しいタブを開くのも同じ権利を使う。
  // 押し下げ（mousedown）の権利で小窓を開き、離したとき（mouseup）の権利はリンクに残す。
  // 離れない押し方（⌘ / Ctrl / Shift / 中ボタン＝裏で開く）や、同じタブで開くリンクでは何もしない。
  window.addEventListener(
    'mousedown',
    (e) => {
      if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const link = e.target instanceof Element ? e.target.closest('a[href]') : null;
      if (!link || link.target !== '_blank' || !/^https?:/.test(link.href)) return;
      if (isOpen() || attempting) return;
      window.__engawaPip.open();
      // 押したままリンクの外へずらして離したら、タブは開かない。そのときは小窓を戻す
      let clicked = false;
      const onClick = (c) => {
        if (c.target instanceof Node && link.contains(c.target)) clicked = true;
      };
      window.addEventListener('click', onClick, true);
      window.addEventListener(
        'mouseup',
        () => {
          setTimeout(() => {
            window.removeEventListener('click', onClick, true);
            if (!clicked) window.__engawaPip.close();
          }, 100);
        },
        { capture: true, once: true },
      );
    },
    true,
  );

  window.__engawaPip = {
    // すぐ戻る（'already' / 'started'）。結果は少し後で status() に聞く
    open() {
      // 小窓が無いのに隠れたふりが残っていたら、まず本当の状態に戻す（閉じた知らせが届かなかったときの保険）
      if (!attempting && stopPretending && !docPip()) endPretend();
      if (isOpen()) return 'already';
      // 前の試みがまだ途中なら、重ねて始めない（Ctrl+Tab を続けて押したとき、二度押ししたとき）
      if (attempting) return 'started';
      attempting = true;
      cancelled = false;
      activationAtOpen = navigator.userActivation ? String(navigator.userActivation.isActive) : 'unknown';
      last = 'steps:';
      // 試みが終わらないことがある（映像 1 枚の小窓の依頼が、成功も失敗も返さないまま止まる）。
      // 終わるのを待ち続けると、それ以降の open() が全部ここで弾かれて、二度と開かなくなる。
      // 長くても 5 秒で次を受け付ける（小窓が開くのを待つ 3 秒より長く）
      watchPip();
      void Promise.race([attempt(), sleep(5000)]).finally(() => {
        attempting = false;
      });
      return 'started';
    },
    status() {
      const videos = document.querySelectorAll('video').length;
      const nowActive = navigator.userActivation ? navigator.userActivation.isActive : 'unknown';
      const kind = docPip() ? 'document' : document.pictureInPictureElement ? 'video' : 'none';
      // 小窓に中身が入っているか。真っ白になったときの手がかり
      let body = 'none';
      try {
        const w = docPip();
        if (w) body = `${w.document.body.childElementCount}c/${w.document.querySelectorAll('video').length}v/${w.innerWidth}x${w.innerHeight}`;
      } catch (e) {
        body = `error:${errorName(e)}`;
      }
      return `pip-body=${body} pretending=${stopPretending ? 'yes' : 'no'} timeline=${diag} pip=${pipInfo} bridged=${bridged} asked=${asked} requests=${requestCount} errors=[${errors.join(' | ')}] open=${isOpen()} kind=${kind} handler=${handler ? 'yes' : 'no'} activation=${activationAtOpen}/${nowActive} ${last} videos=${videos} hidden=${document.hidden} key-opens=${keyOpens}`;
    },
    close() {
      if (attempting) cancelled = true;
      endPretend();
      const w = docPip();
      if (w) {
        w.close();
        return 'closed';
      }
      if (document.pictureInPictureElement) {
        void document.exitPictureInPicture();
        return 'closed';
      }
      return 'none';
    },
  };
})();

import { createRoot, type Root } from "react-dom/client";
import { BlockedOverlay } from "./components/BlockedOverlay";
import { type BlockReason, judgePlayback } from "./judge";
import { startRecordingWatched, stopRecordingWatched } from "./watched";
import { getPlaybackIds, isPlaybackUrl } from "../shared/platforms/dmm";

// 停止処理を登録したvideo
// 解禁済みと判定したときに停止処理を解除するために保持する
const heldVideos = new Set<HTMLVideoElement>();

// 停止処理で再生を中断したvideo
// 解禁済みと判定したときに再生を再開するために保持する
const interruptedVideos = new Set<HTMLVideoElement>();

function pauseOnPlay(ev: Event): void {
  const video = ev.target as HTMLVideoElement;
  interruptedVideos.add(video);
  video.pause();
}

function holdVideo(video: HTMLVideoElement): void {
  if (heldVideos.has(video)) return;
  heldVideos.add(video);
  if (!video.paused) {
    interruptedVideos.add(video);
    video.pause();
  }
  video.addEventListener("play", pauseOnPlay);
}

function holdAllVideos(): void {
  document.querySelectorAll("video").forEach(holdVideo);
}

// 判定中とブロック中にページの変更を監視するMutationObserver
// videoの追加だけでなくブロック画面の削除と背後の要素の追加も検出する
// なければnull
let pageObserver: MutationObserver | null = null;

// 存在するvideoと今後追加されるvideoを停止し続ける
function startHoldingVideos(): void {
  // 監視を開始する時点で既に存在するvideo
  holdAllVideos();

  // プレイヤーがvideoを再生成することがあるので検出後も監視を続行する
  // document_startではbodyがまだ存在しない場合があるのでdocumentを監視する
  pageObserver = new MutationObserver(() => {
    holdAllVideos();
    restoreBlockedOverlay();
    disableBackground();
  });
  pageObserver.observe(document, { childList: true, subtree: true });
}

// 停止処理を解除する
// SPAがvideoを再利用した場合に次のページで停止し続けるのを防ぐため
// 監視だけでなく登録済みのリスナーも解除する
function stopHoldingVideos(): void {
  pageObserver?.disconnect();
  pageObserver = null;
  for (const video of heldVideos) {
    video.removeEventListener("play", pauseOnPlay);
  }
  heldVideos.clear();
}

// 判定中に中断した再生を再開する
function resumeInterruptedVideos(): void {
  for (const video of interruptedVideos) {
    // 判定中にプレイヤーが削除したvideoは再生しない
    if (!video.isConnected) continue;
    // ブラウザの自動再生の制限で拒否された場合は利用者の再生操作に任せる
    video.play().catch((error) => {
      console.warn("[NowOnAir] 再生を再開できませんでした", error);
    });
  }
  interruptedVideos.clear();
}

// Reactで描画したブロック画面
// 削除するときにunmountとremoveの両方が必要なのでShadow DOMのhostとrootをまとめて保持する
type BlockedOverlayHandle = {
  host: HTMLDivElement;
  root: Root;
};

// Shadow DOMのhostのスタイル
// hostはサイトのページに属するのでdivなどに対するサイトのCSSが適用される
// サイトの指定より優先されるようにすべてimportantを付与する
// allで初期値に戻すのでline-heightなどの継承される値もShadow DOMの中に入らない
const HOST_STYLE = [
  "all: initial",
  "display: block",
  "position: fixed",
  "inset: 0",
  "z-index: 2147483647",
]
  .map((declaration) => `${declaration} !important`)
  .join("; ");

// 今表示しているブロック画面
// なければnull
let blockedOverlay: BlockedOverlayHandle | null = null;

// コンテンツをブロックしたことを示す画面を全体に表示する
function showBlockedOverlay(body: HTMLElement, reason: BlockReason): void {
  // bodyをルートにするとサイトの要素がReactに削除されるので専用のdivを作成する
  const host = document.createElement("div");
  host.style.cssText = HOST_STYLE;
  // サイトのCSSが中の要素に適用されないようにShadow DOMの中に描画する
  const shadow = host.attachShadow({ mode: "open" });
  body.append(host);

  const root = createRoot(shadow);
  root.render(<BlockedOverlay reason={reason} />);
  blockedOverlay = { host, root };
  disableBackground();
}

// サイトの描画処理がbodyの中身を作り直してブロック画面を削除した場合に再度追加する
function restoreBlockedOverlay(): void {
  if (!blockedOverlay || blockedOverlay.host.isConnected) return;
  document.body?.append(blockedOverlay.host);
}

function hideBlockedOverlay(): void {
  blockedOverlay?.root.unmount();
  blockedOverlay?.host.remove();
  blockedOverlay = null;
  enableBackground();
}

// 拡張機能がinertを付与した要素
// サイトが付与したinertを解除しないように区別して保持する
const inertElements = new Set<Element>();

// ブロック画面の表示中は背後の要素をキーボードで操作できないようにする
// inertを付与すると選択中の要素の選択も解除される
// 後から追加された要素も対象にするためDOMが変更されるたびに呼び出す
function disableBackground(): void {
  if (!blockedOverlay || !document.body) return;
  // bodyに付与するとブロック画面も操作できなくなるので子要素に付与する
  for (const element of document.body.children) {
    if (element === blockedOverlay.host) continue;
    if (element.hasAttribute("inert")) continue;
    element.setAttribute("inert", "");
    inertElements.add(element);
  }
}

// 背後の要素を操作できる状態に戻す
// SPA内の遷移では同じ要素が次のページでも使用されるので必ず解除する
function enableBackground(): void {
  for (const element of inertElements) element.removeAttribute("inert");
  inertElements.clear();
}

// bodyが生成されるまで待機する
// content scriptはdocument_startで実行されるので
// 直接アクセスした場合はbodyがまだ存在しない場合がある
function waitForBody(): Promise<HTMLElement> {
  return new Promise((resolve) => {
    if (document.body) {
      resolve(document.body);
      return;
    }
    const observer = new MutationObserver(() => {
      if (!document.body) return;
      observer.disconnect();
      resolve(document.body);
    });
    observer.observe(document, { childList: true, subtree: true });
  });
}

// 今のページの判定の番号
// 判定は非同期なので完了前に別のページに遷移した場合に古い結果を破棄するために使用する
let currentCheck = 0;

// 最後に判定した話
// 再生ページ以外とIDを取得できない再生ページではnull
let checkedEpisode: string | null = null;

// 再生ページなら判定が完了するまでvideoを停止し
// 解禁済みなら停止を解除してそれ以外ならブロック画面を表示する
// ページ読み込みとSPA内の遷移の両方がこの関数を経由する
async function checkPage(): Promise<void> {
  const url = new URL(location.href);
  const ids = getPlaybackIds(url);
  const episode = ids && `${ids.workId}/${ids.episodeId}`;
  // 同じ話のままURLの他の部分だけが変更された場合は判定済みの状態を維持する
  // 再生中の動画が判定のたびに一時停止するのを防ぐため
  if (episode !== null && episode === checkedEpisode) return;
  checkedEpisode = episode;

  currentCheck += 1;
  const check = currentCheck;

  // 前のページの停止処理とブロック画面を解放する
  // SPAは拡張機能が追加した要素を管理していないので拡張機能側で削除する
  stopHoldingVideos();
  stopRecordingWatched();
  interruptedVideos.clear();
  hideBlockedOverlay();

  if (!isPlaybackUrl(url)) return;

  startHoldingVideos();
  const judgement = await judgePlayback(url, new Date());
  if (check !== currentCheck) return;

  if (judgement.kind === "allowed") {
    stopHoldingVideos();
    // 再開した再生も記録できるように再開より先に開始する
    if (ids !== null) startRecordingWatched(ids.workId, ids.episodeId);
    resumeInterruptedVideos();
    return;
  }

  const body = await waitForBody();
  if (check !== currentCheck) return;
  showBlockedOverlay(body, judgement.reason);

  // 全画面表示中は全画面の要素の外にあるブロック画面が表示されない
  // 全画面のまま次の話に遷移した場合のために解除する
  if (document.fullscreenElement) {
    document.exitFullscreen().catch((error) => {
      console.warn("[NowOnAir] 全画面表示を解除できませんでした", error);
    });
  }
}

// SPA内の遷移
window.navigation.addEventListener("currententrychange", () => {
  console.log("[NowOnAir] navigated:", location.href);
  void checkPage();
});

// 直接アクセスやリロードでページが読み込まれたとき
void checkPage();

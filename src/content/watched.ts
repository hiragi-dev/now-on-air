import type { MarkWatchedRequest, MarkWatchedResponse } from "../shared/types";

// 今登録しているリスナーを解除する関数
// なければnull
let stop: (() => void) | null = null;

// 視聴の記録を停止する
export function stopRecordingWatched(): void {
  stop?.();
  stop = null;
}

// 解禁済みの話の再生が開始したら視聴済みとして記録する
// 再生ページを開いただけでは記録しない
export function startRecordingWatched(workId: string, episodeId: string): void {
  stopRecordingWatched();

  // メディアのイベントはbubbleしないがcaptureなら祖先の要素で受信できる
  // videoが再生成されても登録し直さずに済むようにdocumentで受信する
  const controller = new AbortController();
  stop = () => controller.abort();

  const onPlaying = async (ev: Event) => {
    if (!(ev.target instanceof HTMLVideoElement)) return;
    // 判定中に停止したvideoのイベントが遅れて発火した場合を除外する
    if (ev.target.paused) return;

    const request: MarkWatchedRequest = { type: "markWatched", workId, episodeId };
    try {
      const response = await chrome.runtime.sendMessage<
        MarkWatchedRequest,
        MarkWatchedResponse
      >(request);
      // 失敗した場合は次に再生が開始したときに再度記録する
      if (response.ok) controller.abort();
    } catch (error) {
      console.error("[NowOnAir] 視聴済みを記録できませんでした", error);
    }
  };
  document.addEventListener("playing", onPlaying, {
    capture: true,
    signal: controller.signal,
  });
}

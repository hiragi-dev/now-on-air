import { getPlaybackIds } from "../shared/platforms/dmm";
import { readWork } from "../shared/storage";
import { isUnlocked } from "../shared/unlock";

// ブロックする理由
// ブロック画面の文を切り替えるために使用する
export type BlockReason =
  // 解禁されていない話と登録していない話と登録していない作品
  // 区別しても表示は変わらないので1種類にまとめる
  | "notAllowed"
  // 以下は保存データを読み込めず解禁済みか判定できない場合
  | "invalid"
  | "unknownVersion"
  | "readFailed";

export type Judgement =
  | { kind: "allowed" }
  | { kind: "blocked"; reason: BlockReason };

// 再生ページの話を再生できるか判定する
// 判定できない場合はすべてブロックする
export async function judgePlayback(url: URL, now: Date): Promise<Judgement> {
  const ids = getPlaybackIds(url);
  if (ids === null) return { kind: "blocked", reason: "notAllowed" };

  const result = await readWork("dmm", ids.workId);
  switch (result.kind) {
    case "found":
      return isUnlocked(result.work, ids.episodeId, now)
        ? { kind: "allowed" }
        : { kind: "blocked", reason: "notAllowed" };
    case "notRegistered":
      return { kind: "blocked", reason: "notAllowed" };
    case "invalid":
    case "unknownVersion":
    case "readFailed":
      return { kind: "blocked", reason: result.kind };
  }
}

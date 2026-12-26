import { type WatchingAnime, WatchingAnimeV1 } from "./types";

// 作品を1件読み込んだ結果
// 起こりうる結果をそのまま列挙する
export type ReadWorkResult =
  | { kind: "found"; work: WatchingAnime }
  | { kind: "notRegistered" }
  // このコードが対応していない新しいバージョンのデータ
  // 拡張機能を更新すれば読み込める
  | { kind: "unknownVersion"; version: unknown }
  // スキーマに一致しない破損したデータ
  // 再登録が必要
  | { kind: "invalid" }
  // chrome.storageからの読み込みの失敗
  // 例外を投げずに結果の1種類として返す
  | { kind: "readFailed"; message: string };

const WORK_KEY_PREFIX = "work:";

// chrome.storage.localには名前空間がないので
// キーにwork:の接頭辞を付与して作品の格納領域として扱う
// 例：work:dmm:7ah1ifmv7tfqin5tryqyqgsh0
export function workKey(
  platform: WatchingAnime["platform"],
  workId: string,
): string {
  return `${WORK_KEY_PREFIX}${platform}:${workId}`;
}

// 保存されている作品を1件読み込む
// 値はvで振り分けてからスキーマで検証する
export async function readWork(
  platform: WatchingAnime["platform"],
  workId: string,
): Promise<ReadWorkResult> {
  const key = workKey(platform, workId);
  // キーが存在しない場合は空のオブジェクトが返る
  let items: Record<string, unknown>;
  try {
    items = await chrome.storage.local.get(key);
  } catch (error) {
    console.error("[NowOnAir] 作品を読み込めませんでした", error);
    const message = error instanceof Error ? error.message : String(error);
    return { kind: "readFailed", message };
  }
  if (!(key in items)) return { kind: "notRegistered" };
  return parseWork(key, items[key]);
}

// 保存されている値を作品として解釈する
function parseWork(
  key: string,
  value: unknown,
): Extract<ReadWorkResult, { kind: "found" | "unknownVersion" | "invalid" }> {
  const version =
    typeof value === "object" && value !== null && "v" in value
      ? value.v
      : undefined;
  // vが1以上の整数でなければ破損したデータとする
  if (typeof version !== "number" || !Number.isInteger(version) || version < 1) {
    return { kind: "invalid" };
  }
  // このコードが対応している最新のバージョンより新しいデータ
  if (version > 1) return { kind: "unknownVersion", version };

  const parsed = WatchingAnimeV1.safeParse(value);
  if (!parsed.success) return { kind: "invalid" };
  // キーと値のIDが異なる作品は破損したデータとする
  // 値のIDから組み立てたキーで更新や削除をすると別の作品が対象になるため
  if (workKey(parsed.data.platform, parsed.data.workId) !== key) {
    return { kind: "invalid" };
  }
  return { kind: "found", work: parsed.data };
}

// 読み取れない作品
export type UnreadableWork = {
  // 保存されているキー
  key: string;
  // 値が破損していてもキーから取得できる
  workId: string;
  // 作品名だけを読み取れない場合はnull
  title: string | null;
  // unknownVersionは拡張機能を更新すれば読み込める
  reason: "invalid" | "unknownVersion";
};

// 作品をすべて読み込んだ結果
export type ReadAllWorksResult =
  | {
      kind: "loaded";
      works: WatchingAnime[];
      // 破損や新しいバージョンのため読み取れない作品
      // 作品が1件も登録されていない場合と区別するために返す
      unreadable: UnreadableWork[];
    }
  | { kind: "readFailed"; message: string };

// 保存されている作品をすべて読み込む
// 読み取れない作品があっても他の作品は返す
export async function readAllWorks(): Promise<ReadAllWorksResult> {
  let items: Record<string, unknown>;
  try {
    items = await chrome.storage.local.get(null);
  } catch (error) {
    console.error("[NowOnAir] 作品を読み込めませんでした", error);
    const message = error instanceof Error ? error.message : String(error);
    return { kind: "readFailed", message };
  }

  const works: WatchingAnime[] = [];
  const unreadable: UnreadableWork[] = [];
  for (const [key, value] of Object.entries(items)) {
    if (!key.startsWith(WORK_KEY_PREFIX)) continue;
    const result = parseWork(key, value);
    if (result.kind === "found") {
      works.push(result.work);
    } else {
      unreadable.push({
        key,
        workId: getWorkId(key),
        title: getTitle(value),
        reason: result.kind,
      });
    }
  }
  return { kind: "loaded", works, unreadable };
}

// キーから作品のIDを取得する
// 例：work:dmm:7ah1ifmv7tfqin5tryqyqgsh0から7ah1ifmv7tfqin5tryqyqgsh0
function getWorkId(key: string): string {
  return key.split(":").slice(2).join(":");
}

// 読み取れない作品の値から作品名だけを取得する
function getTitle(value: unknown): string | null {
  if (typeof value !== "object" || value === null || !("title" in value)) {
    return null;
  }
  return typeof value.title === "string" && value.title !== ""
    ? value.title
    : null;
}

// 作品を1件更新した結果
export type UpdateWorkResult =
  | { kind: "updated"; work: WatchingAnime }
  // updateがnullを返したので保存しなかった
  | { kind: "unchanged" }
  | { kind: "writeFailed"; message: string }
  | Exclude<ReadWorkResult, { kind: "found" }>;

// 保存されている作品を1件読み込んで更新する
// 視聴の記録と管理ページの編集が同時に実行されると後の保存が先の保存を上書きするので
// 読み込みから保存までをロックして順番に実行する
// ロックはオリジンごとに共有されるので拡張機能のページとサービスワーカーから呼び出す
// content scriptはDMM TVのオリジンで動作するので直接呼び出さない
export async function updateWork(
  platform: WatchingAnime["platform"],
  workId: string,
  update: (work: WatchingAnime) => WatchingAnime | null,
): Promise<UpdateWorkResult> {
  const key = workKey(platform, workId);
  return navigator.locks.request(key, async (): Promise<UpdateWorkResult> => {
    const result = await readWork(platform, workId);
    if (result.kind !== "found") return result;

    const work = update(result.work);
    if (work === null) return { kind: "unchanged" };
    try {
      await chrome.storage.local.set({ [key]: work });
    } catch (error) {
      console.error("[NowOnAir] 作品を保存できませんでした", error);
      const message = error instanceof Error ? error.message : String(error);
      return { kind: "writeFailed", message };
    }
    return { kind: "updated", work };
  });
}

// 作品を1件削除した結果
export type DeleteWorkResult =
  | { kind: "deleted" }
  | { kind: "deleteFailed"; message: string };

// 保存されている作品を視聴の記録も含めて削除する
// 更新中に削除すると更新後の保存で作品が復活するのでupdateWorkと同じロックを使う
export async function deleteWork(key: string): Promise<DeleteWorkResult> {
  return navigator.locks.request(key, async (): Promise<DeleteWorkResult> => {
    try {
      await chrome.storage.local.remove(key);
    } catch (error) {
      console.error("[NowOnAir] 作品を削除できませんでした", error);
      const message = error instanceof Error ? error.message : String(error);
      return { kind: "deleteFailed", message };
    }
    return { kind: "deleted" };
  });
}

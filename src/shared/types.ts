import { z } from "zod";

// サイドパネルとcontent scriptの両方で使用する型

// 保存する各話
// 収集時の型もこのスキーマから生成し形の定義を1か所に限定する
export const SavedEpisode = z.object({
  // 各話のリンクのcontentパラメータ
  id: z.string(),
  // 各話のリンク内の文字列
  label: z.string(),
  // 話数
  number: z.number().int().positive(),
  // 視聴した日時
  // ISO 8601形式で未視聴ならnull
  // DMM TVで解禁済みの話の再生が最初に開始した時点を視聴とする
  watchedAt: z.iso.datetime().nullable(),
  // 各話の画像のURL
  // 取得できなかった話とこの項目の追加前に登録した作品の話には存在しない
  imageUrl: z.string().optional(),
});

// リアタイ化している作品のバージョン1
// 開始日時と間隔と各話の視聴日時から解禁された話を都度計算する
// 計算のルールはunlock.tsに記述する
// ストレージから読み込んだ値をこのスキーマで実行時に検証する
export const WatchingAnimeV1 = z.object({
  v: z.literal(1),
  platform: z.literal("dmm"),
  workId: z.string(),
  title: z.string(),
  // 話数の昇順で保持する
  // 一部のタブだけ登録すると話数が連続しないので話数も保存する
  // 解禁は話数ではなく配列の並び順で計算する
  episodes: z.array(SavedEpisode),
  // ISO 8601形式の日時
  startedAt: z.iso.datetime(),
  // 1話ずつ解禁する間隔
  // ユーザーが分単位で指定できるようにする
  intervalMinutes: z.number().int().positive(),
  // 間隔を変更した時点で最後に解禁していた話とその解禁日時
  // 以降の解禁はこの話を起点に計算する
  // 間隔を変更していない作品には存在しない
  unlockBase: z
    .object({
      // episodesの中での位置
      index: z.number().int().nonnegative(),
      unlockedAt: z.iso.datetime(),
    })
    .optional(),
  // 登録した日時
  // 開始日時は過去や未来も指定できるので別に保存する
  // 追加前に登録した作品を破損として扱わないように省略可能にする
  // 以降の項目も同じ
  registeredAt: z.iso.datetime().optional(),
  // 作品の画像のURL
  // 画像には権利があるので画像自体は保存しない
  imageUrl: z.string().optional(),
});

// 最新のバージョンの型
// バージョンを更新したらここを置換する
export type WatchingAnime = z.infer<typeof WatchingAnimeV1>;

// 録画中に収集した各話の情報
// 保存する各話から視聴の記録を除外した形
// 収集の処理が保存のスキーマの項目を知らずに済むように型で除外する
export type CapturedEpisode = Omit<z.infer<typeof SavedEpisode>, "watchedAt">;

// 録画用のPortを識別する名前
// collector.tsをサイドパネルから読み込むとリスナーが登録されるのでsharedに配置する
export const CAPTURE_PORT_NAME = "capture";

// Portでサイドパネルからcontent scriptに送信するメッセージ
// workIdは収集したリンクが対象作品のものか判定するために使用する
export type SidePanelToContentMessage =
  | { type: "captureStart"; workId: string }
  | { type: "captureEnd" };

// 作品名と作品の画像の問い合わせ
// 返事を待つためPortではなくsendMessageで送信する
export type GetTitleRequest = { type: "getTitle" };
// 取得できなければnull
export type GetTitleResponse = {
  title: string | null;
  imageUrl: string | null;
};

// Portでcontent scriptからサイドパネルに送信するメッセージ
// 新しく収集した各話だけを送信する
export type ContentToSidePanelMessage = {
  type: "diff";
  episodes: CapturedEpisode[];
};

// 視聴済みの記録の依頼
// content scriptからサービスワーカーに送信する
export type MarkWatchedRequest = {
  type: "markWatched";
  workId: string;
  episodeId: string;
};
// 記録済みで変更が不要だった場合もtrue
export type MarkWatchedResponse = { ok: boolean };

import type { WatchingAnime } from "@/shared/types";

// テスト用の補助

// 日本時間の日時を保存データと同じISO 8601形式に変換する
// 例：jst("2026-12-25 00:00")
export function jst(dateTime: string): string {
  return new Date(`${dateTime.replace(" ", "T")}:00+09:00`).toISOString();
}

// 7日間隔の作品を作成する
// watchedAtsの件数だけ話がある
export function createWork(
  title: string,
  startedAt: string,
  watchedAts: (string | null)[],
  overrides: Partial<WatchingAnime> = {},
): WatchingAnime {
  return {
    v: 1,
    platform: "dmm",
    workId: title,
    title,
    episodes: watchedAts.map((watchedAt, i) => ({
      id: `${title}-${i + 1}`,
      label: `第${i + 1}話`,
      number: i + 1,
      watchedAt: watchedAt && jst(watchedAt),
    })),
    startedAt: jst(startedAt),
    intervalMinutes: 7 * 24 * 60,
    ...overrides,
  };
}

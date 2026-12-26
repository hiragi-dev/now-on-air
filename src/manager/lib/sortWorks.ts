import type { WatchingAnime } from "@/shared/types";
import { getWorkStatus } from "./workStatus";

// 作品一覧の並び順
export type SortOrder = "registeredAt" | "title" | "unlock";

// 作品をorderの順に並べる
// 順位が同じ作品は登録日の新しい順に並べる
export function sortWorks(
  works: readonly WatchingAnime[],
  order: SortOrder,
  now: Date,
): WatchingAnime[] {
  const sorted = sortByRegisteredAt(works);
  switch (order) {
    case "registeredAt":
      return sorted;
    case "title":
      return sorted.sort((a, b) => a.title.localeCompare(b.title, "ja"));
    case "unlock":
      return sorted
        .map((work) => ({ work, rank: getUnlockRank(work, now) }))
        .sort((a, b) => compareNumbers(a.rank, b.rank))
        .map(({ work }) => work);
  }
}

// 次の解禁が近いほど小さい値
// 今見られる作品を最初にして次に解禁される話がない作品を最後にする
function getUnlockRank(work: WatchingAnime, now: Date): number {
  const status = getWorkStatus(work, now);
  switch (status.kind) {
    case "watchable":
      return -Infinity;
    case "waiting":
      return status.unlocksAt.getTime();
    case "completed":
    case "noEpisodes":
      return Infinity;
  }
}

// Infinity同士の差はNaNになるので引き算では比較しない
function compareNumbers(a: number, b: number): number {
  if (a === b) return 0;
  return a < b ? -1 : 1;
}

// 登録日の新しい順に並べる
// 登録日を保存する前に登録した作品は最後にする
function sortByRegisteredAt(
  works: readonly WatchingAnime[],
): WatchingAnime[] {
  const toTime = (work: WatchingAnime) =>
    work.registeredAt ? Date.parse(work.registeredAt) : 0;
  return [...works].sort((a, b) => toTime(b) - toTime(a));
}

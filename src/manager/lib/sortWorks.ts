import type { WatchingAnime } from "@/shared/types";

// 登録日の新しい順に並べる
// 登録日を保存する前に登録した作品は最後にする
export function sortByRegisteredAt(
  works: readonly WatchingAnime[],
): WatchingAnime[] {
  const toTime = (work: WatchingAnime) =>
    work.registeredAt ? Date.parse(work.registeredAt) : 0;
  return [...works].sort((a, b) => toTime(b) - toTime(a));
}

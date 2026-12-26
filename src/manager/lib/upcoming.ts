import type { WatchingAnime } from "@/shared/types";
import { listUnlocks } from "@/shared/unlock";
import { diffDays } from "./date";

// これから解禁されることが確定している話
export type UpcomingEpisode = {
  work: WatchingAnime;
  episode: WatchingAnime["episodes"][number];
  unlocksAt: Date;
};

// 作品の次に解禁される話を取得する
// 未視聴の話が残っている作品は次の解禁が確定しないのでnull
export function getUpcoming(
  work: WatchingAnime,
  now: Date,
): UpcomingEpisode | null {
  const last = listUnlocks(work, now).at(-1);
  if (!last || last.unlocksAt.getTime() <= now.getTime()) return null;
  return {
    work,
    episode: work.episodes[last.index],
    unlocksAt: last.unlocksAt,
  };
}

// これから解禁される話を解禁が近い順に列挙する
export function listUpcoming(
  works: readonly WatchingAnime[],
  now: Date,
): UpcomingEpisode[] {
  return works
    .map((work) => getUpcoming(work, now))
    .filter((upcoming) => upcoming !== null)
    .sort((a, b) => a.unlocksAt.getTime() - b.unlocksAt.getTime());
}

// 今日これからと明日解禁される話を列挙する
export function listTodayAndTomorrow(
  works: readonly WatchingAnime[],
  now: Date,
): UpcomingEpisode[] {
  return listUpcoming(works, now).filter(
    ({ unlocksAt }) => diffDays(now, unlocksAt) <= 1,
  );
}

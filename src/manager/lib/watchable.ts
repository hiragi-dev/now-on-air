import type { WatchingAnime } from "@/shared/types";
import { listUnlocks } from "@/shared/unlock";

// 解禁済みで未視聴の話
export type WatchableEpisode = {
  work: WatchingAnime;
  episode: WatchingAnime["episodes"][number];
  unlockedAt: Date;
};

// 作品の解禁済みで未視聴の話を取得する
// 前の話が未視聴の間は次の話を解禁しないので1作品から多くても1話になる
// なければnull
export function getWatchable(
  work: WatchingAnime,
  now: Date,
): WatchableEpisode | null {
  const last = listUnlocks(work, now).at(-1);
  if (!last || last.unlocksAt.getTime() > now.getTime()) return null;
  const episode = work.episodes[last.index];
  if (episode.watchedAt !== null) return null;
  return { work, episode, unlockedAt: last.unlocksAt };
}

// 今見られる未視聴の話を解禁されたのが新しい順に列挙する
export function listWatchable(
  works: readonly WatchingAnime[],
  now: Date,
): WatchableEpisode[] {
  return works
    .map((work) => getWatchable(work, now))
    .filter((watchable) => watchable !== null)
    .sort((a, b) => b.unlockedAt.getTime() - a.unlockedAt.getTime());
}

import type { WatchingAnime } from "./types";
import { isUnlocked } from "./unlock";

// 話を視聴済みにした作品を返す
// 変更が不要ならnull
export function markWatched(
  work: WatchingAnime,
  episodeId: string,
  now: Date,
): WatchingAnime | null {
  // 登録していない話もここで除外される
  if (!isUnlocked(work, episodeId, now)) return null;

  const episode = work.episodes.find(({ id }) => id === episodeId);
  // 次の話の解禁は最初に視聴した日時から計算するので上書きしない
  if (!episode || episode.watchedAt !== null) return null;

  return {
    ...work,
    episodes: work.episodes.map((e) =>
      e.id === episodeId ? { ...e, watchedAt: now.toISOString() } : e,
    ),
  };
}

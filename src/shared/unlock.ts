import type { WatchingAnime } from "./types";

// 解禁の計算
// 1話目は開始日時に解禁する
// 2話目以降は前の話の解禁から間隔ごとに来る時刻のうち
// 前の話を視聴した後の最初の時刻に解禁する
//
// 視聴日時と開始日時を後から変更すると以降の解禁日時もすべて変わる
// 解禁済みの話が再度ブロックされるのでどちらも一度保存したら変更しない

// 解禁の計算に使用する項目
type UnlockSource = Pick<
  WatchingAnime,
  "episodes" | "startedAt" | "intervalMinutes" | "unlockBase"
>;

// 解禁日時が確定している話
export type Unlock = {
  // episodesの中での位置
  index: number;
  unlocksAt: Date;
};

// 前の話の解禁日時と視聴日時から次の話の解禁日時を計算する
function nextUnlockTime(
  previousUnlock: number,
  watchedAt: number,
  intervalMs: number,
): number {
  // 解禁の時刻ちょうどに視聴した場合はその時刻を含めず次の時刻にする
  const passed = Math.floor((watchedAt - previousUnlock) / intervalMs);
  // 端末の時計の変更で視聴日時が解禁日時より前になっても1回分は間隔を空ける
  return previousUnlock + Math.max(passed + 1, 1) * intervalMs;
}

// 起点の話から順に解禁日時が確定している話を列挙する
// 未来の日時は最後の1件だけに含まれる
// 前の話が未視聴の話は解禁日時が確定しないので含まない
// 起点より前の話は解禁済みだが解禁日時を保存していないので含まない
export function listUnlocks(work: UnlockSource, now: Date): Unlock[] {
  const intervalMs = work.intervalMinutes * 60 * 1000;
  const unlocks: Unlock[] = [];
  let index = work.unlockBase?.index ?? 0;
  let time = Date.parse(work.unlockBase?.unlockedAt ?? work.startedAt);

  while (index < work.episodes.length) {
    unlocks.push({ index, unlocksAt: new Date(time) });
    const { watchedAt } = work.episodes[index];
    if (time > now.getTime() || watchedAt === null) break;
    time = nextUnlockTime(time, Date.parse(watchedAt), intervalMs);
    index += 1;
  }
  return unlocks;
}

// 解禁済みの話の数
// 解禁は並び順に進むので先頭からこの数だけが解禁済みになる
export function countUnlocked(work: UnlockSource, now: Date): number {
  const last = listUnlocks(work, now).at(-1);
  if (!last) return Math.min(work.unlockBase?.index ?? 0, work.episodes.length);
  return last.unlocksAt.getTime() <= now.getTime() ? last.index + 1 : last.index;
}

// 解禁済みの話ならtrueを返す
// 登録していない話はfalse
export function isUnlocked(
  work: UnlockSource,
  episodeId: string,
  now: Date,
): boolean {
  const index = work.episodes.findIndex((episode) => episode.id === episodeId);
  return index !== -1 && index < countUnlocked(work, now);
}

// 間隔を変更した作品を返す
// 変更前の間隔で最後に解禁した話を起点として保存する
// 保存しないと変更後の間隔で最初から計算し直され
// 解禁済みの話がブロックされるため
export function changeInterval<T extends UnlockSource>(
  work: T,
  intervalMinutes: number,
  now: Date,
): T {
  const last = listUnlocks(work, now)
    .filter((unlock) => unlock.unlocksAt.getTime() <= now.getTime())
    .at(-1);
  // まだ1話も解禁していなければ開始日時を起点にする
  if (!last) return { ...work, intervalMinutes };
  return {
    ...work,
    intervalMinutes,
    unlockBase: {
      index: last.index,
      unlockedAt: last.unlocksAt.toISOString(),
    },
  };
}

import type { WatchingAnime } from "@/shared/types";
import { diffDays, formatTime } from "./date";
import { getUpcoming } from "./upcoming";
import { getWatchable } from "./watchable";

// 作品の今の状態
export type WorkStatus =
  // 登録された話が0件
  // 視聴を終えたわけではないのでcompletedと区別する
  | { kind: "noEpisodes" }
  // 解禁済みで未視聴の話がある
  | { kind: "watchable" }
  // 次の話の解禁を待っている
  | { kind: "waiting"; unlocksAt: Date }
  // 最後の話まで視聴した
  | { kind: "completed" };

export function getWorkStatus(work: WatchingAnime, now: Date): WorkStatus {
  if (work.episodes.length === 0) return { kind: "noEpisodes" };
  if (getWatchable(work, now)) return { kind: "watchable" };
  const upcoming = getUpcoming(work, now);
  if (upcoming) return { kind: "waiting", unlocksAt: upcoming.unlocksAt };
  return { kind: "completed" };
}

export function formatWorkStatus(status: WorkStatus, now: Date): string {
  switch (status.kind) {
    case "noEpisodes":
      return "登録された話がありません";
    case "watchable":
      return "今見られます";
    case "waiting": {
      const days = diffDays(now, status.unlocksAt);
      return days === 0
        ? `今日 ${formatTime(status.unlocksAt)}`
        : `あと${days}日`;
    }
    case "completed":
      return "視聴完了";
  }
}

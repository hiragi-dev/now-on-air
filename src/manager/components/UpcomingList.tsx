import { formatUnlockTime } from "../lib/date";
import type { UpcomingEpisode } from "../lib/upcoming";
import { WorkImage } from "./WorkImage";

// これから解禁される話の一覧
// 話の名前から先の展開が判明することがあるので話数だけを表示する
// まだ見られないのでリンクは表示しない
export function UpcomingList({
  upcomings,
  now,
  emptyMessage,
}: {
  upcomings: readonly UpcomingEpisode[];
  now: Date;
  emptyMessage: string;
}) {
  if (upcomings.length === 0) {
    return <p className="text-muted-foreground">{emptyMessage}</p>;
  }
  return (
    <ul className="flex flex-col gap-4">
      {upcomings.map(({ work, episode, unlocksAt }) => (
        <li key={work.workId} className="flex items-center gap-4">
          <WorkImage src={work.imageUrl} />
          <div className="flex min-w-0 grow flex-col gap-1">
            <p className="font-semibold">{work.title}</p>
            <p>第{episode.number}話</p>
          </div>
          <p>{formatUnlockTime(unlocksAt, now)}</p>
        </li>
      ))}
    </ul>
  );
}

import { buttonVariants } from "@/components/ui/button";
import { createPlaybackUrl } from "@/shared/platforms/dmm";
import type { WatchingAnime } from "@/shared/types";
import { ReadFailedMessage, RegisterGuide } from "../components/Messages";
import { UpcomingList } from "../components/UpcomingList";
import { WorkImage } from "../components/WorkImage";
import { useAllWorks } from "../hooks/useAllWorks";
import { useNow } from "../hooks/useNow";
import { listTodayAndTomorrow } from "../lib/upcoming";
import { listWatchable } from "../lib/watchable";

// 今見られる未視聴の話の一覧
function WatchableSection({
  works,
  now,
}: {
  works: readonly WatchingAnime[];
  now: Date;
}) {
  const watchables = listWatchable(works, now);
  return (
    <section className="flex flex-col gap-2">
      <h2 className="font-semibold">今見られる話</h2>
      {watchables.length === 0 && (
        <p className="text-muted-foreground">今見られる話はありません</p>
      )}
      <ul className="flex flex-col gap-4">
        {watchables.map(({ work, episode }) => (
          <li key={work.workId} className="flex items-center gap-4">
            <WorkImage src={work.imageUrl} />
            <div className="flex min-w-0 grow flex-col gap-1">
              <p className="font-semibold">{work.title}</p>
              <p>{episode.label}</p>
            </div>
            {/* ダッシュボードを残して続けて別の作品を選べるように新しいタブで開く */}
            <a
              className={buttonVariants()}
              href={createPlaybackUrl(work.workId, episode.id)}
              target="_blank"
              rel="noreferrer"
            >
              DMM TVで見る
            </a>
          </li>
        ))}
      </ul>
    </section>
  );
}

// 今日これからと明日解禁される話の一覧
function UpcomingSection({
  works,
  now,
}: {
  works: readonly WatchingAnime[];
  now: Date;
}) {
  return (
    <section className="flex flex-col gap-2">
      <h2 className="font-semibold">今日と明日の予定</h2>
      <UpcomingList
        upcomings={listTodayAndTomorrow(works, now)}
        now={now}
        emptyMessage="今日と明日の予定はありません"
      />
    </section>
  );
}

export function Dashboard() {
  const result = useAllWorks();
  const now = useNow();

  if (result === null) return <p>読み込み中…</p>;
  if (result.kind === "readFailed") {
    return <ReadFailedMessage message={result.message} />;
  }
  if (result.works.length === 0 && result.unreadableKeys.length === 0) {
    return <RegisterGuide />;
  }
  return (
    <div className="flex flex-col gap-8">
      <WatchableSection works={result.works} now={now} />
      <UpcomingSection works={result.works} now={now} />
    </div>
  );
}

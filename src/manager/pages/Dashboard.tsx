import { useState } from "react";
import { buttonVariants } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { createPlaybackUrl } from "@/shared/platforms/dmm";
import type { WatchingAnime } from "@/shared/types";
import { ReadFailedMessage, RegisterGuide } from "../components/Messages";
import { UpcomingList } from "../components/UpcomingList";
import { WorkImage } from "../components/WorkImage";
import { useAllWorks } from "../hooks/useAllWorks";
import { useNow } from "../hooks/useNow";
import { listByWeekday, listTodayAndTomorrow } from "../lib/upcoming";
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

// 月曜日から日曜日の順に並べる
// valueはDateのgetDayの値
const WEEKDAYS = [
  { value: 1, label: "月" },
  { value: 2, label: "火" },
  { value: 3, label: "水" },
  { value: 4, label: "木" },
  { value: 5, label: "金" },
  { value: 6, label: "土" },
  { value: 0, label: "日" },
];

// これから7日以内に解禁される話の曜日ごとの一覧
function WeekdaySection({
  works,
  now,
}: {
  works: readonly WatchingAnime[];
  now: Date;
}) {
  // 選択するまではnullで今日の曜日を表示する
  // 開いたまま日付が変わった場合も今日の曜日になる
  const [selected, setSelected] = useState<number | null>(null);

  return (
    <section className="flex flex-col gap-2">
      <h2 className="font-semibold">曜日ごとの予定</h2>
      <Tabs
        value={selected ?? now.getDay()}
        onValueChange={(value: number) => setSelected(value)}
      >
        <TabsList>
          {WEEKDAYS.map(({ value, label }) => (
            <TabsTrigger key={value} value={value}>
              {label}
            </TabsTrigger>
          ))}
        </TabsList>
        {WEEKDAYS.map(({ value }) => (
          <TabsContent key={value} value={value}>
            <UpcomingList
              upcomings={listByWeekday(works, now, value)}
              now={now}
              emptyMessage="この曜日の予定はありません"
            />
          </TabsContent>
        ))}
      </Tabs>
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
      <WeekdaySection works={result.works} now={now} />
    </div>
  );
}

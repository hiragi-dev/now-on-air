import { Link } from "@tanstack/react-router";
import { buttonVariants } from "@/components/ui/button";
import { createPlaybackUrl } from "@/shared/platforms/dmm";
import type { WatchingAnime } from "@/shared/types";
import { countUnlocked } from "@/shared/unlock";
import { EditWorkButton } from "../components/EditWorkButton";
import { ReadFailedMessage } from "../components/Messages";
import { WorkImage } from "../components/WorkImage";
import { useNow } from "../hooks/useNow";
import { useWork } from "../hooks/useWork";

// 解禁済みの話の一覧
// 解禁されていない話は存在や残りの話数も表示しない
function UnlockedEpisodes({ work, now }: { work: WatchingAnime; now: Date }) {
  if (work.episodes.length === 0) return <p>登録された話がありません</p>;

  const episodes = work.episodes.slice(0, countUnlocked(work, now));
  if (episodes.length === 0) return <p>まだ解禁された話はありません</p>;
  return (
    <ul className="flex flex-col gap-4">
      {episodes.map((episode) => (
        <li key={episode.id} className="flex items-center gap-4">
          <WorkImage src={episode.imageUrl} />
          <p className="min-w-0 grow">{episode.label}</p>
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
  );
}

// 作品の詳細
export function WorkDetail({
  platform,
  workId,
}: {
  platform: string;
  workId: string;
}) {
  const result = useWork(platform, workId);
  const now = useNow();

  if (result === null) return <p>読み込み中…</p>;
  switch (result.kind) {
    case "found":
      return (
        <div className="flex flex-col gap-4">
          <div className="flex items-center gap-4">
            <h2 className="min-w-0 grow font-semibold">{result.work.title}</h2>
            <EditWorkButton work={result.work} />
          </div>
          <UnlockedEpisodes work={result.work} now={now} />
        </div>
      );
    case "notRegistered":
      return <p>この作品は登録されていません</p>;
    case "invalid":
      return (
        <div className="flex flex-col items-start gap-2">
          <p>データが破損していて、この作品を読み取れません</p>
          <p className="text-muted-foreground">
            作品一覧からこの作品を削除して、DMM TVの一覧ページから登録し直してください。
          </p>
          <Link className={buttonVariants()} to="/works">
            作品一覧を開く
          </Link>
        </div>
      );
    case "unknownVersion":
      return (
        <div className="flex flex-col gap-2">
          <p>新しいバージョンのNowOnAirで保存された作品です</p>
          <p className="text-muted-foreground">
            拡張機能を最新のバージョンに更新してください。
          </p>
        </div>
      );
    case "readFailed":
      return <ReadFailedMessage message={result.message} />;
  }
}

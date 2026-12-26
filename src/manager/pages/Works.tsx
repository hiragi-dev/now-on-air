import { Link } from "@tanstack/react-router";
import { useState } from "react";
import { Input } from "@/components/ui/input";
import { workKey } from "@/shared/storage";
import { DeleteWorkButton } from "../components/DeleteWorkButton";
import { ReadFailedMessage, RegisterGuide } from "../components/Messages";
import { UnreadableWorks } from "../components/UnreadableWorks";
import { WorkImage } from "../components/WorkImage";
import { useAllWorks } from "../hooks/useAllWorks";
import { useNow } from "../hooks/useNow";
import { searchWorks } from "../lib/searchWorks";
import { sortByRegisteredAt } from "../lib/sortWorks";
import { formatWorkStatus, getWorkStatus } from "../lib/workStatus";

// 登録済みの作品の一覧
export function Works() {
  const result = useAllWorks();
  const now = useNow();
  const [query, setQuery] = useState("");

  if (result === null) return <p>読み込み中…</p>;
  if (result.kind === "readFailed") {
    return <ReadFailedMessage message={result.message} />;
  }
  if (result.works.length === 0 && result.unreadable.length === 0) {
    return <RegisterGuide />;
  }

  const works = sortByRegisteredAt(searchWorks(result.works, query));
  return (
    <div className="flex flex-col gap-4">
      <UnreadableWorks works={result.unreadable} />
      {result.works.length > 0 && (
        <Input
          type="search"
          aria-label="作品名で検索"
          placeholder="作品名で検索"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
        />
      )}
      {result.works.length > 0 && works.length === 0 && (
        <p>「{query.trim()}」に合う作品はありません</p>
      )}
      <ul className="flex flex-col gap-4">
        {works.map((work) => (
          <li
            key={workKey(work.platform, work.workId)}
            className="flex items-center gap-4"
          >
            <Link
              className="flex min-w-0 grow items-center gap-4"
              to="/works/$platform/$workId"
              params={{ platform: work.platform, workId: work.workId }}
            >
              <WorkImage src={work.imageUrl} />
              <span className="min-w-0 grow font-semibold">{work.title}</span>
              <span>{formatWorkStatus(getWorkStatus(work, now), now)}</span>
            </Link>
            <DeleteWorkButton
              storageKey={workKey(work.platform, work.workId)}
              name={`「${work.title}」`}
            />
          </li>
        ))}
      </ul>
    </div>
  );
}

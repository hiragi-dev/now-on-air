import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import type { UnreadableWork } from "@/shared/storage";
import { DeleteWorkButton } from "./DeleteWorkButton";

// 読み取れない作品のお知らせ
// 原因ごとに対処の方法が異なるので分けて表示する
export function UnreadableWorks({
  works,
}: {
  works: readonly UnreadableWork[];
}) {
  const invalid = works.filter((work) => work.reason === "invalid");
  const newer = works.filter((work) => work.reason === "unknownVersion");
  return (
    <>
      {invalid.length > 0 && (
        <Alert>
          <AlertTitle>
            データが破損していて読み取れない作品があります
          </AlertTitle>
          <AlertDescription>
            <p>削除すると、DMM TVの一覧ページから登録し直せます。</p>
            <ul className="flex flex-col gap-2">
              {invalid.map((work) => (
                <li key={work.key} className="flex items-center gap-4">
                  <UnreadableWorkName work={work} />
                  <DeleteWorkButton
                    storageKey={work.key}
                    name={
                      work.title === null
                        ? `作品（ID：${work.workId}）`
                        : `「${work.title}」`
                    }
                  />
                </li>
              ))}
            </ul>
          </AlertDescription>
        </Alert>
      )}
      {newer.length > 0 && (
        <Alert>
          <AlertTitle>
            新しいバージョンのNowOnAirで保存された作品があります
          </AlertTitle>
          <AlertDescription>
            <p>拡張機能を最新のバージョンに更新してください。</p>
            <ul className="flex flex-col gap-2">
              {newer.map((work) => (
                <li key={work.key}>
                  <UnreadableWorkName work={work} />
                </li>
              ))}
            </ul>
          </AlertDescription>
        </Alert>
      )}
    </>
  );
}

function UnreadableWorkName({ work }: { work: UnreadableWork }) {
  return (
    <span className="min-w-0 grow break-all">
      {work.title ?? `作品名を読み取れません（ID：${work.workId}）`}
    </span>
  );
}

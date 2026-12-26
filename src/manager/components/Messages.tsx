import { buttonVariants } from "@/components/ui/button";

// 作品が1件も登録されていない場合の案内
// 管理ページでは登録できないので登録の手順を表示する
export function RegisterGuide() {
  return (
    <div className="flex flex-col items-start gap-2">
      <p>まだ作品が登録されていません</p>
      <p className="text-muted-foreground">
        DMM TVで作品の一覧ページを開き、サイドパネルから登録してください。サイドパネルは、ツールバーのNowOnAirのアイコンを押すと開きます。
      </p>
      <a
        className={buttonVariants()}
        href="https://tv.dmm.com/vod/"
        target="_blank"
        rel="noreferrer"
      >
        DMM TVを開く
      </a>
    </div>
  );
}

// 保存データの読み込みに失敗した場合の案内
export function ReadFailedMessage({ message }: { message: string }) {
  return (
    <div className="flex flex-col gap-2">
      <p>作品のデータを読み込めませんでした</p>
      <p className="text-muted-foreground">ページを再読み込みしてください。</p>
      <p className="text-muted-foreground">エラー内容：{message}</p>
    </div>
  );
}

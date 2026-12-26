import { useState } from "react";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { deleteWork } from "@/shared/storage";

// 作品を削除するボタン
// 視聴の記録も失われるので確認してから削除する
// nameは確認の文に表示する作品名
export function DeleteWorkButton({
  storageKey,
  name,
}: {
  storageKey: string;
  name: string;
}) {
  const [open, setOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [failed, setFailed] = useState(false);

  const handleOpenChange = (nextOpen: boolean) => {
    // 削除の結果を表示するため完了するまで閉じない
    if (deleting) return;
    if (nextOpen) setFailed(false);
    setOpen(nextOpen);
  };

  const handleDelete = async () => {
    setDeleting(true);
    setFailed(false);
    const result = await deleteWork(storageKey);
    setDeleting(false);
    if (result.kind === "deleted") setOpen(false);
    else setFailed(true);
  };

  return (
    <AlertDialog open={open} onOpenChange={handleOpenChange}>
      <AlertDialogTrigger
        render={<Button variant="outline" aria-label={`${name}を削除`} />}
      >
        削除
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{name}を削除しますか？</AlertDialogTitle>
          <AlertDialogDescription>
            視聴の記録も消え、元に戻せません。
          </AlertDialogDescription>
        </AlertDialogHeader>
        {failed && (
          <p role="alert" className="text-destructive">
            削除できませんでした。作品は残っています。もう一度お試しください。
          </p>
        )}
        <AlertDialogFooter>
          <AlertDialogCancel disabled={deleting}>キャンセル</AlertDialogCancel>
          <AlertDialogAction
            variant="destructive"
            disabled={deleting}
            onClick={handleDelete}
          >
            削除する
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}

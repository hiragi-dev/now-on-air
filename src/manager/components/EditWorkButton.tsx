import { type FormEvent, useState } from "react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { updateWork } from "@/shared/storage";
import type { WatchingAnime } from "@/shared/types";
import {
  INVALID_DAYS_MESSAGE,
  isValidDays,
  isValidTitle,
  MAX_INTERVAL_DAYS,
} from "@/shared/workInput";
import { editWork, toWorkInput } from "../lib/editWork";

// 作品名と間隔を編集するボタン
export function EditWorkButton({ work }: { work: WatchingAnime }) {
  const [open, setOpen] = useState(false);
  // 編集を始めた時点の値
  // 変更された項目を保存するときに判定するために保持する
  const [initial, setInitial] = useState(() => toWorkInput(work));
  const [input, setInput] = useState(initial);
  const [saving, setSaving] = useState(false);
  const [failed, setFailed] = useState(false);

  const validTitle = isValidTitle(input.title);
  const validDays = isValidDays(input.intervalDays);

  const handleOpenChange = (nextOpen: boolean) => {
    // 保存の結果を表示するため完了するまで閉じない
    if (saving) return;
    // 前回の入力を残さず今の値から編集を始める
    if (nextOpen) {
      setInitial(toWorkInput(work));
      setInput(toWorkInput(work));
      setFailed(false);
    }
    setOpen(nextOpen);
  };

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    if (!validTitle || !validDays || saving) return;
    setSaving(true);
    setFailed(false);
    // 開いている間に視聴が記録されることがあるので
    // 表示中のworkではなく保存する時点のデータに反映する
    const result = await updateWork(work.platform, work.workId, (latest) =>
      editWork(latest, initial, input, new Date()),
    );
    setSaving(false);
    if (result.kind === "updated" || result.kind === "unchanged") {
      setOpen(false);
    } else {
      setFailed(true);
    }
  };

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogTrigger render={<Button variant="outline" />}>編集</DialogTrigger>
      <DialogContent showCloseButton={false}>
        <form className="flex flex-col gap-4" onSubmit={handleSubmit}>
          <DialogHeader>
            <DialogTitle>作品の編集</DialogTitle>
          </DialogHeader>
          <div className="flex flex-col gap-2">
            <Label htmlFor="title">作品名</Label>
            <Input
              id="title"
              value={input.title}
              onChange={(event) =>
                setInput({ ...input, title: event.target.value })
              }
            />
            {!validTitle && (
              <p className="text-destructive">作品名を入力してください</p>
            )}
          </div>
          <div className="flex flex-col gap-2">
            <Label htmlFor="intervalDays">間隔の日数</Label>
            <Input
              id="intervalDays"
              type="number"
              min={1}
              max={MAX_INTERVAL_DAYS}
              step={1}
              value={input.intervalDays}
              onChange={(event) =>
                setInput({ ...input, intervalDays: event.target.value })
              }
            />
            {!validDays && (
              <p className="text-destructive">{INVALID_DAYS_MESSAGE}</p>
            )}
          </div>
          {failed && (
            <p role="alert" className="text-destructive">
              保存できませんでした。もう一度お試しください。
            </p>
          )}
          <DialogFooter>
            <DialogClose
              disabled={saving}
              render={<Button type="button" variant="outline" />}
            >
              キャンセル
            </DialogClose>
            <Button
              type="submit"
              disabled={!validTitle || !validDays || saving}
            >
              保存
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

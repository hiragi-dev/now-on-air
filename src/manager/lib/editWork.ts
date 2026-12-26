import type { WatchingAnime } from "@/shared/types";
import { changeInterval } from "@/shared/unlock";

const MINUTES_PER_DAY = 24 * 60;

// 編集できる項目の入力値
export type WorkInput = {
  title: string;
  intervalDays: string;
};

export function toWorkInput(work: WatchingAnime): WorkInput {
  return {
    title: work.title,
    intervalDays: String(work.intervalMinutes / MINUTES_PER_DAY),
  };
}

// 編集を始めた時点のinitialから変更された項目だけを反映した作品を返す
// 変更していない項目と視聴の記録などの編集できない項目はworkの値を維持する
// 編集中に別のタブで保存された値を古い値に戻さないため
// 変更がなければnull
export function editWork(
  work: WatchingAnime,
  initial: WorkInput,
  input: WorkInput,
  now: Date,
): WatchingAnime | null {
  let edited = work;

  const title = input.title.trim();
  if (title !== initial.title && title !== work.title) {
    edited = { ...edited, title };
  }

  const intervalMinutes = Number(input.intervalDays) * MINUTES_PER_DAY;
  // 間隔が同じ場合に起点を保存し直すと作品名だけの変更で解禁の起点が変わる
  if (
    input.intervalDays !== initial.intervalDays &&
    intervalMinutes !== work.intervalMinutes
  ) {
    edited = changeInterval(edited, intervalMinutes, now);
  }

  return edited === work ? null : edited;
}

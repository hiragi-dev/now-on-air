import { describe, expect, it } from "vitest";
import type { WatchingAnime } from "@/shared/types";
import { countUnlocked, listUnlocks } from "@/shared/unlock";
import { editWork, toWorkInput, type WorkInput } from "./editWork";
import { createWork, jst } from "./testWorks";

describe("editWork", () => {
  const edit = (work: WatchingAnime, changes: Partial<WorkInput>, now: Date) => {
    const initial = toWorkInput(work);
    return editWork(work, initial, { ...initial, ...changes }, now);
  };

  const now = new Date(jst("2026-12-27 20:00"));
  // 2話が2026年12月25日に解禁されて視聴済み
  const work = createWork("とらドラ!", "2026-12-18 00:00", [
    "2026-12-18 20:00",
    "2026-12-25 20:00",
    null,
  ]);

  it("作品名だけを変えると他の項目は変わらない", () => {
    // 間隔を変更したことがある作品の起点も維持する
    const changed = {
      ...work,
      unlockBase: { index: 1, unlockedAt: jst("2026-12-25 00:00") },
    };
    expect(edit(changed, { title: " 新しい名前 " }, now)).toEqual({
      ...changed,
      title: "新しい名前",
    });
  });

  it("間隔を変えると次の解禁日時が変わり解禁済みの話は見られるままになる", () => {
    const edited = edit(work, { intervalDays: "14" }, now);
    if (!edited) throw new Error("変更されていません");
    expect(countUnlocked(edited, now)).toBe(2);
    expect(listUnlocks(edited, now).at(-1)?.unlocksAt.toISOString()).toBe(
      jst("2027-01-08 00:00"),
    );
    expect(edited.episodes).toEqual(work.episodes);
  });

  it("変更がなければnullを返す", () => {
    expect(edit(work, {}, now)).toBeNull();
  });

  it("編集中に別のタブで保存された値を古い値に戻さない", () => {
    const initial = toWorkInput(work);
    const latest = edit(work, { intervalDays: "14" }, now);
    if (!latest) throw new Error("変更されていません");
    const input = { ...initial, title: "新しい名前" };
    expect(editWork(latest, initial, input, now)).toEqual({
      ...latest,
      title: "新しい名前",
    });
  });
});

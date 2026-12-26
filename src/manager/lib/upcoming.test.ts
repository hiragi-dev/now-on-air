import { describe, expect, it } from "vitest";
import type { WatchingAnime } from "@/shared/types";
import { formatUnlockTime } from "./date";
import { createWork, jst } from "./testWorks";
import { listTodayAndTomorrow } from "./upcoming";

function list(works: WatchingAnime[], now: string) {
  const date = new Date(jst(now));
  return listTodayAndTomorrow(works, date).map(
    ({ work, episode, unlocksAt }) =>
      `${work.title} 第${episode.number}話 ${formatUnlockTime(unlocksAt, date)}`,
  );
}

describe("listTodayAndTomorrow", () => {
  // 毎週水曜日の0:00に解禁され3話が2026年12月23日に解禁されている
  const createB = (watchedAt: string | null) =>
    createWork("作品B", "2026-12-09 00:00", [
      "2026-12-10 20:00",
      "2026-12-17 20:00",
      watchedAt,
      null,
      null,
    ]);

  it("未視聴の話が残っている作品の次の話は含まない", () => {
    expect(list([createB(null)], "2026-12-29 21:00")).toEqual([]);
  });

  it("前の話を見ると明日の予定に含む", () => {
    expect(list([createB("2026-12-29 20:00")], "2026-12-29 21:00")).toEqual([
      "作品B 第4話 明日 0:00",
    ]);
  });

  it("今日これから解禁される話を解禁が近い順に含む", () => {
    const d = createWork("作品D", "2026-12-22 23:00", ["2026-12-23 20:00", null]);
    const e = createWork("作品E", "2026-12-22 22:00", ["2026-12-23 20:00", null]);
    expect(list([d, e], "2026-12-29 20:00")).toEqual([
      "作品E 第2話 今日 22:00",
      "作品D 第2話 今日 23:00",
    ]);
    // 解禁の時刻を過ぎると含まない
    expect(list([d, e], "2026-12-29 23:00")).toEqual([]);
  });

  it("開始日時が明日の作品は最初の話を含む", () => {
    const work = createWork("作品F", "2026-12-30 09:05", [null, null]);
    expect(list([work], "2026-12-29 20:00")).toEqual(["作品F 第1話 明日 9:05"]);
  });

  it("あさって解禁される話は含まない", () => {
    const work = createWork("作品G", "2026-12-31 00:00", [null]);
    expect(list([work], "2026-12-29 23:59")).toEqual([]);
  });
});

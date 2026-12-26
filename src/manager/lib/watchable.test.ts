import { describe, expect, it } from "vitest";
import type { WatchingAnime } from "@/shared/types";
import { createWork, jst } from "./testWorks";
import { listWatchable } from "./watchable";

function list(works: WatchingAnime[], now: string) {
  return listWatchable(works, new Date(jst(now))).map(
    ({ work, episode }) => `${work.title} ${episode.label}`,
  );
}

describe("listWatchable", () => {
  it("解禁されたのが新しい順に並べる", () => {
    // 2026年12月25日の金曜日に作品Aの5話が解禁される
    const a = createWork("作品A", "2026-11-27 00:00", [
      "2026-11-28 20:00",
      "2026-12-05 20:00",
      "2026-12-12 20:00",
      "2026-12-19 20:00",
      null,
      null,
    ]);
    // 2026年12月23日の水曜日に作品Bの3話が解禁される
    const b = createWork("作品B", "2026-12-09 00:00", [
      "2026-12-10 20:00",
      "2026-12-17 20:00",
      null,
      null,
    ]);
    expect(list([b, a], "2026-12-25 20:00")).toEqual([
      "作品A 第5話",
      "作品B 第3話",
    ]);
  });

  it("解禁されていない話と視聴済みの話は含まない", () => {
    const future = createWork("開始前", "2026-12-26 00:00", [null]);
    const waiting = createWork("解禁待ち", "2026-12-25 00:00", [
      "2026-12-25 10:00",
      null,
    ]);
    const completed = createWork("視聴完了", "2026-12-25 00:00", [
      "2026-12-25 10:00",
    ]);
    const empty = createWork("0話", "2026-12-25 00:00", []);
    expect(list([future, waiting, completed, empty], "2026-12-25 20:00")).toEqual(
      [],
    );
  });
});

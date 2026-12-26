import { describe, expect, it } from "vitest";
import { sortByRegisteredAt } from "./sortWorks";
import { createWork, jst } from "./testWorks";
import { formatWorkStatus, getWorkStatus } from "./workStatus";

describe("getWorkStatus", () => {
  function status(startedAt: string, watchedAts: (string | null)[]) {
    const now = new Date(jst("2026-12-27 22:00"));
    return formatWorkStatus(
      getWorkStatus(createWork("作品", startedAt, watchedAts), now),
      now,
    );
  }

  it("解禁済みで未視聴の話があれば今見られる", () => {
    expect(status("2026-12-25 00:00", [null, null])).toBe("今見られます");
  });

  it("今日これから解禁されるなら時刻を表示する", () => {
    expect(status("2026-12-20 23:00", ["2026-12-21 20:00", null])).toBe(
      "今日 23:00",
    );
  });

  it("明日以降に解禁されるなら日付の差を表示する", () => {
    // 24時間未満でも日付が変わればあと1日になる
    expect(status("2026-12-28 00:00", [null])).toBe("あと1日");
    expect(status("2026-12-30 00:00", [null])).toBe("あと3日");
    expect(status("2027-01-01 23:00", [null])).toBe("あと5日");
  });

  it("最後の話まで視聴していれば視聴完了になる", () => {
    expect(status("2026-12-25 00:00", ["2026-12-25 20:00"])).toBe("視聴完了");
  });

  it("登録された話が0件なら視聴完了と区別する", () => {
    expect(status("2026-12-25 00:00", [])).toBe("登録された話がありません");
  });
});

describe("sortByRegisteredAt", () => {
  it("登録日の新しい順に並べて登録日のない作品を最後にする", () => {
    const create = (title: string, registeredAt?: string) =>
      createWork(title, "2026-12-25 00:00", [null], {
        registeredAt: registeredAt && jst(registeredAt),
      });
    const works = [
      create("登録日なし"),
      create("古い", "2026-12-01 00:00"),
      create("新しい", "2026-12-20 00:00"),
    ];
    expect(sortByRegisteredAt(works).map((work) => work.title)).toEqual([
      "新しい",
      "古い",
      "登録日なし",
    ]);
  });
});

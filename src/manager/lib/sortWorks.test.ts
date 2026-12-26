import { describe, expect, it } from "vitest";
import type { WatchingAnime } from "@/shared/types";
import { type SortOrder, sortWorks } from "./sortWorks";
import { createWork, jst } from "./testWorks";

describe("sortWorks", () => {
  const now = new Date(jst("2026-12-27 22:00"));

  function sort(works: WatchingAnime[], order: SortOrder) {
    return sortWorks(works, order, now).map((work) => work.title);
  }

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
    expect(sort(works, "registeredAt")).toEqual([
      "新しい",
      "古い",
      "登録日なし",
    ]);
  });

  it("作品名の昇順に並べる", () => {
    const works = ["さくら", "Alpha", "あおぞら", "beta"].map((title) =>
      createWork(title, "2026-12-25 00:00", [null]),
    );
    expect(sort(works, "title")).toEqual(["Alpha", "beta", "あおぞら", "さくら"]);
  });

  it("次の解禁までの日数の順に並べる", () => {
    const works = [
      createWork("0話", "2026-12-01 00:00", []),
      createWork("視聴完了", "2026-12-01 00:00", ["2026-12-02 00:00"]),
      createWork("3日後", "2026-12-30 00:00", [null]),
      createWork("今日", "2026-12-27 23:00", [null]),
      createWork("今見られる", "2026-12-25 00:00", [null]),
    ];
    expect(sort(works, "unlock")).toEqual([
      "今見られる",
      "今日",
      "3日後",
      "0話",
      "視聴完了",
    ]);
  });

  it("順位が同じ作品は登録日の新しい順に並べる", () => {
    const create = (title: string, registeredAt: string) =>
      createWork(title, "2026-12-01 00:00", [], {
        registeredAt: jst(registeredAt),
      });
    const works = [
      create("古い", "2026-12-01 00:00"),
      create("新しい", "2026-12-20 00:00"),
    ];
    expect(sort(works, "unlock")).toEqual(["新しい", "古い"]);
  });
});

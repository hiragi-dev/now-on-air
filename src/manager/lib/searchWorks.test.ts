import { describe, expect, it } from "vitest";
import { searchWorks } from "./searchWorks";
import { createWork } from "./testWorks";

describe("searchWorks", () => {
  const works = ["とらドラ!", "Paper Planes", "海辺の図書館"].map((title) =>
    createWork(title, "2026-12-25 00:00", [null]),
  );
  const search = (query: string) =>
    searchWorks(works, query).map((work) => work.title);

  it("作品名の一部が一致する作品だけを返す", () => {
    expect(search("ドラ")).toEqual(["とらドラ!"]);
  });

  it("英字の大文字と小文字を区別しない", () => {
    expect(search("paper")).toEqual(["Paper Planes"]);
    expect(search("PLANES")).toEqual(["Paper Planes"]);
  });

  it("空の場合と空白だけの場合はすべての作品を返す", () => {
    expect(search("")).toHaveLength(3);
    expect(search(" 　")).toHaveLength(3);
  });

  it("一致する作品がなければ0件になる", () => {
    expect(search("星")).toEqual([]);
  });
});

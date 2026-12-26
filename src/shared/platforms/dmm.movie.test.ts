import { describe, expect, it } from "vitest";
import { getMovieEpisodeId } from "./dmm";

describe("getMovieEpisodeId", () => {
  const url = (query: string) =>
    new URL(`https://tv.dmm.com/vod/playback/on-demand/${query}`);
  const imageIds = new Set(["trailer", "s1"]);

  it("映画の再生ページなら本編のIDを取得する", () => {
    expect(getMovieEpisodeId(url("?season=s1&content=main"), "s1", imageIds)).toBe(
      "main",
    );
  });

  it.each([
    { name: "一覧に画像がある予告編", query: "?season=s1&content=trailer" },
    { name: "他の作品", query: "?season=s2&content=main" },
    { name: "話のIDがないURL", query: "?season=s1" },
  ])("$name はnull", ({ query }) => {
    expect(getMovieEpisodeId(url(query), "s1", imageIds)).toBeNull();
  });

  it.each([
    { query: "?season=s1&content=main&mode=sample" },
    { query: "?season=s1&content=s1" },
  ])("古い形式の予告編$query は画像がなくてもnull", ({ query }) => {
    expect(getMovieEpisodeId(url(query), "s1", new Set())).toBeNull();
  });

  it("一覧ページはnull", () => {
    const detail = new URL("https://tv.dmm.com/vod/detail/?season=s1&content=main");
    expect(getMovieEpisodeId(detail, "s1", imageIds)).toBeNull();
  });
});

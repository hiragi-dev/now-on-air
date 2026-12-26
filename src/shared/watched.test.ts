import { describe, expect, it } from "vitest";
import type { WatchingAnime } from "./types";
import { markWatched } from "./watched";

const now = new Date("2026-12-26T00:00:00.000Z");

const work: WatchingAnime = {
  v: 1,
  platform: "dmm",
  workId: "w1",
  title: "とらドラ!",
  episodes: [
    { id: "e1", label: "第1話", number: 1, watchedAt: null },
    { id: "e2", label: "第2話", number: 2, watchedAt: null },
  ],
  startedAt: "2026-12-25T00:00:00.000Z",
  intervalMinutes: 7 * 24 * 60,
};

describe("markWatched", () => {
  it("解禁済みで未視聴の話だけに日時を記録する", () => {
    expect(markWatched(work, "e1", now)?.episodes).toEqual([
      { ...work.episodes[0], watchedAt: now.toISOString() },
      work.episodes[1],
    ]);
  });

  it("視聴済みの話を再度再生しても最初の日時を維持する", () => {
    const watched = markWatched(work, "e1", now)!;
    const later = new Date("2026-12-27T00:00:00.000Z");
    expect(markWatched(watched, "e1", later)).toBeNull();
  });

  it.each([
    { name: "解禁されていない話", id: "e2" },
    { name: "登録していない話", id: "e9" },
  ])("$name は記録しない", ({ id }) => {
    expect(markWatched(work, id, now)).toBeNull();
  });
});

import { afterEach, describe, expect, it, vi } from "vitest";
import { judgePlayback } from "./judge";

const now = new Date("2026-12-26T00:00:00.000Z");

const work = {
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

function stubStorage(value: unknown) {
  const items = value === undefined ? {} : { "work:dmm:w1": value };
  vi.stubGlobal("chrome", {
    storage: { local: { get: async () => items } },
  });
}

function judge(query: string) {
  return judgePlayback(
    new URL(`https://tv.dmm.com/vod/playback/on-demand/${query}`),
    now,
  );
}

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("judgePlayback", () => {
  it("解禁済みの話は再生できる", async () => {
    stubStorage(work);
    expect(await judge("?season=w1&content=e1")).toEqual({ kind: "allowed" });
  });

  it.each([
    { name: "解禁されていない話", query: "?season=w1&content=e2", value: work },
    { name: "登録していない話", query: "?season=w1&content=e9", value: work },
    { name: "登録していない作品", query: "?season=w1&content=e1", value: undefined },
    { name: "話のIDがないURL", query: "?season=w1", value: work },
  ])("$name はブロックする", async ({ query, value }) => {
    stubStorage(value);
    expect(await judge(query)).toEqual({ kind: "blocked", reason: "notAllowed" });
  });

  it.each([
    { reason: "invalid", value: { ...work, episodes: "破損" } },
    { reason: "unknownVersion", value: { ...work, v: 2 } },
  ])("保存データを読めない場合は$reason を理由にブロックする", async ({ reason, value }) => {
    stubStorage(value);
    expect(await judge("?season=w1&content=e1")).toEqual({ kind: "blocked", reason });
  });

  it("読み込みに失敗した場合はreadFailedを理由にブロックする", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    vi.stubGlobal("chrome", {
      storage: { local: { get: () => Promise.reject(new Error("失敗")) } },
    });
    expect(await judge("?season=w1&content=e1")).toEqual({
      kind: "blocked",
      reason: "readFailed",
    });
  });
});

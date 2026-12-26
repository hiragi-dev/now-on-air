import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { readWork, updateWork } from "./storage";
import type { WatchingAnime } from "./types";

const work: WatchingAnime = {
  v: 1,
  platform: "dmm",
  workId: "w1",
  title: "とらドラ!",
  episodes: [{ id: "e1", label: "第1話", number: 1, watchedAt: null }],
  startedAt: "2026-12-25T00:00:00.000Z",
  intervalMinutes: 7 * 24 * 60,
};

let items: Record<string, unknown>;

beforeEach(() => {
  items = { "work:dmm:w1": work };
  vi.stubGlobal("chrome", {
    storage: {
      local: {
        // 読み込みと保存の間に他の処理が実行される状況を再現する
        get: async (key: string) => {
          await new Promise((resolve) => setTimeout(resolve, 5));
          return key in items ? { [key]: structuredClone(items[key]) } : {};
        },
        set: async (values: Record<string, unknown>) => {
          Object.assign(items, values);
        },
      },
    },
  });
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("updateWork", () => {
  it("同時に更新しても両方の変更が残る", async () => {
    await Promise.all([
      updateWork("dmm", "w1", (w) => ({ ...w, title: "新しい名前" })),
      updateWork("dmm", "w1", (w) => ({ ...w, intervalMinutes: 60 })),
    ]);
    expect(await readWork("dmm", "w1")).toEqual({
      kind: "found",
      work: { ...work, title: "新しい名前", intervalMinutes: 60 },
    });
  });

  it("updateがnullを返したら保存しない", async () => {
    const result = await updateWork("dmm", "w1", () => null);
    expect(result).toEqual({ kind: "unchanged" });
    expect(items["work:dmm:w1"]).toBe(work);
  });

  it("登録していない作品は作成しない", async () => {
    const result = await updateWork("dmm", "w9", (w) => w);
    expect(result).toEqual({ kind: "notRegistered" });
    expect(Object.keys(items)).toEqual(["work:dmm:w1"]);
  });

  it("保存に失敗したらwriteFailedを返す", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    chrome.storage.local.set = () => Promise.reject(new Error("容量の不足"));
    const result = await updateWork("dmm", "w1", (w) => ({ ...w, title: "x" }));
    expect(result).toEqual({ kind: "writeFailed", message: "容量の不足" });
  });
});

describe("readWork", () => {
  it("登録日時と画像のURLがない作品も読み込める", async () => {
    // workは項目の追加前に登録した作品と同じ形
    expect(await readWork("dmm", "w1")).toEqual({ kind: "found", work });
  });

  it("登録日時と画像のURLを読み込める", async () => {
    const withImages: WatchingAnime = {
      ...work,
      registeredAt: "2026-12-26T00:00:00.000Z",
      imageUrl: "https://example.com/work.jpg",
      episodes: [{ ...work.episodes[0], imageUrl: "https://example.com/1.jpg" }],
    };
    items["work:dmm:w1"] = withImages;
    expect(await readWork("dmm", "w1")).toEqual({
      kind: "found",
      work: withImages,
    });
  });
});

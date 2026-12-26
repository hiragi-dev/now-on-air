import { describe, expect, it } from "vitest";
import type { WatchingAnime } from "./types";
import { changeInterval, countUnlocked, isUnlocked, listUnlocks } from "./unlock";

const DAY = 24 * 60;

// 日本時間の日時を保存データと同じISO 8601形式に変換する
// 例：jst("2026-12-25 00:00")
function jst(dateTime: string): string {
  return new Date(`${dateTime.replace(" ", "T")}:00+09:00`).toISOString();
}

function at(dateTime: string): Date {
  return new Date(jst(dateTime));
}

// watchedAtsの件数だけ話がある作品を作成する
function createWork(
  watchedAts: (string | null)[],
  overrides: Partial<WatchingAnime> = {},
): WatchingAnime {
  return {
    v: 1,
    platform: "dmm",
    workId: "toradora",
    title: "とらドラ!",
    episodes: watchedAts.map((watchedAt, i) => ({
      id: `ep${i + 1}`,
      label: `第${i + 1}話`,
      number: i + 1,
      watchedAt: watchedAt && jst(watchedAt),
    })),
    startedAt: jst("2026-12-25 00:00"),
    intervalMinutes: 7 * DAY,
    ...overrides,
  };
}

// index番目の話の解禁日時
// 確定していなければundefined
function unlockOf(work: WatchingAnime, index: number, now: string) {
  return listUnlocks(work, at(now))
    .find((unlock) => unlock.index === index)
    ?.unlocksAt.toISOString();
}

describe("1話目の解禁", () => {
  it.each([
    { now: "2026-12-24 23:59", unlocked: 0 },
    // 解禁の時刻ちょうどは解禁済み
    { now: "2026-12-25 00:00", unlocked: 1 },
  ])("$now には$unlocked話が解禁済み", ({ now, unlocked }) => {
    expect(countUnlocked(createWork([null, null]), at(now))).toBe(unlocked);
  });
});

describe("例1：間隔を変えない場合", () => {
  it.each([
    { watched: "2026-12-26 21:00", expected: "2027-01-01 00:00" },
    { watched: "2026-12-31 21:00", expected: "2027-01-01 00:00" },
    // 1月8日0:00の時点では1話が未視聴なので1週間後になる
    { watched: "2027-01-08 20:00", expected: "2027-01-15 00:00" },
    // 解禁の時刻ちょうどに視聴した場合は次の時刻になる
    { watched: "2027-01-01 00:00", expected: "2027-01-08 00:00" },
  ])("1話を$watched に見ると2話は$expected に解禁", ({ watched, expected }) => {
    const work = createWork([watched, null]);
    expect(unlockOf(work, 1, "2027-01-20 00:00")).toBe(jst(expected));
  });

  it("20:00開始なら同じ日の19:00に見ても20:00に解禁", () => {
    const work = createWork(["2027-01-01 19:00", null], {
      startedAt: jst("2026-12-25 20:00"),
    });
    expect(unlockOf(work, 1, "2027-01-01 19:30")).toBe(jst("2027-01-01 20:00"));
    expect(countUnlocked(work, at("2027-01-01 19:59"))).toBe(1);
    expect(countUnlocked(work, at("2027-01-01 20:00"))).toBe(2);
  });

  it("前の話が未視聴なら時間が経過しても次の話を解禁しない", () => {
    const work = createWork([null, null]);
    expect(countUnlocked(work, at("2027-06-01 00:00"))).toBe(1);
    expect(unlockOf(work, 1, "2027-06-01 00:00")).toBeUndefined();
  });

  it("視聴日時が解禁日時より前でも1回分の間隔を空ける", () => {
    const work = createWork(["2026-12-01 00:00", null]);
    expect(unlockOf(work, 1, "2027-01-20 00:00")).toBe(jst("2027-01-01 00:00"));
  });
});

describe("例2：途中で間隔を変えた場合", () => {
  // 2話が1月1日に解禁され未視聴のまま1月2日に14日間隔に変更する
  const changed = changeInterval(
    createWork(["2026-12-26 21:00", null, null]),
    14 * DAY,
    at("2027-01-02 12:00"),
  );

  it("解禁済みの2話は見られるままになる", () => {
    expect(isUnlocked(changed, "ep1", at("2027-01-02 12:00"))).toBe(true);
    expect(isUnlocked(changed, "ep2", at("2027-01-02 12:00"))).toBe(true);
    expect(isUnlocked(changed, "ep3", at("2027-01-02 12:00"))).toBe(false);
  });

  it("1月3日に2話を見ると3話は2話の解禁の14日後に解禁", () => {
    const watched = {
      ...changed,
      episodes: changed.episodes.map((episode) =>
        episode.id === "ep2"
          ? { ...episode, watchedAt: jst("2027-01-03 20:00") }
          : episode,
      ),
    };
    expect(unlockOf(watched, 2, "2027-01-04 00:00")).toBe(
      jst("2027-01-15 00:00"),
    );
  });

  it("間隔を2回変更しても解禁済みの話は見られるままになる", () => {
    const twice = changeInterval(changed, 30 * DAY, at("2027-01-20 00:00"));
    expect(countUnlocked(twice, at("2027-01-20 00:00"))).toBe(2);
  });

  it("間隔を短くして解禁の時刻を過ぎていればすぐに解禁する", () => {
    // 14日間隔では2話は1月8日に解禁される
    const work = createWork(["2026-12-26 21:00", null], {
      intervalMinutes: 14 * DAY,
    });
    const now = at("2027-01-05 12:00");
    expect(isUnlocked(work, "ep2", now)).toBe(false);
    expect(isUnlocked(changeInterval(work, 3 * DAY, now), "ep2", now)).toBe(true);
  });

  it("開始日時の前に変更した場合は開始日時から計算する", () => {
    const work = changeInterval(
      createWork(["2026-12-25 10:00", null]),
      3 * DAY,
      at("2026-12-20 00:00"),
    );
    expect(work.unlockBase).toBeUndefined();
    expect(unlockOf(work, 1, "2026-12-26 00:00")).toBe(jst("2026-12-28 00:00"));
  });
});

describe("話の数え方", () => {
  it("話数ではなく並び順で解禁する", () => {
    const work = createWork([null, null]);
    work.episodes = work.episodes.map((episode, i) => ({
      ...episode,
      number: 13 + i,
    }));
    const now = at("2026-12-25 12:00");
    expect(isUnlocked(work, "ep1", now)).toBe(true);
    expect(isUnlocked(work, "ep2", now)).toBe(false);
  });

  it("登録していない話は解禁済みにならない", () => {
    const work = createWork([null]);
    expect(isUnlocked(work, "unknown", at("2027-06-01 00:00"))).toBe(false);
  });

  it("話が0件の作品を計算できる", () => {
    expect(countUnlocked(createWork([]), at("2027-06-01 00:00"))).toBe(0);
  });

  it("最後の話を見終わった後もすべての話が解禁済みのままになる", () => {
    const work = createWork(["2026-12-26 21:00", "2027-01-02 21:00"]);
    expect(countUnlocked(work, at("2027-06-01 00:00"))).toBe(2);
  });
});

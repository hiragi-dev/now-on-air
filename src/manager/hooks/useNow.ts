import { useEffect, useState } from "react";

// Chromeは裏にあるタブのタイマーを1分に1回まで遅延させる
// 表示中のタブでは解禁から1分以内に反映できるように30秒ごとに更新する
const UPDATE_INTERVAL_MS = 30_000;

// 一定の間隔で更新される現在の日時
export function useNow(): Date {
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    const update = () => setNow(new Date());
    const timer = setInterval(update, UPDATE_INTERVAL_MS);
    // 裏にあったタブを表示したときにすぐ最新にする
    document.addEventListener("visibilitychange", update);
    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", update);
    };
  }, []);

  return now;
}

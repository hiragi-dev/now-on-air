const DAY_MS = 24 * 60 * 60 * 1000;

// 端末のタイムゾーンでの日付の差
// 時刻は無視してカレンダーで数える
// 例：12月27日23:00から12月30日0:00までは3
export function diffDays(from: Date, to: Date): number {
  // 夏時間で1日が24時間にならない地域でも整数になるようにUTCの日付に変換する
  const toUtcDate = (date: Date) =>
    Date.UTC(date.getFullYear(), date.getMonth(), date.getDate());
  return (toUtcDate(to) - toUtcDate(from)) / DAY_MS;
}

// 例：0:00
export function formatTime(date: Date): string {
  return `${date.getHours()}:${String(date.getMinutes()).padStart(2, "0")}`;
}

// 解禁される日時の表示
// 例：今日 23:00、明日 0:00、1月4日 0:00
export function formatUnlockTime(date: Date, now: Date): string {
  const days = diffDays(now, date);
  const day =
    days === 0
      ? "今日"
      : days === 1
        ? "明日"
        : `${date.getMonth() + 1}月${date.getDate()}日`;
  return `${day} ${formatTime(date)}`;
}

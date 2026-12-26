// 作品の登録と編集で共通の入力値の条件

// 間隔の日数の上限
// 極端に大きい値を保存すると解禁日時を計算できず作品が破損したデータとして扱われる
export const MAX_INTERVAL_DAYS = 3650;

export const INVALID_DAYS_MESSAGE = `1以上${MAX_INTERVAL_DAYS}以下の整数を入力してください`;

// 間隔の日数の入力が1以上で上限以下の整数ならtrueを返す
// 空欄はNumberで0に変換されるので除外される
export function isValidDays(input: string): boolean {
  const days = Number(input);
  return Number.isInteger(days) && days >= 1 && days <= MAX_INTERVAL_DAYS;
}

// 作品名の入力が空白だけでなければtrueを返す
export function isValidTitle(input: string): boolean {
  return input.trim() !== "";
}

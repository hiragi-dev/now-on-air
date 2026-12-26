import type { WatchingAnime } from "@/shared/types";

// 作品名の一部がqueryに一致する作品だけを返す
// 英字の大文字と小文字は区別しない
// queryが空の場合はすべての作品を返す
export function searchWorks(
  works: readonly WatchingAnime[],
  query: string,
): WatchingAnime[] {
  const normalized = query.trim().toLowerCase();
  return works.filter((work) => work.title.toLowerCase().includes(normalized));
}

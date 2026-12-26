import { isSupportedUrl } from "./lib";

// DMM TVのURLに関する判定

// 再生ページのURLならtrueを返す
// 例：https://tv.dmm.com/vod/playback/on-demand/?season=作品のID&content=話のID
// 年齢制限のある作品は一覧ページと同じくパスの途中にratedが付与される可能性がある
// ブロックの漏れを防ぐためパスのどこかにplaybackを含めば再生ページとする
export function isPlaybackUrl(url: URL): boolean {
  if (!isSupportedUrl(url)) return false;
  return url.pathname.includes("playback");
}

// 再生ページのURLから作品のIDと話のIDを取得する
// 取得できなければnull
export function getPlaybackIds(
  url: URL,
): { workId: string; episodeId: string } | null {
  if (!isPlaybackUrl(url)) return null;
  const workId = url.searchParams.get("season");
  const episodeId = url.searchParams.get("content");
  if (!workId || !episodeId) return null;
  return { workId, episodeId };
}

// DMM TVのdetailのページは作品の詳細ではなく各話の一覧ページ
export function isDetailUrl(url: URL): boolean {
  if (!isSupportedUrl(url)) return false;
  const { hostname, pathname } = url;
  if (hostname !== "tv.dmm.com") return false;
  return (
    pathname.startsWith("/vod/detail/") ||
    pathname.startsWith("/vod/rated/detail/")
  );
}

// seasonパラメータを作品IDとして扱う
export function getWorkId(url: URL): string | null {
  if (!isDetailUrl(url)) return null;
  return url.searchParams.get("season");
}

// 各話のIDと表示用の文字列と画像のURL
// 画像のURLは取得できなければ存在しない
export type EpisodeLink = { id: string; label: string; imageUrl?: string };

// imgから保存する画像のURLを取得する
// スクロールするまで読み込まれない画像もsrcにはURLが設定されている
// data:などの保存に適さないURLは除外する
function getImageUrl(img: HTMLImageElement | null): string | null {
  const url = URL.parse(img?.src ?? "");
  return url?.protocol === "https:" ? url.href : null;
}

// 各話のリンクと同じ行にある画像のURLを検索する
// 画像はリンクの外にあるので祖先を順に確認する
// 他の話のリンクを含む範囲まで到達したら他の話の画像を取得しないように終了する
function findEpisodeImageUrl(link: HTMLAnchorElement, id: string): string | null {
  for (let el: Element | null = link; el; el = el.parentElement) {
    const hasOtherEpisode = [
      ...el.querySelectorAll<HTMLAnchorElement>('a[href*="content="]'),
    ].some((a) => new URL(a.href).searchParams.get("content") !== id);
    if (hasOtherEpisode) return null;

    const imageUrl = getImageUrl(el.querySelector("img"));
    if (imageUrl) return imageUrl;
  }
  return null;
}

// 要素とその子孫から各話のリンクを検索する
// 録画中に追加された要素だけを調べるために使用する
// 他の作品のリンクを除外するためseasonがworkIdと一致するリンクのみを対象にする
export function findEpisodeLinks(root: Element, workId: string): EpisodeLink[] {
  const selector = 'a[href*="content="]';
  const links = [...root.querySelectorAll<HTMLAnchorElement>(selector)];
  // querySelectorAllはroot自身を検索対象に含めない
  if (root.matches(selector)) links.unshift(root as HTMLAnchorElement);

  const episodes: EpisodeLink[] = [];
  for (const link of links) {
    const params = new URL(link.href).searchParams;
    if (params.get("season") !== workId) continue;
    const id = params.get("content");
    if (!id) continue;
    // リンク内の文字列を表示用に使用する
    // 例：第23話 横浜騒乱編Ｖ
    const label = link.textContent?.trim() ?? "";
    const imageUrl = findEpisodeImageUrl(link, id);
    episodes.push({ id, label, ...(imageUrl && { imageUrl }) });
  }
  return episodes;
}

// 要素の中の画像のURLに含まれるIDを取得する
// 例：https://awsimgsrc.dmm.com/dig/dmmtv/video/話のID/epshot_1.jpg
// 各話と予告編のIDはサムネイルのURLに含まれる
export function findImageIds(root: Element): string[] {
  return [...root.querySelectorAll("img")].flatMap(
    (img) => img.src.match(/\/video\/([^/]+)\//)?.[1] ?? [],
  );
}

// 一覧ページから移動した先のURLから映画の本編のIDを取得する
// 映画の一覧ページには各話のリンクがなく本編のIDは再生ページのURLにしか現れない
// imageIdsには移動する前の一覧にあった画像のIDを指定する
// 予告編も同じ形のURLで再生されるので画像があるIDは本編として扱わない
// 本編でなければnull
export function getMovieEpisodeId(
  url: URL,
  workId: string,
  imageIds: ReadonlySet<string>,
): string | null {
  const ids = getPlaybackIds(url);
  if (ids === null || ids.workId !== workId) return null;
  // 古い形式の予告編にはmode=sampleが付与され話のIDには作品のIDが設定される
  if (url.searchParams.get("mode") === "sample") return null;
  if (ids.episodeId === workId) return null;
  return imageIds.has(ids.episodeId) ? null : ids.episodeId;
}

// 一覧のダイアログから作品名と作品の画像のURLを取得する
// 作品画像のaltが作品名だけを持つ
// 各話のサムネイルはpictureで囲まれていないので対象外になる
export function getTitle(): { title: string; imageUrl: string | null } | null {
  const img = document.querySelector<HTMLImageElement>(
    '[role="dialog"] picture img',
  );
  const title = img?.alt.trim();
  return title ? { title, imageUrl: getImageUrl(img) } : null;
}

// 選択中のタブから話数の起点を取得する
// タブのボタンの文字列を話数の起点として扱う
// タブがない作品や数値に変換できない場合は1
export function getTabStartNumber(): number {
  const tabs = document.querySelector(
    'div[aria-label="vod-list-episode-tab"]',
  );
  if (!tabs) return 1;
  const text = tabs
    .querySelector('button[aria-selected="true"] span')
    ?.textContent?.trim();
  const number = Number(text);
  return Number.isInteger(number) && number > 0 ? number : 1;
}

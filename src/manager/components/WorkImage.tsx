import { useState } from "react";

// 作品や話の画像
// URLがない場合と読み込みに失敗した場合は表示しない
// 隣に作品名や話の名前を表示するので代替の文字列は空にする
export function WorkImage({ src }: { src: string | undefined }) {
  // 失敗したURLを保持する
  // srcが変更された場合は再度読み込む
  const [failedSrc, setFailedSrc] = useState<string | null>(null);

  return (
    <div className="aspect-video w-40 shrink-0">
      {src && src !== failedSrc && (
        <img
          className="size-full object-contain"
          src={src}
          alt=""
          onError={() => setFailedSrc(src)}
        />
      )}
    </div>
  );
}

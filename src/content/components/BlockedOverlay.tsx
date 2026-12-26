import type { CSSProperties } from "react";
import type { BlockReason } from "../judge";

// 全体を覆う配置はShadow DOMのhostで指定する
const overlayStyle: CSSProperties = {
  height: "100%",
  display: "flex",
  flexDirection: "column",
  alignItems: "center",
  justifyContent: "center",
  gap: "16px",
  background: "rgba(0, 0, 0, 0.85)",
  color: "#fff",
  // 端末の標準のゴシック体
  fontFamily: "system-ui, sans-serif",
  fontSize: "20px",
  lineHeight: 1.5,
  letterSpacing: "normal",
};

const buttonStyle: CSSProperties = {
  padding: "8px 24px",
  fontSize: "16px",
  cursor: "pointer",
};

// ブロックした理由ごとの文
// guideは保存データを読み込めない場合の対処方法
const messages: Record<BlockReason, { title: string; guide?: string }> = {
  notAllowed: { title: "このコンテンツはブロックされました" },
  invalid: {
    title: "作品のデータが破損しているため、ブロックしました",
    guide: "この作品を削除してから、登録し直してください。",
  },
  unknownVersion: {
    title: "作品のデータを読み込めないため、ブロックしました",
    guide: "NowOnAirを最新のバージョンに更新してください。",
  },
  readFailed: {
    title: "作品のデータを読み込めなかったため、ブロックしました",
    guide: "ページを再読み込みしてください。",
  },
};

// コンテンツをブロックしたことを表示する画面
export function BlockedOverlay({ reason }: { reason: BlockReason }) {
  // 直接アクセスした場合は遷移先の履歴がないのでボタンを表示しない
  const canGoBack = window.navigation.canGoBack;
  const { title, guide } = messages[reason];

  return (
    <div style={overlayStyle}>
      <div style={{ fontSize: "64px" }}>🚫</div>
      <p>{title}</p>
      {guide && <p>{guide}</p>}
      {canGoBack && (
        <button style={buttonStyle} onClick={() => history.back()}>
          前のページに戻る
        </button>
      )}
    </div>
  );
}

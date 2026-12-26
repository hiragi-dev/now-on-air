import { useCallback } from "react";
import { type ReadWorkResult, readWork } from "@/shared/storage";
import { useStoredData } from "./useStoredData";

// 保存されている作品を1件読み込む
// platformとworkIdはURLから取得した値なので対応していない値も渡される
export function useWork(
  platform: string,
  workId: string,
): ReadWorkResult | null {
  const load = useCallback(
    async (): Promise<ReadWorkResult> =>
      platform === "dmm"
        ? readWork(platform, workId)
        : { kind: "notRegistered" },
    [platform, workId],
  );
  return useStoredData(load);
}

import { type ReadAllWorksResult, readAllWorks } from "@/shared/storage";
import { useStoredData } from "./useStoredData";

// 保存されている作品をすべて読み込む
export function useAllWorks(): ReadAllWorksResult | null {
  return useStoredData(readAllWorks);
}

import { useEffect, useState } from "react";
import { type ReadAllWorksResult, readAllWorks } from "@/shared/storage";

// 保存されている作品をすべて読み込む
// 視聴の記録などで保存データが変更されたら読み込み直す
// 最初の読み込みが完了するまではnull
export function useAllWorks(): ReadAllWorksResult | null {
  const [result, setResult] = useState<ReadAllWorksResult | null>(null);

  useEffect(() => {
    // 読み込みの完了の順番が前後した場合に古い結果で上書きしないための番号
    let latest = 0;
    const load = async () => {
      latest += 1;
      const current = latest;
      const loaded = await readAllWorks();
      if (current === latest) setResult(loaded);
    };

    const onChanged = () => void load();
    chrome.storage.local.onChanged.addListener(onChanged);
    void load();
    return () => {
      latest += 1;
      chrome.storage.local.onChanged.removeListener(onChanged);
    };
  }, []);

  return result;
}

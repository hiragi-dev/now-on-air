import { useEffect, useState } from "react";

// 保存データを読み込む
// 視聴の記録などで保存データが変更されたら読み込み直す
// 最初の読み込みが完了するまではnull
// loadが変わると読み込み直すので同じ関数を渡し続ける
export function useStoredData<T>(load: () => Promise<T>): T | null {
  const [loaded, setLoaded] = useState<{
    load: () => Promise<T>;
    data: T;
  } | null>(null);

  useEffect(() => {
    // 読み込みの完了の順番が前後した場合に古い結果で上書きしないための番号
    let latest = 0;
    const update = async () => {
      latest += 1;
      const current = latest;
      const data = await load();
      if (current === latest) setLoaded({ load, data });
    };

    const onChanged = () => void update();
    chrome.storage.local.onChanged.addListener(onChanged);
    void update();
    return () => {
      latest += 1;
      chrome.storage.local.onChanged.removeListener(onChanged);
    };
  }, [load]);

  // 別の対象に切り替えた直後に前の対象のデータを返さない
  return loaded?.load === load ? loaded.data : null;
}

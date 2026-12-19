/** @file repository.js @brief DLCの作品情報を取得する。 */
import { fetchJson } from "../../core/http.js";

// github.io上のサブディレクトリとLive Serverの両方に対応。
export const DOWNLOADS_URL=new URL("../../../special/data/downloads.json",import.meta.url);

/** @brief 自身のキーに登録された商品だけを取得する。 */
export function findDownload(data,token) {
    if(!data || typeof data!=="object" || Array.isArray(data) || !Object.hasOwn(data,token))return null;
    const item=data[token];
    return item && typeof item==="object" && Array.isArray(item.files) && item.files.length>0 &&
        item.files.every(file=>file && typeof file==="object" && !Array.isArray(file)) ? item : null;
}

/** @brief 商品データをキャッシュせず取得する。 */
export async function loadDownload(token) {
    return findDownload(await fetchJson(DOWNLOADS_URL,{cache:"no-store"}),token);
}

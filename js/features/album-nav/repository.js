/** @file repository.js @brief 作品一覧からナビゲーション用データを取得する。 */
import { fetchJson } from "../../core/http.js";
export const PORTFOLIO_URL = new URL("../../../portfolio/data.json",import.meta.url);
export async function loadAlbums() {
    return fetchJson(PORTFOLIO_URL,{cache:"no-cache"});
}

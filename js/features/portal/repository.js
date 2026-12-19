/** @file repository.js @brief 注目バナーJSONの取得。 */
import { fetchJson } from "../../core/http.js";
import { normalizeBanners } from "./model.js";

/** @brief サイトの配置階層に依存せずバナー情報を取得する。 */
export async function loadBanners() {
    return normalizeBanners(await fetchJson(new URL("../../../data/banners.json",import.meta.url)));
}

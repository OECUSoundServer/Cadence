/** @file repository.js @brief イベントJSON取得の共通処理。 */
import { fetchJson } from "../../core/http.js";
import { normalizeEvents } from "./model.js";

/** @brief イベント一覧を取得・正規化する。 */
export async function loadEvents(source,options={}) {
    return normalizeEvents(await fetchJson(source,options));
}

/** @brief 配置パスに依存しないサイトルート。 */
export const SITE_ROOT = new URL("../../../",import.meta.url);

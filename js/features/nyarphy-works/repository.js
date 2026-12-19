/** @file repository.js @brief にゃーふぃー作品JSONの取得。 */
import { fetchJson } from "../../core/http.js";
import { prepareWorks } from "./model.js";

/**
 * @brief 作品一覧を取得して公開日順に整列する。
 * @param {string|URL} rootURL サイトルート
 * @returns {Promise<Array>} 作品一覧
 */
export async function loadWorks(rootURL) {
    return prepareWorks(await fetchJson(new URL("data/nyarphy-works.json", rootURL)));
}

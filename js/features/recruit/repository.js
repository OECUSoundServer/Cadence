/** @file repository.js @brief 募集情報の取得。 */
import { fetchJson } from "../../core/http.js";
export function loadRecruitments() {
    return fetchJson(new URL("../../../data/ongoing.json",import.meta.url),{cache:"no-store"});
}

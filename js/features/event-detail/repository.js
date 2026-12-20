/** @file repository.js @brief イベント詳細ページのJSON取得とモデル生成。 */
import { fetchJson } from "../../core/http.js";
import { SITE_ROOT } from "../events/repository.js";
import { buildCadenceDetail, buildNyarphyDetail } from "./model.js";

/** @brief 既存の3つのJSONを並列取得しCadenceのお品書きを構築する。 */
export async function loadCadenceDetail(id,root=SITE_ROOT) {
    const data=await Promise.all(["events","items","lineups"].map(name=>fetchJson(new URL("data/"+name+".json",root),{cache:"no-cache"})));
    return buildCadenceDetail(id,...data);
}

/** @brief にゃーふぃーのイベント・詳細・作品のデータを取得する。 */
export async function loadNyarphyDetail(id,root=SITE_ROOT) {
    const data=await Promise.all(["events","nyarphy-event-details","nyarphy-works"].map(name=>fetchJson(new URL("data/"+name+".json",root),{cache:"no-cache"})));
    return buildNyarphyDetail(id,...data);
}

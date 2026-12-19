/** @file ongoing.js @brief 募集一覧・アーカイブ・コードコピーの初期化。 */
import { onDomReady } from "./core/dom.js";
import { loadRecruitments } from "./features/recruit/repository.js";
import { selectRecruitments } from "./features/recruit/model.js";
import { initRecruitTagFilter } from "./features/recruit/tag-filter.js";
import { bindCodeCopy } from "./features/recruit/copy.js";

export async function initRecruitPage() {
    // 一覧を持たない個別作品ページでもコピー機能は必要。
    if (document.querySelector(".copy-btn")) bindCodeCopy();
    const liveRoot = document.getElementById("ongoing-events");
    const archiveRoot = document.getElementById("archive-accordion");
    // 一覧のない作品ページではJSONを読み込まない。
    if (!liveRoot && !archiveRoot) return;
    try {
        const {live,closed} = selectRecruitments(await loadRecruitments());
        initRecruitTagFilter({
            liveRoot,archiveRoot,live,closed,
            liveEmpty:document.querySelector("#ongoing-section .no-events"),
            archiveEmpty:document.querySelector("#archive-section .no-archive")
        });
    } catch (error) {
        console.error("[RECRUIT] 募集情報を読み込めませんでした。",error);
        for (const root of [liveRoot,archiveRoot]) {
            if (root) root.textContent = "募集情報を読み込めませんでした。";
        }
    }
}
onDomReady(initRecruitPage);

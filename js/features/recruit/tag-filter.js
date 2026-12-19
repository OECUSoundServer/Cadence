/** @file tag-filter.js @brief カードのタグと一覧絞り込みの状態を管理する。 */
import { getRecruitTags, filterRecruitments } from "./model.js";
import { renderLive, renderArchive, tagButton } from "./renderer.js";
import { startCountdowns } from "../../core/countdown.js";

/** @brief フィルター用のスタイルを必要なページでのみ読み込む。 */
function loadStyles() {
    if (document.getElementById("recruit-tags-style")) return;
    const link = document.createElement("link");
    link.id = "recruit-tags-style";
    link.rel = "stylesheet";
    link.href = new URL("../../../css/recruit-tags.css",import.meta.url).href;
    document.head.append(link);
}

/** @brief 一覧の直前にタグ選択と件数表示を追加する。 */
function createFilterBar(root,tags) {
    const bar = document.createElement("div");
    bar.className = "recruit-filter";
    bar.innerHTML = `
        <div class="recruit-filter-tags" role="group" aria-label="募集タグで絞り込み">
            <button type="button" class="recruit-tag recruit-reset" data-recruit-reset aria-pressed="true">すべて</button>
            ${tags.map(tag=>tagButton(tag,new Set())).join("")}
        </div>
        <p class="recruit-filter-count" role="status"></p>`;
    root.before(bar);
    return bar;
}

/**
 * @brief 複数一覧を共通のタグ選択状態で再描画する。
 * @param {Object} options 募集一覧・アーカイブのDOM・データ
 */
export function initRecruitTagFilter({liveRoot,archiveRoot,liveEmpty,archiveEmpty,live,closed}) {
    const sections = [
        {root:liveRoot,empty:liveEmpty,items:live,render:renderLive},
        {root:archiveRoot,empty:archiveEmpty,items:closed,render:renderArchive}
    ].filter(section=>section.root);

    const tags = getRecruitTags(sections.flatMap(section=>section.items));
    const selected = new Set();
    if(tags.length) loadStyles();
    for (const section of sections) {
        section.originalEmpty = section.empty?.textContent;
        if (section.items.length && tags.length) section.bar = createFilterBar(section.root,tags);
    }

    /** @brief 絞り込み結果の描画とタグボタンの選択状態を同期する。 */
    function render() {
        for (const section of sections) {
            const matches = filterRecruitments(section.items,selected);
            section.render(section.root,section.empty,matches,selected);
            if (section.empty) section.empty.textContent = selected.size && section.items.length && !matches.length
                ? "選択したタグに一致する募集はありません。" : section.originalEmpty;
            if (!section.bar) continue;
            section.bar.querySelectorAll("[data-recruit-tag]").forEach(button=>
                button.setAttribute("aria-pressed",String(selected.has(button.dataset.recruitTag))));
            section.bar.querySelector("[data-recruit-reset]").setAttribute("aria-pressed",String(!selected.size));
            section.bar.querySelector(".recruit-filter-count").textContent = `${matches.length} / ${section.items.length} 件`;
        }
        if (liveRoot) startCountdowns();
    }

    /** @brief カードまたはフィルター内のタグ操作を処理する。 */
    function handleClick(event,section) {
        const button = event.target.closest?.("[data-recruit-tag], [data-recruit-reset]");
        if (!button) return;
        const tag = button.dataset.recruitTag;
        const fromCard = section.root.contains(button);
        const cardId = fromCard ? button.closest(".ongoing-card")?.dataset.id : null;
        if (button.hasAttribute("data-recruit-reset")) selected.clear();
        else if (!tags.includes(tag)) return;
        else if (selected.has(tag)) selected.delete(tag);
        else selected.add(tag);
        render();

        // カード再描画で失われたキーボードフォーカスを復元する。
        if (fromCard) {
            const replacement = [...section.root.querySelectorAll("[data-recruit-tag]")]
                .find(node=>node.dataset.recruitTag===tag && node.closest(".ongoing-card")?.dataset.id===cardId);
            const fallback = [...(section.bar?.querySelectorAll("[data-recruit-tag]") || [])]
                .find(node=>node.dataset.recruitTag===tag);
            (replacement || fallback)?.focus({preventScroll:true});
        }
    }

    for (const section of sections) {
        const handler = event=>handleClick(event,section);
        section.root.addEventListener("click",handler);
        section.bar?.addEventListener("click",handler);
    }
    render();
}

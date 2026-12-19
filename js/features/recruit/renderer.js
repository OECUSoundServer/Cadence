/** @file renderer.js @brief 募集カード・年別アーカイブの表示。 */
import { escapeHtml } from "../../core/text.js";
import { safeLink } from "../../core/url.js";
import { groupClosedByYear, recruitmentTags } from "./model.js";

/** @brief カード・フィルター共通のタグボタンを生成する。 */
export function tagButton(tag,selected) {
    const safe = escapeHtml(tag);
    return `<button type="button" class="recruit-tag" data-recruit-tag="${safe}" aria-pressed="${selected.has(tag)}">#${safe}</button>`;
}

export function toCard(item, { withCountdown = true, selected = new Set() } = {}) {
  // status → バッジ & デフォテーマ
  let badgeCls = "badge-open",
    badgeText = "募集中";
  if (item.status === "planned") {
    badgeCls = "badge-planned";
    badgeText = "予告";
  }
  if (item.status === "closed") {
    badgeCls = "badge-closed";
    badgeText = "終了";
  }

  const theme = item.theme
    ? `theme-${item.theme}`
    : item.status === "closed"
    ? "theme-gray"
    : "theme-green";

  // 締切の日付表示
  let deadlineDisp = "";
  if (item.deadline) {
    const d = new Date(item.deadline);
    if (!isNaN(d)) {
      deadlineDisp = `${d.getFullYear()}/${String(d.getMonth() + 1).padStart(
        2,
        "0"
      )}/${String(d.getDate()).padStart(2, "0")}`;
    }
  }

  const tags = recruitmentTags(item).map(tag=>tagButton(tag,selected)).join("");

  const needCountdown =
    withCountdown && item.deadline && item.status !== "closed";
  const countdownBlock = needCountdown
    ? `<div class="ongoing-count">
         <i class="fa-regular fa-hourglass-half" aria-hidden="true"></i>
         <span class="countdown" data-deadline="${escapeHtml(
           item.deadline
         )}">--</span>
       </div>`
    : "";

  const eventCodeDisplay = item.eventCode
  ? `<div class="ongoing-meta event-code">
       <span class="meta-label">イベントコード：</span>
       <code>${escapeHtml(item.eventCode)}</code>
     </div>`
  : "";

  return `
  <article
    class="ongoing-card ${escapeHtml(theme)}"
    data-id="${escapeHtml(item.id || "")}"
    data-event-code="${escapeHtml(item.eventCode || "")}"
  >
    <h3 class="ongoing-title">
      <span class="title-left">
        <i class="fas fa-paw" aria-hidden="true"></i>
        <a href="${escapeHtml(safeLink(item.url))}">${escapeHtml(
  item.title || ""
)}</a>
      </span>
      <span class="badge ${badgeCls}" aria-label="${badgeText}">
        ${badgeText}
      </span>
    </h3>

    ${
      deadlineDisp
        ? `<div class="ongoing-meta">
             <span class="meta-label">応募締切：</span>${deadlineDisp}
           </div>`
        : ""
    }

    ${countdownBlock}
    ${item.summary ? `<p>${escapeHtml(item.summary)}</p>` : ""}

    ${eventCodeDisplay}

    ${tags ? `<div class="ongoing-meta recruit-card-tags" role="group" aria-label="募集タグ">${tags}</div>` : ""}
  </article>
`.trim();

}


/** @brief 現在の募集と空の状態を描画する。 */
export function renderLive(root,empty,items,selected = new Set()) {
    if (!root) return;
    root.innerHTML = items.map(item=>toCard(item,{withCountdown:true,selected})).join("");
    if (empty) empty.style.display = items.length ? "none" : "block";
}

/** @brief 終了済み募集を年別に表示する。 */
export function renderArchive(root,empty,items,selected = new Set()) {
    if (!root) return;
    root.innerHTML = groupClosedByYear(items).map(([year,rows])=>
        `<details${selected.size ? " open" : ""}><summary>${year === "年不明" ? year : year+"年"}（${rows.length}件）</summary><div class="archive-grid">${rows.map(item=>toCard(item,{withCountdown:false,selected})).join("")}</div></details>`
    ).join("");
    if (empty) empty.style.display = items.length ? "none" : "block";
}

/** @file renderer.js @brief 既存デザインの作品カードとページボタンを生成する。 */
import { escapeHtml } from "../../core/text.js";
import { isNewItem } from "./model.js";

/** @brief リンクの属性をエスケープし、HTTP(S)以外のURLは無効にする。 */
function safeURL(value) {
    try {
        const url = new URL(String(value || "#"), "https://example.invalid/");
        if (url.protocol === "http:" || url.protocol === "https:") return escapeHtml(value || "#");
    } catch {}
    return "#";
}

/** @brief 既存のカードのクラスと構造を保ち、イベントはcontrollerで処理する。 */
export function toTargetHTML(item, labelsByCategory, now = new Date()) {
  // ★ ここが重要：新着なら data-category に new を含める（CSSフィルタ対策）
  const isNew = isNewItem(item.date, now);
  const cats = [...(item.categories || []), ...(isNew ? ["new"] : [])].join(" ");

  const timeISO = item.date
    ? `      <time datetime="${escapeHtml(item.date)}"></time>\n`
    : "";

  const labels = (item.categories || [])
    .map((cat) => {
      const cls = labelClass(cat);
      const ja = labelsByCategory.get(cat) || cat;
      return `<li><strong class="${cls}" data-category="${escapeHtml(cat)}"${labelsByCategory.has(cat) ? ' role="button" tabindex="0" data-filter-category="' + escapeHtml(cat) + '"' : ''}><i class="fas fa-hashtag"></i>${escapeHtml(ja)}</strong></li>`;
    })
    .join("");

  // Newバッジクリックで「新着」フィルタへ切替
  const newBadge = isNew
    ? `<li><strong class="label label-new" data-category="new" role="button" tabindex="0" data-filter-category="new"><i class="fas fa-bolt"></i>New</strong></li>`
    : "";

  const btns = (item.buttons || [])
    .map((b) => {
      const klass = b.class || "button button-3d button-mini button-rounded";
      return `<a href="${safeURL(b.href)}" class="${escapeHtml(klass)}" style="color:#fff;">${escapeHtml(
        b.label
      )}</a>`;
    })
    .join("\n        ");

  const squareWrapStart = item.squareImage
    ? '<div class="portfolio-overlay square-image">'
    : '<div class="portfolio-overlay">';

  const captions = (item.captions || [])
    .map((c) => `<figcaption>${escapeHtml(c)}</figcaption>`)
    .join("\n        ");

  return `
<li class="target" data-category="${escapeHtml(cats)}">
  <figure>
    ${squareWrapStart}
      <a href="${safeURL(item.href || "#")}"> <img src="${safeURL(
    item.image || "https://oecusoundserver.github.io/Cadence/img/yellow.png"
  )}" alt=""> </a>
      <div class="hover-mask">
        <p>
          <div class="circle">
            <h2><a href="${safeURL(
              item.fullImage || item.image || "https://oecusoundserver.github.io/Cadence/img/yellow.png"
            )}"><i class="fa fa-plus"></i></a></h2>
          </div>
          <div class="circle">
            <h2><a href="${safeURL(item.href || "#")}"><i class="fa fa-bars"></i></a></h2>
          </div>
        </p>
      </div>
    </div>
    ${
      btns
        ? `
    ${btns}
    `
        : ""
    }
    <h2 class="target-title"> <a href="${safeURL(item.href || "#")}">${escapeHtml(
    item.title || "作品名"
  )}</a> </h2>
    <ol class="target-categories">
      ${newBadge}
      ${labels}
${timeISO}    </ol>
    ${captions}
  </figure>
</li>`.trim();
}

function labelClass(cat) {
  if (cat === "new") return "label label-new";
  if (cat === "sound") return "label label-primary";
  if (cat === "game") return "label label-success";
  if (cat === "movie") return "label label-warning";
  if (cat === "event") return "label label-danger";
  return "label label-default";
}


/** @brief 肉球ページボタンを描画する。 */
export function renderPager(pager, page, pages) {
    if (!pager) return;
    pager.innerHTML = pages <= 1 ? "" : Array.from({length: pages}, (_, index) => {
        const p = index + 1;
        const active = p === page;
        return `<button type="button" class="page-btn${active ? " is-active" : ""}" data-page="${p}" aria-label="ページ ${p}"${active ? ' aria-current="page"' : ''}>
            <i class="fas fa-paw" aria-hidden="true"></i><span class="num">${p}</span>
        </button>`;
    }).join("");
}

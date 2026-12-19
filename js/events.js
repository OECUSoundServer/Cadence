/** @file events.js @brief Cadenceのイベント年別一覧を描画する。 */
import { onDomReady } from "./core/dom.js";
import { escapeHtml } from "./core/text.js";
import { newestFirst, resolveEventURL } from "./features/events/model.js";
import { loadEvents, SITE_ROOT } from "./features/events/repository.js";

/**
 * @fn createEventItem
 * @brief イベント一覧の1行を生成
 * @param {Object} event イベント情報
 * @return {string} HTML文字列
 * @detail
 * URLが存在する場合はリンクを生成する。
 * URLがnullの場合はイベント名のみ表示する。
 */
export function createEventItem(event) {
  const title = escapeHtml(event.title);

  const url = resolveEventURL(event, SITE_ROOT);
  const eventLink = url
    ? `<a href="${escapeHtml(url)}">${title}</a>`
    : `<span class="event-name">${title}</span>`;

  const dateText = escapeHtml(event.dateText);

  const dateAttribute = [
    event.start.getFullYear(),
    String(event.start.getMonth() + 1).padStart(2, "0"),
    String(event.start.getDate()).padStart(2, "0")
  ].join("-");

  return `
    <li class="paw-item">
      <span class="paw-bullet">
        <i class="fas fa-paw" aria-hidden="true"></i>
      </span>

      ${eventLink}

      <time
        class="paw-date"
        datetime="${dateAttribute}"
      >
        （${dateText}）
      </time>
    </li>
  `;
}

/**
 * @fn renderPastEvents
 * @brief 過去イベントを年度別に表示
 * @param {Array<Object>} events 過去イベント
 */
function renderPastEvents(events) {
  const root = document.getElementById("past-events");

  if (!root) return;

  const groups = new Map();

  // 開催年ごとに分類
  events.forEach(event => {
    if (!groups.has(event.year)) {
      groups.set(event.year, []);
    }

    groups.get(event.year).push(event);
  });

  if (events.length === 0) {
    root.innerHTML = "<p>過去イベントはありません。</p>";
    return;
  }

  const currentYear = new Date().getFullYear();

  // 年度の新しい順に表示
  root.innerHTML = [...groups.entries()]
    .sort((a, b) => b[0] - a[0])
    .map(([year, items]) => `
      <details
        class="events-group"
        data-year="${year}"
        ${year === currentYear ? "open" : ""}
      >
        <summary class="events-year">
          ${year}年（${items.length}件）
        </summary>

        <ul class="paw-list">
          ${items.map(createEventItem).join("")}
        </ul>
      </details>
    `)
    .join("");

  initEventAccordion();
}

/**
 * @fn initEventAccordion
 * @brief 年度別アコーディオン操作
 * @detail
 * 全て展開・全て閉じるボタンを設定する。
 * 現在年が存在すれば優先して開く。
 * 存在しなければ最新年を開く。
 */
function initEventAccordion() {
  const expandBtn = document.querySelector("[data-expand-all]");
  const collapseBtn = document.querySelector("[data-collapse-all]");
  const root = document.getElementById("past-events");

  if (!root) return;

  // イベント登録は初期化時に1回だけ行う
  expandBtn?.addEventListener("click", () => {
    root.querySelectorAll(".events-group").forEach(group => {
      group.open = true;
    });
  });

  collapseBtn?.addEventListener("click", () => {
    root.querySelectorAll(".events-group").forEach(group => {
      group.open = false;
    });
  });

  const groups = root.querySelectorAll(".events-group");

  if (![...groups].some(group => group.open) && groups.length > 0) {
    groups[0].open = true;
  }
}


/** @brief 既存の年別アコーディオンを初期化する。 */
export async function initEvents() {
    const root = document.getElementById("past-events");
    if (!root || root.dataset.ready) return;
    root.dataset.ready = "true";
    try {
        const events = await loadEvents(new URL("data/events.json", SITE_ROOT), {cache:"no-store"});
        renderPastEvents(newestFirst(events.filter(event=>event.circle==="cadence"&&event.start)));
    } catch (error) {
        console.error("イベント情報の取得に失敗:",error);
        root.textContent="イベント情報を読み込めませんでした。";
    }
}
onDomReady(initEvents);

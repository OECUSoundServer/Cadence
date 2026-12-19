/** @file renderer.js
 * @brief ニュース記事・フィルター・もっと見るのDOM描画を担当する。
 */

const CIRCLE_NAMES = new Map([
    ["cadence", "Cadence"],
    ["nyarphy", "にゃーふぃーの法則"],
    ["common", "共通"]
]);

/**
 * @brief 指定されたタグ、クラス、テキストで要素を生成する。
 * @returns {HTMLElement} 生成された要素
 */
function createElement(tag, className, text) {
    const element = document.createElement(tag);
    element.className = className;
    if (text !== undefined) element.textContent = text;
    return element;
}

/**
 * @brief 記事のDOMを生成する。保持している元の本文は変更しない。
 * @param {Object} item ニュース記事
 * @returns {HTMLElement} 描画用の記事要素
 */
export function createNewsArticle(item) {
    const article = createElement("article", "news-item");
    const meta = createElement("div", "news-meta");
    const date = createElement("time", "news-date", item.date.replaceAll("-", "/"));
    date.dateTime = item.date;

    const badge = createElement("span", "news-circle", CIRCLE_NAMES.get(item.circle) ?? item.circle);
    if (CIRCLE_NAMES.has(item.circle)) badge.classList.add(item.circle);
    meta.append(date, badge);

    const body = createElement("div", "news-body");
    const content = item.content.cloneNode(true);

    // 元HTMLの本文先頭に重複して記録されている日付だけを除去する。
    const firstText = Array.from(content.childNodes).find(node =>
        node.nodeType === Node.TEXT_NODE && node.textContent.trim() !== ""
    );
    if (firstText) {
        firstText.textContent = firstText.textContent.replace(/^\s*\d{4}\/\d{2}\/\d{2}\s*/, "");
    }

    // リンク、強調等のHTMLを維持する。
    while (content.firstChild) body.appendChild(content.firstChild);
    article.append(meta, body);
    return article;
}

/** @brief 一覧または該当なしメッセージを描画する。 */
export function renderNews(container, items) {
    if (items.length === 0) {
        container.replaceChildren(createElement("p", "empty-message", "現在、お知らせはありません。"));
        return;
    }
    container.replaceChildren(...items.map(createNewsArticle));
}

/** @brief フィルターの見た目とアクセシビリティ属性を更新する。 */
export function renderFilters(buttons, circle) {
    for (const button of buttons) {
        const active = button.dataset.newsFilter === circle;
        button.classList.toggle("active", active);
        button.setAttribute("aria-pressed", String(active));
    }
}

/** @brief 一覧への遷移先ともっと見るの表示状態を更新する。 */
export function renderMoreButton(button, url, hasMore) {
    if (!button) return;
    button.hidden = !hasMore;
    if (button.tagName.toLowerCase() === "a") button.href = url.href;
    button.dataset.targetURL = url.href;
}

/** @brief 読み込み失敗時の案内を表示する。 */
export function renderNewsError(container, moreButton) {
    container.textContent = "ニュースを読み込めませんでした。";
    if (moreButton) moreButton.hidden = true;
}

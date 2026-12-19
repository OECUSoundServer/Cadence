/** @file renderer.js @brief 作品カード・一覧・日英表示を担当する。 */
import { resolveWorkURL, workDescription } from "./model.js";

/** @brief クラス・テキストを指定してDOM要素を生成する。 */
function element(tag, className = "", text = null) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== null && text !== undefined) node.textContent = text;
    return node;
}

/** @brief 作品の詳細リンクを生成する。 */
function workLink(work, rootURL, className = "", text = null) {
    const link = element("a", className, text);
    const url = resolveWorkURL(work.url, rootURL);
    if (url) link.href = url;
    return link;
}

/** @brief 遅延読み込みに対応する表紙画像を生成する。 */
function coverImage(work, rootURL) {
    const url = resolveWorkURL(work.image, rootURL);
    if (!url) return null;
    const img = element("img");
    img.src = url;
    img.alt = work.title || "";
    img.loading = "lazy";
    return img;
}

/** @brief 作品番号と発行サークル、一覧時のみ仕様を表示する。 */
function workMeta(work, className, includeSpec = false) {
    const meta = element("div", className);
    meta.append(element("span", "", work.id), element("span", "", work.circle));
    if (includeSpec && work.spec) meta.append(element("span", "", work.spec));
    return meta;
}

/** @brief トップページのグリッドカードを生成する。 */
export function createGridCard(work, rootURL, lang) {
    const article = element("article", "work-card");
    const link = workLink(work, rootURL, "work-link");
    const cover = element("div", "work-cover");
    const img = coverImage(work, rootURL);
    if (img) cover.append(img);

    const body = element("div", "work-body");
    body.append(
        element("span", "work-category", work.category),
        element("h3", "", work.title),
        element("p", "", workDescription(work, lang)),
        workMeta(work, "work-meta")
    );
    link.append(cover, body);
    article.append(link);
    return article;
}

/** @brief 作品一覧ページの横長カードを生成する。 */
export function createListCard(work, rootURL, lang) {
    const article = element("article", "works-list-item");
    const cover = workLink(work, rootURL, "works-list-cover");
    cover.append(coverImage(work, rootURL) || element("span", "", "NO IMAGE"));

    const content = element("div", "works-list-content");
    const title = element("h2", "works-list-title");
    title.append(workLink(work, rootURL, "", work.title));
    content.append(
        element("span", "works-list-category", work.category),
        title,
        element("p", "works-list-description", workDescription(work, lang)),
        workMeta(work, "works-list-meta", true),
        workLink(work, rootURL, "works-list-detail", lang === "en" ? "View Details" : "作品の詳細を見る")
    );
    article.append(cover, content);
    return article;
}

/** @brief 指定レイアウトで作品を描画する。CSSクラスは旧仕様を維持する。 */
export function renderWorks(container, works, { rootURL, layout, lang }) {
    const createCard = layout === "list" ? createListCard : createGridCard;
    container.replaceChildren(...works.map(work => createCard(work, rootURL, lang)));
}

/** @brief 読み込みエラー時のメッセージを日英の現在言語で表示する。 */
export function renderWorksError(container, lang) {
    container.textContent = lang === "en" ? "Failed to load works." : "作品情報を読み込めませんでした。";
}

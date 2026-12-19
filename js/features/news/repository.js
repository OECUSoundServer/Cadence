/** @file repository.js
 * @brief 共通ニュースHTMLの取得・解析・リンク補正を担当する。
 */
import { HttpError } from "../../core/http.js";
import { sortNews } from "./model.js";

/**
 * @brief 相対リンクをサイトルート基準に補正する。
 * @param {string} href 元のリンク
 * @param {string|URL} rootURL サイトルート
 * @returns {string} 補正後のリンク
 */
export function resolveNewsLink(href, rootURL) {
    // ページ内リンク、外部URL、mailto等は従来通り維持する。
    if (!href || href.startsWith("#") || href.startsWith("//") ||
        /^[a-z][a-z0-9+.-]*:/i.test(href)) return href;
    return new URL(href, rootURL).href;
}

/**
 * @brief HTMLから記事のメタ情報と本文を取り出す。
 * @param {string} html ニュースHTML
 * @param {string|URL} rootURL サイトルート
 * @returns {Array} 日付順のニュース一覧（本文はDOM要素として保持）
 */
export function parseNews(html, rootURL) {
    const doc = new DOMParser().parseFromString(html, "text/html");
    const items = Array.from(doc.querySelectorAll("#news-data > p[data-circle]"));

    const news = items.map(content => {
        for (const link of content.querySelectorAll("a[href]")) {
            const href = link.getAttribute("href");
            if (href) {
                // 外部リンクやページ内リンクの属性値を変更しない。
                const resolved = resolveNewsLink(href, rootURL);
                if (resolved !== href) link.setAttribute("href", resolved);
            }
        }

        return {
            date: content.dataset.date || "",
            circle: content.dataset.circle,
            content
        };
    });

    return sortNews(news);
}

/**
 * @brief ニュースHTMLを取得して記事一覧を返す。
 * @param {string|URL} source ニュースHTMLの取得先
 * @param {string|URL} rootURL サイトルート
 * @returns {Promise<Array>} ニュース一覧
 */
export async function loadNews(source, rootURL) {
    const response = await fetch(source);
    if (!response.ok) throw new HttpError(response, source);
    return parseNews(await response.text(), rootURL);
}

/** @file model.js
 * @brief ニュースの絞り込み・並び順・表示件数を管理する。
 */

/** 選択可能なサークル。common は両サークルに表示される記事用。 */
export const NEWS_CIRCLES = Object.freeze(["all", "cadence", "nyarphy"]);

/** トップページの表示件数。 */
export const NEWS_PAGE_SIZE = 5;

/**
 * @brief 初期表示サークルを決める。URLの有効な指定を優先する。
 * @param {string} search URLの検索文字列
 * @param {string} defaultCircle ページ既定のサークル
 * @returns {string} 表示対象
 */
export function resolveCircle(search, defaultCircle = "all") {
    const requested = new URLSearchParams(search).get("circle");
    if (NEWS_CIRCLES.includes(requested)) return requested;
    return NEWS_CIRCLES.includes(defaultCircle) ? defaultCircle : "all";
}

/**
 * @brief 日付の新しい順に並べる。同日の記事は元の順序を保つ。
 * @param {Array} news ニュース一覧
 * @returns {Array} 並べ替えた新しい配列
 */
export function sortNews(news) {
    return [...news].sort((a, b) => b.date.localeCompare(a.date));
}

/**
 * @brief サークルに一致する記事と表示件数を求める。
 * @param {Array} news 並べ替え済みニュース一覧
 * @param {string} circle サークル
 * @param {boolean} showAll 全件表示するか
 * @returns {{visible: Array, total: number, hasMore: boolean}} 表示対象と件数
 */
export function selectNews(news, circle, showAll = false) {
    const filtered = news.filter(item =>
        circle === "all" || item.circle === circle || item.circle === "common"
    );

    return {
        visible: showAll ? filtered : filtered.slice(0, NEWS_PAGE_SIZE),
        total: filtered.length,
        hasMore: !showAll && filtered.length > NEWS_PAGE_SIZE
    };
}

/**
 * @brief 一覧ページのURLを生成して現在のサークル選択を引き継ぐ。
 * @param {string|URL} rootURL サイトのルートURL
 * @param {string} circle 現在のサークル
 * @returns {URL} 遷移先
 */
export function createMoreURL(rootURL, circle) {
    const url = new URL("news.html", rootURL);
    if (circle !== "all") url.searchParams.set("circle", circle);
    return url;
}

/** @file news.js
 * @brief 各ページ共通のニュース初期化・操作制御。
 */
import { onDomReady } from "./core/dom.js";
import { NEWS_CIRCLES, resolveCircle, selectNews, createMoreURL } from "./features/news/model.js";
import { loadNews } from "./features/news/repository.js";
import { renderNews, renderFilters, renderMoreButton, renderNewsError } from "./features/news/renderer.js";

/** @brief HTMLのdata属性から設定を読み込み、表示と操作を接続する。 */
export async function initNews() {
    const container = document.getElementById("news-list");
    if (!container) return;

    const moreButton = document.getElementById("news-more-button");
    const filterButtons = document.querySelectorAll("[data-news-filter]");
    const showAll = container.dataset.newsShowAll === "true";
    let currentCircle = resolveCircle(window.location.search, container.dataset.newsCircle);
    let allNews, rootURL;

    try {
        rootURL = new URL(container.dataset.newsRoot || "./", document.baseURI);
        const source = new URL(container.dataset.newsSource || "new.html", document.baseURI);
        allNews = await loadNews(source, rootURL);
        if (!allNews.length) console.warn("[NEWS] ニュースが0件です。new.html の data-circle を確認してください。");
    } catch (error) {
        console.error("[NEWS] 読み込み失敗:", error);
        renderNewsError(container, moreButton);
        return;
    }

    // 現在の条件から表示内容を作り直す。再取得はしない。
    function update() {
        const result = selectNews(allNews, currentCircle, showAll);
        renderFilters(filterButtons, currentCircle);
        renderNews(container, result.visible);
        renderMoreButton(moreButton, createMoreURL(rootURL, currentCircle), result.hasMore);
    }

    for (const button of filterButtons) {
        button.addEventListener("click", () => {
            const circle = button.dataset.newsFilter || "all";
            if (!NEWS_CIRCLES.includes(circle)) return;
            currentCircle = circle;
            update();
        });
    }

    if (moreButton?.tagName.toLowerCase() === "button") {
        moreButton.addEventListener("click", () => {
            const target = moreButton.dataset.targetURL;
            if (target) window.location.href = target;
        });
    }

    update();
}

onDomReady(initNews);

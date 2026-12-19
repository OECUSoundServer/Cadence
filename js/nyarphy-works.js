/** @file nyarphy-works.js @brief にゃーふぃー作品一覧の初期化・言語変更制御。 */
import { onDomReady } from "./core/dom.js";
import { selectWorks } from "./features/nyarphy-works/model.js";
import { loadWorks } from "./features/nyarphy-works/repository.js";
import { renderWorks, renderWorksError } from "./features/nyarphy-works/renderer.js";

/** @brief ページ設定に従って作品を取得し、表示を初期化する。 */
export async function initWorks() {
    const container = document.getElementById("works-list");
    if (!container || container.dataset.ready) return;
    container.dataset.ready = "true";

    const limit = Number(container.dataset.worksLimit || 0);
    const layout = container.dataset.worksLayout || "grid";
    let rootURL, works = [];
    let status = "loading";

    // 言語変更はデータ再取得せず、現在の状態を再描画する。
    function render() {
        const lang = document.documentElement.lang === "en" ? "en" : "ja";
        if (status === "error") renderWorksError(container, lang);
        if (status === "ready") {
            renderWorks(container, selectWorks(works, limit), { rootURL, layout, lang });
        }
    }

    // ボタンに直接依存せず、既存i18nの言語変更通知を受け取る。
    document.addEventListener("nyarphy:languagechange", render);

    try {
        rootURL = new URL(container.dataset.worksRoot || "../", document.baseURI);
        works = await loadWorks(rootURL);
        status = "ready";
    } catch (error) {
        console.error("Works loading error:", error);
        status = "error";
    }
    render();
}

onDomReady(initWorks);

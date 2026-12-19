/** @file albumNav.js @brief 作品詳細ページの前後ナビゲーションを初期化する。 */
import { onDomReady } from "./core/dom.js";
import { findNeighbors } from "./features/album-nav/model.js";
import { loadAlbums, PORTFOLIO_URL } from "./features/album-nav/repository.js";
import { renderAlbumNav } from "./features/album-nav/renderer.js";

export async function initAlbumNav() {
    if (!/\/(CADB?)-\d{4}\.html$/.test(location.pathname)) return;
    try {
        renderAlbumNav(findNeighbors(await loadAlbums(),location.href,PORTFOLIO_URL));
    } catch (error) {
        // 一覧取得に失敗しても作品詳細そのものは利用できる。
        console.warn("[ALBUM NAV] 作品一覧を読み込めませんでした。",error);
    }
}
onDomReady(initAlbumNav);

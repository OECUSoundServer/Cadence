/** @file renderer.js @brief 既存デザインの作品ナビゲーションを生成する。 */
import { injectStylesOnce } from "./styles.js";

function createLink(item,label) {
    const link = document.createElement("a");
    const labelNode = document.createElement("span");
    labelNode.className = "label_nav";
    labelNode.textContent = label;
    const title = document.createElement("span");
    title.className = "title_nav";
    title.textContent = item ? item.title || item.id : "なし";
    if (item) link.href = item.url;
    else {
        link.className = "disabled";
        link.setAttribute("aria-disabled","true");
    }
    link.append(labelNode,title);
    return link;
}

export function renderAlbumNav(neighbors) {
    if (!neighbors || document.querySelector(".album-nav")) return;
    injectStylesOnce();
    const nav = document.createElement("nav");
    nav.className = "album-nav";
    nav.setAttribute("aria-label","前後の作品");
    nav.append(createLink(neighbors.previous,"← 前の作品"),createLink(neighbors.next,"次の作品 →"));
    const footer = document.getElementById("footer");
    if (footer?.parentElement) footer.parentElement.insertBefore(nav,footer);
    else document.body.appendChild(nav);
}

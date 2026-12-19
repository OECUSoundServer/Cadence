/** @file product-renderer.js @brief DLCの作品名・メタ情報・ジャケット・リンク・アイコン表示。 */
import { safeLink } from "../../core/url.js";
const $=id=>document.getElementById(id);
function text(id,value) {
    const node=$(id);
    if(node)node.textContent=value;
}
function meta(id,value) {
    $(id)?.setAttribute("content",value);
}

/** @brief 商品の基本情報を既存のDOMに反映する。 */
export function renderProduct(data) {
    const title=data.pageTitle||`Cadence｜DLC(${data.title})`;
    const description=data.description||`${data.title}のDLCを入手できます。`;
    document.title=title;
    meta("og-title",title);
    meta("twitter-title",title);
    meta("og-description",description);
    meta("twitter-description",description);
    text("download-title",data.title||"");
    text("download-thanks",`「${data.title||""}」をご購入いただきありがとうございます。`);
    renderCover(data);
    renderDetailLink(data);
    renderIcon(data.icon);
}

function renderCover(data) {
    const cover=$("download-cover");
    if(!cover)return;
    const area=cover.closest(".download-cover-wrap")||cover.closest(".download-cover-area");
    const src=safeLink(data.cover,"");
    if(area)area.hidden=!src;
    cover.hidden=!src;
    if(src) {
        cover.src=src;
        cover.alt=data.title||"";
    }
}

function renderDetailLink(data) {
    const link=$("download-detail-link");
    if(!link)return;
    const url=safeLink(data.page,"");
    link.hidden=!url;
    if(url)link.href=url;
    else link.removeAttribute("href");
}

function renderIcon(icon) {
    const root=$("download-icon");
    if(!root)return;
    root.replaceChildren();
    root.hidden=true;
    if(!icon)return;
    if(icon.type==="fa") {
        const element=document.createElement("i");
        element.className=icon.class||"";
        root.appendChild(element);
    } else if(icon.type==="image") {
        const src=safeLink(icon.src,"");
        if(!src)return;
        const image=document.createElement("img");
        image.src=src;
        image.alt=icon.alt||"";
        root.appendChild(image);
    } else if(icon.type==="emoji"&&icon.text) {
        root.textContent=icon.text;
    } else return;
    root.hidden=false;
}

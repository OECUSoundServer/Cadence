/** @file download-page.js @brief DLCページの初期化・アクセス確認・表示制御。 */
import { onDomReady } from "./core/dom.js";
import { readAccess } from "./features/download/session.js";
import { loadDownload } from "./features/download/repository.js";
import { renderProduct } from "./features/download/product-renderer.js";
import { renderTracks } from "./features/download/track-renderer.js";
import { renderFiles } from "./features/download/file-renderer.js";
import { renderZipPassword } from "./features/download/password-renderer.js";

function redirect() {
    window.location.replace("./dl.html");
}

/** @brief 認証条件を確認してから商品情報を取得・描画する。 */
export async function initDownloadPage() {
    const token=new URLSearchParams(window.location.search).get("t");
    if(!token){redirect();return;}
    let access;
    try {
        access=readAccess(token,{referrer:document.referrer,origin:window.location.origin,storage:window.sessionStorage});
    } catch { /* セッションストレージが利用できない場合はアクセスを拒否する。 */ }
    if(!access){redirect();return;}

    try {
        const data=await loadDownload(token);
        if(!data){redirect();return;}
        renderProduct(data);
        renderTracks(data);
        renderFiles(data.files);
        renderZipPassword(access);
        const page=document.getElementById("download-page");
        if(page)page.hidden=false;
    } catch {
        // 認証情報や商品固有の情報をログへ出さない。
        console.warn("[DLC] 商品ページの表示に失敗しました。");
        redirect();
    }
}

onDomReady(initDownloadPage);

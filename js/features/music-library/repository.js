/** @file repository.js @brief 楽曲データと既存作品詳細リンクの取得。 */
import { fetchJson } from "../../core/http.js";

/**
 * @brief 楽曲と作品情報を取得する。作品情報取得失敗時も検索自体は継続する。
 * @returns {Promise<{tracks: Array, links: Map<string,string>}>}
 */
export async function loadLibrary() {
    const tracks=await fetchJson(new URL("../../../data.json",import.meta.url),{cache:"no-store"});
    const links=new Map();
    try {
        const items=await fetchJson(new URL("../../../data/items.json",import.meta.url),{cache:"no-store"});
        for(const [code,item] of Object.entries(items)){
            if(typeof item?.detail!=="string"||!item.detail)continue;
            const url=new URL(item.detail,document.baseURI);
            if(["http:","https:"].includes(url.protocol)&&url.origin===location.origin)links.set(code,url.href);
        }
    }catch(error){console.warn("[music-library] 作品詳細情報を取得できませんでした",error);}
    // 型番の対応が確認できている既存作品ページ。
    if(!links.has("CAD-0001"))links.set("CAD-0001",new URL("../../../portfolio/fatty.html",import.meta.url).href);
    return {tracks,links};
}

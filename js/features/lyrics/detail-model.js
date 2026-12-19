/** @file detail-model.js @brief 詳細に表示する収録情報・関連曲・一覧へのリンク。 */
import { getLanguages, isPublished } from "./model.js";

/** @brief 空の収録データ（共通ロゴだけの仮データを含む）は作品として表示しない。 */
export function hasRelease(release) {
    return Boolean(release && ["catalog","title","event","date","url","format"]
        .some(key=>typeof release[key]==="string" && release[key].trim()));
}

/** @brief 同じ管理番号の公開済み曲のみを抽出する。番号がなければ推測しない。 */
export function relatedLyrics(songs,id,now=Date.now()) {
    const catalog=songs[id]?.release?.catalog?.trim();
    if(!catalog)return [];
    return Object.entries(songs).filter(([key,song])=>key!==id &&
        song?.release?.catalog?.trim()===catalog && isPublished(song.publish?.page,now) &&
        getLanguages(song,{now}).length>0)
        .map(([key,song])=>({id:key,title:song.title||"無題"}));
}

/** @brief 一覧から遷移した場合、同一オリジン・同一パスの検索条件を引き継ぐ。 */
export function listReturnURL(current,referrer) {
    const list=new URL("index.html",current);
    try {
        const previous=new URL(referrer);
        if(previous.origin===list.origin && previous.pathname===list.pathname)
            list.search=previous.search;
    } catch { /* 直接アクセス、参照元なし */ }
    return list.href;
}

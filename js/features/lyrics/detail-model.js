/** @file detail-model.js @brief 詳細に表示する収録情報・関連曲・一覧へのリンク。 */
import { getLanguages, isPublished } from "./model.js";
import { lyricEntries, recordingsFor } from "./recording-model.js";

/** @brief 空の収録データ（共通ロゴだけの仮データを含む）は作品として表示しない。 */
export function hasRelease(release) {
    return Boolean(release && ["catalog","title","event","date","url","format"]
        .some(key=>typeof release[key]==="string" && release[key].trim()));
}

/** @brief 選択中の収録作品に属する公開済み歌詞を抽出する。
 * @param {Object} release 選択中の収録情報。null は収録なし。
 */
export function relatedLyrics(songs,id,now=Date.now(),release=songs[id]?.release) {
    const catalog=release?.catalog?.trim();
    if(!catalog)return [];
    const result=[];
    for(const [key,song] of Object.entries(songs)) {
        if(key===id || !song || !isPublished(song.publish?.page,now))continue;
        if(Array.isArray(song.recordings)) {
            // 同一曲は一度だけ表示し、該当音源・歌詞・収録位置へ直接遷移する。
            let match;
            for(const [lang,lyric] of lyricEntries(song)) {
                if(!isPublished(lyric.publish,now))continue;
                for(const recording of recordingsFor(song,lang,now)) {
                    const releases=Array.isArray(recording.releases)?recording.releases.filter(x=>x&&typeof x==="object"):[];
                    const index=releases.findIndex(r=>r.catalog?.trim()===catalog);
                    if(index>=0) {match={id:key,title:recording.title||song.title||"無題",lang,recordingId:recording.id,releaseIndex:index};break;}
                }
                if(match)break;
            }
            if(match)result.push(match);
        } else if(song.release?.catalog?.trim()===catalog && getLanguages(song,{now}).length>0) {
            result.push({id:key,title:song.title||"無題"});
        }
    }
    return result;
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

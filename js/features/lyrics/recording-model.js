/** @file recording-model.js @brief 歌詞と歌唱音源の独立管理。旧形式は変更しない。 */
import {isPublished,getLanguageLabel} from "./model.js";
const visible=(o,now)=>o && !o.hidden && isPublished(o.publish,now);

/** @brief 歌詞IDは言語コードと独立。旧 languages も利用可能。 */
export function lyricEntries(song) {
    const source=song.lyrics ?? song.languages ?? {};
    return Object.entries(source).filter(([,v])=>v && typeof v==="object" && !v.hidden)
        .map(([id,v])=>[id,{...v,language:v.language||id,name:v.name||getLanguageLabel(v.language||id)}]);
}

/** @brief 公開済み音源のみ。旧形式の曖昧な歌唱情報は自動分割しない。 */
export function recordingsFor(song,lyricsId,now=Date.now()) {
    return (Array.isArray(song.recordings)?song.recordings:[]).filter(r=>
        visible(r,now) && typeof r.id==="string" && r.id &&
        (r.lyricsId===lyricsId || (Array.isArray(r.lyricsIds)&&r.lyricsIds.includes(lyricsId))));
}

/** @brief 音源別MVを優先し、未登録なら楽曲共通MVを表示する。
 * @details 空配列や非公開の音源別MVが明示されている場合は共通MVへ切り替えない。
 *          共通MVは歌唱言語を保証しないため、共通MVと明記する。
 */
export function recordingVideos(song, recording) {
    if (recording && (Object.hasOwn(recording,"video") || Object.hasOwn(recording,"videos"))) {
        return {video:recording.video, videos:recording.videos};
    }
    const common = v => v && typeof v==="object" ? {...v,label:v.label ? `共通MV：${v.label}` : v.lang ? `共通MV：${getLanguageLabel(v.lang) || v.lang}` : "共通MV"} : v;
    return {video:common(song.video), videos:Array.isArray(song.videos)?song.videos.map(common):undefined};
}

/** @brief 音源固有情報を描画用の旧形式へ投影する。MVのみ楽曲共通情報を利用できる。 */
export function recordingView(song,recording,releaseIndex=0) {
    if(!Array.isArray(song.recordings))return song;
    const r=recording||{};
    const releases=Array.isArray(r.releases)?r.releases.filter(x=>x&&typeof x==="object"):[];
    return {...song, title:r.title||song.title, originalTitle:song.title, vocal:r.vocal, arranger:r.arranger??song.arranger,
        lyricist:r.lyricist??song.lyricist, release:releases[releaseIndex], releaseText:undefined,
        published:undefined, ...recordingVideos(song,recording), releases};
}

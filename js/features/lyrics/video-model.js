/** @file video-model.js @brief 旧MV設定と複数バージョンの共通解析。 */
import { getLanguageLabel, isPublished } from "./model.js";
import { safeLink } from "../../core/url.js";

const VIDEO_TYPES=new Set(["youtube","iframe","file"]);

/**
 * @brief 表示できるMVを旧形式 video と追加形式 videos から取得する。
 * @details 旧形式を先頭に維持し、追加分はJSONの登録順とする。
 *          公開前・非表示・不正な設定は除外する。歌詞言語とは独立して扱う。
 */
export function getVideos(song,now=Date.now()) {
    if(!isPublished(song?.publish?.page,now))return [];
    const candidates=[song?.video,...(Array.isArray(song?.videos)?song.videos:[])];
    const result=[];
    for(const [index,video] of candidates.entries()) {
        if(!video || typeof video!=="object" || video.hidden || !isPublished(video.publish,now))continue;
        const url=safeLink(video.url,"").trim();
        const type=video.type||"iframe";
        if(!url || !VIDEO_TYPES.has(type))continue;
        const lang=typeof video.lang==="string"?video.lang.trim().toLowerCase():"";
        const label=typeof video.label==="string"?video.label.trim():"";
        result.push({url,type,lang,hasLabel:Boolean(label||lang),label:label||getLanguageLabel(lang)||
            (index===0?"オリジナル版":`MV ${index}`)});
    }
    return result;
}

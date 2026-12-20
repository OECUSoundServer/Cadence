/** @file list-model.js @brief 歌詞一覧のメタ情報検索・絞り込み・ページ分割。 */
import { normalizeText, tokenize } from "../../core/search-text.js";
import { getLanguageLabel, getLanguages, joinNames, parseDate } from "./model.js";

import { lyricEntries, recordingsFor, recordingView } from "./recording-model.js";
import { isPublished } from "./model.js";
import { getVideos } from "./video-model.js";

export const LYRICS_PAGE_SIZE="12";
export const LYRICS_FIELDS=["all","title","credits","release","tag"];
export const LYRICS_SORTS=["year-desc","year-asc","title-asc","title-desc"];
export const LYRICS_SIZES=["12","24","all"];
export const LYRICS_VIEWS=["cards","compact"];
const collator=new Intl.Collator("ja",{numeric:true,sensitivity:"base"});

function names(value) {
    return (Array.isArray(value)?value:[value]).filter(v=>typeof v==="string"&&v.trim()).map(v=>v.trim());
}

export function prepareLyricsList(songs,now=Date.now()) {
    return Object.entries(songs).filter(([,song])=>song && typeof song==="object" && !Array.isArray(song))
        .map(([id,song])=>{
            const modern=Array.isArray(song.recordings);
            const langEntries=modern?lyricEntries(song).filter(([,l])=>isPublished(l.publish,now)):getLanguages(song,{now});
            const recordings=modern?[...new Set(langEntries.flatMap(([id])=>recordingsFor(song,id,now)))]:[];
            const views=recordings.map(r=>recordingView(song,r));
            const releases=views.flatMap(v=>v.releases);
            const vocals=modern?[...new Set(recordings.flatMap(r=>names(r.vocal)))]:names(song.vocal);
            const languages=[...new Set(langEntries.map(([code,l])=>l.language||code))];
            const hasMv=modern?views.some(v=>getVideos(v,now).length>0):getVideos(song,now).length>0;
            const tags=names(song.tags);
            const date=parseDate(song.release?.date);
            const year=date===null?0:Number(new Intl.DateTimeFormat("ja-JP",{timeZone:"Asia/Tokyo",year:"numeric"}).formatToParts(date).find(part=>part.type==="year")?.value);
            const record={id,song,title:song.title||"",lyricist:joinNames(song.lyricist,""),
                lyricists:names(song.lyricist),arranger:joinNames(song.arranger,""),vocal:joinNames(vocals,""),
                release:modern?[...new Set(releases.map(r=>r.catalog||r.title).filter(Boolean))].join(" / "):song.release?.catalog||song.release?.title||"",year,date,event:song.release?.event||"",
                languages,langEntries,hasMv,tags};
            record.visualTags=[...new Set([...languages.map(code=>getLanguageLabel(code)),...(hasMv?["MVあり"]:[]),...tags])];
            const fields={
                title:[record.title,...recordings.map(r=>r.title)].filter(Boolean).join(" "),
                credits:[record.lyricist,record.arranger,record.vocal,joinNames(song.composer,""),...recordings.flatMap(r=>names(r.arranger))].join(" "),
                release:[record.release,song.release?.title,song.release?.date,record.event,year||"",...releases.flatMap(r=>[r.catalog,r.title,r.date])].join(" "),
                tag:[...languages,...record.visualTags,...(hasMv?["mv","動画","mvあり"]:["mvなし","動画なし"])].join(" ")
            };
            record.searchFields=Object.fromEntries(Object.entries(fields).map(([key,value])=>[key,normalizeText(value)]));
            record.searchText=normalizeText(Object.values(fields).join(" "));
            return record;
        });
}

export function selectLyricsList(records,{query="",field="all",lyricist="",year="",language="",mv="",tags=new Set(),match="all",sort="year-desc"}={}) {
    const terms=tokenize(query);
    const result=records.filter(record=>{
        const target=field==="all"?record.searchText:record.searchFields[field]??record.searchText;
        const matches=[...tags].map(tag=>record.visualTags.includes(tag));
        return terms.every(term=>target.includes(term)) &&
            (!lyricist||record.lyricists.includes(lyricist)||record.lyricist===lyricist) &&
            (!year||(year==="unknown"?record.date===null:String(record.year)===year)) &&
            (!language||record.languages.includes(language)) &&
            (!mv||String(record.hasMv)===mv) &&
            (!matches.length||(match==="any"?matches.some(Boolean):matches.every(Boolean)));
    });
    return result.sort((a,b)=>{
        if(sort==="title-asc"||sort==="title-desc") return collator.compare(a.title,b.title)*(sort==="title-desc"?-1:1);
        // 発表日が不明な曲は新旧どちらでも末尾にする。
        if(a.date===null||b.date===null) return a.date===b.date?0:a.date===null?1:-1;
        return (a.date-b.date)*(sort==="year-asc"?1:-1);
    });
}

export function filterOptions(records) {
    const unique=values=>[...new Set(values.filter(Boolean))].sort((a,b)=>collator.compare(a,b));
    const years=unique(records.map(row=>row.year?String(row.year):"")).sort((a,b)=>Number(b)-Number(a));
    if(records.some(row=>row.date===null)) years.push("unknown");
    return {lyricists:unique(records.flatMap(row=>row.lyricists)),years,
        languages:unique(records.flatMap(row=>row.languages)),tags:unique(records.flatMap(row=>row.visualTags))};
}

/** @brief 設定された表示件数に応じ、ページ範囲を有効な値に補正する。 */
export function paginateLyrics(rows,page=1,size=LYRICS_PAGE_SIZE) {
    const n=size==="all"?Math.max(rows.length,1):LYRICS_SIZES.includes(String(size))?Number(size):Number(LYRICS_PAGE_SIZE);
    const pages=Math.max(1,Math.ceil(rows.length/n));
    const current=Math.min(pages,Math.max(1,Number.isFinite(Number(page))?Math.trunc(Number(page)):1));
    const start=(current-1)*n;
    return {items:rows.slice(start,start+n),page:current,pages,count:rows.length,
        start:rows.length?start+1:0,end:Math.min(rows.length,start+n)};
}

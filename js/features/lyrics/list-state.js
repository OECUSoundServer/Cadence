/** @file list-state.js @brief 歌詞検索条件とURLの相互変換。 */
import { LYRICS_FIELDS, LYRICS_SORTS, LYRICS_SIZES, LYRICS_VIEWS, LYRICS_PAGE_SIZE } from "./list-model.js";

export function defaultLyricsState() {
    return {query:"",field:"all",lyricist:"",year:"",language:"",mv:"",sort:"year-desc",
        size:LYRICS_PAGE_SIZE,view:"cards",match:"all",tags:new Set(),page:1};
}

export function readLyricsState(href,options) {
    const query=new URL(href).searchParams;
    const state=defaultLyricsState();
    const valid=(key,values,fallback="")=>values.includes(query.get(key))?query.get(key):fallback;
    state.query=query.get("q")||"";
    state.field=valid("field",LYRICS_FIELDS,state.field);
    state.lyricist=valid("lyricist",options.lyricists);
    state.year=valid("year",options.years);
    state.language=valid("lang",options.languages);
    state.mv=valid("mv",["true","false"]);
    state.sort=valid("sort",LYRICS_SORTS,state.sort);
    state.size=valid("size",LYRICS_SIZES,state.size);
    state.view=valid("view",LYRICS_VIEWS,state.view);
    state.match=valid("match",["all","any"],state.match);
    state.tags=new Set(query.getAll("tag").filter(tag=>options.tags.includes(tag)));
    state.page=Number(query.get("page")||1);
    return state;
}

export function lyricsStateURL(href,state) {
    const url=new URL(href);
    const fields={q:"query",field:"field",lyricist:"lyricist",year:"year",lang:"language",
        mv:"mv",sort:"sort",size:"size",view:"view",match:"match",page:"page"};
    const defaults=defaultLyricsState();
    for(const [param,key] of Object.entries(fields)){
        url.searchParams.delete(param);
        if(state[key]!==defaults[key] && state[key]!=="" && state[key]!=null) url.searchParams.set(param,String(state[key]));
    }
    url.searchParams.delete("tag");
    for(const tag of state.tags) url.searchParams.append("tag",tag);
    return url;
}

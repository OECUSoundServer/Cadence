/** @file model.js @brief 作品一覧の検索・絞り込み・並べ替え・URL状態。 */
import { normalizeText, tokenize } from "../../core/search-text.js";
export const PAGE_SIZE = 12;
const NEW_DAYS = 14;
const collator = new Intl.Collator("ja", {numeric:true, sensitivity:"base"});
const SORTS = ["newest","oldest","title-asc","title-desc"];
const SIZES = ["12","24","48","all"];
const FIELDS = ["all","title","caption","tag"];

/** @brief 発行日が未来または過去14日以内か判定する。 */
export function isNewItem(dateStr, now = new Date()) {
    if (!dateStr) return false;
    const date = new Date(dateStr);
    if (Number.isNaN(date.getTime())) return false;
    const day = d => Date.UTC(d.getFullYear(), d.getMonth(), d.getDate());
    return (day(now) - day(date)) / 86400000 <= NEW_DAYS;
}

/** @brief 検索状態の初期値を取得する。 */
export function defaultState() {
    return {categories:[], query:"", field:"all", match:"all", year:"", sort:"newest", size:"12", page:1};
}

/** @brief 発行日のタイムスタンプ（不明はnull）。 */
function timestamp(item) {
    const value = Date.parse(item.date);
    return Number.isFinite(value) ? value : null;
}

/** @brief 日付が不明なデータは昇降順いずれでも末尾へ配置する。 */
function compareDate(a,b,direction) {
    const x=timestamp(a), y=timestamp(b);
    if (x===null || y===null) return x===y?0:x===null?1:-1;
    return (x-y)*direction;
}

/** @brief データを新しい順に整列する。元の配列は変更しない。 */
export function prepareItems(items) {
    if (!Array.isArray(items)) throw new TypeError("作品データの形式が不正です。");
    return [...items].sort((a,b)=>compareDate(a,b,-1));
}

/** @brief 発行年をデータから取得する。 */
export function getYears(items) {
    return [...new Set(items.map(i=>timestamp(i)===null?"":String(i.date).slice(0,4)).filter(y=>/^\d{4}$/.test(y)))].sort((a,b)=>Number(b)-Number(a));
}

/** @brief キーワード・タグ・年を組み合わせて全データから絞り込む。 */
export function filterItems(items, criteria, now = new Date(), labels = new Map()) {
    const state = {...defaultState(), ...criteria};
    const terms = tokenize(state.query);
    return items.filter(item => {
        const tags = [...(item.categories || []), ...(isNewItem(item.date,now)?["new"]:[])];
        const matches = state.categories.map(category => tags.includes(category));
        if (matches.length && !(state.match==="any"?matches.some(Boolean):matches.every(Boolean))) return false;
        if (state.year && (timestamp(item)===null || String(item.date).slice(0,4)!==state.year)) return false;
        const title=normalizeText(item.title);
        const caption=normalizeText((item.captions||[]).join(" "));
        const tag=normalizeText(tags.flatMap(t=>[t,labels.get(t)||""]).join(" "));
        const date=normalizeText(item.date);
        const text=state.field==="title"?title:state.field==="caption"?caption:state.field==="tag"?tag:[title,caption,tag,date].join(" ");
        return terms.every(term=>text.includes(term));
    });
}

/** @brief 並べ替え。条件なし・新しい順の初期表示だけ固定作品を先頭にする。 */
export function sortItems(items, state) {
    const result = [...items].sort((a,b)=>{
        if (state.sort==="title-asc"||state.sort==="title-desc") {
            const x=String(a.title||""),y=String(b.title||"");
            if(!x||!y)return x===y?0:!x?1:-1;
            return collator.compare(x,y)*(state.sort==="title-desc"?-1:1);
        }
        return compareDate(a,b,state.sort==="oldest"?1:-1);
    });
    if (!state.categories.length&&!tokenize(state.query).length&&!state.year&&state.sort==="newest") {
        const index=result.findIndex(item=>item.pin);
        if(index>0)result.unshift(result.splice(index,1)[0]);
    }
    return result;
}

/** @brief 表示ページを有効範囲へ補正する。 */
export function paginate(items, page, size = "12") {
    const n=size==="all"?Math.max(1,items.length):SIZES.includes(String(size))?Number(size):PAGE_SIZE;
    const pages=Math.max(1,Math.ceil(items.length/n));
    const number=Number(page);
    const current=Math.min(pages,Math.max(1,Number.isFinite(number)?Math.trunc(number):1));
    const start=(current-1)*n;
    return {items:items.slice(start,start+n),page:current,pages,count:items.length,start:items.length?start+1:0,end:Math.min(start+n,items.length)};
}

/** @brief 旧cat・categoryと複数categoryを読み込む。旧catが有効なら優先。 */
export function readState(url, categories) {
    const p=new URL(url).searchParams;
    const lookup=new Map(categories.filter(v=>v!=="All").map(value=>[value.toLowerCase(),value]));
    const valid=values=>[...new Set(values.map(value=>lookup.get((value||"").trim().toLowerCase())).filter(Boolean))];
    const legacyValues=p.getAll("cat");
    const legacy=valid(legacyValues);
    const legacyAll=legacyValues.some(value=>value.trim().toLowerCase()==="all");
    const state=defaultState();
    state.categories=legacy.length?legacy:legacyAll?[]:valid(p.getAll("category"));
    state.query=p.get("q")||"";
    state.field=FIELDS.includes(p.get("field"))?p.get("field"):"all";
    state.year=/^\d{4}$/.test(p.get("year")||"")?p.get("year"):"";
    state.match=p.get("match")==="any"?"any":"all";
    state.sort=SORTS.includes(p.get("sort"))?p.get("sort"):"newest";
    state.size=SIZES.includes(p.get("size"))?p.get("size"):"12";
    state.page=Number(p.get("page")||1);
    return state;
}

/** @brief URLへすべての検索状態を保存する。無関係なパラメータは残す。 */
export function stateURL(href,state) {
    const url=new URL(href);
    for(const key of ["cat","category","q","field","year","match","sort","size","page"])url.searchParams.delete(key);
    for(const cat of state.categories)url.searchParams.append("category",cat);
    for(const [key,value,initial] of [
        ["q",state.query,""],["field",state.field,"all"],["year",state.year,""],["match",state.match,"all"],
        ["sort",state.sort,"newest"],["size",state.size,"12"],["page",String(state.page),"1"]
    ])if(value&&value!==initial)url.searchParams.set(key,value);
    return url;
}

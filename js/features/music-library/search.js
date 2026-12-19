/**
 * @file search.js
 * @brief 楽曲データの正規化・検索・絞り込み・並べ替えを担当する。
 * @details DOMや通信に依存しないため、他ページや自動テストでも利用できる。
 */
import { normalizeText, tokenize } from "../../core/search-text.js";
export { normalizeText, tokenize };

export const COLUMNS = Object.freeze(["型番","アルバム名","曲名","原曲名","番号","アーティスト名","発行日"]);
const collator = new Intl.Collator("ja", {numeric: true, sensitivity: "base"});

/** @brief YYYY-MM-DD / YYYY/M/D 形式の発行日を厳密に解析する。 */
export function parseDate(value) {
    const match = String(value ?? "").match(/^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})$/);
    if (!match) return null;
    const [year,month,day] = match.slice(1).map(Number);
    const date = new Date(Date.UTC(year,month-1,day));
    if (date.getUTCFullYear()!==year || date.getUTCMonth()!==month-1 || date.getUTCDate()!==day) return null;
    return { year, month, day, timestamp: date.getTime() };
}

/** @brief 検索用データを生成する。型番がない作品もアルバム名で区別する。 */
export function prepareRows(data) {
    if (!Array.isArray(data)) throw new TypeError("楽曲データの形式が不正です。");
    return data.map((item,index) => {
        const fields = Object.fromEntries(COLUMNS.map(key=>[key,String(item?.[key] ?? "")]));
        const date = parseDate(fields["発行日"]);
        const albumKey = JSON.stringify([fields["型番"],fields["アルバム名"]]);
        const normalized = Object.fromEntries(COLUMNS.map(key=>[key,normalizeText(fields[key])]));
        // YYYY/MM/DDの表記でも検索できるようにする。
        if (date) normalized["発行日"] += " " + formatDate(fields["発行日"]);
        return { fields, date, albumKey, normalized, allText:Object.values(normalized).join(" "), index };
    });
}

/** @brief 表示用に発行日の書式を統一する。 */
export function formatDate(value) {
    const d=parseDate(value);
    return d ? d.year+"/"+String(d.month).padStart(2,"0")+"/"+String(d.day).padStart(2,"0") : String(value ?? "");
}

/** @brief キーワード・指定列・アルバム・アーティスト・年を組み合わせて検索する。 */
export function filterRows(rows, criteria = {}) {
    const terms=tokenize(criteria.query);
    const field=COLUMNS.includes(criteria.field)?criteria.field:null;
    return rows.filter(row=>{
        if (criteria.album && row.albumKey!==criteria.album) return false;
        if (criteria.artist && row.fields["アーティスト名"]!==criteria.artist) return false;
        if (criteria.year && String(row.date?.year ?? "")!==String(criteria.year)) return false;
        const text=field ? row.normalized[field] : row.allText;
        return terms.every(term=>text.includes(term));
    });
}

/** @brief 未入力値は末尾へ。番号・型番は自然順、日付は時系列で比較する。 */
export function sortRows(rows, key="発行日", direction="desc") {
    if (!COLUMNS.includes(key)) key="発行日";
    const dir=direction==="asc"?1:-1;
    const missing=(row,k)=>k==="発行日"? !row.date : !row.fields[k].trim()||row.fields[k]==="-";
    function compare(a,b,k,order) {
        const am=missing(a,k),bm=missing(b,k);
        if(am!==bm)return am?1:-1;
        if(am)return 0;
        if(k==="発行日")return (a.date.timestamp-b.date.timestamp)*order;
        return collator.compare(a.fields[k],b.fields[k])*order;
    }
    return [...rows].sort((a,b)=>compare(a,b,key,dir)
        ||compare(a,b,"型番",1)||compare(a,b,"アルバム名",1)
        ||compare(a,b,"番号",1)||a.index-b.index);
}

/** @brief 入力済みデータから絞り込み候補を重複なく生成する。 */
export function getOptions(rows) {
    const albums=new Map(),artists=new Set(),years=new Set();
    for(const row of rows){
        const code=row.fields["型番"], name=row.fields["アルバム名"];
        albums.set(row.albumKey, [code&&code!=="-"?code:"",name&&name!=="-"?name:"アルバム未登録"].filter(Boolean).join(" / "));
        if(row.fields["アーティスト名"])artists.add(row.fields["アーティスト名"]);
        if(row.date)years.add(String(row.date.year));
    }
    return {
        albums:[...albums].sort((a,b)=>collator.compare(a[1],b[1])),
        artists:[...artists].sort(collator.compare),
        years:[...years].sort((a,b)=>Number(b)-Number(a))
    };
}

/** @brief ページ番号を補正し、表示対象を取得する。 */
export function paginate(rows,page,size) {
    const count=rows.length;
    if(size==="all")return {rows,page:1,pages:1,start:count?1:0,end:count,count};
    const n=[25,50,100].includes(Number(size))?Number(size):25;
    const pages=Math.max(1,Math.ceil(count/n));
    const current=Math.max(1,Math.min(pages,Math.trunc(Number(page))||1));
    const from=(current-1)*n;
    return {rows:rows.slice(from,from+n),page:current,pages,start:count?from+1:0,end:Math.min(from+n,count),count};
}

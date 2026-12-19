/** @file renderer.js @brief 楽曲検索の表と検索条件の描画。 */
import { COLUMNS, formatDate, normalizeText, tokenize } from "./search.js";
import { escapeHtml } from "../../core/text.js";

/**
 * @brief 正規化した文字列の一致部分を元の表示文字列上で強調する。
 * @details 書記素単位で位置を保持し、HTMLエスケープ後にマークを挿入する。
 */
export function highlightText(value,query) {
    const raw=String(value??"");
    const terms=tokenize(query);
    if(!terms.length)return escapeHtml(raw);
    const segments=typeof Intl.Segmenter==="function"
        ? [...new Intl.Segmenter("ja",{granularity:"grapheme"}).segment(raw)].map(v=>v.segment)
        : Array.from(raw);
    let normalized="",offset=0;
    const positions=[];
    for(const segment of segments){
        const converted=normalizeText(segment);
        for(let i=0;i<converted.length;i++)positions.push([offset,offset+segment.length]);
        normalized+=converted;offset+=segment.length;
    }
    const ranges=[];
    for(const term of terms){
        let i=0;
        while((i=normalized.indexOf(term,i))!==-1){
            if(positions[i]&&positions[i+term.length-1])ranges.push([positions[i][0],positions[i+term.length-1][1]]);
            i+=term.length;
        }
    }
    ranges.sort((a,b)=>a[0]-b[0]);
    const merged=[];
    for(const range of ranges){
        const last=merged[merged.length-1];
        if(last&&range[0]<=last[1])last[1]=Math.max(last[1],range[1]);
        else merged.push(range);
    }
    let output="",cursor=0;
    for(const [start,end] of merged){
        output+=escapeHtml(raw.slice(cursor,start))+'<mark class="highlight">'+escapeHtml(raw.slice(start,end))+"</mark>";
        cursor=end;
    }
    return output+escapeHtml(raw.slice(cursor));
}

/** @brief セレクトの候補を生成する。 */
export function fillSelect(select, entries, placeholder) {
    select.replaceChildren();
    for(const [value,label] of [["",placeholder],...entries]){
        const option=document.createElement("option");
        option.value=value;option.textContent=label;select.appendChild(option);
    }
}

/** @brief ヘッダーとページ内の検索結果を描画する。 */
export function renderTable(table, page, state, links) {
    const head=COLUMNS.map(key=>{
        const active=key===state.sort;
        const icon=active?(state.direction==="asc"?" ▲":" ▼"):" ↕";
        const aria=active?(state.direction==="asc"?"ascending":"descending"):"none";
        return '<th scope="col" aria-sort="'+aria+'"><button type="button" class="music-sort" data-sort="'+escapeHtml(key)+'">'+escapeHtml(key)+icon+"</button></th>";
    }).join("");
    const body=page.rows.length?page.rows.map(row=>"<tr>"+COLUMNS.map(key=>{
        const value=key==="発行日"?formatDate(row.fields[key]):row.fields[key];
        const query=!state.field||state.field===key?state.query:"";
        const text=highlightText(value,query);
        const link=key==="アルバム名"?links.get(row.fields["型番"]):null;
        return "<td>"+(link?'<a href="'+escapeHtml(link)+'">'+text+"</a>":text)+"</td>";
    }).join("")+"</tr>").join(""):'<tr><td colspan="7" class="music-empty">条件に一致する楽曲がありません。</td></tr>';
    table.innerHTML="<thead><tr>"+head+"</tr></thead><tbody>"+body+"</tbody>";
}

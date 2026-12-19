/** @file model.js @brief お品書き・イベント詳細のデータ結合と価格計算。 */
import { parseEventDates, getCircle } from "../events/model.js";

/** @brief Cadenceの従来URL (?e=ID.html) と通常のIDを取得する。 */
export function readEventId(search,key) {
    const value=new URLSearchParams(search).get(key)?.trim()||"";
    return key==="e"?value.replace(/\.html$/i,"").trim():value;
}

/** @brief JSONオブジェクトの自身のキーだけを参照する。 */
function findRecord(records,id) {
    return records&&typeof records==="object"&&Object.hasOwn(records,id)?records[id]:undefined;
}

/** @brief 表示用の価格に変換。未指定・不正値はnull、無料の0は有効。 */
export function numericPrice(value) {
    if(value==null||typeof value==="boolean"||String(value).trim()==="")return null;
    const price=Number(value);
    return Number.isFinite(price)&&price>=0?price:null;
}

/** @brief マスターとイベント固有の上書きを結合。頒布順はJSONの順。 */
export function mergeLineup(lineup,items) {
    if(!Array.isArray(lineup?.items))throw new TypeError("lineups.json の items が不正です。");
    return lineup.items.flatMap(row=>{
        if(!row||typeof row.id!=="string")return [];
        const master=findRecord(items,row.id);
        if(!master)return [];
        return [{...master,...row,
            caption:row.caption??master.captionDefault,
            releaseText:row.releaseText??master.releaseText,
            memo:row.memo??master.memo,
            setItems:row.setItems??master.setItems,
            setLabel:row.setLabel??master.setLabel,
            squareImage:row.squareImage??master.squareImage,
            priceOld:row.priceOld??master.priceOld,
            links:row.links??master.links
        }];
    });
}

/** @brief マスターの単品価格とセット価格を比較する。価格不明なら表示しない。 */
export function calcSetDiscount(item,allItems) {
    const ids=Array.isArray(item.setItems)?item.setItems:[];
    if(!ids.length)return null;
    const prices=ids.map(id=>numericPrice(findRecord(allItems,id)?.price));
    const price=numericPrice(item.price);
    if(price===null||prices.some(p=>p===null))return null;
    const sum=prices.reduce((a,b)=>a+b,0),discount=sum-price;
    return sum>0&&discount>0?{sum,discount,rate:Math.round(discount/sum*100)}:null;
}

/** @brief Cadenceのお品書き用データを取得。日時属性は複数日でも開始日を用いる。 */
export function buildCadenceDetail(eventId,events,items,lineups) {
    const event=findRecord(events,eventId);
    if(!event||getCircle(event.circle)!=="cadence")return {status:"not-found"};
    const lineup=findRecord(lineups,eventId);
    if(!lineup)return {status:"no-lineup",event};
    const date=parseEventDates(event)?.start;
    const eventDateISO=date?[date.getFullYear(),String(date.getMonth()+1).padStart(2,"0"),String(date.getDate()).padStart(2,"0")].join("-"):"";
    return {status:"ok",event,eventDateISO,items:mergeLineup(lineup,items),allItems:items};
}

/** @brief にゃーふぃーのイベントと作品を結合。未登録作品は表示対象外。 */
export function buildNyarphyDetail(eventId,events,details,worksData) {
    const event=findRecord(events,eventId);
    if(!event||getCircle(event.circle)!=="nyarphy")return {status:"not-found"};
    const detail=findRecord(details,eventId)||{};
    const works=Array.isArray(worksData?.works)?worksData.works:[];
    const products=(Array.isArray(detail.products)?detail.products:[]).flatMap(product=>{
        const work=works.find(w=>w.id===product?.workId);
        return work?[{...product,work}]:[];
    });
    return {status:"ok",event,detail,products};
}

// 既存の公開APIを維持したまま共通実装を再利用する。
export { safeLink } from "../../core/url.js";
export { resolveWorkURL } from "../nyarphy-works/model.js";

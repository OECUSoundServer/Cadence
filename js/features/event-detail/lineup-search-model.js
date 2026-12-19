/** @file lineup-search-model.js @brief 頒布作品の検索・価格・タグ・URL状態。 */
import { normalizeText, tokenize } from "../../core/search-text.js";
import { numericPrice } from "./model.js";

const SORTS=["lineup","price-asc","price-desc","title-asc","title-desc","new-first"];
const collator=new Intl.Collator("ja",{numeric:true,sensitivity:"base"});
export function defaultLineupState(){
    return {query:"",tags:[],match:"all",min:"",max:"",sort:"lineup"};
}
/** @brief カテゴリに新作・セットの派生タグを追加する。無料タグと価格0円は区別する。 */
export function itemTags(item){
    const tags=new Set(item.categories||[]);
    if(item.isNew)tags.add("new");
    if(item.setItems?.length)tags.add("set");
    return [...tags];
}
/** @brief 頒布価格はイベント固有の上書き済み価格を使用する。 */
function priceBound(value){
    if(value==="")return null;
    const price=numericPrice(value);
    return price!==null&&Number.isInteger(price)?price:null;
}
export function validPriceRange(state){
    const min=priceBound(state.min),max=priceBound(state.max);
    return (state.min===""||min!==null)&&(state.max===""||max!==null)&&!(min!==null&&max!==null&&min>max);
}
/** @brief キーワードAND・タグAND/OR・価格範囲を組み合わせる。 */
export function filterLineup(items,state,allItems={},labels=new Map()){
    if(!validPriceRange(state))return [];
    const terms=tokenize(state.query), min=priceBound(state.min),max=priceBound(state.max);
    return items.filter(item=>{
        const tags=itemTags(item);
        const matches=state.tags.map(tag=>tags.includes(tag));
        if(matches.length&&!(state.match==="any"?matches.some(Boolean):matches.every(Boolean)))return false;
        const price=numericPrice(item.price);
        if((min!==null||max!==null)&&price===null)return false;
        if(min!==null&&price<min||max!==null&&price>max)return false;
        const setContents=(item.setItems||[]).flatMap(id=>[id,Object.hasOwn(allItems,id)?allItems[id]?.name:""]);
        const text=normalizeText([item.id,item.name,item.caption,item.releaseText,item.memo,item.setLabel,
            ...tags.flatMap(tag=>[tag,labels.get(tag)||""]),...setContents].filter(v=>v!=null).join(" "));
        return terms.every(term=>text.includes(term));
    });
}
/** @brief 新作優先や作品名・頒布価格順。元の配列を変更しない。 */
export function sortLineup(items,sort){
    return [...items].sort((a,b)=>{
        if(sort==="new-first")return Number(Boolean(b.isNew))-Number(Boolean(a.isNew));
        if(sort==="title-asc"||sort==="title-desc")return collator.compare(a.name||"",b.name||"")*(sort==="title-asc"?1:-1);
        if(sort==="price-asc"||sort==="price-desc"){
            const x=numericPrice(a.price),y=numericPrice(b.price);
            if(x===null||y===null)return x===y?0:x===null?1:-1;
            return (x-y)*(sort==="price-asc"?1:-1);
        }
        return 0;
    });
}
/** @brief イベントIDを含む既存URLに検索条件を共存させる。 */
export function readLineupState(href,categories){
    const p=new URL(href).searchParams,state=defaultLineupState();
    state.query=p.get("q")||"";
    state.tags=[...new Set(p.getAll("category").filter(tag=>categories.includes(tag)&&tag!=="All"))];
    state.match=p.get("match")==="any"?"any":"all";
    for(const key of ["min","max"]){
        const value=p.get(key)||"";
        state[key]=priceBound(value)!==null?String(priceBound(value)):"";
    }
    state.sort=SORTS.includes(p.get("sort"))?p.get("sort"):"lineup";
    return state;
}
export function lineupStateURL(href,state){
    const url=new URL(href);
    for(const key of ["q","category","match","min","max","sort"])url.searchParams.delete(key);
    if(state.query)url.searchParams.set("q",state.query);
    for(const tag of state.tags)url.searchParams.append("category",tag);
    if(state.match==="any")url.searchParams.set("match","any");
    for(const key of ["min","max"])if(state[key]!==""&&priceBound(state[key])!==null)url.searchParams.set(key,state[key]);
    if(state.sort!=="lineup")url.searchParams.set("sort",state.sort);
    return url;
}

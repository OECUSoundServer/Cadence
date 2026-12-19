/** @file lineup-search.js @brief お品書きの検索UIと既存カードを接続する。 */
import { defaultLineupState, filterLineup, sortLineup, validPriceRange, readLineupState, lineupStateURL } from "./lineup-search-model.js";

/** @brief 頒布品カードのノードを再利用し、絞り込み・ソートでスライダー状態を維持する。 */
export function initLineupSearch(root,targetList,items,allItems,cards){
    if(!root||root.dataset.ready)return;
    root.dataset.ready="true";
    const get=id=>root.querySelector("#"+id);
    const form=get("lineupSearchForm"),fieldSet=get("lineupFields"),status=get("lineupStatus");
    const reset=get("lineupReset");
    const controls={query:get("lineupQuery"),min:get("lineupMin"),max:get("lineupMax"),sort:get("lineupSort"),match:get("lineupMatch")};
    const buttons=[...root.querySelectorAll("button[data-lineup-tag]")];
    const labels=new Map(buttons.map(button=>[button.dataset.lineupTag,button.textContent.trim()]));
    const categories=[...labels.keys()];
    // 作品IDが重複しても、個々の行とカードを1対1で対応付ける。
    const nodes=new Map(items.map((item,index)=>[item,cards[index]]));
    let state=readLineupState(location.href,categories);
    const empty=document.createElement("li");
    empty.className="lineup-empty";
    function render(mode="replace"){
        const valid=validPriceRange(state);
        const matches=sortLineup(filterLineup(items,state,allItems,labels),state.sort);
        for(const [key,control] of Object.entries(controls)){
            if(control.value!==state[key])control.value=state[key];
        }
        for(const button of buttons){
            const tag=button.dataset.lineupTag;
            button.setAttribute("aria-pressed",String(tag==="All"?state.tags.length===0:state.tags.includes(tag)));
        }
        controls.min.setAttribute("aria-invalid",String(!valid));
        controls.max.setAttribute("aria-invalid",String(!valid));
        status.textContent=valid?matches.length+" / "+items.length+" 件":"価格範囲を確認してください（0円以上・最低価格≦最高価格）。";
        if(matches.length)targetList.replaceChildren(...matches.map(item=>nodes.get(item)));
        else {
            empty.textContent=valid?"条件に一致する頒布品はありません。":"価格範囲を修正してください。";
            targetList.replaceChildren(empty);
        }
        const url=lineupStateURL(location.href,state);
        if(valid&&url.href!==location.href){
            if(mode==="push")history.pushState(history.state,"",url.href);
            else if(mode==="replace")history.replaceState(history.state,"",url.href);
        }
    }
    function change(key,value,mode="push"){
        if(state[key]===value)return;
        state[key]=value;render(mode);
    }
    function toggle(tag){
        if(tag==="All")state.tags=[];
        else if(state.tags.includes(tag))state.tags=state.tags.filter(t=>t!==tag);
        else state.tags=[...state.tags,tag];
        render("push");
    }
    for(const b of buttons)b.addEventListener("click",()=>toggle(b.dataset.lineupTag));
    controls.query.addEventListener("input",event=>{
        if(!event.isComposing)change("query",controls.query.value,"replace");
    });
    controls.query.addEventListener("compositionend",()=>change("query",controls.query.value,"replace"));
    for(const key of ["min","max","sort","match"])controls[key].addEventListener("change",()=>change(key,controls[key].value));
    form.addEventListener("submit",event=>{
        event.preventDefault();
        state={...state,query:controls.query.value,min:controls.min.value,max:controls.max.value};
        render("replace");
    });
    reset.addEventListener("click",()=>{state=defaultLineupState();render("push");controls.query.focus();});
    window.addEventListener("popstate",()=>{
        state=readLineupState(location.href,categories);render("none");
    });
    fieldSet.disabled=false;
    render();
}

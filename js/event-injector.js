/** @file event-injector.js @brief Cadenceのイベント詳細・Webお品書きの初期化。 */
import { onDomReady } from "./core/dom.js";
import { readEventId } from "./features/event-detail/model.js";
import { loadCadenceDetail } from "./features/event-detail/repository.js";
import { buildItem } from "./features/event-detail/cadence-renderer.js";
import { initSort } from "./features/event-detail/controls.js";
import { initLineupSearch } from "./features/event-detail/lineup-search.js";

/** @brief イベント基本情報を既存テーブルに反映する。 */
function setInfoTable(event) {
    const tds=document.getElementById("infoTable")?.querySelectorAll("td")||[];
    [event.eventName,event.date||event.startDate,event.place,event.booth,event.note].forEach((value,i)=>{
        if(tds[i])tds[i].textContent=value??"";
    });
}

/** @brief 指定イベントのデータを取得して既存の頒布品カードを生成する。 */
export async function initEventDetail() {
    const targetList=document.querySelector("ol.targets");
    if(!targetList||targetList.dataset.ready)return;
    targetList.dataset.ready="true";
    const eventId=readEventId(location.search,"e");
    const searchRoot=document.getElementById("lineupSearch");
    const status=searchRoot?.querySelector("#lineupStatus");
    if(!eventId){if(status)status.textContent="イベントを指定すると検索できます。";return;} // 既存サンプルは維持する。
    const button=document.getElementById("sortButton");
    if(button)button.disabled=true;
    const showMessage=message=>{
        targetList.replaceChildren();
        const li=document.createElement("li");
        li.textContent=message;
        li.className="lineup-empty";
        if(status)status.textContent=message;
        targetList.appendChild(li);
    };
    try{
        const data=await loadCadenceDetail(eventId);
        if(data.status==="not-found"){showMessage("指定されたイベントが見つかりません。");return;}
        setInfoTable(data.event);
        if(data.event.pageTitle)document.title=data.event.pageTitle;
        if(data.status==="no-lineup"){showMessage("頒布情報はありません。");return;}
        targetList.replaceChildren();
        const cards=data.items.map((item,index)=>buildItem(item,data.eventDateISO,data.allItems,index));
        for(const card of cards)targetList.appendChild(card);
        if(!data.items.length){showMessage("頒布情報はありません。");return;}
        if(searchRoot)initLineupSearch(searchRoot,targetList,data.items,data.allItems,cards);
        else {initSort(button,targetList);if(button)button.disabled=false;} // 古いHTMLへの互換。
    }catch(error){
        console.error("Event injector error:",error);
        showMessage("イベント情報を読み込めませんでした。");
    }
}
onDomReady(initEventDetail);

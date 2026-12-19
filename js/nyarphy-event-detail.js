/** @file nyarphy-event-detail.js @brief にゃーふぃーイベント詳細ページ初期化。 */
import { onDomReady } from "./core/dom.js";
import { readEventId } from "./features/event-detail/model.js";
import { SITE_ROOT } from "./features/events/repository.js";
import { loadNyarphyDetail } from "./features/event-detail/repository.js";
import { renderNyarphyDetail } from "./features/event-detail/nyarphy-renderer.js";

/** @brief イベント情報を一度取得し、言語切り替え時は再描画する。 */
export async function initEventDetail(){
    const title=document.getElementById("event-detail-title");
    if(!title||title.dataset.ready)return;
    title.dataset.ready="true";
    const eventId=readEventId(location.search,"id");
    if(!eventId){title.textContent="Event not specified";return;}
    try{
        const data=await loadNyarphyDetail(eventId);
        if(data.status!=="ok"){title.textContent="Event not found";return;}
        const render=()=>renderNyarphyDetail(data,SITE_ROOT);
        document.addEventListener("nyarphy:languagechange",render);
        render();
    }catch(error){
        console.error(error);
        title.textContent="イベント情報を読み込めませんでした。";
    }
}
onDomReady(initEventDetail);

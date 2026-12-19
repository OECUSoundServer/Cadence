/** @file lyrics-modal.js @brief 作品ページの歌詞モーダル開閉・取得制御。 */
import { onDomReady } from "./core/dom.js";
import { lyricsPageURL } from "./features/lyrics/repository.js";
import { loadSongLyrics } from "./features/lyrics/modal-data.js";
import { createModal, renderModalLoading, renderModalLyrics, renderModalError } from "./features/lyrics/modal-renderer.js";

export function initLyricsModal() {
    const buttons=document.querySelectorAll(".lyrics-btn[data-song-id]");
    if(!buttons.length || document.getElementById("lyrics-modal"))return;
    const {modal,overlay,body,title,open,close}=createModal();
    let request, opener;

    function closeModal() {
        request?.abort();
        request=null;
        modal.classList.remove("open");
        document.body.classList.remove("modal-locked");
        body.replaceChildren();
        title.textContent="";
        open.hidden=true;
        open.removeAttribute("href");
        opener?.focus();
        opener=null;
    }

    async function showLyrics(id,button) {
        request?.abort();
        const current=new AbortController();
        request=current;
        opener=button;
        renderModalLoading(body);
        title.textContent="歌詞";
        open.hidden=true;
        open.removeAttribute("href");
        modal.classList.add("open");
        document.body.classList.add("modal-locked");
        setTimeout(()=>{if(request===current)close.focus();},0);

        try {
            const {song,results}=await loadSongLyrics(id,{signal:current.signal});
            // 閉じたモーダルや次の曲を古い通信結果で上書きしない。
            if(request!==current || current.signal.aborted)return;
            title.textContent=song.title||"歌詞";
            open.href=lyricsPageURL(id);
            open.hidden=false;
            renderModalLyrics(body,song,results);
        } catch(error) {
            if(request!==current || current.signal.aborted)return;
            console.error("[lyrics-modal]",error);
            renderModalError(body,error);
        }
    }

    overlay.addEventListener("click",closeModal);
    close.addEventListener("click",closeModal);
    document.addEventListener("keydown",event=>{
        if(event.key==="Escape" && modal.classList.contains("open"))closeModal();
    });
    for(const button of buttons) button.addEventListener("click",()=>{
        const id=button.dataset.songId;
        if(id)showLyrics(id,button);
    });
}
onDomReady(initLyricsModal);

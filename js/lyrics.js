/** @file lyrics.js @brief 歌詞一覧の検索条件・表示切替・画面更新。 */
import { onDomReady } from "./core/dom.js";
import { loadSongs } from "./features/lyrics/repository.js";
import { getLanguageLabel } from "./features/lyrics/model.js";
import { prepareLyricsList, selectLyricsList, filterOptions, paginateLyrics } from "./features/lyrics/list-model.js";
import { defaultLyricsState, readLyricsState, lyricsStateURL } from "./features/lyrics/list-state.js";
import { createLyricsCard, loadListPreview, appendOptions, renderFilterTags, syncTagButtons, renderLyricsPager } from "./features/lyrics/list-renderer.js";

export async function initLyricsList() {
    const $=id=>document.getElementById(id);
    const list=$("lyrics-list");
    if(!list||list.dataset.ready)return;
    list.dataset.ready="true";

    const controls={query:$("lyrics-search"),field:$("lyrics-field"),lyricist:$("lyricist-filter"),
        year:$("lyrics-year"),language:$("language-filter"),mv:$("mv-filter"),sort:$("sort-order"),
        size:$("lyrics-size"),match:$("lyrics-tag-match")};
    const count=$("lyrics-count"),empty=$("lyrics-empty"),pager=$("lyrics-pager");
    const form=$("lyrics-search-form"),reset=$("lyrics-reset");
    const viewButtons=[...document.querySelectorAll("[data-lyrics-view]")];
    form?.addEventListener("submit",event=>event.preventDefault());

    try{
        const records=prepareLyricsList(await loadSongs());
        const options=filterOptions(records);
        appendOptions(controls.lyricist,options.lyricists);
        appendOptions(controls.year,options.years,value=>value==="unknown"?"発表年未設定":value+"年");
        appendOptions(controls.language,options.languages,getLanguageLabel);
        let state=readLyricsState(window.location.href,options);
        // 古いHTMLを使う場合も既存の全件表示は維持する。
        if(!controls.size)state.size="all";
        const cards=new Map(records.map(row=>[row.id,createLyricsCard(row,toggleTag)]));
        const filterButtons=renderFilterTags($("tag-filter"),options.tags,toggleTag);
        const previews=new Map(); // 遅延取得の重複を防止する。

        function toggleTag(tag,button){
            if(tag===null)state.tags.clear();
            else if(state.tags.has(tag))state.tags.delete(tag);
            else state.tags.add(tag);
            state.page=1;
            render();
            // 再描画でカードが非表示になった場合はフィルターボタンへ。
            if(button && !button.isConnected) filterButtons.find(b=>b.dataset.tag===tag)?.focus();
        }

        function loadVisiblePreviews(rows){
            if(state.view==="compact")return [];
            return rows.map(row=>{
                if(!previews.has(row.id))previews.set(row.id,loadListPreview(row,cards.get(row.id).preview));
                return previews.get(row.id);
            });
        }

        function render({writeURL=true}={}){
            const result=paginateLyrics(selectLyricsList(records,state),state.page,state.size);
            state.page=result.page;
            for(const [key,control] of Object.entries(controls)){
                if(control && control.value!==state[key])control.value=state[key];
            }
            viewButtons.forEach(button=>button.setAttribute("aria-pressed",String(button.dataset.lyricsView===state.view)));
            list.dataset.view=state.view;
            list.replaceChildren(...result.items.map(row=>cards.get(row.id).card));
            syncTagButtons(filterButtons,state.tags);
            for(const row of result.items)syncTagButtons(cards.get(row.id).tagButtons,state.tags);
            if(count)count.textContent=`${result.count} / ${records.length} 件${result.count?`（${result.start}–${result.end} 件表示）`:""}`;
            if(empty)empty.hidden=result.count!==0;
            renderLyricsPager(pager,result.page,result.pages,page=>{
                state.page=page;render();count?.scrollIntoView({block:"start",behavior:"auto"});
            });
            if(writeURL){
                const url=lyricsStateURL(window.location.href,state);
                if(url.href!==window.location.href)window.history.replaceState(null,"",url);
            }
            return loadVisiblePreviews(result.items);
        }

        for(const [key,control] of Object.entries(controls)){
            control?.addEventListener(key==="query"?"input":"change",()=>{
                state[key]=control.value;state.page=1;render();
            });
        }
        reset?.addEventListener("click",()=>{
            const view=state.view;
            state=defaultLyricsState();state.view=view;
            if(!controls.size)state.size="all";
            render();controls.query?.focus();
        });
        viewButtons.forEach(button=>button.addEventListener("click",()=>{
            state.view=button.dataset.lyricsView;render();
        }));
        window.addEventListener("popstate",()=>{
            state=readLyricsState(window.location.href,options);
            if(!controls.size)state.size="all";
            render({writeURL:false});
        });

        // 初回は表示中のページだけを読み込む。コンパクト表示ではTXT取得不要。
        await Promise.all(render());
    }catch(error){
        console.error("songs.json 読み込み失敗:",error);
        list.textContent="曲データを読み込めませんでした。";
    }
}
onDomReady(initLyricsList);

/** @file controller.js @brief 検索ページの入力・検索状態・結果表示を制御する。 */
import { onDomReady } from "../../core/dom.js";
import { loadLibrary } from "./repository.js";
import { COLUMNS, prepareRows, filterRows, sortRows, getOptions, paginate } from "./search.js";
import { fillSelect, renderTable } from "./renderer.js";

/** @brief URLからフィルタ・並び順・ページ状態を復元する。 */
function readState() {
    const p=new URL(location.href).searchParams;
    const size=p.get("size");
    return {query:p.get("q")||"",field:COLUMNS.includes(p.get("field"))?p.get("field"):"",
        album:p.get("album")||"",artist:p.get("artist")||"",year:p.get("year")||"",
        sort:COLUMNS.includes(p.get("sort"))?p.get("sort"):"発行日",
        direction:p.get("dir")==="asc"?"asc":"desc",page:Number(p.get("page"))||1,
        size:["25","50","100","all"].includes(size)?size:"25"};
}

/** @brief 検索条件のみURLに反映し、ブラウザ履歴の大量生成を避ける。 */
function saveState(state) {
    const url=new URL(location.href);
    for(const [key,value,initial] of [
        ["q",state.query,""],["field",state.field,""],["album",state.album,""],
        ["artist",state.artist,""],["year",state.year,""],["sort",state.sort,"発行日"],
        ["dir",state.direction,"desc"],["page",String(state.page),"1"],["size",state.size,"25"]]){
        if(value===initial||!value)url.searchParams.delete(key);
        else url.searchParams.set(key,value);
    }
    if(url.href!==location.href)history.replaceState(history.state,"",url);
}

/** @brief 楽曲検索を一度だけ初期化する。 */
export async function initializeMusicSearch() {
    const root=document.getElementById("musicSearch");
    if(!root||root.dataset.ready)return;
    root.dataset.ready="true";
    const table=root.querySelector("#albumTable");
    const form=root.querySelector("#musicSearchForm");
    const controls={
        query:root.querySelector("#searchInput"),field:root.querySelector("#musicField"),
        album:root.querySelector("#musicAlbum"),artist:root.querySelector("#musicArtist"),
        year:root.querySelector("#musicYear"),sort:root.querySelector("#musicSort"),
        direction:root.querySelector("#musicDirection"),size:root.querySelector("#musicSize")
    };
    const status=root.querySelector("#musicCount"), previous=root.querySelector("#musicPrev"),
        next=root.querySelector("#musicNext"), pageLabel=root.querySelector("#musicPage");
    let state=readState();
    try{
        const library=await loadLibrary();
        const rows=prepareRows(library.tracks);
        const options=getOptions(rows);
        fillSelect(controls.album,options.albums,"すべてのアルバム");
        fillSelect(controls.artist,options.artists.map(v=>[v,v]),"すべてのアーティスト");
        fillSelect(controls.year,options.years.map(v=>[v,v+"年"]),"すべての発行年");
        // URLの候補が既存データから消えている場合は解除する。
        for(const key of ["album","artist","year"]){
            if(![...controls[key].options].some(option=>option.value===state[key]))state[key]="";
        }
        for(const [key,input] of Object.entries(controls))input.value=state[key];
        function render(){
            const matches=sortRows(filterRows(rows,state),state.sort,state.direction);
            const page=paginate(matches,state.page,state.size);
            state.page=page.page;
            renderTable(table,page,state,library.links);
            status.textContent=page.count+" / "+rows.length+" 曲　"+(page.count?page.start+"–"+page.end+" 件表示":"0件表示");
            pageLabel.textContent=page.page+" / "+page.pages;
            previous.disabled=page.page<=1;next.disabled=page.page>=page.pages;
            controls.sort.value=state.sort;controls.direction.value=state.direction;
            saveState(state);
        }
        function change(key,value){state[key]=value;state.page=1;render();}
        form.addEventListener("submit",event=>{event.preventDefault();change("query",controls.query.value);});
        controls.query.addEventListener("input",event=>{if(!event.isComposing)change("query",controls.query.value);});
        controls.query.addEventListener("compositionend",()=>change("query",controls.query.value));
        for(const [key,input] of Object.entries(controls)){
            if(key!=="query")input.addEventListener("change",()=>change(key,input.value));
        }
        table.addEventListener("click",event=>{
            const button=event.target.closest("button[data-sort]");
            if(!button)return;
            const key=button.dataset.sort;
            state.direction=state.sort===key&&state.direction==="asc"?"desc":"asc";
            state.sort=key;state.page=1;render();
            // 再描画後もソートボタンへキーボードフォーカスを戻す。
            [...table.querySelectorAll("button[data-sort]")].find(el=>el.dataset.sort===key)?.focus();
        });
        previous.addEventListener("click",()=>{state.page--;render();});
        next.addEventListener("click",()=>{state.page++;render();});
        root.querySelector("#musicReset").addEventListener("click",()=>{
            state={query:"",field:"",album:"",artist:"",year:"",sort:"発行日",direction:"desc",page:1,size:"25"};
            for(const [key,input] of Object.entries(controls))input.value=state[key];
            render();controls.query.focus();
        });
        render();
    }catch(error){
        console.error(error);
        status.textContent="楽曲データを取得できませんでした。";
        table.innerHTML='<tbody><tr><td colspan="7">再読み込みしてお試しください。</td></tr></tbody>';
    }
}

onDomReady(initializeMusicSearch);

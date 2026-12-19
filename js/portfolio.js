/** @file portfolio.js @brief 作品一覧の検索条件・操作・画面更新を管理する。 */
import { onDomReady } from "./core/dom.js";
import { fetchJson } from "./core/http.js";
import { defaultState, prepareItems, getYears, filterItems, sortItems, paginate, readState, stateURL } from "./features/portfolio/model.js";
import { toTargetHTML, renderPager } from "./features/portfolio/renderer.js";

/** @brief 作品一覧を初期化する。 */
export async function initPortfolio() {
    const gallery=document.getElementById("portfolioSearch");
    const targets=gallery?.querySelector(".targets");
    if(!targets||targets.dataset.ready)return;
    targets.dataset.ready="true";
    const pager=document.getElementById("pager");
    const categoryLabel=document.getElementById("selectedCategory");
    const countLabel=document.getElementById("selectedTagCount");
    const rangeLabel=document.getElementById("portfolioRange");
    const form=document.getElementById("portfolioSearchForm");
    const controls={
        query:document.getElementById("portfolioQuery"),field:document.getElementById("portfolioField"),
        year:document.getElementById("portfolioYear"),sort:document.getElementById("portfolioSort"),
        size:document.getElementById("portfolioSize"),match:document.getElementById("portfolioMatch")
    };
    const reset=document.getElementById("portfolioReset");
    const tags=[...gallery.querySelectorAll("button[data-portfolio-tag]")];
    const labels=new Map(tags.map(button=>[button.dataset.portfolioTag,button.textContent.trim()]));
    const categories=[...labels.keys()];
    let state=readState(location.href,categories);
    // データ取得前は条件変更を受け付けない。
    for(const control of [...Object.values(controls),...tags,reset])control.disabled=true;
    form.addEventListener("submit",event=>event.preventDefault());
    try{
        const items=prepareItems(await fetchJson(new URL("../portfolio/data.json",import.meta.url),{cache:"no-store"}));
        const years=getYears(items);
        for(const year of years){
            const option=document.createElement("option");
            option.value=year;option.textContent=year+"年";controls.year.appendChild(option);
        }
        function render(historyMode="replace"){
            if(!years.includes(state.year))state.year="";
            const now=new Date();
            const matches=sortItems(filterItems(items,state,now,labels),state);
            const result=paginate(matches,state.page,state.size);
            state.page=result.page;
            for(const [key,control] of Object.entries(controls)){
                if(control.value!==state[key])control.value=state[key];
            }
            for(const button of tags){
                const category=button.dataset.portfolioTag;
                const active=category==="All"?state.categories.length===0:state.categories.includes(category);
                button.setAttribute("aria-pressed",String(active));
            }
            const separator=state.match==="any"?" または ":" ＋ ";
            categoryLabel.textContent=state.categories.length?state.categories.map(c=>labels.get(c)||c).join(separator):"All";
            countLabel.textContent=result.count+" / "+items.length+" 件";
            rangeLabel.textContent=result.count?"（"+result.start+"–"+result.end+" 件表示）":"";
            targets.innerHTML=result.items.map(item=>toTargetHTML(item,labels,now)).join("")
                || '<li class="portfolio-empty"><p>条件に一致する作品がありません。</p></li>';
            renderPager(pager,result.page,result.pages);
            const url=stateURL(location.href,state);
            if(url.href!==location.href){
                if(historyMode==="push")history.pushState(history.state,"",url.href);
                else if(historyMode==="replace")history.replaceState(history.state,"",url.href);
            }
        }
        function change(key,value,mode="push"){
            if(state[key]===value)return;
            state[key]=value;state.page=1;render(mode);
        }
        /** @brief Allでタグ条件のみ解除。それ以外は複数選択の切り替え。 */
        function toggle(category){
            if(!categories.includes(category))return;
            if(category==="All")state.categories=[];
            else if(state.categories.includes(category))state.categories=state.categories.filter(c=>c!==category);
            else state.categories=[...state.categories,category];
            state.page=1;render("push");
        }
        for(const button of tags)button.addEventListener("click",()=>toggle(button.dataset.portfolioTag));
        controls.query.addEventListener("input",event=>{
            if(!event.isComposing)change("query",controls.query.value,"replace");
        });
        controls.query.addEventListener("compositionend",()=>change("query",controls.query.value,"replace"));
        form.addEventListener("submit",()=>change("query",controls.query.value,"replace"));
        for(const [key,control] of Object.entries(controls)){
            if(key!=="query")control.addEventListener("change",()=>change(key,control.value));
        }
        reset.addEventListener("click",()=>{
            state=defaultState();render("push");controls.query.focus();
        });
        function activateTag(event){
            const tag=event.target.closest("[data-filter-category]");
            if(!tag)return;
            if(event.type==="keydown"&&event.key!=="Enter"&&event.key!==" ")return;
            event.preventDefault();
            const category=tag.dataset.filterCategory;
            // カード内タグからも同じ検索条件を操作できる。
            toggle(category);
            tags.find(button=>button.dataset.portfolioTag===category)?.focus();
        }
        targets.addEventListener("click",activateTag);
        targets.addEventListener("keydown",activateTag);
        pager?.addEventListener("click",event=>{
            const button=event.target.closest("button[data-page]");
            if(!button)return;
            state.page=Number(button.dataset.page);render("push");
            pager.querySelector('[aria-current="page"]')?.focus({preventScroll:true});
            const y=gallery.getBoundingClientRect().top+window.scrollY-80;
            window.scrollTo({top:y,behavior:"smooth"});
        });
        window.addEventListener("popstate",()=>{
            state=readState(location.href,categories);render("none");
        });
        state=readState(location.href,categories);
        render();
        for(const control of [...Object.values(controls),...tags,reset])control.disabled=false;
    }catch(error){
        console.error(error);
        countLabel.textContent="取得失敗";
        targets.innerHTML='<li class="portfolio-empty"><p>作品データを読み込めませんでした。再読み込みしてください。</p></li>';
    }
}
onDomReady(initPortfolio);

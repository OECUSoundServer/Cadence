/** @file modal-renderer.js @brief 作品ページの歌詞モーダル描画。 */
import { joinNames, formatDateTime } from "./model.js";
import { escapeHtml } from "../../core/text.js";

function element(tag,cls,text) {
    const node=document.createElement(tag);
    if(cls)node.className=cls;
    if(text!==undefined)node.textContent=text;
    return node;
}

/** @brief 従来のモーダル構造とCSSクラスを生成する。 */
export function createModal() {
    const modal=element("div");
    modal.id="lyrics-modal";
    modal.innerHTML=`
    <div class="ly-overlay" aria-hidden="true"></div>
    <div class="ly-dialog" role="dialog" aria-modal="true" aria-labelledby="ly-title">
      <div class="ly-head">
        <h3 id="ly-title" class="ly-title"></h3>
        <div class="ly-actions">
          <a class="ly-open" target="_blank" rel="noopener" hidden>全文を開く</a>
          <button class="ly-close" type="button" aria-label="閉じる">×</button>
        </div>
      </div>
      <div class="ly-body"><div class="ly-loading">読み込み中…</div></div>
    </div>`;
    document.body.append(modal);
    return {
        modal,overlay:modal.querySelector(".ly-overlay"),body:modal.querySelector(".ly-body"),
        title:modal.querySelector(".ly-title"),open:modal.querySelector(".ly-open"),close:modal.querySelector(".ly-close")
    };
}

/** @brief 曲のクレジット・原曲・リリースを表示する。 */
function createSongInfo(song) {
    const info=element("div","ly-song-info");
    const rows=[];
    for(const [key,label] of [["composer","作曲"],["arranger","編曲"],["lyricist","作詞"],["vocal","ボーカル"]]){
        if(song[key]) rows.push([label,joinNames(song[key])]);
    }
    if(song.original?.title) rows.push(["原曲",song.original.work?`${song.original.work}「${song.original.title}」`:song.original.title]);
    if(song.release?.title) rows.push(["収録",song.release.title]);
    if(song.release?.event) rows.push(["発表",song.release.event]);
    for(const [label,value] of rows) {
        const p=element("p");
        p.append(element("strong","",label+": "),document.createTextNode(value));
        info.append(p);
    }
    return info;
}

function createLyricsPanel(result,active) {
    const panel=element("div","lyrics-text");
    panel.dataset.lang=result.lang;
    panel.lang=result.lang;
    panel.hidden=!active;
    panel.classList.toggle("is-active",active);
    panel.innerHTML=result.html;
    if(result.locked) {
        const date=formatDateTime(result.unlockAt);
        panel.append(element("div","ly-preview-note",date?`この続きの歌詞は ${date} に公開予定です。`:"発売前のため、歌詞はここまでの公開です。"));
    }
    return panel;
}

/** @brief 選択言語に対応する歌詞パネルだけを表示する。 */
function createLanguageTabs(root,results,defaultLang) {
    if(results.length<=1)return;
    const tabs=element("div","lyrics-lang-tabs");
    tabs.setAttribute("role","tablist");
    tabs.setAttribute("aria-label","歌詞の言語切り替え");

    function activate(lang) {
        tabs.querySelectorAll(".lyrics-lang-tab").forEach(button=>{
            const active=button.dataset.langTab===lang;
            button.classList.toggle("is-active",active);
            button.setAttribute("aria-selected",String(active));
        });
        root.querySelectorAll(".lyrics-text[data-lang]").forEach(panel=>{
            const active=panel.dataset.lang===lang;
            panel.hidden=!active;
            panel.classList.toggle("is-active",active);
        });
    }
    for(const result of results) {
        const button=element("button","lyrics-lang-tab",result.name);
        button.type="button";button.dataset.langTab=result.lang;
        button.setAttribute("role","tab");
        button.addEventListener("click",()=>activate(result.lang));
        tabs.append(button);
    }
    root.prepend(tabs);
    activate(defaultLang);
}

/** @brief モーダルの本文を描画する。 */
export function renderModalLyrics(body,song,results) {
    const root=element("div","lyrics");
    const defaultLang=results.find(result=>result.lang==="ja")?.lang || results[0].lang;
    for(const result of results) root.append(createLyricsPanel(result,result.lang===defaultLang));
    body.replaceChildren(createSongInfo(song),element("hr","ly-song-divider"),root);
    createLanguageTabs(root,results,defaultLang);
    if(typeof window.setupLyricLocks==="function") window.setupLyricLocks(body,song.title);
}

/** @brief 読み込み中・失敗時の表示。 */
export function renderModalLoading(body) {
    body.replaceChildren(element("div","ly-loading","読み込み中…"));
}
export function renderModalError(body,error) {
    // エラー文はHTMLとして実行させない。
    body.innerHTML=`<div class="ly-error">歌詞の読み込みに失敗しました。<br><small>${escapeHtml(error.message)}</small></div>`;
}

/** @file list-renderer.js @brief 歌詞一覧のカード・フィルター・抜粋の表示。 */
import { joinNames, preferredLanguage, isPublished } from "./model.js";
import { lyricsPageURL, loadLyricsText } from "./repository.js";
import { processPreview, excerptLines } from "./text.js";

function element(tag,cls,text) {
    const node=document.createElement(tag);
    if(cls) node.className=cls;
    if(text!==undefined) node.textContent=text;
    return node;
}
function metaRow(label,value) {
    const p=element("p");
    p.append(element("strong","",label+":"),document.createTextNode(" "+(value||"-")));
    return p;
}

/** @brief 既存のクラス・カード構造を維持する。 */
export function createLyricsCard(record,onTag) {
    const {song,id,title,year}=record;
    const card=element("article","lyrics-card");
    Object.assign(card.dataset,{songId:id,title,lyricist:record.lyricist,arranger:record.arranger,
        vocal:record.vocal,release:record.release,year:String(year),event:record.event,
        languages:record.languages.join(" "),hasMv:String(record.hasMv),tags:record.tags.join(" ")});

    const meta=element("div","lyrics-meta");
    if(song.arranger) meta.append(metaRow("編曲",joinNames(song.arranger)));
    if(song.composer && song.lyricist && joinNames(song.composer)===joinNames(song.lyricist)) {
        meta.append(metaRow("作詞・作曲",joinNames(song.composer)));
    } else {
        if(song.composer) meta.append(metaRow("作曲",joinNames(song.composer)));
        if(song.lyricist) meta.append(metaRow("作詞",joinNames(song.lyricist)));
    }
    if(song.vocal) meta.append(metaRow("ボーカル",joinNames(song.vocal)));
    meta.append(metaRow("収録",record.release||"-"),
        metaRow("発表",record.event&&year?`${record.event}（${year}年）`:record.event||(year?`${year}年`:"-")));

    const tagBox=element("div","lyrics-tags");
    const tagButtons=record.visualTags.map(tag=>createTagButton(tag,onTag));
    tagBox.append(...tagButtons);
    const preview=element("div","lyrics-preview","読み込み中...");
    preview.dataset.lines="4";
    const actions=element("div","lyrics-actions");
    const link=element("a","btn primary","歌詞ページへ");
    link.href=lyricsPageURL(id);
    actions.append(link);
    card.append(element("h3","",title||"無題"),meta,tagBox,preview,actions);
    return {card,preview,tagButtons};
}

/** @brief 公開済みの言語だけから一覧用の歌詞を取得する。 */
export async function loadListPreview(record,preview) {
    if(!isPublished(record.song.publish?.page)) {
        preview.textContent="公開予定の歌詞です。";
        return;
    }
    const preferred=preferredLanguage(record.langEntries);
    if(!preferred) {
        preview.textContent="現在公開されている歌詞はありません。";
        return;
    }
    const [,language]=preferred;
    if(!language.file) {
        preview.textContent="歌詞ファイルが設定されていません。";
        return;
    }
    try {
        const text=await loadLyricsText(language);
        const processed=processPreview(text,record.song,language);
        // 一覧では全文公開後も元のマーカーまで、かつ4行までに制限する。
        const lines=excerptLines(processed.locked?processed.text:text,Number(preview.dataset.lines||4));
        if(!lines.length) {
            preview.textContent=processed.locked?"公開予定の歌詞です。":"歌詞が見つかりませんでした。";
            return;
        }
        preview.replaceChildren(...lines.flatMap((line,i)=>i?[document.createElement("br"),document.createTextNode(line)]:[document.createTextNode(line)]));
    } catch(error) {
        console.error("歌詞取得エラー:",language.file,error);
        preview.textContent="歌詞の読み込みに失敗しました。";
    }
}

/** @brief フィルター選択肢を追加する。 */
export function appendOptions(select,values,label=value=>value) {
    if(!select) return;
    const existing=new Set(Array.from(select.options).map(option=>option.value));
    for(const value of values) {
        if(existing.has(value)) continue;
        const option=element("option","",label(value));
        option.value=value;
        select.append(option);
    }
}

/** @brief カードと検索欄のタグボタンを統一する。 */
function createTagButton(tag,onTag) {
    const button=element("button","tag-chip",tag);
    button.type="button";
    button.dataset.tag=tag;
    button.setAttribute("aria-pressed","false");
    button.addEventListener("click",()=>onTag?.(tag,button));
    return button;
}

export function renderFilterTags(root,tags,onTag) {
    if(!root) return [];
    const buttons=tags.map(tag=>createTagButton(tag,onTag));
    const all=element("button","tag-chip","すべて");
    all.type="button";
    all.dataset.resetTag="true";
    all.addEventListener("click",()=>onTag(null,all));
    all.setAttribute("aria-pressed","true");
    root.replaceChildren(all,...buttons);
    return [all,...buttons];
}

/** @brief タグの選択状態をカードと検索欄で同期する。 */
export function syncTagButtons(buttons,selected) {
    buttons.forEach(button=>{
        const active=button.dataset.resetTag==="true"?!selected.size:selected.has(button.dataset.tag);
        button.classList.toggle("is-active",active);
        button.setAttribute("aria-pressed",String(active));
    });
}

/** @brief 作品一覧用のページ切替を生成する。 */
export function renderLyricsPager(root,page,pages,onPage) {
    if(!root)return;
    root.hidden=pages<=1;
    if(root.hidden){root.replaceChildren();return;}
    function pageButton(label,value,disabled=false,current=false) {
        const button=element("button","lyrics-page-button",label);
        button.type="button";button.disabled=disabled;
        if(current)button.setAttribute("aria-current","page");
        else button.addEventListener("click",()=>onPage(value));
        return button;
    }
    const first=Math.max(1,Math.min(page-2,pages-4));
    const last=Math.min(pages,first+4);
    const buttons=[pageButton("前へ",page-1,page===1)];
    if(first>1)buttons.push(pageButton("1",1),element("span","","…"));
    for(let i=first;i<=last;i++)buttons.push(pageButton(String(i),i,false,i===page));
    if(last<pages)buttons.push(element("span","","…"),pageButton(String(pages),pages));
    buttons.push(pageButton("次へ",page+1,page===pages));
    root.replaceChildren(...buttons);
}

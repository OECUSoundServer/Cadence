/** @file detail-renderer.js @brief 共通歌詞ページの曲情報・収録情報・動画の描画。 */
import { joinNames, getLanguageLabel, formatDateTime } from "./model.js";
import { safeLink } from "../../core/url.js";
import { hasRelease, listReturnURL, relatedLyrics } from "./detail-model.js";
import { renderVideos } from "./video-renderer.js";

const $=id=>document.getElementById(id);
function setText(id,value) {
    const node=$(id);
    if(node) node.textContent=value??"-";
}

/** @brief 設定済みの項目だけを表示し、空欄や仮の収録情報を省く。 */
function setRow(id,value) {
    const text=joinNames(value,"").trim();
    setText(id,text);
    const row=$(id+"-row");
    if(row) row.hidden=!text;
    return Boolean(text);
}

/** @brief 一覧の検索条件を引き継いだ戻りリンクを設定する。 */
export function setupBackLinks() {
    const href=listReturnURL(window.location.href,document.referrer);
    for(const id of ["lyrics-back-link","lyrics-bottom-link"]) {
        const link=$(id);
        if(link) link.href=href;
    }
}

/** @brief 曲情報を描画し、未設定の項目は非表示にする。 */
export function renderSongInfo(song) {
    setText("song-title",song.title);
    const heading=$("song-title");
    if(heading) {
        let original=$("song-original-title");
        if(!original) {
            original=document.createElement("p");
            original.id="song-original-title";
            heading.after(original);
        }
        original.hidden=!song.originalTitle || song.originalTitle===song.title;
        original.textContent=original.hidden?"":`原題：${song.originalTitle}`;
    }
    const fields=[
        ["song-composer",song.composer],["song-arranger",song.arranger],
        ["song-lyricist",song.lyricist],["song-vocal",song.vocal]
    ];
    const release=song.release;
    if(hasRelease(release)) {
        fields.push(["song-release",[release.catalog,release.title].filter(Boolean).join(" ")],
            ["song-published",[release.event,release.date].filter(Boolean).join(" ・ ")]);
        renderRelease(song,release);
    } else {
        fields.push(["song-release",song.releaseText],["song-published",song.published]);
        if($("release")) $("release").hidden=true;
    }
    const visible=fields.map(([id,value])=>setRow(id,value)).some(Boolean);
    if($("song-credits")) $("song-credits").hidden=!visible;
    renderTags(song.tags);
    document.title=`Cadence｜${song.title}`;
    updatePageMeta(song);
    renderVideos(song);
}

/** @brief 曲タグから一覧の絞り込みへ移動する。 */
function renderTags(tags) {
    const container=$("song-tags");
    if(!container)return;
    const values=[...new Set(Array.isArray(tags)?tags.filter(tag=>typeof tag==="string" && tag.trim()):[])];
    container.replaceChildren();
    for(const tag of values) {
        const link=document.createElement("a");
        link.className="detail-tag";
        const url=new URL("index.html",window.location.href);
        url.searchParams.set("tag",tag);
        link.href=url.href;link.textContent="#"+tag;
        container.append(link);
    }
    container.hidden=!values.length;
}

/** @brief 収録作品と設定済みの情報のみ表示する。 */
function renderRelease(song,release) {
    const section=$("release");
    if(!section)return;
    section.hidden=false;
    const image=$("release-image");
    if(image) {
        const src=safeLink(release.image,"");
        image.hidden=!src;
        if(src) {image.src=src;image.alt=`${release.title||song.title} ジャケット`;}
    }
    setText("release-title",release.title||release.catalog||song.title);
    setText("release-sub",[release.title?release.catalog:"",release.date?release.date+" 発表":""].filter(Boolean).join(" ・ "));
    setRow("release-event",release.event);
    setRow("release-format",release.format);
    setRow("release-genre",song.genre||release.genre);
    const link=$("release-page-link");
    if(link) {
        const url=safeLink(release.url,"");
        if(url) link.href=url;
        else link.removeAttribute("href");
        link.hidden=!url;
    }
}

/** @brief 同じ収録作品の公開済み歌詞リンクを描画する。 */
export function renderRelatedSongs(songs,id,release=songs[id]?.release) {
    const section=$("lyrics-related"),list=$("lyrics-related-list");
    if(!section||!list)return;
    const related=relatedLyrics(songs,id,Date.now(),release);
    list.replaceChildren();
    for(const song of related) {
        const item=document.createElement("li"),link=document.createElement("a");
        const url=new URL("l.html",window.location.href);
        url.searchParams.set("s",song.id);
        if(song.lang)url.searchParams.set("lang",song.lang);
        if(song.recordingId)url.searchParams.set("v",song.recordingId);
        if(song.releaseIndex>0)url.searchParams.set("r",String(song.releaseIndex));
        link.href=url.href;link.textContent=song.title;
        item.append(link);list.append(item);
    }
    section.hidden=!related.length;
}

/** @brief 歌詞の文字サイズを変更する。曲本文や公開状態は変更しない。 */
export function setupReadingControls() {
    const controls=$("lyrics-reading-controls"),target=$("lyrics-text");
    if(controls)controls.hidden=false;
    const buttons=[...document.querySelectorAll("#lyrics-size-controls button")];
    for(const button of buttons) button.addEventListener("click",()=>{
        const size=button.dataset.size;
        if(!target || !["small","normal","large"].includes(size))return;
        target.dataset.size=size;
        for(const item of buttons)item.setAttribute("aria-pressed",String(item===button));
    });
}

function updateMeta(selector,value) {
    document.querySelector(selector)?.setAttribute("content",value);
}

/** @brief ページタイトル・OGP・SNS用タイトルを従来通り更新する。 */
function updatePageMeta(song) {
    const title=`Cadence｜${song.title}`;
    updateMeta('meta[property="og:title"]',title);
    updateMeta('meta[name="twitter:title"]',title);
    if(song.description) {
        updateMeta('meta[property="og:description"]',song.description);
        updateMeta('meta[name="twitter:description"]',song.description);
    }
    if(song.release?.image && safeLink(song.release.image,"")) {
        const image=new URL(song.release.image,location.href).href;
        updateMeta('meta[property="og:image"]',image);
        updateMeta('meta[name="twitter:image"]',image);
    }
    updateMeta('meta[property="og:url"]',location.href);
    const share=$("share-buttons");
    if(share) share.dataset.shareTitle=song.title;
}

/** @brief 公開予定言語もボタンに出し、選択後に公開日時を案内する。 */
export function renderLanguageButtons(entries,onSelect) {
    const container=$("lang-switch");
    if(!container)return;
    container.replaceChildren();
    container.hidden=entries.length<=1;
    if(container.hidden)return;
    for(const [lang,language] of entries) {
        const button=document.createElement("button");
        button.type="button";button.className="lang-btn";button.dataset.lang=lang;
        button.textContent=getLanguageLabel(lang,language);
        button.addEventListener("click",()=>onSelect(lang));
        container.append(button);
    }
}

/** @brief 新しい言語を表示する前に以前の内容・案内を消す。 */
export function beginLyricsLanguage(lang,language) {
    setText("lyrics-language-label",getLanguageLabel(lang,language));
    document.querySelectorAll(".lang-btn").forEach(button=>{
        const active=button.dataset.lang===lang;
        button.classList.toggle("is-active",active);
        button.setAttribute("aria-pressed",String(active));
    });
    const target=$("lyrics-text"),message=$("lyrics-message");
    if(message) {message.hidden=false;message.textContent="歌詞を読み込み中...";}
    if(target) {target.replaceChildren();target.lang=lang;target.dataset.lang=lang;}
    return target;
}

/** @brief 歌詞HTMLと全文公開予定の案内を描画する。 */
export function renderLyricsHTML(target,html,processed) {
    const message=$("lyrics-message");
    if(message) {message.hidden=true;message.textContent="";}
    target.innerHTML=html;
    if(processed.locked) {
        const cut=document.createElement("div");cut.className="lyrics-cut";
        const notice=document.createElement("p");notice.className="lyrics-preview-notice";
        const date=formatDateTime(processed.unlockAt);
        notice.textContent=date?`歌詞の続きは ${date} に公開予定です。`:"歌詞の続きは公開日以降に表示されます。";
        target.append(cut,notice);
    }
}

/** @brief 従来のエラー・公開案内領域を表示する。 */
export function showLyricsMessage(message) {
    const node=$("lyrics-message");
    if(node) {node.textContent=message;node.hidden=false;}
    $("lyrics-text")?.replaceChildren();
}
export function showError(message) {
    setText("song-title","歌詞ページ");
    showLyricsMessage(message);
}
export function showScheduled(song) {
    setText("song-title",song.title??"未公開");
    const date=formatDateTime(song.publish?.page);
    showLyricsMessage(date?`このページは ${date} に公開予定です。`:"このページの公開日時は確認できません。");
}

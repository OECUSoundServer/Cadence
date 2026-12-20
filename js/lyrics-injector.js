/** @file lyrics-injector.js @brief 共通歌詞ページの初期化・公開状態・言語変更制御。 */
import { onDomReady } from "./core/dom.js";
import { loadSongs, findSong, loadLyricsText } from "./features/lyrics/repository.js";
import { getLanguages, preferredLanguage, isPublished, formatDateTime, getLanguageLabel } from "./features/lyrics/model.js";
import { processPreview, convertLyricsToHTML } from "./features/lyrics/text.js";
import { renderSongInfo, renderLanguageButtons, beginLyricsLanguage, renderLyricsHTML, showLyricsMessage, showError, showScheduled, setupBackLinks, setupReadingControls, renderRelatedSongs } from "./features/lyrics/detail-renderer.js";

import { lyricEntries, recordingsFor, recordingView } from "./features/lyrics/recording-model.js";

export async function initLyricsPage() {
    setupBackLinks();
    const id=new URLSearchParams(window.location.search).get("s");
    if(!id) {showError("曲が指定されていません。");return;}
    try {
        const songs=await loadSongs();
        const song=findSong(songs,id);
        if(!song) {showError(`曲「${id}」が見つかりませんでした。`);return;}
        if(!isPublished(song.publish?.page)) {showScheduled(song);return;}
        if(!Array.isArray(song.recordings)) {
            renderSongInfo(song);
            renderRelatedSongs(songs,id);
        }
        const modern=Array.isArray(song.recordings);
        const entries=modern?lyricEntries(song):getLanguages(song,{includeScheduled:true});
        const params=new URLSearchParams(location.search);
        let selectedRecording=params.get("v")||song.defaultRecording;
        let selectedRelease=0;
        const initialRelease=Number(params.get("r")||0);
        let firstSelection=true;
        const controls=document.createElement("div");
        const langSwitch=document.getElementById("lang-switch");
        if(modern && langSwitch)langSwitch.after(controls);
        function updateRecording(lyricId,language) {
            if(!modern)return;
            const choices=isPublished(language.publish)?recordingsFor(song,lyricId):[];
            const chosen=choices.find(r=>r.id===selectedRecording)||choices[0];
            selectedRecording=chosen?.id;
            let view=recordingView(song,chosen,selectedRelease);
            if(!Number.isInteger(selectedRelease)||selectedRelease<0||selectedRelease>=view.releases.length) {
                selectedRelease=0;
                view=recordingView(song,chosen,0);
            }
            renderSongInfo({...view,lyricist:language.lyricist??view.lyricist});
            renderRelatedSongs(songs,id,view.release??null);
            controls.replaceChildren();
            function addSelect(label,items,value,onChange) {
                const wrapper=document.createElement("label");
                wrapper.textContent=label+" ";
                const select=document.createElement("select");
                for(const [id,name] of items) {
                    const option=document.createElement("option");
                    option.value=id;option.textContent=name;select.append(option);
                }
                select.value=value;select.addEventListener("change",()=>onChange(select.value));
                wrapper.append(select);controls.append(wrapper);
            }
            if(choices.length>1)addSelect("音源",choices.map(r=>[r.id,r.name||r.id]),selectedRecording,v=>{
                selectedRecording=v;selectedRelease=0;updateRecording(lyricId,language);
            });
            else {
                const note=document.createElement("p");
                note.textContent=chosen?(chosen.name||"歌唱音源"):"対応する公開音源情報なし";
                controls.append(note);
            }
            if(view.releases.length>1)addSelect("収録作品",view.releases.map((r,i)=>[String(i),[r.catalog,r.title].filter(Boolean).join(" ")||`収録 ${i+1}`]),String(selectedRelease),v=>{
                selectedRelease=Number(v);updateRecording(lyricId,language);
            });
            const url=new URL(location.href);
            url.searchParams.set("lang",lyricId);
            if(chosen)url.searchParams.set("v",chosen.id);else url.searchParams.delete("v");
            if(selectedRelease>0)url.searchParams.set("r",String(selectedRelease));else url.searchParams.delete("r");
            history.replaceState(null,"",url);
        }
        if(!entries.length) {showLyricsMessage("現在公開されている歌詞はありません。");return;}

        setupReadingControls();
        let request;
        /** @brief 連続クリック時は以前の取得を停止し、最新の選択だけ表示する。 */
        async function selectLanguage(lang) {
            request?.abort();
            const current=new AbortController();
            request=current;
            const language=entries.find(([code])=>code===lang)?.[1];
            if(!language)return;
            selectedRelease=firstSelection?initialRelease:0;
            firstSelection=false;
            updateRecording(lang,language);
            const target=beginLyricsLanguage(lang,language);
            if(target && language.language)target.lang=language.language;
            if(!target)return;
            if(!isPublished(language.publish)) {
                const date=formatDateTime(language.publish);
                showLyricsMessage(date?`${getLanguageLabel(lang,language)}版は ${date} に公開予定です。`:"この言語の公開日時は確認できません。");
                return;
            }
            if(!language.file) {showLyricsMessage("歌詞ファイルが設定されていません。");return;}
            try {
                const text=await loadLyricsText(language,{signal:current.signal});
                if(current.signal.aborted || request!==current)return;
                const processed=processPreview(text,song,language);
                renderLyricsHTML(target,convertLyricsToHTML(processed.text),processed);
            } catch(error) {
                if(current.signal.aborted || request!==current)return;
                console.error("歌詞読み込み失敗:",error);
                showLyricsMessage("歌詞を読み込めませんでした。");
            }
        }
        renderLanguageButtons(entries,selectLanguage);
        // 従来通り日本語優先（予定言語を選択した場合も公開日時を表示）。
        const requested=params.get("lang");
        const recording=modern?song.recordings.find(r=>r?.id===selectedRecording):null;
        const initial=[requested,recording?.lyricsId,song.defaultLyrics].find(k=>entries.some(([id])=>id===k));
        await selectLanguage(initial||preferredLanguage(entries)[0]);
    } catch(error) {
        console.error("曲データ読み込み失敗:",error);
        showError("曲データを読み込めませんでした。");
    }
}
onDomReady(initLyricsPage);

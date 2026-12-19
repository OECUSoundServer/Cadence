/** @file lyrics-injector.js @brief 共通歌詞ページの初期化・公開状態・言語変更制御。 */
import { onDomReady } from "./core/dom.js";
import { loadSongs, findSong, loadLyricsText } from "./features/lyrics/repository.js";
import { getLanguages, preferredLanguage, isPublished, formatDateTime, getLanguageLabel } from "./features/lyrics/model.js";
import { processPreview, convertLyricsToHTML } from "./features/lyrics/text.js";
import { renderSongInfo, renderLanguageButtons, beginLyricsLanguage, renderLyricsHTML, showLyricsMessage, showError, showScheduled, setupBackLinks, setupReadingControls, renderRelatedSongs } from "./features/lyrics/detail-renderer.js";

export async function initLyricsPage() {
    setupBackLinks();
    const id=new URLSearchParams(window.location.search).get("s");
    if(!id) {showError("曲が指定されていません。");return;}
    try {
        const songs=await loadSongs();
        const song=findSong(songs,id);
        if(!song) {showError(`曲「${id}」が見つかりませんでした。`);return;}
        if(!isPublished(song.publish?.page)) {showScheduled(song);return;}
        renderSongInfo(song);
        renderRelatedSongs(songs,id);
        const entries=getLanguages(song,{includeScheduled:true});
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
            const target=beginLyricsLanguage(lang,language);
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
        await selectLanguage(preferredLanguage(entries)[0]);
    } catch(error) {
        console.error("曲データ読み込み失敗:",error);
        showError("曲データを読み込めませんでした。");
    }
}
onDomReady(initLyricsPage);

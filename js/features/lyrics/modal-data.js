/** @file modal-data.js @brief モーダル用の公開済み言語と本文を取得する。 */
import { loadSongs, findSong, loadLyricsText } from "./repository.js";
import { getLanguages, isPublished, getLanguageLabel } from "./model.js";
import { processPreview, convertLyricsToHTML } from "./text.js";

/** @brief 曲の公開状態を確認してから歌詞を取得する。 */
export async function loadSongLyrics(id,{signal}={}) {
    const song=findSong(await loadSongs(),id);
    if(signal?.aborted) throw new Error("歌詞取得を中止しました。");
    if(!song) throw new Error(`曲データが見つかりません: ${id}`);
    if(!isPublished(song.publish?.page)) throw new Error("この歌詞はまだ公開されていません。");
    const languages=getLanguages(song);
    if(!languages.length) throw new Error("公開中の歌詞がありません。");
    const results=await Promise.all(languages.map(async([lang,language])=>{
        const text=await loadLyricsText(language,{signal});
        const processed=processPreview(text,song,language);
        return {lang,name:getLanguageLabel(lang,language),html:convertLyricsToHTML(processed.text),
            locked:processed.locked,unlockAt:processed.unlockAt};
    }));
    return {song,results};
}

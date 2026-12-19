/** @file repository.js @brief 曲マスターおよび歌詞TXTの共通取得。 */
import { fetchJson, HttpError } from "../../core/http.js";

export const LYRICS_ROOT = new URL("../../../lyrics/",import.meta.url);
export const SONGS_URL = new URL("songs.json",LYRICS_ROOT);
let songsRequest;

/** @brief 1ページにつき1回だけ曲マスターを取得する。失敗後は再試行できる。 */
export function loadSongs() {
    if (!songsRequest) {
        songsRequest=fetchJson(SONGS_URL,{cache:"no-store"}).then(data=>{
            if(!data || typeof data!=="object" || Array.isArray(data)) {
                throw new TypeError("songs.json の形式が不正です。");
            }
            return data;
        }).catch(error=>{
            songsRequest=null;
            throw error;
        });
    }
    return songsRequest;
}

/** @brief 自身のキーだけを検索し、存在しない曲IDを拒否する。 */
export function findSong(songs,id) {
    if(!Object.hasOwn(songs,id)) return null;
    const song=songs[id];
    return song && typeof song==="object" && !Array.isArray(song) ? song : null;
}

/** @brief 歌詞の相対パスを常に lyrics/ 基準で解決する。 */
export async function loadLyricsText(language,{signal}={}) {
    if(typeof language?.file!=="string" || !language.file.trim()) {
        throw new Error("歌詞ファイルが設定されていません。");
    }
    const url=new URL(language.file,LYRICS_ROOT);
    const response=await fetch(url,{cache:"no-store",signal});
    if(!response.ok) throw new HttpError(response,url);
    return (await response.text()).replace(/^\uFEFF/,"").replace(/\r\n?/g,"\n");
}

/** @brief 共通歌詞ページへのURLを生成する。 */
export function lyricsPageURL(id) {
    const url=new URL("l.html",LYRICS_ROOT);
    url.searchParams.set("s",id);
    return url.href;
}

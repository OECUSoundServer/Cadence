/** @file text.js @brief プレビュー制御・ルビ・改行処理の共通化。 */
import { escapeHtml } from "../../core/text.js";
import { isPublished } from "./model.js";

const marker=/^[ \t]*\[preview-end\][ \t]*$/m;
const allMarkers=/^[ \t]*\[preview-end\][ \t]*$/gm;
const ruby=/\{([^{}|]+)\|([^{}]+)\}/g;

function normalize(text) {
    return String(text??"").replace(/^\uFEFF/,"").replace(/\r\n?/g,"\n");
}

/**
 * @brief 全文公開日時まではマーカーより前のみを表示する。
 * @details 未来の公開日時があるのにマーカーがない場合は本文を表示しない。
 *          静的サイト上の表示制御であり、ファイルへのアクセス制限ではない。
 */
export function processPreview(text,song,language,now=Date.now()) {
    text=normalize(text);
    const unlockAt=language?.fullPublish ?? song?.publish?.fullLyrics ?? null;
    const locked=!isPublished(unlockAt,now);
    const match=text.match(marker);
    if(locked) {
        return {text:match?text.slice(0,match.index).replace(/\n+$/,""):"",locked,unlockAt};
    }
    if(match) text=text.replace(allMarkers,"").replace(/\n{3,}/g,"\n\n");
    return {text,locked:false,unlockAt};
}

/** @brief HTMLをエスケープした後にルビと改行のみをHTML化する。 */
export function convertLyricsToHTML(text) {
    return escapeHtml(normalize(text)).replace(ruby,"<ruby>$1<rt>$2</rt></ruby>")
        .split("\n").map(line=>line.trim()?line+"<br>":"<br>").join("\n");
}

/** @brief 一覧用の抜粋。公開後もマーカーより後は一覧に載せない。 */
export function excerptLines(text,maxLines=4) {
    text=normalize(text);
    const match=text.match(marker);
    if(match) text=text.slice(0,match.index);
    return text.replace(ruby,"$1").split("\n").map(line=>line.replace(/\s+/g," ").trim())
        .filter(Boolean).slice(0,Math.max(0,maxLines));
}

/** @file model.js @brief 作品一覧から同じフォルダ・同じ作品番号系列の前後を求める。 */

/** @brief 作品URLから系列と番号を取り出す。 */
function parseWorkURL(url) {
    const m = url.pathname.match(/\/(CADB?)-(\d{4})\.html$/);
    return m ? {series:m[1], number:Number(m[2]), folder:url.pathname.slice(0,url.pathname.lastIndexOf("/")+1)} : null;
}

/**
 * @brief 作品一覧JSONから前後の作品を選択する。
 * @param {Array} items 作品一覧データ
 * @param {string|URL} currentURL 現在のページURL
 * @param {string|URL} dataURL 作品一覧JSONのURL（相対hrefの基準）
 * @returns {{previous:Object|null,next:Object|null}|null} 前後の作品
 */
export function findNeighbors(items,currentURL,dataURL) {
    if (!Array.isArray(items)) throw new TypeError("作品一覧の形式が不正です。");
    const current = new URL(currentURL);
    const key = parseWorkURL(current);
    if (!key) return null;

    const byNumber = new Map();
    for (const item of items) {
        if (!item || typeof item.href !== "string") continue;
        let url;
        try { url = new URL(item.href,dataURL); } catch { continue; }
        const info = parseWorkURL(url);
        if (!info || url.origin !== current.origin || info.folder !== key.folder || info.series !== key.series) continue;
        // 同一作品ページへの複数登録（特典等）は最初の通常作品を採用する。
        if (!byNumber.has(info.number)) byNumber.set(info.number,{
            number:info.number, id:info.series+"-"+String(info.number).padStart(4,"0"),
            url:new URL(url.pathname,url).href, title:String(item.title || "")
        });
    }
    const ordered = [...byNumber.values()].sort((a,b)=>a.number-b.number);
    if (!byNumber.has(key.number)) return null;
    return {
        previous:ordered.filter(item=>item.number<key.number).at(-1) || null,
        next:ordered.find(item=>item.number>key.number) || null
    };
}

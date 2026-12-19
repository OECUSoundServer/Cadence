/** @file model.js @brief 募集情報の分類と締切順・年別アーカイブの処理。 */
function time(item,fallback) {
    const value = item.deadline ? Date.parse(item.deadline) : NaN;
    return Number.isFinite(value) ? value : fallback;
}

/** @brief 募集中を優先し、各状態の中で締切の近い順に表示する。 */
export function selectRecruitments(data) {
    if (!Array.isArray(data)) throw new TypeError("ongoing.json の形式が不正です。");
    const rows = data.filter(item=>item && typeof item==="object");
    const live = ["open","planned"].flatMap(status=>rows.filter(x=>x.status===status)
        .sort((a,b)=>time(a,Infinity)-time(b,Infinity)));
    const closed = rows.filter(x=>x.status==="closed").sort((a,b)=>time(b,-Infinity)-time(a,-Infinity));
    return {live,closed};
}

/** @brief 終了済み募集を年別に分類する。年不明は末尾。 */
export function groupClosedByYear(items) {
    const groups = new Map();
    for (const item of items) {
        const date = new Date(time(item,NaN));
        const year = Number.isNaN(date.getTime()) ? "年不明" : date.getFullYear();
        if (!groups.has(year)) groups.set(year,[]);
        groups.get(year).push(item);
    }
    return [...groups].sort(([a],[b])=>a===b?0:a==="年不明"?1:b==="年不明"?-1:b-a);
}

/** @brief 記事のタグを正規化し、重複と空値を除外する。 */
export function recruitmentTags(item) {
    return [...new Set((Array.isArray(item?.tags) ? item.tags : [])
        .filter(tag=>typeof tag==="string").map(tag=>tag.trim()).filter(Boolean))];
}

/** @brief 表示対象の募集から利用可能なタグを自動取得する。 */
export function getRecruitTags(items) {
    return [...new Set(items.flatMap(recruitmentTags))].sort((a,b)=>a.localeCompare(b,"ja"));
}

/** @brief 選択タグをすべて含む募集だけを抽出する（AND検索）。 */
export function filterRecruitments(items,selected) {
    return items.filter(item=>{
        const tags = recruitmentTags(item);
        return [...selected].every(tag=>tags.includes(tag));
    });
}

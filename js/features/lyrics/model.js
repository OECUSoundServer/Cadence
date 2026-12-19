/** @file model.js @brief 曲メタ情報・言語・公開日時の共通ルール。 */

const LANGUAGE_NAMES = Object.freeze({
    ja:"日本語", en:"English", zh:"中文", "zh-cn":"中文(简体)",
    "zh-hans":"中文(简体)", "zh-tw":"中文(繁體)", "zh-hant":"中文(繁體)",
    ko:"한국어",fr:"Français",de:"Deutsch",es:"Español",it:"Italiano"
});

/** @brief JSONに指定された言語名を優先する。 */
export function getLanguageLabel(code,language) {
    const normalized=String(code||"").trim().toLowerCase();
    return language?.name || (Object.hasOwn(LANGUAGE_NAMES,normalized)?LANGUAGE_NAMES[normalized]:normalized);
}

/** @brief 複数人のクレジットを既存形式に整える。 */
export function joinNames(value,fallback="-") {
    if(!value) return fallback;
    return Array.isArray(value)?value.join(" & "):String(value);
}

/** @brief 日時を数値に変換する。不明または不正値はnull。 */
export function parseDate(value) {
    if(!value) return null;
    const time=new Date(value).getTime();
    return Number.isFinite(time)?time:null;
}

/** @brief 公開予定なしなら公開可。明示した不正な日時は公開扱いにしない。 */
export function isPublished(value,now=Date.now()) {
    if(!value) return true;
    const time=parseDate(value);
    return time!==null && now>=time;
}

/** @brief 日時を日本の公開時刻（JST）として表示する。 */
export function formatDateTime(value) {
    const time=parseDate(value);
    if(time===null) return "";
    const parts=new Intl.DateTimeFormat("ja-JP",{
        timeZone:"Asia/Tokyo",year:"numeric",month:"2-digit",day:"2-digit",
        hour:"2-digit",minute:"2-digit",hourCycle:"h23"
    }).formatToParts(time);
    const part=key=>parts.find(x=>x.type===key)?.value||"";
    return `${part("year")}/${part("month")}/${part("day")} ${part("hour")}:${part("minute")}`;
}

/**
 * @brief 非表示言語を除外した言語一覧を返す。
 * @param {Object} song 曲データ
 * @param {Object} options includeScheduled:公開予定の言語も選択肢に含める
 * @returns {Array} [言語コード,言語設定] の配列
 */
export function getLanguages(song,{includeScheduled=false,now=Date.now()}={}) {
    return Object.entries(song?.languages||{}).filter(([,language])=>
        language && typeof language==="object" && !language.hidden &&
        (includeScheduled || isPublished(language.publish,now)));
}

/** @brief 利用可能な言語の中から日本語を優先する。 */
export function preferredLanguage(entries) {
    return entries.find(([lang])=>lang==="ja") || entries[0] || null;
}

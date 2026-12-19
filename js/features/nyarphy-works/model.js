/** @file model.js @brief にゃーふぃー作品のデータ処理。 */
import { safeLink } from "../../core/url.js";

/** @brief にゃーふぃーの作品データの既存 ../portfolio/ をサイト配下に解決する。 */
export function resolveWorkURL(value,root) {
    const safe=safeLink(value,"");
    if(!safe)return "";
    try {
        const base=safe.startsWith("../")?new URL("nyarphy/",root):root;
        const url=new URL(safe,base);
        return ["http:","https:"].includes(url.protocol)?url.href:"";
    }catch{return "";}
}

/**
 * @brief 公開日がある作品を新しい順に取得する。
 * @param {Object} data 作品JSON
 * @returns {Array} 表示用作品一覧
 */
export function prepareWorks(data) {
    if (!Array.isArray(data?.works)) {
        throw new TypeError("nyarphy-works.json の works が不正です。");
    }
    return data.works
        .filter(work => work && typeof work.date === "string" && work.date.trim())
        .sort((a, b) => b.date.localeCompare(a.date));
}

/**
 * @brief トップページ等の表示上限を適用する。0以下は全件表示。
 * @param {Array} works 整列済み作品一覧
 * @param {number} limit 表示上限
 * @returns {Array} 表示対象
 */
export function selectWorks(works, limit = 0) {
    return limit > 0 ? works.slice(0, limit) : works;
}

/**
 * @brief 指定言語の説明文を取得する。英語未設定なら日本語を表示する。
 * @param {Object} work 作品情報
 * @param {string} lang 表示言語
 * @returns {string} 説明文
 */
export function workDescription(work, lang) {
    return work.description?.[lang === "en" ? "en" : "ja"] || work.description?.ja || "";
}

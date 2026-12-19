/** @file model.js @brief バナー情報の検証とスライド番号の計算。 */
import { safeLink } from "../../core/url.js";

const string = value => typeof value === "string" ? value : "";

/**
 * @brief JSONから表示用バナーデータを生成する。
 * @param {unknown} data バナー一覧JSON
 * @returns {Array} 入力順を維持したバナー
 */
export function normalizeBanners(data) {
    if (!Array.isArray(data)) throw new TypeError("バナーデータの形式が不正です。");
    return data.filter(item=>item && typeof item==="object" && !Array.isArray(item)).map(item=>({
        title:string(item.title),
        description:string(item.description),
        circle:["nyarphy","common"].includes(item.circle) ? item.circle : "cadence",
        image:safeLink(item.image,""),
        url:safeLink(item.url,""),
        position:["top","center","bottom"].includes(item.position) ? item.position : "center"
    }));
}

/** @brief 前後移動時にスライド番号を循環させる。 */
export function wrapSlideIndex(index,count) {
    if (!Number.isInteger(count) || count<=0) return 0;
    const value = Number.isFinite(index) ? Math.trunc(index) : 0;
    return ((value%count)+count)%count;
}

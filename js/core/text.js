/**
 * @file text.js
 * @brief テキスト処理の共通基盤。
 */

/**
 * @brief 文字列をHTMLテキスト・引用符付き属性値向けにエスケープする。
 * @param {unknown} [value=""] エスケープ対象
 * @returns {string} エスケープ済み文字列
 * @note HTMLのサニタイズではない。URLの安全性やHTMLタグの許可判定は別途必要。
 */
export function escapeHtml(value = '') {
    return String(value).replace(/[&<>"']/g, char => ({
        '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
    })[char]);
}

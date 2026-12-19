/**
 * @file dom.js
 * @brief DOM初期化処理の共通基盤。
 */

/**
 * @brief DOM構築後に指定された初期化処理を一度実行する。
 * @param {function(): void} callback 初期化関数
 * @returns {void}
 */
export function onDomReady(callback) {
    if (typeof callback !== 'function') throw new TypeError('初期化関数を指定してください');
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', callback, { once: true });
    } else {
        callback();
    }
}

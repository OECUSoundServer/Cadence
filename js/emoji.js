/**
 * @file emoji.js
 * @brief インライン絵文字画像の高さを親要素の文字サイズに合わせる。
 */
(function () {
    'use strict';

    /**
     * @brief 指定した絵文字の高さを親要素の文字サイズに同期する。
     * @param {HTMLElement} element 絵文字要素（.emoji）
     * @returns {void}
     */
    function resizeEmoji(element) {
        if (!element.parentElement) return;
        const fontSize = window.getComputedStyle(element.parentElement).fontSize;
        if (fontSize) element.style.height = fontSize;
    }

    /** @brief DOM内のすべての絵文字を初期化する。 @returns {void} */
    function initializeEmoji() {
        document.querySelectorAll('.emoji').forEach(resizeEmoji);
    }

    // グローバル変数を定義せず、DOM構築後に一度高さを設定する。
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', initializeEmoji, { once: true });
    } else {
        initializeEmoji();
    }
})();

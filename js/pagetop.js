/**
 * @file pagetop.js
 * @brief ページ先頭へ戻るボタンの表示とスクロール操作を管理する。
 * @details 既存の #pagetop、300px の表示しきい値、500ms の演出を維持する。
 */
(function () {
    'use strict';

    /** @type {number} ボタンを表示するスクロール量（px）。 */
    const SHOW_THRESHOLD = 300;
    /** @type {number} ページ先頭へ戻るアニメーション時間（ms）。 */
    const SCROLL_DURATION = 500;

    /**
     * @brief ボタンの表示状態を切り替える。
     * @param {HTMLElement} button 操作対象のボタン
     * @param {boolean} visible trueなら表示、falseなら非表示
     * @returns {void}
     */
    function setVisibility(button, visible) {
        if (typeof window.jQuery === 'function') {
            const $button = window.jQuery(button);
            if (typeof $button.stop === 'function' &&
                typeof $button.fadeIn === 'function' &&
                typeof $button.fadeOut === 'function') {
                $button.stop(true, true);
                if (visible) $button.fadeIn();
                else $button.fadeOut();
                return;
            }
        }
        // jQueryが読み込まれない場合は即時切替にする。
        button.style.display = visible ? 'block' : 'none';
    }

    /**
     * @brief ページ先頭までスクロールする。
     * @returns {void}
     */
    function scrollToTop() {
        if (typeof window.jQuery === 'function') {
            const $page = window.jQuery('body,html');
            if (typeof $page.stop === 'function' && typeof $page.animate === 'function') {
                $page.stop(true, true).animate({ scrollTop: 0 }, SCROLL_DURATION);
                return;
            }
        }
        window.scrollTo({ top: 0, behavior: 'smooth' });
    }

    /**
     * @brief ボタンがあるページだけでスクロール監視と操作を開始する。
     * @returns {void}
     */
    function initializePageTop() {
        const button = document.getElementById('pagetop');
        if (!button || button.getAttribute('data-cadence-pagetop-ready') === 'true') return;
        button.setAttribute('data-cadence-pagetop-ready', 'true');

        // 既存HTMLのhidden属性を表示制御へ移管し、初期状態は非表示にする。
        button.style.display = 'none';
        button.hidden = false;
        const nativeButton = button.tagName.toLowerCase() === 'button';
        if (!nativeButton) {
            button.setAttribute('role', 'button');
            button.setAttribute('tabindex', '0');
        }
        if (!button.hasAttribute('aria-label') && !button.hasAttribute('aria-labelledby')) {
            button.setAttribute('aria-label', 'ページ先頭へ戻る');
        }

        /** @type {boolean} 前回の表示状態。同じ状態では演出を再実行しない。 */
        let previousVisible = false;

        /** @brief スクロール位置に応じて表示状態を更新する。 @returns {void} */
        function updateVisibility() {
            const visible = window.scrollY > SHOW_THRESHOLD;
            if (visible === previousVisible) return;
            previousVisible = visible;
            setVisibility(button, visible);
        }

        window.addEventListener('scroll', updateVisibility, { passive: true });
        button.addEventListener('click', function (event) {
            event.preventDefault();
            scrollToTop();
        });
        if (!nativeButton) {
            button.addEventListener('keydown', function (event) {
                if (event.key === 'Enter' || event.key === ' ') {
                    event.preventDefault();
                    if (!event.repeat) scrollToTop();
                }
            });
        }

        // 戻る操作などで初期スクロール位置が復元された場合にも対応する。
        updateVisibility();
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', initializePageTop, { once: true });
    } else {
        initializePageTop();
    }
})();

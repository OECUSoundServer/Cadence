/**
 * @file loader.js
 * @brief ロード画面の終了・手動閉鎖・タイムアウトを管理する。
 */
(function () {
    'use strict';

    /**
     * @brief HTML属性から正の待機時間を取得する。
     * @param {string|undefined} value 属性の文字列
     * @returns {number} 待機時間（ms）。未指定・無効は0。
     */
    function parseDelay(value) {
        const delay = Number.parseInt(value, 10);
        return Number.isFinite(delay) && delay > 0 ? delay : 0;
    }

    /** @brief ロード画面を一度だけ初期化する。 @returns {void} */
    function initializeLoader() {
        const wrapper = document.getElementById('loftloader-wrapper');
        if (!wrapper || wrapper.getAttribute('data-cadence-loader-ready') === 'true') return;
        wrapper.setAttribute('data-cadence-loader-ready', 'true');

        const closeButton = wrapper.querySelector('.loader-close-button');
        const showCloseTime = parseDelay(wrapper.dataset.showCloseTime);
        const maxLoadTime = parseDelay(wrapper.dataset.maxLoadTime);
        /** @type {boolean} 終了済みフラグ。 */
        let finished = false;
        /** @type {number|undefined} 閉じるボタンの表示タイマー。 */
        let showTimer;
        /** @type {number|undefined} 強制終了タイマー。 */
        let maxTimer;

        /** @brief ロード画面を終了し、不要なタイマー・リスナーを解除する。 @returns {void} */
        function finish() {
            if (finished) return;
            finished = true;
            document.body.classList.add('loaded');
            window.clearTimeout(showTimer);
            window.clearTimeout(maxTimer);
            window.removeEventListener('load', finish);
            if (closeButton) closeButton.removeEventListener('click', finish);
        }

        // スクリプトがページ読み込み完了後に実行された場合も終了できる。
        if (document.readyState === 'complete' || document.body.classList.contains('loaded')) {
            finish();
            return;
        }
        window.addEventListener('load', finish, { once: true });
        if (closeButton) {
            closeButton.addEventListener('click', finish, { once: true });
            if (showCloseTime) {
                showTimer = window.setTimeout(function () {
                    closeButton.style.display = '';
                }, showCloseTime);
            }
        }
        if (maxLoadTime) maxTimer = window.setTimeout(finish, maxLoadTime);
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', initializeLoader, { once: true });
    } else {
        initializeLoader();
    }
})();

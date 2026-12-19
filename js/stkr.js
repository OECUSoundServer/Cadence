/**
 * @file stkr.js
 * @brief マウスカーソルの位置に肉球エフェクトを表示する。
 * @details 既存CSSの .shine を使用し、表示時間・生成間隔を維持する。
 */
(function () {
    'use strict';

    /** @type {number} 肉球エフェクトの生成間隔（ms）。 */
    const SPAWN_INTERVAL = 300;
    /** @type {number} 肉球エフェクトの表示寿命（ms）。 */
    const EFFECT_LIFETIME = 500;

    /**
     * @brief 指定した画面座標に装飾用の肉球を生成する。
     * @param {HTMLElement} body 挿入先のbody要素
     * @param {number} x 画面左端からの座標（px）
     * @param {number} y 画面上端からの座標（px）
     * @returns {void}
     */
    function createEffect(body, x, y) {
        const effect = document.createElement('p');
        effect.className = 'shine';
        effect.style.top = y + 'px';
        effect.style.left = x + 'px';
        // 装飾が背後のリンクやボタンの操作を妨げないようにする。
        effect.style.pointerEvents = 'none';
        effect.setAttribute('aria-hidden', 'true');
        body.prepend(effect);

        // CSSアニメーション終了後に要素を削除する。
        window.setTimeout(function () {
            effect.remove();
        }, EFFECT_LIFETIME);
    }

    /** @brief マウス追従演出を一度だけ初期化する。 @returns {void} */
    function initializeStalker() {
        const body = document.body;
        if (!body || body.getAttribute('data-cadence-stkr-ready') === 'true') return;
        body.setAttribute('data-cadence-stkr-ready', 'true');

        /** @type {boolean} 次の肉球を生成できるかどうか。 */
        let canSpawn = true;

        document.addEventListener('mousemove', function (event) {
            if (!canSpawn) return;
            canSpawn = false;
            createEffect(body, event.clientX, event.clientY);
            window.setTimeout(function () {
                canSpawn = true;
            }, SPAWN_INTERVAL);
        }, { passive: true });
    }

    // jQueryに依存せず、DOM構築後に初期化する。
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', initializeStalker, { once: true });
    } else {
        initializeStalker();
    }
})();

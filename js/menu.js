/**
 * @file menu.js
 * @brief ハンバーガーメニューの開閉と初期化を管理する。
 * @details Cadenceの既存HTML・CSSとjQueryのスライドアニメーションを維持する。
 *          旧primary-nav形式にも対応し、年号更新処理には依存しない。
 */
(function () {
    'use strict';

    /**
     * @brief スマートフォン用ナビゲーションの表示状態を更新する。
     * @param {HTMLElement} nav 対象ナビゲーション要素
     * @param {boolean} expanded trueなら開く、falseなら閉じる
     * @returns {void}
     */
    function setMobileVisibility(nav, expanded) {
        // 既存のスライド演出を維持し、連続操作時のアニメーション待ちを解消する。
        if (typeof window.jQuery === 'function') {
            const $nav = window.jQuery(nav);
            if (typeof $nav.stop === 'function' &&
                typeof $nav.slideDown === 'function' &&
                typeof $nav.slideUp === 'function') {
                $nav.stop(true, true);
                if (expanded) {
                    $nav.slideDown();
                } else {
                    $nav.slideUp();
                }
                return;
            }
        }

        // jQueryが読み込めなかった場合もメニュー自体は利用できるようにする。
        nav.style.display = expanded ? 'block' : 'none';
    }

    /**
     * @brief 開閉ボタンへクリック・キーボード操作を登録する。
     * @param {HTMLElement} button ハンバーガーメニューの操作要素
     * @param {HTMLElement} nav 操作対象のナビゲーション
     * @param {function(boolean): void} onToggle 開閉後の表示更新処理
     * @param {boolean} initialExpanded 初期表示状態
     * @returns {void}
     */
    function bindToggle(button, nav, onToggle, initialExpanded) {
        // スクリプトが重複して読み込まれてもイベントを二重登録しない。
        if (button.getAttribute('data-cadence-menu-ready') === 'true') return;
        button.setAttribute('data-cadence-menu-ready', 'true');

        // 既存のdiv構造を維持したまま、操作ボタンとして認識可能にする。
        const isNativeButton = button.tagName.toLowerCase() === 'button';
        if (!isNativeButton) {
            button.setAttribute('role', 'button');
            button.setAttribute('tabindex', '0');
        }
        if (!button.hasAttribute('aria-label') && !button.hasAttribute('aria-labelledby')) {
            button.setAttribute('aria-label', 'メニュー');
        }
        if (!nav.id && !document.getElementById('cadence-mobile-nav')) {
            nav.id = 'cadence-mobile-nav';
        }
        if (nav.id) button.setAttribute('aria-controls', nav.id);
        button.setAttribute('aria-expanded', String(initialExpanded));

        /** @brief 現在の開閉状態を反転する。 @returns {void} */
        function toggle() {
            const expanded = button.getAttribute('aria-expanded') !== 'true';
            button.setAttribute('aria-expanded', String(expanded));
            onToggle(expanded);
        }

        button.addEventListener('click', toggle);
        if (!isNativeButton) {
            button.addEventListener('keydown', function (event) {
                if (event.key === 'Enter' || event.key === ' ') {
                    event.preventDefault();
                    if (!event.repeat) toggle();
                }
            });
        }
    }

    /**
     * @brief ページ内のメニューを検出し、開閉処理を初期化する。
     * @returns {void}
     */
    function initializeMenu() {
        const button = document.getElementById('hamburger');
        if (!button) return;

        // 同じヘッダー内だけを操作し、他の .sm や .icon へ影響させない。
        const header = button.closest('.header');
        const mobileNav = header && header.querySelector('.nav.sm');
        if (mobileNav) {
            const icon = button.querySelector('.icon');
            const initialExpanded = icon ? icon.classList.contains('close') : false;
            bindToggle(button, mobileNav, function (expanded) {
                if (icon) icon.classList.toggle('close', expanded);
                setMobileVisibility(mobileNav, expanded);
            }, initialExpanded);
            return;
        }

        // 旧year.jsから移管したprimary-nav形式の互換処理。
        const legacyNav = document.getElementById('primary-nav');
        if (legacyNav) {
            bindToggle(button, legacyNav, function (expanded) {
                document.body.classList.toggle('nav-open', expanded);
            }, button.getAttribute('aria-expanded') === 'true');
        }
    }

    // head・body末尾のいずれから読み込んでも、DOM構築後に初期化する。
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', initializeMenu, { once: true });
    } else {
        initializeMenu();
    }
})();

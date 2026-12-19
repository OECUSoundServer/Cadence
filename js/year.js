/**
 * @file year.js
 * @brief 著作権表記の年号を更新する。
 * @details .copyright-year の data-start-year を利用する。
 *          従来の #year-range も Cadence の開始年（2022年）として扱う。
 *
 * ナビゲーションの開閉はmenu.jsが担当する。
 */
(function () {
    'use strict';

    /**
     * @brief 開始年と現在年から著作権表記用の文字列を生成する。
     * @param {number} startYear 開始年（西暦）
     * @param {number} currentYear 現在年（西暦）
     * @returns {string} 単年または年の範囲
     */
    function formatYear(startYear, currentYear) {
        return currentYear <= startYear
            ? String(startYear)
            : String(startYear) + ' - ' + String(currentYear);
    }

    /**
     * @brief ページ内の全著作権表記を現在の年に合わせて更新する。
     * @returns {void}
     */
    function updateCopyrightYears() {
        const currentYear = new Date().getFullYear();
        const elements = document.querySelectorAll('.copyright-year[data-start-year], #year-range');

        elements.forEach(function (element) {
            const raw = element.getAttribute('data-start-year');
            // 旧形式のIDのみを持つ要素は、従来通り2022年開始とする。
            const startYear = raw === null && element.id === 'year-range' ? 2022 : Number(raw);

            // 無効な設定の場合は既存の表示を保持する。
            if (!Number.isInteger(startYear) || startYear < 1000 || startYear > 9999) return;
            element.textContent = formatYear(startYear, currentYear);
        });
    }

    // head・body末尾のどちらから読み込んでもDOM構築後に更新する。
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', updateCopyrightYears, { once: true });
    } else {
        updateCopyrightYears();
    }
})();

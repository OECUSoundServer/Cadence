/**
 * @file slider.js
 * @brief Slickを使う自動スライダーを初期化する。
 * @details 既存の表示枚数、速度、レスポンシブ設定を維持する。
 */
(function () {
    'use strict';

    /**
     * @brief 既存のSlickオプションを生成する。
     * @returns {Object} スライダー設定
     */
    function createSliderOptions() {
        return {
            arrows: false,
            autoplay: true,
            autoplaySpeed: 0,
            speed: 15000,
            infinite: true,
            pauseOnHover: false,
            pauseOnFocus: false,
            cssEase: 'linear',
            slidesToShow: 4,
            slidesToScroll: 1,
            responsive: [
                { breakpoint: 769, settings: { slidesToShow: 2 } },
                { breakpoint: 426, settings: { slidesToShow: 1.5 } }
            ]
        };
    }

    /** @brief 未初期化のスライダーだけを対象にSlickを起動する。 @returns {void} */
    function initializeSliders() {
        const sliders = document.querySelectorAll('.slider');
        if (!sliders.length) return;
        // 外部ライブラリが未読込でも、ページの他の処理を止めない。
        if (typeof window.jQuery !== 'function' ||
            !window.jQuery.fn || typeof window.jQuery.fn.slick !== 'function') {
            console.warn('[slider.js] Slickが読み込まれていません。');
            return;
        }
        sliders.forEach(function (slider) {
            if (slider.classList.contains('slick-initialized')) return;
            window.jQuery(slider).slick(createSliderOptions());
        });
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', initializeSliders, { once: true });
    } else {
        initializeSliders();
    }
})();

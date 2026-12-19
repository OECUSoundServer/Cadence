/**
 * @file share.js
 * @brief X共有・リンクコピー・結果通知を管理する。
 * @details 既存のHTML属性、公開API CadenceShare.init(options)、見た目を維持する。
 */
(function (root) {
    'use strict';

    // 重複読み込みによるイベントの登録を防止する。
    if (root.CadenceShare && typeof root.CadenceShare.init === 'function') return;

    /** @type {Object} 共有ボタンの共通初期設定。 */
    const defaults = {
        selector: '#share-buttons',
        hashtags: ['Cadence', '同人サークル'],
        via: '',
        fixedUrl: null,
        fixedTitle: null
    };
    /** @type {number} 通知の表示時間（ms）。 */
    const POPUP_DURATION = 1800;
    /** @type {WeakMap<HTMLElement, string>} ボタンごとの最新コピー先URL。 */
    const copyTargets = new WeakMap();
    let popupState = null;

    /**
     * @brief HTML属性と共通設定から共有内容を決定する。
     * @param {HTMLElement} bar 共有ボタンのコンテナ
     * @param {Object} cfg 共有設定
     * @returns {Object} URL・タイトル・ハッシュタグ・via
     */
    function resolveShareData(bar, cfg) {
        return {
            url: bar.dataset.shareUrl || cfg.fixedUrl || location.href.split('#')[0],
            title: bar.dataset.shareTitle || cfg.fixedTitle || document.title || 'Cadence',
            hashtags: bar.dataset.hashtags
                ? bar.dataset.hashtags.split(',').map(value => value.trim()).filter(Boolean)
                : cfg.hashtags,
            via: bar.dataset.via || cfg.via
        };
    }

    /**
     * @brief Xの投稿画面へ移動するURLを生成する。
     * @param {Object} data 共有内容
     * @returns {string} X共有URL
     */
    function buildX(data) {
        const url = new URL('https://twitter.com/intent/tweet');
        url.searchParams.set('text', data.title);
        url.searchParams.set('url', data.url);
        if (data.hashtags && data.hashtags.length) url.searchParams.set('hashtags', data.hashtags.join(','));
        if (data.via) url.searchParams.set('via', data.via.replace(/^@/, ''));
        return url.toString();
    }

    /**
     * @brief 共有用のCSSを一度だけ登録する。
     * @param {string} id style要素のID
     * @param {string} css CSS文字列
     * @returns {void}
     */
    function injectStyle(id, css) {
        if (document.getElementById(id)) return;
        const style = document.createElement('style');
        style.id = id;
        style.textContent = css;
        document.head.appendChild(style);
    }

    /** @brief コピー結果通知のCSSを登録する。 @returns {void} */
    function ensureCopyPopupStyles() {
        injectStyle('copy-popup-style', `
      .copy-popup-backdrop{
        position:fixed; inset:0; background:rgba(0,0,0,.35);
        display:flex; align-items:center; justify-content:center;
        z-index: 9999; opacity:0; pointer-events:none;
        transition: opacity .18s ease;
      }
      .copy-popup-backdrop.show{ opacity:1; pointer-events:auto; }
      .copy-popup{
        background:#111; color:#fff; border-radius:12px; padding:16px 18px;
        min-width: 220px; max-width: 86vw; box-shadow: 0 12px 40px rgba(0,0,0,.35);
        transform: scale(.96); opacity:0; transition: transform .18s ease, opacity .18s ease;
      }
      .copy-popup.show{ transform: scale(1); opacity:1; }
      .copy-popup .row{ display:flex; gap:10px; align-items:center; }
      .copy-popup .row i{ font-size:18px; }
      .copy-popup .msg{ font-size:14px; line-height:1.5; }
      .copy-popup .close{
        margin-top:12px; display:inline-flex; align-items:center; gap:8px;
        background:#fff; color:#111; border:0; border-radius:999px; padding:8px 14px; cursor:pointer;
        font-weight:600;
      }
      @media (prefers-reduced-motion: reduce){
        .copy-popup-backdrop, .copy-popup{ transition:none; }
      }
    `);
    }

    /** @brief 共有ボタンのCSSを登録する。 @returns {void} */
    function ensureShareStyles() {
        injectStyle('share-style', `
      .share-bar{margin-top:.75rem;display:flex;justify-content:center;align-items:center;gap:.6rem;flex-wrap:wrap}
      .share-bar a,.share-bar button{
        display:inline-flex;align-items:center;gap:.45rem;
        padding:.5rem .9rem;border:1px solid rgba(255,255,255,.28);border-radius:.6rem;
        background:#fff;color:#111;text-decoration:none;cursor:pointer;font-size:14px;font-weight:500;
        transition:transform .08s ease, background .15s ease, box-shadow .15s ease
      }
      .share-bar a:hover,.share-bar button:hover{background:#f5f5f5;transform:translateY(-1px)}
      .share-bar i{font-size:1.1em;line-height:1;display:block}
      .share-bar .share-status{font-size:12px;color:#9be1a1;margin-left:.25rem}
    `);
    }

    /**
     * @brief 通知を閉じ、現在の通知用タイマーを解除する。
     * @param {Object} state 通知の状態
     * @returns {void}
     */
    function closePopup(state) {
        if (state.timer !== null) root.clearTimeout(state.timer);
        if (state.frame !== null) root.cancelAnimationFrame(state.frame);
        state.timer = null;
        state.frame = null;
        state.open = false;
        state.popup.classList.remove('show');
        state.backdrop.classList.remove('show');
        state.backdrop.setAttribute('aria-hidden', 'true');
        state.backdrop.setAttribute('inert', '');
    }

    /** @brief 通知要素を一度だけ生成し、閉じる操作を登録する。 @returns {Object} */
    function getPopupState() {
        if (popupState) return popupState;
        ensureCopyPopupStyles();
        let backdrop = document.querySelector('.copy-popup-backdrop');
        if (!backdrop) {
            backdrop = document.createElement('div');
            backdrop.className = 'copy-popup-backdrop';
            backdrop.innerHTML = `
        <div class="copy-popup" role="alertdialog" aria-live="assertive" aria-modal="true">
          <div class="row">
            <i class="fa-solid fa-check"></i>
            <div class="msg"></div>
          </div>
          <button class="close" type="button"><i class="fa-solid fa-xmark"></i><span> 閉じる</span></button>
        </div>
      `;
            document.body.appendChild(backdrop);
        }
        const popup = backdrop.querySelector('.copy-popup');
        const state = { backdrop, popup, timer: null, frame: null, open: false };
        backdrop.setAttribute('aria-hidden', 'true');
        backdrop.setAttribute('inert', '');
        backdrop.addEventListener('click', event => {
            if (state.open && event.target === backdrop) closePopup(state);
        });
        popup.querySelector('.close').addEventListener('click', () => closePopup(state));
        document.addEventListener('keydown', event => {
            if (state.open && event.key === 'Escape') closePopup(state);
        });
        popupState = state;
        return state;
    }

    /**
     * @brief コピー結果を通知する。連続操作時は古いタイマーを解除する。
     * @param {boolean} success コピーの成否
     * @returns {void}
     */
    function showCopyPopup(success) {
        const state = getPopupState();
        if (state.timer !== null) root.clearTimeout(state.timer);
        if (state.frame !== null) root.cancelAnimationFrame(state.frame);
        state.popup.querySelector('.msg').textContent = success
            ? 'リンクをコピーしました' : 'リンクをコピーできませんでした';
        const icon = state.popup.querySelector('.row i');
        if (icon) icon.className = success ? 'fa-solid fa-check' : 'fa-solid fa-xmark';
        state.open = true;
        state.backdrop.setAttribute('aria-hidden', 'false');
        state.backdrop.removeAttribute('inert');
        // 連続表示でも1.8秒の計測を最新の通知からやり直す。
        state.frame = root.requestAnimationFrame(() => {
            state.frame = null;
            if (!state.open) return;
            state.backdrop.classList.add('show');
            state.popup.classList.add('show');
        });
        state.timer = root.setTimeout(() => closePopup(state), POPUP_DURATION);
    }

    /**
     * @brief クリップボードAPIが使用できない場合のコピー処理。
     * @param {string} text コピーする文字列
     * @returns {boolean} コピーに成功したか
     */
    function fallbackCopy(text) {
        const textarea = document.createElement('textarea');
        const active = document.activeElement;
        textarea.value = text;
        textarea.style.position = 'fixed';
        textarea.style.opacity = '0';
        document.body.appendChild(textarea);
        try {
            textarea.select();
            return typeof document.execCommand === 'function' && document.execCommand('copy') === true;
        } catch {
            return false;
        } finally {
            textarea.remove();
            if (active && typeof active.focus === 'function') active.focus();
        }
    }

    /**
     * @brief クリップボードへ書き込み、成否を返す。
     * @param {string} text コピーする文字列
     * @returns {Promise<boolean>} コピーに成功したか
     */
    async function copyText(text) {
        try {
            if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
                await navigator.clipboard.writeText(text);
                return true;
            }
        } catch {
            // 権限や非セキュアな環境などで使用できない場合は代替方式へ進む。
        }
        return fallbackCopy(text);
    }

    /**
     * @brief 共有コンテナ内の要素を取得または作成する。
     * @param {HTMLElement} bar コンテナ
     * @param {string} selector 対象セレクタ
     * @param {string} tag 新規作成時のタグ
     * @returns {HTMLElement} 対象要素
     */
    function getOrCreate(bar, selector, tag) {
        let element = bar.querySelector(selector);
        if (!element) {
            element = document.createElement(tag);
            element.className = selector.slice(1);
            bar.appendChild(element);
        }
        return element;
    }

    /**
     * @brief 共有コンテナの表示とイベントを更新する。
     * @param {HTMLElement} bar 対象コンテナ
     * @param {Object} cfg 共有設定
     * @returns {void}
     */
    function setupBar(bar, cfg) {
        const data = resolveShareData(bar, cfg);
        const anchor = getOrCreate(bar, '.share-x', 'a');
        const button = getOrCreate(bar, '.share-copy', 'button');
        const status = getOrCreate(bar, '.share-status', 'span');

        anchor.target = '_blank';
        anchor.rel = 'noopener';
        anchor.innerHTML = '<i class="fa-brands fa-x-twitter"></i><span>Xで共有</span>';
        anchor.href = buildX(data);
        anchor.setAttribute('aria-label', 'Xで共有');

        button.type = 'button';
        button.innerHTML = '<i class="fa-solid fa-link"></i><span>リンクをコピー</span>';
        button.setAttribute('aria-label', 'リンクをコピー');
        status.textContent = '';
        status.setAttribute('aria-live', 'polite');

        if (!copyTargets.has(button)) {
            button.addEventListener('click', async () => {
                // 再初期化後もクリック時点の最新のURLを取得する。
                const success = await copyText(copyTargets.get(button));
                showCopyPopup(success);
            });
        }
        copyTargets.set(button, data.url);
    }

    /**
     * @brief 指定された共有コンテナを初期化・更新する（既存公開API）。
     * @param {Object} [options={}] selector、hashtags、via、fixedUrl、fixedTitle
     * @returns {void}
     */
    function init(options = {}) {
        const cfg = Object.assign({}, defaults, options);
        const bars = document.querySelectorAll(cfg.selector);
        if (!bars.length) return;
        ensureShareStyles();
        bars.forEach(bar => setupBar(bar, cfg));
    }

    // 既存API名を維持し、必要に応じた再初期化にも対応する。
    root.CadenceShare = { init };
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', () => init(), { once: true });
    } else {
        init();
    }
})(window);

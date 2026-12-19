/** @file countdown.js @brief 締切計算と各ページ共通のカウントダウン更新。 */

/** @brief 締切までの残秒を日・時・分・秒に分解する。 */
export function remainingTime(deadline,now=Date.now()) {
    if (!deadline) return null;
    const end = new Date(deadline).getTime();
    if (!Number.isFinite(end)) return null;
    const diff = end-now;
    const sec = Math.max(0,Math.floor(diff/1000));
    return {expired:diff<=0,days:Math.floor(sec/86400),hours:Math.floor(sec%86400/3600),
        minutes:Math.floor(sec%3600/60),seconds:sec%60};
}

/** @brief 一つの締切要素を更新する。募集カードの終了バッジにも対応。 */
export function updateCountdown(element,now=Date.now()) {
    const card = element.closest(".ongoing-card");
    const raw = element.getAttribute("data-deadline") || element.getAttribute("data-target-time");
    if (!raw) return;
    const value = remainingTime(raw,now);
    if (!value) {
        if (card) element.textContent = "--";
        return;
    }
    const {expired,days,hours,minutes,seconds} = value;
    element.textContent = expired && !card ? "締切" : `残り：${days}日 ${hours}時間 ${minutes}分 ${seconds}秒`;
    if (expired && card) {
        const badge = card.querySelector(".badge");
        if (badge) {
            badge.classList.remove("badge-open","badge-planned");
            badge.classList.add("badge-closed");
            badge.textContent = "終了";
            badge.setAttribute("aria-label","終了");
        }
    }
}

let timer = null;
let lifecycleReady = false;

/** @brief すべての締切を更新する。動的に追加されたカードも対象。 */
function tick() {
    const now = Date.now();
    const nodes = document.querySelectorAll(".countdown[data-deadline], .countdown[data-target-time]");
    nodes.forEach(node=>updateCountdown(node,now));
    return nodes.length;
}

function stop() {
    if (timer !== null) clearInterval(timer);
    timer = null;
}

/** @brief 1ページにつき1個だけ共有タイマーを開始する。 */
export function startCountdowns() {
    if (!lifecycleReady) {
        lifecycleReady = true;
        window.addEventListener("pagehide",stop);
        window.addEventListener("pageshow",startCountdowns);
    }
    if (tick() && timer === null) timer = setInterval(tick,1000);
}

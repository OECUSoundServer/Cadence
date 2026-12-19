/** @file autoplay.js @brief 複数の停止条件を独立して管理する自動再生。 */

/**
 * @brief 自動再生タイマーを作成する。停止条件が一つでもあれば再生しない。
 * @param {Function} onTick 自動切り替え処理
 * @param {number} interval 切り替え間隔（ms）
 * @returns {Object} 停止条件更新・再開・停止処理
 */
export function createAutoplay(onTick,interval=5000) {
    const reasons=new Set();
    let timer=null;

    function stop() {
        if(timer!==null) clearInterval(timer);
        timer=null;
    }

    function restart() {
        stop();
        if(!reasons.size) timer=setInterval(onTick,interval);
    }

    function setPaused(reason,paused) {
        const before=reasons.has(reason);
        if(paused) reasons.add(reason);
        else reasons.delete(reason);
        if(before!==paused) restart();
    }

    return {setPaused,restart,stop};
}

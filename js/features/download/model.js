/** @file model.js @brief ファイル形式・合計再生時間の表示用計算。 */

/** @brief 独自ラベルを優先し、未指定の形式は大文字で表示する。 */
export function getFormatLabel(file) {
    return file.label||String(file.format||"").toUpperCase()||"ファイル";
}

/** @brief mm:ss / hh:mm:ss の再生時間を合計する。不正な値は合計しない。 */
export function calculateTotalTime(tracks) {
    let total=0;
    for(const track of tracks) {
        if(!track?.duration)continue;
        const parts=String(track.duration).split(":");
        if(![2,3].includes(parts.length) || parts.some(part=>!/^\d+$/.test(part)))continue;
        const seconds=parts.reduce((value,part)=>value*60+Number(part),0);
        if(Number.isSafeInteger(seconds) && Number.isSafeInteger(total+seconds))total+=seconds;
    }
    const hours=Math.floor(total/3600);
    const minutes=Math.floor(total%3600/60);
    const seconds=String(total%60).padStart(2,"0");
    return hours>0?`${hours}:${String(minutes).padStart(2,"0")}:${seconds}`:`${minutes}:${seconds}`;
}

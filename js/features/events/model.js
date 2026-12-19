/** @file model.js @brief イベントデータ・開催期間・一覧選択・リンクの共通処理。 */
export const CIRCLE_NAMES = Object.freeze({
    cadence:"Cadence", nyarphy:"にゃーふぃーの法則", common:"共通"
});

/** @brief circle未設定の場合は既存仕様のCadenceとする。 */
export function getCircle(value) {
    const circle=String(value||"").trim().toLowerCase();
    return circle||"cadence";
}

/** @brief 年月日をローカル日付に変換する。存在しない日付は無効。 */
function localDate(year,month,day) {
    const d=new Date(0);
    d.setFullYear(year,month-1,day);
    d.setHours(0,0,0,0);
    return d.getFullYear()===year&&d.getMonth()===month-1&&d.getDate()===day?d:null;
}
function parseDate(value) {
    const m=String(value??"").trim().match(/^(\d{4})[/-](\d{1,2})[/-](\d{1,2})$/);
    return m?localDate(...m.slice(1).map(Number)):null;
}

/** @brief 単日・複数日・明示startDate/endDateに対応。日付不正はnull。
 * @details 年未指定の終了月日が開始より前の場合、年またぎとして補う。
 */
export function parseEventDates(event) {
    const raw=String(event.date||"").trim();
    const m=raw.match(/^(\d{4}[/-]\d{1,2}[/-]\d{1,2})(?:\s*[~〜～]\s*(?:(\d{4})[/-])?(\d{1,2})[/-](\d{1,2}))?$/);
    const start=parseDate(event.startDate||m?.[1]);
    if(!start)return null;
    let end=start;
    if(event.endDate)end=parseDate(event.endDate);
    else if(m?.[3]){
        const year=Number(m[2]||start.getFullYear()),month=Number(m[3]),day=Number(m[4]);
        end=localDate(year,month,day);
        if(end&&end<start&&!m[2]&&month<start.getMonth()+1)end=localDate(year+1,month,day);
    }
    return end&&end>=start?{start,end}:null;
}

/** @brief JSONレコードを共通の形へ変換。日付未確定の表示用レコードも保持する。 */
export function normalizeEvents(data) {
    if(!data||typeof data!=="object"||Array.isArray(data))throw new TypeError("events.json の形式が不正です。");
    return Object.entries(data).flatMap(([id,event])=>{
        if(!event||typeof event!=="object"||Array.isArray(event))return [];
        const dates=parseEventDates(event);
        return [{...event,id,circle:getCircle(event.circle),start:dates?.start??null,end:dates?.end??null,
            year:dates?.start.getFullYear()??null,dateText:event.date||event.startDate||"",title:event.eventName||id}];
    });
}

/** @brief 開催年別一覧などの新しい順。日付未確定は末尾に置く。 */
export function newestFirst(events) {
    return [...events].sort((a,b)=>{
        if(!a.start||!b.start)return a.start===b.start?0:a.start?-1:1;
        return b.start-a.start;
    });
}

/** @brief 開催中・開催予定を最終日基準で判定する。 */
export function upcomingEvents(events,now=new Date(),limit=5) {
    const today=new Date(now);today.setHours(0,0,0,0);
    const max=Number.isFinite(Number(limit))?Math.max(0,Math.trunc(Number(limit))):5;
    return events.filter(event=>event.start&&event.end&&event.end>=today&&event.showOnPortal!==false)
        .sort((a,b)=>a.start-b.start).slice(0,max);
}

/** @brief イベントリンクをサイトルートから解決する。
 * @details Cadenceの既存相対URLはevent/基準。にゃーふぃーはnyarphy/基準。
 * 明示nullはリンクなし。Cadence系のURL未指定は共通お品書きへ。
 */
export function resolveEventURL(event,siteRoot) {
    const circle=getCircle(event.circle);
    const base=new URL(circle==="nyarphy"?"nyarphy/":"event/",siteRoot);
    if(!Object.hasOwn(event,"url")){
        if(circle==="nyarphy")return null;
        return new URL("e.html?e="+encodeURIComponent(event.id),base).href;
    }
    if(typeof event.url!=="string"||!event.url.trim())return null;
    try{
        const url=new URL(event.url.trim(),base);
        return ["http:","https:"].includes(url.protocol)?url.href:null;
    }catch{return null;}
}

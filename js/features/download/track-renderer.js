/** @file track-renderer.js @brief アルバム収録曲とBandLabプレーヤーの描画。 */
import { calculateTotalTime } from "./model.js";
import { safeLink } from "../../core/url.js";
const $=id=>document.getElementById(id);
function text(id,value) {
    const node=$(id);
    if(node)node.textContent=value;
}

/** @brief 登録済みの試聴曲を既存のレイアウトで表示する。 */
export function renderTracks(data) {
    const tracks=data.tracks;
    const area=$("album-player-area"),root=$("album-track-list");
    if(!area||!root)return;
    root.replaceChildren();
    area.hidden=true;
    if(!Array.isArray(tracks)||!tracks.length)return;
    const cover=$("album-listen-cover");
    if(cover) {
        const src=safeLink(data.cover,"");
        cover.hidden=!src;
        if(src){cover.src=src;cover.alt=data.title||"";}
    }
    text("album-listen-name",data.title||"");
    text("album-track-count",`${tracks.length} Tracks`);
    text("album-total-time",calculateTotalTime(tracks));
    tracks.forEach((track,index)=>{
        if(!track?.bandlab)return;
        const item=document.createElement("div");
        item.className="album-track";
        const title=document.createElement("p");
        title.className="album-track-title";
        title.textContent=track.title||`Track ${index+1}`;
        const iframe=document.createElement("iframe");
        iframe.className="bandlab-player";
        iframe.src="https://www.bandlab.com/embed/shout/?id="+encodeURIComponent(track.bandlab);
        iframe.width="100%";
        iframe.height="240";
        iframe.loading="lazy";
        iframe.title=`${title.textContent} を再生`;
        iframe.setAttribute("allowfullscreen","");
        item.appendChild(title);
        item.appendChild(iframe);
        root.appendChild(item);
    });
    area.hidden=root.children.length===0;
}

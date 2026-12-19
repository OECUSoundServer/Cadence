/** @file video-renderer.js @brief MVの選択ボタンと単一プレーヤーの描画。 */
import { getVideos } from "./video-model.js";

/** @brief 埋め込みまたは動画ファイルのプレーヤーを生成する。 */
function createPlayer(video,title) {
    if(video.type==="file") {
        const player=document.createElement("video");
        player.src=video.url;
        player.controls=true;
        player.preload="metadata";
        player.setAttribute("aria-label",title);
        return player;
    }
    const player=document.createElement("iframe");
    player.src=video.url;
    player.title=title;
    player.allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share";
    player.allowFullscreen=true;
    player.loading="lazy";
    return player;
}

/**
 * @brief 公開MVが1件なら従来通り、複数なら切替ボタンを表示する。
 * @details 歌詞言語を変えても再生中の動画は変更しない。
 *          切替時だけ旧プレーヤーを破棄し、選択された動画を読み込む。
 */
export function renderVideos(song) {
    const media=document.getElementById("media-follow");
    const side=document.getElementById("lyrics-video");
    if(!media||!side)return;
    const videos=getVideos(song);
    side.replaceChildren();
    side.hidden=videos.length===0;
    media.dataset.video=String(videos.length>0);
    if(!videos.length)return;

    const heading=document.createElement("h2");
    heading.textContent=videos.length===1 && videos[0].hasLabel
        ? `ミュージックビデオ（${videos[0].label}）` : "ミュージックビデオ";
    const box=document.createElement("div");
    box.className="detail-player";
    const buttons=[];
    let active=-1,player;

    function select(index) {
        if(index===active || !videos[index])return;
        // 直接動画の再生を明示的に停止。iframeはDOMから除去する。
        player?.pause?.();
        const video=videos[index];
        player=createPlayer(video,`${song.title||"楽曲"} - ${video.label}`);
        box.replaceChildren(player);
        active=index;
        for(const [i,button] of buttons.entries())button.setAttribute("aria-pressed",String(i===index));
    }

    side.append(heading);
    if(videos.length>1) {
        const controls=document.createElement("div");
        controls.className="detail-mv-switch";
        controls.setAttribute("role","group");
        controls.setAttribute("aria-label","MVバージョン切り替え");
        for(const [index,video] of videos.entries()) {
            const button=document.createElement("button");
            button.type="button";
            button.className="detail-mv-button";
            button.textContent=video.label;
            button.addEventListener("click",()=>select(index));
            controls.append(button);
            buttons.push(button);
        }
        side.append(controls);
    }
    side.append(box);
    select(0);
}

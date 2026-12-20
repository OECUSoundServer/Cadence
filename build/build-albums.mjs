// 作品ページを共通テンプレートから静的生成する。既存の個別本文を保持。
import {readFileSync,writeFileSync,readdirSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {join} from 'node:path';
import {enrichAlbums,rankAlbums} from './album-relevance.mjs';
const root=fileURLToPath(new URL('../',import.meta.url));
const read=p=>readFileSync(join(root,p),'utf8');
const themes=JSON.parse(read('data/albums/themes.json'));
const template=read('templates/album/detail.html');
const heading=read('templates/album/heading.html');
const dir='data/albums/pages';
const apply=process.argv.includes('--apply');
// 選択色に対してコントラストの高い白または黒を選ぶ。
function ink(hex){
 const rgb=hex.slice(1).match(/../g).map(x=>parseInt(x,16)/255).map(x=>x<=.04045?x/12.92:((x+.055)/1.055)**2.4);
 const l=rgb[0]*.2126+rgb[1]*.7152+rgb[2]*.0722;
 return l>.179?'#000000':'#ffffff';
}
// アクセント色を暗くしてホバー色を生成する。
function darken(hex){
 return '#'+hex.slice(1).match(/../g).map(x=>Math.round(parseInt(x,16)*0.78).toString(16).padStart(2,'0')).join('');
}

// 推薦設定は任意。作品別設定を優先する。
const settings=JSON.parse(read('data/albums/recommendations.json'));
const names=readdirSync(join(root,dir)).filter(n=>/^CAD-\d{4}\.json$/.test(n));
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const albums=enrichAlbums(names.map(name=>{
 const p=JSON.parse(read(`${dir}/${name}`));
 const title=p.before.match(/<title>(.*?)<\/title>/is)?.[1]?.replace(/^Cadence[｜|]/,'')??name;
 const img=(p.content.match(/<img\b[^>]*>/gi)??[]).find(t=>/\balt=["']jacket["']/i.test(t))?.match(/\bsrc=["']([^"']+)["']/i)?.[1]??'';
 const kind=p.content.match(/<th[^>]*>\s*種別\s*<\/th>\s*<td[^>]*>(.*?)<\/td>/is)?.[1]?.replace(/<[^>]*>/g,'').trim()??'';
 return {id:name.slice(0,-5),title,img,kind,page:p};
}),JSON.parse(read("portfolio/data.json")));
function recommendations(id,page){
 const cfg={...settings.defaults,...settings.pages?.[id],...page.recommendations};
 if(!['none','manual','auto','hybrid'].includes(cfg.mode)) throw Error(`Invalid recommendation mode: ${id}`);
 if(cfg.mode==='none')return '';
 const limit=cfg.limit??4;
 if(!Number.isInteger(limit)||limit<1||limit>12)throw Error(`Invalid recommendation limit: ${id}`);
 const current=albums.find(a=>a.id===id);
 const eligible=albums.filter(a=>(!a.date||a.date<=new Date().toISOString().slice(0,10))&&a.id!==id&&a.page.recommendations?.eligible!==false&&settings.pages?.[a.id]?.eligible!==false);
 const picked=[];
 function add(a){if(a&&!picked.includes(a)&&picked.length<limit)picked.push(a);}
 if(cfg.mode!=='auto')for(const key of cfg.featured??[]){
  if(!albums.some(a=>a.id===key))throw Error(`Unknown recommendation ${key}: ${id}`);
  add(eligible.find(a=>a.id===key));
 }
 if(cfg.mode!=='manual'){
  rankAlbums(current,eligible,cfg.tagWeights).forEach(add);
 }
 if(!picked.length)return '';
 return `<section class="album-recommendations" aria-labelledby="album-recommendations-title"><h3 class="stripe" id="album-recommendations-title"><img class="emoji" src="../img/nikukyu.svg" alt=""> おすすめ作品</h3><div class="album-recommendation-grid">${picked.map(a=>`<a class="album-recommendation-card" href="${esc(a.href)}">${a.img?`<img src="${esc(a.img)}" alt="" loading="lazy" decoding="async">`:''}<span class="album-recommendation-title">${esc(a.title)}</span><span class="album-recommendation-id">${esc(a.id)} · ${esc(a.medium)}</span></a>`).join('')}</div><a class="album-recommendation-all" href="../portfolio/">作品一覧へ</a></section>`;
}

for(const name of readdirSync(join(root,dir)).filter(n=>/^CAD-\d{4}\.json$/.test(n))){
 const page=JSON.parse(read(`${dir}/${name}`));
 const theme={...themes[page.theme],...page.colors};
 // 作品別の選択色を指定した場合、操作色も連動させる（個別指定優先）。
 theme.accent=page.colors?.accent ?? page.colors?.selection ?? theme.accent;
 if(!themes[page.theme]||!['stripeA','stripeB','selection','note','marker','accent'].every(k=>/^#[0-9a-f]{6}$/i.test(theme[k]))) throw Error(`Invalid theme: ${name}`);
 const vars=`--album-stripe-a:${theme.stripeA};--album-stripe-b:${theme.stripeB};--album-selection:${theme.selection};--album-selection-ink:${ink(theme.selection)};--album-note:${theme.note};--album-marker:${theme.marker};--album-accent:${theme.accent};--album-accent-ink:${ink(theme.accent)};--album-accent-hover:${darken(theme.accent)};--album-accent-hover-ink:${ink(darken(theme.accent))}`;
 const before=page.before.replace(/<\/head>/i,'<link rel="stylesheet" href="../css/album-theme.css">\n</head>').replace(/<body([^>]*)>/i,`<body$1 data-album-theme="${page.theme}" style="${vars}">`);
 const content=page.content.replaceAll('{{heading}}',heading)+recommendations(name.slice(0,-5),page);
 const html=template.replace(/{{(before|content|after)}}/g,(_,k)=>({before,content,after:page.after})[k]);
 const dest=`event/${name.replace(/\.json$/,'.html')}`;
 if(apply) writeFileSync(join(root,dest),html);
 console.log(`${apply?'WRITE':'CHECK'} ${dest}`);
}

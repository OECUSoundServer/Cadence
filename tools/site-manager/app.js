"use strict";
// ガイド定義を読み込み、作業状況はブラウザ内に保存する。サイトのファイルは変更しない。
const nav=document.querySelector("#nav"), content=document.querySelector("#content");
const el=(tag,text)=>{const node=document.createElement(tag);if(text!==undefined)node.textContent=text;return node;};
let guides=[],active;
const storageKey="cadence-site-manager:v1:"+new URL("../../",location.href).pathname;
let state={};try{state=JSON.parse(localStorage.getItem(storageKey)||"{}")||{};}catch{}
function save(){try{localStorage.setItem(storageKey,JSON.stringify(state));}catch{}}
function render(id){
 active=guides.find(g=>g.id===id);if(!active)return;
 nav.querySelectorAll("button").forEach(b=>b.setAttribute("aria-current",String(b.dataset.id===id)));
 content.replaceChildren(el("h2",active.title));
 const checked=new Set(Array.isArray(state[id])?state[id]:[]);
 const progress=el("progress"), status=el("p");
 progress.max=active.steps.length;progress.setAttribute("aria-label","作業進捗");
 function update(){progress.value=checked.size;status.textContent=`確認済み ${checked.size} / ${active.steps.length}（任意・条件付きは該当しない場合も確認済みにできます）`;state[id]=[...checked];save();}
 content.append(status,progress);
 active.steps.forEach((step,i)=>{
  const article=el("article"),label=el("label"),box=el("input");box.type="checkbox";box.checked=checked.has(i);
  box.addEventListener("change",()=>{box.checked?checked.add(i):checked.delete(i);update();});
  label.append(box,el("span",`${i+1}. ${step.title}`));article.append(label,el("small",step.kind),el("p",step.description));
  const path=el("code",step.file),copy=el("button","パスをコピー"),link=el("a","ブラウザで開く");
  copy.addEventListener("click",async()=>{try{await navigator.clipboard.writeText(step.file);copy.textContent="コピー済み";}catch{copy.textContent="コピー不可：パスを手動選択してください";}});
  link.href=new URL("../../"+step.file,location.href);link.target="_blank";link.rel="noopener";
  article.append(path,el("br"),copy," ",link);content.append(article);
 });
 const reset=el("button","このガイドの進捗をリセット");reset.onclick=()=>{if(confirm("進捗をリセットしますか？")){delete state[id];save();render(id);}};content.append(reset);update();
}
fetch("guides/index.json",{cache:"no-store"}).then(r=>{if(!r.ok)throw Error(r.status);return r.json();}).then(data=>{
 guides=data;for(const g of guides){const b=el("button",g.title);b.dataset.id=g.id;b.onclick=()=>render(g.id);nav.append(b);}render(guides[0].id);
}).catch(e=>{content.textContent="ガイドを読み込めません。Live Serverから開いてください。 "+e.message;});

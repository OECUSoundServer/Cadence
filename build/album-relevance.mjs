// 作品マスターのカテゴリと作品説明から関連度を計算する。
export function enrichAlbums(albums, items) {
 const byId=new Map();
 for(const item of items){
  const id=String(item.href??'').match(/(?:^|\/)event\/(CAD-\d{4})\.html(?:[?#].*)?$/i)?.[1]?.toUpperCase();
  if(!id)continue;
  const old=byId.get(id)??{tags:new Set(),series:new Set(),date:''};
  for(const tag of item.categories??[])old.tags.add(tag);
  for(const caption of item.captions??[])if(/限定$/.test(caption))old.series.add(caption);
  if(/^\d{4}-\d{2}-\d{2}$/.test(item.date??'')&&item.date>old.date)old.date=item.date;
  byId.set(id,old);
 }
 const result=albums.map(a=>({...a,href:`../event/${a.id}.html`,medium:'CD',...(byId.get(a.id)??{tags:new Set(),series:new Set(),date:''})}));
 // 同人誌は作品マスターから追加。イベント告知や外部リンクは対象外。
 for(const item of items){
  const match=String(item.href??'').match(/^\.\.\/portfolio\/(CADB-\d{4})\.html$/i);
  if(!match||!item.categories?.includes('doujin'))continue;
  const id=match[1].toUpperCase();
  if(result.some(a=>a.id===id))continue;
  result.push({id,title:item.title??id,img:item.image??'',href:item.href,medium:'同人誌',kind:'',page:{},tags:new Set(item.categories),series:new Set((item.captions??[]).filter(c=>/限定$/.test(c))),date:item.date??''});
 }
 return result;
}
// 販売方法・媒体は関連度に含めない。固有原作を広いジャンルより優先。
export function rankAlbums(current,candidates,weights={},now=new Date().toISOString().slice(0,10)){
 const ignored=new Set(['sound','cd','booth','card','free','new','event','oshinagaki','other','doujin']);
 const weight=t=>weights[t]??(ignored.has(t)?0:t==='furry'?2:8);
 const score=a=>{
  let total=0;
  for(const t of a.tags)if(current.tags.has(t))total+=weight(t);
  for(const t of a.series)if(current.series.has(t))total+=12;
  if(current.kind&&a.kind===current.kind)total+=1;
  return total;
 };
 return candidates.filter(a=>!a.date||a.date<=now).sort((a,b)=>score(b)-score(a)||b.date.localeCompare(a.date)||b.id.localeCompare(a.id));
}

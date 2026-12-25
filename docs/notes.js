'use strict';
/* 豆の在庫と抽出の記録。計算だけをここに置き、画面は app.js が作る。
   豆   {id,name,roast,total,adj,opened}  adj=残りを手で直した差
   記録 {id,date,beanId,beanName,g,what,ratio,score,acid,bitter,sweet,body,aroma,finish,flavor[],rebuy,memo}
   味は豆の特徴の強さで 1..5。淹れ方の良し悪しは記録しない */
const LV5=['弱い','やや弱い','ふつう','やや強い','強い'];
const TASTES=[['acid','酸味',LV5],['bitter','苦味',LV5],['sweet','甘み',LV5],['body','コク',['軽い','やや軽い','ふつう','やや重い','重い']],
 ['aroma','香り',LV5],['finish','後味',['短い','やや短い','ふつう','やや長い','長い']]];
const REBUY=[['yes','また買う'],['maybe','迷う'],['no','もういい']];
const FLAVORS=['フルーツ','柑橘','ベリー','花','紅茶','はちみつ','キャラメル','チョコ','ナッツ','香ばしい','スパイス','草・豆っぽい'];
/* その豆でよく選んだ風味（多い順に4つ） */
function topFlavors(b,logs){
  const n={};for(const l of usedOf(b,logs))for(const f of l.flavor||[])n[f]=(n[f]||0)+1;
  return Object.keys(n).sort((x,y)=>n[y]-n[x]).slice(0,4);
}
const usedOf=(b,logs)=>logs.filter(l=>l.beanId===b.id);
function stock(b,logs,per){
  const mine=usedOf(b,logs),used=mine.reduce((a,l)=>a+(l.g||0),0),left=Math.min(b.total,Math.max(0,b.total+(b.adj||0)-used));
  const sc=mine.map(l=>l.score).filter(Boolean);
  return {count:mine.length,used,left,times:Math.floor(left/per),avg:sc.length?sc.reduce((a,x)=>a+x,0)/sc.length:null};
}
/* 残りをはかり直した値に合わせるための adj */
const adjFor=(total,used,left)=>left-(total-used);
/* 味の項目ごとの平均。1回も選んでいない項目は入れない */
function profile(b,logs){
  const o={},mine=usedOf(b,logs);
  for(const [k] of TASTES){const v=mine.map(l=>l[k]).filter(Boolean);if(v.length)o[k]=v.reduce((a,x)=>a+x,0)/v.length}
  return o;
}
/* 最初の版の記録（id なし）を今の形にする。最初の版の「薄い」「苦い」などは淹れ方の感想なので、メモに移して残す */
function migrate(logs){
  return logs.map((l,i)=>{
    if(l.id)return l;
    const [m,d]=String(l.date||'').split('/').map(Number),p=n=>String(n).padStart(2,'0');
    return {id:'old'+(logs.length-i)+'-'+(m||0)+'-'+(d||0),date:m&&d?`2026-${p(m)}-${p(d)}`:'2026-12-25',beanId:null,beanName:'',
      g:+(/豆(\d+)g/.exec(l.what||'')||[])[1]||0,what:(l.what||'').replace(/ 豆\d+g/,''),score:null,
      memo:[{thin:'薄い',thick:'濃い'}[l.s],{sour:'酸っぱい',bitter:'苦い・渋い'}[l.t],l.memo].filter(Boolean).join('・')};
  });
}
const sortLogs=a=>a.map((l,i)=>[l,i]).sort((x,y)=>y[0].date.localeCompare(x[0].date)||x[1]-y[1]).map(x=>x[0]);
/* 控えの読み込み。今あるものは消さず、同じ id は今の内容を残す */
function mergeBackup(cur,inc){
  const okB=b=>b&&typeof b.id==='string'&&typeof b.name==='string'&&['light','medium','dark'].includes(b.roast)&&b.total>0;
  const okL=l=>l&&typeof l.id==='string'&&/^\d{4}-\d\d-\d\d$/.test(l.date)&&l.g>=0;
  if(!inc||inc.app!=='drip'||!Array.isArray(inc.beans)||!Array.isArray(inc.logs))throw Error('形式');
  const add=(a,b,ok)=>{const have=new Set(a.map(x=>x.id));return a.concat(b.filter(x=>ok(x)&&!have.has(x.id)))};
  return {beans:add(cur.beans,inc.beans,okB),logs:sortLogs(add(cur.logs,inc.logs,okL))};
}
if(typeof module!=='undefined')module.exports={topFlavors,stock,adjFor,profile,migrate,mergeBackup,sortLogs};

'use strict';
const $=id=>document.getElementById(id);
const DEF={mode:'hot',roast:'medium',beans:20,recipe:{},ratio:{},taste:'std',strength:'3',sound:'voice',skipPrep:false,bean:null};
const load=(k,d)=>{try{return JSON.parse(localStorage.getItem(k))??d}catch{return d}};
const store=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch{}};
const S={...DEF,...load('drip.settings',{})};
const fmt=s=>`${Math.floor(s/60)}:${String(Math.floor(s%60)).padStart(2,'0')}`;
const OPT={mode:[['hot','ホット'],['ice','アイス']],roast:[['light','浅煎り'],['medium','中煎り'],['dark','深煎り']],
 taste:[['bright','明るめ'],['std','標準'],['sweet','甘め']],strength:[['1','軽め'],['2','やや軽め'],['3','しっかり']],
 sound:[['voice','声と音'],['beep','音だけ'],['off','なし']]};
const name=(k,v)=>OPT[k].find(o=>o[0]===v)[1];

/* ---- 設定 ---- */
const key=()=>S.mode+'-'+S.roast;
function current(){
  const all=recipesFor(S.mode,S.roast);
  const r=all.find(x=>x.id===S.recipe[key()])||all[0];
  const saved=S.ratio[r.id+'-'+S.mode];
  return {all,r,ratio:r.ratios(S.mode).includes(saved)?saved:r.ratio(S.mode,S.roast)};
}
const plan=()=>{const c=current();return makePlan(c.r,{...S,ratio:c.ratio})};
function seg(id,opts,val,pick){
  const el=$(id),had=el.contains(document.activeElement);
  el.replaceChildren(...opts.map(([v,label,note])=>{
    const b=document.createElement('button');b.type='button';b.setAttribute('role','radio');b.setAttribute('aria-checked',v===val);
    if(note){const t=document.createElement('b');t.textContent=label;const n=document.createElement('span');n.textContent=note;b.append(t,n)}else b.textContent=label;
    b.onclick=()=>pick(v);return b}));
  if(had)el.querySelector('[aria-checked=true]')?.focus();
}
function set(k,v){S[k]=v;store('drip.settings',S);renderSetup()}
function renderSetup(){
  const {all,r,ratio}=current(),p=plan(),ice=S.mode==='ice';
  for(const k of ['mode','roast','taste','strength','sound'])seg(k,OPT[k],S[k],v=>set(k,v));
  seg('recipe',all.map(x=>[x.id,x.name,x.short]),r.id,v=>set('recipe',{...S.recipe,[key()]:v}));
  seg('ratio',r.ratios(S.mode).map(x=>[x,'1:'+x]),ratio,v=>set('ratio',{...S.ratio,[r.id+'-'+S.mode]:v}));
  $('tasteBox').hidden=!r.taste;$('strengthBox').hidden=!r.strength;
  $('beans').innerHTML=S.beans+'<small>g</small>';$('beanRange').value=S.beans;
  $('beanRange').setAttribute('aria-valuetext',S.beans+'グラム');
  $('readout').innerHTML=(ice?[['お湯',p.water,'g','key'],['氷',p.ice,'g','key']]:[['お湯',p.water,'g','key']])
    .concat([['湯温',p.temp,typeof p.temp==='number'?'℃':'',typeof p.temp==='number'?'':'t'],['挽き目',p.grind,'','t']]).map(([a,b,u,c])=>`<div class="${c}"><span>${a}</span><b class="${c==='t'?'t':''}">${b}<small>${u}</small></b></div>`).join('');
  $('cups').textContent=`できあがり 約${p.yield}ml（カップ${p.yield<200?1:Math.round(p.yield/150)}杯ぶん）・所要 ${fmt(p.end)}`;
  $('summary').textContent=[r.name,'1:'+ratio,r.taste&&'味 '+name('taste',S.taste),r.strength&&'濃さ '+name('strength',S.strength)].filter(Boolean).join('・');
  $('schedule').innerHTML=p.steps.map((s,i)=>`<li><span>${fmt(s.at)}</span><span>${s.name||(i+1)+'投目'} ＋${s.add}g</span><b>${s.to}gまで</b></li>`).join('')+`<li><span>${fmt(p.end)}</span><span>ドリッパーを外す</span></li>`;
  $('skipPrep').checked=S.skipPrep;$('toPrep').textContent=S.skipPrep?'抽出をはじめる':'準備へ進む';
  renderStock();
}
const bean=v=>set('beans',Math.min(40,Math.max(10,v)));
$('minus').onclick=()=>bean(S.beans-1);$('plus').onclick=()=>bean(S.beans+1);
$('beanRange').oninput=e=>bean(+e.target.value);
$('skipPrep').onchange=e=>set('skipPrep',e.target.checked);

function go(id){for(const s of document.querySelectorAll('.screen'))s.hidden=s.id!==id;$(id).querySelector('.body')?.scrollTo(0,0);
  document.querySelector('meta[name=theme-color]').content='#151412'}
document.querySelectorAll('[data-go]').forEach(b=>b.onclick=()=>go(b.dataset.go));

$('toPrep').onclick=()=>S.skipPrep?begin():(renderPrep(),go('prep'));
function renderPrep(){
  const p=plan(),ice=S.mode==='ice',L=[
   ['お湯を沸かす',`${typeof p.temp==='number'?p.temp+'℃まで':'沸騰したらすぐ使う'}。注ぐのは${p.water}g。湯通しのぶんも多めに`],
   [`豆 ${S.beans}g を挽く`,`${p.grind}（${p.grindNote}）`],
   ['ペーパーを湯通しする','サーバーに落ちたお湯は捨てる'],
   ...(ice?[[`サーバーに氷 ${p.ice}g を入れる`,'お湯を捨てたあとに入れる']]:[]),
   ['粉を入れて平らにならす','ドリッパーをサーバーにのせる'],
   ['はかりを 0g にする',ice?'氷もサーバーも全部のせてから0に合わせる':'サーバーとドリッパーをのせてから0に合わせる']];
  $('prepList').innerHTML=L.map(([a,b])=>`<li><label><input type="checkbox"><span><b>${a}</b><span>${b}</span></span></label></li>`).join('');
}

/* ---- 音と声 ---- */
let ac;
function beep(f=880,d=.12,when=0){if(S.sound==='off'||!ac)return;const o=ac.createOscillator(),g=ac.createGain(),t=ac.currentTime+when;
  o.frequency.value=f;g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(.5,t+.01);g.gain.exponentialRampToValueAtTime(.0001,t+d);
  o.connect(g).connect(ac.destination);o.start(t);o.stop(t+d+.02)}
function say(t){$('bLive').textContent=t;if(S.sound!=='voice'||!('speechSynthesis'in window))return;
  speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(t);u.lang='ja-JP';u.rate=1.15;speechSynthesis.speak(u)}
const buzz=p=>{if(S.sound!=='off')navigator.vibrate?.(p)};
let lock;
async function wake(on){try{if(on)lock=await navigator.wakeLock?.request('screen');else{await lock?.release();lock=null}}catch{}}
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&B&&!B.paused)wake(true)});

/* ---- 抽出 ---- */
let B=null,tick;
const now=()=>B.paused?B.held:(performance.now()-B.t0)/1000*B.speed;
function begin(){
  try{ac??=new(window.AudioContext||window.webkitAudioContext)();ac.resume()}catch{}
  const p=plan(),speed=+new URLSearchParams(location.search).get('speed')||1;
  B={p,t0:performance.now()+3000/speed,speed,paused:false,held:0,fired:new Set(),g:S.beans,ratio:current().ratio,what:`${name('mode',S.mode)} ${name('roast',S.roast)} ${p.name}`};
  const tot=p.water+p.ice,ip=p.ice/tot*100;
  document.querySelector('.ice').style.height=ip+'%';
  document.querySelector('.water').style.bottom=ip+'%';
  document.querySelector('.notches').innerHTML=p.steps.map(s=>`<i style="bottom:calc(${(p.ice+s.to)/tot*100}% - 1px)"></i>`).join('');
  $('pause').textContent='一時停止';disarm();go('brew');wake(true);
  say(`まず、${p.steps[0].to}グラム`);clearInterval(tick);tick=setInterval(draw,80);draw();
}
const once=(k,f)=>{if(!B.fired.has(k)){B.fired.add(k);f()}};
function draw(){
  if(!B)return;const {p}=B,t=now(),n=phaseAt(p,t),el=$('brew'),tot=p.water+p.ice;
  if(n.type==='done')return finish();
  if(el.dataset.phase!==n.type){el.dataset.phase=n.type}
  document.querySelector('meta[name=theme-color]').content=n.type==='pour'?'#EDE3D2':'#151412';
  const s=p.steps[n.i],nx=p.steps[n.i+1],left=Math.max(0,Math.ceil(n.until-t));
  $('bClock').textContent=`${fmt(Math.max(0,t))} / ${fmt(p.end)}`;
  $('bStep').textContent=(p.ice?`アイス 氷${p.ice}g・湯${p.water}g　`:'')+(n.i<0?'まもなく':`${n.i+1}/${p.steps.length}投目`);
  $('bState').textContent=B.paused?'停止中':n.type==='pour'?'注ぐ':n.i<0?'構える':n.i===0?'蒸らす':'待つ';
  if(n.type==='pour'){
    $('bPre').textContent='はかりが';$('bNum').textContent=s.to;$('bPost').textContent='g になるまで';
    $('bSub').textContent=`今回 ＋${s.add}g あと約${left}秒`;
    $('bNext').textContent=s.tip||(nx&&nx.at===n.until)&&`止めずに続けて ${nx.to}g まで`||`${s.to}gで止めて、${fmt(nx?nx.at:p.end)}まで待つ`;$('bNext').classList.remove('soon');
  }else{
    $('bPre').textContent='あと';$('bNum').textContent=left;$('bPost').textContent=nx?'秒で注ぐ':'秒で外す';
    $('bSub').textContent=n.i<0?'はかりは0gですか':`今のはかり ${s.to}g`;
    $('bNext').textContent=nx?`つぎは ${nx.to}g まで（＋${nx.add}g）`:'落ちきったらドリッパーを外す';
    $('bNext').classList.toggle('soon',left<=5&&!B.paused);
  }
  $('bNum').classList.toggle('two',$('bNum').textContent.length<3);
  $('bPace').style.width=Math.min(100,Math.max(0,(t-n.from)/(n.until-n.from)*100))+'%';
  const prev=n.i>0?p.steps[n.i-1].to:0,lv=n.i<0?0:n.type==='pour'?prev+s.add*(t-n.from)/(n.until-n.from):s.to;
  document.querySelector('.water').style.height=lv/tot*100+'%';
  if(B.paused)return;
  if(n.type==='pour'){once('go'+n.i,()=>{beep(1320,.35);buzz([250])});
    if(nx&&nx.at===n.until&&left<=4)once('say'+n.i,()=>say(`続けて、${nx.to}グラム`))}
  else{
    if(n.i>=0)once('stop'+n.i,()=>{beep(520,.12);beep(520,.12,.18);buzz([80,80,80])});
    if(n.i>=0&&n.until-n.from>7&&left<=5)once('say'+n.i,()=>say(nx?`つぎ、${nx.to}グラム`:'まもなく完成'));
    if(left<=3&&left>0)once('c'+n.i+left,()=>{beep(880,.09);buzz(60)});
  }
}
$('pause').onclick=()=>{if(!B)return;if(B.paused){B.t0=performance.now()-B.held*1000/B.speed;B.paused=false;wake(true)}else{B.held=now();B.paused=true;speechSynthesis?.cancel?.()}
  $('pause').textContent=B.paused?'再開':'一時停止';draw()};
let armT;function disarm(){clearTimeout(armT);$('reset').classList.remove('arm');$('reset').textContent='やり直し'}
$('reset').onclick=()=>{if(!$('reset').classList.contains('arm')){$('reset').classList.add('arm');$('reset').textContent='もう一度押す';armT=setTimeout(disarm,3000);return}
  disarm();stop();renderPrep();go(S.skipPrep?'setup':'prep')};
function stop(){clearInterval(tick);window.speechSynthesis?.cancel();wake(false);B=null}
$('start').onclick=begin;

/* ---- 記録と在庫 ---- */
const esc=t=>String(t).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const uid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,7);
const today=()=>{const d=new Date();return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`};
const day=s=>{const [y,m,d]=s.split('-').map(Number);return (y===new Date().getFullYear()?'':y+'/')+`${m}/${d}（${'日月火水木金土'[new Date(y,m-1,d).getDay()]}）`};
let BEANS=load('drip.beans',[]),LOGS=migrate(load('drip.log',[]));
function keep(){store('drip.beans',BEANS);store('drip.log',LOGS)}
const beanOf=id=>BEANS.find(b=>b.id===id);
const TWICE=(btn,label,run)=>{let t;const off=()=>{clearTimeout(t);t=0;btn.textContent=label};
  btn.onclick=()=>{if(!t){btn.textContent='もう一度押すと消えます';t=setTimeout(off,3000)}else{off();run()}}};

function finish(){
  const ice=B.p.ice,b=beanOf(S.bean);beep(1046,.18);beep(1318,.18,.2);beep(1568,.4,.4);buzz([200,100,200]);
  const w=ice?'できました。氷とよく混ぜてください':'できました。ドリッパーを外してください';
  // 豆はもう挽いてあるので、感想を書かずに閉じても在庫が合うように先に記録する
  const l={id:uid(),date:today(),beanId:b?.id??null,beanName:b?.name??'',g:B.g,what:B.what,ratio:B.ratio,score:null,memo:''};
  LOGS.unshift(l);LOGS=sortLogs(LOGS);keep();stop();say(w);
  openRec(l,'できあがり',ice?'ドリッパーを外し、氷とよく混ぜて冷やします。':'ドリッパーを外し、サーバーを軽く回してから注いでください。','setup');
}
let F,back;
function openRec(l,title,text,to){
  F={...l};back=to;$('recTitle').textContent=title;$('recText').textContent=text;$('recErr').textContent='';
  const opts=BEANS.map(b=>[b.id,b.name]);if(l.beanId&&!beanOf(l.beanId))opts.unshift([l.beanId,l.beanName]);
  $('recBean').innerHTML='<option value="">豆を決めない</option>'+opts.map(([i,n])=>`<option value="${esc(i)}">${esc(n)}</option>`).join('');
  $('recBean').value=l.beanId||'';$('recDate').value=l.date;$('recG').value=l.g||'';$('memo').value=l.memo||'';
  $('recDel').hidden=!LOGS.some(x=>x.id===l.id);renderRec();go('rec');
}
function renderRec(){
  const flip=(k,v)=>{F[k]=F[k]===v?null:v;renderRec()};
  seg('recScore',[1,2,3,4,5].map(n=>[n,String(n)]),F.score,v=>flip('score',v));
  if(!$('recTastes').children.length)$('recTastes').innerHTML=TASTES.map(([k,n])=>`<h2>${n}</h2><div class="seg five" id="t-${k}" role="radiogroup" aria-label="${n}"></div>`).join('');
  for(const [k,,labels] of TASTES)seg('t-'+k,labels.map((x,i)=>[i+1,x]),F[k],v=>flip(k,v));
  $('recFlavor').replaceChildren(...FLAVORS.map(f=>{const b=document.createElement('button'),on=(F.flavor||[]).includes(f);b.type='button';b.textContent=f;b.setAttribute('aria-pressed',on);
    b.onclick=()=>{F.flavor=on?F.flavor.filter(x=>x!==f):[...(F.flavor||[]),f];renderRec();[...$('recFlavor').children].find(x=>x.textContent===f).focus()};return b}));
  seg('recRebuy',REBUY,F.rebuy,v=>flip('rebuy',v));
}
$('save').onclick=()=>{
  const g=Math.round(+$('recG').value),id=$('recBean').value||null;
  if(!$('recDate').value||!(g>=1&&g<=100)){$('recErr').textContent='日にちと、使った量（1〜100g）を入れてください';return}
  Object.assign(F,{date:$('recDate').value,g,beanId:id,beanName:id?(beanOf(id)?.name??F.beanName):'',memo:$('memo').value.trim()});
  const i=LOGS.findIndex(l=>l.id===F.id);if(i<0)LOGS.unshift(F);else LOGS[i]=F;
  LOGS=sortLogs(LOGS);keep();leave(back);
};
TWICE($('recDel'),'この記録を消す',()=>{LOGS=LOGS.filter(l=>l.id!==F.id);keep();leave(back)});
function leave(to){renderSetup();if(to==='notes')renderNotes();if(to==='view'&&!renderView()){renderNotes();to='notes'}go(to)}

let tab='bean';
function openNotes(t){tab=t;renderNotes();go('notes')}
function renderNotes(){
  seg('tab',[['bean','在庫'],['taste','評価'],['log','記録']],tab,v=>{tab=v;renderNotes()});
  $('beanList').hidden=tab!=='bean';$('logList').hidden=tab!=='log';$('tasteList').hidden=tab!=='taste';
  $('add').parentNode.hidden=$('backup').hidden=tab==='taste';renderTastes();$('add').textContent=tab==='bean'?'豆を足す':'記録を足す';
  const rows=BEANS.map(b=>[b,stock(b,LOGS,S.beans)]).sort((x,y)=>(x[1].left<=0)-(y[1].left<=0));
  $('beanList').innerHTML=rows.length?rows.map(([b,s])=>`<article class="item${s.left<=0?' off':''}"><h3>${esc(b.name)}</h3>
    <p class="left">残り <b>${s.left}</b>g<span> / ${b.total}g</span></p><div class="stock"><i style="width:${Math.min(100,s.left/b.total*100)}%"></i></div>
    <p>${s.count}回ひいた（${s.used}g）・${s.left<=0?'使い切り':`${S.beans}gずつなら あと${s.times}回`}</p>
    <p class="hint">${[name('roast',b.roast),b.opened&&day(b.opened)+'に開けた'].filter(Boolean).join('・')}</p>
    <div class="acts"><button data-use="${esc(b.id)}">${S.bean===b.id?'使用中':'この豆を使う'}</button><button data-edit="${esc(b.id)}">直す</button>${s.left>0&&s.times<1?`<button data-end="${esc(b.id)}">使い切りにする</button>`:''}</div></article>`).join('')
    :'<p class="empty">まだ豆がありません。袋の量を入れておくと、淹れるたびに残りが減ります。</p>';
  $('logList').innerHTML=LOGS.length?LOGS.map(l=>`<button class="item log" data-log="${esc(l.id)}"><span class="hint">${day(l.date)}</span>
    <b>${esc(l.beanName||'豆の指定なし')}　${l.g}g</b><span>${esc(l.what||'')}${l.ratio?` 1:${l.ratio}`:''}</span>
    <span class="marks">${[l.score&&`おいしさ ${l.score}/5`,...TASTES.map(([k,n,t])=>l[k]==null?'':`${n} ${t[l[k]-1]}`),(l.flavor||[]).map(esc).join('・'),REBUY.find(r=>r[0]===l.rebuy)?.[1]].filter(Boolean).map(x=>`<i>${x}</i>`).join('')||'<i>感想はまだ</i>'}</span>
    ${l.memo?`<span>${esc(l.memo)}</span>`:''}</button>`).join(''):'<p class="empty">まだ記録がありません。最後まで淹れると、自動で1件増えます。</p>';
  $('beanList').querySelectorAll('[data-use]').forEach(e=>e.onclick=()=>useBean(e.dataset.use));
  $('beanList').querySelectorAll('[data-edit]').forEach(e=>e.onclick=()=>openBean(beanOf(e.dataset.edit)));
  $('beanList').querySelectorAll('[data-end]').forEach(e=>e.onclick=()=>{const b=beanOf(e.dataset.end);b.adj=adjFor(b.total,stock(b,LOGS,1).used,0);keep();renderSetup();renderNotes()});
  $('logList').querySelectorAll('[data-log]').forEach(e=>e.onclick=()=>openRec(LOGS.find(l=>l.id===e.dataset.log),'記録を直す','','notes'));
}
/* ---- 評価 ---- */
/* 風味ごとのラベルの色。light=文字を明るくする色 */
const COLOR={'フルーツ':'#E0714C','柑橘':'#E8AE3C','ベリー':'#A8405E','花':'#D79DB4','紅茶':'#A9552F','はちみつ':'#DDB457','キャラメル':'#C07A34','チョコ':'#744437','ナッツ':'#BC9A6C','香ばしい':'#8A6646','スパイス':'#97914C','草・豆っぽい':'#7F9E79'};
const PALE=['ベリー','紅茶','チョコ','香ばしい'],NONE='#CFC4B2';
/* 豆の紋：味の6項目が花びら（強いほど大きい）、中心と外の点が感じた風味、外の輪が残り */
function crest(g){
  const p=profile(g,LOGS),f=topFlavors(g,LOGS),at=(d,r)=>{const a=(d-90)*Math.PI/180;return [(Math.cos(a)*r).toFixed(1),(Math.sin(a)*r).toFixed(1)]};
  const has=TASTES.filter(([k])=>p[k]);if(!has.length&&!f.length)return '';
  const petal=([k],i)=>{const v=p[k];if(!v)return '';const L=13+v*6.6,w=6+v*3.1;return `<path transform="rotate(${i*60})" d="M0 -11C${-w*.7} ${-L*.45} ${-w} ${-L*.8} 0 ${-L}C${w} ${-L*.8} ${w*.7} ${-L*.45} 0 -11Z"/>`};
  const ring=g.left?`<circle class="ring" r="58"/><circle class="ring on" r="58" pathLength="100" stroke-dasharray="${Math.min(100,g.left/g.full*100)} 100" transform="rotate(-90)"/>`:'<circle class="ring gone" r="58"/>';
  return `<svg class="crest" viewBox="-100 -80 200 160" role="img" aria-label="${has.map(([k,n])=>n+p[k].toFixed(1)).join('、')||'味の評価なし'}"><g class="petals">${TASTES.map(petal).join('')}</g>
    <circle r="7" fill="${COLOR[f[0]]||NONE}"/>${f.map((x,i)=>{const [a,b]=at(FLAVORS.indexOf(x)*30+15,51.5);return `<circle cx="${a}" cy="${b}" r="${i?3:4.6}" fill="${COLOR[x]}"/>`}).join('')}${ring}
    ${TASTES.map(([k,n],i)=>{const [x,y]=at(i*60,66);return `<text class="${p[k]?'':'none'}" x="${x}" y="${+y+(i===0?0:i===3?8:4)}" text-anchor="${i%3?(i<3?'start':'end'):'middle'}">${n}</text>`}).join('')}</svg>`;
}
/* 一覧の缶：ふたがあるのが今ある豆、ラベルの色は一番感じた風味 */
function can(g){
  const p=profile(g,LOGS),f=topFlavors(g,LOGS),on=g.left>0;
  const bars=Object.keys(p).length?`<svg viewBox="0 0 57 20" aria-hidden="true">${TASTES.map(([k],i)=>{const h=p[k]?p[k]*4:.8;return `<rect x="${i*10}" y="${20-h}" width="7" height="${h}"/>`}).join('')}</svg>`:'';
  return `<button class="can${on?'':' gone'}${PALE.includes(f[0])?' pale':''}" data-key="${esc(g.key)}"><span class="lid"></span><span class="rim"></span><span class="tin"><span class="label" style="background:${COLOR[f[0]]||NONE}">
    <strong>${esc(g.name)}</strong>${on&&f.length?`<span class="fl">${f.slice(0,2).map(esc).join('・')}</span>`:''}<span class="pt">${g.avg?`<b>${g.avg.toFixed(1)}</b>`:'評価はまだ'}</span>${bars}</span>
    ${on?`<span class="lv"><i style="width:${Math.min(100,g.left/g.full*100)}%"></i></span><span class="rest">残り ${g.left}g</span>`:''}</span></button>`;
}
const again=g=>REBUY.find(r=>r[0]===g.logs.find(l=>l.rebuy)?.rebuy)?.[1];
const score=g=>g.avg?`<b>${g.avg.toFixed(1)}</b>/5`:'評価はまだ';
const span=g=>[g.first&&day(g.first),g.last&&g.last!==g.first&&day(g.last)].filter(Boolean).join(' 〜 ');
let sortBy='new',viewKey;
function renderTastes(){
  const all=collect(BEANS,LOGS,sortBy);
  $('sortBox').hidden=all.length<2;seg('sort',[['new','最近の順'],['good','おいしい順']],sortBy,v=>{sortBy=v;renderTastes()});
  $('total').hidden=!all.length;$('total').innerHTML=[['飲んだ豆',all.filter(g=>g.count).length,'種類'],['淹れた回数',all.reduce((a,g)=>a+g.count,0),'回'],['使った量',all.reduce((a,g)=>a+g.used,0),'g']].map(([a,b,u])=>`<div><span>${a}</span><b>${b}<small>${u}</small></b></div>`).join('');
  const part=(t,a,none,c)=>{let h='';for(let i=0;i<a.length;i+=c)h+=`<div class="shelf n${c}">${a.slice(i,i+c).map(can).join('')}</div>`;
    return `<h2 class="lead">${t}<small>${a.length}種類</small></h2>${h||`<p class="hint">${none}</p>`}`};
  const used=FLAVORS.filter(f=>all.some(g=>topFlavors(g,LOGS)[0]===f));
  $('cards').innerHTML=all.length?part('今ある豆',all.filter(g=>g.left>0),'今ある豆はありません',2)+part('飲み終えた豆',all.filter(g=>g.left<=0),'残りが0gになった豆が、ここに並びます',3)
    +(used.length?`<p class="key"><span>ラベルの色＝一番感じた風味</span>${used.map(f=>`<span><i style="background:${COLOR[f]}"></i>${f}</span>`).join('')}</p>`:'')
    :'<p class="empty">まだ豆がありません。「在庫」で豆を足して感想を記録すると、豆の缶がここに並びます。</p>';
  $('cards').querySelectorAll('[data-key]').forEach(e=>e.onclick=()=>{viewKey=e.dataset.key;renderView();go('view')});
}
function renderView(){
  const g=collect(BEANS,LOGS,'new').find(x=>x.key===viewKey);if(!g)return false;
  const n=g.ids.length;
  $('viewBody').className='body r-'+g.roast;
  $('viewBody').innerHTML=`<h1>${esc(g.name)}</h1><p class="hint">${[name('roast',g.roast),n>1&&n+'袋',g.left>0?`残り ${g.left}g`:'飲み終えた豆'].filter(Boolean).join('・')}</p>
    <p class="score">おいしさ ${score(g)}</p>${crest(g)}${chart(g)}
    <p class="hint">${[span(g),`${g.count}回・${g.used}g`].filter(Boolean).join('　')}</p>
    <h2 class="lead">1杯ごとの感想</h2>${g.logs.map(l=>`<button class="item log" data-log="${esc(l.id)}"><b>${day(l.date)}${l.score?`　おいしさ ${l.score}/5`:''}</b>
      <span class="marks">${(l.flavor||[]).map(esc).join('・')||(l.score?'':'感想はまだ')}</span>${l.memo?`<span>${esc(l.memo)}</span>`:''}</button>`).join('')||'<p class="hint">この豆の記録はまだありません</p>'}`;
  $('viewBody').querySelectorAll('[data-log]').forEach(e=>e.onclick=()=>openRec(LOGS.find(l=>l.id===e.dataset.log),'記録を直す','','view'));
  return true;
}
$('viewBack').onclick=()=>leave('notes');
/* 豆の味の傾向（記録の平均） */
function chart(b){
  const p=profile(b,LOGS),rows=TASTES.filter(([k])=>p[k]),f=topFlavors(b,LOGS),re=REBUY.find(r=>r[0]===usedOf(b,LOGS).find(l=>l.rebuy)?.rebuy);
  return (rows.length?`<dl class="chart">${rows.map(([k,n,t])=>`<dt>${n}</dt><dd><span class="axis" role="img" aria-label="5段階で${p[k].toFixed(1)}"><i style="left:${(p[k]-1)*25}%"></i></span><em>${t[Math.round(p[k])-1]}</em></dd>`).join('')}</dl>`:'')
    +(f.length?`<p>感じた風味　${f.map(x=>`<b class="dot" style="--c:${COLOR[x]||NONE}">${esc(x)}</b>`).join('')}</p>`:'')+(re?`<p>次は　<b>${re[1]}</b></p>`:'');
}
function useBean(id){const b=beanOf(id);S.bean=id;S.roast=b.roast;store('drip.settings',S);renderSetup();go('setup')}
$('add').onclick=()=>tab==='bean'?openBean():openRec({id:uid(),date:today(),beanId:beanOf(S.bean)?S.bean:null,beanName:'',g:S.beans,what:'手で足した記録',score:null,memo:''},'記録を足す','','notes');
$('pick').onclick=()=>BEANS.length?openNotes('bean'):openBean();
$('toLog').onclick=()=>openNotes('log');$('toTaste').onclick=()=>openNotes('taste');

let E;
function openBean(b){
  E=b?{...b}:{id:uid(),name:'',roast:S.roast,total:'',adj:0,opened:today()};E.isNew=!b;E.left0=b?stock(b,LOGS,1).left:'';
  $('beanTitle').textContent=b?'豆を直す':'豆を足す';$('beanErr').textContent='';$('beanDel').hidden=$('beanDelNote').hidden=!b;
  $('bName').value=E.name;$('bTotal').value=E.total;$('bLeft').value=E.left0;$('bOpened').value=E.opened||'';
  const r=()=>seg('bRoast',OPT.roast,E.roast,v=>{E.roast=v;r()});r();go('bean');
}
$('beanBack').onclick=()=>leave(BEANS.length?'notes':'setup');
$('beanSave').onclick=()=>{
  const n=$('bName').value.trim(),t=Math.round(+$('bTotal').value),raw=$('bLeft').value,l=Math.round(+raw);
  if(!n||!(t>=1&&t<=5000)){$('beanErr').textContent='豆の名前と、全部の量（g）を入れてください';return}
  if(raw!==''&&!(l>=0&&l<=t)){$('beanErr').textContent='残りは、全部の量より少ない数にしてください';return}
  const b={id:E.id,name:n,roast:E.roast,total:t,adj:E.adj||0,opened:$('bOpened').value};
  if(raw!==''&&(E.isNew||l!==E.left0))b.adj=adjFor(t,stock(b,LOGS,1).used,l);
  const i=BEANS.findIndex(x=>x.id===b.id);if(i<0)BEANS.unshift(b);else BEANS[i]=b;
  for(const x of LOGS)if(x.beanId===b.id)x.beanName=n;
  keep();navigator.storage?.persist?.();
  if(E.isNew)useBean(b.id);else{if(S.bean===b.id){S.roast=b.roast;store('drip.settings',S)}leave('notes')}
};
TWICE($('beanDel'),'この豆を消す',()=>{BEANS=BEANS.filter(b=>b.id!==E.id);if(S.bean===E.id){S.bean=null;store('drip.settings',S)}keep();leave('notes')});

$('export').onclick=()=>{const u=URL.createObjectURL(new Blob([JSON.stringify({app:'drip',v:1,beans:BEANS,logs:LOGS})],{type:'application/json'}));
  const a=document.createElement('a');a.href=u;a.download=`drip-${today()}.json`;a.click();setTimeout(()=>URL.revokeObjectURL(u),9000)};
$('import').onclick=()=>$('file').click();
$('file').onchange=async e=>{const f=e.target.files[0];e.target.value='';if(!f)return;
  try{const n=[BEANS.length,LOGS.length],r=mergeBackup({beans:BEANS,logs:LOGS},JSON.parse(await f.text()));BEANS=r.beans;LOGS=r.logs;keep();renderSetup();renderNotes();
    $('backupMsg').textContent=`読み込みました。豆 ${BEANS.length-n[0]}件、記録 ${LOGS.length-n[1]}件を足しました`}
  catch{$('backupMsg').textContent='読み込めませんでした。このアプリで保存した控えを選んでください'}};

function renderStock(){
  const b=beanOf(S.bean),s=b&&stock(b,LOGS,S.beans);
  $('pick').innerHTML=b?`<span>使う豆</span><b>${esc(b.name)}</b><em>残り ${s.left}g・あと${s.times}回</em>`:`<span>使う豆</span><b>${BEANS.length?'選ぶ':'登録する'}</b><em>残りの量を数えます</em>`;
  $('short').hidden=!b||s.left>=S.beans;if(b)$('short').textContent=`この豆の残りは${s.left}gで、${S.beans}gには足りません`;
  const l=b?LOGS.find(x=>x.beanId===b.id):LOGS[0];
  $('last').textContent=l?['前回 '+day(l.date),l.score&&`おいしさ ${l.score}/5`,(l.flavor||[]).join('・'),l.memo].filter(Boolean).join('／'):b?'この豆の記録はまだありません':'まだありません';
}

$('why').onclick=()=>{const {r}=current();$('whyBody').innerHTML=whyHtml(r,S);$('whyDlg').showModal();$('whyDlg').scrollTop=0};
$('whyClose').onclick=()=>$('whyDlg').close();
keep();renderSetup();
if('serviceWorker'in navigator&&location.protocol==='https:')navigator.serviceWorker.register('sw.js');

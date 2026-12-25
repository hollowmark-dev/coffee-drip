// 全部の組み合わせで、量と時刻に矛盾がないかを確かめる: node tools/check.js
const {MAP,recipesFor,makePlan,phaseAt}=require('../docs/recipes.js'),A=require('assert');let n=0;
for(const mode in MAP)for(const roast in MAP[mode])for(const r of recipesFor(mode,roast))for(const ratio of r.ratios(mode))
for(let beans=10;beans<=40;beans++)for(const taste of['bright','std','sweet'])for(const strength of['1','2','3']){
  const p=makePlan(r,{mode,roast,beans,ratio,taste,strength}),id=[mode,roast,r.id,ratio,beans].join();
  A(r.ratios(mode).includes(r.ratio(mode,roast)),id);A(p.temp,id);A.equal(p.steps.at(-1).to,p.water,id);A.equal(p.steps.reduce((a,s)=>a+s.add,0),p.water,id);
  A.equal(p.ice>0,mode==='ice',id);
  p.steps.forEach((s,i)=>{A(s.add>0&&s.sec>=5,id+JSON.stringify(s));A(s.at+s.sec<=(p.steps[i+1]?.at??p.end),id);A.equal(phaseAt(p,s.at).type,'pour',id)});
  A.equal(phaseAt(p,p.end).type,'done');n++}
const k=(b,t,s,m='hot',ro='medium',i=0)=>{const r=recipesFor(m,ro)[i];return makePlan(r,{beans:b,taste:t,strength:s,roast:ro,ratio:r.ratio()})};
const c=p=>p.steps.map(s=>s.at+':'+s.to).join(' ');
A.equal(c(k(20,'std','3')),'0:60 45:120 90:180 130:240 160:300');A.equal(c(k(20,'sweet','3')).slice(0,11),'0:50 45:120');
A.equal(c(k(20,'std','3','hot','dark')),'0:60 40:140 65:230 90:300');A.equal(c(k(16,'std','3','ice','light')),'0:40 40:100 70:150');A.equal(k(16,'std','3','ice','light').ice,70);
A.equal(c(k(12,'std','3','hot','light',1)),'0:40 40:100 70:150 100:200');A.equal(c(k(30,'std','3','hot','medium',1)),'0:60 45:301 75:501');
A.equal(c(k(20,'std','3','ice')),'0:40 30:80 60:110 90:150');A.equal(k(20,'std','3','ice').ice,100);
console.log('OK',n,'通り');

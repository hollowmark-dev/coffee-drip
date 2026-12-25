'use strict';
/* レシピの数値。出典の表記どおり。こちらで補った所は own に書く。
   steps: at=開始秒, f=その投までの累計(割合), sec=出典の豆量での注ぐ秒数 */
const LINK={
 kasuya:['PHILOCOFFEA（粕谷哲さんの店）4:6メソッド','https://philocoffea.com/pages/how-to-brew'],
 hoff:['HARIO USA：James Hoffmann Ultimate V60','https://www.hario-usa.com/blogs/recipes-and-more-from-friends/james-hoffmann-uitimate-v60-technique'],
 kurasu:['Kurasu：浅煎りのV60レシピ','https://kurasu.kyoto/blogs/kurasu-journal/basic-recipe-for-brewing-kurasu-light-roast-coffee-with-the-hario-v60'],
 shop:['THE COFFEESHOP：深煎りの淹れ方','https://www.thecoffeeshop.jp/magazine/brewguide/howtobrew-darkroastedcoffee/'],
 kurasuIce:['Kurasu：浅煎りのアイス','https://jp.kurasu.kyoto/blogs/kurasu-journal/iced-pourover-coffee-hariov60'],
 kawano:['川野優馬さん（LIGHT UP COFFEE）のアイス','https://note.com/yuma_lightup/n/n1b6866e00931'],
 ilmiio:['IL MIIO：アイスの淹れ方','https://ilmiioroastery.com/blogs/article/iced-coffee-recipe'],
 batali:['湯温と味の研究（Scientific Reports, 2020）','https://doi.org/10.1038/s41598-020-73341-4'],
 taste2:['濃さの好みの研究（2020）','https://pubmed.ncbi.nlm.nih.gov/33340109/'],
};
const always=v=>()=>v;
const R={
 kasuya:{id:'kasuya',name:'4:6メソッド',short:'粕谷哲さん。甘みと濃さを選べる',taste:true,strength:true,base:20,
  ratio:always(15),ratios:always([14,15,16,17]),temp:{light:93,medium:88,dark:83},grind:'粗挽き',grindNote:'ザラメくらい。中粗挽きまで可',
  steps(o){const first={sweet:50,std:60,bright:70}[o.taste]/300;
   const tail={3:[[130,.8],[160,1]],2:[[140,1]],1:[]}[o.strength],third={3:.6,2:.7,1:1}[o.strength];
   return [{at:0,f:first,name:'蒸らし'},{at:45,f:.4},{at:90,f:third},...tail.map(([at,f])=>({at,f}))]},
  end:210,
  why:'考案者の店の公式ページに、時刻・量・焙煎度ごとの湯温がすべて載っていて、豆の量を変えても同じ比率で計算できるため。味わいと濃さの変え方も考案者が示しています。',
  own:'濃さを「軽め」「やや軽め」にしたときの時刻は公式に載っていないので、アプリ側で決めました。1投を注ぐ秒数も同じです。',src:['kasuya']},
 hoff:{id:'hoff',name:'Hoffmann V60',short:'ジェームズ・ホフマンさん。3回で一気に注ぐ',base:30,
  ratio:always(16.7),ratios:always([15.5,16.7,18]),temp:{light:'沸騰直後',medium:'沸騰直後',dark:'沸騰直後'},grind:'中細挽き',grindNote:'グラニュー糖より少し粗いくらい',
  steps:()=>[{at:0,f:.12,sec:12,name:'蒸らし',tip:'注いだらドリッパーを軽く回してなじませる'},{at:45,f:.6,sec:30},{at:75,f:1,sec:30}],end:210,
  why:'注ぐ回数が少なく、湯の温度を高く保つ淹れ方です。4:6と違う味を試したいときの候補として入れました。',
  own:'出典は豆30gのレシピです。',src:['hoff']},
 kurasu:{id:'kurasu',name:'Kurasu 浅煎り',short:'京都のロースター。浅煎り専用で短め',base:12,
  ratio:always(16.7),ratios:always([15.5,16.7,18]),temp:{light:90},grind:'粗挽き',grindNote:'ザラメくらい',
  steps:()=>[{at:0,f:.2,sec:10,name:'蒸らし'},{at:40,f:.5,sec:12},{at:70,f:.75,sec:10},{at:100,f:1,sec:10}],end:140,
  why:'浅煎り専用に組まれたレシピで、4投で2分台に終わります。豆12gの1杯向け。',
  own:'終わりの時刻は、出典の「2:00〜2:30」の間をとって2:20にしました。',src:['kurasu']},
 shop:{id:'shop',name:'深煎り専用 4投',short:'THE COFFEESHOP。低めの湯で前半に出し切る',base:20,
  ratio:always(15),ratios:always([14,15,16]),temp:{dark:86},grind:'中細挽き',grindNote:'グラニュー糖より少し粗いくらい',
  steps:()=>[{at:0,f:.2,sec:10,name:'蒸らし'},{at:40,f:140/300,sec:15},{at:65,f:230/300,sec:15},{at:90,f:1,sec:10}],end:160,
  why:'深煎りのために組まれ、全部の時刻・量と理由がそろっているため。深煎りは成分が溶けやすいので湯を低めにし、後半のえぐみが出る前に終わらせます。',
  own:'根拠は店の経験によるものです。深煎りに90℃以上をすすめる店もあり、意見は分かれています。',src:['shop','kasuya']},
 kurasuIce:{id:'kurasuIce',name:'Kurasu 浅煎りアイス',short:'京都のロースター。浅煎り専用の3投',base:16,
  ratio:always(9.4),ratios:always([8.5,9.4,10]),ice:70/150,temp:{light:91},grind:'粗挽き',grindNote:'ザラメくらい',
  steps:()=>[{at:0,f:40/150,sec:10,name:'蒸らし'},{at:40,f:100/150,sec:10},{at:70,f:1,sec:10,tip:'注いだら軽くかき混ぜる'}],end:130,
  why:'浅煎りのアイス専用で、湯・氷・時刻がすべて公式に載っているため。',
  own:'アイスは細かく挽く人が多く、粗挽きのこのレシピは少数派です。薄いと感じたら中挽きにしてください。',src:['kurasuIce','kawano']},
 kawano:{id:'kawano',name:'急冷アイス 4投',short:'LIGHT UP COFFEE 川野さん。濃く出して氷で冷やす',base:20,
  ratio:always(7.5),ratios:always([7,7.5,8,9]),ice:2/3,temp:{light:92,medium:92,dark:92},grind:'中細挽き',grindNote:'ホットより細かく。2分半で落ちきるくらい',
  steps:()=>[{at:0,f:40/150,name:'蒸らし'},{at:30,f:80/150},{at:60,f:110/150},{at:90,f:1}],end:150,
  why:'4投すべての時刻と量を本人が公開していて、湯と氷の割合も他の店のレシピ（豆20g・湯150g・氷80〜100g）とほぼ重なるため。',
  own:'出典は豆21gで、氷は最低100g、理想は150gです。計算しやすいよう 豆1:湯7.5:氷5 にそろえました。アイスで焙煎度を比べた資料は見つからなかったので、深煎りでも湯温は変えていません。苦いときは5℃ほど下げてください。',src:['kawano','ilmiio']},
};
const MAP={hot:{light:['kasuya','kurasu','hoff'],medium:['kasuya','hoff'],dark:['shop','kasuya']},
 ice:{light:['kurasuIce','kawano'],medium:['kawano'],dark:['kawano']}};
const recipesFor=(mode,roast)=>MAP[mode][roast].map((k,i)=>({...R[k],short:(i?'':'標準。')+R[k].short}));

function makePlan(r,o){
  const water=Math.round(o.beans*o.ratio),ice=r.ice?Math.round(water*r.ice/5)*5:0,raw=r.steps(o);
  let prev=0;
  const steps=raw.map((s,i)=>{
    const to=i===raw.length-1?water:Math.round(water*s.f),add=to-prev;prev=to;
    const gap=(raw[i+1]?raw[i+1].at:r.end)-s.at;
    const join=s.sec&&s.sec===gap; // 出典が続けて注ぐ指定
    const sec=join?gap:Math.round(Math.min(gap*.6,Math.max(6,s.sec?s.sec*o.beans/r.base:add/5)));
    return {...s,to,add,sec};
  });
  return {name:r.name,water,ice,steps,end:r.end,temp:r.temp[o.roast],grind:r.grind,grindNote:r.grindNote,yield:Math.round((water+ice-o.beans*2)/10)*10};
}
/* t秒の時点が「注ぐ」「待つ」「完了」のどれか */
function phaseAt(p,t){
  if(t<0)return {type:'wait',i:-1,from:-3,until:0};
  if(t>=p.end)return {type:'done',i:p.steps.length-1};
  let i=p.steps.length-1;while(p.steps[i].at>t)i--;
  const s=p.steps[i],stop=s.at+s.sec,next=p.steps[i+1]?p.steps[i+1].at:p.end;
  return t<stop?{type:'pour',i,from:s.at,until:stop}:{type:'wait',i,from:stop,until:next};
}
function whyHtml(r,o){
  const a=k=>`<li><a href="${LINK[k][1]}" target="_blank" rel="noopener">${LINK[k][0]}</a></li>`;
  return `<h1>${r.name}</h1><h2>選んだ理由</h2><p>${r.why}</p><h2>こちらで決めた所・注意</h2><p>${r.own}</p>
  <h2>出典</h2><ul>${r.src.map(a).join('')}</ul>
  <h2>研究でわかっていること</h2><ul>
  <li>味を大きく変えるのは濃さです。好みは人によって分かれ、全員に合う正解はありません。</li>
  <li>濃さと成分の出方をそろえると、87〜93℃では湯温による味の差はほとんどないという結果があります。湯温は目安と考えてください。</li>
  <li>焙煎度で湯温を変えること、4:6の味の調整、蒸らしの時間は、研究では確かめられていません。淹れる人たちの経験によるものです。</li></ul>
  <ul>${['batali','taste2'].map(a).join('')}</ul>
  <p>味が合わないときは、比率（濃さ）と挽き目から変えるのが近道です。豆が12gより少ないときや30gより多いときは落ちる速さが変わるので、挽き目で終わりの時刻に合わせてください。</p>`;
}
if(typeof module!=='undefined')module.exports={R,MAP,recipesFor,makePlan,phaseAt};

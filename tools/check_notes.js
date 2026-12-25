// 在庫と記録の計算を確かめる: node tools/check_notes.js
const N=require('../docs/notes.js'),A=require('assert');
const b={id:'b',total:200,adj:0},L=[{id:'1',beanId:'b',g:20,score:4,date:'2026-12-25'},{id:'2',beanId:'b',g:15,score:null,date:'2026-12-24'},{id:'3',beanId:'x',g:99,date:'2026-12-26'}];
A.deepEqual(N.stock(b,L,20),{count:2,used:35,left:165,times:8,avg:4});
A.equal(N.stock({...b,adj:N.adjFor(200,35,150)},L,20).left,150);A.equal(N.stock({...b,total:30},L,20).left,0);
A.deepEqual(N.sortLogs(L).map(l=>l.id),['3','1','2']);
const m=N.migrate([{date:'12/25',what:'ホット 深煎り 豆20g 深煎り専用 4投',s:'thin',t:'bitter',memo:'a'},{date:'12/25',what:'ホット 豆18g',s:'ok',t:'ok'}]);
A.equal(m[0].g,20);A.equal(m[0].memo,'薄い・苦い・渋い・a');A.equal(m[0].date,'2026-12-25');A.equal(m[1].memo,'');A.notEqual(m[0].id,m[1].id);A.deepEqual(N.migrate(m),m);
const bk={app:'drip',beans:[{id:'b',name:'z',roast:'dark',total:1},{id:'c',name:'c',roast:'dark',total:100},{id:'bad'}],logs:[{id:'1',date:'2026-12-25',g:1},{id:'9',date:'2026-12-27',g:10}]};
const r=N.mergeBackup({beans:[b],logs:L},bk);A.deepEqual(r.beans.map(x=>x.id),['b','c']);A.equal(r.beans[0].total,200);A.equal(r.logs.length,4);A.equal(r.logs[0].id,'9');
A.deepEqual(N.topFlavors(b,[{beanId:'b',flavor:['花','紅茶']},{beanId:'b',flavor:['花']},{beanId:'x',flavor:['紅茶']},{beanId:'b'}]),['花','紅茶']);
A.deepEqual(N.profile(b,[{beanId:'b',acid:4},{beanId:'b',acid:5,body:null},{beanId:'x',body:1}]),{acid:4.5});console.log('OK 在庫と記録');

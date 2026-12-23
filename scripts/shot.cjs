const {chromium}=require('playwright');
const [,,w,h,out,only,reduce,mob]=process.argv;
(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:+w,height:+h},reducedMotion:reduce==='r'?'reduce':'no-preference'});
const errs=[];p.on('console',m=>['error','warning'].includes(m.type())&&errs.push(m.text()));p.on('pageerror',e=>errs.push(''+e));p.on('requestfailed',r=>errs.push('fail '+r.url()));
await p.goto(process.env.URL||'http://localhost:4173/');await p.evaluate(()=>document.fonts.ready);await p.waitForTimeout(700);
const pts=[['hero',0,0],['hero2','.hero',.45],['enter','.enter',.0],['enter2','.enter',.7],['reef','.reef',.1],['reef2','.reef',.65],['kelp','.kelp',.1],['open','.open',.1],['dark0','.dark',.55],['dark1','.dark',1.1],['dark2','.dark',1.7],['dark3','.dark',2.3],['dark4','.dark',2.9],['dark5','.dark',3.5],['dark6','.dark',4.1],['win0','.window',-.45],['win','.window',0],['win2','.window-text',-.35],['visit','.visit',0],['end','end',0]];
for(const [n,s,o] of pts){ if(only&&only!=='all'&&!only.split(',').includes(n))continue;
 const y=await p.evaluate(([s,o])=>{const H=innerHeight;let y=s===0?0:s==='end'?document.body.scrollHeight:document.querySelector(s).getBoundingClientRect().top+scrollY+o*H;window.scrollTo({top:y,behavior:'instant'});return y},[s,o]);
 await p.waitForTimeout(250); await p.evaluate(async()=>{const v=[...document.images].filter(i=>{const r=i.getBoundingClientRect();return r.bottom>-200&&r.top<innerHeight+200});await Promise.race([Promise.all(v.map(i=>i.complete?i.decode().catch(()=>{}):new Promise(r=>{i.onload=i.onerror=r}))),new Promise(r=>setTimeout(r,4000))])}); await p.waitForTimeout(250);
 await p.screenshot({path:`${out}/${n}.png`});}
const o=await p.evaluate(()=>({sw:document.documentElement.scrollWidth,iw:innerWidth,bsw:document.body.scrollWidth,ph:document.body.scrollHeight}));
console.log(w,JSON.stringify(o),errs.length?errs:'no console errors');await b.close()})();

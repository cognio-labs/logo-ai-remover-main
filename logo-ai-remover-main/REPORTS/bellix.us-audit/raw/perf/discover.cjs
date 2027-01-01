const { chromium } = require('D:/logo-ai-remover-main/logo-ai-remover-main/node_modules/playwright-core');
const fs=require('fs');
(async()=>{const b=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',chromiumSandbox:true});
const out={};
for(const path of ['/','/image','/video','/guides/remove-gemini-watermark-from-image']){
 const c=await b.newContext({viewport:{width:412,height:823},deviceScaleFactor:1.75,isMobile:true,hasTouch:true,serviceWorkers:'block'});
 const reqs=[];
 await c.route('**/*',r=>{const q=r.request();if(q.method()!=='GET'&&q.method()!=='HEAD'){reqs.push({m:q.method(),u:q.url().slice(0,200),aborted:true});return r.abort()}return r.continue()});
 const p=await c.newPage();
 p.on('response',async res=>{const h=res.headers();reqs.push({m:res.request().method(),s:res.status(),type:res.request().resourceType(),u:res.url().slice(0,220),cc:h['cache-control'],enc:h['content-encoding'],len:h['content-length'],vc:h['x-vercel-cache'],age:h['age']})});
 const r=await p.goto('https://www.bellix.us'+path,{waitUntil:'load',timeout:90000});await p.waitForTimeout(6000);
 out[path]={status:r.status(),reqs,dom:await p.evaluate(()=>document.querySelectorAll('*').length),imgs:await p.evaluate(()=>[...document.images].map(i=>({src:i.currentSrc.slice(-70),nw:i.naturalWidth,nh:i.naturalHeight,cw:i.clientWidth,ch:i.clientHeight,lazy:i.loading,fp:i.fetchPriority,wa:i.getAttribute('width'),ha:i.getAttribute('height'),top:Math.round(i.getBoundingClientRect().top)})))};
 await c.close()}
await b.close();fs.writeFileSync('discover.json',JSON.stringify(out,null,1));
for(const [k,v] of Object.entries(out)){console.log('\n##',k,v.status,'dom',v.dom);for(const q of v.reqs)console.log(q.aborted?'ABORT '+q.m:q.s,q.type||'',q.len||'-',q.u.replace('https://www.bellix.us',''),'|',q.cc||'',q.vc||'');}
})();

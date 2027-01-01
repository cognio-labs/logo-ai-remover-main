const { chromium } = require('D:/logo-ai-remover-main/logo-ai-remover-main/node_modules/playwright-core');
const fs=require('fs');
const mode=process.argv[2]||'baseline', runs=+(process.argv[3]||5);
const PAGES=['/','/image','/video','/guides/remove-gemini-watermark-from-image'];
const BEACONS=['*google-analytics.com/g/collect*','*analytics.google.com/g/collect*','*datafa.st/api/*','*/_vercel/insights/*','*/d342a55b50be0c45/vitals*','*/d342a55b50be0c45/view*','*/d342a55b50be0c45/event*','*doubleclick.net*'];
const EXTRA={baseline:[],reduced:[],nothird:['*googletagmanager.com*','*datafa.st*','*/d342a55b50be0c45/*','*crisp.chat*'],nofonts:['*.woff2'],noprefetch:['*_rsc=*']};
const init=()=>{const v=window.__v={lcp:null,fcp:null,shifts:[],long:[],loaf:[],events:[]};
 const sel=n=>{if(!n||!n.tagName)return String(n&&n.nodeName);return n.tagName.toLowerCase()+(n.id?'#'+n.id:'')+'.'+String(n.getAttribute('class')||'').trim().split(/\s+/).slice(0,6).join('.')};
 const obs=(t,f,o={})=>{try{new PerformanceObserver(l=>l.getEntries().forEach(f)).observe({type:t,buffered:true,...o})}catch(e){}};
 obs('largest-contentful-paint',e=>{v.lcp={t:e.startTime,load:e.loadTime,size:e.size,url:e.url,el:sel(e.element),text:e.element?(e.element.textContent||e.element.alt||'').trim().slice(0,90):''}});
 obs('paint',e=>{if(e.name==='first-contentful-paint')v.fcp=e.startTime});
 obs('layout-shift',e=>{if(!e.hadRecentInput)v.shifts.push({t:e.startTime,v:e.value,src:(e.sources||[]).map(s=>sel(s.node))})});
 obs('longtask',e=>v.long.push({t:e.startTime,d:e.duration}));
 obs('long-animation-frame',e=>v.loaf.push({t:e.startTime,d:e.duration,b:e.blockingDuration,s:(e.scripts||[]).map(s=>({d:s.duration,u:s.sourceURL,f:s.sourceFunctionName,i:s.invoker,forced:s.forcedStyleAndLayoutDuration}))}));
 obs('event',e=>{if(e.interactionId)v.events.push({n:e.name,d:e.duration})},{durationThreshold:16});
};
(async()=>{const b=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',chromiumSandbox:true});
const all=[];console.log('chrome',b.version());
const MODES=mode.split(',');
for(let run=0;run<runs;run++)for(const path of PAGES)for(const mode of MODES){
 const c=await b.newContext({viewport:{width:412,height:823},deviceScaleFactor:1.75,isMobile:true,hasTouch:true,serviceWorkers:'block',reducedMotion:mode==='reduced'?'reduce':'no-preference'});
 const p=await c.newPage();const s=await c.newCDPSession(p);
 await s.send('Network.enable');await s.send('Network.setBlockedURLs',{urls:BEACONS.concat(EXTRA[mode])});
 await s.send('Network.emulateNetworkConditions',{offline:false,latency:150,downloadThroughput:1600*1000/8,uploadThroughput:750*1000/8});
 await s.send('Emulation.setCPUThrottlingRate',{rate:4});
 const res={};s.on('Network.responseReceived',e=>{res[e.requestId]={u:e.response.url,type:e.type,b:0}});s.on('Network.loadingFinished',e=>{if(res[e.requestId])res[e.requestId].b=e.encodedDataLength});
 await p.addInitScript(init);
 try{
 await p.goto('https://www.bellix.us'+path,{waitUntil:'load',timeout:120000});await p.waitForTimeout(8000);
 const d=await p.evaluate(()=>{const n=performance.getEntriesByType('navigation')[0];return{v:JSON.parse(JSON.stringify(window.__v)),nav:{ttfb:n.responseStart,dcl:n.domContentLoadedEventEnd,load:n.loadEventEnd},res:performance.getEntriesByType('resource').map(r=>({u:r.name,req:r.requestStart,start:r.startTime,end:r.responseEnd})),dom:document.querySelectorAll('*').length}});
 const v=d.v, lcp=v.lcp||{t:0};
 let sub=null; if(lcp.url){const r=d.res.find(x=>x.u===lcp.url);if(r){const rs=r.req||r.start;sub={ttfb:d.nav.ttfb,delay:Math.max(0,rs-d.nav.ttfb),load:r.end-rs,render:lcp.t-r.end}}}else sub={ttfb:d.nav.ttfb,delay:0,load:0,render:lcp.t-d.nav.ttfb};
 let cls=0,w=0,f=0,l=0;for(const x of v.shifts){if(w&&x.t-l<1000&&x.t-f<5000)w+=x.v;else{w=x.v;f=x.t}l=x.t;cls=Math.max(cls,w)}
 const tbt=v.long.reduce((a,t)=>{const st=Math.max(t.t,v.fcp),dur=t.t+t.d-st;return a+Math.max(0,dur-50)},0);
 const bytes={},cnt={};for(const r of Object.values(res)){bytes[r.type]=(bytes[r.type]||0)+r.b;cnt[r.type]=(cnt[r.type]||0)+1}
 let tap=null;if(false){v.events=[];await p.evaluate(()=>window.__v.events=[]);
   const btn=p.locator('header button:visible').last();if(await btn.count()){const label=await btn.getAttribute('aria-label');await btn.tap({timeout:5000}).catch(()=>{});await p.waitForTimeout(1500);const ev=await p.evaluate(()=>window.__v.events);tap={label,max:Math.max(0,...ev.map(e=>e.d))}}}
 all.push({mode,run,path,fcp:v.fcp,lcp:lcp.t,lcpEl:lcp.el,lcpUrl:lcp.url,lcpText:lcp.text,sub,cls,shifts:v.shifts,tbt,long:v.long,loaf:v.loaf,nav:d.nav,dom:d.dom,bytes,cnt,tap,res:run===0?Object.values(res):undefined});
 console.log(mode,run,path,'FCP',(v.fcp/1000).toFixed(2),'LCP',(lcp.t/1000).toFixed(2),'CLS',cls.toFixed(3),'TBT',Math.round(tbt),'TTFB',Math.round(d.nav.ttfb),lcp.el.slice(0,60),tap?'tap '+tap.max+'ms':'');
 }catch(e){console.log(mode,run,path,'ERR',e.message.slice(0,200))}
 await c.close()}
await b.close();fs.writeFileSync('ab.json',JSON.stringify(all));
})();

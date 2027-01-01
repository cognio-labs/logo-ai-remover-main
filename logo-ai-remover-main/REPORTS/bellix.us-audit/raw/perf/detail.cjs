const d=JSON.parse(require('fs').readFileSync(process.argv[2]||'baseline.json'));
for(const p of [...new Set(d.map(x=>x.path))]){const r=d.filter(x=>x.path===p);console.log('\n##',p,'dom',r[0].dom);
const x=r[2]||r[0];console.log('lcp',x.lcpEl,x.lcpUrl,x.lcpText,JSON.stringify(x.sub));
console.log('bytes',Object.entries(r[0].bytes).map(([k,v])=>k+':'+Math.round(v/1024)+'KB/'+r[0].cnt[k]).join(' '));
console.log('top',r[0].res.sort((a,b)=>b.b-a.b).slice(0,14).map(q=>q.type+' '+Math.round(q.b/1024)+'KB '+q.u.replace('https://www.bellix.us','').slice(0,90)).join('\n    '));
console.log('shifts',JSON.stringify(r.filter(y=>y.shifts.length).map(y=>y.shifts.filter(s=>s.v>0.0005))));
console.log('taps',r.map(y=>y.tap&&y.tap.max+':'+y.tap.label).join(' '));
const agg={};for(const y of r)for(const f of y.loaf)for(const s of f.s){const k=(s.u||'(inline/none)').replace('https://www.bellix.us','').slice(0,90)+' | '+(s.i||'').slice(0,60);agg[k]=agg[k]||{d:0,n:0,forced:0};agg[k].d+=s.d/r.length;agg[k].forced+=s.forced/r.length;agg[k].n++}
console.log('LoAF scripts (mean ms per load):\n    '+Object.entries(agg).sort((a,b)=>b[1].d-a[1].d).slice(0,10).map(([k,v])=>Math.round(v.d)+'ms forced '+Math.round(v.forced)+' '+k).join('\n    '));
console.log('long tasks run',x.long.map(t=>Math.round(t.t)+'+'+Math.round(t.d)).join(' '));
}

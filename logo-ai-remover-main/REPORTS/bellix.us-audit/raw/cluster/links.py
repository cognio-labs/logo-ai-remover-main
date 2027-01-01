import json,re,sys
sys.stdout.reconfigure(encoding='utf-8',errors='replace')
d=json.load(open('REPORTS/bellix.us-audit/raw/cluster/local-pages.json',encoding='utf-8'))
pub=['/','/image','/video','/guides','/about']+[k for k in d if k.startswith('/guides/')]
for t in pub:
    src=[s for s in pub if s!=t and t in d[s]['main_links']]
    print('IN',t,len(src),src)
for s in pub: print('OUT',s,d[s]['main_links'])
v=d['/video']['text']; i=v.find('Discover Inspirations'); j=v.find('Clear about your file')
print('video words total',len(v.split()),'inspiration block',len(v[i:j].split()))
s=d['/guides/gemini-watermark-size-and-position']['text']; print(s[3600:5500])

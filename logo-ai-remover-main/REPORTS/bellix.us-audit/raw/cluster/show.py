import json,re,sys
sys.stdout.reconfigure(encoding='utf-8',errors='replace')
d=json.load(open('REPORTS/bellix.us-audit/raw/cluster/local-pages.json',encoding='utf-8'))
for k,n in [('/image',4500),('/video',5500),('/guides/remove-gemini-watermark-from-video',3800),('/guides/gemini-watermark-size-and-position',3600),('/guides/turn-off-gemini-watermark',3800),('/about',2000)]:
    print('\n#########',k,'\nDESC',d[k]['desc'],'\n',d[k]['text'][:n])
print('\nAI-model claims:')
for k,v in d.items():
    for m in re.finditer(r'.{0,80}(no AI|AI models?\b|AI API|without AI|AI-powered).{0,60}',v['text'],re.I): print(k,'::',m.group(0))

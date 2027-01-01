import re,os,json,html,sys
from html.parser import HTMLParser
base='.next/server/app'
class P(HTMLParser):
    def __init__(s):
        super().__init__(); s.skip=0; s.tag=None; s.title=''; s.desc=''; s.h={'h1':[],'h2':[],'h3':[]}; s.text=[]; s.links=[]; s.inmain=0; s.main=[]; s.cur=None
    def handle_starttag(s,t,a):
        a=dict(a)
        if t in('script','style','svg','noscript'): s.skip+=1
        if t=='title' and not s.title: s.tag='title'
        if t=='meta' and a.get('name')=='description': s.desc=a.get('content')
        if t in s.h: s.cur=t; s.h[t].append('')
        if t=='main': s.inmain+=1
        if t=='a' and a.get('href','').startswith('/'): s.links.append((a['href'],s.inmain>0))
    def handle_endtag(s,t):
        if t in('script','style','svg','noscript'): s.skip-=1
        if t=='title': s.tag=None
        if t==s.cur: s.cur=None
        if t=='main': s.inmain-=1
    def handle_data(s,d):
        if s.tag=='title': s.title+=d; return
        if s.skip: return
        if s.cur: s.h[s.cur][-1]+=d
        s.text.append(d)
        if s.inmain: s.main.append(d)
out={}
for root,_,fs in os.walk(base):
    for f in fs:
        if f.endswith('.html') and not f.startswith('_'):
            p=os.path.join(root,f); r=os.path.relpath(p,base).replace('\\','/')[:-5]
            x=P(); x.feed(open(p,encoding='utf-8').read())
            out['/' if r=='index' else '/'+r]=dict(title=x.title,desc=x.desc,h=x.h,words=len(' '.join(x.text).split()),main_words=len(' '.join(x.main).split()),main_links=sorted(set(l for l,m in x.links if m)),all_links=sorted(set(l for l,m in x.links)),text=' '.join(' '.join(x.main or x.text).split()))
json.dump(out,open('REPORTS/bellix.us-audit/raw/cluster/local-pages.json','w',encoding='utf-8'),indent=1,ensure_ascii=False)
for k,v in sorted(out.items()):
    print('\n##',k,v['words'],v['main_words'],'|',v['title'],'\n H1',v['h']['h1'],'\n H2',v['h']['h2'],'\n H3',v['h']['h3'][:14],'\n L',v['main_links'])

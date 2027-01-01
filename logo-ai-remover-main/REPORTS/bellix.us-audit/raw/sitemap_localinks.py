import re
from collections import defaultdict
sm=re.findall(r'<loc>https://www\.bellix\.us(.*?)</loc>',open("public/sitemap.xml").read())
inl=defaultdict(set); other=defaultdict(set)
for p in sm:
    f="index" if p=="/" else p.strip("/")
    t=open(f".next/server/app/{f}.html",encoding="utf-8").read()
    for h in set(re.findall(r'<a\s[^>]*?href="(/[^"#?]*)',t)):
        if h!=p: (inl if h in sm else other)[h].add(p)
for p in sm: print(len(inl[p]),p)
print("linked but not in sitemap:",{k:len(v) for k,v in other.items()})

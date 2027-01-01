import urllib.request, re, html, difflib
pages={"/privacy-policy":"privacy-policy","/terms-and-conditions":"terms-and-conditions","/chrome-extension-privacy":"chrome-extension-privacy","/contact":"contact"}
def text(t):
    m=re.search(r'<main[\s>].*?</main>',t,re.S)
    t=m.group(0) if m else t
    t=re.sub(r'<(script|style|svg)[\s>].*?</\1>',' ',t,flags=re.S)
    t=html.unescape(re.sub(r'<[^>]+>','\n',t))
    return [l.strip() for l in t.split('\n') if l.strip()]
for p,f in pages.items():
    live=urllib.request.urlopen(urllib.request.Request("https://www.bellix.us"+p,headers={"User-Agent":"SEOAuditBot/1.0"}),timeout=30).read().decode("utf-8","replace")
    loc=open(f".next/server/app/{f}.html",encoding="utf-8").read()
    d=[l for l in difflib.unified_diff(text(live),text(loc),lineterm="",n=0) if l[:1] in "+-" and l[:3] not in("+++","---")]
    print("==",p,len(text(live)),len(text(loc)),"changed lines:",len(d)); print("\n".join(d[:25]))

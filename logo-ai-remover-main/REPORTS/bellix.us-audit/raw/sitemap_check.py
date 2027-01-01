import urllib.request, urllib.error, re, json, sys
class NR(urllib.request.HTTPRedirectHandler):
    def redirect_request(self,*a,**k): return None
op=urllib.request.build_opener(NR)
def get(u, method="GET"):
    try:
        r=op.open(urllib.request.Request(u,method=method,headers={"User-Agent":"Mozilla/5.0 (compatible; SEOAuditBot/1.0)"}),timeout=30)
        code,h,b=r.status,r.headers,r.read()
    except urllib.error.HTTPError as e:
        code,h,b=e.code,e.headers,e.read()
    except Exception as e:
        return {"url":u,"error":str(e)}
    t=b.decode("utf-8","replace")
    rob=re.findall(r'<meta[^>]+name="(?:robots|googlebot)"[^>]*content="([^"]*)"',t)
    can=re.findall(r'<link[^>]+rel="canonical"[^>]*href="([^"]*)"',t)
    title=re.findall(r'<title>(.*?)</title>',t,re.S)
    return {"url":u,"status":code,"location":h.get("Location"),"x_robots":h.get("X-Robots-Tag"),"meta_robots":rob,"canonical":can,"title":title[:1],"last_modified":h.get("Last-Modified")}
B="https://www.bellix.us"
paths="""/ /image /video /contact /guides/remove-gemini-watermark-from-image /guides/remove-gemini-watermark-from-video /guides/gemini-watermark-vs-synthid /privacy-policy /terms-and-conditions /guides/remove-veo-watermark-from-video /guides/gemini-watermark-not-removed
/guides /guides/turn-off-gemini-watermark /guides/gemini-watermark-size-and-position /about /chrome-extension-privacy
/history /account /admin /blocked /profile /onboarding /my-items /subscription /auth/callback /oauth/consent /checkout /pricing /payment /faq /how-it-works /clear-corner /tools/x /blog/x /pdf-watermark-remover /background-remover /ai-watermark-remover /gemini-image-watermark-remover /gemini-video-watermark-remover /remove/image /remove/video /features /badge /nonexistent-zz /image/ /Image /index.html /architecture.html /gwr-engine/video-preview.html /landing-pages/meng-to-sketchbook.html /sitemap.xml /llms.txt /llms-full.txt""".split()
urls=[B+p for p in paths]+["http://bellix.us/","http://www.bellix.us/","https://bellix.us/","https://bellix.us/image","http://bellix.us/image"]
res=[get(u) for u in urls]
json.dump(res,open(sys.argv[1],"w"),indent=1)
for r in res: print(r.get("status"),r["url"].replace(B,""),"->",r.get("location") or "", "| xr:",r.get("x_robots") or "", "| mr:",r.get("meta_robots"), "| can:",r.get("canonical"), r.get("error",""))

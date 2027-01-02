"""Check share metadata, favicons and images for every URL in the sitemap.

python scripts/verify_social_metadata.py                          # live site
python scripts/verify_social_metadata.py http://localhost:5690    # local production build

Production URLs found in the HTML are fetched from the host given. Exit code 1 on any problem.
"""

import io
import json
import re
import sys
import urllib.error
import urllib.request
from html.parser import HTMLParser

from PIL import Image

SITE = "https://www.bellix.us"
BASE = (sys.argv[1] if len(sys.argv) > 1 else SITE).rstrip("/")
AGENTS = {
    "Googlebot": "Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)",
    "Googlebot-Image": "Googlebot-Image/1.0",
    "Bingbot": "Mozilla/5.0 (compatible; bingbot/2.0; +http://www.bing.com/bingbot.htm)",
    "OAI-SearchBot": "OAI-SearchBot/1.0",
    "GPTBot": "GPTBot/1.1",
    "ClaudeBot": "ClaudeBot/1.0",
    "Claude-SearchBot": "Claude-SearchBot/1.0",
    "PerplexityBot": "PerplexityBot/1.0",
    "facebookexternalhit": "facebookexternalhit/1.1",
    "WhatsApp": "WhatsApp/2.23",
    "Twitterbot": "Twitterbot/1.0",
    "LinkedInBot": "LinkedInBot/1.0",
    "TelegramBot": "TelegramBot (like TwitterBot)",
    "Discordbot": "Mozilla/5.0 (compatible; Discordbot/2.0; +https://discordapp.com)",
    "Slackbot": "Slackbot-LinkExpanding 1.0 (+https://api.slack.com/robots)",
    "Applebot": "Mozilla/5.0 (compatible; Applebot/0.1)",
}
REQUIRED = [
    "og:title", "og:description", "og:image", "og:image:secure_url", "og:image:width",
    "og:image:height", "og:image:type", "og:image:alt", "og:url", "og:site_name", "og:type",
    "twitter:card", "twitter:title", "twitter:description", "twitter:image", "twitter:image:alt",
]
ICONS = {
    "/favicon.ico": "image/", "/favicon.svg": "image/svg+xml", "/favicon-16x16.png": "image/png",
    "/favicon-32x32.png": "image/png", "/favicon-48x48.png": "image/png",
    "/favicon-96x96.png": "image/png", "/android-chrome-192x192.png": "image/png",
    "/android-chrome-512x512.png": "image/png", "/apple-touch-icon.png": "image/png",
    "/maskable-512x512.png": "image/png",
}


class Head(HTMLParser):
    def __init__(self):
        super().__init__()
        self.meta, self.canonical, self.titles, self.h1 = {}, [], [], []
        self.jsonld, self._open = [], None

    def handle_starttag(self, tag, attrs):
        a = dict(attrs)
        if tag == "meta":
            key = a.get("property") or a.get("name")
            if key:
                self.meta.setdefault(key, []).append(a.get("content", ""))
        elif tag == "link" and a.get("rel") == "canonical":
            self.canonical.append(a.get("href"))
        elif tag in ("title", "h1") or (tag == "script" and a.get("type") == "application/ld+json"):
            # <title> inside an inline SVG is a tooltip, not the page title.
            if tag != "title" or not self.titles:
                self._open = [tag, ""]

    def handle_data(self, data):
        if self._open:
            self._open[1] += data

    def handle_endtag(self, tag):
        if self._open and self._open[0] == tag:
            {"title": self.titles, "h1": self.h1, "script": self.jsonld}[tag].append(
                " ".join(self._open[1].split()) if tag != "script" else self._open[1]
            )
            self._open = None


def get(url: str, agent: str = AGENTS["Googlebot"]):
    request = urllib.request.Request(url.replace(SITE, BASE), headers={"User-Agent": agent})
    try:
        with urllib.request.urlopen(request, timeout=90) as response:
            return response.status, response.headers.get("Content-Type", ""), response.read()
    except urllib.error.HTTPError as error:
        return error.code, error.headers.get("Content-Type", ""), b""


def main() -> int:
    problems: list[str] = []
    status, _, body = get(f"{SITE}/sitemap.xml")
    urls = re.findall(r"<loc>([^<]+)</loc>", body.decode().replace("<image:loc>", "<i>"))
    images = re.findall(r"<image:loc>([^<]+)</image:loc>", body.decode())
    print(f"sitemap {status}: {len(urls)} pages, {len(images)} images")

    for url in urls:
        status, _, body = get(url)
        head = Head()
        head.feed(body.decode("utf-8", "replace"))
        meta = head.meta
        bad = [] if status == 200 else [f"status {status}"]
        bad += [f"{key} x{len(meta.get(key, []))}" for key in REQUIRED + ["description"]
                if len(meta.get(key, [])) != 1]
        if len(head.titles) != 1 or len(head.h1) != 1:
            bad.append(f"title x{len(head.titles)}, h1 x{len(head.h1)}")
        if len(head.canonical) != 1 or head.canonical[0].rstrip("/") != url.rstrip("/"):
            bad.append(f"canonical {head.canonical}")
        if "noindex" in " ".join(meta.get("robots", [])):
            bad.append("noindex")
        for block in head.jsonld:
            try:
                json.loads(block)
            except ValueError:
                bad.append("invalid JSON-LD")

        image = (meta.get("og:image") or [""])[0]
        shape = "missing"
        if image:
            code, mime, data = get(image)
            if code == 200:
                size = Image.open(io.BytesIO(data)).size
                shape = f"{code} {mime} {size[0]}x{size[1]} {len(data) // 1024}KB"
                if size != (1200, 630) or len(data) > 300_000:
                    bad.append(f"og image {shape}")
            else:
                shape = str(code)
                bad.append(f"og image status {code}")
            if not image.startswith("https://"):
                bad.append("og image not https")

        print(f"\n{url}\n  title      {head.titles[:1]}\n  h1         {head.h1[:1]}"
              f"\n  desc       {meta.get('description', [''])[0]}"
              f"\n  canonical  {head.canonical[:1]}\n  og:image   {image}  [{shape}]"
              f"\n  {'OK' if not bad else 'PROBLEMS: ' + '; '.join(bad)}")
        problems += [f"{url}: {item}" for item in bad]

    print("\nIcons and manifest")
    for path, expected in ICONS.items():
        code, mime, data = get(SITE + path)
        size = "" if path.endswith(".svg") or code != 200 else Image.open(io.BytesIO(data)).size
        print(f"  {code} {mime:28} {path} {size}")
        if code != 200 or not mime.startswith(expected):
            problems.append(f"{path}: {code} {mime}")
    for path in ["/site.webmanifest", "/robots.txt", *images]:
        url = path if path.startswith("http") else SITE + path
        code = get(url)[0]
        if code != 200:
            problems.append(f"{url}: {code}")

    print("\nCrawler user agents (home page and its share image)")
    for name, agent in AGENTS.items():
        page = get(f"{SITE}/", agent)
        found = re.search(rb'property="og:image" content="([^"]+)"', page[2])
        tags = bool(found)
        image = get(found[1].decode(), agent) if found else (0, "", b"")
        print(f"  {name:20} page {page[0]}  og tags {'yes' if tags else 'NO'}  image {image[0]}")
        if page[0] != 200 or image[0] != 200 or not tags:
            problems.append(f"{name}: page {page[0]}, image {image[0]}, tags {tags}")

    print(f"\n{len(problems)} problem(s)")
    for item in problems:
        print("  -", item)
    return 1 if problems else 0


if __name__ == "__main__":
    sys.exit(main())

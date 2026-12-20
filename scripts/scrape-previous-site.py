"""Text-only scrape of donategoodstuff.org into markdown that follows the site structure.

Usage: python -I scrape.py <out_dir> <cache_dir>
"""
import json
import re
import sys
import time
import urllib.parse
import urllib.request
from datetime import date
from pathlib import Path

from bs4 import BeautifulSoup, Comment
from markdownify import markdownify

BASE = "https://www.donategoodstuff.org"
UA = "Mozilla/5.0 (text-archive)"
OUT = Path(sys.argv[1])
CACHE = Path(sys.argv[2])
CACHE.mkdir(parents=True, exist_ok=True)
TODAY = date.today().isoformat()

SKIP_PREFIX = ("/ajax/", "/apps/", "/uploads/", "/files/", "/blog/category/",
               "/blog/archives/", "/blog/previous/", "/cdn-cgi/")


def fetch(url):
    key = re.sub(r"[^A-Za-z0-9]+", "_", url)[-180:]
    f = CACHE / key
    if f.exists():
        return f.read_text(errors="replace")
    req = urllib.request.Request(url, headers={"User-Agent": UA})
    try:
        with urllib.request.urlopen(req, timeout=30) as r:
            body = r.read().decode("utf-8", errors="replace")
    except Exception as e:  # noqa: BLE001
        print("FAIL", url, e, file=sys.stderr)
        return None
    f.write_text(body)
    time.sleep(0.3)
    return body


def norm(href, base_url):
    if not href or href.startswith(("mailto:", "tel:", "javascript:", "#")):
        return None
    u = urllib.parse.urljoin(base_url, href)
    p = urllib.parse.urlparse(u)
    if p.netloc not in ("www.donategoodstuff.org", "donategoodstuff.org"):
        return None
    path = p.path or "/"
    if path.startswith(SKIP_PREFIX) or "/feed" in path or "/category/" in path or "/archives/" in path:
        return None
    if re.search(r"\.(jpg|jpeg|png|gif|pdf|docx?|xlsx?|zip|mp4|css|js)$", path, re.I):
        return None
    if path == "/index.html":
        path = "/"
    return BASE + path


# ---------- URL discovery ----------
sitemap = fetch(BASE + "/sitemap.xml")
lastmod = {}
for loc, mod in re.findall(r"<loc>([^<]+)</loc>\s*<lastmod>([^<]+)</lastmod>", sitemap):
    n = norm(loc, BASE)
    if n:
        lastmod[n] = mod
queue = [BASE + "/"] + sorted(lastmod)
seen = set()
pages = {}
while queue:
    url = queue.pop(0)
    if url in seen:
        continue
    seen.add(url)
    html = fetch(url)
    if html is None:
        continue
    pages[url] = html
    soup = BeautifulSoup(html, "lxml")
    for a in soup.find_all("a", href=True):
        n = norm(a["href"], url)
        if n and n not in seen:
            queue.append(n)

# ---------- nav tree ----------
home = BeautifulSoup(pages[BASE + "/"], "lxml")
nav = {}  # url -> (top_slug, parent_url or None, label)


def slug_of(url):
    path = urllib.parse.urlparse(url).path
    if path in ("", "/"):
        return "index"
    return urllib.parse.unquote(path.rstrip("/").split("/")[-1]).removesuffix(".html")


menu = home.select_one(".wsite-menu-default")
nav_tree = []
for li in menu.find_all("li", recursive=False):
    a = li.find("a")
    top = norm(a["href"], BASE)
    label = a.get_text(" ", strip=True)
    nav[top] = (label, None)
    kids = []
    sub = li.find("ul", class_="wsite-menu")
    if sub:
        for sa in sub.find_all("a", href=True):
            k = norm(sa["href"], BASE)
            nav[k] = (sa.get_text(" ", strip=True), top)
            kids.append(k)
    nav_tree.append((top, label, kids))


def folder_slug(label):
    return re.sub(r"[^a-z0-9]+", "-", label.lower()).strip("-")


# url paths that own child urls (e.g. /blog/x -> /blog.html is a folder)
child_dirs = {urllib.parse.urlparse(u).path.split("/")[1]
              for u in pages if urllib.parse.urlparse(u).path.count("/") >= 2}


def out_path(url):
    path = urllib.parse.urlparse(url).path
    slug = slug_of(url)
    if url == BASE + "/":
        return Path("index.md")
    if url in nav:
        label, parent = nav[url]
        if parent is None:
            return Path(slug) / "index.md"
        return Path(slug_of(parent)) / f"{slug}.md"
    parts = [urllib.parse.unquote(p) for p in path.strip("/").split("/")]
    if parts[0] == "store":
        kind = {"p": "products", "c": "categories"}.get(parts[1][0], parts[1])
        name = re.sub(r"[^a-z0-9]+", "-", parts[-1].removesuffix(".html").lower()).strip("-")
        return Path("store") / kind / f"{name}.md"
    if len(parts) >= 2:
        return Path(*parts[:-1]) / f"{parts[-1].removesuffix('.html')}.md"
    if slug in child_dirs:
        return Path(slug) / "index.md"
    return Path("unlisted") / f"{slug}.md"


# ---------- content extraction ----------
def form_to_md(form):
    lines = ["", "**Form fields:**", ""]
    seen_names = set()
    for el in form.find_all(["input", "select", "textarea"]):
        t = (el.get("type") or el.name).lower()
        if t in ("hidden", "submit", "button", "image"):
            continue
        name = el.get("name") or el.get("id") or ""
        if (name, t) in seen_names and t in ("radio", "checkbox"):
            continue
        seen_names.add((name, t))
        label = ""
        if el.get("id"):
            lab = form.find("label", attrs={"for": el["id"]})
            if lab:
                label = lab.get_text(" ", strip=True)
        if not label:
            wrap = el.find_parent(class_=re.compile("wsite-form-field|cbFormFieldCell|cbFormBlock"))
            if wrap:
                lab = wrap.find(["label", "span"], class_=re.compile("label", re.I)) or wrap.find("label")
                if lab:
                    label = lab.get_text(" ", strip=True)
        label = label or el.get("placeholder") or name
        if el.name == "select":
            opts = [o.get_text(" ", strip=True) for o in el.find_all("option") if o.get_text(strip=True)]
            lines.append(f"- {label} (select): {', '.join(opts)}")
        elif t in ("radio", "checkbox"):
            group = form.find_all("input", attrs={"name": name}) if name else [el]
            opts = []
            for g in group:
                lab = form.find("label", attrs={"for": g.get("id")}) if g.get("id") else None
                opts.append(lab.get_text(" ", strip=True) if lab else (g.get("value") or ""))
            wrap = el.find_parent(class_=re.compile("wsite-form-field"))
            title = wrap.find(class_=re.compile("form-label")) if wrap else None
            title = title.get_text(" ", strip=True) if title else label
            lines.append(f"- {title} ({t}): {', '.join(o for o in opts if o)}")
        else:
            req = " *required*" if el.has_attr("required") or "required" in (el.get("class") or []) else ""
            lines.append(f"- {label} ({t}){req}")
    return "\n".join(lines) + "\n"


CASPIO = {}


def caspio_md(src):
    """Render a Caspio DataPage's form (search/registration) as text."""
    m = re.search(r"/dp/([0-9a-f]+)", src) or re.search(r"AppKey=([0-9a-f]+)", src)
    if not m:
        return f"\n> [Embedded app: {src}]\n"
    key = m.group(1)
    if key not in CASPIO:
        host = "https://caspio.donategoodstuff.org" if "donategoodstuff" in src else "https://b5.caspio.com"
        html = fetch(f"{host}/dp/{key}") if host.endswith(".org") else fetch(src)
        md = ""
        if html:
            s = BeautifulSoup(html, "lxml")
            for tag in s(["script", "style", "noscript"]):
                tag.decompose()
            forms = s.find_all("form")
            body = s.find("body") or s
            for f in forms:
                f.replace_with(BeautifulSoup(form_to_md(f), "html.parser"))
            md = markdownify(str(body), heading_style="ATX", strip=["img", "a"]).strip()
        CASPIO[key] = md
    return (f"\n> **Embedded Caspio DataPage `{key}`** (live database app; text below is its form, "
            f"not the result rows)\n\n" + "\n".join("> " + ln for ln in CASPIO[key].splitlines()) + "\n")


def clean(node, page_url):
    for c in node.find_all(string=lambda t: isinstance(t, Comment)):
        c.extract()
    for tag in node(["style", "noscript", "svg", "img", "picture", "video", "audio"]):
        tag.decompose()
    for s in node.find_all("script"):
        src = s.get("src") or ""
        m = re.search(r'f_cbload\([^,]*,\s*"[^"]*",\s*"([0-9a-f]+)"', s.get_text() or "")
        if m:
            s.replace_with(BeautifulSoup(f"<pre>CASPIO::https://caspio.donategoodstuff.org/dp/{m.group(1)}</pre>", "html.parser"))
        elif "caspio" in src and "/dp" in src:
            s.replace_with(BeautifulSoup(f"<pre>CASPIO::{src}</pre>", "html.parser"))
        else:
            s.decompose()
    for fr in node.find_all("iframe"):
        src = fr.get("src") or ""
        host = urllib.parse.urlparse(src).netloc or "unknown"
        if "caspio" in src:
            fr.replace_with(BeautifulSoup(f"<pre>CASPIO::{src}</pre>", "html.parser"))
        else:
            fr.replace_with(BeautifulSoup(f"<p>[Embedded: {host}]</p>", "html.parser"))
    for f in node.find_all("form"):
        f.replace_with(BeautifulSoup(f"<div>{markdown_safe(form_to_md(f))}</div>", "html.parser"))
    for a in node.find_all("a", href=True):
        m = re.search(r"email-protection#([0-9a-f]+)", a["href"])
        if m:
            a["href"] = "mailto:" + cf_decode(m.group(1))
        else:
            a["href"] = urllib.parse.urljoin(page_url, a["href"])
    for sp in node.select("[data-cfemail]"):
        sp.replace_with(cf_decode(sp["data-cfemail"]))
    for t in node.select("table.wsite-multicol-table"):
        cells = [td for td in t.find_all("td") if td.get_text(strip=True)]
        repl = BeautifulSoup("<div></div>", "html.parser").div
        for td in cells:
            d = BeautifulSoup("<div></div>", "html.parser").div
            for ch in list(td.contents):
                d.append(ch)
            repl.append(d)
        t.replace_with(repl)
    return node


def cf_decode(h):
    k = int(h[:2], 16)
    return "".join(chr(int(h[i:i + 2], 16) ^ k) for i in range(2, len(h), 2))


def markdown_safe(text):
    return "<pre>FORMMD::" + text.replace("<", "&lt;") + "</pre>"


def to_md(node):
    md = markdownify(str(node), heading_style="ATX", bullets="-")
    md = re.sub(r"```\s*FORMMD::(.*?)```", lambda m: m.group(1).strip("\n"), md, flags=re.S)
    md = re.sub(r"```\s*CASPIO::(\S+)\s*```", lambda m: caspio_md(m.group(1)), md, flags=re.S)
    md = md.replace("\u200b", "").replace("\xa0", " ")
    md = re.sub(r"[ \t]+\n", "\n", md)
    md = re.sub(r"\n{3,}", "\n\n", md)
    md = re.sub(r"^\s*\*\*\s*\*\*\s*$", "", md, flags=re.M)
    md = md.replace("\\*", "*").replace("\\_", "_")
    md = re.sub(r"^(>?\s*- )(.+?) \((checkbox|radio)\): \2$", r"\1\2 (\3)", md, flags=re.M)
    return md.strip() + "\n"


def extract(url, html):
    soup = BeautifulSoup(html, "lxml")
    title = (soup.title.get_text(strip=True) if soup.title else slug_of(url))
    title = re.sub(r"\s*-\s*Donate Good Stuff\s*$", "", title, flags=re.I)
    posts = soup.select(".blog-post")
    content = soup.select_one("#wsite-content") or soup.select_one("#main") or soup.body
    meta = {}
    is_post = urllib.parse.urlparse(url).path.count("/") >= 2
    if len(posts) == 1 and is_post:
        p = posts[0]
        t = p.select_one(".blog-title")
        d = p.select_one(".blog-date")
        body = p.select_one(".blog-content") or p
        title = t.get_text(" ", strip=True) if t else title
        meta["post_date"] = d.get_text(" ", strip=True) if d else ""
        cats = p.select(".blog-category, .blog-header a[href*='/category/']")
        if cats:
            meta["categories"] = sorted({c.get_text(" ", strip=True) for c in cats})
        return title, meta, to_md(clean(body, url))
    if posts:
        lst = []
        for p in posts:
            t = p.select_one(".blog-title a, .blog-title")
            d = p.select_one(".blog-date")
            href = t.get("href") if t and t.name == "a" else (t.find("a")["href"] if t and t.find("a") else "")
            lst.append(f"- [{t.get_text(' ', strip=True) if t else '?'}]({urllib.parse.urljoin(url, href)})"
                       f" — {d.get_text(' ', strip=True) if d else ''}")
            p.decompose()
        side = soup.select_one("#blogSidebar, .blog-sidebar")
        sidetxt = ""
        if side:
            sidetxt = "\n\n## Sidebar\n\n" + to_md(clean(side, url))
            side.decompose()
        intro = to_md(clean(content, url)) if content else ""
        return title, meta, intro + "\n## Posts on this page\n\n" + "\n".join(lst) + "\n" + sidetxt
    return title, meta, to_md(clean(content, url)) if content else ""


# ---------- write ----------
index_rows = []
inbound = {}
for url, html in pages.items():
    s = BeautifulSoup(html, "lxml")
    c = s.select_one("#wsite-content") or s
    for a in c.find_all("a", href=True):
        n = norm(a["href"], url)
        if n and n != url:
            inbound.setdefault(n, set()).add(url)

for url in sorted(pages):
    title, meta, md = extract(url, pages[url])
    rel = out_path(url)
    dest = OUT / rel
    dest.parent.mkdir(parents=True, exist_ok=True)
    fm = {"title": title, "source_url": url}
    if url in nav:
        label, parent = nav[url]
        fm["nav"] = f"{nav[parent][0]} > {label}" if parent else label
    else:
        fm["nav"] = "not in main menu"
    if url in lastmod:
        fm["sitemap_lastmod"] = lastmod[url]
    fm.update(meta)
    fm["scraped"] = TODAY
    links_in = sorted(inbound.get(url, []))
    front = "---\n" + "".join(f"{k}: {json.dumps(v)}\n" for k, v in fm.items()) + "---\n\n"
    head = f"# {title}\n\n"
    tail = ""
    if fm["nav"] == "not in main menu" and links_in:
        tail = "\n---\n\nLinked from: " + ", ".join(links_in) + "\n"
    dest.write_text(front + head + md + tail)
    index_rows.append((str(rel), title, url, fm["nav"], len(md.split())))

print(json.dumps({"pages": len(pages), "caspio_pages": list(CASPIO)}, indent=1))
(OUT / "_manifest.json").write_text(json.dumps(
    {"nav_tree": [{"url": t, "label": l, "children": k} for t, l, k in nav_tree],
     "pages": [dict(zip(["file", "title", "url", "nav", "words"], r)) for r in index_rows]}, indent=1))

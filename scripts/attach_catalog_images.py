#!/usr/bin/env python3
"""Attach real Kiranico catalog images to MHDB Wilds records by localized names."""
import json, re, unicodedata
from collections import defaultdict
from pathlib import Path
from urllib.parse import urlparse

ORIGIN = "https://mhwilds.kiranico.net"
PUSH_RE = re.compile(r'self\.__next_f\.push\(\[1,("(?:[^"\\]|\\.)*")\]\)')
KINDS = {"head":0,"chest":1,"arms":2,"waist":3,"legs":4}

def walk(n):
    if isinstance(n,list):
        for x in n: yield from walk(x)
    elif isinstance(n,dict):
        if isinstance(n.get("type"),str) and isinstance(n.get("props"),dict): yield n
        for x in n.values(): yield from walk(x)

def children(n):
    x=n.get("props",{}).get("children") if isinstance(n,dict) else None
    return x if isinstance(x,list) else ([] if x is None else [x])

def textof(n):
    if isinstance(n,(str,int,float)): return str(n)
    if isinstance(n,list): return "".join(textof(x) for x in n)
    if isinstance(n,dict): return textof(n.get("props",{}).get("children"))
    return ""

def norm(s):
    s=unicodedata.normalize("NFKD",str(s or ""))
    s="".join(c for c in s if not unicodedata.combining(c))
    return re.sub(r"[^a-z0-9]+"," ",s.lower()).strip()

def url(src):
    src=str(src or "").strip()
    if src.startswith("//"): src="https:"+src
    elif src.startswith("/"): src=ORIGIN+src
    p=urlparse(src)
    return src if p.scheme in ("http","https") and p.netloc else ""

def flight_root(path):
    html=Path(path).read_text(encoding="utf-8")
    chunks=[json.loads(m.group(1)) for m in PUSH_RE.finditer(html)]
    if not chunks: raise RuntimeError("No readable Kiranico RSC payload in "+path)
    rows={}
    for line in "".join(chunks).split("\n"):
        p=line.find(":")
        if p>=0: rows[line[:p]]=line[p+1:]
    parsed=[]
    for value in rows.values():
        try: parsed.append((len(value),json.loads(value)))
        except Exception: pass
    if not parsed: raise RuntimeError("Could not decode Kiranico RSC payload: "+path)
    return max(parsed,key=lambda x:x[0])[1]

def extract(path, section):
    root=flight_root(path); out={}
    for row in (n for n in walk(root) if n.get("type")=="tr"):
        cells=children(row)
        if not cells: continue
        links=[]
        for cell in cells:
            for a in (n for n in walk(cell) if n.get("type")=="a"):
                p=a.get("props",{}); hrefs=p.get("hrefs") if isinstance(p.get("hrefs"),dict) else {}
                href=str(hrefs.get("en") or p.get("href") or "")
                m=re.search(r"/data/"+re.escape(section)+r"/([a-z0-9-]+)",href)
                if m:
                    names={}
                    for tx in (n for n in walk(a) if n.get("type")=="tx"):
                        ch=tx.get("props",{}).get("children")
                        if isinstance(ch,dict): names={str(k):str(v) for k,v in ch.items() if isinstance(v,(str,int,float))}
                    if not names:
                        t=textof(a).strip()
                        if t: names={"en":t}
                    links.append((m.group(1),names))
        imgs=[]
        for cell in cells:
            for im in (n for n in walk(cell) if n.get("type")=="image"):
                u=url(im.get("props",{}).get("src"))
                if u and u not in imgs: imgs.append(u)
        if not links or not imgs: continue
        if section=="armor-series":
            # The overview grid is ordered head, chest, arms, waist, legs;
            # some pages expose a second gender row after those five columns.
            slug,names=links[0]
            out[slug]={"nameLocales":names,"images":imgs[:10]}
        else:
            for slug,names in links:
                out[slug]={"nameLocales":names,"imageUrl":imgs[0]}
    if len(out)<10: raise RuntimeError(f"Only {len(out)} {section} records parsed; refusing partial image mapping")
    return out

def index_records(records, locale):
    idx=defaultdict(list)
    for r in records:
        n=norm(r.get("name",""))
        if n: idx[n].append(r)
    return idx

def attach_simple(section, records, source):
    by_en=defaultdict(list); by_de=defaultdict(list)
    for rec in source.values():
        if rec.get("imageUrl"):
            if rec.get("nameLocales",{}).get("en"): by_en[norm(rec["nameLocales"]["en"])].append(rec["imageUrl"])
            if rec.get("nameLocales",{}).get("de"): by_de[norm(rec["nameLocales"]["de"])].append(rec["imageUrl"])
    counts={}
    for locale in ("en","de"):
        path=Path(f"data/{locale}/{section}.json")
        rows=json.loads(path.read_text(encoding="utf-8")); matched=0
        for r in rows:
            candidates=by_en.get(norm(r.get("name","")),[]) if locale=="en" else by_de.get(norm(r.get("name","")),[])
            if len(set(candidates))==1:
                r["imageUrl"]=candidates[0]; matched+=1
            else: r.pop("imageUrl",None)
        path.write_text(json.dumps(rows,ensure_ascii=False,separators=(",",":"))+"\n",encoding="utf-8")
        counts[locale]={"matched":matched,"total":len(rows)}
    return counts

def attach_armor(source):
    by_name=defaultdict(list)
    for rec in source.values():
        for locale in ("en","de"):
            n=norm(rec.get("nameLocales",{}).get(locale,""))
            if n: by_name[n].append(rec)
    counts={}
    for locale in ("en","de"):
        path=Path(f"data/{locale}/armor.json"); rows=json.loads(path.read_text(encoding="utf-8")); matched=0
        for a in rows:
            set_name=a.get("armorSet",{}).get("name","")
            candidates=by_name.get(norm(set_name),[])
            if len(candidates)==1:
                imgs=candidates[0].get("images",[])
                slot=KINDS.get(a.get("kind"))
                if slot is not None and slot<len(imgs):
                    a["imageUrl"]=imgs[slot]; matched+=1
                else: a.pop("imageUrl",None)
            else: a.pop("imageUrl",None)
        path.write_text(json.dumps(rows,ensure_ascii=False,separators=(",",":"))+"\n",encoding="utf-8")
        counts[locale]={"matched":matched,"total":len(rows)}
    return counts


def extract_card_grid(path, section):
    """Kiranico item/monster list cards use one icon anchor and one name
    anchor per record; they are not rendered as table rows."""
    root = flight_root(path)
    out = {}
    pattern = re.compile(r"/data/" + re.escape(section) + r"/([a-z0-9-]+)(?:$|[?#])")
    for node in (n for n in walk(root) if n.get("type") == "a"):
        props = node.get("props", {})
        hrefs = props.get("hrefs") if isinstance(props.get("hrefs"), dict) else {}
        href = str(hrefs.get("de") or hrefs.get("en") or props.get("href") or "")
        match = pattern.search(href)
        if not match:
            continue
        slug = match.group(1)
        record = out.setdefault(slug, {"nameLocales": {}, "imageUrl": ""})
        for child in walk(node):
            if child.get("type") == "image" and not record["imageUrl"]:
                record["imageUrl"] = url(child.get("props", {}).get("src"))
            if child.get("type") == "tx":
                value = child.get("props", {}).get("children")
                if isinstance(value, dict):
                    for locale, name in value.items():
                        if isinstance(name, (str, int, float)) and str(name).strip():
                            record["nameLocales"][str(locale)] = str(name).strip()
        fallback = textof(node).strip()
        if fallback and not record["nameLocales"].get("en"):
            record["nameLocales"]["en"] = fallback
    out = {k: v for k, v in out.items() if v.get("imageUrl")}
    if len(out) < 10:
        raise RuntimeError(f"Only {len(out)} image cards parsed for {section}; refusing guessed image mapping")
    return out


def extract_monsters(path):
    try:
        return extract(path, "monsters")
    except RuntimeError:
        return extract_card_grid(path, "monsters")

def main():
    items=extract_card_grid("/tmp/kiranico-items.html","items")
    monsters=extract_monsters("/tmp/kiranico-monsters.html")
    armor=extract("/tmp/kiranico-armor-series.html","armor-series")
    report={
      "source":"Kiranico Monster Hunter Wilds catalog pages",
      "items":attach_simple("items",None,items),
      "monsters":attach_simple("monsters",None,monsters),
      "armor":attach_armor(armor)
    }
    Path("data/catalog-images-metadata.json").write_text(json.dumps(report,ensure_ascii=False,indent=2)+"\n",encoding="utf-8")
    for section,locales in report.items():
        if isinstance(locales,dict):
            print(section,locales)

if __name__=="__main__": main()

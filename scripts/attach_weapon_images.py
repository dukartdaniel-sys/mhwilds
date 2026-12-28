#!/usr/bin/env python3
"""Attach real Kiranico Wilds weapon thumbnails to the MHDB weapon JSON.

Read image URLs from Kiranico's embedded React Server Component payload.
Never synthesize an image path from a weapon name.
"""
import json
import re
import sys
import unicodedata
from collections import defaultdict
from pathlib import Path
from urllib.parse import urlparse, quote

PAGE_URL = "https://mhwilds.kiranico.com/de/data/weapons"
PUSH_RE = re.compile(r'self\.__next_f\.push\(\[1,("(?:[^"\\]|\\.)*")\]\)')
TYPE_TO_KIND = {
    "LONG_SWORD": "great-sword", "TACHI": "long-sword",
    "SHORT_SWORD": "sword-shield", "TWIN_SWORD": "dual-blades",
    "HAMMER": "hammer", "WHISTLE": "hunting-horn", "LANCE": "lance",
    "GUN_LANCE": "gunlance", "SLASH_AXE": "switch-axe",
    "CHARGE_AXE": "charge-blade", "ROD": "insect-glaive",
    "BOW": "bow", "HEAVY_BOWGUN": "heavy-bowgun",
    "LIGHT_BOWGUN": "light-bowgun",
}
IMAGE_ORIGIN = "https://mhwilds.kiranico.net"
WIKI_WEAPON_NAMES = {
    "great-sword": "Great Sword",
    "long-sword": "Long Sword",
    "sword-shield": "Sword and Shield",
    "dual-blades": "Dual Blades",
    "hammer": "Hammer",
    "hunting-horn": "Hunting Horn",
    "lance": "Lance",
    "gunlance": "Gunlance",
    "switch-axe": "Switch Axe",
    "charge-blade": "Charge Blade",
    "insect-glaive": "Insect Glaive",
    "light-bowgun": "Light Bowgun",
    "heavy-bowgun": "Heavy Bowgun",
    "bow": "Bow",
}


def wiki_weapon_icon(kind):
    weapon_name = WIKI_WEAPON_NAMES.get(kind)
    if not weapon_name:
        return ""
    filename = f"MHWilds-{weapon_name} Icon Rare 1.png"
    return "https://monsterhunterwiki.org/wiki/Special:Redirect/file/" + quote(filename)


def walk(node):
    if isinstance(node, list):
        for x in node:
            yield from walk(x)
    elif isinstance(node, dict):
        if isinstance(node.get("type"), str) and isinstance(node.get("props"), dict):
            yield node
        for x in node.values():
            yield from walk(x)


def children(node):
    value = node.get("props", {}).get("children") if isinstance(node, dict) else None
    if value is None:
        return []
    return value if isinstance(value, list) else [value]


def text_content(node):
    if node is None:
        return ""
    if isinstance(node, (str, int, float)):
        return str(node)
    if isinstance(node, list):
        return "".join(text_content(x) for x in node)
    if isinstance(node, dict):
        return text_content(node.get("props", {}).get("children"))
    return ""


def norm(s):
    s = unicodedata.normalize("NFKD", str(s or ""))
    s = "".join(c for c in s if not unicodedata.combining(c))
    return re.sub(r"[^a-z0-9]+", " ", s.lower()).strip()


def image_url(src):
    src = str(src or "").strip()
    if src.startswith("//"):
        src = "https:" + src
    elif src.startswith("/"):
        src = IMAGE_ORIGIN + src
    parsed = urlparse(src)
    return src if parsed.scheme in ("http", "https") and parsed.netloc else ""


def flight_tree(html):
    chunks = [json.loads(m.group(1)) for m in PUSH_RE.finditer(html)]
    if not chunks:
        raise RuntimeError("No readable React flight payload found on Kiranico weapon page")
    rows = {}
    for line in "".join(chunks).split("\n"):
        p = line.find(":")
        if p >= 0:
            rows[line[:p]] = line[p + 1:]
    parsed = []
    for value in rows.values():
        try:
            parsed.append((len(value), json.loads(value)))
        except json.JSONDecodeError:
            pass
    if not parsed:
        raise RuntimeError("Kiranico React payload could not be decoded")
    return max(parsed, key=lambda x: x[0])[1]


def kiranico_weapons(html):
    root = flight_tree(html)
    out = {}
    for tab in (n for n in walk(root) if n.get("type") == "tabsContent"):
        code = str(tab.get("props", {}).get("value") or "")
        if not code:
            continue
        for row in (n for n in walk(tab) if n.get("type") == "tr"):
            cells = children(row)
            if len(cells) < 2:
                continue
            src = ""
            for n in walk(cells[0]):
                if n.get("type") == "image":
                    src = image_url(n.get("props", {}).get("src"))
                    if src:
                        break
            if not src:
                continue
            link = next((n for n in walk(cells[1]) if n.get("type") == "a"), None)
            if not link:
                continue
            props = link.get("props", {})
            hrefs = props.get("hrefs") if isinstance(props.get("hrefs"), dict) else {}
            href = str(hrefs.get("en") or props.get("href") or "")
            m = re.search(r"/data/weapons/([a-z0-9-]+)(?:$|[?#])", href)
            if not m:
                continue
            locales = {}
            for n in walk(link):
                if n.get("type") == "tx":
                    ch = n.get("props", {}).get("children")
                    if isinstance(ch, dict):
                        locales = {str(k): str(v) for k, v in ch.items() if isinstance(v, (str, int, float))}
                        if locales:
                            break
            if "en" not in locales:
                fallback = text_content(link).strip()
                if fallback:
                    locales["en"] = fallback
            if locales.get("en"):
                out[m.group(1)] = {
                    "nameLocales": locales,
                    "kind": TYPE_TO_KIND.get(code, ""),
                    "imageUrl": src,
                }
    if len(out) < 700:
        raise RuntimeError(f"Only {len(out)} Kiranico weapon rows parsed; refusing guessed/partial image deployment")
    return out


def main():
    if len(sys.argv) != 2:
        raise SystemExit("Usage: attach_weapon_images.py /tmp/kiranico-weapons.html")
    source = kiranico_weapons(Path(sys.argv[1]).read_text(encoding="utf-8"))
    by_name = defaultdict(list)
    by_de_name = defaultdict(list)
    for record in source.values():
        en = norm(record["nameLocales"].get("en", ""))
        de = norm(record["nameLocales"].get("de", ""))
        if en:
            by_name[en].append(record)
        if de:
            by_de_name[de].append(record)

    en_path, de_path = Path("data/en/weapons.json"), Path("data/de/weapons.json")
    en_weapons = json.loads(en_path.read_text(encoding="utf-8"))
    de_weapons = json.loads(de_path.read_text(encoding="utf-8"))
    id_to_url = {}
    matched_en = 0
    unmatched = []
    fallback_en = 0

    for w in en_weapons:
        candidates = by_name.get(norm(w.get("name", "")), [])
        if len(candidates) > 1:
            same_kind = [x for x in candidates if x.get("kind") == w.get("kind")]
            if len(same_kind) == 1:
                candidates = same_kind
        if len(candidates) == 1:
            url = candidates[0]["imageUrl"]
            w["imageUrl"] = url
            id_to_url[str(w.get("id"))] = url
            matched_en += 1
        else:
            fallback = wiki_weapon_icon(w.get("kind"))
            if fallback:
                w["imageUrl"] = fallback
                w["imageIsTypeIcon"] = True
                w["imageSourceUrl"] = "https://monsterhunterwiki.org/wiki/Help:Image_Files"
                w["imageLicense"] = "CC-BY-SA-4.0"
                fallback_en += 1
            else:
                w.pop("imageUrl", None)
            if len(unmatched) < 25:
                unmatched.append(str(w.get("name", "?")))

    matched_de = 0
    fallback_de = 0
    for w in de_weapons:
        url = id_to_url.get(str(w.get("id")))
        if not url:
            candidates = by_de_name.get(norm(w.get("name", "")), [])
            if len(candidates) == 1:
                url = candidates[0]["imageUrl"]
        if url:
            w["imageUrl"] = url
            if str(w.get("id")) in id_to_url:
                matched_de += 1
        else:
            fallback = wiki_weapon_icon(w.get("kind"))
            if fallback:
                w["imageUrl"] = fallback
                w["imageIsTypeIcon"] = True
                w["imageSourceUrl"] = "https://monsterhunterwiki.org/wiki/Help:Image_Files"
                w["imageLicense"] = "CC-BY-SA-4.0"
                fallback_de += 1
            else:
                w.pop("imageUrl", None)

    rate = matched_en / max(1, len(en_weapons))
    print(f"Kiranico rows parsed: {len(source)}")
    print(f"English weapons mapped: {matched_en}/{len(en_weapons)} ({rate:.1%})")
    print(f"German weapons mapped: {matched_de}/{len(de_weapons)}")
    print("Unmatched English names (first 25): " + ", ".join(unmatched))
    if rate < 0.60:
        raise RuntimeError("Image mapping below 60%; refusing to publish an incomplete image set")

    en_path.write_text(json.dumps(en_weapons, ensure_ascii=False, separators=(",", ":")) + "\n", encoding="utf-8")
    de_path.write_text(json.dumps(de_weapons, ensure_ascii=False, separators=(",", ":")) + "\n", encoding="utf-8")
    Path("data/weapon-images-metadata.json").write_text(json.dumps({
        "source": PAGE_URL,
        "method": "Image URLs extracted directly from Kiranico's weapon-list payload",
        "parsedRows": len(source),
        "mappedEnglish": matched_en, "totalEnglish": len(en_weapons),
        "mappedGerman": matched_de, "totalGerman": len(de_weapons),
        "gameIconFallbackEnglish": fallback_en,
        "gameIconFallbackGerman": fallback_de,
    }, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")


if __name__ == "__main__":
    main()

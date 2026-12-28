#!/usr/bin/env python3
"""Attach Kiranico item/armor thumbnails and licensed Wilds monster portraits."""
import json
import re
import unicodedata
from collections import defaultdict
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import urlparse, urlencode
from urllib.request import Request, urlopen

ORIGIN = "https://mhwilds.kiranico.com"
KINDS = {"head": 0, "chest": 1, "arms": 2, "waist": 3, "legs": 4}


def norm(value):
    value = unicodedata.normalize("NFKD", str(value or ""))
    value = "".join(c for c in value if not unicodedata.combining(c))
    return re.sub(r"[^a-z0-9]+", " ", value.lower()).strip()


def image_url(src):
    src = str(src or "").strip()
    if src.startswith("//"):
        src = "https:" + src
    elif src.startswith("/"):
        src = ORIGIN + src
    parsed = urlparse(src)
    return src if parsed.scheme in ("http", "https") and parsed.netloc else ""


def first_srcset(value):
    if not value:
        return ""
    return str(value).split(",")[0].strip().split(" ")[0]


class CatalogParser(HTMLParser):
    def __init__(self, section, locale):
        super().__init__(convert_charrefs=True)
        self.section = section
        self.locale = locale
        self.records = {}
        self.anchor = None
        self.row_slug = None
        self.row_images = []

    def record(self, slug):
        return self.records.setdefault(slug, {"nameLocales": {}, "imageUrl": "", "images": []})

    def handle_starttag(self, tag, attrs):
        attrs = dict(attrs)
        if tag == "tr":
            self.row_slug = None
            self.row_images = []
        if tag == "a":
            href = attrs.get("href", "")
            match = re.search(r"/data/" + re.escape(self.section) + r"/([a-z0-9-]+)(?:$|[?#])", href)
            if match:
                slug = match.group(1)
                self.record(slug)
                self.anchor = {"slug": slug, "text": []}
                if self.section == "armor-series" and self.row_slug is None:
                    self.row_slug = slug
        if tag in ("img", "image"):
            src = (
                attrs.get("src")
                or attrs.get("data-src")
                or attrs.get("data-lazy-src")
                or first_srcset(attrs.get("srcset"))
            )
            src = image_url(src)
            if not src:
                return
            if self.anchor:
                rec = self.record(self.anchor["slug"])
                if self.section == "armor-series":
                    if src not in self.row_images:
                        self.row_images.append(src)
                elif not rec.get("imageUrl"):
                    rec["imageUrl"] = src
            elif self.section == "armor-series" and self.row_slug:
                if src not in self.row_images:
                    self.row_images.append(src)
            elif self.row_slug:
                rec = self.record(self.row_slug)
                if not rec.get("imageUrl"):
                    rec["imageUrl"] = src

    def handle_data(self, data):
        if self.anchor and data.strip():
            self.anchor["text"].append(data.strip())

    def handle_endtag(self, tag):
        if tag == "a" and self.anchor:
            text = " ".join(self.anchor["text"]).strip()
            if text:
                rec = self.record(self.anchor["slug"])
                rec["nameLocales"][self.locale] = re.sub(r"\s+", " ", text)
            self.anchor = None
        elif tag == "tr" and self.section == "armor-series":
            if self.row_slug and self.row_images:
                rec = self.record(self.row_slug)
                if len(self.row_images) >= 5 or len(rec.get("images", [])) < len(self.row_images):
                    rec["images"] = self.row_images[:10]
            self.row_slug = None
            self.row_images = []


def parse_catalog(path, section, locale):
    parser = CatalogParser(section, locale)
    parser.feed(Path(path).read_text(encoding="utf-8", errors="replace"))
    parser.close()
    if section == "armor-series":
        out = {k: v for k, v in parser.records.items() if v.get("images")}
    else:
        out = {k: v for k, v in parser.records.items() if v.get("imageUrl")}
    if len(out) < 10:
        raise RuntimeError(
            f"Only {len(out)} image-bearing {section} records parsed from {locale} HTML; "
            "refusing to publish guessed images"
        )
    return out


def merge_locales(section):
    merged = {}
    for locale in ("de", "en"):
        current = parse_catalog(f"/tmp/kiranico-{section}-{locale}.html", section, locale)
        for slug, record in current.items():
            target = merged.setdefault(slug, {"nameLocales": {}, "imageUrl": "", "images": []})
            target["nameLocales"].update(record.get("nameLocales", {}))
            if record.get("imageUrl"):
                target["imageUrl"] = record["imageUrl"]
            if record.get("images") and len(record["images"]) > len(target.get("images", [])):
                target["images"] = record["images"]
    return merged


def attach_simple(section, source):
    by_locale = {locale: defaultdict(list) for locale in ("en", "de")}
    for record in source.values():
        if not record.get("imageUrl"):
            continue
        for locale in ("en", "de"):
            display_name = record.get("nameLocales", {}).get(locale)
            if display_name:
                by_locale[locale][norm(display_name)].append(record["imageUrl"])
    counts = {}
    for locale in ("en", "de"):
        path = Path(f"data/{locale}/{section}.json")
        rows = json.loads(path.read_text(encoding="utf-8"))
        matched = 0
        for row in rows:
            candidates = by_locale[locale].get(norm(row.get("name", "")), [])
            unique = list(dict.fromkeys(candidates))
            if len(unique) == 1:
                row["imageUrl"] = unique[0]
                matched += 1
            else:
                row.pop("imageUrl", None)
        path.write_text(
            json.dumps(rows, ensure_ascii=False, separators=(",", ":")) + "\n",
            encoding="utf-8",
        )
        counts[locale] = {"matched": matched, "total": len(rows)}
    return counts


def attach_armor(source):
    by_name = defaultdict(list)
    for record in source.values():
        if not record.get("images"):
            continue
        for locale in ("en", "de"):
            name = record.get("nameLocales", {}).get(locale, "")
            if name:
                by_name[norm(name)].append(record)
    counts = {}
    for locale in ("en", "de"):
        path = Path(f"data/{locale}/armor.json")
        rows = json.loads(path.read_text(encoding="utf-8"))
        matched = 0
        for armor in rows:
            set_name = armor.get("armorSet", {}).get("name", "")
            candidates = by_name.get(norm(set_name), [])
            candidates = candidates if len(candidates) == 1 else []
            if candidates:
                images = candidates[0].get("images", [])
                slot = KINDS.get(armor.get("kind"))
                if slot is not None and slot < len(images):
                    armor["imageUrl"] = images[slot]
                    matched += 1
                    continue
            armor.pop("imageUrl", None)
        path.write_text(
            json.dumps(rows, ensure_ascii=False, separators=(",", ":")) + "\n",
            encoding="utf-8",
        )
        counts[locale] = {"matched": matched, "total": len(rows)}
    return counts


def normalise_wiki_title(value):
    value = str(value or "").lower()
    value = re.sub(r"^file:mhwilds-", "", value)
    value = re.sub(r"\s+icon\.(webp|png|jpg|jpeg|gif)$", "", value)
    return re.sub(r"[^a-z0-9]", "", value)


def wiki_api(params):
    endpoint = "https://monsterhunterwiki.org/api.php?" + urlencode(params)
    request = Request(
        endpoint,
        headers={"User-Agent": "WildsHunterHub/1.0 (fan database image attribution)"},
    )
    with urlopen(request, timeout=30) as response:
        return json.loads(response.read().decode("utf-8"))


def fetch_wiki_monster_icons():
    members = []
    continuation = None
    while True:
        params = {
            "action": "query",
            "list": "categorymembers",
            "cmtitle": "Category:MHWilds_Monster_Icons",
            "format": "json",
            "cmlimit": "500",
            "cmnamespace": "6",
        }
        if continuation:
            params["cmcontinue"] = continuation
        payload = wiki_api(params)
        members.extend(payload.get("query", {}).get("categorymembers", []))
        continuation = payload.get("continue", {}).get("cmcontinue")
        if not continuation:
            break

    by_name = {}
    titles = []
    for member in members:
        title = member.get("title", "")
        key = normalise_wiki_title(title)
        if key:
            by_name[key] = title
            titles.append(title)

    infos = {}
    for offset in range(0, len(titles), 50):
        batch = titles[offset:offset + 50]
        payload = wiki_api({
            "action": "query",
            "prop": "imageinfo",
            "iiprop": "url",
            "titles": "|".join(batch),
            "format": "json",
        })
        for page in payload.get("query", {}).get("pages", {}).values():
            imageinfo = page.get("imageinfo") or []
            if imageinfo and page.get("title"):
                infos[page["title"]] = imageinfo[0].get("url", "")

    matched = {}
    english_rows = json.loads(Path("data/en/monsters.json").read_text(encoding="utf-8"))
    for monster in english_rows:
        key = normalise_wiki_title(monster.get("name", ""))
        title = by_name.get(key)
        image = infos.get(title, "") if title else ""
        if image:
            matched[str(monster.get("id"))] = {
                "imageUrl": image,
                "sourcePage": "https://monsterhunterwiki.org/wiki/" + title.replace(" ", "_"),
                "license": "CC-BY-SA-4.0",
            }

    if len(matched) < 20:
        raise RuntimeError(f"Only {len(matched)} monster icons matched from Monster Hunter Wiki")
    by_locale = {}
    for locale in ("en", "de"):
        path = Path(f"data/{locale}/monsters.json")
        rows = json.loads(path.read_text(encoding="utf-8"))
        count = 0
        for monster in rows:
            asset = matched.get(str(monster.get("id")))
            if asset:
                monster["imageUrl"] = asset["imageUrl"]
                monster["imageSourceUrl"] = asset["sourcePage"]
                monster["imageLicense"] = asset["license"]
                count += 1
            else:
                monster.pop("imageUrl", None)
                monster.pop("imageSourceUrl", None)
                monster.pop("imageLicense", None)
        path.write_text(
            json.dumps(rows, ensure_ascii=False, separators=(",", ":")) + "\n",
            encoding="utf-8",
        )
        by_locale[locale] = {"matched": count, "total": len(rows)}
    return {
        "source": "Monster Hunter Wiki",
        "category": "MHWilds_Monster_Icons",
        "license": "CC-BY-SA-4.0",
        "matched": len(matched),
        "locales": by_locale,
    }


def main():
    items = merge_locales("items")
    armor = merge_locales("armor-series")
    report = {
        "source": "Kiranico Monster Hunter Wilds catalog list pages",
        "items": attach_simple("items", items),
        "armor": attach_armor(armor),
        "monsters": fetch_wiki_monster_icons(),
        "catalogRecords": {
            "items": len(items),
            "armorSeries": len(armor),
        },
        "attribution": {
            "monsterImages": "Monster Hunter Wiki, CC BY-SA 4.0",
            "itemAndArmorImages": "Kiranico; see source website terms",
        },
    }
    Path("data/catalog-images-metadata.json").write_text(
        json.dumps(report, ensure_ascii=False, indent=2) + "\n",
        encoding="utf-8",
    )
    print(json.dumps(report, ensure_ascii=False, indent=2))


if __name__ == "__main__":
    main()

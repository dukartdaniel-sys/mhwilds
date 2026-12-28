#!/usr/bin/env python3
"""Attach Kiranico item/armor thumbnails and licensed Wilds monster portraits."""
import json
import re
import unicodedata
from collections import defaultdict
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import urlparse, quote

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
    """Extract actual catalog thumbnails, including anchors spanning table rows."""
    def __init__(self, section, locale):
        super().__init__(convert_charrefs=True)
        self.section = section
        self.locale = locale
        self.records = {}
        self.anchor = None
        self.current_slug = None

    def record(self, slug):
        return self.records.setdefault(slug, {"nameLocales": {}, "imageUrl": "", "images": []})

    def add_armor_image(self, value):
        if self.section != "armor-series" or not self.current_slug:
            return
        src = image_url(value)
        if not src:
            return
        images = self.record(self.current_slug)["images"]
        if src not in images:
            images.append(src)

    def handle_starttag(self, tag, attrs):
        attrs = dict(attrs)
        if tag == "a":
            href = attrs.get("href", "")
            match = re.search(r"/data/" + re.escape(self.section) + r"/([a-z0-9-]+)(?:$|[?#])", href)
            if match:
                slug = match.group(1)
                self.record(slug)
                self.anchor = {"slug": slug, "text": []}
                if self.section == "armor-series":
                    self.current_slug = slug
            elif self.section == "armor-series" and ("/tex_thumbnail/" in href or re.search(r"\.(?:webp|png|jpe?g)(?:$|[?#])", href, re.I)):
                self.add_armor_image(href)
        if tag in ("img", "image"):
            src = attrs.get("src") or attrs.get("data-src") or attrs.get("data-lazy-src") or first_srcset(attrs.get("srcset"))
            if self.section == "armor-series":
                self.add_armor_image(src)
            else:
                src = image_url(src)
                if src and self.anchor:
                    rec = self.record(self.anchor["slug"])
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


SLOT_ICON_FILES = {
    "head": "MHWilds-Helmet Icon Rare 1.png",
    "chest": "MHWilds-Chestplate Icon Rare 1.png",
    "arms": "MHWilds-Armguards Icon Rare 1.png",
    "waist": "MHWilds-Waist Icon Rare 1.png",
    "legs": "MHWilds-Leggings Icon Rare 1.png",
}
TALISMAN_ICON_FILE = "MHWilds-Talisman Icon Rare 1.png"


def wiki_file_url(filename):
    return "https://monsterhunterwiki.org/wiki/Special:Redirect/file/" + quote(
        str(filename).replace(" ", "_")
    )


def armor_set_key(value):
    # Keep Greek armor variants distinct; norm() strips Greek letters otherwise.
    value = str(value or "")
    for symbol, word in (("α", " alpha"), ("β", " beta"), ("γ", " gamma")):
        value = value.replace(symbol, word).replace(symbol.upper(), word)
    return re.sub(r"\s+set$", "", norm(value)).strip()


def attach_armor(source):
    by_name = {locale: defaultdict(list) for locale in ("en", "de")}
    for record in source.values():
        if not record.get("images"):
            continue
        for locale in ("en", "de"):
            display_name = record.get("nameLocales", {}).get(locale, "")
            if display_name:
                by_name[locale][armor_set_key(display_name)].append(record)
    counts = {}
    for locale in ("en", "de"):
        path = Path(f"data/{locale}/armor.json")
        rows = json.loads(path.read_text(encoding="utf-8"))
        matched = 0
        fallback = 0
        for armor in rows:
            armor.pop("imageIsSlotIcon", None)
            armor.pop("imageIsSetArtwork", None)
            armor.pop("imageSourceUrl", None)
            armor.pop("imageLicense", None)
            set_name = armor.get("armorSet", {}).get("name", "")
            candidates = by_name[locale].get(armor_set_key(set_name), [])
            candidates = candidates if len(candidates) == 1 else []
            image = ""
            images = candidates[0].get("images", []) if candidates else []
            slot = KINDS.get(armor.get("kind"))
            if slot is not None and slot < len(images):
                image = images[slot]
                armor["imageSourceUrl"] = "https://mhwilds.kiranico.com/data/armor-series"
                matched += 1
            elif images:
                # Some set pages publish fewer than five cutouts. Reuse the
                # actual set render before falling back to a generic slot icon.
                image = images[0]
                armor["imageSourceUrl"] = "https://mhwilds.kiranico.com/data/armor-series"
                armor["imageIsSetArtwork"] = True
                fallback += 1
            if image:
                armor["imageUrl"] = image
            else:
                slot_icon = SLOT_ICON_FILES.get(armor.get("kind"))
                if slot_icon:
                    armor["imageUrl"] = wiki_file_url(slot_icon)
                    armor["imageSourceUrl"] = "https://monsterhunterwiki.org/wiki/MHWilds/Armor"
                    armor["imageLicense"] = "CC-BY-SA-4.0"
                    armor["imageIsSlotIcon"] = True
                    fallback += 1
                else:
                    armor.pop("imageUrl", None)
        path.write_text(
            json.dumps(rows, ensure_ascii=False, separators=(",", ":")) + "\n",
            encoding="utf-8",
        )
        counts[locale] = {
            "individualImages": matched,
            "fallbackImages": fallback,
            "total": len(rows),
        }
    return counts


def attach_armor_sets(source):
    by_name = {locale: defaultdict(list) for locale in ("en", "de")}
    for record in source.values():
        if not record.get("images"):
            continue
        for locale in ("en", "de"):
            set_name = record.get("nameLocales", {}).get(locale, "")
            if set_name:
                by_name[locale][armor_set_key(set_name)].append(record)
    counts = {}
    for locale in ("en", "de"):
        path = Path(f"data/{locale}/armor-sets.json")
        rows = json.loads(path.read_text(encoding="utf-8"))
        armor_rows = json.loads(Path(f"data/{locale}/armor.json").read_text(encoding="utf-8"))
        matched = 0
        fallback = 0
        for armor_set in rows:
            armor_set.pop("pieceImageUrls", None)
            candidates = by_name[locale].get(armor_set_key(armor_set.get("name", "")), [])
            candidates = candidates if len(candidates) == 1 else []
            if candidates:
                images = candidates[0].get("images", [])
                if images:
                    armor_set["imageUrl"] = images[0]
                    armor_set["pieceImageUrls"] = images[:5]
                    armor_set["imageSourceUrl"] = "https://mhwilds.kiranico.com/data/armor-series"
                    matched += 1
            if not armor_set.get("imageUrl"):
                set_key = armor_set_key(armor_set.get("name", ""))
                piece = next(
                    (
                        row for row in armor_rows
                        if armor_set_key(row.get("armorSet", {}).get("name", "")) == set_key
                    ),
                    None,
                )
                if piece and piece.get("imageUrl"):
                    armor_set["imageUrl"] = piece["imageUrl"]
                    armor_set["imageSourceUrl"] = piece.get("imageSourceUrl", "")
                    if piece.get("imageLicense"):
                        armor_set["imageLicense"] = piece["imageLicense"]
                    if piece.get("imageIsSlotIcon"):
                        armor_set["imageIsSlotIcon"] = True
                    fallback += 1
            if not armor_set.get("imageUrl"):
                armor_set["imageUrl"] = wiki_file_url(SLOT_ICON_FILES["chest"])
                armor_set["imageSourceUrl"] = "https://monsterhunterwiki.org/wiki/MHWilds/Armor"
                armor_set["imageLicense"] = "CC-BY-SA-4.0"
                armor_set["imageIsSlotIcon"] = True
                fallback += 1
        path.write_text(
            json.dumps(rows, ensure_ascii=False, separators=(",", ":")) + "\n",
            encoding="utf-8",
        )
        counts[locale] = {
            "individualImages": matched,
            "fallbackImages": fallback,
            "total": len(rows),
        }
    return counts


def attach_charms():
    """Use the game UI talisman icon; Wilds does not provide unique renders per charm."""
    image = wiki_file_url(TALISMAN_ICON_FILE)
    totals = {}
    for locale in ("en", "de"):
        path = Path(f"data/{locale}/charms.json")
        rows = json.loads(path.read_text(encoding="utf-8"))
        for charm in rows:
            charm["imageUrl"] = image
            charm["imageSourceUrl"] = "https://monsterhunterwiki.org/wiki/MHWilds/Talismans"
            charm["imageLicense"] = "CC-BY-SA-4.0"
        path.write_text(
            json.dumps(rows, ensure_ascii=False, separators=(",", ":")) + "\n",
            encoding="utf-8",
        )
        totals[locale] = {"matched": len(rows), "total": len(rows)}
    return {
        "source": "Monster Hunter Wiki in-game Talisman equipment icon",
        "license": "CC-BY-SA-4.0",
        "locales": totals,
    }


WIKI_ICON_FILES = [
    "MHWA-Ajarakan Icon.webp", "MHWA-Alpha Doshaguma Icon.webp",
    "MHWA-Arkveld Icon.webp", "MHWA-Balahara Icon.webp",
    "MHWA-Baunos Icon.webp", "MHWA-Blango Icon.webp",
    "MHWA-Blangonga Icon.webp", "MHWA-Bulaqchi Icon.webp",
    "MHWA-Ceratonoth Female Icon.png", "MHWA-Ceratonoth Icon.webp",
    "MHWA-Chatacabra Icon.webp", "MHWA-Comaqchi Icon.webp",
    "MHWA-Conga Icon.webp", "MHWA-Congalala Icon.webp",
    "MHWA-Dalthydon Icon.webp", "MHWA-Doshaguma Icon.webp",
    "MHWA-Gajios Icon.webp", "MHWA-Gelidron Icon.webp",
    "MHWA-Gogmazios Icon.webp", "MHWA-Gore Magala Icon.webp",
    "MHWA-Gravios Icon.webp", "MHWA-Guardian Arkveld Icon.webp",
    "MHWA-Guardian Doshaguma Icon.webp", "MHWA-Guardian Ebony Odogaron Icon.webp",
    "MHWA-Guardian Fulgur Anjanath Icon.webp", "MHWA-Guardian Rathalos Icon.webp",
    "MHWA-Guardian Seikret Icon.webp", "MHWA-Gypceros Icon.webp",
    "MHWA-Harpios Icon.webp", "MHWA-Hirabami Icon.webp",
    "MHWA-Jin Dahaad Icon.webp", "MHWA-Kranodath Icon.webp",
    "MHWA-Lagiacrus Icon.webp", "MHWA-Lala Barina Icon.webp",
    "MHWA-Mizutsune Icon.webp", "MHWA-Nerscylla Hatchling Icon.webp",
    "MHWA-Nerscylla Icon.webp", "MHWA-Nu Udra Icon.webp",
    "MHWA-Omega Micros Icon.webp", "MHWA-Omega Planetes Icon.webp",
    "MHWA-Piragill Icon.webp", "MHWA-Porkeplume Icon.webp",
    "MHWA-Quematrice Icon.webp", "MHWA-Question Mark Icon.png",
    "MHWA-Rafma Icon.webp", "MHWA-Rathalos Icon.webp",
    "MHWA-Rathian Icon.webp", "MHWA-Rey Dau Icon.webp",
    "MHWA-Rompopolo Icon.webp", "MHWA-Seregios Icon.webp",
    "MHWA-Talioth Icon.webp", "MHWA-Uth Duna Icon.webp",
    "MHWA-Vespoid Icon.webp", "MHWA-Xu Wu Icon.webp",
    "MHWA-Yian Kut-Ku Icon.webp", "MHWA-Zoh Shia Icon.webp",
]


def normalise_wiki_title(value):
    value = str(value or "").lower().replace("_", " ")
    value = re.sub(r"^file:", "", value)
    value = re.sub(r"^mhwa-", "", value)
    value = re.sub(r"\s+icon\.(webp|png|jpg|jpeg|gif)$", "", value)
    return re.sub(r"[^a-z0-9]", "", value)


def fetch_wiki_monster_icons():
    by_name = {}
    for filename in WIKI_ICON_FILES:
        key = normalise_wiki_title(filename)
        if key:
            by_name[key] = filename

    aliases = {
        "ceratonothmale": "ceratonoth",
        "dalthydonlivestock": "dalthydon",
    }
    matched = {}
    english_rows = json.loads(Path("data/en/monsters.json").read_text(encoding="utf-8"))
    for monster in english_rows:
        key = normalise_wiki_title(monster.get("name", ""))
        key = aliases.get(key, key)
        filename = by_name.get(key)
        if not filename:
            continue
        encoded = quote(filename)
        matched[str(monster.get("id"))] = {
            "imageUrl": "https://monsterhunterwiki.org/wiki/Special:Redirect/file/" + encoded,
            "sourcePage": "https://monsterhunterwiki.org/wiki/File:" + quote(filename.replace(" ", "_")),
            "license": "CC-BY-SA-4.0",
        }

    if len(matched) < 20:
        raise RuntimeError(f"Only {len(matched)} monster icons matched from the published Wiki file list")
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
        "armorSets": attach_armor_sets(armor),
        "charms": attach_charms(),
        "monsters": fetch_wiki_monster_icons(),
        "catalogRecords": {
            "items": len(items),
            "armorSeries": len(armor),
        },
        "attribution": {
            "monsterImages": "Monster Hunter Wiki, CC BY-SA 4.0",
            "itemImages": "Kiranico; see source website terms",
            "individualArmorImages": "Kiranico; see source website terms",
            "armorSlotAndTalismanIcons": "Monster Hunter Wiki, CC BY-SA 4.0",
        },
    }
    Path("data/catalog-images-metadata.json").write_text(
        json.dumps(report, ensure_ascii=False, indent=2) + "\n",
        encoding="utf-8",
    )
    print(json.dumps(report, ensure_ascii=False, indent=2))


if __name__ == "__main__":
    main()

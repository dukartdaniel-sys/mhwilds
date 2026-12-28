# Wilds Hunter Hub

A non-commercial Monster Hunter Wilds fan database and loadout planner, published with GitHub Pages.

## Included

- All 14 weapon classes and the weapon database, with attack, affinity, elements/status, slots, weapon-specific features, trees, and crafting costs where the source provides them.
- Armor pieces and sets, set/group bonuses, skills, decorations, and charms.
- Large and small monsters, weaknesses, parts/hitzones, wounds, and reward conditions.
- Items/materials, crafting recipes, missions, locations, and a regional gathering reference.
- German and English interface data.
- Browser-local saved builds and shareable build links.
- Weapon upgrade-path viewer and armor progression tracker, with locally saved unlocked/crafted marks.

## Data and image sources

- Main game data: [MHDB Wilds API](https://docs.wilds.mhdb.io/), downloaded daily and on each deployment.
- Individual weapon thumbnails: the image URLs are read directly from the embedded weapon-list data on [Kiranico's Monster Hunter Wilds database](https://mhwilds.kiranico.com/de/data/weapons). The build matches the real image URLs to MHDB weapon records by weapon name and weapon class. It does not construct thumbnail filenames. Weapons without an individual Kiranico render receive the matching in-game weapon-type icon from Monster Hunter Wiki (CC BY-SA 4.0).
- Item and individual armor thumbnails: matched from the localized Kiranico catalogs.
- Armor pieces without an individual render first use an available Kiranico armor-set render; only if no set render exists do they use the corresponding Monster Hunter Wilds in-game equipment-slot icon (helmet, chestplate, armguards, waist, or leggings), from Monster Hunter Wiki under CC BY-SA 4.0.
- Talismans use the shared Monster Hunter Wilds in-game Talisman equipment icon from Monster Hunter Wiki under CC BY-SA 4.0. Wilds uses one equipment-type icon rather than a unique render for every charm name.
- Monster portraits: matched from Monster Hunter Wiki's Wilds monster icon category, with per-record source links and CC BY-SA 4.0 attribution.
- Resource areas: regional gathering-area references are compiled from the linked gathering guides; they are not exact GPS/game-map coordinates.

The image-matching step reports how many weapons received a real thumbnail. If the Kiranico page changes or too few images can be matched, the build fails rather than silently publishing guessed image paths. Weapons without an available upstream image keep the original class illustration.

Kiranico item and individual armor artwork remains subject to Kiranico's terms. Armor-slot and Talisman icons, as well as monster icon images, are attributed to Monster Hunter Wiki under CC BY-SA 4.0; generated records store source and license metadata. These are game-derived fan-wiki images, not Capcom-hosted CDN assets.

The progression view uses the real weapon-tree references (`previous`, `branches`, `row`, `column`), armor rank, rarity and crafting materials. The source does not provide an exact Hunter Rank unlock threshold for every weapon or armor set; the tracker therefore does not invent one. Player progress marks are manual and browser-local.

The documented MHDB API currently leaves Ailments and Motion Values unpopulated. Missing values are shown as unavailable rather than estimated. Kiranico's image usage terms are separate from this project's MIT-licensed original code; image availability does not imply a general reuse license.

Unofficial fan-made reference, not affiliated with or endorsed by Capcom. All game names and game-related assets remain the property of their respective rights holders.

# Infinite Unicode Safari V4

Explore seven biomes, collect 18 species and complete ten quests in a single offline browser game.

**[Download the game](https://github.com/kai9987kai/Infinite-scroll/raw/refs/heads/main/index.html)** and open the saved HTML file in a modern browser. It needs no installation or network connection.

[Main.html](Main.html) keeps the original game address working. [index.html](index.html) is the default entry point for static hosting. Both files contain the same V4 game. You can still [open the original V3 source](legacy/InfiniteUnicodeSafariV3.html).

## Your first trip

1. Tap or click the fox on the trail. Catch four more animals to complete First Finds.
2. Choose **Journal → Animals**. Search for a species, open its entry and choose **Track nearest**. Unseen species appear in silhouette.
3. Follow the arrow or choose **Glide** on the tracker. Guided travel stops at the animal. Select it to collect the sighting. Drag or press a direction key to take control.
4. Use **Map → Nearby** to find a chest, portal or balloon. Pin the current location before going through a portal.
5. Try the **Daily trio** tab. A fresh sighting of each target earns one 75 XP bonus per local calendar day.

The main Glide button starts free exploration. The tracker has a separate point-to-point Glide button. Photo mode pauses both. You can change speed, turn off animation or hide names in Settings.

| Control | Action |
| --- | --- |
| Drag, swipe, wheel, WASD or arrows | Explore in two dimensions |
| Shift + movement keys | Travel faster |
| Shift + vertical wheel | Move horizontally |
| Click, tap or Enter on a focused control | Collect an animal or activate an object |
| 1 | Scan for nearby rare and legendary animals |
| 2 or J | Open the journal, quests, daily challenge and statistics |
| 3 or M | Map, visited biomes and 12 saved pins |
| 4 or Space | Toggle free glide, or stop a guided trip |
| 5 or P | Enter or exit photo mode |
| 6 | Field pack, Classic and Unicode modes, camp, party and saves |
| G | Start or stop gliding towards a tracked target |
| Pinch, +, − or 0 | Zoom in, out or reset magnification |
| H or tap the field in photo mode | Hide or show photo controls |
| Space in photo mode | Download a PNG |
| Escape | Close a panel, exit photo mode or dismiss tracking |
| ? | Help |

The photo exporter recomposes the field at up to 2× the display dimensions, with a 4096-pixel limit on the longer side. It excludes the HUD, labels, transient particles, highlights and motion offsets. The screen can differ slightly from the exported frame.

## What carries forward

- V3's 18 animals, rarity rolls, XP values, level formula, seven biome bands, all four object types and first six quests retain their underlying IDs and rules. Four more quests extend the campaign to ten. Quests pay once, in sequence.
- **Pack → Unicode style** restores emoji animals, stretching legs and gems. **Pack → Classic mode** brings back horses only. **Settings → V3 sky** switches from pixel scenery to the gradient, grid and shifting light. The unchanged uploaded game is also included in `legacy/InfiniteUnicodeSafariV3.html`.
- The camera now moves in both axes without a giant browser scroll area. A catch is identified by its original cell key. V4 centres the view on the camera and staggers sightings, with a hand-arranged clearing at camp. The same key may appear at a different screen position. Biome changes follow camera height.
- Camp keeps your steps. Warps, balloon lifts, fast travel and zoom give no walking credit. Opening a chest twice gives no second reward. A classic horse and a normal animal in the same cell still share one catch.
- The live map shows actual nearby uncollected sightings. The tracker searches within 72 cells in each direction for an eligible sighting. Map dots show location and rarity. Terrain colours reflect the current biome.

## Progress and backups

The game autosaves in the browser. When the V4 slot is empty and a V3 save is accessible on the same origin, the game copies that journey on first launch. The V3 slot remains untouched. V3 tracks discovered species and cells but lacks per-species history, so individual counts and last-sighting records start in V4.

| Version | Browser storage key |
| --- | --- |
| V3 | `infiniteUnicodeSafariV3Save` |
| V4 | `infiniteUnicodeSafariV4Save` |

Browsers may isolate separate local files, profiles, private windows and hosted sites. Keep **Pack → Export** backups before moving the game, clearing site data or changing browsers. **Pack → Import** accepts a valid V3 or V4 JSON file up to 32 MB and asks before replacing the current journey. Use a single active game tab for one save slot.

If you have a V3 game in another browser location, open it in the original profile. In the browser developer tools, open Application or Storage, then Local Storage. Copy only the value of the V3 key in the table into a plain UTF-8 file called `safari-v3.json`. In V4 choose **Pack → Import** and review the totals before restoring. An unreadable existing save pauses automatic writes until a successful import or confirmed reset. If storage is disabled or full, the game can still export the current session.

## Source layout

| File | Responsibility |
| --- | --- |
| `src/index.html`, `src/style.css` | Responsive HUD, dialog, typography and animations |
| `src/data.js` | Original generator, species, biomes, rewards and quest definitions |
| `src/terrain.js` | Seeded landscape, tile drawing and bounded cache |
| `src/animals.js`, `src/props.js` | Original pixel drawings generated on canvas and cached |
| `src/game.js` | State, save validation, migration, placements, quests, searches and rewards |
| `src/display.js` | Visible buttons, scenery, radar, effects and accessible labels |
| `src/panels.js` | Journal, atlas, pack, settings and confirmations |
| `src/controls.js` | Keyboard, pointer input, gliding, photo export and startup |
| `build.py` | Builds the same standalone game at both HTML entry points |
| `tests/test_safari.py` | Browser regression suite with an isolated loopback server |

The bundled fonts are Jersey 10 from Fontsource 5.3.1 and a Latin subset of Nunito Bold. Both are distributed under the SIL Open Font License. See `fonts/` and the licences embedded at the end of the HTML. Original game art is drawn from the bundled JavaScript. Unicode mode uses the device’s emoji font.

## Rebuild and test

Use Python 3.10 or newer. The build uses only the standard library. Run from the extracted project directory.

```sh
python build.py
```

Only the automated tests require Playwright and a browser. The first installation can require network access.

```sh
python -m pip install -r tests/requirements.txt
python -m playwright install chromium
python tests/test_safari.py -v
```

Set `CHROMIUM_PATH` to select a different Chromium executable or `SAFARI_HTML` to test another build. The suite runs with a fresh browser profile per test. Some checks set game state directly to reach distant cells or late-game conditions. The interaction tests exercise the actual buttons, inputs and downloads. See `tests/verified.txt` for the recorded environment and run.

For a quick manual check, open the built file offline, collect the fox, reload, scan, visit a different biome and return to camp. Check the step counter, export a PNG, then export and restore a journey. Try a narrow screen and keyboard-only input.


## Project information

See the [licence](LICENSE), [code of conduct](CODE_OF_CONDUCT.md) and [security policy](SECURITY.md). The bundled fonts have their own licences in [fonts](fonts/).

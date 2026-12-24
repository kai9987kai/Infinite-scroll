"""Run with python tests/test_safari.py -v after installing Playwright and Chromium.

SAFARI_HTML selects another build. CHROMIUM_PATH selects a browser executable.
These are white-box game regression tests. Each case gets a clean browser profile.
"""
import json
import os
import shutil
import threading
import unittest
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

from playwright.sync_api import sync_playwright


BUILD = Path(os.environ.get("SAFARI_HTML", Path(__file__).resolve().parents[1] / "index.html"))
OLD_KEY = "infiniteUnicodeSafariV3Save"
KEY = "infiniteUnicodeSafariV4Save"

# Captured from the original V3 generator. One reference cell per species.
ANIMALS = [
    (-1, 0, "Horse", 8), (1, -1, "Giraffe", 8), (1, 0, "Elephant", 8),
    (1, 1, "Llama", 8), (-1, 1, "Cat", 8), (0, -1, "Dog", 8),
    (-3, -2, "Fox", 22), (-2, 0, "Frog", 8), (1, 5, "Panda", 22),
    (0, 0, "Penguin", 8), (5, -4, "Unicorn", 60), (-5, 3, "Dragon", 60),
    (4, 3, "Dino", 22), (2, -1, "Kangaroo", 8), (7, 4, "Sloth", 22),
    (0, 1, "Otter", 22), (5, 1, "Leopard", 22), (-9, 8, "Octopus", 60),
]
OBJECTS = {"chest": (0, -3), "sign": (-3, -1), "portal": (-5, -1), "balloon": (3, -7)}

V3_SAVE = {
    "version": 3,
    "virtualX": -100_000, "virtualY": 0, "scrollX": 100_420, "scrollY": 99_400,
    "totalDistance": 99.25, "xp": 90, "questIndex": 0, "rareFound": 1,
    "portalsUsed": 1, "autoGlide": False, "classicMode": False,
    "collected": ["0,0", "0,1"], "discoveredAnimals": ["Penguin", "Otter"],
    "discoveredBiomes": ["meadow", "jungle"], "openedObjects": ["obj:0,-3", "obj:-5,-1"],
    "savedAt": "2026-01-01T00:00:00.000Z",
}


class Handler(BaseHTTPRequestHandler):
    """Only expose the game and an empty same-origin page for seeding old saves."""
    def do_GET(self):
        if self.path not in ("/", "/empty"):
            self.send_error(404)
            return
        content = self.server.game if self.path == "/" else b"<!doctype html>"
        self.send_response(200)
        self.send_header("Content-Type", "text/html; charset=utf-8")
        self.send_header("Content-Length", str(len(content)))
        self.send_header("Cache-Control", "no-store")
        self.end_headers()
        self.wfile.write(content)

    def log_message(self, *args):
        pass


class Safari(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        game = BUILD.read_bytes()
        server = ThreadingHTTPServer(("127.0.0.1", 0), Handler)
        server.game = game
        cls.addClassCleanup(server.server_close)
        worker = threading.Thread(target=server.serve_forever, daemon=True)
        worker.start()
        cls.addClassCleanup(worker.join)
        cls.addClassCleanup(server.shutdown)
        cls.url = f"http://127.0.0.1:{server.server_port}"
        pw = sync_playwright().start()
        cls.addClassCleanup(pw.stop)
        exe = os.environ.get("CHROMIUM_PATH")
        if not exe and not Path(pw.chromium.executable_path).exists():
            exe = (shutil.which("chromium") or shutil.which("chromium-browser")
                   or shutil.which("google-chrome"))
        cls.browser = pw.chromium.launch(headless=True, executable_path=exe)
        cls.addClassCleanup(cls.browser.close)

    def setUp(self):
        self.page = self.browser.new_page(viewport={"width": 1440, "height": 900})
        self.addCleanup(self.page.close)
        self.page.set_default_timeout(5000)
        self.errors = []
        self.page.on("pageerror", lambda err: self.errors.append(str(err)))
        self.js = self.page.evaluate

    def tearDown(self):
        self.assertEqual(self.errors, [], "Uncaught browser errors")

    def start(self, storage=None):
        if storage:
            self.page.goto(self.url + "/empty")
            self.js("entries => entries.forEach(([k,v]) => localStorage.setItem(k,v))",
                    list(storage.items()))
        self.page.goto(self.url)
        self.page.wait_for_function("typeof tiles === 'object' && tiles.size > 0")

    def save(self):
        return self.js("key => { safeSave(true); return JSON.parse(localStorage.getItem(key)) }", KEY)

    def interact(self, x, y, obj=False):
        # Bind through the rendered button, so this checks the event wiring as well.
        self.js("""([x,y,obj]) => {
            const p = obj ? objectPos(x, y) : animalPos(x, y);
            jumpTo(p.x, p.y);
            render();
            const key = (obj ? 'obj:' : '') + x + ',' + y;
            const entry = (obj ? objects : tiles).get(key);
            if (!entry?.root.isConnected) throw Error('Missing button ' + key);
            entry.root.click();
            render();
        }""", [x, y, obj])

    def test_v3_species_and_objects(self):
        self.start()
        observed = self.js("""rows => rows.map(([x,y]) => {
            const a = pickAnimal(x,y);
            return [a.name, a.xp, a.rarity];
        })""", ANIMALS)
        rarities = {8: "common", 22: "rare", 60: "legendary"}
        self.assertEqual(observed, [[n, xp, rarities[xp]] for _, _, n, xp in ANIMALS])
        self.assertEqual(self.js("rows => rows.map(([x,y]) => getObjectType(x,y))",
                                 list(OBJECTS.values())), list(OBJECTS))

    def test_v3_biome_bands_and_level_boundaries(self):
        self.start()
        self.assertEqual(self.js("[CELL_W, CELL_H]"), [270, 230])
        bands = self.js("[-1,0,1379,1380,2760,4140,5520,6900,8280,9660].map(y=>pickBiome(y).id)")
        self.assertEqual(bands, ["jungle", "meadow", "meadow", "candy", "ocean", "space",
                                 "snow", "volcano", "jungle", "meadow"])
        self.assertEqual(self.js("[0,44,45,179,180,404,405].map(levelFromXp)"),
                         [1, 1, 2, 2, 3, 3, 4])

    def test_v3_quest_contract(self):
        self.start()
        self.assertEqual(self.js("QUESTS.slice(0,6).map(q=>[q.type,q.target,q.reward])"),
                         [["collect", 5, 40], ["distance", 1500, 50], ["rare", 2, 75],
                          ["biomes", 4, 80], ["portals", 2, 90], ["collect", 25, 150]])

    def test_collection_rewards_and_duplicate_after_reload(self):
        self.start()
        self.interact(0, 0)
        self.interact(0, 0)
        self.assertEqual(self.js("[xp, collected.size, discoveredAnimals.size]"), [8, 1, 1])
        self.interact(0, 1)
        self.interact(-5, 3)
        self.assertEqual(self.js("[xp, rareFound, collected.size]"), [90, 2, 3])
        self.interact(1, 0)
        self.interact(-1, -1)  # Two separate Elephant cells count, one species.
        self.assertEqual(self.js("[xp, questIndex, collected.size, discoveredAnimals.size]"),
                         [146, 1, 5, 4])
        self.save()
        self.page.reload()
        self.interact(-5, 3)
        self.assertEqual(self.js("[xp, rareFound, questIndex, collected.size]"), [146, 2, 1, 5])

    def test_v3_migration_preserves_origin_and_v4_takes_priority(self):
        original = json.dumps(V3_SAVE)
        self.start({OLD_KEY: original})
        self.assertEqual(self.js("getWorldPosition()"), {"x": -99_580, "y": -600})
        state = self.save()
        self.assertEqual(state["version"], 4)
        for key in ("totalDistance", "xp", "questIndex", "rareFound", "portalsUsed",
                    "autoGlide", "classicMode"):
            self.assertEqual(state[key], V3_SAVE[key], key)
        for key in ("collected", "discoveredAnimals", "discoveredBiomes", "openedObjects"):
            self.assertCountEqual(state[key], V3_SAVE[key], key)
        self.js("addXp(10); jumpTo(480, 820); render(); safeSave(true)")
        self.page.reload()
        self.assertEqual(self.js("[xp, getWorldPosition(), totalDistance]"),
                         [100, {"x": 480, "y": 820}, 99.25])
        self.assertEqual(self.js("key => localStorage.getItem(key)", OLD_KEY), original)

    def test_world_object_actions(self):
        self.start()
        self.interact(*OBJECTS["sign"], obj=True)
        self.assertEqual(self.js("xp"), 0)
        self.interact(*OBJECTS["chest"], obj=True)
        self.assertTrue(self.js("openedObjects.has('obj:0,-3')"))
        self.assertEqual(self.js("xp"), 35)
        self.save()
        self.page.reload()
        self.interact(*OBJECTS["chest"], obj=True)
        self.assertEqual(self.js("xp"), 35)
        self.interact(*OBJECTS["balloon"], obj=True)
        self.assertEqual(self.js("[xp,getWorldPosition().y]"), [47, (-7 - 8) * 230 + 98])
        self.interact(*OBJECTS["portal"], obj=True)
        self.assertEqual(self.js("[xp, portalsUsed, openedObjects.has('obj:-5,-1')]"),
                         [72, 1, True])
        self.assertNotEqual(self.js("getWorldPosition()"), {"x": -5 * 270 + 136, "y": -230 + 98})
        self.assertEqual(self.js("totalDistance"), 0, "Teleports must not earn steps")

    def test_scanner_and_classic(self):
        self.start()
        self.js("scannerPulse()")
        self.assertEqual(self.js("xp"), 3)
        self.js("toggleClassic(); render(); safeSave(true)")
        self.page.reload()
        self.assertTrue(self.js("classicMode"))
        self.assertEqual(self.js("pickAnimal(0,1).name"), "Horse")
        self.interact(0, 1)
        self.assertEqual(self.js("[xp, rareFound, [...discoveredAnimals]]"), [11, 0, ["Horse"]])
        self.js("toggleClassic(); render()")
        self.assertEqual(self.js("pickAnimal(0,1).name"), "Otter")

    def test_keyboard_glide_and_camp(self):
        self.start()
        self.page.keyboard.down("ArrowRight")
        try:
            self.page.wait_for_function("getWorldPosition().x > 50 && totalDistance > 0")
        finally:
            self.page.keyboard.up("ArrowRight")
        self.js("toggleAutoGlide()")
        self.page.wait_for_function("autoGlide && getWorldPosition().y > 15")
        previous = self.js("() => { toggleAutoGlide(); return totalDistance }")
        self.js("goHome(); render()")
        self.assertEqual(self.js("getWorldPosition()"), {"x": 0, "y": 0})
        self.assertAlmostEqual(self.js("totalDistance"), previous)

    def test_malformed_save_does_not_break_exploration(self):
        self.start({KEY: '{"version":4,'})
        self.interact(0, 0)
        self.assertTrue(self.js("collected.has('0,0') && xp === 8"))


    def test_search_track_catch_and_favourite(self):
        self.start()
        p = self.page
        p.locator('#pediaBtn').click()
        p.locator('#filter').select_option('Rare')
        p.locator('#search').fill('foX')
        self.assertEqual(p.locator('.entry').count(), 1)
        p.locator('.entry').click()
        p.locator('[data-do="fav:Fox"]').click()
        p.locator('[data-do="track:Fox"]').click()
        p.wait_for_selector('#track')
        self.assertEqual(self.js("goal.name"), "Fox")
        p.locator('.animal[aria-label^="Fox,"]').first.click()
        p.wait_for_selector('#track', state='hidden')
        self.assertEqual(self.js('[goal, collected.size, xp]'), [None, 1, 22])
        p.reload()
        self.assertEqual(self.js('[favourites.has("Fox"), records.Fox.count]'), [True, 1])

    def test_drag_does_not_collect_and_zoom_does_not_earn_steps(self):
        self.start()
        p = self.page
        box = p.locator('.animal[aria-label^="Fox,"]').first.bounding_box()
        p.mouse.move(box["x"]+box["width"]/2, box["y"]+box["height"]/2)
        p.mouse.down()
        p.mouse.move(box["x"]-170, box["y"]+12, steps=5)
        p.mouse.up()
        self.assertEqual(self.js("collected.size"), 0)
        self.assertGreater(self.js("world.x"), 140)
        steps = self.js("totalDistance")
        p.locator('#plus').click()
        p.wait_for_function("prefs.zoom===3")
        self.assertEqual(self.js("totalDistance"), steps)
        p.mouse.move(400,400)
        p.mouse.wheel(0, 250)
        p.wait_for_function("world.y>150")

    def test_map_pins_and_biome_travel(self):
        self.start()
        p = self.page
        self.js("jumpTo(100,1700);render()")
        p.locator('#miniMap').click()
        p.locator('[data-do="pin"]').click()
        self.assertEqual(self.js("pins"), [{"x":100,"y":1700}])
        p.keyboard.press('Escape')
        p.locator('#packBtn').click()
        p.locator('#homeBtn').click()
        self.assertEqual(self.js("world"), {"x":0,"y":0})
        p.locator('#mapBtn').click()
        p.locator('[data-do="pins"]').click()
        p.locator('[data-do="jump:0"]').click()
        self.assertEqual(self.js("world"), {"x":100,"y":1700})
        p.locator('#biomeBtn').click()
        self.assertTrue(p.locator('[data-do="biome:4"]').is_disabled())
        p.locator('[data-do="biome:0"]').click()
        self.assertEqual(self.js("[lastBiomeId, totalDistance]"), ['meadow',0])

    def test_photo_works_without_network(self):
        self.start()
        p = self.page
        p.context.set_offline(True)
        p.keyboard.press('p')
        self.assertFalse(p.locator('#hud').is_visible())
        p.locator('#hidePhoto').click()
        p.mouse.click(500,500)
        with p.expect_download() as dl:
            p.locator('#shutter').click()
        data = dl.value.path().read_bytes()
        self.assertEqual(data[:8], b'\x89PNG\r\n\x1a\n')
        self.assertEqual([int.from_bytes(data[i:i+4], 'big') for i in (16,20)], [2880,1800])
        p.keyboard.press('Escape')
        self.assertTrue(p.locator('#hud').is_visible())

    def test_export_reset_cancel_reset_and_import(self):
        self.start()
        p = self.page
        self.interact(0, 1)
        p.keyboard.press('6')
        with p.expect_download() as dl:
            p.locator('[data-do="export"]').click()
        backup = dl.value.path().read_bytes()
        self.assertEqual(json.loads(backup)['xp'],22)
        p.locator('#resetJourneyBtn').click()
        p.locator('[data-do="pack"]').click()
        self.assertEqual(self.js("xp"),22)
        p.locator('#resetJourneyBtn').click()
        p.locator('[data-do="confirmReset"]').click()
        self.assertEqual(self.js('[xp,discoveredBiomes.size,collected.size,questIndex]'), [0,1,0,0])
        p.keyboard.press('6')
        def load(blob):
            p.locator('#loadFile').set_input_files({"name":"test.json","mimeType":"application/json","buffer":blob})
        load(b'{"version":4,"xp":-2}')
        p.wait_for_function("document.querySelector('#saveStatus').textContent.includes('valid')")
        self.assertEqual(self.js("xp"),0)
        load(backup)
        p.locator('[data-do="restore"]').click()
        p.reload()
        self.assertEqual(self.js("[collected.size,xp,records.Otter.count]"),[1,22,1])

    def test_daily_trio_only_pays_once(self):
        self.start()
        picks=self.js("daily.targets.map(n=>nearest(a=>a.name===n).key)")
        expected=self.js("daily.targets.reduce((s,n)=>s+ANIMALS.find(a=>a.name===n).xp,75)")
        for key in picks:
            self.interact(*map(int,key.split(',')))
        self.assertEqual(self.js('[xp,dayWins,daily.done.length]'),[expected,1,3])
        self.page.reload()
        self.interact(*map(int,picks[0].split(',')))
        self.assertEqual(self.js('[xp,dayWins]'),[expected,1])

    def test_constrained_storage_and_motion(self):
        p=self.page
        p.emulate_media(reduced_motion='reduce')
        p.add_init_script("Object.defineProperty(window,'localStorage',{get(){throw Error('storage unavailable')}})")
        self.start()
        self.interact(0,0)
        self.assertEqual(self.js("[prefs.motion,safeSave(true),xp]"),[False,False,8])
        p.keyboard.press('6')
        p.locator('#saveBtn').click()
        self.assertIn('Export',p.locator('#saveStatus').inner_text())

    def test_touch_and_responsive_panels(self):
        p=self.browser.new_page(viewport={"width":390,"height":844},has_touch=True,is_mobile=True)
        self.addCleanup(p.close)
        p.on("pageerror", lambda err: self.errors.append(str(err)))
        p.set_default_timeout(5000)
        p.goto(self.url)
        p.locator('.animal[aria-label^="Fox,"]').first.tap()
        self.assertEqual(p.evaluate("collected.size"),1)
        for size in [(320,690),(390,844),(844,390)]:
            p.set_viewport_size(dict(zip(["width","height"],size)))
            for selector in ['#mapBtn','#pediaBtn','#packBtn','#optionsBtn']:
                p.locator(selector).tap()
                p.wait_for_selector('#panel[open]')
                self.assertTrue(p.evaluate("content.scrollWidth<=content.clientWidth+1"),(size,selector))
                p.locator('#closeBtn').tap()
        p.locator('#packBtn').tap()
        p.locator('#unicodeBtn').tap()
        p.wait_for_function("document.querySelector('.legs')?.textContent.length > 0")


    def test_camp_layout_has_clear_targets(self):
        self.start()
        stats=self.js("""()=>{
          const points=[];
          inView({x:0,y:0},1800,1500,(x,y,k,p)=>{if(k==="animal")points.push(p)});
          let min=Infinity;
          for(let i=0;i<points.length;i++)for(let j=0;j<i;j++){
            min=Math.min(min,Math.hypot(points[i].x-points[j].x,points[i].y-points[j].y))
          }
          return [points.length,min]
        }""")
        self.assertGreaterEqual(stats[0],100)
        self.assertGreater(stats[1],139)

    def test_unbounded_travel_and_recycled_nodes(self):
        self.start()
        stats = self.js("""()=>{
          let biggest=0;
          for(let i=0;i<12;i++){
            jumpTo(2000000+i*320,-2999999+i*80);render();
            biggest=Math.max(biggest,tiles.size);
            if(document.querySelectorAll('.animal').length!==tiles.size)throw Error('stale node')
          }
          return [biggest,totalDistance,world.x,world.y]
        }""")
        self.assertLess(stats[0],60)
        self.assertEqual(stats[1:],[0,2003520,-2999119])
        self.save()
        self.page.reload()
        self.assertEqual(self.js("world.x"),2003520)

    def test_all_quests_paid_once(self):
        self.start()
        self.js("""()=>{
          for(let i=0;i<25;i++)collected.add(i+',25');
          totalDistance=1501;rareFound=4;portalsUsed=3;chestCount=3;
          discoveredAnimals=new Set(ANIMALS.map(a=>a.name));
          discoveredBiomes=new Set(BIOMES.map(b=>b.id));
          updateQuest();updateQuest()
        }""")
        self.assertEqual(self.js('questIndex'),10)
        self.assertEqual(self.js('xp'),sum([40,50,75,80,90,150,90,160,200,400]))
        self.page.reload()
        self.assertEqual(self.js('xp'),1335)


    def test_guided_glide_stops_without_collecting(self):
        self.start()
        p=self.page
        p.locator('#scanBtn').click()
        p.locator('#follow').click()
        p.wait_for_function('!guiding && goal && Math.hypot(world.x-goal.x,world.y-goal.y)<0.01')
        self.assertEqual(self.js('[collected.size,xp,autoGlide]'),[0,3,False])
        self.assertAlmostEqual(self.js('totalDistance'), self.js('Math.hypot(goal.x,goal.y)/28'))
        p.keyboard.press('Escape')
        self.assertIsNone(self.js('goal'))
        p.keyboard.press('Space')
        p.wait_for_function('autoGlide')
        p.keyboard.press('Space')
        self.assertFalse(self.js('autoGlide'))

    def test_sky_party_and_saved_preferences(self):
        self.start()
        p=self.page
        p.locator('#optionsBtn').click()
        p.locator('[data-do="pref:sky"]').click()
        p.locator('#speed').select_option('2')
        p.keyboard.press('Escape')
        p.keyboard.press('6')
        p.locator('#partyBtn').click()
        self.assertGreater(p.locator('.burst').count(),0)
        self.save()
        p.reload()
        self.assertEqual(self.js('[prefs.speed,prefs.sky]'),[2, True])
        self.assertTrue(p.locator('#skyGrid').is_visible())


if __name__ == "__main__":
    unittest.main()

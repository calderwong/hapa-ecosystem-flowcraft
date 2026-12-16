"""Local contract tests. A synthetic transport test does not approve actual footage."""
import base64
import copy
from pathlib import Path
import shutil
import subprocess
import tempfile
import unittest
import atlas as a


class Edition(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.s = a.read_edition(a.ROOT)
        cls.practice = a.parse((a.ROOT/"docs/examples/first-contribution.json").read_bytes())

    def test_primer_sources_and_per_chapter_reading(self):
        book = a.journeys.primer()
        sky = self.s["data"]
        self.assertNotIn("westPier",book)
        for verb, ref in book["protocolCards"].items():
            self.assertEqual(verb,ref["verb"])
            self.assertTrue(ref["id"] and ref["function"] and ref["secondBrainSlug"])
        for key in ("journeyStart","journeyContinuity"):
            self.assertRegex(book["sources"][key]["revision"],r"^[a-f0-9]{40}$")
        for item in book["chapters"]:
            self.assertTrue(item["lead"] and item["why"])
            self.assertTrue(item["figure"]["text"])
        for key,ref in book["footage"].items():
            live = sky["clips"][key]
            self.assertEqual((live['appId'],live['digest'],live['name']),
                             (ref['star'],ref['sha256'],ref['title']))
        for c in book["chapters"]:
            part = a.chapter_edition(book,c["id"])
            self.assertEqual(part["chapters"],[c])
            self.assertEqual(list(part["sources"]),c["sources"])
            self.assertEqual(list(part["protocolCards"]),c["cards"])
            for _,link in c["links"]:
                if link.startswith("#star/"):
                    self.assertIn(link[6:],self.s["by"])
            for sid,name,_ in c.get("network",{}).get("actors",[]):
                self.assertEqual(self.s["by"][sid]["name"],name)
        self.assertEqual(len(book["chapters"]),7)
        with self.assertRaisesRegex(ValueError,"Unknown chapter ID"):
            a.chapter_edition(book,"not-a-heading")

    def test_two_layers_one_new_tool(self):
        s = copy.deepcopy(self.s)
        before = a.report(s["data"])
        receipt,files = a.plan(s,self.practice,a.ROOT)
        after = a.report(s["data"])
        self.assertEqual(after,{**before,"nodes":before["nodes"]+1,"roles":before["roles"]+1})
        page = files[a.BASE+"/index.html"].decode()
        self.assertEqual(a.parse(page.split(a.KEY)[1].split("</script>")[0])["sky"],
                         a.parse(files[a.BASE+"/ecosystem.json"]))
        self.assertIn("Practice · fictional entries",page)
        with self.assertRaisesRegex(ValueError,"practice"):
            a.accept(a.ROOT,self.practice,receipt,files,None)

    def test_fail_closed(self):
        for key,bad in [("name","Hapa Anvil Node"),("manifest","hapa-anvil-node"),
                        ("id","role-inbox"),("subtype","avatar-profile"),("subtype","video"),
                        ("group","all"),("next","missing-999"),("id","../file"),("summary","<script>"),
                        ("github",dict(slug="fiction/alias",id="1258891520",visibility="public"))]:
            with self.subTest(key=key,bad=bad),self.assertRaises(ValueError):
                x = dict(self.practice["changes"][0])
                x[key] = bad
                a.new_star(copy.deepcopy(self.s),x)
        with self.assertRaisesRegex(ValueError,"duplicate JSON"):
            a.parse('{"a":1,"a":2}')

    def test_base_and_shared_clip(self):
        with self.assertRaisesRegex(ValueError,"edition changed"):
            a.plan(self.s,dict(self.practice,base="old"),a.ROOT)
        for sid in ("wiki-viewer","role-inbox","verseus-prototype","role-cards"):
            with self.assertRaises(ValueError):
                a.draft(self.s,sid)
        draft = a.draft(self.s,"anvil-node")
        draft["editor"]="QA"
        with self.assertRaisesRegex(ValueError,"missing review"):
            a.plan(copy.deepcopy(self.s),draft,a.ROOT)

    def test_preview_sheet_keeps_original_identity(self):
        app = a.ROOT/a.BASE
        preview = self.s["data"]["clips"]["closeup"]["preview"]
        asset = self.s["reels"]["board"]
        ref, inline = a.versus_preview.inspect(preview, asset, app)
        self.assertIsNone(inline)
        self.assertEqual(ref, "Clips/"+preview["digest"]+".jpg")
        self.assertEqual(preview["frames"],preview["columns"]*preview["rows"])
        self.assertEqual((self.s["raw"],None),a.versus_preview.link(self.s["raw"],app))
        with self.assertRaisesRegex(ValueError,"preview reference"):
            a.versus_preview.inspect(preview,"Clips/../other.jpg",app)

    def test_sheet_move_checks_before_reuse(self):
        data = b"\xff\xd8\xffmock"
        preview = {"digest":a.digest(data)}
        with tempfile.TemporaryDirectory() as temp:
            root = Path(temp)
            (root/"Clips").mkdir()
            key, original = a.versus_preview.inspect(preview,base64.b64encode(data).decode(),root)
            self.assertEqual(original,data)
            asset = root/key
            with self.assertRaisesRegex(ValueError,"Missing"):
                a.versus_preview.inspect(preview,key,root)
            a.versus_preview.write_once(asset,data)
            a.versus_preview.write_once(asset,data)
            self.assertEqual((key,None),a.versus_preview.inspect(preview,key,root))
            with self.assertRaisesRegex(ValueError,"Unexpected contents"):
                a.versus_preview.write_once(asset,data+b"!")
            asset.write_bytes(data+b"?")
            with self.assertRaisesRegex(ValueError,"does not match"):
                a.versus_preview.inspect(preview,key,root)

    def test_detect_mismatched_clip(self):
        s=copy.deepcopy(self.s)
        s["reels"]["assets"]["anvilactionedit"] = "Clips/stale.mp4"
        with self.assertRaisesRegex(ValueError,"asset name"):
            a.validate_media(s["data"],s["reels"],a.ROOT/a.BASE)

    @unittest.skipUnless(shutil.which("ffmpeg") and shutil.which("ffprobe"), "optional local media tools")
    def test_synthetic_replacement(self):
        s = copy.deepcopy(self.s)
        spec = a.draft(s,"anvil-node")
        spec["editor"]="Transport test"
        spec.update(example=True,base="practice")
        x=spec["changes"][0]
        with tempfile.TemporaryDirectory() as temp:
            folder=Path(temp)
            # One bounded local source and one still, no capture, network or user input.
            subprocess.run(["ffmpeg","-nostdin","-v","error","-f","lavfi","-i",
                            "testsrc2=size=320x180:rate=12:duration=2","-threads","1",
                            "-an","-c:v","libx264","-pix_fmt","yuv420p","-movflags","+faststart",
                            str(folder/"clip.mp4"),"-threads","1","-frames:v","1",str(folder/"poster.jpg")],
                           check=True,timeout=10)
            x.update(title="Transport test",before="Start frame.",action="Move.",result="End frame.",
                     evidence="Generated test pattern only.",reviewed=True,mode="fixture",
                     captured_at="2026-12-13T01:00:00Z",source_revision="a"*40,build_sha256="b"*64,
                     movie_sha256=a.digest((folder/"clip.mp4").read_bytes()),
                     poster_sha256=a.digest((folder/"poster.jpg").read_bytes()))
            for key,bad in [("movie","../clip.mp4"),("mode","unspecified"),("expected_digest","f"*64),
                            ("movie_sha256",x["expected_digest"]),("poster_sha256","c"*64),
                            ("captured_at","2001-01-01T01:00:00Z"),("result",x["before"])]:
                with self.subTest(key=key),self.assertRaises(ValueError):
                    a.change_demo(s,{**x,key:bad},folder,{})
            old_count=a.report(s["data"])
            receipt,files=a.plan(s,spec,folder)
            self.assertEqual(old_count,a.report(s["data"]))
            self.assertEqual(receipt["changes"][0]["previous"],x["expected_digest"])
            self.assertIn(b"Transport test",files[a.Demos])
            self.assertEqual(s["data"]["clips"][x["key"]]["digest"],x["movie_sha256"])
            self.assertIn(a.BASE+"/Clips/"+x["movie_sha256"]+".mp4",files)
            self.assertIn(a.BASE+"/Clips/"+x["poster_sha256"]+".jpg",files)
            self.assertEqual(s["by"]["anvil-node"]["clips"],[x["key"]])


if __name__=="__main__":
    unittest.main(verbosity=2)

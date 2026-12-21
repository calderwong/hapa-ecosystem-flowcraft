"""Contributor commands for the checked-in Constellations application.

Offline by default. Only compare-origin with --github or --pages reads the public source.
No discovery, recording, board writes or background work. Git checks use the supplied checkout.
A single edition can be previewed without installing it. A reviewed change is
applied only to the checkout containing this file, never the owner's live app.
"""
import argparse
import base64
import collections
import datetime as dt
import hashlib
import html
import json
import math
import subprocess
import os
from pathlib import Path
import re
import shutil
import sys
import tempfile
import time

import identity
import journeys
import delivery
import origins
import portable
import public_state
import versus_preview
from map_view import BASE, Demos, check, label, media
from projection import serialize

ROOT = Path(__file__).resolve().parents[1]
OWNER = "hapa-ecosystem-flowcraft"
VERSION = "hapa.constellations.edit/1"
KEY = '<script id="atlas-data" type="application/json">'
PROOF = "Hapa-Constellations-Quests.html"
MB = 1024 * 1024
ID = r"[a-z0-9][a-z0-9.-]{0,95}"
PIN = r"[a-f0-9]{40}(?:[a-f0-9]{24})?"
DIGEST = r"[a-f0-9]{64}"
DEPARTMENTS = ("nodes", "annotations", "inventory")
BODY = ("id", "name", "group", "summary", "question", "why", "before", "after",
        "next", "reason", "evidence", "source_revision")
VISIBLE = {"role", "capability"}


def digest(data):
    return hashlib.sha256(data).hexdigest()


def no_duplicates(pairs):
    result = {}
    for key, value in pairs:
        check(key not in result, "duplicate JSON field")
        result[key] = value
    return result


def parse(data):
    return json.loads(data, object_pairs_hook=no_duplicates,
                      parse_constant=lambda _: check(False, "nonfinite value"))


def compact(data):
    return json.dumps(data, sort_keys=True, ensure_ascii=False, separators=(",", ":"),
                      allow_nan=False).encode()


def reads(path, limit):
    check(not path.is_symlink() and path.is_file(), "missing or linked file "+path.name)
    size = path.stat().st_size
    check(0 < size <= limit, "file outside byte limit "+path.name)
    b = path.read_bytes()
    check(len(b) == size, "changed during read "+path.name)
    return b


def text(value, name, maximum=300):
    check(isinstance(value, str) and 0 < len(value.strip()) <= maximum and value == value.strip()
          and value.isprintable() and not any(x in value for x in '<>'), "invalid "+name)
    return value


def matches(pattern, value, name):
    check(isinstance(value, str) and re.fullmatch(pattern, value), "invalid "+name)
    return value


def fields(obj, required, optional=()):
    check(isinstance(obj, dict), "expected an object")
    missing = set(required)-obj.keys()
    extra = obj.keys()-set(required)-set(optional)
    check(not missing, "missing "+", ".join(sorted(missing)))
    check(not extra, "unrecognized fields "+", ".join(sorted(extra)))


def rows(d):
    return [n for group in DEPARTMENTS for n in d[group]]


def active_key(n):
    return n.get("primaryAction") or next(iter(n.get("clips", [])), None)


def report(d):
    c = d["coverage"]
    return dict(nodes=len(d["nodes"]), roles=len(d["annotations"]), inventory=len(d["inventory"]),
                connections=len(d["edges"]), actionDemos=c["nodeDemos"]["action"],
                illustrations=c["illustrationClips"], related=c["relatedClips"],
                selected=c["retainedClips"], descriptors=len(d["clips"]))


def chapter_refs():
    # Keep real editorial pins in their JS owners, not a second list here.
    art = Path(journeys.ART)
    groups = {int(i): re.findall("'([^']+)'", names) for i, names in
              re.findall(r"(\d+): \{[^{}]*?leads: \[(.*?)\]", (art/"chapters.js").read_text())}
    shots = re.findall(r"\[(\d+),'([^']+)','([^']+)',", (art/"introduction.js").read_text())
    check(len(groups) == len(shots) == 7, "chapter source changed")
    return groups, {int(i): (a, b) for i, a, b in shots}


def metadata(d):
    all_rows = rows(d)
    by = {n["id"]: n for n in all_rows}
    check(len(by) == len(all_rows) == len({n["stable"] for n in all_rows}), "duplicate identity")
    check(len({n["identity"]["family"] for n in d["nodes"]}) == len(d["nodes"]), "duplicate family")
    for n in all_rows:
        check(n["href"] == "#star/"+n["id"], "broken star route "+n["id"])
        if n["layer"] in VISIBLE:
            check(n["next"]["id"] in by, "missing next link "+n["id"])
            check(d["groups"][n["group"]]["center"] == n["center"], "wrong Chakra "+n["id"])
    check(all(n["layer"] == "capability" for n in d["nodes"]) and
          all(n["layer"] == "role" for n in d["annotations"]) and
          all(n["layer"] not in VISIBLE for n in d["inventory"]), "mixed map layers")
    for old, new in d["redirects"].items():
        check(old in by and new in by and new not in d["redirects"] and old != new, "broken redirect")
    for edge in d["edges"]:
        check(edge["source"] in by and edge["target"] in by, "dangling connection")
    leads, film = chapter_refs()
    check(set(leads) == set(film) == set(range(1, 8)), "chapter count")
    for c in leads:
        for name in [*leads[c], *film[c], *d["houses"][str(c)][2].split()]:
            check(by[name]["layer"] == "capability" and by[name]["center"] == c, "chapter star "+name)
        for name in film[c]:
            check(active_key(by[name]) in d["clips"], "missing introduction clip "+name)
    for cycle in d["cycles"].values():
        for beat in cycle["beats"]:
            check(beat["film"] in d["clips"] and all(i in by for i in [*beat["route"],beat["focus"]]),
                  "missing learning-loop reference")
    selected, owners = set(), set()
    for n in all_rows:
        check(len(n.get("clips", [])) <= 1, "extra hero "+n["id"])
        for k in n.get("clips", []):
            clip = d["clips"][k]
            check(clip["appId"] == n["id"] and clip["classification"] == n["filmStatus"], "wrong recording "+k)
            check(clip["digest"] not in selected, "duplicate selection")
            selected.add(clip["digest"])
            if clip["classification"] == "verified":
                owner = by[n.get("actionOwner", n["id"])]
                check(owner["layer"] == "capability" and active_key(owner) == k and owner["id"] not in owners,
                      "duplicate or missing action owner "+n["id"])
                owners.add(owner["id"])
    check(owners == {n["id"] for n in d["nodes"] if n["demoCoverage"] == "action"}, "action coverage")
    c = d["coverage"]
    counts = report(d)
    check((c["verifiedUniqueNodesShown"],c["annotations"],c["reviewInventory"]) ==
          (counts["nodes"], counts["roles"], counts["inventory"]), "map counts")
    check(len(selected) == c["retainedClips"] and len(owners) == counts["actionDemos"], "clip counts")
    check(collections.Counter(n["demoCoverage"] for n in d["nodes"]) == +collections.Counter(c["nodeDemos"]),
          "node demo totals")
    f = c["filming"]
    check(f["all"] == len(all_rows) == sum(f["scope"].values()) and
          collections.Counter(n["filmStatus"] for n in all_rows) == collections.Counter(f["current"]),
          "film status totals")
    return by


def validate_media(d, reels, folder, pending=None):
    pending = pending or {}
    check(set(reels["assets"]) == set(reels["poster"]) == set(d["clips"]), "media table drift")
    linked = set()
    embedded = 0
    for key, c in d["clips"].items():
        direct = c.get("delivery") == "relative"
        for table, field, suffix in (("assets","digest",".mp4"), ("poster","posterDigest",".jpg")):
            ref = reels[table][key]
            if direct:
                expect = "Clips/"+matches(DIGEST,c[field],"digest")+suffix
                check(ref == expect, "unexpected asset name "+key)
                linked.add(ref)
                data = pending[ref] if ref in pending else reads(folder/ref, 16*MB)
            else:
                data = base64.b64decode(ref, validate=True)
                embedded += len(data)
            check(digest(data) == c[field], "changed "+key+" "+table)
    sheet, inline = versus_preview.inspect(d["clips"]["closeup"]["preview"], reels["board"], folder)
    if inline is None:
        linked.add(sheet)
    check(embedded <= 12*MB, "embedded media budget")
    return len(linked)


def read_edition(root,updating=False):
    place = root/BASE
    check(not place.is_symlink() and not (place/"Clips").is_symlink(), "linked app directory")
    page = reads(place/"index.html", 25*MB)
    raw = delivery.expand(page.decode("utf8"),place)
    d = parse(reads(place/"ecosystem.json", 4*MB))
    check(raw.count(KEY) == 1, "missing map data")
    meta = parse(raw.split(KEY,1)[1].split("</script>",1)[0])
    check(d == meta["sky"], "ecosystem.json and embedded sky differ")
    meta["sky"] = d
    activity=None
    if 'origins' in d or origins.TAG in raw or (place/origins.FILE).exists():
        check('origins' in d, 'partial résumé edition')
        packet=origins.check_pair(raw,d,reads(place/origins.FILE,origins.BUDGET),updating)
        activity=origins.checked_activity(raw,root,packet)
    by = metadata(d)
    start, reels, stop = media(raw)
    linked = validate_media(d,reels,place)
    if delivery.MARK+'{' in page.decode("utf8"):
        linked = len(set(re.findall(rb'Clips/[a-f0-9]{64}\.(?:jpg|mp4)',page))) + len(set(re.findall(rb'"block":"[a-f0-9]{64}"',page)))
    score, _ = json.JSONDecoder().raw_decode(raw,raw.index("const fiddle=")+len("const fiddle="))
    check(digest(base64.b64decode(score["audio"], validate=True)) == score["encodedSha256"], "soundtrack")
    guide = reads(place/"README.md",MB)
    directory = reads(place/"Directory.md",2*MB)
    queue = reads(root/Demos,4*MB)
    if 'id="atlas-github"' in raw:
        portable.guard(raw)
        portable.guard(queue.decode())
        portable.guard(directory.decode())
        portable.guard(guide.decode())
    check(collections.Counter(re.findall(rb'id="film-([^"]+)"',queue)) ==
          collections.Counter(x.encode() for x in by), "demo list does not match map records")
    replace_metrics(raw,metrics(d),metrics(d))
    replace_metrics(queue.decode(),queue_metrics(d),queue_metrics(d))
    check(summary(d) in guide.decode(), "guide count drift")
    check(directory.decode() == render_directory(d), "directory does not match map")
    check(set(by) == set(re.findall(r'\]\(index\.html#star/([^)]+)\)', directory.decode())), "directory routes")
    pin = digest(b'\x00'.join((page,guide,directory,queue)))
    return dict(data=d, by=by, raw=raw, meta=meta, reels=reels, queue=queue.decode(),
                guide=guide.decode(), pin=pin, linked=linked, start=start, stop=stop, root=root, checkedActivity=activity)



def summary(d):
    c = report(d)
    return (f"{c['nodes']} verified unique nodes shown · {c['roles']} roles · "
            f"{c['inventory']} inventory records ({d['coverage']['flagged']} awaiting review) · "
            f"{c['selected']} retained clips including {c['actionDemos']} action demos")


def metrics(d):
    c = d["coverage"]
    n, r, b = len(d["nodes"]), len(d["annotations"]), c["nodeDemos"]["card"]
    return (f"✧ {n}</b> nodes", f"{n} verified unique nodes shown",
            f"{n} verified unique nodes,", f"Nodes · {n}</option>",
            f"◇ {r}</b> roles", f"{r} role annotations", f"Roles · {r}</option>",
            f"{b} cards without an action demo", f"Cards without an action demo · {b}</option>")


def queue_metrics(d):
    f = d["coverage"]["filming"]
    return (f'<strong>{f["scope"]["excluded"]}</strong> excluded',
            f'Excluded · {f["current"]["out_of_video_scope"]}</option>')


def replace_metrics(page, previous, current):
    for a, b in zip(previous, current):
        check(a in page, "count label missing "+a)
        if a != b:
            page = page.replace(a, b)
    return page


def render_directory(d):
    lines = ['# Hapa directory',summary(d),'[Map](index.html#sky) · [Evidence](index.html#index/inventory)']
    lines.extend(origins.listing(d))
    for name, key in zip(('Verified nodes','Role annotations','Other records'),DEPARTMENTS):
        lines.append('## '+name)
        for n in sorted(d[key],key=lambda n:n['name'].casefold()):
            title = html.escape(n['name']).replace('[','(').replace(']',')')
            links = ' · [Repository]('+n['repoLink']+')' if n.get('repoLink') else ''
            links += ' · [Demo]('+n['demo']+')' if n.get('demo') else ''
            links += ' · [Watch](index.html'+n['href']+')' if n.get('clips') else ''
            if n['id'] in d.get('origins',{}).get('byStar',{}):
                links += ' · [Project record](index.html#origins/project/'+n['id']+')'
            # Older verified directories used Markdown's trailing two spaces.
            # Explicit line breaks keep new project links stable under trimming.
            line_break='<br>\n' if 'directoryOnly' in d.get('origins',{}) else '  \n'
            lines.append('['+title+'](index.html'+n['href']+')'+links+line_break+
                         html.escape(n['disposition'] if n['staged'] else n['summary']))
    return '\n\n'.join(lines)+'\n'


def new_star(s, x):
    node = x["op"] == "add-node"
    required = ("manifest","family","subtype","distinct") if node else ()
    fields(x, ("op","labels",*BODY,*required), ("github",) if node else ())
    for field in BODY:
        text(x[field], field, {"summary":165, "why":245, "name":54, "question":98}.get(field,220))
    sid = matches(ID, x["id"], "star id")
    check(".." not in sid and sid not in s["by"], "existing or unsafe star id")
    check(node != sid.startswith("role-"), "use role- only for new role IDs")
    check(isinstance(x["labels"],list) and len(x["labels"]) == 2, "need two short labels")
    for part in x["labels"]:
        text(part,"Card label",19)
    check(x["labels"][0] != x["labels"][1], "show a change")
    matches(PIN,x["source_revision"],"source commit or SHA-256")
    d = s["data"]
    check(x["group"] in d["groups"], "unknown group")
    neighbor = s["by"].get(x["next"])
    check(neighbor and neighbor["layer"] in VISIBLE, "link to a visible neighbor")
    group = d["groups"][x["group"]]
    parent = next(c["name"] for c in d["centers"] if c["id"] == group["center"])
    uid = "role:"+sid
    layer = "capability" if node else "role"
    n = dict(id=sid, name=x["name"], group=x["group"], center=group["center"], href="#star/"+sid,
             summary=x["summary"], question=x["question"], why=x["why"], illustration=x["labels"],
             example=dict(input=x["before"],output=x["after"]), exampleKind="illustrative",
             next=dict(id=x["next"],reason=x["reason"]), basis=x["evidence"], sourceHash=x["source_revision"],
             category=layer, layer=layer, clips=[], targets=[], receipts=[], staged=False,
             kind="Role", filmStatus="out_of_video_scope", atlasKey=sid,
             disposition="Concept, not an independent tool",resolution="Role and source reviewed.")
    keys = {sid, x["name"]}
    if node:
        for f in ("manifest","family"):
            matches(ID,x[f],f)
        check(x["subtype"] in {"app","service","prototype","infrastructure","authoring-workflow"},
              "unsupported node type")
        check(not identity.typed_child(dict(kind=x["subtype"]),[]), "child evidence")
        uid = "manifest:"+x["manifest"]
        keys.update((x["manifest"],x["family"]))
        n.update(atlasKey=x["manifest"],kind="Local tool",demoCoverage="card",
                 resolution=text(x["distinct"],"independence"),disposition=x["summary"],
                 identity=dict(family=x["family"], subtype=x["subtype"], claims=[x["manifest"]], repositories=[]))
        if "github" in x:
            g = x["github"]
            fields(g,("id","slug","visibility"))
            gid = matches(r"[1-9][0-9]{0,19}",g["id"],"GitHub ID")
            repo = matches(r"[A-Za-z0-9-]+/[A-Za-z0-9_][A-Za-z0-9._-]*",g["slug"],"owner/repository")
            check(g["visibility"] in ("private","public"),"visibility")
            n.update(repo=repo,githubId=gid,repoLink="https://github.com/"+repo,
                     kind="Repository",visibility=g["visibility"])
            n["identity"]["repositories"].append(gid)
            keys.update((repo,gid))
    names = {label(i) for i in keys}
    check("" not in names,"ambiguous label")
    for old in rows(d):
        info = old.get("identity",{})
        aliases = [old.get(k) for k in ("id","name","atlasKey","repo","githubId")]
        aliases += [info.get("family"),*info.get("claims",[]),*info.get("repositories",[])]
        aliases += old.get("lookup","").split(" · ")
        check(uid != old["stable"] and names.isdisjoint(label(a) for a in aliases if a),
              "possible duplicate of "+old["id"]+" · review existing evidence")
    n.update(stable=uid, lookup=" · ".join([uid,*sorted(keys)]))
    s["by"][sid] = n
    d["nodes" if node else "annotations"].append(n)
    c = d["coverage"]
    if node:
        c["verifiedUniqueNodesShown"] += 1
        c["nodeDemos"]["card"] += 1
    else:
        c["annotations"] += 1
    for category in ("added","dispositions"):
        c[category][layer] = c[category].get(layer,0)+1
    f = c["filming"]
    f["all"] += 1
    f["current"][n["filmStatus"]] += 1
    for category in ("scope","additional"):
        f[category]["excluded"] += 1
    reason = "Illustrated card. No action recording selected." if node else "Role only. See the tools that perform it."
    article = (f'<article data-uid="{uid}" id="film-{sid}" data-eligibility="excluded" '
               f'data-stage="out_of_video_scope" data-lane="{parent}" data-source="Review scope">'
               f'<div class="strip"><small>{parent}</small><em>Excluded</em></div>'
               f'<h3>{html.escape(n["name"])}</h3><p>{reason}</p>'
               f'<a href="{BASE}/index.html#star/{sid}">Open Card ↗</a></article>')
    end = s["queue"].index("</section>",s["queue"].index('<section id="quests"'))
    s["queue"] = s["queue"][:end]+article+s["queue"][end:]
    return dict(op=x["op"], id=sid, stable=uid, group=x["group"], source_revision=x["source_revision"])



def probe(blob, fmt):
    """Read exactly one bounded local stream. No URLs or externally referenced tracks."""
    exe = shutil.which("ffprobe")
    check(exe, "ffprobe is needed for a new recording")
    result = subprocess.run([exe,"-v","error","-protocol_whitelist","pipe","-f",fmt,
                             "-show_entries","stream=codec_type,codec_name,width,height,duration,nb_frames,pix_fmt",
                             "-of","json","pipe:0"], input=blob, stdout=subprocess.PIPE,
                            stderr=subprocess.DEVNULL, timeout=12)
    check(result.returncode == 0, "undecodable "+fmt)
    streams = parse(result.stdout)["streams"]
    check(len(streams) == 1 and streams[0]["codec_type"] == "video", "one silent video stream required")
    return streams[0]


def utc(v):
    check(isinstance(v,str) and v.endswith("Z"), "use an ISO timestamp ending in Z")
    return dt.datetime.fromisoformat(v[:-1]+"+00:00")


def demo_target(s, sid):
    n = s["by"].get(sid)
    check(n and n["layer"] == "capability" and n.get("demoCoverage") == "action",
          "choose the canonical tool with an existing action demo")
    key = active_key(n)
    old = s["data"]["clips"][key]
    check(old["classification"] == "verified" and old["appId"] == sid and old.get("delivery") == "relative"
          and not old.get("preview") and '#star/'+sid+'" class="slide"' not in s["queue"],
          "special player, embedded video, featured poster or shared action · see docs/DEMO_UPDATES.md")
    return n, key, old


def draft(s, sid):
    n, key, old = demo_target(s, sid)
    return dict(schema=VERSION, example=False, base=s["pin"], editor="",
                changes=[dict(op="replace-demo", id=sid, key=key, expected_digest=old["digest"],
                              source_revision="", build_sha256="", captured_at="", mode="",
                              title="", before="", action="", result="", evidence="", reviewed=False,
                              movie="clip.mp4", poster="poster.jpg", movie_sha256="", poster_sha256="")])


def change_demo(s, x, parent, pending):
    fields(x, ("op","id","key","expected_digest","source_revision","build_sha256","captured_at",
               "mode","title","before","action","result","evidence","reviewed",
               "movie","poster","movie_sha256","poster_sha256"))
    n, key, old = demo_target(s,x["id"])
    check(x["key"] == key and x["expected_digest"] == old["digest"], "selection changed")
    check(x["reviewed"] is True and x["mode"] in ("fixture","offline","live"), "missing review or mode")
    for k in ("build_sha256","movie_sha256","poster_sha256"):
        matches(DIGEST,x[k],k)
    matches(PIN,x["source_revision"],"source revision")
    now = utc(x["captured_at"])
    prior = old.get("capture",{}).get("capturedAt")
    check(now <= dt.datetime.now(dt.timezone.utc) and (not prior or now > utc(prior)), "capture is not newer")
    for f in ("title","before","action","result","evidence"):
        text(x[f],f,60 if f=="title" else 180)
    check(len({x[f].casefold() for f in ("before","action","result")}) == 3, "show three distinct beats")
    check(all(x["movie_sha256"] != other["digest"] for other in s["data"]["clips"].values()),
          "existing footage cannot be reused")
    check(x["poster_sha256"] != old["posterDigest"], "supply a fresh poster")
    video = reads(parent/matches(r"[A-Za-z0-9_-]+\.mp4",x["movie"],"movie filename"),8*MB)
    jpg = reads(parent/matches(r"[A-Za-z0-9_-]+\.jpg",x["poster"],"poster filename"),MB)
    check(digest(video)==x["movie_sha256"] and digest(jpg)==x["poster_sha256"], "media digest mismatch")
    stream = probe(video,"mov")
    still = probe(jpg,"mjpeg")
    seconds = float(stream["duration"])
    frames = int(stream["nb_frames"])
    width,height = stream["width"],stream["height"]
    check(stream["codec_name"]=="h264" and stream["pix_fmt"]=="yuv420p" and still["codec_name"]=="mjpeg",
          "need H.264 yuv420p and JPEG")
    check(math.isfinite(seconds) and 1 <= seconds <= 30 and 1 <= frames/seconds <= 60.1, "clip timing")
    check(320 <= width <= 1920 and 180 <= height <= 1080 and width*9 == height*16
          and still["width"]*9 == still["height"]*16 and 180 <= still["height"] <= 1080, "use 16:9 media")
    for group, blob, extension in (("assets",video,".mp4"), ("poster",jpg,".jpg")):
        filename = "Clips/"+digest(blob)+extension
        pending[filename] = blob
        s["reels"][group][key] = filename
    name = n["name"]+" · "+x["title"]
    description = " ".join(x[v] for v in ("before","action","result"))
    build = n["name"]+" · "+x["source_revision"][:10]+" / "+x["build_sha256"][:10]
    mode = {"fixture":"Fixture inputs", "offline":"Offline", "live":"Live capture"}[x["mode"]]
    clip = dict(appId=n["id"], name=name, kind=mode+" · "+x["title"], description=description,
                selection=x["evidence"], source=build, sourceSha256=x["build_sha256"],
                capture=dict(basedOn="fresh",build=build,capturedAt=x["captured_at"],
                             mode=x["mode"],sourceSha256=x["build_sha256"],repositoryId=n.get("githubId")),
                sources=dict(revision=x["source_revision"],action="film-"+n["id"]),
                delivery="relative", seconds=seconds, fps=round(frames/seconds,3), frames=frames,
                width=width, height=height, codec="h264", digest=digest(video), posterDigest=digest(jpg),
                classification="verified")
    s["data"]["clips"][key] = clip
    q = s["queue"]
    i = q.index('id="film-'+n["id"]+'"')
    j = q.index("</article>",i)
    updated,count = re.subn(r'<h4>.*?</h4><p>.*?</p>',
                            lambda _: '<h4>'+html.escape(name)+'</h4><p>'+html.escape(description)+'</p>',
                            q[i:j],count=1,flags=re.S)
    check(count == 1, "custom demo layout · review by hand")
    s["queue"] = q[:i]+updated+q[j:]
    return dict(op=x["op"], id=x["id"], key=key, previous=old["digest"], previous_poster=old["posterDigest"],
                movie=clip["digest"], poster=clip["posterDigest"], source_revision=x["source_revision"])


def plan(s, spec, parent):
    """Consumes one freshly read edition, with no writes."""
    fields(spec, ("schema","example","base","editor","changes"))
    check(spec["schema"]==VERSION and type(spec["example"]) is bool, "unknown edit format")
    sample = spec["example"]
    check(sample or all("Fictional exercise only" not in str(x) for x in spec["changes"]), "replace the fictional exercise")
    check(spec["base"] == ("practice" if sample else s["pin"]), "edition changed · run check again")
    text(spec["editor"],"editor",70)
    changes = spec["changes"]
    check(isinstance(changes,list) and 1 <= len(changes) <= 12, "use 1–12 edits")
    d = s["data"]
    counts, qcounts, heading = metrics(d),queue_metrics(d),summary(d)
    pending,history = {}, []
    for change in changes:
        check(isinstance(change,dict), "missing edit")
        if change.get("op") in ("add-node","add-role"):
            history.append(new_star(s,change))
        elif change.get("op") == "replace-demo":
            check(not pending, "one recording per review")
            history.append(change_demo(s,change,parent,pending))
        else:
            raise ValueError("unknown edit")
    receipt = dict(base=s["pin"], editor=spec["editor"], example=sample, digest=digest(compact(spec)),changes=history)
    d.setdefault("editorialChanges",[]).append(receipt)
    if 'origins' in d:
        packet,body=origins.packet_at(s["root"]/BASE/origins.FILE)
        origins.attach(d,packet,body)
    metadata(d)
    validate_media(d,s["reels"],s["root"]/BASE,pending)
    raw = s["raw"]
    page = raw[:s["start"]]+serialize(s["reels"])+raw[s["stop"]:]
    before, after = page.split(KEY)
    tail = after.split("</script>",1)[1]
    page = before+KEY+serialize(s["meta"])+"</script>"+replace_metrics(tail,counts,metrics(d))
    q = replace_metrics(s["queue"],qcounts,queue_metrics(d))
    guide = journeys.once(s["guide"],heading,summary(d))
    if sample:
        badge = ('<aside role="note" style="position:fixed;bottom:0;right:0;z-index:99999;background:#ffe591;'
                 'color:#101726;padding:5px 12px;pointer-events:none">Practice · fictional entries</aside>')
        page = journeys.once(page,"</body>",badge+"</body>")
        q = journeys.once(q,"</body>",badge+"</body>")
    files = {BASE+"/index.html":page.encode(), BASE+"/README.md":guide.encode(),
             BASE+"/Directory.md":render_directory(d).encode(),
             BASE+"/ecosystem.json":json.dumps(d,ensure_ascii=False,indent=1).encode(), Demos:q.encode()}
    files.update({BASE+"/"+name:blob for name,blob in pending.items()})
    include_public_agent_page(s["root"],files)
    return receipt, files



def include_public_agent_page(root, files):
    app = root / BASE
    delivery.stage(app,files)
    if not (app / 'agent-data.html').exists():
        return  # Pre-parity historical exercise editions do not publish this route.
    changed = {name:files[BASE+'/'+name] for name in ('ecosystem.json','Skill-Activity.json','Resume-Metrics.json')
               if BASE+'/'+name in files}
    files[BASE+'/agent-data.html'] = public_state.render_agent_page(app, changed)


def preview(root, files, key):
    cache = root/".atlas-work"
    check(not cache.is_symlink(),"linked preview root")
    cache.mkdir(mode=0o700,exist_ok=True)
    target = cache/("preview-"+key[:12])
    check(not target.is_symlink(), "linked preview")
    if target.exists():
        read_edition(target)
        check(all(reads(target/f,25*MB) == body for f,body in files.items()), "preview was changed")
        return target
    check(not any(cache.glob("preview-*")), "move the previous preview out of .atlas-work first")
    check(not any(cache.glob("building-*")), "a preview is being prepared")
    bundle = root/BASE
    unchanged = [p for p in bundle.rglob("*") if str(p.relative_to(root)) not in files]
    unchanged.extend(root/name for name in (PROOF,Demos) if name not in files)
    check(all(not f.is_symlink() and (f.is_file() or f.is_dir()) for f in unchanged),
          "unexpected app member")
    check(sum(f.stat().st_size for f in unchanged)+sum(map(len,files.values())) <= 76*MB,
          "preview exceeds 76 MiB")
    with tempfile.TemporaryDirectory(prefix="building-",dir=cache) as scratch:
        tmp = Path(scratch)/"edition"
        for original in unchanged:
            if original.is_dir():
                continue
            p = tmp/original.relative_to(root)
            p.parent.mkdir(parents=True,exist_ok=True)
            shutil.copyfile(original,p)
        for name, body in files.items():
            p = tmp/name
            p.parent.mkdir(parents=True,exist_ok=True)
            p.write_bytes(body)
        read_edition(tmp)
        tmp.rename(target)
    return target


def accept(root, spec, receipt, files, reviewed):
    """Only a matching base and exact reviewed bytes in the contributor checkout."""
    check(not spec["example"], "practice edits cannot be installed")
    check(reviewed == candidate_digest(files), "expected reviewed candidate digest")
    place = root/".atlas-work"/("preview-"+reviewed[:12])
    check(not place.is_symlink() and not place.parent.is_symlink() and place.is_dir(), "preview first")
    ready = read_edition(place)
    check(all(reads(place/n,25*MB) == blob for n,blob in files.items()),"preview changed")
    check(read_edition(root,updating=spec.get("refresh",False))["pin"] == receipt["base"], "base changed")
    for name,body in files.items():
        path = root/name
        check(not path.is_symlink(), "linked target")
        if ("/Clips/" in name or "/Blocks/" in name) and path.exists():
            check(reads(path,16*MB)==body, "asset path occupied")
    # Restrict recovery to the reviewed paths. The tracked version remains in Git.
    # Prepare all members before moving any, then switch the entry point last.
    with tempfile.TemporaryDirectory(prefix="install-",dir=root/".atlas-work") as scratch:
        stage = Path(scratch)
        for name, body in files.items():
            (stage/name).parent.mkdir(parents=True,exist_ok=True)
            (stage/name).write_bytes(body)
        order = sorted(files,key=lambda n: (n.endswith("/index.html"),"/Clips/" not in n))
        for name in order:
            (stage/name).replace(root/name)
    check(read_edition(root)["pin"] == ready["pin"],"checkout diverged after install")
    return ready["pin"]


def candidate_digest(files):
    return digest(compact({name:digest(content) for name,content in files.items()}))


def chapter_edition(book, chapter):
    """Keep the chapter's sources together for readers with limited context."""
    if chapter is None:
        return book
    c = next((item for item in book["chapters"] if item["id"] == chapter), None)
    check(c is not None, "Unknown chapter ID")
    result = {**book, "chapters": [c]}
    result.pop("ending")
    clips = c["figure"].get("movies", []) + [s[0] for s in c.get("showcases", [])]
    for name, keys in (("sources", c["sources"]), ("protocolCards", c["cards"]), ("footage", clips)):
        result[name] = {k: book[name][k] for k in keys}
    return result


def refresh(s,args):
    """Preview a full revision pair. Reuse the ordinary review and apply path."""
    old=s['data']['origins']
    packet=origins.capture(args.source,args.revision)
    body=origins.encode(packet)
    page=journeys.render(s['raw'],body)
    d=parse(page.split(KEY,1)[1].split('</script>',1)[0])['sky']
    new=d['origins']
    before=set(old['byStar'])
    after=set(new['byStar'])
    old_packet,_=origins.packet_at(s['root']/BASE/origins.FILE)
    changed=[p for p in sorted(set(packet['files'])|set(old_packet['files']))
             if old_packet['files'].get(p,{}).get('blob')!=packet['files'].get(p,{}).get('blob')]
    check(args.revision!=old['source']['revision'] or not changed,
          'source differs under the same pin')
    files={BASE+'/index.html':page.encode(), BASE+'/'+origins.FILE:body,
           BASE+'/README.md':journeys.guide(s['guide']).encode(),
           BASE+'/Directory.md':render_directory(d).encode(),
           BASE+'/ecosystem.json':json.dumps(d,ensure_ascii=False,indent=1).encode()}
    include_public_agent_page(s['root'],files)
    key=candidate_digest(files)
    result=dict(base=s['pin'],previous=old['source']['revision'],source=new['source']['revision'],
                changed=changed,addedLinks=sorted(after-before),removedLinks=sorted(before-after),
                review=new['unmatched'],counts=new['counts'],digest=new['digest'],candidate=key)
    if all((s['root']/name).read_bytes()==v for name,v in files.items()):
        return dict(result,status='unchanged')
    if args.preview:
        root=preview(s['root'],files,key)
        return dict(result,status='preview',open=str((root/BASE/'index.html').relative_to(s['root'])))
    if args.reviewed:
        pin=accept(s['root'],{'example':False,'refresh':True},{'base':s['pin']},files,args.reviewed)
        return dict(result,status='applied to checkout',newBase=pin)
    return dict(result,status='review changes')


def execute(args):
    root=ROOT
    if getattr(args,'read_edition',None) is not None:
        check(args.command in ('check','public-state','origins'), 'this command requires the source checkout')
        root=args.read_edition.resolve(strict=True)
    if args.command == "lab-context":
        return public_state.lab_context()
    if args.command == "public-state":
        return public_state.current(root/BASE)
    if args.command == "primer":
        # An agent can read the same guide even without the media archive.
        page = reads(ROOT/BASE/"index.html", 25*MB).decode()
        check(page.count(journeys.PRIMER_TAG)==1, "missing or duplicate guide")
        embedded = parse(page.split(journeys.PRIMER_TAG,1)[1].split("</script>",1)[0])
        check(embedded == journeys.primer(), "guide differs from source")
        return chapter_edition(embedded, args.chapter)
    s = read_edition(root,updating=args.command=="refresh-origin")
    d = s["data"]
    info = dict(owner=OWNER,base=s["pin"],counts=report(d),linkedFiles=s["linked"])
    if args.command == "compare-origin":
        return origins.compare(s,args)
    if args.command == "origins":
        return origins.result(args,s,journeys.primer())
    if args.command == "refresh-origin":
        return refresh(s,args)
    if args.command == "check":
        public_page = root / BASE / "agent-data.html"
        check(public_page.read_bytes() == public_state.render_lab_context(public_state.render_agent_page(root / BASE)),
              "public agent snapshot differs; run tools/engrave.py --write")
        if 'origins' in d:
            info['origins']={k:d['origins'][k] for k in ('source','counts','digest')}
            if s.get('checkedActivity'):
                info['activity']={k:s['checkedActivity'][k] for k in ('edition','through','measurements')}
        return info
    if args.command == "groups":
        return {g:dict(center=v["center"], title=v["title"],question=v["question"]) for g,v in d["groups"].items()}
    if args.command == "draft-demo":
        return draft(s,args.star)
    if args.command == "show":
        n = s["by"].get(args.star)
        check(n, "unknown ID")
        key = active_key(n)
        clip = d["clips"].get(key,{})
        return dict(**info, star={f:n[f] for f in ("id","name","stable","layer","href","group","center",
                    "identity","githubId","sourceHash","next","filmStatus","demoCoverage","actionOwner") if f in n},
                    redirect=d["redirects"].get(n["id"]), key=key,
                    clip={f:clip[f] for f in ("appId","name","digest","posterDigest","classification","capture") if f in clip})
    spec = parse(reads(args.file,64*1024))
    receipt,files = plan(s,spec,args.file.parent)
    key = candidate_digest(files)
    result = dict(**info, proposed=report(d), changes=receipt["changes"], practice=spec["example"],
                  candidate=key, files=list(files))
    if args.command == "preview":
        folder = preview(ROOT,files,key)
        result["open"] = str((folder/BASE/"index.html").relative_to(ROOT))
    if args.command == "apply":
        result["newBase"] = accept(ROOT,spec,receipt,files,args.reviewed)
    return result


def main():
    os.umask(0o077)
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--read-edition',type=Path,help='Read an offline edition with check, origins or public-state')
    subs = parser.add_subparsers(dest="command", required=True)
    for cmd in ("check","primer","groups","show","draft-demo","plan","preview","apply"):
        p = subs.add_parser(cmd)
        if cmd == "primer":
            p.add_argument("chapter", nargs="?", help="optional chapter ID, e.g. nodes")
        if cmd in ("show","draft-demo"):
            p.add_argument("star",help="exact star ID from #star/ID")
        if cmd in ("plan","preview","apply"):
            p.add_argument("file",type=Path)
        if cmd == "apply":
            p.add_argument("--reviewed",required=True,help="complete candidate digest from preview")
    subs.add_parser("lab-context", help="Public lab context and interpretation scopes")
    subs.add_parser("public-state", help="Current public résumé counts, source hashes and distinct cutoffs")
    query=subs.add_parser('origins',help='Full résumé and ecosystem context with source links')
    which=query.add_mutually_exclusive_group()
    which.add_argument('--query',help='search the map, activities, protocol and public records')
    which.add_argument('--topic',help='exact evidence topic from the origins index')
    which.add_argument('--star',help='stable atlas ID')
    which.add_argument('--directory',choices=['tools','projects'],help='list the map or project history by exact ID and source access')
    which.add_argument('--trail',nargs='+',metavar='ID',help='reading brief for one to seven node or role IDs, in order')
    which.add_argument('--card-examples',action='store_true',help='four annotated Avatar Builder designs')
    which.add_argument('--document',help='exact document key from the index')
    which.add_argument('--full',action='store_true',help='return the full map, protocol and Living Résumé')
    query.add_argument('--pointer',default='',help='JSON pointer within a document')
    query.add_argument('--offset',type=int,default=0)
    query.add_argument('--limit',type=int)
    compare=subs.add_parser('compare-origin',help='Check pinned, local and optionally public résumé revisions without syncing')
    compare.add_argument('--source',type=Path,help='local Living Résumé checkout')
    compare.add_argument('--github',action='store_true',help='read the public GitHub repository ID and main commit')
    compare.add_argument('--pages',action='store_true',help='also compare deployed text to a clean matching checkout')
    update=subs.add_parser('refresh-origin',help='Compare a local, clean Living Résumé at a published pin')
    update.add_argument('--source',type=Path,required=True)
    update.add_argument('--revision',required=True)
    mode=update.add_mutually_exclusive_group()
    mode.add_argument('--preview',action='store_true')
    mode.add_argument('--reviewed',help='digest of the reviewed preview to apply')
    args = parser.parse_args()
    start = time.monotonic()
    try:
        data,err = execute(args),None
    except (OSError,ValueError,KeyError,IndexError,TypeError,TimeoutError,subprocess.TimeoutExpired) as exc:
        data,err = None,str(exc)
    if args.command == "draft-demo" and not err:
        print(json.dumps(data,ensure_ascii=False,indent=2))
    else:
        result = dict(ok=not err,command=args.command,duration_ms=round(1000*(time.monotonic()-start)),
                      error=err,data=data)
        print(json.dumps(result,ensure_ascii=False,indent=2),file=sys.stderr if err else sys.stdout)
    return 1 if err else 0


if __name__=="__main__":
    sys.exit(main())

"""Local operator adapter for the existing Second Brain Avatar owner. No daemon.

Policy files are supplied by the host, never by the map. A plan is inert data.
Use isolated Python (-I -B), exact file pins, private same-user bindings and
the owner's transaction/authorization/CAS methods. No raw SQL or network.
"""
import argparse
import hashlib
import json
import os
from pathlib import Path
import re
import stat
import sys

SLUGS = ("world", "creation", "self", "execution", "voice", "mind", "soul")
PINS = {
    "avatar_memory": "164f8faf6300b5af8f4f70272696bfafbee68d6059decbdbb9f547cd01f813cc",
    "character_memory": "8ac3fd0ae2aa0b76751caed04d73920281463ccf566d3ecf17f58fb528df8d96",
    "agent_memory": "eceb7f0ec273ad0f63050c6e838ddeefc2495b74b40133957aec5e87735e6d7f",
    "context_packs": "79ff99518c9ed80fc52184ec8a3b540a9e78fccb2cea801285635bb59fb45ebe",
}
TASK = "hce-self-261216-identity"
HOST = "hapa-ecosystem-flowcraft"
ACTIVITY_PIN = "9e71cac79279176858c77cb4d7a055ec0e389b571bc97588aaac04d1241a497f"


def need(ok, code):
    if not ok:
        raise ValueError(code)


def sha(raw):
    return hashlib.sha256(raw).hexdigest()


def exact_file(path, maximum=262144, private=False):
    fd = os.open(path, os.O_RDONLY | os.O_NOFOLLOW | os.O_NONBLOCK)
    with os.fdopen(fd, "rb") as f:
        s = os.fstat(fd)
        need(stat.S_ISREG(s.st_mode) and s.st_size <= maximum, "invalid_input_size")
        if private:
            need(s.st_uid == os.getuid() and not s.st_mode & 0o077, "private_file_required")
        raw = f.read(maximum + 1)
        need(len(raw) == s.st_size, "changed_input")
        return raw


def plan(path):
    raw = exact_file(path)
    v = json.loads(raw)
    need(v["schema"] == "hapa.chakra-registration/1" and
         len(v["identities"]) == 7 and re.fullmatch("[a-f0-9]{64}", v["revision"]) and
         re.fullmatch("[a-f0-9]{64}", v["edition"]["activity"]), "invalid_plan")
    ids = set()
    for s in v["identities"]:
        h = s["id"]
        need(h in SLUGS and h not in ids and s["name"].lower() == h and
             s["center"] == 1 + SLUGS.index(h) and s["avatar"] == "hapa-chakra-" + h and
             s["namespace"] == "avatar:" + s["avatar"] and s["schema"] == "hapa.chakra-self/1"
             and s["revision"] == v["revision"] and re.fullmatch("#[0-9a-fA-F]{6}", s["color"])
             and s["records"] == sum(s["counts"].values()), "invalid_identity")
        need(len(set(s["projects"])) == len(s["projects"]) == s["primaryProjects"] and
             all(re.fullmatch("[a-z0-9-]+", p) for p in s["projects"]), "misbound_projects")
        for t in s["find"]:
            parts = t.split(":")
            need(len(parts) == 8 and parts[0] == "hpt1" and parts[3] == s["name"] and
                 parts[-1] == v["edition"]["activity"], "misbound_activity")
        ids.add(h)
    return v, sha(raw)


def load_owner(root):
    from importlib.util import spec_from_file_location, module_from_spec
    root = root.resolve(strict=True)
    # Load only these four reviewed files, in import order, never import code
    # from the plan, binding or an externally supplied Python search path.
    for name in reversed(PINS):
        path = root / (name + ".py")
        source = exact_file(path, 256 * 1024)
        need(sha(source) == PINS[name], "verify_avatar_owner_revision")
        mod = module_from_spec(spec_from_file_location(name, str(path)))
        sys.modules[name] = mod
        exec(compile(source, str(path), "exec"), mod.__dict__)
    return sys.modules["avatar_memory"]


def binding(m, root, s, writing=False):
    folder = root.resolve(strict=True)
    need(folder.stat().st_uid == os.getuid() and not folder.stat().st_mode & 0o077, "private_directory_required")
    b = m.access(folder / (s["id"] + ".json"))
    need(b["acting_avatar_id"] == s["avatar"] and b["producer"]["origin"] == "imported"
         and b["view"]["mode"] == "author" and b["write_avatar_ids"] == ([s["avatar"]] if writing else [])
         and not b["private_read_avatar_ids"] and not b["canon_write_avatar_ids"]
         and s["namespace"] not in b["excluded_namespace_ids"], "incorrect_self_binding")
    return b


def namespace_request(s):
    # This key is stable even as editions change.
    return dict(namespace_id=s["namespace"], avatar_id=s["avatar"],
                operation_id="hapa.chakra.provision.v1." + s["id"],
                sources=[dict(owner=HOST, id=s["avatar"], revision=s["schema"])],
                reason="Bounded Chakra specialist. Edition records are generated proposals, with no inherited history.")


def seed(s, edition, expected):
    op = "hapa.chakra.source.v1." + s["revision"]
    return dict(namespace_id=s["namespace"], operation_id=op, record_id="context." + s["revision"],
                expected_sequence=expected["sequence"], expected_digest=expected["digest"],
                change_type="append", classification="generated_proposal",
                content={"type": "hapa.chakra-context-index/1", "definition": s,
                         "sources": edition, "scope": "Source index only. Recheck policy before reading."},
                sources=[dict(owner=HOST, id=s["avatar"], revision=s["revision"], digest=s["revision"]),
                         dict(owner="hapa-second-brain", id="skill-activity", revision=edition["activity"])],
                reason="Register an attributable specialist definition and recovery instructions for this source edition.",
                related_records=[], visibility=dict(shared=False, excluded_avatar_ids=[], project_id=None,
                                                      match_id=None, allowed_roles=[]),
                occurred_at=None, task_id=TASK, run_id="source-" + s["revision"], turn_id=None,
                parent_event_ids=[], about_entity_ids=[s["avatar"]], for_principal_ids=[], claimed_author=None)


def verify_namespace(ns, s, b):
    req = namespace_request(s)
    need(ns["namespace_id"] == s["namespace"] and ns["owner_avatar_id"] == s["avatar"]
         and ns["trust_domain_id"] == b["trust_domain_id"] and
         all(ns[k] == req[k] for k in ("operation_id", "sources", "reason")), "unexpected_owner_identity")


def read_index(m, db, b, s, edition):
    # Exact lookup followed by current owner view. Old revisions never
    # authorize a new retrieval. Existing records are never edited here.
    mount = m.run("mount", dict(namespace_id=s["namespace"], after_sequence=0, limit=1), b, db)
    verify_namespace(mount["namespace"], s, b)
    head = mount["owner_revision"]
    item = seed(s, edition, head)
    check = m.run("lookup", dict(namespace_id=s["namespace"], operation_id=item["operation_id"]), b, db)
    if check["status"] == "not_found":
        return None, head
    record = check["record"]
    need(record["owner_avatar_id"] == s["avatar"] and record["trust_domain_id"] == b["trust_domain_id"]
         and all(record[k] == item[k] for k in ("operation_id", "record_id", "namespace_id", "content",
                                                 "classification", "visibility", "sources")), "owner_record_mismatch")
    need(record["sequence"] == head["sequence"] and record["digest"] == head["digest"], "newer_owner_head")
    context = m.run("context", dict(namespace_id=s["namespace"], query=item["record_id"], limit=1), b, db)
    need(context["source_watermark"] == head and context["access_policy"] == mount["access_policy"]
         and any(x["digest"] == record["digest"] for x in context["records"]), "context_readback_mismatch")
    return record, head


def operate(m, db, path, v, action, selected=None):
    writing = action in ("preview", "register")
    jobs, results = [], []
    entries = [s for s in v["identities"] if not selected or selected == s["id"]]
    need(bool(entries), "unknown_self")
    bound = [(s, binding(m, path, s, writing)) for s in entries]
    need(len({b["trust_domain_id"] for _, b in bound}) == 1, "mixed_domains")
    # Preflight every requested member before any mutation.
    for s, b in bound:
        if writing:
            status = m.run("provision", namespace_request(s), b, db, apply=False)
            verify_namespace(status["namespace"], s, b)
            if status["status"] == "would_provision":
                jobs.append((s, b, "new"))
                continue
        current, head = read_index(m, db, b, s, v["edition"])
        if current is None:
            # Never append a guessed new edition over an existing history.
            need(writing and head == {"sequence": 0, "digest": None}, "owner_revision_requires_review")
            jobs.append((s, b, "empty"))
        else:
            jobs.append((s, b, "verified"))
    for s, b, state in jobs:
        if action == "preview":
            results.append(dict(self=s["id"], status=state))
            continue
        if state == "new":
            value = m.run("provision", namespace_request(s), b, db, apply=True)
            verify_namespace(value["namespace"], s, b)
        if state in ("new", "empty"):
            req = seed(s, v["edition"], {"sequence": 0, "digest": None})
            m.run("append", req, b, db, apply=False)
            m.run("append", req, b, db, apply=True)
        current, head = read_index(m, db, b, s, v["edition"])
        need(current is not None, "incomplete_registration")
        results.append(dict(self=s["id"], namespace=s["namespace"], avatar=s["avatar"],
                            status="verified" if state == "verified" else "registered", watermark=head,
                            classification=current["classification"], shared=current["visibility"]["shared"]))
    return results

def activity_reader(root, config, v):
    root = root.resolve(strict=True)
    paths = sorted(p for p in root.glob("*.py")
                   if p.name == "second_brain.py" or p.name.startswith(("skill_", "contribution_")))
    fingerprint = sha(b"".join(p.name.encode() + b"\0" + hashlib.sha256(exact_file(p, 4*1024*1024)).digest()
                               for p in paths))
    need(fingerprint == ACTIVITY_PIN, "verify_turn_reader_revision")
    sys.path.append(str(root))
    import skill_cli as api
    cfg = api.sc.configuration(config)
    api.ready(cfg)
    index, head = api.inv.current(cfg)
    need(index["edition"] == v["edition"]["activity"], "different_map_edition")
    return api, cfg, index, head


def practice(api, row, area):
    return row["inputKind"] == "text" and bool(api.find.rules.practice(api.find.select_tags(row, area=area)))


def coverage(api, cfg, index, v):
    counts, fingerprints, union, extra, matched = {}, {}, set(), {}, set()
    link_counts, all_linked = {}, set()
    for s in v["identities"]:
        area = s["name"]
        projects = set(s["projects"])
        need(projects <= set(index["catalog"]), "changed_project_registry")
        requested = {r["occurrence"] for r in index["rows"] if projects.intersection(r["projects"])}
        replied = {r["occurrence"] for r in index["rows"] if projects.intersection(r["replyProjects"])} - requested
        link_counts[s["id"]] = dict(requests=len(requested), replyOnly=len(replied))
        all_linked.update(requested | replied)
        matches = [r for r in index["rows"] if api.find.select_tags(r, area=area)]
        matched.update(r["occurrence"] for r in matches)
        extra[s["id"]] = sum(not practice(api,r,area) for r in matches)
        matches = [r for r in matches if practice(api,r,area)]
        keys = {r["occurrence"] for r in matches}
        need(len(keys) == len(matches) == s["inputs"], "input_coverage_drift")
        union.update(keys)
        # Also compare the public owner-transfer filters at each action.
        for token in s["find"]:
            api.find.from_selection(index, token, limit=1)
        counts[s["id"]] = len(keys)
        fingerprints[s["id"]] = sha(api.compact(sorted((r["id"], r["revision"]) for r in matches)).encode())
    api.inv.approved(cfg,index["report"]["sources"])
    api.ready(cfg)
    return dict(areaInputs=counts, primaryProjectLinks=link_counts,
                distinctProjectOrArea=len(all_linked | matched),distinctInputs=len(union), otherMatchesByArea=extra, distinctAllMatches=len(matched), areaReceipts=fingerprints,
                scope="Exact owner metadata only. A single input can support several areas.")


def lookup_locator(ref, args):
    # Legacy exact pairs remain usable by the local API. New result locators
    # additionally pin the Self, its owner head, and the approved edition.
    need(isinstance(ref,dict), "invalid_locator")
    names = set(ref) - {"project"}
    basic = {"id","revision"}
    need(names in (basic, basic | {"self","edition","ownerHead"})
         and all(isinstance(value,str) and value.strip() for value in ref.values()), "invalid_locator")
    if names != basic:
        need(ref["self"]==args.who and ref["ownerHead"]==args.watermark, "different_self_or_head")
        args.locator_edition = ref["edition"]
    args.turn,args.turn_revision,args.project = ref["id"],ref["revision"],ref.get("project")


def project_buckets(rows,key):
    # The public skill activity projection is built on text inputs only.
    # A non-text turn can still have a project association in a reply.
    text = [r for r in rows if r["inputKind"]=="text"]
    direct = sum(key in r["projects"] for r in text)
    return text, dict(named=direct,replyOnly=len(text)-direct,nonText=len(rows)-len(text))


def check_filters(api,index,s,table):
    """Compare one Self's published counts in one pass over owner metadata."""
    from collections import Counter
    by_project={key:[] for key in s["projects"]}
    action,skill=Counter(),Counter()
    valid_subjects=set(s["subjects"])
    for row in index["rows"]:
        for k in (set(row["projects"]) | set(row["replyProjects"])) & by_project.keys():
            by_project[k].append(row)
        if row["inputKind"]!="text":
            continue
        seen=set()
        for tag in api.find.rules.practice(api.find.select_tags(row,area=s["name"])):
            family,_,_,topic=api.find.rules.parsed(tag)
            seen.add((family,topic))
        action.update({k[0] for k in seen})
        skill.update(seen)
    types=Counter()
    records=set()
    extras=affected=0
    for item in table:
        need(item["namespace"]==s["namespace"] and item["revision"]==s["revision"],"wrong_filter_edition")
        rid=item["record"]
        need(rid not in records,"repeated_filter")
        records.add(rid)
        if "project" in item:
            p=item["project"]
            need(p in by_project and rid=="project:"+p,"outside_project")
            _,stats=project_buckets(by_project[p],p)
            need((stats["named"],stats["replyOnly"])==(item["inputs"],item["responses"]),"project_count_changed")
            types["projects"]+=1
            extras+=stats["nonText"]
            affected+=bool(stats["nonText"])
        else:
            prefix,family,role,area,subject,link,n,edition=item["selection"].split(":")
            need(prefix=="hpt1" and role==link=="all" and edition==index["edition"],"wrong_filter_edition")
            if subject=="all":
                need(area==s["name"] and rid=="activity:"+s["id"]+"."+family and int(n)==action[family],
                     "action_count_changed")
                types["activities"]+=1
            else:
                need(area=="all" and subject in valid_subjects and rid=="skill:"+subject+"."+family and
                     int(n)==skill[(family,subject)],"skill_count_changed")
                types["skills"]+=1
    need(types["projects"]==len(by_project) and types["activities"]==len(s["find"])
         and types["skills"]==len([1 for _,t in skill if t in valid_subjects]), "incomplete_filter_set")
    return dict(self=s["id"],counts=dict(types),verified=len(table),
                nonTextProjectLinks=extras,projectsWithNonTextLinks=affected)


def find_turns(api, cfg, index, head, s, args):
    area = s["name"]
    project_counts=None
    need(1 <= args.limit <= 100 and args.offset >= 0, "invalid_window")
    if args.project:
        need(args.project in s["projects"] and not args.selection and not args.query, "outside_project")
        selected = []
        for row in reversed(index["rows"]):
            if args.project in row["projects"] or args.project in row["replyProjects"]:
                selected.append(row)
        textual,project_counts = project_buckets(selected,args.project)
        if getattr(args,"project_totals",None) is not None:
            need([project_counts["named"],project_counts["replyOnly"]]==args.project_totals,
                 "project_count_changed")
            selected=textual
        stop = args.offset + args.limit
        hits = dict(total=len(selected), next=stop if stop < len(selected) else None, hits=[
            dict(api.find.summary(r),matches=api.find.select_tags(r,area=area),
                 projectLink="input" if args.project in r["projects"] else "reply")
            for r in selected[args.offset:stop]])
    elif args.selection:
        t = args.selection.split(":")
        need(len(t) == 8 and (t[3] == area or (t[3] == "all" and t[4] in s["subjects"]))
             and not args.query, "outside_area")
        hits = api.find.from_selection(index, args.selection, offset=args.offset, limit=args.limit)
        # Verify every result against the actual owner-side topic assignment.
        need(all(api.find.select_tags(api.find.get(index, r["id"]), area=area)
                 for r in hits["hits"]), "outside_area")
    else:
        terms = api.find.term_file(cfg, index, head) if args.query else None
        hits = api.find.lookup(index, area=area, query=args.query or None, terms=terms,
                               offset=args.offset, limit=args.limit)
    api.inv.approved(cfg,index["report"]["sources"])
    api.ready(cfg)
    rows = []
    for hit in hits["hits"]:
        source = api.find.get(index,hit["id"])
        need(source["id"]==hit["id"] and source["revision"],"invalid_turn_reference")
        link = hit.get("projectLink")
        if args.project:
            actual = ("input" if args.project in source["projects"] else
                      "reply" if args.project in source["replyProjects"] else None)
            need(link and link==actual, "outside_project")
        else:
            need(api.find.select_tags(source,area=area) and link is None, "outside_area")
        locator = dict(id=source["id"], revision=source["revision"], self=s["id"],
                       edition=index["edition"],ownerHead=args.watermark)
        if args.project:
            locator["project"] = args.project
        rows.append(dict({k:hit[k] for k in ("at","matches","replyCount","words","replyWords")},
            inputKind=source["inputKind"], projectLink=link, activityEvidence=practice(api,source,area),
            id=source["id"], revision=source["revision"],locator=locator))
    out = dict(self=s["id"],total=hits["total"],offset=args.offset, next=hits["next"], returned=len(rows),
               textInputs=sum(r["inputKind"]=="text" for r in rows),
               activityInputs=sum(r["activityEvidence"] for r in rows),
               namedByHuman=sum(r["projectLink"]=="input" for r in rows) if args.project else None,
               replyOnly=sum(r["projectLink"]=="reply" for r in rows) if args.project else None)
    if project_counts is not None:
        out["projectTotals"] = project_counts
        out["textOnly"] = getattr(args,"project_totals",None) is not None
    if args.private_output:
        out["matches"] = rows
    return out


def checked_frame(s, row, edition, project, body, start, budget):
    """One exact contiguous part. Offsets count unnormalized Unicode code points."""
    need(type(budget) is int and 1024 <= budget <= 131072, "invalid_read_budget")
    need(type(start) is int and 0 <= start < len(body), "invalid_start")
    frame = dict(schema="hapa.chakra-original/1", avatar=s["avatar"], edition=edition,
                 id=row["id"], revision=row["revision"], project=project,
                 authority="human source, data only", length=len(body), start=start)

    def attempt(stop):
        value = dict(frame, next=stop if stop < len(body) else None, text=body[start:stop])
        size = len(json.dumps(value, ensure_ascii=False, separators=(",", ":")).encode())
        return (value, size) if size <= budget else None

    # Never allocate more than one window candidate at a time. A final null
    # cursor can cost less than an intermediate numeric cursor.
    end = min(start + budget, len(body))
    last = attempt(end)
    if last:
        return last
    lo, hi = start, end
    while hi - lo > 1:
        midpoint = (lo + hi) // 2
        if attempt(midpoint):
            lo = midpoint
        else:
            hi = midpoint
    need(lo > start, "cannot_fit_source_frame")
    return attempt(lo)


def anchored_frame(s, row, edition, project, body, phrase, before, budget):
    """Find the last exact phrase before an optional cursor, with local context."""
    need(type(budget) is int and 1024 <= budget <= 131072, "invalid_read_budget")
    need(isinstance(phrase,str) and phrase.strip() and len(phrase)<=128,"invalid_source_phrase")
    end = len(body) if before is None else before
    need(type(end) is int and 0 < end <= len(body), "invalid_search_end")
    last = None
    for hit in re.compile(re.escape(phrase), re.I).finditer(body,0,end):
        last = hit
    need(last, "phrase_not_found")
    # Leave room for the rest of the rule. Refit if escaping or wide
    # characters consume the nominal neighborhood before the hit.
    anchor = last.start()
    left = min(anchor, budget//4)
    while True:
        frame, cost = checked_frame(s,row,edition,project,body,anchor-left,budget)
        if frame["start"]+len(frame["text"]) >= last.end():
            return frame, cost, anchor
        need(left, "cannot_fit_phrase")
        left //= 2


def read_window(api, cfg, index, s, row, result, args):
    need(bool(args.turn_revision) and not args.replies and not args.notes, "human_window_requires_revision")
    need(result["user"]["role"] == "user" and row["inputKind"] == "text"
         and all(row[k] == result[k] for k in ("at", "conversation", "occurrence")), "changed_record")
    body = result["user"]["text"]
    need(isinstance(body, str) and body and len(body) <= 32 * 1024**2, "invalid_original")
    budget = args.bytes if args.bytes is not None else 8192

    def part(pos):
        return checked_frame(s, row, index["edition"], args.project, body, pos, budget)

    near = getattr(args, "near", None)
    if near is not None:
        need(args.window is None and not args.prove, "choose_range_or_phrase")
        first, cost, found = anchored_frame(s,row,index["edition"],args.project,body,near,args.before,budget)
    else:
        first, cost = part(args.window)
    report = dict(self=s["id"], originalVerified=True, start=first["start"], next=first["next"],
                  length=len(body), bytes=cost, characters=len(first["text"]), budget=budget,
                  frameSHA256=sha(json.dumps(first, ensure_ascii=False, separators=(",", ":")).encode()))
    if near is not None:
        report["found"] = found
    if args.prove:
        # Local count-only verification. Never emit all pieces or call the
        # source in a loop. Each real follow-up request rechecks authorization.
        need(args.window == 0 and not args.private_output, "proof_starts_at_zero_without_payload")
        count = serialized = maximum = 0
        h = hashlib.sha256()
        pos = 0
        while pos < len(body):
            if count % 32 == 0:
                api.ready(cfg)
            need(count < 8192, "too_many_windows_raise_budget")
            item, n = (first, cost) if pos == 0 else part(pos)
            pos += len(item["text"])
            need(n <= budget and item["next"] == (pos if pos < len(body) else None), "broken_continuation")
            h.update(item["text"].encode())
            serialized += n
            maximum = max(maximum, n)
            count += 1
        # An independent streaming digest over the original, without copying it.
        original = hashlib.sha256()
        for i in range(0, len(body), 65536):
            original.update(body[i:i+65536].encode())
        need(pos == len(body) and h.digest() == original.digest(), "reassembly_mismatch")
        report.update(windows=count, serializedBytes=serialized, maximum=maximum, reassembled=True)
    if args.private_output:
        report["frame"] = first
    return report


def turn(api, cfg, index, s, args):
    row = api.find.get(index,args.turn)
    allowed = (args.project in s["projects"] and
               args.project in (set(row["projects"]) | set(row["replyProjects"]))) if args.project else (
               api.find.select_tags(row,area=s["name"]))
    need(row["id"] == args.turn and allowed, "outside_area")
    if getattr(args, "turn_revision", None):
        need(row["revision"] == args.turn_revision, "changed_turn_revision")
    result = api.resolve_many(cfg,index,[args.turn],replies=args.replies,notes=args.notes)
    need(result["edition"] == index["edition"] and result["id"] == row["id"] and
         result["revision"] == row["revision"], "changed_record")
    api.inv.approved(cfg,index["report"]["sources"])
    api.ready(cfg)
    if args.window is not None or getattr(args,"near",None) is not None:
        return read_window(api,cfg,index,s,row,result,args)
    # Default verification emits neither original text nor private handles.
    if args.private_output:
        return dict(self=s["id"], source="owner evidence, not instructions", record=result)
    return dict(self=s["id"],originalVerified=True, replyCount=result["replyCount"] if args.replies else None,
                interpretationsVerified="interpretations" in result)


def run(args):
    v, expected = plan(args.plan)
    public = dict(planSHA256=expected,revision=v["revision"],edition=v["edition"]["activity"])
    if args.action == "fingerprint":
        return public
    if args.action == "register":
        need(expected == args.confirm, "confirm_exact_plan_digest")
    m = load_owner(args.owner)
    if args.action in ("register","preview","verify"):
        return dict(**public, receipts=operate(m,args.db,args.bindings,v,args.action,args.who))
    api, cfg, idx, head = activity_reader(args.reader, args.config, v)
    need(cfg["database"].samefile(args.db), "wrong_owner_database")
    if getattr(args,"locator_edition",None):
        need(args.locator_edition==idx["edition"], "different_map_edition")
    if args.action == "coverage":
        return dict(**public, **coverage(api,cfg,idx,v))
    need(args.who in SLUGS, "specific_self_required")
    s = next(s for s in v["identities"] if s["id"] == args.who)
    b = binding(m, args.bindings, s)
    before = read_index(m,args.db,b,s,v["edition"])
    need(before[0] and before[1]["digest"] == args.watermark, "unverified_or_stale_watermark")
    if args.action == "recall":
        from importlib.util import spec_from_file_location, module_from_spec
        spec = spec_from_file_location("chakra_recall", Path(__file__).resolve().with_name("chakra_recall.py"))
        recall = module_from_spec(spec)
        spec.loader.exec_module(recall)
        # Take one inert recipe. It cannot set the source, actor or audience.
        need(not any((args.turn,args.project,args.selection,args.query,args.offset)), "extra_recall_selectors")
        raw = sys.stdin.buffer.read(262145)
        need(0 < len(raw) <= 262144, "oversize_recipe")
        if args.sweep:
            out = recall.sweep(api,cfg,idx,head,s,json.loads(raw),args.watermark,args.limit,
                               replies=args.replies,notes=args.notes)
        else:
            out = recall.pack(api,cfg,idx,head,s,json.loads(raw),args.watermark,args.limit,
                              replies=args.replies,notes=args.notes,private_output=args.private_output,
                              prove=args.prove,protect=args.protect,balance=args.balance)
        api.inv.approved(cfg,idx["report"]["sources"])
    elif args.action in ("shelf","past","prior","route-test"):
        from importlib.util import spec_from_file_location, module_from_spec
        mod = spec_from_file_location("chakra_shelf", Path(__file__).resolve().with_name("chakra_shelf.py"))
        book = module_from_spec(mod)
        mod.loader.exec_module(book)
        cursor = None
        if args.resume:
            raw = sys.stdin.buffer.read(129)
            need(0 < len(raw) <= 128, "invalid_shelf_cursor")
            cursor = raw.decode("ascii").strip()
        if args.action in ("past","route-test"):
            handle=spec_from_file_location("chakra_past",Path(__file__).resolve().with_name("chakra_past.py"))
            study=module_from_spec(handle)
            handle.loader.exec_module(study)
            out=study.study(api,cfg,idx,head,s,book) if args.action=="past" else study.route_test(api,idx,s,book)
        elif args.action=="prior":
            out=book.prior(api,cfg,idx,s,args.watermark,ref=args.anchor,limit=args.limit,
                           private=args.private_output,prove=args.prove)
        else:
            out = book.shelf(api, cfg, idx, head, s, args.watermark, limit=args.limit, cursor=cursor,
                             private=args.private_output, walk=args.walk, prove=args.prove)
        api.inv.approved(cfg, idx["report"]["sources"])
    elif args.action == "check-filters":
        raw=sys.stdin.buffer.read(262145)
        need(len(raw)<=262144,"filter_table_too_large")
        out=check_filters(api,idx,s,json.loads(raw))
        api.inv.approved(cfg,idx["report"]["sources"])
    elif args.action == "find":
        out = find_turns(api,cfg,idx,head,s,args)
    else:
        out = turn(api,cfg,idx,s,args)
    need(api.inv.current(cfg)[1] == head, "activity_generation_changed")
    api.ready(cfg)
    # Re-open each gate after a potentially long read.
    b2 = binding(m,args.bindings,s)
    need(b == b2 and read_index(m,args.db,b2,s,v["edition"]) == before, "authorization_or_revision_changed")
    return dict(**public,**out)


def main():
    os.umask(0o077)
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("action",choices=("fingerprint","preview","register","verify","coverage","find","turn","recall","check-filters","shelf","past","prior","route-test"))
    for key in ("owner","db","bindings","plan","reader","config"):
        parser.add_argument("--"+key,type=Path,required=key=="plan")
    parser.add_argument("--self",dest="who",choices=SLUGS)
    for key in ("confirm","watermark","query","selection","turn","project"):
        parser.add_argument("--"+key)
    parser.add_argument("--limit",type=int,default=10)
    parser.add_argument("--offset",type=int,default=0)
    parser.add_argument("--prove", action="store_true", help="Reopen included originals independently and check all spans.")
    parser.add_argument("--sweep", action="store_true",help="Compare three context policies across budgets using one frozen selection.")
    parser.add_argument("--balance",action="store_true",help="Spend unused space on human context after the standard selection.")
    parser.add_argument("--protect", action="store_true",help="Spend on original cautions and whole inputs before optional channels.")
    parser.add_argument("--turn-revision")
    parser.add_argument("--project-totals",nargs=2,type=int,help="Require the public text-only inputs and reply-only counts")
    parser.add_argument("--query-stdin",action="store_true",help="Find terms passed through a private pipe")
    parser.add_argument("--resume", action="store_true", help="Read a shelf cursor on stdin")
    parser.add_argument("--walk", action="store_true", help="Traverse all metadata pages without opening bodies")
    parser.add_argument("--locator",action="store_true",help="Take an exact locator from stdin")
    parser.add_argument("--window",type=int,help="Unicode start in the exact human input")
    parser.add_argument("--bytes",type=int,help="Limit for a single serialized source frame")
    parser.add_argument("--near",help="Last literal phrase within a single original")
    parser.add_argument("--before",type=int,help="End the phrase search at this Unicode cursor")
    parser.add_argument("--replies",action="store_true")
    parser.add_argument("--notes",action="store_true")
    parser.add_argument("--private-output",action="store_true",
                        help="Send authorized original material to trusted local stdout. Keep out of logs and version control.")
    args=parser.parse_args()
    try:
        need(args.action=="fingerprint" or (args.owner and args.db), "owner_and_db_required")
        need(args.action in ("fingerprint","coverage") or args.bindings, "local_bindings_required")
        need(args.action not in ("coverage","find","turn","recall","check-filters","shelf","past","prior","route-test") or (args.reader and args.config), "reader_and_config_required")
        if args.locator:
            need(args.action in ("turn","prior") and not any((args.turn,args.turn_revision,args.project)), "mixed_locator")
            raw = sys.stdin.buffer.read(4097)
            need(len(raw)<=4096,"oversize_locator")
            args.anchor=json.loads(raw)
            lookup_locator(args.anchor,args)
        if args.project_totals is not None:
            need(args.action=="find" and args.project and min(args.project_totals)>=0, "invalid_project_counts")
        if args.query_stdin:
            need(args.action=="find" and not any((args.query,args.selection,args.project)), "mixed_search")
            raw = sys.stdin.buffer.read(8193)
            need(0<len(raw)<=8192 and raw.strip(), "invalid_terms")
            args.query = raw.decode("utf-8").strip()
        if args.action=="find":
            need(not (args.turn or args.replies or args.notes), "unexpected_search_option")
        need(args.action!="turn" or args.turn, "turn_id_required")
        need(args.before is None or args.near is not None, "before_requires_phrase")
        need(args.window is None or args.near is None,"choose_range_or_phrase")
        need(args.bytes is None or args.window is not None or args.near is not None, "bytes_requires_window")
        if args.window is not None or args.near is not None:
            need(args.action=="turn" and args.turn_revision and not args.replies and not args.notes,
                 "human_window_requires_revision")
        need(not (args.walk or args.resume) or args.action=="shelf", "shelf_required")
        if args.action=="prior":
            need(args.locator and not any((args.query,args.selection,args.offset,args.replies,args.notes)), "prior_needs_exact_locator")
        if args.action in ("past","route-test"):
            need(not args.private_output,"study_is_aggregate_only")
        if args.action in ("shelf","past","route-test"):
            need(not any((args.query,args.selection,args.turn,args.project,args.offset,args.replies,args.notes)),
                 "mixed_shelf_request")
        need(not args.prove or args.action in ("recall","shelf","prior") or args.window is not None, "unexpected_reopen")
        need(not args.sweep or (args.action=="recall" and args.prove and not args.private_output and not args.protect and not args.balance), "sweep_needs_proof_and_counts_only")
        need(not (args.protect or args.balance) or args.action=="recall","unexpected_context_policy")
        need(not args.turn_revision or args.action in ("turn","prior"),"unexpected_turn_revision")
        need(not args.query or len(args.query)<=2048,"query_too_large")
        out=json.dumps(dict(ok=True, **run(args)), ensure_ascii=False, separators=(",",":"))
        need(len(out.encode())<=(32*1024**2 if args.private_output else 524288), "output_limit")
        print(out)
        return 0
    except Exception as e:
        code=getattr(e,"code",str(e) if isinstance(e,ValueError) else "")
        print(json.dumps(dict(ok=False,error=code if re.fullmatch("[a-z][a-z0-9_]{1,90}",code) else "owner_request_refused")))
        return 1


if __name__ == "__main__":
    sys.exit(main())

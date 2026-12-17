"""Read a single registered Self's union of links without duplicating turns.

The cursor proves which result set and boundary to resume. It is a checksum,
never a credential. The parent adapter reopens the authorized edition on each
request. This module has no file or database path of its own.
"""
from collections import Counter
from datetime import datetime, timezone
from hashlib import sha256
import json
import re


def need(ok, code):
    if not ok:
        raise ValueError(code)


def digest(value):
    return sha256(json.dumps(value, sort_keys=True, separators=(",", ":"),
                             ensure_ascii=False).encode()).hexdigest()


def instant(row):
    if not row["at"]:
        return None
    value = datetime.fromisoformat(row["at"])
    need(value.tzinfo is not None, "missing_time_zone")
    return value.astimezone(timezone.utc)


def order(entry):
    r = entry["row"]
    t = instant(r)
    return (t is None, t, r["id"])


def collect(api, index, s):
    projects = set(s["projects"])
    need(projects <= set(index["catalog"]), "changed_project_registry")
    rows, handles, occurrences = [], set(), set()
    for row in index["rows"]:
        # Check ambiguity against the complete index, including rows outside
        # this area. An old alias cannot supersede an original identifier.
        keys = {row["id"], *row.get("aliases", [])}
        need(not keys & handles and row["occurrence"] not in occurrences,
             "ambiguous_source_identity")
        handles.update(keys)
        occurrences.add(row["occurrence"])
        tags = api.find.select_tags(row, area=s["name"])
        direct = sorted(projects.intersection(row["projects"]))
        indirect = sorted(projects.intersection(row["replyProjects"]) - set(direct))
        if not (tags or direct or indirect):
            continue
        practiced = row["inputKind"] == "text" and bool(api.find.rules.practice(tags))
        via = ("practice" if practiced else "context" if tags else
               "inputProject" if direct else "replyProject")
        rows.append(dict(row=row, via=via, tags=sorted(tags), direct=direct, indirect=indirect))
    need(sum(x["via"] == "practice" for x in rows) == s["inputs"], "activity_changed")
    rows.sort(key=order)
    return rows


def details(rows):
    kinds = Counter(x["via"] for x in rows)
    return dict(total=len(rows), paths={k: kinds[k] for k in
                ("practice", "context", "inputProject", "replyProject")},
                areaLinks=sum(len(x["tags"]) for x in rows),
                humanProjectLinks=sum(len(x["direct"]) for x in rows),
                replyProjectLinks=sum(len(x["indirect"]) for x in rows),
                namedByHuman=sum(bool(x["direct"]) for x in rows),
                replyOnly=sum(bool(x["indirect"] and not x["direct"]) for x in rows),
                nonText=sum(x["row"]["inputKind"] != "text" for x in rows),
                hasPair=sum(bool(x["row"]["paired"]) for x in rows),
                undated=sum(not x["row"]["at"] for x in rows),
                interval=sum(x["row"]["timeBasis"] == "interval" for x in rows))


def metadata(record, who, edition, owner):
    r = record["row"]
    ref = dict(id=r["id"], revision=r["revision"], self=who, edition=edition, ownerHead=owner)
    if not record["tags"]:
        ref["project"] = (record["direct"] or record["indirect"])[0]
    return dict(at=r["at"], timeBasis=r["timeBasis"], inputKind=r["inputKind"],
                replyCount=r["replyCount"], via=record["via"], locator=ref,
                tags=record["tags"], direct=record["direct"], replyOnly=record["indirect"])


def token(pin, pos):
    return "cs1.%d.%s" % (pos, digest([pin, pos]))


def resume(pin, length, cursor):
    if cursor is None:
        return 0
    match = re.fullmatch(r"cs1\.([1-9][0-9]{0,7})\.[0-9a-f]{64}", cursor)
    need(match, "invalid_shelf_cursor")
    pos = int(match[1])
    need(pos < length and cursor == token(pin, pos), "changed_or_stale_shelf")
    return pos


def page(rows, pin, cursor, limit):
    start = resume(pin, len(rows), cursor)
    stop = min(len(rows), start + limit)
    return start, rows[start:stop], token(pin, stop) if stop < len(rows) else None


def exact(api, cfg, index, block):
    need(1 <= len(block) <= 24, "verify_up_to_24_at_once")
    value = api.resolve_many(cfg, index, [x["row"]["id"] for x in block],
                             replies=False, notes=False)
    turns = [value] if len(block) == 1 else value["turns"]
    need(len(turns) == len(block), "missing_original")
    for entry, packet in zip(block, turns):
        r = entry["row"]
        need(packet["edition"] == index["edition"] and packet["user"]["role"] == "user"
             and all(packet[k] == r[k] for k in
                     ("id", "revision", "occurrence", "at", "conversation", "inputKind")),
             "changed_record")
    return turns


def shelf(api, cfg, index, head, s, owner, *, limit, cursor=None, private=False,
          walk=False, prove=False):
    need(1 <= limit <= 100 and (not prove or limit <= 24), "invalid_shelf_limit")
    need(not walk or (not prove and not private and cursor is None), "walk_is_metadata_only")
    rows = collect(api, index, s)
    def key(x):
        r = x["row"]
        return [r["id"], r["revision"], r["occurrence"]]
    # Bind both membership and link types, including reply-only associations.
    signature = digest([[key(x), x["via"], x["tags"], x["direct"], x["indirect"]]
                        for x in rows])
    pin = digest(["hapa.chakra-shelf/1", index["edition"], head, owner, s, signature])
    base = dict(self=s["id"], schema="hapa.chakra-shelf/1", **details(rows), membership=signature)
    if walk:
        # Compare an actual cursor walk to direct enumeration. Keep only
        # opaque ID/revision tuples in RAM. No originals or labels are returned.
        checked, pages = [], 0
        while rows:
            start, block, cursor = page(rows, pin, cursor, limit)
            need(start == len(checked) and block, "shelf_gap")
            checked.extend(key(r) for r in block)
            pages += 1
            if cursor is None:
                break
        need(checked == list(map(key, rows)), "shelf_parity_error")
        return dict(base, pages=pages, pageSize=limit, checked=len(checked),
                    ordered=digest(checked), next=None, verifiedOriginals=None)
    start, block, after = page(rows, pin, cursor, limit)
    verified = len(exact(api, cfg, index, block)) if prove and block else 0 if prove else None
    result = dict(base, offset=start, returned=len(block), next=after,
                  page=details(block), verifiedOriginals=verified)
    if private:
        result["matches"] = [metadata(x, s["id"], index["edition"], owner) for x in block]
    return result


def anchored(linked, anchor, *, subset=None, lag=None):
    """Exact source chronology, newest first. Equal clocks never imply order."""
    when = instant(anchor)
    need(when and anchor["timeBasis"] == "source", "source_timestamp_required")
    result = []
    for x in reversed(linked):
        r = x["row"]
        if subset is not None and r["occurrence"] not in subset:
            continue
        if (x["via"] != "practice" or r["conversation"] != anchor["conversation"]
            or r["position"] >= anchor["position"] or r["timeBasis"] != "source"):
            continue
        at = instant(r)
        if at and at < when and (not lag or when-at >= lag):
            result.append(x)
    return result


def prior(api,cfg,index,s,owner,*,ref,limit,private=False,prove=False):
    need(set(ref) in ({"id","revision","edition","ownerHead","self"},
         {"id","revision","edition","ownerHead","self","project"}) and ref["edition"]==index["edition"]
         and ref["ownerHead"]==owner and ref["self"]==s["id"], "full_locator_required")
    need(1<=limit<=(24 if prove else 100),"invalid_shelf_limit")
    linked=collect(api,index,s)
    seed=api.find.get(index,ref["id"])
    hit=next((x for x in linked if x["row"]["id"]==ref["id"]),None)
    need(hit and hit["row"]==seed and seed["revision"]==ref["revision"],"changed_or_unscoped_anchor")
    if "project" in ref:
        need(ref["project"] in hit["direct"] + hit["indirect"], "outside_project")
    else:
        need(hit["tags"], "outside_area")
    rows=anchored(linked,seed)
    block=rows[:limit]
    checked=len(exact(api,cfg,index,block)) if prove and block else 0 if prove else None
    value=dict(schema="hapa.chakra-prior/1", self=s["id"],total=len(rows),returned=len(block),
               verifiedOriginals=checked,order="earlier-source-inputs-newest-first",
               status="matched" if rows else "no-earlier-activity")
    if private:
        value["matches"]=[metadata(x,s["id"],index["edition"],owner) for x in block]
    return value

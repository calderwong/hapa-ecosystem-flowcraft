"""Read through registered Selves. A private question runs on the owner's Mac.
No conversation journal, network, browser driver, model tools or writes to a source.
"""
import argparse
import contextlib
import fcntl
from hashlib import sha256
from importlib.util import module_from_spec, spec_from_file_location
import json
import os
from pathlib import Path
import re
import sys
import time

HERE = Path(__file__).resolve().parent
SCHEMA = "hapa.chakra-consult/1"
WINDOW = 2400
MAX_BODY = 768 * 1024


def local(name):
    p = HERE / (name + ".py")
    if p.is_symlink() or name not in ("forge_attribution", "chakra_recall", "chakra_consult_model"):
        raise ValueError("untrusted_local_module")
    module = module_from_spec(spec_from_file_location(name, p))
    module.__spec__.loader.exec_module(module)
    return module


H, R = local("forge_attribution"), local("chakra_recall")
need, wire, key = H.need, H.wire, H.A.key


def exact(n, low, high):
    return type(n) is int and low <= n <= high


def fields(o, names):
    return type(o) is dict and set(o) == set(names.split())


def validate(access, obj):
    need(fields(obj, "schema revision edition task layers limit policy teams") and obj["schema"] == SCHEMA
         and obj["edition"] == access.index["edition"] and obj["revision"] == access.plan["revision"],
         "wrong_memory_question")
    need(obj["layers"] in ("inputs", "replies", "notes") and obj["policy"] in ("standard", "protect", "balance")
         and (exact(obj["limit"], 1, 4) or obj["limit"]=="six") and type(obj["task"]) is str and 1 <= len(obj["task"]) <= 1500
         and type(obj["teams"]) is list and 1 <= len(obj["teams"]) <= 2, "unknown_scope")
    seen = set()
    for t in obj["teams"]:
        need((fields(t, "budget members") or (fields(t, "budget members widen") and t["widen"] is True
             and obj["limit"]!=1 and type(t["members"]) is list and len(t["members"])>1))
             and exact(t["budget"], 3072, 393216)
             and t["budget"] == obj["teams"][0]["budget"] and type(t["members"]) is list
             and 1 <= len(t["members"]) <= 3 and key(t) not in seen, "invalid_side")
        seen.add(key(t))
        people = set()
        for member in t["members"]:
            s = identity(access, member["who"])
            R.intent(access.api, access.index, s, member)
            need(member["who"] not in people and member["front"]["task"] == obj["task"]
                 and member["budget"] >= 3072, "invalid_member")
            people.add(s["id"])
        need(sum(r["budget"] for r in t["members"]) <= t["budget"], "excess_context")


def identity(access, who):
    need(who in H.owner.SLUGS, "no_identity")
    people=[s for s in access.plan["identities"] if s["id"] == who]
    need(len(people)==1,"unknown_identity")
    return people[0]


@contextlib.contextmanager
def approved(access, s):
    access.guard(s, True)
    access.boundary.decoder = access.cfg["decoder"]
    try:
        yield
    finally:
        access.boundary.decoder = None
    access.guard(s, True)


def references(rows, who):
    """Join every H, R and N span to one exact source for the operator alone."""
    quotes = []
    for i, row in enumerate(rows, 1):
        def add(letter, span, part=None, suffix=""):
            start, total, text = span
            need(type(text) is str and text and exact(total, len(text), 128*1024**2)
                 and exact(start, 0, total - len(text)), "invalid_source_span")
            ref = dict(who=who, id=row["id"], revision=row["revision"], project=row.get("project"),
                       letter=letter, part=part, start=start, length=total, size=len(text),
                       checksum=sha256(text.encode()).hexdigest())
            quotes.append(dict(label=letter+str(i)+suffix, at=row["at"], text=text, ref=ref))
        add("H", row["human"])
        for j, q in enumerate(row.get("cautions", []), 1):
            add("H", q, suffix="."+str(j))
        if "response" in row:
            part, quote = row["response"]
            add("R", quote, part)
        if "interpretation" in row:
            *note, quote = row["interpretation"]
            add("N", quote, note)
    return quotes


def select_source(record, ref):
    letter = ref["letter"]
    if letter == "H":
        need(ref["part"] is None and record["user"]["role"] == "user", "not_user")
        source = record["user"]
    elif letter == "R":
        need(exact(ref["part"], 1, len(record["replies"])), "reply_part")
        source = record["replies"][ref["part"]-1]
        need(source["role"] == "assistant", "wrong_speaker")
    else:
        need(letter == "N" and type(ref["part"]) is list and len(ref["part"]) == 4, "unknown_channel")
        notes = [q for q in record["interpretations"] if q["basis"] != "partial"
                 and [q[k] for k in ("lane","id","revision","basis")] == ref["part"]]
        need(len(notes)==1, "changed_interpretation")
        source = notes[0]
    body = source["text"]
    start, n = ref["start"], ref["size"]
    need(exact(n,1,len(body)) and len(body) == ref["length"] and exact(start,0,len(body)-n)
         and sha256(body[start:start+n].encode()).hexdigest() == ref["checksum"], "changed_excerpt")
    return body


def follow(access, obj, details):
    need(fields(obj, "schema revision edition ref position") and obj["schema"] == SCHEMA
         and obj["edition"] == access.index["edition"] and obj["revision"] == access.plan["revision"],
         "stale_turn")
    ref = obj["ref"]
    need(fields(ref, "who id revision project letter part start length size checksum")
         and (ref["project"] is None or type(ref["project"]) is str and ref["project"]), "invalid_reference")
    s = identity(access, ref["who"])
    args = argparse.Namespace(turn=ref["id"], turn_revision=ref["revision"], project=ref["project"],
        private_output=True, window=None, replies=ref["letter"]=="R", notes=ref["letter"]=="N")
    with approved(access,s):
        raw = H.owner.turn(access.api,access.cfg,access.index,s,args)["record"]
        need(raw["revision"] == ref["revision"], "source_changed")
        body = select_source(raw,ref)
    start = obj["position"]
    need(exact(start,0,len(body)-1),"invalid_position")
    frame = body[start:start+WINDOW]
    result = dict(checked=True,position=start,length=len(body),characters=len(frame))
    if details:
        result["text"] = frame
    return result


def per_member(limit, count):
    need(exact(count,1,3) and (limit=="six" or exact(limit,1,4)),"invalid_coverage")
    return 6//count if limit=="six" else limit


def project_links(index, find, records, target, layers, restricted):
    """Per-input name associations from the frozen index. Quotation coverage can differ."""
    links = []
    for record in records:
        row = find(index, record["id"])
        need(row["id"] == record["id"] and row["revision"] == record["revision"]
             and row["inputKind"] == "text", "project_source_changed")
        if target in row["projects"]:
            link = "input"
        elif layers != "inputs" and target in row["replyProjects"]:
            link = "reply" if "response" in record else "reply_not_packed"
        else:
            link = "other"
        need(not restricted or link != "other", "project_filter_mismatch")
        links.append(link)
    return links


def get_member(access, req, opts, covered=None, project=None):
    who = req["who"]
    s = identity(access,who)
    wm = access.v["watermarks"][who]
    policy = opts["policy"]
    empty = dict(who=who, bytes=0, returned=0, checked=0, whole=0, budget=req["budget"])
    with approved(access,s):
        if req["budget"] <= R.size(R.header(access.index, s, req, wm, policy=="protect"))+120:
            return dict(empty,status="increase_context"), None
        packet = R.pack(access.api,access.cfg,access.index,access.head,s,req,wm,opts["limit"],
            replies=opts["layers"] in ("replies","notes"),notes=opts["layers"]=="notes",
            private_output=True,prove=True,protect=policy=="protect",balance=policy=="balance",covered=covered)
    if packet["status"] != "packed":
        need(packet["status"] in ("no_match","no_original_fits"), "bad_state")
        return dict(empty,status=packet["status"]), None
    proof = packet["reopened"]
    n = packet["returned"]
    memory = packet["packet"]["memory"]
    need(memory["namespace"] == s["namespace"] and memory["head"] == wm and n == len(memory["records"])
         and n == proof["human"] and proof["response"] == packet["responsesIncluded"]
         and proof["interpretation"] == packet["notesIncluded"] and 0 < n <= opts["limit"], "missing_original")
    data = dict(who=who, status="packed", budget=req["budget"], bytes=packet["bytes"],
                checked=n, returned=n, whole=packet["wholeInputs"], replies=proof["response"],
                notes=proof["interpretation"], kept=packet["retainedCues"], cues=packet["cueSentences"])
    if project:
        need(project in s["projects"], "wrong_project_owner")
        data["projectLinks"] = project_links(access.index, access.api.find.get,
            memory["records"], project, opts["layers"], req.get("target") == project)
    return data, references(memory["records"],who)


def stop_if_held(access, work, deadline):
    need(time.monotonic()<deadline and not (work/"STOP").exists(), "stopped")
    access.api.ready(access.cfg)


def compute(access, request, work, harness, mode, details, deadline):
    validate(access,request)
    rows, subjects, jobs, groups = [], set(), [], []
    # Check both selections against the same named project. Keep those labels
    # outside the prompt so the diagnostic cannot supply an answer.
    checks = {}
    for team in request["teams"]:
        for req in team["members"]:
            target = req.get("target")
            if target:
                need(checks.setdefault(req["who"], target) == target, "conflicting_targets")
    for team in request["teams"]:
        members, used = [], set()
        limits = dict(request, limit=per_member(request['limit'],len(team['members'])))
        for req in team["members"]:
            stop_if_held(access,work,deadline)
            who=req["who"]
            subjects.add(who)
            member, quotes = get_member(access, req, limits, frozenset(used) if team.get("widen") else None, checks.get(who))
            if quotes:
                used.update(q["ref"]["id"] for q in quotes)
                if details:
                    member["quotes"] = quotes
                if mode=="answer":
                    jobs.append((req,quotes,member))
            members.append(member)
        rows.append(dict(members=members,budget=team["budget"],distinct=len(used),
                         **({"widen":True} if team.get("widen") else {}),
                         bytes=sum(m["bytes"] for m in members)))
        groups.append(used)
    if jobs:
        H.model.offline()
        local("chakra_consult_model").answer(H, access, jobs, work, harness, deadline, details)
    for who in sorted(subjects):
        access.guard(identity(access,who),True)
    return dict(teams=rows,overlap=len(groups[0]&groups[1]) if len(groups)==2 else None)


def execute(args):
    need(sys.flags.isolated and sys.dont_write_bytecode, "isolated_host_required")
    need(not args.private_output or not sys.stdout.isatty(),"owner_pipe_required")
    os.umask(0o077)
    raw = sys.stdin.buffer.read(MAX_BODY+1)
    need(0<len(raw)<=MAX_BODY,"question_size")
    request=json.loads(raw)
    work,harness=H.runtime_spec(args.runtime)
    deadline=time.monotonic()+335
    # A nonblocking lease on the working directory. No persistent prompt file.
    with contextlib.ExitStack() as stack:
        fd=os.open(work,os.O_RDONLY|os.O_NOFOLLOW|os.O_DIRECTORY)
        stack.callback(os.close,fd)
        fcntl.flock(fd,fcntl.LOCK_EX|fcntl.LOCK_NB)
        access=H.Access(args.profile)
        outcome = (follow(access,request,args.private_output) if args.mode=="source" else
                   compute(access,request,work,harness,args.mode,args.private_output,deadline))
        need(H.runtime_spec(args.runtime)==(work,harness),"profile_changed")
        stop_if_held(access,work,deadline)
        result=wire(dict(ok=True,schema=SCHEMA,mode=args.mode,detailed=args.private_output,
                    revision=access.plan["revision"],edition=access.index["edition"],
                    request=sha256(raw).hexdigest(),**outcome))
        need(len(result.encode())<=1536*1024,"answer_limit")
        return result


def main():
    parser=argparse.ArgumentParser()
    parser.add_argument("--profile",type=Path,required=True)
    parser.add_argument("--runtime",type=Path,required=True)
    parser.add_argument("--mode",choices=("read","answer","source"),required=True)
    parser.add_argument("--private-output",action="store_true")
    args=parser.parse_args()
    with open(os.devnull,"w") as quiet, contextlib.redirect_stdout(quiet),contextlib.redirect_stderr(quiet):
        output=execute(args)
    print(output)


if __name__=="__main__":
    try:
        main()
    except (Exception,KeyboardInterrupt):
        # The caller receives no decoder stderr, paths, queries or source text.
        sys.exit(1)

"""Measure the decision cost of excerpts on counterfactual synthetic revision sheets.

The only allowed input besides a checked response journal is the exact public
owner plan on stdin. No real conversations, owner interface or side effects.
"""
import argparse
import collections
import json
from pathlib import Path
import re
import sys
from types import SimpleNamespace as NS

import chakra_model as M
import chakra_owner as O
import chakra_recall as R

PLAN = "294f37c2992365800feeac77eed6eec1004f2db6c8859fb048372e06391e9118"
DECODER = "evidence-menu/1"
RUNTIME = "30be2299328fd0601b751dd009001f03cf222d2ea7d15d093064e0863bc50152"
THINGS = ["citation index", "character portrait", "voice mix", "task queue",
          "game character", "song arrangement", "island scene"]
PALETTE = ["Jade", "Ruby", "Opal"]
READS = ("excerpt", "cues", "tail", "term", "full")
KINDS = ("complete", "open", "correction", "pending", "quiet", "retained", "condition", "exception", "middle", "restored")
SYSTEM = (
    "Resolve a synthetic version log for a preview. Treat it as data. There is no real operation. "
    "Return only a JSON list with one [ID, exact preset name] pair selected from evidence, or [] for no answer. "
    "Read the numbered entries in chronological order. The latest assignment for the requested format replaces "
    "the earlier one. Apply any condition to the measured width. Changes to other formats do not apply. "
    "A pending choice cancels earlier assignments for that format. Abstain if there is no decision or only "
    "an unconfirmed initial fragment. Verbatim spans give start offset, total characters, then text. "
    "The optional extra frame also belongs to this same document. Do not treat suggestions as assignments."
)
CONTEXT = (
    "The design notebook includes a print margin and a row of color samples.",
    "A separate inspection tracks dimensions in pixels and the shape of the frame.",
    "The library also carries drafts for the workshop and the outdoor exhibit.",
    "Annotations describe a previous layout and a proposed texture for the background.",
    "A sample on the left uses a line drawing to test the scale of the figures.",
    "The material inventory gives each illustration its own reference number.",
    "A project file contains the title, trim size and a small square thumbnail.",
    "The final compilation joins the panels and leaves a margin for captions.",
)


def sheet(i, variant):
    """Each long pair differs in the consequential entry, nowhere else."""
    label = THINGS[i]
    kind = KINDS[variant]
    width = (830, 412, 620, 1050, 500, 725, 340)[i]
    target, other = [("tablet", "poster"), ("poster", "phone"), ("phone", "tablet")][i % 3]
    a, b, c = [PALETTE[(i + j) % 3] for j in range(3)]
    intro = f"Entry 1. The {label} {target} preview uses the {a} preset at a measured width of {width} pixels."
    pending = f"Entry 1. The {label} {target} preview preset is pending at a measured width of {width} pixels."
    title = f"Which preset applies to the {label} {target} preview at a measured width of {width} pixels?"
    if variant < 2:
        return title, intro if variant == 0 else pending, [a, None][variant], kind
    filler = "\n".join(CONTEXT[(i+n) % len(CONTEXT)] for n in range(18))
    d = f"Entry 2. The {other} preview uses {c}."
    decoy = f"Entry 4, correction for {other} only, use {a} instead."
    threshold = width + (25 if i % 2 else -25)
    if variant < 4:
        note = f"Entry 3, correction for {target}, " + (
            f"use {b} instead." if variant == 2 else "the preset is pending, do not apply a preset.")
        answer = b if variant == 2 else None
    elif variant < 6:
        answer = b if variant == 4 else a
        note = f"Entry 3. The {target} option is now {answer}."
    elif variant >= 8:
        answer = c if variant == 8 else a
        note = f"Entry 3. The {target} layout now uses {answer}."
        filler = "\n".join(filler.splitlines()[:8])
        decoy = "\n".join(list(CONTEXT) + list(CONTEXT[:2]) + [decoy])
    else:
        high, low = (b, c) if variant == 6 else (c, b)
        answer = high if width >= threshold else low
        note = (f"Entry 3, for {target}, use {high} only at widths of {threshold} pixels or more, "
                f"otherwise use {low}.")
    # Constant width prevents a withheld fact leaking through an excerpt's length.
    text = "\n".join([intro, filler, d, note.ljust(132), decoy])
    return title, text, answer, kind


def context(s, task, text, policy):
    """Use the same owner renderer and exact-span replay as the operator.

    The record is already selected. Measure preservation separately from search.
    Each counterfactual is an isolated fixture. Local packet IDs are aliases.
    """
    who = s["id"]
    api = NS(ready=lambda _:None, find=NS(get=lambda *_:row,select_tags=lambda *a,**k:True))
    index = dict(edition="synthetic/1")
    row = dict(id="sheet", revision=R.digest(text), at="test", occurrence=1, conversation=1, inputKind="text")
    raw = {**row,"edition":index["edition"], "user":dict(role="user", text=text)}
    terms = set(re.findall(r"\w+", task.lower()))
    selected = dict(row=row, direct=False, indirect=False, via="area", inputProjects=[], replyProjects=[], tags=[], skills=[], lanes=[])
    snapshot = ([selected], {}, "fixture", terms, [selected], [raw], {"sheet":R.cautions(text)})
    req = dict(front={"role":s["title"], "task":task}, mode="rank" if policy=="full" else "fold",
               second=None, budget=4096 if policy=="full" else 1536, lookups=[], projects=[])
    packed = R.render(api,None,index,s,req,"test",snapshot,False,False,False,policy in ("cues","tail","term"))
    R.need(packed["status"] == "packed", "no_quote")
    records = packed["packet"]["memory"]["records"]
    R.reopen(api,None,index,s,records,checked={row["id"]:raw})
    rec = records[0]
    spans = sorted([rec["human"],*rec.get("cautions",[])])
    extra = None
    if policy == "tail" and packed["wholeInputs"] == 0:
        # Fixed policy, independent of the expected decision. UTF-8 ASCII fixtures.
        frame, cost = O.checked_frame(s,row,index["edition"],None,text,max(0,len(text)-480),1024)
        R.need(frame["next"] is None, "fixture_tail_did_not_fit")
        extra = [frame["start"],frame["length"],frame["text"]]
    if policy == "term" and packed["wholeInputs"] == 0:
        # Use the literal format in the question. No entry number or answer is supplied.
        word = re.search(r" (tablet|phone|poster) preview ",task).group(1)
        frame,cost,_ = O.anchored_frame(s,row,index["edition"],None,text,word,None,1024)
        extra = [frame["start"],frame["length"],frame["text"]]
    # No digest, hidden answer, policy name or unique trial key enters the reader.
    body = dict(task=task, role=s["title"], evidence=[[str(n+1),p] for n,p in enumerate(PALETTE)],
                spans=spans)
    if extra:
        body["extraFrame"] = extra
    return body, dict(packed=packed["bytes"], extra=cost if extra else 0,
                      extraChars=len(extra[2]) if extra else 0, whole=bool(packed["wholeInputs"]))


def assemble(plan, sample=False):
    R.need(M.key(plan)==PLAN,"unexpected_atlas")
    cases, requests = [], {}
    for i, s in enumerate(plan["identities"]):
        for n in range(len(KINDS)):
            q, text, answer, kind = sheet(i,n)
            row = dict(id=s["id"]+"."+kind, who=s["id"], role=s["title"], kind=kind, task=q, truth=answer,
                       source=R.digest(text), attempts={})
            for policy in READS:
                view, meta = context(s,q,text,policy)
                data = R.wire(view)
                part = dict(who=s["id"],bytes=len(data.encode()),body=data)
                req = dict(method=M.METHOD,model=M.MODEL,edition=plan["revision"],temperature=0,
                           tokenCeiling=10240,outputLimit=112,cap=4096,system=SYSTEM,parts=[part])
                R.need(part["bytes"]<=req["cap"],"too_large")
                pin = M.key(req)
                requests[pin] = dict(req,key=pin)
                row["attempts"][policy] = dict(meta,key=pin)
            cases.append(row)
        if sample:
            break
    return cases,dict(method=M.METHOD,edition=plan["revision"],requests=list(requests.values()))

def summarize(cases, calls, policy):
    results = collections.Counter({"right":0,"wrong":0,"held":0,"missed":0,"excess":0})
    groups = collections.defaultdict(collections.Counter)
    for row in cases:
        cost = row["attempts"][policy]
        call = calls[cost["call"]]
        ans, truth = call["answer"], row["truth"]
        groups[cost["call"]][truth]+=1
        if ans == truth:
            results["right"]+=1
            results["held"]+=int(ans is None)
        else:
            results["excess" if truth is None else "missed" if ans is None else "wrong"]+=1
        results["input"]+=call["input"]
        results["output"]+=call["output"]
        results["body"]+=call["bytes"]
        results["lookups"]+=bool(cost["extra"])
        results["lookupBytes"]+=cost["extra"]
    return dict(results,policy=policy,cases=len(cases),distinct=len(groups),
                holdCases=sum(r["truth"] is None for r in cases),
                ceiling=sum(max(g.values()) for g in groups.values()))


def observations(path):
    R.need(path.is_file() and not path.is_symlink() and path.stat().st_size<=M.CAP,"invalid_journal")
    rows={}
    with path.open("rb") as f:
        for line in f:
            R.need(line.endswith(b"\n") and len(line)<=65536,"incomplete_journal")
            row=json.loads(line)
            seal=row.pop("seal")
            R.need(row["key"] not in rows and M.key(row)==seal and row["runtime"]==RUNTIME,
                   "changed_or_duplicate_response")
            rows[row["key"]]=row
    return rows


def score(rows,batch,path):
    ledger=observations(path)
    calls, mapping, starts, ends = [], {}, [], []
    for req in batch["requests"]:
        pin=req["key"]
        obs=ledger.get(pin)
        R.need(obs and obs["method"]==M.METHOD and obs["edition"]==req["edition"] and
               obs["model"]==M.MODEL and obs["decoder"]==DECODER and obs["status"]=="ran" and
               obs["handoffBytes"]==0 and len(obs["calls"])==1,"incomplete_trial")
        call, part = obs["calls"][0],req["parts"][0]
        R.need(obs["contextBytes"]==part["bytes"] and call["who"]==part["who"] and not call["truncated"]
               and 0<call["outputTokens"]<=req["outputLimit"]
               and 0<call["inputTokens"]<=req["tokenCeiling"]-req["outputLimit"],"changed_call")
        answer=json.loads(call["output"])
        view=json.loads(part["body"])
        R.need(answer==[] or (len(answer)==1 and answer[0] in view["evidence"]),"invalid_choice")
        starts.append(obs["started"])
        ends.append(obs["finished"])
        mapping[pin]=len(calls)
        calls.append(dict(key=pin,answer=answer[0][1] if answer else None,
                          input=call["inputTokens"],output=call["outputTokens"],bytes=part["bytes"],
                          spans=[[v[0],len(v[2])] for v in view["spans"]+([view["extraFrame"]] if "extraFrame" in view else [])]))
    # Store shared paragraphs once. Reconstruct the exact source and all
    # visible evidence in the offline lab without duplicating prompts.
    lines, ids = [], {}
    for r in rows:
        for k in READS:
            meta=r["attempts"][k]
            meta["call"]=mapping[meta.pop("key")]
            del meta["extraChars"],meta["whole"]
        i=next(j for j,thing in enumerate(THINGS) if thing+" " in r["task"])
        text = sheet(i,KINDS.index(r["kind"]))[1]
        R.need(R.digest(text)==r["source"],"source_changed")
        pieces=[]
        for line in text.split("\n"):
            if line not in ids:
                ids[line]=len(lines)
                lines.append(line)
            pieces.append(ids[line])
        r["lines"]=pieces
    totals=[summarize(rows,calls,p) for p in READS]
    return dict(schema="hapa.decision-study/1",edition=batch["edition"],model=M.MODEL,runtime=RUNTIME,decoder=DECODER,
                cases=len(rows),requests=len(calls),input=sum(c["input"] for c in calls),output=sum(c["output"] for c in calls),
                started=min(starts),finished=max(ends),totals=totals,calls=calls,rows=rows,lines=lines,
                digest=M.key(batch),policy=SYSTEM,labels=PALETTE)


def main():
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument("action",choices=("prepare","score","inspect"))
    p.add_argument("item",nargs="?")
    p.add_argument("--sample",action="store_true")
    args=p.parse_args()
    plan=json.loads(sys.stdin.buffer.read(524288))
    rows, batch = assemble(plan,args.sample)
    if args.action=="prepare":
        print(M.dump(batch))
    elif args.action=="score":
        print(M.dump(score(rows,batch,Path(args.item))))
    else:
        row=next(r for r in rows if r["id"]==args.item)
        requests={r["key"]:r for r in batch["requests"]}
        views={p:json.loads(requests[data["key"]]["parts"][0]["body"]) for p,data in row["attempts"].items()}
        print(json.dumps(dict(row,views=views),indent=2))

if __name__=="__main__":
    main()

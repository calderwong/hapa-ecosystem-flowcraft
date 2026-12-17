"""Compare two memory rankings on the registered project titles. No original reads.
The ID determines the split. It never enters the scoring prompt.
"""
import argparse
from collections import Counter
from hashlib import sha256
from importlib.util import module_from_spec,spec_from_file_location
import json
from pathlib import Path
import sys
import time

HERE=Path(__file__).resolve().parent
entry=HERE/"forge_consult.py"
if entry.is_symlink():
    raise ValueError("different_operator")
spec=spec_from_file_location("consult",entry)
K=module_from_spec(spec)
spec.loader.exec_module(K)
H,R,need=K.H,K.R,K.need


def split(proj):
    return "pilot" if int(sha256(("project-search/1:"+proj).encode()).hexdigest()[:8],16)%3==0 else "holdout"


def test_one(access,terms,s,source,base,proj,title):
    # Public title only. No pin, repository ID, hidden labels or aliases.
    request=dict(base,front=dict(base["front"],task=title,evidence=[]))
    need(not (request["lookups"] or request["projects"] or request["terms"] or request["second"])
         and request["mode"]=="fold" and request["front"]["mission"]==s["purpose"], "no_hints_allowed")
    desired={v["id"] for v in source if proj in v["projects"]}
    via_reply={v["id"] for v in source if proj in v["replyProjects"]} - desired
    group="human" if desired else "reply" if via_reply else "absent"
    answer={"group":group}
    pools=[]
    for n in (1,2):
        req=dict(request,schema="hapa.chakra-owner-request/"+str(n))
        if n==2:
            req["target"]=None
        pools.append(R.profile(access.api,access.index,s,req,terms)[0])
    exact=dict(req,target=proj)
    pinned=R.profile(access.api,access.index,s,exact,terms)[0]
    for k,pool in (("broad",pools[0]), ("focus",pools[1]), ("mixed",pools[1]), ("link",pinned)):
        # The link control is intentionally an exact project filter, with
        # reply associations enabled. Its labels come from the same registry.
        chosen=[item["row"] for item in R.choose(pool,3,rescue=k!="focus",target=proj if k=="link" else None,replies=True)]
        matches=[r["id"] in (desired or via_reply) for r in chosen]
        answer[k]=dict(picks=len(chosen),first=int(any(matches[:1])),three=int(any(matches)),
                       returned=int(bool(chosen)),words=sum(r["words"] for r in chosen),
                       over=sum(r["words"]>1024 for r in chosen),
                       other=int(not any(matches) and bool(chosen)))
    return answer


def summarize(items):
    scores={}
    for group in ("human","reply","absent"):
        rows=[x for x in items if x["group"]==group]
        a=dict(n=len(rows))
        for k in ("broad","focus","mixed","link"):
            a[k]={key:sum(r[k][key] for r in rows) for key in ("first","three","other","picks","words","over","returned")}
            a[k].update(won=sum(r[k]["three"]>r["broad"]["three"] for r in rows),
                        lost=sum(r[k]["three"]<r["broad"]["three"] for r in rows))
        scores[group]=a
    return scores


def run(access,data,part):
    need(data["edition"]==access.index["edition"] and data["revision"]==access.plan["revision"]
         and set(data["areas"])==set(H.owner.SLUGS),"different_scope")
    terms=access.api.find.term_file(access.cfg,access.index,access.head)
    deadline=time.monotonic()+340
    seen=set()
    by_area={}
    all_results=[]
    for who,v in data["areas"].items():
        s=K.identity(access,who)
        access.guard(s,True)
        titles=v["titles"]
        need(set(titles)==set(s["projects"]) and not seen.intersection(titles),"wrong_project")
        seen.update(titles)
        source=[r for r in access.index["rows"] if r["inputKind"]=="text"]
        results=[]
        for proj,title in titles.items():
            if split(proj)!=part:
                continue
            access.api.ready(access.cfg)
            need(time.monotonic()<deadline,"time_limit")
            results.append(test_one(access,terms,s,source,v["base"],proj,title))
        by_area[who]=summarize(results)
        all_results+=results
        access.guard(s,True)
    output=dict(schema="hapa.recall-ranking/1",part=part,questions=len(all_results),revision=data["revision"],
                edition=data["edition"],catalog=K.key(data),scorer=sha256((HERE/"chakra_recall.py").read_bytes()).hexdigest(),
                method=sha256(Path(__file__).read_bytes()).hexdigest(),areas=by_area,total=summarize(all_results))
    return dict(output,digest=K.key(output))


def main():
    parser=argparse.ArgumentParser()
    parser.add_argument("--profile",type=Path,required=True)
    parser.add_argument("--split",choices=("pilot","holdout"),required=True)
    args=parser.parse_args()
    need(sys.flags.isolated and sys.dont_write_bytecode,"isolated_reader")
    raw=sys.stdin.buffer.read(131073)
    need(0<len(raw)<=131072,"bounded_catalog")
    print(K.wire(run(H.Access(args.profile),json.loads(raw),args.split)))


if __name__=="__main__":
    try:
        main()
    except (Exception,KeyboardInterrupt):
        print("Check the current operator, project selection, access and edition.",file=sys.stderr)
        sys.exit(1)

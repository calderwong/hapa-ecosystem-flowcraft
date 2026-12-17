"""Compare partner redundancy on owner project associations. Counts only.

Match the two methods at three original selections per member. Include solo
three and six, distinguishing a selection count from actual prompt cost.
No original reads, inference, source mutation, text export or service calls.
"""
import argparse
import collections
from hashlib import sha256
from importlib.util import module_from_spec, spec_from_file_location
import json
from pathlib import Path
import sys
import time

HERE = Path(__file__).resolve().parent
entry = HERE/"forge_relevance.py"
if entry.is_symlink():
    raise ValueError("wrong_operator")
spec = spec_from_file_location("relevance", entry)
B = module_from_spec(spec)
spec.loader.exec_module(B)
K, H, R, need = B.K, B.H, B.R, B.need
ARMS = ("lead", "solo6", "independent", "widen")


def partner(project, lead, names):
    choices = sorted(set(names) - {lead})
    slot = int(sha256(("partners/v1:" + project).encode()).hexdigest(),16)
    return choices[slot % len(choices)]


def take(access, terms, identity, base, title):
    # The registry keys and scoring sets are never supplied as query terms.
    req = dict(base, schema="hapa.chakra-owner-request/2",target=None,
               front=dict(base["front"],task=title,evidence=[]))
    need(not (req["projects"] or req["lookups"] or req["terms"] or req["second"])
         and req["mode"]=="fold" and req["front"]["mission"]==identity["purpose"], "hints")
    return R.profile(access.api, access.index, identity, req, terms)[0]


def score(primary, other, human, reply):
    hits = human or reply
    first = R.choose(primary,3)
    second = R.choose(other,3)
    def ids(rows):
        return {r["row"]["id"] for r in rows}
    paired = dict(lead=first, solo6=R.choose(primary,6),independent=first+second,
                  widen=first+R.widen(other,second,ids(first)))
    result = collections.Counter(queries=1)
    for name, picks in paired.items():
        chosen = ids(picks)
        group = len(hits & chosen)
        result.update({name+"Found":int(group>0),name+"Linked":group,
                       name+"Selected":len(picks),name+"Distinct":len(chosen),
                       name+"Repeated":len(picks)-len(chosen),
                       name+"Conversations":len({r["row"]["conversation"] for r in picks})})
    before, after = ids(paired["independent"]), ids(paired["widen"])
    if first:
        need(first[0]["row"]["id"] in after, "primary_changed")
    if second:
        need(second[0]["row"]["id"] in after, "strongest_changed")
    # Only a duplicate can be replaced. If a unique association disappears,
    # do not issue a report. A later byte-limited render can still omit it.
    need(before<=after, "lost_record")
    result.update(newLinked=len((after-before)&hits),newOther=len((after-before)-hits),
                  anyNew=int(after!=before),moreLinked=int(bool((after-before)&hits)),
                  recovered=int(bool(after&hits) and not before&hits),
                  lost=int(bool(before&hits) and not after&hits),
                  beatSolo6=int(bool(after&hits) and not result["solo6Found"]),
                  missedSolo6=int(bool(result["solo6Found"]) and not after&hits))
    return result


def run(access, data, part):
    need(data["edition"]==access.index["edition"] and data["revision"]==access.plan["revision"]
         and set(data["areas"])==set(H.owner.SLUGS),"different_scope")
    terms=access.api.find.term_file(access.cfg,access.index,access.head)
    deadline=time.monotonic()+340
    seen=set()
    identities={who:K.identity(access,who) for who in data["areas"]}
    primary,reply=collections.defaultdict(set),collections.defaultdict(set)
    for s in identities.values():
        access.guard(s, True)
    for row in access.index["rows"]:
        if row["inputKind"]!="text":
            continue
        for name in row["projects"]:
            primary[name].add(row["id"])
        for name in row["replyProjects"]:
            reply[name].add(row["id"])
    totals={group:collections.Counter() for group in ("human","reply","absent","all")}
    for who,v in data["areas"].items():
        s=identities[who]
        titles=v["titles"]
        need(set(titles)==set(s["projects"]) and not seen.intersection(titles),"wrong_project")
        seen.update(titles)
        for project,title in titles.items():
            if B.split(project)!=part:
                continue
            access.api.ready(access.cfg)
            need(time.monotonic()<deadline,"time_limit")
            peer=partner(project,who,identities)
            access.guard(s)
            access.guard(identities[peer])
            pools=[take(access,terms,identities[w],data["areas"][w]["base"],title) for w in (who,peer)]
            a,b=primary[project],reply[project]-primary[project]
            result=score(*pools,a,b)
            totals["human" if a else "reply" if b else "absent"].update(result)
            totals["all"].update(result)
    for s in identities.values():
        access.guard(s, True)
    pins={p:sha256((HERE/p).read_bytes()).hexdigest()
          for p in ("forge_partners.py","forge_relevance.py","chakra_recall.py")}
    output=dict(schema="hapa.chakra-partners/1",part=part,revision=data["revision"],edition=data["edition"],
                catalog=K.key(data),pins=pins,totals=totals)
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
        print("Check the operator, project set, edition and scope.",file=sys.stderr)
        sys.exit(1)

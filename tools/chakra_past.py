"""Retrospective, human-input-only retrieval check for one registered Self.

A return to an earlier thread is observable. Which past passage would have
helped its author most is a separate question. Never expose a prompt, token,
individual hash, thread, time of day, or answer to the aggregate consumer.
"""
from collections import Counter
from datetime import timedelta
from math import log

LIMITS = (16, 48, 96, 192)
FORMATS = ("recent", "full", *(str(n) for n in LIMITS))
AREAS = ("World", "Creation", "Self", "Execution", "Voice", "Mind", "Soul")
GAP = timedelta(days=1)


def need(ok, code):
    if not ok:
        raise ValueError(code)


def lane(api, row, digest):
    # Assignment uses the union of qualifying human activities once, solely
    # for partitioning. No tags, project labels or clock values enter a query.
    areas = sorted(a for a in AREAS if api.find.rules.practice(api.find.select_tags(row, area=a)))
    need(areas, "no_source_area")
    return areas[int(digest(["area", row["bodyKey"]])[:8], 16) % len(areas)]


def deck(api, index, s, book, linked):
    pos = {r["occurrence"]: i for i, r in enumerate(index["rows"])}
    clock, history, possible = Counter(), [], []
    # Assign identical prompt bodies only once, across all seven Selfs.
    # No content from other areas is opened to determine order.
    first, starts = {}, {}
    for r in index["rows"]:
        thread = r["conversation"]
        starts[thread] = min(starts.get(thread, r["position"]), r["position"])
        if r["timeBasis"] == "source" and r["at"] and r["inputKind"] == "text":
            key = r["bodyKey"]
            mark = (book.instant(r), r["id"])
            first[key] = min(first.get(key,mark), mark)
    for item in linked:
        r = item["row"]
        if item["via"] != "practice":
            continue
        clock[r["timeBasis"]] += 1
        if r["timeBasis"] != "source" or not r["at"]:
            continue
        when = book.instant(r)
        need(r["bodyKey"] and r["conversation"], "unbound_activity")
        # Identical messages are never both queries and possible answers.
        if int(book.digest(["partition", r["bodyKey"]])[:8],16) % 3:
            history.append((when,pos[r["occurrence"]],r))
        elif (5 <= r["words"] <= 160 and first[r["bodyKey"]] == (when,r["id"])
              and lane(api,r,book.digest) == s["name"]):
            possible.append((when,item))
    need(sum(clock.values()) == s["inputs"], "practice_totals_changed")
    groups = {True:[],False:[]}
    seen_threads = {True:set(),False:set()}
    for when,item in possible:
        archive = [(i,r) for t,i,r in history if t <= when-GAP]
        if len(archive)<10:
            continue
        thread = item["row"]["conversation"]
        related = any(r["conversation"]==thread for _,r in archive)
        # Negative controls start a conversation. Missing historical evidence
        # for a follow-up is ambiguous, not a known first turn.
        if not related and starts[thread]!=item["row"]["position"]:
            continue
        if thread not in seen_threads[related]:
            seen_threads[related].add(thread)
            groups[related].append((when,item,archive,related))
    # One case per thread within a Self. Prioritize a later returning prompt
    # if the same thread supplies both an opener and a follow-up.
    groups[False] = [case for case in groups[False] if
                     case[1]["row"]["conversation"] not in seen_threads[True]]
    def spread(rows, limit):
        m = min(limit,len(rows))
        return [rows[(2*i+1)*len(rows)//(2*m)] for i in range(m)]
    selected = spread(groups[True],16)+spread(groups[False],8)
    selected.sort(key=lambda x:(x[0],x[1]["row"]["id"]))
    return selected, dict(practice=s["inputs"],clocks=dict(clock),archive=len(history),
                          queryPool=len(possible),eligible=len(groups[True]),controls=len(groups[False]))


def quantize(weighted, cap):
    """Whole normalized terms in descending past-only IDF per byte."""
    keep=[]
    used=0
    for token,weight in sorted(weighted.items(),
              key=lambda pair:(-pair[1]/(len(pair[0].encode())+1),-pair[1],pair[0])):
        cost=len(token.encode())+bool(keep)
        if used+cost<=cap:
            keep.append(token)
            used+=cost
    return keep,used


def search(tokens, archive, terms):
    """Archive enumerates input positions oldest first. Score by past inputs
    only. The only tiebreak is later eligible position, then stable ID order.
    Recompute document frequencies inside the historic slice on every case.
    """
    pool = set(archive)
    need(len(pool)==len(archive), "duplicate_candidate")
    recency = {i:j for j,i in enumerate(archive)}
    weights, matches = {}, {}
    for word in sorted(tokens):
        hits = {i for i,mask in terms.find(word) if i in pool and mask & 1}
        if not hits:
            continue
        weights[word]=1+log((len(pool)+1)/(len(hits)+1))
        matches[word]=hits
    def rank(words):
        scores=Counter()
        for word in sorted(words):
            for i in matches[word]:
                scores[i]+=weights[word]
        return sorted(scores,key=lambda i:(scores[i],recency[i]),reverse=True)[:5]
    yield "recent",list(reversed(archive[-5:])),0
    yield "full",rank(weights),None
    for n in LIMITS:
        keys,cost=quantize(weights,n)
        yield str(n),rank(keys),cost


def evaluate(api, sample, packets, terms, book):
    need(len(packets)==len(sample), "question_count_changed")
    results=[]
    for (when,item,archive,positive),packet in zip(sample,packets):
        q=item["row"]
        need(q["id"]==packet["id"] and q["revision"]==packet["revision"] and
             packet["user"]["role"]=="user", "wrong_prompt")
        need(all(r["timeBasis"]=="source" and book.instant(r)<=when-GAP
                 and r["bodyKey"]!=q["bodyKey"] and r["occurrence"]!=q["occurrence"]
                 for _,r in archive),"history_leak")
        text=packet["user"]["text"]
        words=api.find.tokens(text)
        # Reject rather than silently truncate a benchmark input.
        need(text.strip() and len(words)<=2048 and len(text.encode())<=131072,"use_bounded_prompts")
        expected={i for i,r in archive if r["conversation"]==q["conversation"]}
        need(bool(expected)==positive,"wrong_control_group")
        score={}
        for name,found,cost in search(words,[i for i,r in archive],terms):
            rank=next((j+1 for j,i in enumerate(found) if i in expected),None)
            score[name]=(rank,bool(found),len(text.encode()) if cost is None else cost)
        results.append((when,len(archive),positive,score))
    return results


def summary(rows):
    n=len(rows)
    def count(fn):
        return sum(int(fn(r)) for r in rows)
    def hit(r,k,j=3):
        position = r[3][k][0]
        return position is not None and position<=j
    methods={}
    for k in FORMATS:
        methods[k]=dict(first=count(lambda r:hit(r,k,1)),top3=count(lambda r:hit(r,k)),
            top5=count(lambda r:hit(r,k,5)),bytes=sum(r[3][k][2] for r in rows),
            lost=count(lambda r:hit(r,"full") and not hit(r,k)),
            gained=count(lambda r:hit(r,k) and not hit(r,"full")),
            quiet=count(lambda r:not r[2] and not r[3][k][1]),
            noMatch=count(lambda r:r[2] and not r[3][k][1]))
    return dict(cases=n,returning=count(lambda r:r[2]),controls=count(lambda r:not r[2]),
        earliest=rows[0][0].date().isoformat() if n else None,
        latest=rows[-1][0].date().isoformat() if n else None,
        candidates=sum(r[1] for r in rows),methods=methods)


def study(api,cfg,index,head,s,book):
    linked=book.collect(api,index,s)
    sample,eligibility=deck(api,index,s,book,linked)
    need(sample, "no_dated_sample")
    packets=book.exact(api,cfg,index,[case[1] for case in sample])
    terms=api.find.term_file(cfg,index,head)
    need(api.find.TIER["human"]==1,"different_posting_mask")
    scored=evaluate(api,sample,packets,terms,book)
    split=len(scored)//2
    # Never divide simultaneous events across the two periods.
    while 0<split<len(scored) and scored[split-1][0]==scored[split][0]:
        split+=1
    result=dict(schema="hapa.chakra-history/1",self=s["id"],scope=book.details(linked),
                cohort=eligibility,earlier=summary(scored[:split]),later=summary(scored[split:]),
                overall=summary(scored),gapHours=24,selection=book.digest(
                    [[r["row"]["occurrence"],r["row"]["revision"]] for _,r,_,_ in sample]))
    return dict(result,sha256=book.digest(result))


def route_test(api,index,s,book):
    """An explicit conversation ID is an advantage. Measure route integrity
    separately using the same archive, anchors and minimum distance."""
    linked=book.collect(api,index,s)
    sample,_=deck(api,index,s,book,linked)
    need(sample,"no_dated_sample")
    observations=[]
    for _,item,pool,positive in sample:
        q=item["row"]
        got=book.anchored(linked,q,subset={r["occurrence"] for _,r in pool},lag=GAP)
        gold={r["occurrence"] for _,r in pool if r["conversation"]==q["conversation"]}
        returned={x["row"]["occurrence"] for x in got}
        need(positive==bool(gold) and returned<=gold,"incorrect_routing")
        observations.append((positive,bool(got),len(gold-returned)))
    def totals(rows):
        return dict(returning=sum(r[0] for r in rows),
                    matched=sum(r[0] and r[1] for r in rows),
                    controls=sum(not r[0] for r in rows),
                    quiet=sum(not r[0] and not r[1] for r in rows),
                    excludedByOrder=sum(r[2] for r in rows))
    split=len(sample)//2
    while 0<split<len(sample) and sample[split-1][0]==sample[split][0]:
        split+=1
    out=dict(schema="hapa.chakra-route-control/1",self=s["id"],gapHours=24,
             selection=book.digest([[r["row"]["occurrence"],r["row"]["revision"]] for _,r,_,_ in sample]),
             overall=totals(observations),earlier=totals(observations[:split]),later=totals(observations[split:]))
    return dict(out,sha256=book.digest(out))

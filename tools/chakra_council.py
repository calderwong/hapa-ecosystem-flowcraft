"""Paired-origin decoding. Restrict only the final answer to independent sources.

Use the original member reader unchanged. A two-tool lead may abstain. It
can only name two different tools attributed to two different participants.
The rule sees the prompt, supplied records and validated handoff, never labels.
"""
import argparse
from hashlib import sha256
from importlib.util import module_from_spec, spec_from_file_location
import json
from pathlib import Path
import sys
import time

here = Path(__file__).resolve()
first = here.with_name("chakra_choices.py")
runner = here.with_name("chakra_model.py")
for path,digest in ((first,"5e6e9a07a42b707f49758de656a211b470d954f1c67423e898eaf47e9153fb9c"),
                    (runner,"23182163937754976d40a459845fc9241821c076241bd321a83e68c9f33788f0")):
    if path.is_symlink() or sha256(path.read_bytes()).hexdigest()!=digest:
        raise ValueError("different_baseline")
spec=spec_from_file_location("baseline_choices",first)
original=module_from_spec(spec)
spec.loader.exec_module(original)
base=original.base
require,dump=base.require,base.dump
DECODER="paired-origin/1"
RUNTIME=base.key(dict(adapter=base.ADAPTER,profile=base.PROFILE,engine=base.ENGINE,
                      runner=sha256(runner.read_bytes()).hexdigest(),
                      menu=sha256(first.read_bytes()).hexdigest(),decoder=sha256(here.read_bytes()).hexdigest()))


def origins(body):
    pairs,multiple=original.options(body)
    last=json.loads(body.rsplit("\n",1)[-1])
    if not multiple or "teammate_reports" not in last:
        return None
    groups=[base.available(body)]
    groups.extend(x["pairs"] for x in last["teammate_reports"])
    owners={p:set() for p in pairs}
    for i,choices in enumerate(groups):
        for p in choices:
            owners[dump(p)].add(i)
    return owners


def grammar(body,encode,eos):
    seen=origins(body)
    if seen is None:
        return original.grammar(body,encode,eos)
    root={}
    def write(node,ids):
        for token in ids:
            node=node.setdefault(token,{})
        return node
    start=write(root,encode("["))
    close=encode("]")
    comma=encode(",")
    write(start,close)[eos]=None
    codes={k:encode(k) for k in seen}
    for a in seen:
        for b in seen:
            if a==b or len(seen[a]|seen[b])<2:
                continue
            write(start,codes[a]+comma+codes[b]+close)[eos]=None
    return root


class Council(original.Choice):
    def prepare(self,request,tok):
        result=self.adapter.prepare(request,tok)
        self.eos=min(tok.eos_token_ids)
        self.tree=grammar(request["messages"][-1]["content"],
                          lambda s:list(tok.encode(s,add_special_tokens=False)),self.eos)
        return result


def main():
    cli=argparse.ArgumentParser(description=__doc__)
    cli.add_argument("--harness",type=Path,required=True)
    cli.add_argument("--journal",type=Path,required=True)
    cli.add_argument("--seconds",type=int,default=900)
    cli.add_argument("--check",action="store_true")
    cli.add_argument("batch",type=Path,nargs="+")
    args=cli.parse_args()
    require(45<=args.seconds<=1800,"duration_out_of_range")
    start,stop=time.monotonic(),args.journal.parent/"STOP"
    require(not stop.exists(),"operator_hold")
    jobs=base.read_jobs(args.batch)
    adapter=base.approved_adapter(args.harness)
    f,done=base.journal(args.journal,RUNTIME)
    with f:
        todo=[r for k,r in jobs.items() if k not in done]
        for job in todo:
            for part in job["parts"]:
                original.options(part["body"])
                require(all("teammate_reports" not in json.loads(line) for line in part["body"].splitlines()),
                        "unexpected_handoff")
        print(dump(dict(queued=len(todo),reused=len(jobs)-len(todo),runtime=RUNTIME,
                        revision=adapter.PROFILE["revision"],decoder=DECODER)),flush=True)
        if args.check or not todo:
            return
        state=base.prepare(adapter)
        decoder=Council(adapter,state)
        state=(*state[:3],decoder.stream)
        setup=round((time.monotonic()-start)*1000)
        for i,job in enumerate(todo):
            if time.monotonic()+20>start+args.seconds or stop.exists():
                print(dump(dict(paused=True,pending=len(todo)-i)),flush=True)
                return
            began=base.utc()
            row=base.generate(state,decoder,job,start+args.seconds,stop)
            row.update(runtime=RUNTIME,decoder=DECODER,started=began,finished=base.utc(),
                       cold=i==0,setupMs=setup if i==0 else None)
            data=dump(dict(row,seal=base.key(row))).encode()+b"\n"
            require(len(data)<=65536 and f.tell()+len(data)<=base.CAP,"journal_full")
            f.write(data)
            f.flush()
            base.os.fsync(f.fileno())
            if (i+1)%20==0 or i+1==len(todo):
                print(dump(dict(new=i+1,pending=len(todo)-i-1,elapsed=round(time.monotonic()-start,2))),flush=True)


if __name__=="__main__":
    base.offline()
    try:
        main()
    except Exception as exc:
        err=str(exc) if isinstance(exc,ValueError) else ""
        print(dump(dict(stopped=True,reason=err if base.re.fullmatch("[a-z_]{3,64}",err) else type(exc).__name__)))
        sys.exit(1)

"""One original record per supporting actor, then one free answer.

Preserve the worker, model, caps and citation relay. A specialist can pass a
reference without first spending 128 generated tokens on an essay. Decoding
does not check the truth of an answer. No answer keys or owner records.
"""
from hashlib import sha256
from importlib.util import spec_from_file_location,module_from_spec
from pathlib import Path
import argparse
import sys
import time

here=Path(__file__).resolve()


def pinned(filename,digest):
    f=here.with_name(filename+".py")
    if f.is_symlink() or sha256(f.read_bytes()).hexdigest()!=digest:
        raise ValueError("different_worker")
    spec=spec_from_file_location(filename,f)
    m=module_from_spec(spec)
    spec.loader.exec_module(m)
    return m


field=pinned("chakra_field","d5c2089e3dbf7ab26c6daabb05c3a430b3d17e0b095306925700890048c3c7f7")
selector=pinned("chakra_choices","5e6e9a07a42b707f49758de656a211b470d954f1c67423e898eaf47e9153fb9c")
base,require,dump=field.base,field.require,field.dump
POLICY="pass-one/1"
RUNTIME=base.key(dict(base=field.RUNTIME,menu=sha256(here.with_name("chakra_choices.py").read_bytes()).hexdigest(),
                      relay=sha256(here.read_bytes()).hexdigest()))


def options(body):
    records=field.sources(body)
    require(len(records)<=512,"selection_too_large")
    yield "No match"
    for k,r in records.items():
        label=r[1]+" ["+k+"]"
        if len(label.encode())<=480 and field.PATTERN.findall(label)==[k]:
            yield label


def tree(body,encode,eos):
    root={}
    for text in options(body):
        tokens=encode(text)
        if len(tokens)>126:
            continue
        cursor=root
        for t in tokens:
            cursor=cursor.setdefault(t,{})
        cursor[eos]=None
    require(root,"no_options")
    return root


class Pick(selector.Choice):
    def __init__(self,adapter,state,count):
        super().__init__(adapter,state)
        self.left=count-1

    def prepare(self,request,tok):
        self.selecting=self.left>0
        self.left-=1
        if self.selecting:
            self.eos=min(tok.eos_token_ids)
            self.tree=tree(request["messages"][-1]["content"],
                           lambda s:tok.encode(s,add_special_tokens=False),self.eos)
        # Keep the actual conversation and token hash intact. Never add a
        # citation to a free answer on behalf of the lead.
        return self.adapter.prepare(request,tok)

    def stream(self,*args,**kwargs):
        return super().stream(*args,**kwargs) if self.selecting else self.raw(*args,**kwargs)


def main():
    cli=argparse.ArgumentParser(description=__doc__)
    cli.add_argument("--harness",required=True,type=Path)
    cli.add_argument("--journal",required=True,type=Path)
    cli.add_argument("--check",action="store_true")
    cli.add_argument("--seconds",type=int,default=900)
    cli.add_argument("batch",type=Path)
    args=cli.parse_args()
    require(45<=args.seconds<=1800,"duration_out_of_range")
    start,stop=time.monotonic(),args.journal.parent/"STOP"
    require(not stop.exists(),"operator_hold")
    requests=field.jobs(args.batch)
    for req in requests:
        require(req.get("policy")==POLICY,"wrong_policy")
        for part in req["parts"][1:]:
            list(options(part["body"]))
    adapter=base.approved_adapter(args.harness)
    f,done=base.journal(args.journal,RUNTIME)
    with f:
        todo=[r for r in requests if r["key"] not in done]
        print(dump(dict(queued=len(todo),reused=len(requests)-len(todo),runtime=RUNTIME,
                        revision=adapter.PROFILE["revision"],method=POLICY)),flush=True)
        if args.check or not todo:
            return
        state=base.prepare(adapter)
        for i,req in enumerate(todo):
            require(not stop.exists() and time.monotonic()+10<start+args.seconds,"local_stop")
            began=base.utc()
            pick=Pick(adapter,state,len(req["parts"]))
            row=field.produce((*state[:3],pick.stream),pick,req,start+args.seconds,stop)
            require(pick.left==-1,"incomplete_calls")
            for call,part in zip(row["calls"][:-1],req["parts"][1:]):
                require(not call["truncated"] and call["text"] in options(part["body"]),"invalid_selection")
            row.update(runtime=RUNTIME,started=began,finished=base.utc())
            data=dump(dict(row,seal=base.key(row))).encode()+b"\n"
            require(len(data)<=65536 and f.tell()+len(data)<=base.CAP,"journal_full")
            f.write(data)
            f.flush()
            base.os.fsync(f.fileno())
            print(dump(dict(new=i+1,pending=len(todo)-i-1,elapsed=round(time.monotonic()-start,2))),flush=True)


if __name__=="__main__":
    base.offline()
    try:
        main()
    except Exception as exc:
        err=str(exc) if isinstance(exc,ValueError) else ""
        print(dump(dict(stopped=True,reason=err if field.re.fullmatch("[a-z_]{3,64}",err) else type(exc).__name__)))
        sys.exit(1)

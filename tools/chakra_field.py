"""Offline, free-response tasks on published records. No answer keys or private memory reader."""
import argparse
from hashlib import sha256
from importlib.util import spec_from_file_location,module_from_spec
import json
from pathlib import Path
import re
import sys
import time

here=Path(__file__).resolve()
runner=here.with_name("chakra_model.py")
pin="23182163937754976d40a459845fc9241821c076241bd321a83e68c9f33788f0"
if runner.is_symlink() or sha256(runner.read_bytes()).hexdigest()!=pin:
    raise ValueError("different_worker")
spec=spec_from_file_location("model",runner)
base=module_from_spec(spec)
spec.loader.exec_module(base)
require,dump=base.require,base.dump
METHOD="hapa.chakra-field/1"
RUNTIME=base.key(dict(adapter=base.ADAPTER,profile=base.PROFILE,engine=base.ENGINE,
                      runner=pin,field=sha256(here.read_bytes()).hexdigest()))
PATTERN=re.compile(r"\[([A-Za-z][A-Za-z0-9_-]{0,29}:[A-Za-z0-9_.:%/@+-]{1,180})\]")


def sources(body):
    out={}
    for line in body.split("\n"):
        frame=json.loads(line)
        for v in frame.get("evidence",frame.get("records",[])):
            if isinstance(v,list):
                out.setdefault(v[0],v[:3])
            else:
                for sub in v["records"]:
                    out.setdefault(sub[0],[sub[0],v["commonPrefix"]+sub[1],sub[2]])
    return out


def send(body,who,answer,remaining):
    # Transfer only original supported records, never text written by another model.
    options=sources(body)
    records=[]
    for k in dict.fromkeys(PATTERN.findall(answer)):
        if k in options and len(records)<2:
            candidate=dump(dict(specialist=who,records=records+[options[k]]))
            if len(("\n"+candidate).encode())*2<=remaining:
                records.append(options[k])
    return "\n"+dump(dict(specialist=who,records=records)) if records else ""


def jobs(path):
    require(not path.is_symlink() and path.is_file() and path.stat().st_size<=4*1024**2,"batch_size")
    obj=json.loads(path.read_bytes())
    require(obj["method"]==METHOD and re.fullmatch("[0-9a-f]{64}",obj["edition"]) and 1<=len(obj["requests"])<=16,"invalid_batch")
    seen=set()
    for r in obj["requests"]:
        require(r["key"] not in seen and r["key"]==base.key({k:v for k,v in r.items() if k!="key"}),
                "invalid_request_digest")
        seen.add(r["key"])
        require(r["method"]==METHOD and r["edition"]==obj["edition"] and r["model"]==base.MODEL and
                0<r["cap"]<=32*1024**2 and 0<=r["reserve"]<=4000 and len(r["system"])<=2000 and
                1<=len(r["parts"])<=3 and len(set(p["who"] for p in r["parts"]))==len(r["parts"]),"invalid_task")
        for p in r["parts"]:
            require(len(p["body"].encode())==p["bytes"] and 0<p["bytes"]<=64000 and
                    p["who"] in {"world","creation","self","execution","voice","mind","soul"},"invalid_context")
            sources(p["body"])
        require(sum(p["bytes"] for p in r["parts"])+r["reserve"]<=r["cap"],"context_limit")
    return obj["requests"]


def produce(state,adapter,r,deadline,stop):
    mx,model,tok,stream=state
    parts=r["parts"]
    context=sum(p["bytes"] for p in parts)
    notes=""
    calls=[]
    spent=0
    for i in list(range(1,len(parts)))+[0]:
        p=parts[i]
        body=p["body"]+("" if i else notes)
        system=r["system"]+(" Give the lead one short observation using at most two citations." if i else
                             " Give the person a direct answer. Use relevant records sent by specialists when present.")
        messages=[dict(role="system",content=system),dict(role="user",content=body)]
        started=time.monotonic()
        require(not stop.exists() and deadline-started>5,"stop_before_call")
        tokens,limit,_,_,_=adapter.prepare(dict(model=base.MODEL,messages=messages,temperature=0,
                                              max_tokens=128 if i else 288,
                                              chat_template_kwargs=dict(enable_thinking=False)),tok)
        require(spent+len(tokens)+limit<=10240,"token_limit")
        mx.reset_peak_memory()
        text=""
        for step in stream(model,tok,tokens,max_tokens=limit,prefill_step_size=4096):
            text+=step.text
            require(time.monotonic()<min(deadline,started+80) and not stop.exists(),"stop_during_call")
        mx.synchronize()
        require(mx.get_peak_memory()<=base.RAM and len(text.encode())<=8192,"answer_size")
        truncated=step.finish_reason=="length"
        moved=send(body,p["who"],text,r["reserve"]//(len(parts)-1)) if i and not truncated else ""
        notes+=moved
        spent+=len(tokens)+step.generation_tokens
        calls.append(dict(who=p["who"],text=text,truncated=truncated,input=len(tokens),output=step.generation_tokens,
                          ms=round((time.monotonic()-started)*1000),promptHash=base.key(tokens),
                          bodyHash=sha256(body.encode()).hexdigest(),sent=list(sources(moved[1:])) if moved else []))
    transfer=2*len(notes.encode())
    require(transfer<=r["reserve"] and context+transfer<=r["cap"] and spent<=10240,"budget_exceeded")
    return dict(key=r["key"],runtime=RUNTIME,calls=calls,transfer=transfer,bytes=context+transfer)


def main():
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--harness",required=True,type=Path)
    parser.add_argument("--journal",required=True,type=Path)
    parser.add_argument("--check",action="store_true")
    parser.add_argument("--seconds",type=int,default=900)
    parser.add_argument("batch",type=Path)
    args=parser.parse_args()
    require(45<=args.seconds<=1800,"duration_out_of_range")
    start,stop=time.monotonic(),args.journal.parent/"STOP"
    require(not stop.exists(),"operator_hold")
    requests=jobs(args.batch)
    adapter=base.approved_adapter(args.harness)
    f,done=base.journal(args.journal,RUNTIME)
    with f:
        todo=[r for r in requests if r["key"] not in done]
        print(dump(dict(queued=len(todo),reused=len(requests)-len(todo),runtime=RUNTIME,
                        revision=adapter.PROFILE["revision"],method=METHOD)),flush=True)
        if args.check or not todo:
            return
        state=base.prepare(adapter)
        for i,req in enumerate(todo):
            require(not stop.exists() and time.monotonic()+10<start+args.seconds,"local_stop")
            began=base.utc()
            row=produce(state,adapter,req,start+args.seconds,stop)
            row.update(started=began,finished=base.utc())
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
        print(dump(dict(stopped=True,reason=err if re.fullmatch("[a-z_]{3,64}",err) else type(exc).__name__)))
        sys.exit(1)

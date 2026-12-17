"""Single-process offline inference for blinded Chakra trials. No service, installer or downloads."""
import argparse
import datetime
import fcntl
from hashlib import sha256
from importlib import metadata
from importlib.util import spec_from_file_location, module_from_spec
import json
import os
from pathlib import Path
import re
import stat
import sys
import time

MODEL = "qwen4-35b-a3b-4bit"
ADAPTER = "5ab90684b5222fcba7182d1c2e7237b98a9acb18dd0a960e750374ed7a61fbc0"
PROFILE = "0bc09bf382542f50885d857f4035767abbd0f2d9cee46782552269b80788cac5"
ENGINE = {"mlx": "0.32.5", "mlx-lm": "0.32.2+qwen4.9e1accb", "transformers": "5.20.2"}
METHOD = "hapa.chakra-inference/1"
RAM = 48 * 1024**3
CAP = 16 * 1024**2


def require(ok, label):
    if not ok:
        raise ValueError(label)


def dump(obj):
    return json.dumps(obj, ensure_ascii=False, sort_keys=True, allow_nan=False, separators=(",", ":"))


def key(obj):
    return sha256(dump(obj).encode()).hexdigest()


def utc():
    return datetime.datetime.now(datetime.timezone.utc).isoformat(timespec="milliseconds")


def offline():
    os.umask(0o077)
    os.environ.update(HF_HUB_OFFLINE="1", TRANSFORMERS_OFFLINE="1", HF_HUB_DISABLE_TELEMETRY="1",
                      DO_NOT_TRACK="1", TOKENIZERS_PARALLELISM="false", OMP_NUM_THREADS="1",
                      OPENBLAS_NUM_THREADS="1", MKL_NUM_THREADS="1")
    def deny(event, _):
        if event in {"socket.connect","socket.getaddrinfo","socket.bind","os.system","os.fork",
                     "os.posix_spawn","subprocess.Popen","webbrowser.open"}:
            raise PermissionError("offline_only")
    sys.addaudithook(deny)


def approved_adapter(harness):
    entry = harness.resolve(strict=True) / "scripts/qwen4.py"
    content = entry.read_bytes()
    require(not entry.is_symlink() and sha256(content).hexdigest()==ADAPTER, "wrong_adapter")
    adapter = module_from_spec(spec_from_file_location("local_harness_adapter",str(entry)))
    exec(compile(content,str(entry),"exec"),adapter.__dict__)
    require(key(adapter.PROFILE)==PROFILE and adapter.ID==MODEL, "wrong_profile")
    require(all(metadata.version(k)==v for k,v in ENGINE.items()), "wrong_environment")
    return adapter


def prepare(adapter):
    import mlx.core as mx
    require(mx.metal.is_available() and mx.device_info()["memory_size"]>=96*1024**3, "metal_host_required")
    mx.set_cache_limit(2*1024**3)
    mx.set_memory_limit(RAM)
    adapter.verify()
    from mlx_lm import load, stream_generate
    model, tok = load(str(adapter.ROOT),tokenizer_config={"trust_remote_code":False},trust_remote_code=False)
    mx.synchronize()
    return mx, model, tok, stream_generate


def available(body):
    result = []
    for line in body.splitlines():
        v=json.loads(line)
        for r in v.get("evidence",v.get("records",[])):
            if isinstance(r,dict):
                for sub in r["records"]:
                    result.append([sub[0],r["commonPrefix"]+sub[1]])
            else:
                result.append(r[:2])
    return result


def note(text, body):
    try:
        arr=json.loads(text)
        if (not isinstance(arr,list) or len(arr)>3 or
            any(not isinstance(x,list) or len(x)!=2 or not all(isinstance(k,str) and len(k)<=240 for k in x)
                for x in arr) or len({x[0] for x in arr})!=len(arr)):
            return []
        origins=available(body)
        return [x for x in arr if x in origins]
    except (ValueError,TypeError):
        return []


def read_jobs(paths):
    jobs={}
    require(1<=len(paths)<=8, "batch_count")
    for path in paths:
        require(path.is_file() and not path.is_symlink() and path.stat().st_size<=4*1024**2,"input_size")
        payload=json.loads(path.read_bytes())
        require(payload["method"]==METHOD and re.fullmatch("[a-f0-9]{64}",payload["edition"]), "batch_contract")
        for r in payload["requests"]:
            pin=r["key"]
            require(pin==key({k:v for k,v in r.items() if k!="key"}) and r["method"]==METHOD and
                    r["model"]==MODEL and r["edition"]==payload["edition"] and r["temperature"]==0 and
                    r["tokenCeiling"]==10240 and r["outputLimit"]==112 and 0<r["cap"]<=32*1024**2, "request_contract")
            require(1<=len(r["parts"])<=3 and len(r["system"])<=2000, "request_size")
            for p in r["parts"]:
                require(p["bytes"]==len(p["body"].encode()) and 0<p["bytes"]<=64000 and
                        p["who"] in ("soul","mind","voice","self","execution","creation","world"),"part_contract")
            jobs[pin]=r
    require(0<len(jobs)<=256, "request_count")
    return jobs


def generate(state, adapter, r, deadline, stop):
    mx, model, tok, stream = state
    calls, sent, used_tokens=[],[],0
    context=sum(p["bytes"] for p in r["parts"])
    transfer=0
    status="ran"
    for pos in range(len(r["parts"])):
        i=(pos+1)%len(r["parts"])
        p=r["parts"][i]
        body=p["body"]
        if i==0 and sent:
            handoff="\n"+dump({"teammate_reports":sent})
            transfer=len(handoff.encode())*2
            body+=handoff
        if context+transfer>r["cap"]:
            status="context_budget"
            break
        messages=[dict(role="system",content=r["system"]),dict(role="user",content=body)]
        started=time.monotonic()
        require(not stop.exists() and deadline-started>5,"stop_before_call")
        tokens,limit,_,_,_=adapter.prepare({"model":MODEL,"messages":messages,"temperature":0,
            "max_tokens":r["outputLimit"],"chat_template_kwargs":{"enable_thinking":False}},tok)
        if used_tokens+len(tokens)+limit>r["tokenCeiling"]:
            status="token_budget"
            break
        mx.reset_peak_memory()
        out=""
        first=None
        for step in stream(model,tok,tokens,max_tokens=limit,prefill_step_size=4096):
            out+=step.text
            if first is None and out.strip():
                first=time.monotonic()
            require(time.monotonic()<min(started+60,deadline) and not stop.exists(),"stop_during_call")
        mx.synchronize()
        require(mx.get_peak_memory()<=RAM,"memory_limit")
        truncated=step.finish_reason=="length"
        row=dict(who=p["who"],inputTokens=len(tokens),outputTokens=step.generation_tokens,
                 promptHash=key(tokens),milliseconds=round((time.monotonic()-started)*1000),
                 firstMs=round((first-started)*1000) if first else None,peakBytes=mx.get_peak_memory(),
                 output=out,truncated=truncated)
        used_tokens+=row["inputTokens"]+row["outputTokens"]
        if i:
            row["sent"]=[] if truncated else note(out,body)
            sent.append(dict(who=p["who"],pairs=row["sent"]))
        calls.append(row)
    return dict(key=r["key"],edition=r["edition"],method=METHOD,model=MODEL,
                status=status,calls=calls,handoffBytes=transfer,contextBytes=context+transfer)


def journal(path,runtime):
    require(path.name.endswith(".private.jsonl") and path.parent.stat().st_uid==os.getuid()
            and not path.parent.stat().st_mode&0o077, "private_scratch_required")
    fd=os.open(path,os.O_RDWR|os.O_APPEND|os.O_CREAT|os.O_NOFOLLOW|os.O_NONBLOCK,0o600)
    f=os.fdopen(fd,"a+b")
    s=os.fstat(fd)
    require(stat.S_ISREG(s.st_mode) and s.st_size<=CAP and not s.st_mode&0o077 and
            s.st_nlink==1 and s.st_uid==os.getuid(), "private_journal_required")
    fcntl.flock(fd,fcntl.LOCK_EX|fcntl.LOCK_NB)
    f.seek(0)
    completed=set()
    for raw in f:
        require(raw.endswith(b"\n"),"incomplete_receipt")
        r=json.loads(raw)
        seal=r.pop("seal")
        require(r["runtime"]==runtime and r["key"] not in completed and key(r)==seal,"journal_conflict")
        completed.add(r["key"])
    return f,completed


def main():
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--harness",type=Path,required=True)
    parser.add_argument("--journal",type=Path,required=True)
    parser.add_argument("--seconds",type=int,default=900)
    parser.add_argument("--check",action="store_true",help="Validate the pinned interface and queue without loading weights")
    parser.add_argument("batch",type=Path,nargs="+")
    args=parser.parse_args()
    require(45<=args.seconds<=1800,"duration_out_of_range")
    stop=args.journal.parent/"STOP"
    start=time.monotonic()
    require(not stop.exists(),"operator_hold")
    jobs=read_jobs(args.batch)
    adapter=approved_adapter(args.harness)
    runtime=key(dict(adapter=ADAPTER,profile=PROFILE,engine=ENGINE,runner=sha256(Path(__file__).read_bytes()).hexdigest()))
    f,completed=journal(args.journal,runtime)
    with f:
        todo=[r for k,r in jobs.items() if k not in completed]
        print(dump(dict(queued=len(todo),reused=len(jobs)-len(todo),runtime=runtime,revision=adapter.PROFILE["revision"])),flush=True)
        if not todo or args.check:
            return
        state=prepare(adapter)
        setup=round((time.monotonic()-start)*1000)
        for i,r in enumerate(todo):
            if time.monotonic()+20>start+args.seconds or stop.exists():
                print(dump(dict(paused=True,pending=len(todo)-i)),flush=True)
                return
            begins=utc()
            row=generate(state,adapter,r,start+args.seconds,stop)
            row.update(runtime=runtime,started=begins,finished=utc(),cold=i==0,setupMs=setup if i==0 else None)
            data=dump(dict(row,seal=key(row))).encode()+b"\n"
            require(len(data)<=65536 and f.tell()+len(data)<=CAP,"journal_full")
            f.write(data)
            f.flush()
            os.fsync(f.fileno())
            if (i+1)%10==0 or i+1==len(todo):
                print(dump(dict(new=i+1,pending=len(todo)-1-i,elapsed=round(time.monotonic()-start,2))),flush=True)


if __name__=="__main__":
    offline()
    try:
        main()
    except Exception as exc:
        # No prompt, generated text, local paths or owner data in error logs.
        err=str(exc) if isinstance(exc,ValueError) else ""
        print(dump(dict(stopped=True,reason=err if re.fullmatch("[a-z_]{3,64}",err) else type(exc).__name__)))
        sys.exit(1)

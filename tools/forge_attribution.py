"""Separate, owner-only attribution trial. No HTTP, prompt log or generated text.
Run under the trusted, installed MLX Python with -I -B. Only aggregate reporting.
"""
import argparse
from collections import Counter
import contextlib
from hashlib import sha256
from importlib.util import module_from_spec, spec_from_file_location
import json
import os
from pathlib import Path
import sys
import time

HERE = Path(__file__).resolve().parent
PINS = ("chakra_owner", "chakra_model", "chakra_shelf", "forge_owner", "chakra_attribution")
SCHEMA = "hapa.chakra-attribution/1"


def local(name):
    source = HERE / (name + ".py")
    if source.is_symlink() or name not in PINS:
        raise ValueError("changed_local_module")
    mod = module_from_spec(spec_from_file_location(name, source))
    mod.__spec__.loader.exec_module(mod)
    return mod


owner, model, shelf, operator, A = (local(k) for k in PINS)
need, wire = A.need, A.wire


class SourceBoundary:
    """During hydration only the reviewed native zstd stream is eligible.
    The model runs after that phase, with a second, unconditional process ban.
    """
    def __init__(self):
        self.decoder = None
        self.calls = 0
        sys.addaudithook(self.check)

    def check(self, event, fields):
        if event in {"socket.connect","socket.getaddrinfo","socket.bind","os.system","os.fork",
                     "os.posix_spawn","webbrowser.open"}:
            raise PermissionError("local_read_only")
        if event == "subprocess.Popen":
            exe, args, cwd, env = fields
            if (not self.decoder or self.calls>=168 or cwd is not None
                or exe!=str(self.decoder) or list(args)!=[exe,"-q","-d","-c","-M128MB"]
                or env!={"LC_ALL":"C","PATH":"/usr/bin:/bin"}
                or sha256(self.decoder.read_bytes()).hexdigest()!=
                   "aff8169fb421bb925fb16c44a7e0143fa2c7a941dc45cce76b15062a2ce54917"):
                raise PermissionError("outside_source_reader")
            self.calls+=1


class Access:
    def __init__(self, path):
        self.boundary = SourceBoundary()
        self.path = path
        self.v = operator.load_profile(path)
        self.plan, pin = owner.plan(Path(self.v["plan"]))
        need(pin == self.v["planSHA256"], "changed_plan")
        self.db = Path(self.v["db"])
        self.bindings = Path(self.v["bindings"])
        self.m = owner.load_owner(Path(self.v["owner"]))
        self.api, self.cfg, self.index, self.head = owner.activity_reader(
            Path(self.v["reader"]),Path(self.v["config"]),self.plan)
        need(self.cfg["database"].samefile(self.db), "wrong_database")
        self.sources = self.index["report"]["sources"]
        projects = json.loads(owner.exact_file(self.cfg["projects"], 512*1024))
        need(self.api.sc.source.key(projects) == self.sources["projects"], "changed_aliases")
        self.names = A.catalog(projects)
        self.saved = {}
        self.api.inv.approved(self.cfg,self.sources)

    def guard(self,s,full=False):
        self.api.ready(self.cfg)
        need(self.v == operator.load_profile(self.path), "changed_profile")
        b = owner.binding(self.m,self.bindings,s)
        state = owner.read_index(self.m,self.db,b,s,self.plan["edition"])
        need(state[0] and state[1]["digest"] == self.v["watermarks"][s["id"]], "wrong_registration")
        saved = self.saved.setdefault(s["id"], (b,state))
        need(saved == (b,state), "changed_authorization")
        if full:
            self.api.inv.approved(self.cfg,self.sources)
            need(self.api.inv.current(self.cfg)[1] == self.head, "edition_changed")
            projects = json.loads(owner.exact_file(self.cfg["projects"],512*1024))
            need(self.api.sc.source.key(projects)==self.sources["projects"], "project_scope_changed")

    def draw(self):
        used = set()
        rows = []
        for who in owner.SLUGS:
            s = next(t for t in self.plan["identities"] if t["id"] == who)
            self.guard(s)
            linked = shelf.collect(self.api,self.index,s)
            picked, n = A.candidates(linked,used)
            rows.append((s,picked,n))
        return rows

    def load(self,s,picked):
        self.guard(s,True)
        ids = [r["row"]["id"] for r in picked]
        need(len(ids) <= 24, "oversize_read")
        if ids:
            self.boundary.decoder=self.cfg["decoder"]
            try:
                raw = self.api.resolve_many(self.cfg,self.index,ids,replies=True,notes=False)
            finally:
                self.boundary.decoder=None
            packets = raw["turns"] if len(ids)>1 else [raw]
            need(all(p["edition"]==self.index["edition"] for p in packets), "stale_record")
        else:
            packets=[]
        result = A.select(s,picked,packets,self.names)
        self.guard(s,True)
        return result


def brief(s,picked,eligible):
    return dict(self=s["id"],available=eligible,drawn=len(picked),human=sum(bool(x["direct"]) for x in picked),
                pin=A.key([[r["row"]["occurrence"],r["row"]["revision"],r["row"]["responseHash"]] for r in picked]))


def runtime_spec(path):
    v = json.loads(operator.read_private(path))
    need(set(v)=={"working","python","harness"} and all(Path(p).is_absolute() for p in v.values())
         and os.path.abspath(v["python"])==os.path.abspath(sys.executable)
         and Path(v["python"]).samefile(sys.executable), "use_configured_interpreter")
    w = Path(v["working"])
    need(w.is_dir() and not w.is_symlink() and w.stat().st_uid==os.getuid() and not w.stat().st_mode&0o077,
         "private_operator_required")
    need(not (w/"STOP").exists(), "operator_hold")
    return w,Path(v["harness"])


def make_call(adapter,state,item,arm,deadline,stop):
    mx,m,tok,stream=state
    evidence,screen=A.request(item,arm)
    prompt=[{"role":"system","content":A.SYSTEM},{"role":"user","content":evidence}]
    started=time.monotonic()
    need(not stop.exists() and deadline-started>=5,"operator_stopped")
    tokens,*_=adapter.prepare(dict(model=model.MODEL,messages=prompt,temperature=0,max_tokens=1,
                                   chat_template_kwargs={"enable_thinking":False}),tok)
    need(1<=len(tokens)<=8192,"prompt_too_large")
    choices=[list(tok.encode(ch,add_special_tokens=False)) for ch in A.ALPHABET]
    need(all(len(x)==1 for x in choices) and len({x[0] for x in choices})==4,"unexpected_tokenizer")
    ids=mx.array([x[0] for x in choices])
    def sample(logprobs):
        idx=mx.argmax(mx.take(logprobs[0],ids)).item()
        return mx.array([choices[idx][0]],dtype=mx.uint32)
    out=""
    mx.reset_peak_memory()
    for step in stream(m,tok,tokens,max_tokens=1,prefill_step_size=4096,sampler=sample):
        out+=step.text
        need(time.monotonic()<min(started+60,deadline) and not stop.exists(),"operator_stopped")
    mx.synchronize()
    need(mx.get_peak_memory()<=model.RAM and len(out)==1 and out in A.ALPHABET,"refused_response")
    return dict(answer=A.ALPHABET.index(out),visible=screen,input=len(tokens),output=1,
                bytes=len(evidence.encode()),ms=round((time.monotonic()-started)*1000))


def add(f,entry):
    made=(wire(dict(entry,seal=A.key(entry)))+"\n").encode()
    need(len(made)<2048 and f.tell()+len(made)<=1024*1024,"full_local_journal")
    f.write(made)
    f.flush()
    os.fsync(f.fileno())


def totals(access,header,runtime,slots,entries):
    areas=[]
    for s,_,_ in slots:
        who=s["id"]
        census=entries.get("area-"+who)
        need(census and census["self"]==who, "unfinished_draw")
        meta=census["info"]
        rows=[r for r in entries.values() if r["self"]==who and "case" in r]
        need(len(rows)==meta["cases"] and set(r["case"] for r in rows)==set(range(meta["cases"]))
             and Counter(r["expected"] for r in rows)==Counter(dict(enumerate(meta["labels"]))),
             "unfinished_scope")
        access.guard(s,True)
        areas.append(dict(self=who,counts=meta,arms=A.measure(rows)))
    body=dict(header,schema=SCHEMA,model=model.MODEL,engine=model.ENGINE,runtime=runtime,areas=areas)
    return dict(body,digest=A.key(body))


def run(access,picks,header,work,harness,args):
    started=time.monotonic()
    deadline=started+args.seconds
    stop=work/"STOP"
    pins={k:sha256((HERE/(k+".py")).read_bytes()).hexdigest() for k in PINS}
    runtime=A.key(dict(model=model.ADAPTER,env=model.ENGINE,profile=model.PROFILE,code=pins,
                       method=SCHEMA,worker=sha256(Path(__file__).read_bytes()).hexdigest(),
                       draw=args.draw))
    slots=[x for x in picks if not args.area or args.area==x[0]["id"]]
    ledger=work/("speaker-"+runtime[:20]+".private.jsonl")
    need(not args.report or (not args.area and ledger.is_file()),"no_full_result")
    journal,done=model.journal(ledger,runtime)
    with journal as f:
        f.seek(0)
        entries={r["key"]:r for r in map(json.loads,f)}
        if args.report:
            return totals(access,header,runtime,slots,entries)
        todo=[]
        for s,picked,eligible in slots:
            who=s["id"]
            name="area-"+who
            if name in entries:
                n=entries[name]["info"]["cases"]
                if all(who+"-"+str(i) in done for i in range(n)):
                    continue
            need(time.monotonic()<deadline and not stop.exists(),"operator_stopped")
            cases,info=access.load(s,picked)
            info.update(available=eligible)
            signature=A.key([[x["stamp"],x["phrase"],x["expected"]] for x in cases])
            if name in entries:
                need(entries[name]["pin"]==signature and entries[name]["info"]==info,"changed_draw")
            else:
                add(f,dict(runtime=runtime,key=name,self=who,pin=signature,info=info))
            for i,case in enumerate(cases):
                key=who+"-"+str(i)
                if key not in done:
                    todo.append((s,case,key,i))
        need(access.boundary.decoder is None,"reader_still_open")
        model.offline()
        if not todo:
            return dict(runtime=runtime,new=0,pending=0)
        # Each inference sees just one pair. No model callback or reusable KV state.
        adapter=model.approved_adapter(harness)
        state=model.prepare(adapter)
        last=None
        index=0
        for s,item,key,i in todo:
            if time.monotonic()+15>deadline or stop.exists():
                break
            if s!=last:
                if last:
                    access.guard(last,True)
                last=s
                access.guard(last,True)
            access.guard(s)
            result=dict(key=key,runtime=runtime,self=s["id"],case=i,expected=item["expected"])
            # Rotate presentation order evenly within each Self.
            for offset in range(4):
                arm=A.ARMS[(i+offset)%4]
                access.api.ready(access.cfg)
                result[arm]=make_call(adapter,state,item,arm,deadline,stop)
            access.guard(s)
            add(f,result)
            index+=1
        if last:
            access.guard(last,True)
        return dict(runtime=runtime,new=index,pending=len(todo)-index,seconds=round(time.monotonic()-started,2))


def experiment(args):
    need(sys.flags.isolated and sys.dont_write_bytecode, "require_isolated_python")
    os.umask(0o077)
    work, harness = runtime_spec(args.runtime)
    access = Access(args.profile)
    picks = access.draw()
    draws = [brief(*x) for x in picks]
    pin = A.key(dict(draws=draws, revision=access.plan["revision"], edition=access.index["edition"],
                     plan=access.v["planSHA256"],owner=access.v["watermarks"]))
    header = dict(revision=access.plan["revision"],edition=access.index["edition"],draw=pin)
    if args.plan:
        return dict(**header,scopes=draws,started=False)
    need(args.draw == pin,"review_dated_draw")
    if args.check:
        return dict(**header,scopes=[dict(brief(s,p,n),**access.load(s,p)[1]) for s,p,n in picks
                                     if not args.area or args.area==s["id"]],started=False)
    return run(access,picks,header,work,harness,args)


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--profile",required=True,type=Path)
    parser.add_argument("--runtime",required=True,type=Path)
    group = parser.add_mutually_exclusive_group(required=True)
    for k in ("plan","check","measure","report"):
        group.add_argument("--"+k,action="store_true")
    parser.add_argument("--draw")
    parser.add_argument("--area",choices=owner.SLUGS)
    parser.add_argument("--seconds",type=int,default=360)
    args=parser.parse_args()
    need(45<=args.seconds<=900,"invalid_time_limit")
    with open(os.devnull,"w") as quiet,contextlib.redirect_stdout(quiet),contextlib.redirect_stderr(quiet):
        result=experiment(args)
    print(wire(result))


if __name__=="__main__":
    try:
        main()
    except (Exception, KeyboardInterrupt) as error:
        # Never forward a source, model token, path or exception payload.
        print(wire(dict(stopped=True,reason=type(error).__name__,
                        position=[(Path(f.filename).name, f.lineno) for f in
                                  __import__("traceback").extract_tb(error.__traceback__) if Path(f.filename).parent==HERE])))
        sys.exit(1)

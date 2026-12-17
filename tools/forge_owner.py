"""Local Second Brain handoff for the Constellations workshop.

Run with isolated Python and a trusted operator profile outside Git. No server
or account needed. Only the operator can request an exact, private body.
"""
import argparse
from datetime import datetime, timezone
import hashlib
import json
import os
from pathlib import Path
import stat
import subprocess
import sys

HERE = Path(__file__).resolve().parent
KEYS = {"owner", "db", "reader", "config", "bindings", "plan"}


def require(flag, code):
    if not flag:
        raise ValueError(code)


def read_private(path):
    fd = os.open(path, os.O_RDONLY | os.O_NOFOLLOW | os.O_NONBLOCK)
    with os.fdopen(fd, "rb") as f:
        info = os.fstat(fd)
        require(stat.S_ISREG(info.st_mode) and info.st_uid == os.getuid() and
                not info.st_mode & 0o077 and info.st_size <= 262144, "private_regular_file_required")
        raw = f.read(262145)
        require(len(raw) == info.st_size, "profile_changed")
    return raw


def load_profile(path):
    data = json.loads(read_private(path))
    require(set(data) == KEYS | {"node", "planSHA256", "watermarks"}, "invalid_profile")
    require(all(Path(data[k]).is_absolute() for k in KEYS | {"node"}), "absolute_operator_paths_required")
    require(data["planSHA256"] == hashlib.sha256(read_private(data["plan"])).hexdigest(), "plan_changed")
    return data


def pipe(command, data, step, timeout=60):
    # One bounded CLI invocation. No shell, environment preload or path from a recipe.
    r = subprocess.run(command, input=data, capture_output=True, timeout=timeout, check=False,
                       cwd=HERE.parent, env={"LANG": "en_US.UTF-8", "PATH": "/usr/bin:/bin"})
    if r.returncode:
        if step == "owner":
            try:
                failure = json.loads(r.stdout)
            except (ValueError, UnicodeError):
                failure = {}
            if isinstance(failure, dict) and isinstance(failure.get("error"),str):
                raise ValueError(failure["error"])
        raise ValueError(step + "_failed")
    return r.stdout


def public_filter(cfg, who, raw):
    require(0<len(raw)<=4096, "invalid_lookup")
    item = json.loads(raw)
    require(isinstance(item,dict) and set(item) in ({"namespace","revision","record","selection"},
             {"namespace","revision","record","project","inputs","responses"}) and
             all(type(x) is int and x>=0 if k in ("inputs","responses") else
                 isinstance(x,str) and 0<len(x)<=256 and "\x00" not in x for k,x in item.items()), "invalid_lookup")
    rebuilt = json.loads(pipe([cfg["node"],str(HERE/"selves.cjs"),"lookup",who,item["record"]], b"", "lookup"))
    require(item==rebuilt, "lookup_edition_or_selector_changed")
    return (["--selection",item["selection"]] if "selection" in item else
            ["--project",item["project"],"--project-totals",str(item["inputs"]),str(item["responses"])])


def process(args):
    cfg = load_profile(args.profile)
    cmd = [sys.executable, "-I", "-B", str(HERE/"chakra_owner.py")]
    scope = []
    for k in sorted(KEYS):
        scope.extend(["--"+k, cfg[k]])
    require(args.who in cfg["watermarks"], "unknown_self")
    scope += ["--self",args.who,"--watermark",cfg["watermarks"][args.who]]
    raw = b""
    if args.past or args.route_test:
        cmd += ["past" if args.past else "route-test"]
    elif args.prior:
        raw=sys.stdin.buffer.read(4097)
        require(0 < len(raw) <= 4096, "invalid_locator")
        cmd += ["prior","--locator","--limit",str(args.limit)]
        if args.prove:
            cmd.append("--prove")
    elif args.shelf:
        cmd += ["shelf","--limit",str(args.limit)]
        if args.resume:
            raw = sys.stdin.buffer.read(129)
            require(0<len(raw)<=128 and raw.strip(), "invalid_shelf_cursor")
            cmd.append("--resume")
        if args.walk:
            cmd.append("--walk")
        if args.prove:
            cmd.append("--prove")
    elif args.check_filters:
        raw = pipe([cfg["node"],str(HERE/"selves.cjs"),"filters",args.who],b"","filters")
        cmd += ["check-filters"]
    elif args.lookup or args.find or args.query_stdin:
        cmd += ["find","--offset",str(args.offset),"--limit",str(args.limit)]
        if args.lookup:
            cmd += public_filter(cfg,args.who,sys.stdin.buffer.read(4097))
        elif args.query_stdin:
            raw = sys.stdin.buffer.read(8193)
            require(0<len(raw)<=8192 and raw.strip(),"invalid_terms")
            cmd += ["--query-stdin"]
        elif args.project:
            cmd += ["--project",args.project]
    elif args.build:
        setup = [cfg["node"],str(HERE/"selves.cjs"),"owner-budgets" if args.sweep else "owner-request",str(args.build.absolute())]
        raw = pipe(setup, b"", "setup")
        require(len(raw) <= 262144 and json.loads(raw)["who"] == args.who, "different_self")
        cmd += ["recall", "--limit", str(args.limit)]
        if args.prove:
            cmd.append("--prove")
    else:
        require(not args.prove or args.window is not None, "prove_requires_window_or_build")
        if args.locator:
            raw = sys.stdin.buffer.read(4097)
        else:
            require(all(args.open), "source_and_revision_required")
            ref = dict(id=args.open[0],revision=args.open[1])
            if args.project:
                ref.update(project=args.project)
            raw = json.dumps(ref).encode()
        require(0 < len(raw) <= 4096, "invalid_locator")
        cmd += ["turn","--locator"]
        if args.window is not None or args.near is not None:
            if args.window is not None:
                cmd += ["--window",str(args.window)]
            else:
                cmd += ["--near",args.near]
                if args.before is not None:
                    cmd += ["--before",str(args.before)]
            if args.bytes is not None:
                cmd += ["--bytes",str(args.bytes)]
            if args.prove:
                cmd.append("--prove")
    require(not args.project or args.open or args.find, "project_requires_find_or_open")
    for field in ["replies","notes","private_output","protect","balance","sweep"]:
        if getattr(args,field):
            cmd.append("--"+field.replace("_","-"))
    result = json.loads(pipe(cmd+scope, raw, "owner", 150))
    require(result.get("ok") is True and result["planSHA256"]==cfg["planSHA256"], "unverified_owner")
    if args.build:
        payload = json.dumps(json.loads(raw),ensure_ascii=False,separators=(",",":"))
        require(result["recipeSHA256"] == hashlib.sha256(payload.encode()).hexdigest(), "changed_recipe")
    if args.locate is not None:
        require(1<=args.locate<=len(result.get("matches",[])), "match_not_on_page")
        return result["matches"][args.locate-1]["locator"]
    return result


def receipt(result, raw):
    """Export only counts, digests and the exact build binding for local inspection."""
    def fingerprint(v):
        return hashlib.sha256(json.dumps(v,sort_keys=True,ensure_ascii=False,
                              separators=(",",":")).encode()).hexdigest()
    keys = ("self", "revision", "edition", "budget", "bytes", "returned", "verified", "wholeInputs",
            "responsesIncluded", "notesIncluded", "reopened", "recipeSHA256", "packetSHA256", "mode",
            "selectedFilters", "equippedFilters", "selectedInputProjects", "selectedReplyOnlyProjects",
            "equippedProjects", "distinctConversations")
    schema="hapa.chakra-recall-proof/1"
    if "trials" in result:
        schema="hapa.chakra-recall-sweep/1"
        keys=("self","revision","edition","budget","mode","verified","limit","replies","notes","recipeSHA256",
              "selectionSHA256","fullInputBytes","cueSentences","trials")
    elif result.get("strategy") in ("protect","balance"):
        schema="hapa.chakra-recall-proof/2"
        keys+=("strategy","cueSentences","retainedCues","addedQuotes","fullInputBytes","quotedInputBytes")
    record = {k:result[k] for k in keys}
    record["at"] = datetime.now(timezone.utc).isoformat(timespec="seconds")
    record["schema"] = schema
    record["buildSHA256"] = fingerprint(raw)
    return dict(record,digest=fingerprint(record))


def main():
    os.umask(0o077)
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--profile", required=True, type=Path)
    parser.add_argument("--self", required=True, dest="who")
    which = parser.add_mutually_exclusive_group(required=True)
    which.add_argument("--check-filters",action="store_true",help="Compare all activity, skill and primary project counts for this Self")
    which.add_argument("--lookup",action="store_true",help="Read a public lookup filter from the Forge on stdin")
    which.add_argument("--prior",action="store_true",help="Take a bound locator on stdin and look for earlier activity in its own conversation")
    which.add_argument("--route-test",action="store_true",help="Measure the benefit of knowing the source conversation for the same sample")
    which.add_argument("--past",action="store_true",help="Measure earlier thread retrieval on a fixed, human-only sample")
    which.add_argument("--shelf",action="store_true",help="Page through all area tags and primary project links in chronological order")
    parser.add_argument("--walk",action="store_true",help="Verify every shelf page by metadata only")
    parser.add_argument("--resume",action="store_true",help="Read the exact previous shelf next token on stdin")
    which.add_argument("--find",action="store_true",help="Search this Self by area or by its own --project")
    which.add_argument("--query-stdin",action="store_true",help="Search this area with terms from stdin")
    parser.add_argument("--offset",type=int,default=0,help="Start a search page at this zero-based offset")
    parser.add_argument("--locate",type=int,help="Emit one private reference, counted from 1 in this page")
    which.add_argument("--build", type=Path, help="Use one workshop settings export")
    which.add_argument("--open", nargs=2, metavar=("ID","REVISION"), help="Check an original by exact ID and revision")
    which.add_argument("--locator",action="store_true",help="Read an exact locator (id, revision, optional project) on stdin")
    parser.add_argument("--window",type=int,help="Read from a Unicode offset with --open. Use 0 to start.")
    parser.add_argument("--near",help="Center on the last literal occurrence of a phrase")
    parser.add_argument("--before",type=int,help="End the phrase search at this Unicode cursor")
    parser.add_argument("--bytes",type=int,help="1024–131072 UTF-8 bytes per window including its source, default 8192")
    parser.add_argument("--project", help="Restrict --find or --open to this primary project")
    parser.add_argument("--limit",type=int,default=4,help="1–12 turns in a build, 1–100 in a search")
    parser.add_argument("--replies",action="store_true")
    parser.add_argument("--notes",action="store_true")
    parser.add_argument("--prove",action="store_true",help="Reopen each included source and verify offsets")
    parser.add_argument("--sweep",action="store_true",help="Compare standard, balanced and protected packing at fixed budgets. Use --prove.")
    parser.add_argument("--balance",action="store_true",help="Retain optional channels and spend remaining space on human inputs")
    parser.add_argument("--protect",action="store_true",help="Prioritize possible constraints and fuller inputs before additional channels")
    parser.add_argument("--report", action="store_true", help="Return only a matching proof for the Forge. Requires --prove.")
    parser.add_argument("--private-output",action="store_true",help="Emit private matches for search, or private text for retrieval, only to trusted stdout")
    args = parser.parse_args()
    try:
        search = args.lookup or args.find or args.query_stdin
        require(not args.check_filters or not (args.prove or args.replies or args.notes or args.private_output),
                "filters_are_metadata_only")
        require(not (args.walk or args.resume) or args.shelf, "shelf_required")
        if args.past or args.route_test:
            require(not (args.private_output or args.prove or args.replies or args.notes), "study_is_aggregate_only")
        if args.shelf or args.prior:
            require(not (args.replies or args.notes) and 1<=args.limit<=(24 if args.prove else 100),"invalid_shelf_window")
            require(not args.walk or not (args.resume or args.prove or args.private_output), "walk_is_metadata_only")
        if search:
            require(1<=args.limit<=100 and args.offset>=0, "invalid_window")
            require(not (args.replies or args.notes or args.prove), "find_returns_references_only")
        require(not args.offset or search, "offset_requires_search")
        require(args.locate is None or ((search or args.shelf or args.prior) and args.private_output and 1<=args.locate<=args.limit),
                "locate_requires_private_search_position")
        require(args.window is None or args.near is None,"choose_range_or_phrase")
        require(args.before is None or args.near is not None,"before_requires_phrase")
        require(args.bytes is None or args.window is not None or args.near is not None,"bytes_requires_window")
        if args.window is not None or args.near is not None:
            require((args.open or args.locator) and not (args.replies or args.notes),"only_open_human_input_with_window")
            require(not args.prove or (args.window==0 and not args.private_output),"proof_starts_at_zero_without_payload")
        require(not (args.balance or args.protect) or args.build,"policy_requires_build")
        require(sum((args.sweep,args.balance,args.protect))<=1,"choose_one_policy")
        require(not args.sweep or (args.build and args.prove and not args.private_output and not args.protect),
                "sweep_needs_proof_and_counts_only")
        require(not args.report or (args.build and args.prove and not args.private_output), "report_requires_proof_only")
        raw = None
        if args.report:
            # Bind to validated settings, including the name. Resolve only regular files.
            cfg = load_profile(args.profile)
            cmd = [cfg["node"],str(HERE/"selves.cjs"),"setup",str(args.build.absolute())]
            raw = json.loads(pipe(cmd,b"", "setup"))["value"]
        value = process(args)
        if args.report and value.get("status")=="packed":
            require(json.loads(pipe(cmd,b"","setup"))["value"]==raw,"changed_build")
            value = receipt(value,raw)
    except Exception as ex:
        code = str(ex) if isinstance(ex,ValueError) else ""
        code = code if len(code) <= 80 and code.replace("_","").isalnum() and code.isascii() else "local_request_refused"
        print(json.dumps({"ok":False,"error":code}))
        return 1
    print(json.dumps(value,separators=(",",":"),ensure_ascii=False))
    return 0 if value.get("status","packed") == "packed" else 2


if __name__ == "__main__":
    sys.exit(main())

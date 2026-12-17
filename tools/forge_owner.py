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


def process(args):
    cfg = load_profile(args.profile)
    cmd = [sys.executable, "-I", "-B", str(HERE/"chakra_owner.py")]
    scope = []
    for k in sorted(KEYS):
        scope.extend(["--"+k, cfg[k]])
    require(args.who in cfg["watermarks"], "unknown_self")
    scope += ["--self",args.who,"--watermark",cfg["watermarks"][args.who]]
    raw = b""
    if args.build:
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
    require(not args.project or args.open, "project_used_only_for_open")
    for field in ["replies","notes","private_output","protect","balance","sweep"]:
        if getattr(args,field):
            cmd.append("--"+field.replace("_","-"))
    result = json.loads(pipe(cmd+scope, raw, "owner", 150))
    require(result.get("ok") is True and result["planSHA256"]==cfg["planSHA256"], "unverified_owner")
    if args.build:
        payload = json.dumps(json.loads(raw),ensure_ascii=False,separators=(",",":"))
        require(result["recipeSHA256"] == hashlib.sha256(payload.encode()).hexdigest(), "changed_recipe")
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
    which.add_argument("--build", type=Path, help="Use one workshop settings export")
    which.add_argument("--open", nargs=2, metavar=("ID","REVISION"), help="Check an original by exact ID and revision")
    which.add_argument("--locator",action="store_true",help="Read an exact locator (id, revision, optional project) on stdin")
    parser.add_argument("--window",type=int,help="Read from a Unicode offset with --open. Use 0 to start.")
    parser.add_argument("--near",help="Center on the last literal occurrence of a phrase")
    parser.add_argument("--before",type=int,help="End the phrase search at this Unicode cursor")
    parser.add_argument("--bytes",type=int,help="1024–131072 UTF-8 bytes per window including its source, default 8192")
    parser.add_argument("--project", help="For an original linked through a primary project only")
    parser.add_argument("--limit",type=int,default=4,help="1–12 selected turns")
    parser.add_argument("--replies",action="store_true")
    parser.add_argument("--notes",action="store_true")
    parser.add_argument("--prove",action="store_true",help="Reopen each included source and verify offsets")
    parser.add_argument("--sweep",action="store_true",help="Compare standard, balanced and protected packing at fixed budgets. Use --prove.")
    parser.add_argument("--balance",action="store_true",help="Retain optional channels and spend remaining space on human inputs")
    parser.add_argument("--protect",action="store_true",help="Prioritize possible constraints and fuller inputs before additional channels")
    parser.add_argument("--report", action="store_true", help="Return only a matching proof for the Forge. Requires --prove.")
    parser.add_argument("--private-output",action="store_true",help="Emit private text to trusted local stdout")
    args = parser.parse_args()
    try:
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

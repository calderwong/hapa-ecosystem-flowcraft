#!/usr/bin/env python3
"""Atomically publish the allowlisted aggregate and its public HTML projection."""
import argparse
import base64
from datetime import date
import json
from pathlib import Path
import subprocess
import sys
import re
from tempfile import TemporaryDirectory

REPO = "repos/calderwong/hapa-ecosystem-flowcraft"
ID = 1477367327
BRANCH = REPO + "/git/ref/heads/main"
PUBLIC = "Hapa-Constellations/"
METRICS = "Resume-Metrics.json"
PAGE = "agent-data.html"
SOURCES = (METRICS, "Skill-Activity.json", "ecosystem.json", PAGE)
MUTATION = """mutation($input: CreateCommitOnBranchInput!) {
  createCommitOnBranch(input: $input) { commit { oid } }
}"""
FIELDS = {
    "youtube": ("watched", "watchEvents", "transcribed", "transcriptWords", "historyImportedThrough"),
    "conversations": ("exchanges", "threads", "sentWords", "replyWords", "withoutReply"),
    "skills": ("personal", "crossConversation"),
    "cards": ("wiki", "indexed"),
}


def calendar(v):
    return type(v) is str and len(v)==10 and date.fromisoformat(v).isoformat()==v


def validate(x):
    if set(x) != {"schema","asOf","registrations",*FIELDS} or x["schema"]!="hapa.constellations.resume-metrics/1":
        raise ValueError("unexpected aggregate fields")
    if not calendar(x["asOf"]):
        raise ValueError("invalid export date")
    def count(v):
        if type(v) is not int or not 0<=v<=2**53-1:
            raise ValueError("unexpected count")
    count(x["registrations"])
    for group, fields in FIELDS.items():
        if set(x[group])!=set(fields):
            raise ValueError("unexpected aggregate member")
        for k, v in x[group].items():
            if k=="historyImportedThrough":
                if not calendar(v) or v>x["asOf"]:
                    raise ValueError("invalid import date")
            else:
                count(v)
    y=x["youtube"]
    if not (0<=y["transcribed"]<=y["watched"]<=y["watchEvents"]) or not y["watched"]:
        raise ValueError("inconsistent YouTube counts")
    if x["skills"]["crossConversation"]>x["skills"]["personal"]:
        raise ValueError("inconsistent skill counts")
    return (json.dumps(x, ensure_ascii=True, indent=2, sort_keys=True)+"\n").encode()


def api(endpoint, body=None):
    args=["gh","api",endpoint]
    if body is not None:
        args+=["-X","POST","--input","-"]
    r=subprocess.run(args, input=None if body is None else json.dumps(body),
                     text=True, capture_output=True,check=True,timeout=40)
    return json.loads(r.stdout)


def sha(oid):
    if type(oid) is not str or not re.fullmatch(r"[a-f0-9]{40}", oid):
        raise ValueError("invalid commit identity")
    return oid


def snapshot(call, ref, name):
    info=call(REPO+"/contents/"+PUBLIC+name+"?ref="+sha(ref))
    if info.get("path")!=PUBLIC+name:
        raise ValueError("unexpected public input: "+name)
    # Contents omits the payload above 1 MB; read the immutable Git blob instead.
    if info.get("encoding")!="base64":
        oid=sha(info["sha"])
        info=call(REPO+"/git/blobs/"+oid)
        if info.get("sha")!=oid or info.get("encoding")!="base64":
            raise ValueError("unexpected public blob: "+name)
    return base64.b64decode("".join(info["content"].split()), validate=True)


def publish(payload, write, call=api, render=None):
    # The renderer is installed and hash-pinned alongside this script.
    if render is None:
        from public_state import render_agent_page
        render=render_agent_page
    repo=call(REPO)
    if (repo["id"],repo["visibility"],repo["default_branch"])!=(ID,"public","main"):
        raise ValueError("unexpected destination identity")
    ref=call(BRANCH)
    if ref.get("ref")!="refs/heads/main" or ref["object"].get("type")!="commit":
        raise ValueError("unexpected main reference")
    parent=sha(ref["object"]["sha"])
    previous={name:snapshot(call,parent,name) for name in SOURCES}
    incoming=json.loads(payload)
    payload=validate(incoming)
    prior=json.loads(previous[METRICS])
    if incoming["asOf"]<prior["asOf"]:
        raise ValueError("will not replace a newer publication")
    if prior==incoming:
        payload=previous[METRICS]
    with TemporaryDirectory(prefix="hapa-resume-public-") as path:
        root=Path(path)
        for name,content in previous.items():
            (root/name).write_bytes(content)
        (root/METRICS).write_bytes(payload)
        page=render(root)
    if not isinstance(page,bytes) or not page or len(page)>262144:
        raise ValueError("unexpected generated agent page")
    expected={METRICS:payload,PAGE:page}
    if all(previous[name]==content for name,content in expected.items()):
        return "unchanged"
    if not write:
        return "verified destination; not written"
    body={"query":MUTATION,"variables":{"input":{
        "branch":{"repositoryNameWithOwner":"calderwong/hapa-ecosystem-flowcraft","branchName":"main"},
        "expectedHeadOid":parent,
        "message":{"headline":"Sync approved Living Résumé aggregate and agent summary"},
        "fileChanges":{"additions":[{"path":PUBLIC+name,"contents":base64.b64encode(content).decode("ascii")}
                                    for name,content in expected.items()]},
    }}}
    result=call("graphql",body)
    if result.get("errors"):
        raise ValueError("atomic main update refused")
    committed=sha(result["data"]["createCommitOnBranch"]["commit"]["oid"])
    receipt=call(REPO+"/git/commits/"+committed)
    if [p["sha"] for p in receipt["parents"]]!=[parent]:
        raise ValueError("unexpected publication parent")
    for name,content in {**previous,**expected}.items():
        if snapshot(call,committed,name)!=content:
            raise ValueError("read-back mismatch: "+name)
    return "published "+committed


def main():
    a=argparse.ArgumentParser()
    a.add_argument("--publish",action="store_true")
    args=a.parse_args()
    raw=sys.stdin.buffer.read(8193)
    if len(raw)>8192:
        raise ValueError("aggregate too large")
    print(publish(validate(json.loads(raw)),args.publish))

if __name__=="__main__":
    main()

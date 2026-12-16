#!/usr/bin/env python3
"""Publish exactly one allowlisted aggregate JSON file, never source records."""
import argparse
import base64
from datetime import date
import json
from pathlib import Path
import subprocess
import sys

REPO = "repos/calderwong/hapa-ecosystem-flowcraft"
ID = 1477367327
FILE = REPO + "/contents/Hapa-Constellations/Resume-Metrics.json"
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
        args+=["-X","PUT","--input","-"]
    r=subprocess.run(args, input=None if body is None else json.dumps(body),
                     text=True, capture_output=True,check=True,timeout=40)
    return json.loads(r.stdout)


def publish(payload, write, call=api):
    repo=call(REPO)
    if (repo["id"],repo["visibility"],repo["default_branch"])!=(ID,"public","main"):
        raise ValueError("unexpected destination identity")
    current=call(FILE+"?ref=main")
    incoming=json.loads(payload)
    prior=json.loads(base64.b64decode(current["content"]))
    if incoming["asOf"]<prior["asOf"]:
        raise ValueError("will not replace a newer publication")
    if prior==incoming:
        return "unchanged"
    if not write:
        return "verified destination; not written"
    body=dict(sha=current["sha"],branch="main",message="Sync approved Living Résumé aggregate counts",
              content=base64.b64encode(payload).decode("ascii"))
    new=call(FILE,body)
    got=call(FILE+"?ref=main")
    if base64.b64decode(got["content"])!=payload:
        raise ValueError("read-back mismatch")
    return "published "+new["commit"]["sha"]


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

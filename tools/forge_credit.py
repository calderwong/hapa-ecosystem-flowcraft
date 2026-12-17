"""Resolve the two sides of a registered project mention. No model, text or locator output."""
import argparse
from importlib.util import module_from_spec, spec_from_file_location
import json
import os
from pathlib import Path
import sys


def need(condition):
    if not condition:
        raise ValueError("unverified_project_reference")


def sides(human,reply):
    if reply is None:
        return "reply_unavailable"
    return ("neither","human","reply","both")[int(human)+2*int(reply)]


def checked(host,access,ref,who,project,phrase=None):
    owner,A = host.owner,host.A
    need(type(ref) is dict and set(ref)=={"id","revision","self","ownerHead","edition","project"})
    s=next(s for s in access.plan["identities"] if s["id"]==who)
    project=project.strip()
    need(project==ref["project"] and project in s["projects"])
    args=argparse.Namespace(who=who, watermark=access.v["watermarks"][who], private_output=True,
                            replies=True, notes=False, window=None, near=None)
    owner.lookup_locator(ref,args)
    need(args.locator_edition==access.index["edition"])
    access.guard(s,True)
    api=access.api
    row=api.find.get(access.index,args.turn)
    need(row["inputKind"]=="text" and row["id"]==args.turn and row["revision"]==args.turn_revision)
    catalog=json.loads(owner.exact_file(access.cfg["projects"],512*1024))
    need(api.sc.source.key(catalog)==access.sources["projects"])
    names=api.inv.cm.Names(catalog)
    if phrase is not None:
        need(phrase==phrase.strip() and access.names.get(phrase.lower())==project)
    access.boundary.decoder=access.cfg["decoder"]
    try:
        msg=owner.turn(api,access.cfg,access.index,s,args)["record"]
    finally:
        access.boundary.decoder=None
    need(msg["occurrence"]==row["occurrence"] and msg["user"]["role"]=="user" and
         len(msg["replies"])==row["replyCount"] and all(p["role"]=="assistant" for p in msg["replies"]))
    human=msg["user"]["text"]
    reply="\n".join(p["text"] for p in msg["replies"]) if row["paired"] else None
    need(bool(reply)==bool(row["paired"]))
    byHuman=names.match(api.inv.sa.clean(human))
    byReply=names.match(reply) if reply is not None else set()
    need(byHuman==set(row["projects"]) and byReply-byHuman==set(row["replyProjects"]))
    h=project in byHuman
    r=project in byReply if reply is not None else None
    value=dict(schema="hapa.chakra-project-sides/1", self=who, project=project,
               activity=access.index["edition"], revision=s["revision"], locatorSHA256=A.key(ref),
               human=h, reply=r, registered=sides(h,r),
               link="input" if h else "reply-only", parts=len(msg["replies"]))
    if phrase is not None:
        regex=A.pattern(phrase)
        x=bool(regex.search(human))
        y=bool(regex.search(reply)) if reply is not None else None
        value["spelling"]=dict(phraseSHA256=A.key(phrase.lower()),originalHuman=x,originalReply=y,
                               literal=sides(x,y))
    access.guard(s,True)
    return dict(value,digest=A.key(value))


def main():
    parser=argparse.ArgumentParser()
    parser.add_argument("--profile",type=Path,required=True)
    parser.add_argument("--self",dest="who",required=True)
    parser.add_argument("--project",required=True)
    parser.add_argument("--phrase",help="Optional public catalog spelling to check separately")
    args=parser.parse_args()
    need(sys.flags.isolated and sys.dont_write_bytecode)
    os.umask(0o077)
    raw=sys.stdin.buffer.read(4097)
    need(0<len(raw)<=4096)
    source=Path(__file__).resolve().with_name("forge_attribution.py")
    need(not source.is_symlink())
    spec=spec_from_file_location("forge_attribution",source)
    host=module_from_spec(spec)
    spec.loader.exec_module(host)
    result=checked(host,host.Access(args.profile),json.loads(raw),args.who,args.project,args.phrase)
    print(host.wire(result))


if __name__=="__main__":
    try:
        main()
    except Exception:
        print('{"status":"refused","reason":"Check the current project alias, original reference, edition and owner access."}')
        sys.exit(1)

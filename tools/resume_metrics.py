#!/usr/bin/env python3
"""Read-only, aggregate-only projection for the Constellations résumé."""
import argparse
import datetime as dt
import json
from pathlib import Path
import sqlite3

SCHEMA = "hapa.constellations.resume-metrics/1"


def youtube(db, words):
    watched = dict(db.execute("""
        SELECT i.external_id, COUNT(*) FROM exposures e
        JOIN content_items i ON i.item_id=e.item_id
        WHERE e.action='watched' AND e.source_system='youtube'
          AND i.external_id IS NOT NULL AND i.external_id != ''
        GROUP BY i.external_id
    """))
    # Pick one nonblank transcript per watched video; additional chunks/versions
    # must not add another video or inflate text totals.
    text_counts = {}
    for vid, text in db.execute("""
        SELECT i.external_id,t.text FROM content_texts t
        JOIN content_items i ON i.item_id=t.item_id
        WHERE t.text_type='transcript' AND i.source_system='youtube'
    """):
        if vid in watched and text and text.strip():
            text_counts[vid] = max(text_counts.get(vid, 0), words(text))
    # The ingest timestamp reflects imported history, not the date of export.
    imported = db.execute("""
        SELECT substr(max(created_at),1,10) FROM exposures
        WHERE source_system='youtube' AND action='watched'
    """).fetchone()[0]
    if not watched or not imported:
        raise ValueError("YouTube source empty; keep last verified publication")
    return dict(watched=len(watched), watchEvents=sum(watched.values()),
                transcribed=len(text_counts), transcriptWords=sum(text_counts.values()),
                historyImportedThrough=imported)


def main():
    p = argparse.ArgumentParser()
    p.add_argument("--db", required=True, type=Path)
    p.add_argument("--wiki-cards", required=True, type=Path)
    a = p.parse_args()
    # Load only the reviewed owner reader through the caller's pinned PYTHONPATH.
    import contribution_metrics as owner
    with sqlite3.connect(a.db.resolve().as_uri()+"?mode=ro", uri=True) as db:
        db.row_factory = sqlite3.Row
        db.execute("PRAGMA query_only=ON")
        db.execute("BEGIN")
        y = youtube(db, owner.brain.word_count)
        convo, pairs = owner.sized(db)
        # Count from persisted links, not stale denormalized cluster totals.
        skill_threads = {}
        for sid, tid in db.execute("""SELECT e.turn_skill_id,e.turn_id
            FROM turn_skill_examples e JOIN turn_skill_clusters s USING(turn_skill_id)"""):
            if tid in pairs:
                turn = pairs[tid]
                skill_threads.setdefault(sid,set()).add((turn["platform"],turn["thread"]))
        totals = {k:int(convo["totals"][k]) for k in
                  ("exchanges", "threads", "sentWords", "replyWords", "withoutReply")}
        if not totals["exchanges"] or not skill_threads or not a.wiki_cards.is_dir():
            raise ValueError("Missing owner source; keep last verified publication")
        registrations = db.execute(
            "SELECT COUNT(DISTINCT declared_node_id) FROM node_registration_revisions"
        ).fetchone()[0]
        indexed_cards = db.execute(
            "SELECT COUNT(*) FROM content_items WHERE source_system='hapa_cards'"
        ).fetchone()[0]
    # The original card figure measures files in the registered wiki collection,
    # not the differently scoped Second Brain indexed-card table.
    wiki_count = sum(f.is_file() for f in a.wiki_cards.rglob("*.md"))
    if not wiki_count or not registrations:
        raise ValueError("Empty registered source; keep last verified publication")
    result = dict(schema=SCHEMA, asOf=dt.datetime.now(dt.timezone.utc).date().isoformat(),
        youtube=y, conversations=totals,
        skills=dict(personal=len(skill_threads),
                    crossConversation=sum(len(x)>=2 for x in skill_threads.values())),
        cards=dict(wiki=wiki_count, indexed=indexed_cards), registrations=registrations)
    print(json.dumps(result, ensure_ascii=True, indent=2, sort_keys=True))

if __name__ == "__main__":
    main()

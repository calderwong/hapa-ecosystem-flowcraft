"""An optional constrained action reader. Neither the grammar nor the worker sees target answers."""
import argparse
from hashlib import sha256
from importlib.util import module_from_spec, spec_from_file_location
from pathlib import Path
import json
import sys
import time

runner = Path(__file__).resolve().with_name("chakra_model.py")
spec = spec_from_file_location("chakra_model", runner)
base = module_from_spec(spec)
spec.loader.exec_module(base)
require, dump = base.require, base.dump
DECODER = "evidence-menu/1"


def options(body):
    """Enumerate visible identity/name pairs, including stale and wrong options in policy probes."""
    frames = [json.loads(line) for line in body.split("\n")]
    if "character" in frames[0]:
        pairs = [[x[0], x[7]] for x in frames[0]["records"]]
    else:
        pairs = base.available(body)
        for part in frames:
            for note in part.get("teammate_reports", []):
                pairs.extend(note["pairs"])
    unique = list(dict.fromkeys(dump(x) for x in pairs))
    require(len(unique) <= 96 and all(len(x.encode()) <= 1024 for x in unique), "menu_too_large")
    return unique, frames[0].get("task", "").lower().startswith("which two tools ")


def grammar(body, encode, eos):
    """Build a token trie. The model chooses abstention, one pair, or (for relay) two distinct pairs."""
    pairs, multiple = options(body)
    root = {}
    def branch(node, text):
        for token in encode(text):
            node = node.setdefault(token, {})
        return node
    end = {eos: None}
    start = branch(root, "[")
    branch(start, "]").update(end)
    encoded = {key: encode(key) for key in pairs}
    suffix, comma = encode("]"), encode(",")
    for a in pairs:
        first = start
        for t in encoded[a]:
            first = first.setdefault(t, {})
        close = first
        for t in suffix:
            close = close.setdefault(t, {})
        close.update(end)
        if multiple and len(pairs) > 1:
            second = first
            for t in comma:
                second = second.setdefault(t, {})
            for b in pairs:
                if a == b:
                    continue
                cursor = second
                for t in encoded[b] + suffix:
                    cursor = cursor.setdefault(t, {})
                cursor.update(end)
    return root


class Choice:
    """Keep the verified Harness tokenizer and prompt exactly as used by the free reader."""
    def __init__(self, adapter, state):
        self.adapter = adapter
        self.mx, _, self.tokenizer, self.raw = state
        self.tree = None

    def prepare(self, request, tok):
        result = self.adapter.prepare(request, tok)
        self.eos = min(tok.eos_token_ids)
        self.tree = grammar(request["messages"][-1]["content"],
                            lambda s: list(tok.encode(s, add_special_tokens=False)), self.eos)
        return result

    def stream(self, *args, **kwargs):
        mx = self.mx
        def next_token(logprobs):
            # MLX may prepare an extra step after EOS. Keep it at EOS.
            if self.tree is None:
                return mx.array([self.eos], dtype=mx.uint32)
            ids = sorted(self.tree)
            require(ids, "empty_action_set")
            if len(ids) == 1:
                choice = ids[0]
            else:
                logits = mx.take(logprobs[0], mx.array(ids))
                choice = ids[mx.argmax(logits).item()]
            self.tree = self.tree[choice]
            return mx.array([choice], dtype=mx.uint32)
        return self.raw(*args, sampler=next_token, **kwargs)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--harness", type=Path, required=True)
    parser.add_argument("--journal", type=Path, required=True)
    parser.add_argument("--seconds", type=int, default=900)
    parser.add_argument("--check", action="store_true")
    parser.add_argument("batch", type=Path, nargs="+")
    args = parser.parse_args()
    require(45 <= args.seconds <= 1800, "duration_out_of_range")
    start, stop = time.monotonic(), args.journal.parent / "STOP"
    require(not stop.exists(), "operator_hold")
    jobs = base.read_jobs(args.batch)
    adapter = base.approved_adapter(args.harness)
    runtime = base.key(dict(adapter=base.ADAPTER, profile=base.PROFILE, engine=base.ENGINE,
                            runner=sha256(runner.read_bytes()).hexdigest(),
                            decoder=sha256(Path(__file__).read_bytes()).hexdigest()))
    f, completed = base.journal(args.journal, runtime)
    with f:
        todo = [r for k, r in jobs.items() if k not in completed]
        for job in todo:
            for part in job["parts"]:
                options(part["body"])
        print(dump(dict(queued=len(todo), reused=len(jobs)-len(todo), runtime=runtime,
                        revision=adapter.PROFILE["revision"], decoder=DECODER)), flush=True)
        if not todo or args.check:
            return
        state = base.prepare(adapter)
        decoder = Choice(adapter, state)
        state = (*state[:3], decoder.stream)
        setup = round((time.monotonic()-start)*1000)
        for i, job in enumerate(todo):
            if time.monotonic()+20 > start+args.seconds or stop.exists():
                print(dump(dict(paused=True, pending=len(todo)-i)), flush=True)
                return
            began = base.utc()
            row = base.generate(state, decoder, job, start+args.seconds, stop)
            row.update(runtime=runtime, decoder=DECODER, started=began, finished=base.utc(),
                       cold=i == 0, setupMs=setup if i == 0 else None)
            data = dump(dict(row, seal=base.key(row))).encode()+b"\n"
            require(len(data) <= 65536 and f.tell()+len(data) <= base.CAP, "journal_full")
            f.write(data)
            f.flush()
            base.os.fsync(f.fileno())
            if (i+1) % 20 == 0 or i+1 == len(todo):
                print(dump(dict(new=i+1, pending=len(todo)-1-i, elapsed=round(time.monotonic()-start, 2))), flush=True)


if __name__ == "__main__":
    base.offline()
    try:
        main()
    except Exception as exc:
        err = str(exc) if isinstance(exc, ValueError) else ""
        reason = err if base.re.fullmatch("[a-z_]{3,64}", err) else type(exc).__name__
        print(dump(dict(stopped=True, reason=reason)))
        sys.exit(1)

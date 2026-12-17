"""Format-only comparison for count questions. No answer or allowed number list enters the grammar."""
import argparse
from hashlib import sha256
from importlib.util import module_from_spec, spec_from_file_location
from pathlib import Path
import sys
import time

MENU = Path(__file__).resolve().with_name("chakra_choices.py")
if (sha256(MENU.read_bytes()).hexdigest() != "5e6e9a07a42b707f49758de656a211b470d954f1c67423e898eaf47e9153fb9c"
        or sha256(MENU.with_name("chakra_model.py").read_bytes()).hexdigest() !=
        "23182163937754976d40a459845fc9241821c076241bd321a83e68c9f33788f0"):
    raise ValueError("reader_dependency_changed")
menu = module_from_spec(spec_from_file_location("hapa_menu", MENU))
menu.__spec__.loader.exec_module(menu)
base = menu.base
require, dump = base.require, base.dump
DECODER = "record-and-two-counts/1"


def numbers(identifiers, encode, eos):
    """Trie for [] or [visible ID, any 0..999999999999, any 0..999999999999].

    Only JSON syntax and identity references are constrained. Digit branches
    are shared between IDs. Information about correct values is unavailable.
    """
    root = {}

    def path(parent, text):
        for token in encode(text):
            parent = parent.setdefault(token, {})
        return parent

    digits = [encode(str(d)) for d in range(10)]
    require(all(len(d) == 1 for d in digits) and len({d[0] for d in digits}) == 10,
            "unrecognized_digit_tokens")
    digits = [d[0] for d in digits]

    def number(end):
        # The final digit can be followed only by the separator. Build a
        # small DAG from the end to avoid enumerating every integer.
        more = end
        for _ in range(11):
            more = {**end, **dict.fromkeys(digits, more)}
        return {digits[0]: end, **dict.fromkeys(digits[1:], more)}

    end = {}
    path(end, "]")[eos] = None
    join = {}
    path(join, ",").update(number(end))
    comma = {}
    path(comma, ",").update(number(join))
    start = path(root, "[")
    start.update(end)
    for identifier in identifiers:
        path(start, dump(identifier)).update(comma)
    return root


def visible(body):
    ids = list(dict.fromkeys(pair[0] for pair in base.available(body)))
    require(len(ids) <= 96 and all(isinstance(k, str) and 0 < len(k.encode()) <= 240 for k in ids),
            "invalid_source_ids")
    return ids


class Numbers(menu.Choice):
    def prepare(self, request, tok):
        result = self.adapter.prepare(request, tok)
        self.eos = min(tok.eos_token_ids)
        ids = visible(request["messages"][-1]["content"])
        self.tree = numbers(ids, lambda x: list(tok.encode(x, add_special_tokens=False)), self.eos)
        return result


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
                            runner=sha256(menu.runner.read_bytes()).hexdigest(),
                            menu=sha256(MENU.read_bytes()).hexdigest(),
                            decoder=sha256(Path(__file__).read_bytes()).hexdigest()))
    f, done = base.journal(args.journal, runtime)
    with f:
        todo = [v for k, v in jobs.items() if k not in done]
        for job in todo:
            require(len(job["parts"]) == 1, "solo_only")
            visible(job["parts"][0]["body"])
        print(dump(dict(queued=len(todo), reused=len(jobs)-len(todo),
                        runtime=runtime, decoder=DECODER)), flush=True)
        if not todo or args.check:
            return
        state = base.prepare(adapter)
        decoder = Numbers(adapter, state)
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
            if (i+1) % 25 == 0 or i+1 == len(todo):
                print(dump(dict(new=i+1, pending=len(todo)-i-1, elapsed=round(time.monotonic()-start, 2))), flush=True)


if __name__ == "__main__":
    base.offline()
    try:
        main()
    except Exception as exc:
        err = str(exc) if isinstance(exc, ValueError) else ""
        reason = err if base.re.fullmatch("[a-z_]{3,64}", err) else type(exc).__name__
        print(dump(dict(stopped=True, reason=reason)))
        sys.exit(1)

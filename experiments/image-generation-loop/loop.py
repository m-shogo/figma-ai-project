"""Record a local image-generation experiment and emit its next repair brief."""

import argparse
import hashlib
import json
import re
import tempfile
from pathlib import Path


def identifier(value):
    if not re.fullmatch(r"[a-z0-9][a-z0-9_-]*", value):
        raise argparse.ArgumentTypeError("expected a lowercase identifier")
    return value


def save_once(path, data):
    path.parent.mkdir(parents=True, exist_ok=True)
    with tempfile.TemporaryDirectory(dir=path.parent) as staging:
        temp = Path(staging) / "record"
        temp.write_bytes(data)
        path.hardlink_to(temp)  # Publish without replacing an existing record.


def write_record(path, record):
    save_once(path, (json.dumps(record, ensure_ascii=False, indent=2) + "\n").encode())


def read_record(path):
    return json.loads(path.read_text(encoding="utf-8"))


def capture(root, path):
    data = path.read_bytes()
    digest = hashlib.sha256(data).hexdigest()
    relative = Path("artifacts") / digest
    try:
        save_once(root / relative, data)
    except FileExistsError:
        if (root / relative).read_bytes() != data:
            raise ValueError(f"artifact digest mismatch: {digest}")
    return {"name": path.name, "path": str(relative), "sha256": digest}


def attempt_path(root, name):
    return root / "attempts" / f"{name}.json"


def brief(root, name):
    job = read_record(root / "job.json")
    attempt = read_record(attempt_path(root, name))
    if attempt["review"]["decision"] != "revise":
        raise ValueError("only a revise decision produces a repair brief")
    return {
        **job,
        "parent": name,
        "edit_source": attempt["candidate"],
        "change_requested": attempt["review"]["change_requested"],
    }


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("run", type=Path)
    commands = parser.add_subparsers(dest="command", required=True)
    start = commands.add_parser("start")
    start.add_argument("--asset", type=identifier, required=True)
    start.add_argument("--kind", choices=["item", "character", "enemy", "background", "ui", "vfx"], required=True)
    start.add_argument("--baseline", type=Path, required=True)
    start.add_argument("--reference", type=Path, action="append", default=[])
    start.add_argument("--instruction", required=True)
    start.add_argument("--keep", required=True)
    start.add_argument("--catalog", type=Path, help="JSON catalog with an assets array")
    commands.add_parser("initial", help="emit the initial generation brief")

    record = commands.add_parser("record")
    record.add_argument("attempt", type=identifier)
    record.add_argument("--parent", type=identifier)
    record.add_argument("--candidate", type=Path, required=True)
    record.add_argument("--method", required=True)
    record.add_argument("--decision", choices=["revise", "accept", "reject"], required=True)
    record.add_argument("--finding", required=True)
    record.add_argument("--change")
    retry = commands.add_parser("retry")
    retry.add_argument("attempt", type=identifier)
    args = parser.parse_args()
    root = args.run

    try:
        if args.command == "start":
            specification = {}
            if args.catalog:
                matches = [
                    row for row in read_record(args.catalog)["assets"]
                    if row["id"] == args.asset
                ]
                if len(matches) != 1 or matches[0]["type"] != args.kind:
                    raise ValueError("expected one catalog row matching the asset ID and kind")
                specification = {"production_specification": matches[0]}
            write_record(root / "job.json", {
                "version": 1,
                "asset": args.asset,
                "kind": args.kind,
                "baseline": capture(root, args.baseline),
                "references": [capture(root, ref) for ref in args.reference],
                "instruction": args.instruction,
                "keep": args.keep,
                **specification,
            })
        elif args.command == "initial":
            print(json.dumps(read_record(root / "job.json"), ensure_ascii=False, indent=2))
        elif args.command == "retry":
            print(json.dumps(brief(root, args.attempt), ensure_ascii=False, indent=2))
        else:
            read_record(root / "job.json")
            if (args.decision == "revise") != bool(args.change and args.change.strip()):
                raise ValueError("provide --change exactly when the decision is revise")
            parent = brief(root, args.parent) if args.parent else None
            candidate = capture(root, args.candidate)
            identical = bool(parent and parent["edit_source"]["sha256"] == candidate["sha256"])
            if identical and args.decision == "accept":
                raise ValueError("candidate bytes match the parent; record the failed repair as revise or reject")
            write_record(attempt_path(root, args.attempt), {
                "id": args.attempt,
                "parent": args.parent,
                "candidate": candidate,
                "identical_to_parent": identical,
                "method": args.method,
                "review": {
                    "decision": args.decision,
                    "finding": args.finding,
                    "change_requested": args.change,
                },
            })
    except (OSError, ValueError, KeyError, TypeError) as error:
        parser.exit(1, f"{error}\n")


if __name__ == "__main__":
    main()

"""Validate historical facts and compare the two URL lists with a Git revision."""

import argparse
import json
from pathlib import Path
import subprocess
from urllib.parse import urlsplit

ROOT = Path(__file__).resolve().parents[1]
DATA = ROOT / "research"
REQUIRED = {"startYear", "endYear", "information", "sources", "links"}
LOSS = {"destructionYear", "destructionYearRange", "destructionScope", "destructionQualification"}


def check(condition, location, message):
    if not condition:
        raise SystemExit(f"{location}: {message}")


def read_list(path):
    items = json.loads(path.read_text(encoding="utf-8"))
    check(isinstance(items, list) and items, path, "expected a nonempty JSON list")
    return items


def check_registry(name, base):
    path = DATA / name
    urls = read_list(path)
    for number, url in enumerate(urls, 1):
        check(isinstance(url, str) and urlsplit(url).scheme == "https"
              and urlsplit(url).hostname, path, f"invalid URL at reference {number}")
    check(len(set(urls)) == len(urls), path, "duplicate URL")
    relative = path.relative_to(ROOT).as_posix()
    if subprocess.check_output(["git", "ls-tree", base, "--", relative], cwd=ROOT):
        previous = json.loads(subprocess.check_output(
            ["git", "show", f"{base}:{relative}"], cwd=ROOT))
        check(urls[:len(previous)] == previous, path,
              f"existing entries from {base} must stay in place unchanged")
    return len(urls)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--base", default="HEAD", help="Git revision to compare with")
    args = parser.parse_args()
    limits = {"sources": check_registry("sources.json", args.base),
              "links": check_registry("image-links.json", args.base)}
    files = sorted((DATA / "historical-facts").glob("*.json"))
    check(files, DATA, "no century files")
    facts = set()
    for path in files:
        previous = None
        for index, row in enumerate(read_list(path), 1):
            where = f"{path.name} entry {index}"
            check(isinstance(row, dict) and REQUIRED <= row.keys() <= REQUIRED | LOSS,
                  where, "missing or unexpected fields")
            if LOSS & row.keys():
                check(("destructionYear" in row) != ("destructionYearRange" in row),
                      where, "expected one destruction year or range")
                if "destructionYear" in row:
                    year = row["destructionYear"]
                    check(type(year) is int and year != 0, where, "invalid destruction year")
                else:
                    years = row["destructionYearRange"]
                    check(isinstance(years, list) and len(years) == 2
                          and all(type(y) is int and y != 0 for y in years)
                          and years[0] < years[1], where, "invalid destruction range")
                for key in ("destructionScope", "destructionQualification"):
                    if key == "destructionScope" or key in row:
                        check(isinstance(row.get(key), str) and row[key].strip(), where, f"invalid {key}")
            start, end = row["startYear"], row["endYear"]
            check(type(start) is int and type(end) is int and start and end
                  and start <= end, where, "invalid year range")
            century = (abs(start) - 1) // 100 + 1
            expected = f"{century:02d}-{'bce' if start < 0 else 'ce'}.json"
            check(path.name == expected, where, f"belongs in {expected}")
            check(previous is None or previous <= start, where, "out of order")
            previous = start
            check(isinstance(row["information"], str) and row["information"].strip(),
                  where, "missing information")
            for key, limit in limits.items():
                refs = row[key]
                check(isinstance(refs, list) and refs and all(
                    type(ref) is int and 1 <= ref <= limit for ref in refs
                ) and len(set(refs)) == len(refs), where, f"invalid {key} references")
            check(35 not in row["sources"], where, "retired source 35 (see research/README.md)")
            text = " ".join(row["information"].casefold().split())
            check(text not in facts, where, "duplicate information")
            facts.add(text)
    print(f"{len(facts)} facts across {len(files)} centuries, "
          f"{limits['sources']} source slots, {limits['links']} image references")


if __name__ == "__main__":
    main()

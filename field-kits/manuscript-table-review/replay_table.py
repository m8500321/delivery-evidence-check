import csv
import json
from decimal import Decimal
from pathlib import Path


ROOT = Path(__file__).resolve().parent


def read_csv(filename):
    with (ROOT / filename).open(encoding="utf-8-sig", newline="") as handle:
        return list(csv.DictReader(handle))


def summarize(rows):
    eligible = [row for row in rows if row["included"] == "1"]
    passed = sum(row["passed"] == "1" for row in eligible)
    percent = Decimal(passed) * 100 / len(eligible)
    return {"passed": passed, "included": len(eligible), "percent": f"{percent:.1f}"}


def main():
    registry = read_csv("source-registry.csv")
    refs = {row["version"]: row for row in registry if row["reference_id"] == "REF-01"}
    originals = {row["sample_id"]: row for row in read_csv(refs["v1"]["file"])}
    revised = {row["sample_id"]: row for row in read_csv(refs["v2"]["file"])}
    assert originals.keys() == revised.keys(), "请先核对新增或删除的样本"
    evidence = {
        "v1": summarize(originals.values()),
        "v2": summarize(revised.values()),
        "changed_sample_ids": [key for key in originals if originals[key] != revised[key]],
        "reference_ids": sorted({row["reference_id"] for row in registry}),
    }
    print(json.dumps(evidence, ensure_ascii=False, indent=2))


if __name__ == "__main__":
    main()

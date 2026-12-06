"""复算科研交接题的成对实验结果。使用 Python 3 标准库。"""

import argparse
import csv
import json
from collections import defaultdict
from decimal import Decimal, InvalidOperation
from pathlib import Path


FIELDS = ("记录编号", "方法", "数据版本", "划分", "种子", "阈值", "指标", "结果", "状态")
METHODS = ("A", "B")


def read_records(path):
    with path.open(encoding="utf-8-sig", newline="") as source:
        reader = csv.DictReader(source, delimiter="\t")
        if tuple(reader.fieldnames or ()) != FIELDS:
            raise ValueError("表头与样例不一致，请用九列 TSV")
        by_seed = defaultdict(list)
        seen = set()
        for line, row in enumerate(reader, start=2):
            if len(row) != len(FIELDS) or not all(row.values()):
                raise ValueError(f"第 {line} 行的字段不完整")
            row_id = row["记录编号"]
            if row_id in seen or row["方法"] not in METHODS:
                raise ValueError(f"第 {line} 行重复记录编号或方法不是 A/B")
            seen.add(row_id)
            seed = int(row["种子"])
            threshold = Decimal(row["阈值"])
            score = Decimal(row["结果"])
            if not all(value.is_finite() and 0 <= value <= 1 for value in (threshold, score)):
                raise ValueError(f"第 {line} 行的阈值或分数超出 0–1")
            by_seed[seed].append((row, threshold, score))
        return by_seed


def review_seed(seed, records, config):
    issues = []
    selected = {}
    for method in METHODS:
        candidates = [record for record in records if record[0]["方法"] == method]
        matching = [
            record for record in candidates
            if record[1] == config["阈值"]
            and all(record[0][field] == config[field] for field in ("数据版本", "划分", "指标", "状态"))
        ]
        if len(matching) == 1:
            selected[method] = matching[0]
            continue
        kind = "duplicate_matches"
        if not candidates:
            kind = "missing"
        elif not matching:
            kind = "no_matching_config"
        issues.append({
            "method": method,
            "kind": kind,
            "rows": [record[0]["记录编号"] for record in candidates],
        })
    status = "已核对"
    delta = None
    if issues:
        status = "有冲突" if any(issue["kind"] != "missing" for issue in issues) else "缺证据"
    else:
        delta = str(selected["B"][2] - selected["A"][2])
    return {
        "seed": seed,
        "status": status,
        "rows": [record[0]["记录编号"] for record in records],
        "selected": {method: {"row": row["记录编号"], "score": str(score)} for method, (row, _, score) in selected.items()},
        "delta": delta,
        "issues": issues,
    }


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("table", type=Path, help="与样例同表头的 UTF-8 TSV")
    parser.add_argument("--seeds", type=int, nargs="+", default=[11, 23, 37])
    parser.add_argument("--dataset", default="B42-v2")
    parser.add_argument("--split", default="dev")
    parser.add_argument("--threshold", type=Decimal, default=Decimal("0.50"))
    parser.add_argument("--metric", default="macro-F1")
    args = parser.parse_args()
    if len(set(args.seeds)) != len(args.seeds):
        parser.error("种子列表中有重复值")
    if not args.threshold.is_finite() or not 0 <= args.threshold <= 1:
        parser.error("阈值应为 0–1 之间的值")
    config = {"数据版本": args.dataset, "划分": args.split,
              "阈值": args.threshold, "指标": args.metric, "状态": "完成"}
    try:
        by_seed = read_records(args.table)
        pairs = [review_seed(seed, by_seed[seed], config) for seed in args.seeds]
    except (ValueError, InvalidOperation, OSError) as exc:
        parser.error(str(exc))
    deltas = [Decimal(pair["delta"]) for pair in pairs if pair["delta"] is not None]
    mean = str(sum(deltas) / len(pairs)) if len(deltas) == len(pairs) else None
    report = {"config": config, "pairs": pairs, "comparable_seed_count": len(deltas), "paired_mean": mean}
    print(json.dumps(report, ensure_ascii=False, indent=2, default=str))


if __name__ == "__main__":
    main()

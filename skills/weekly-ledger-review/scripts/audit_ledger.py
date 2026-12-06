import csv
import re
from io import StringIO

HEADER = ["流水ID", "订单ID", "类型", "金额", "原实付流水ID"]
AMOUNT = re.compile(r"[0-9]+(?:\.[0-9]{1,2})?")


def money(cents: int) -> str:
    yuan, fraction = divmod(cents, 100)
    return f"{yuan}.{fraction:02d}"


def main(ledger: str) -> dict:
    rows = csv.reader(StringIO(ledger.lstrip("\ufeff"), newline=""), delimiter="\t", strict=True)
    if next(rows, None) != HEADER:
        raise ValueError("表头不匹配，请按样本保留五列。")

    entries = {}
    duplicates = 0
    conflicts = set()
    for line, row in enumerate(rows, start=2):
        if not row:
            continue
        if len(row) != len(HEADER):
            raise ValueError(f"第 {line} 条记录列数有误，请保留最后一列。")
        entry_id, order_id, kind, amount, original_id = row
        if not entry_id or not order_id or kind not in {"实付", "退款"}:
            raise ValueError(f"第 {line} 条记录的流水ID、订单ID或类型有误。")
        if (kind == "实付" and original_id) or not AMOUNT.fullmatch(amount):
            raise ValueError(f"第 {line} 条记录的原实付流水ID或金额格式有误。")
        yuan, _, fraction = amount.partition(".")
        cents = int(yuan) * 100 + int(fraction.ljust(2, "0"))
        if cents <= 0:
            raise ValueError(f"第 {line} 条记录的金额须大于 0。")
        if entry_id in entries:
            if row == entries[entry_id][0]:
                duplicates += 1
            else:
                conflicts.add(entry_id)
        else:
            entries[entry_id] = (row, cents)

    if conflicts:
        return {
            "status": "重复冲突",
            "net_yuan": "",
            "detail": "以下流水ID存在不同记录：" + "、".join(sorted(conflicts)),
        }
    if not entries:
        raise ValueError("请至少粘贴一条流水。")

    gross = 0
    refunds = 0
    refunds_by_original = {}
    missing = []
    for entry_id, (row, cents) in entries.items():
        _, order_id, kind, _, original_id = row
        if kind == "实付":
            gross += cents
            continue
        original = entries.get(original_id)
        if not original or original[0][2] != "实付" or original[0][1] != order_id:
            missing.append(f"{entry_id}（找不到同订单原实付）")
            continue
        refunds_by_original.setdefault(original_id, []).append((entry_id, cents))
        refunds += cents

    for original_id, linked_refunds in refunds_by_original.items():
        if sum(cents for _, cents in linked_refunds) > entries[original_id][1]:
            refund_ids = "、".join(sorted(entry_id for entry_id, _ in linked_refunds))
            missing.append(f"{refund_ids}（累计退款超过 {original_id} 的原实付）")

    if missing:
        return {
            "status": "退款缺原支付证据",
            "net_yuan": "",
            "detail": "；".join(sorted(missing)),
        }
    return {
        "status": "可核",
        "net_yuan": money(gross - refunds),
        "detail": f"唯一实付 {money(gross)} 元，退款 {money(refunds)} 元，跳过完全重复 {duplicates} 行。",
    }


# 本地命令行
if __name__ == "__main__":
    import argparse
    import json
    from pathlib import Path

    parser = argparse.ArgumentParser(description="核对单个周期内的流水及其原实付证据。")
    parser.add_argument("tsv", type=Path, help="UTF-8 TSV 文件")
    args = parser.parse_args()
    try:
        result = main(args.tsv.read_text(encoding="utf-8-sig"))
    except (OSError, ValueError, csv.Error) as error:
        parser.exit(2, f"核对失败：{error}\n")
    print(json.dumps(result, ensure_ascii=False, indent=2))

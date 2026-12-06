---
name: weekly-ledger-review
description: >-
  Reconcile a single-period CNY payment and refund ledger from a local TSV.
  Use for 周报流水复核、净回款、重复流水、退款关联原实付 or when an operations
  handoff needs a checked subtotal and reasons for rows that need review.
compatibility: Python 3.10 or later with its standard library. Calculation runs locally without network access.
metadata:
  author: CChello
  version: "1.0.0"
---

# 周报流水复核

根据一个明确的报告区间复核净回款。核对相同流水号、退款的原实付证据和金额格式，再输出可填入交接单的结论。

## 确认输入

确认报告的起止时间、人民币口径和数据所在本地文件。校验器接收以下五列的 UTF-8 TSV，按原顺序保留制表符及空的末列：

```text
流水ID	订单ID	类型	金额	原实付流水ID
```

原始编号作为文本保留。类型为「实付」或「退款」，金额为大于零的数值文本，最多两位小数。退款使用正数并填写同订单内的原实付 ID。实付保留空末列。用户交来 CSV、工作簿或不同字段时，先保留原件，确认字段含义后另存一份 TSV。

校验器会汇总输入中的**全部实付和退款**。若本期退款引用往期实付，单列本期退款及往期凭证，保留其期间标记。该条使用人工复核口径，往期实付证据不得计入本期合计。窗口、币种或关键字段仍不明确时，保留待核状态。

## 执行核对

从 skill 目录运行，或者把脚本路径改为该 skill 目录下的完整路径。参数为获准读取的本地 TSV。

```sh
python -X utf8 scripts/audit_ledger.py "<local-ledger.tsv>"
```

- **可核**时报告币种、期间、净额、去重说明和输入范围。
- **重复冲突**时保留冲突流水号，净额留空。请资料方用原单确定唯一实付或退款记录。
- **退款缺原支付证据**时列出待回查的退款 ID 和原因，净额留空。原实付金额不足以覆盖累积退款也属于待核。
- 格式错误时按脚本给出的记录位置核对原件，修订时保留输入副本来源。未经可解释的修订，结论留待复核。

将流水保持在用户获准使用的环境，分享交接说明时按团队要求移除账号和客户资料。用 [合成样例及预期](assets/expected.json) 可检查执行环境，输入都位于 [样例目录](assets/)。

# 周报流水复核 Skill

这个 Skill 用同一份 TSV 核对重复流水、退款与原实付。它用整数分计算，便于团队区分可以填写的金额与需要回查的记录。维护方为 CChello 团队。

## 安装

可以把 [weekly-ledger-review](weekly-ledger-review/) 整个目录放到 Claude Code 项目的 `.claude/skills/`。使用 Skills CLI 时，可在目标项目目录运行：

```sh
npx skills add m8500321/delivery-evidence-check --skill weekly-ledger-review --agent claude-code
```

[Claude Code 技能目录](https://code.claude.com/docs/en/skills#choose-where-skills-load) · [Skills CLI](https://github.com/vercel-labs/skills)

## 先用合成样例复做

进入技能目录，使用 Python 3.10 或更高版本运行：

```sh
python -X utf8 scripts/audit_ledger.py assets/sample-clean.tsv
python -X utf8 scripts/audit_ledger.py assets/sample-conflict.tsv
python -X utf8 scripts/audit_ledger.py assets/sample-missing-refund.tsv
```

| 样例 | 结果 |
| --- | --- |
| 完全重复一笔实付并有部分退款 | 净额 15.10 元 |
| 同一流水 ID 对应不同金额 | 提示回查该流水，净额留空 |
| 退款关联的原实付缺失 | 提示补原实付证据，净额留空 |

模板校验当前输入的单批次流水。跨期退款的原支付证据需要和本期入账额分开留存。运行脚本只需要 Python 标准库。 [节点工作流及同批样例](../field-kits/weekly-ledger-audit/) · [核对步骤](weekly-ledger-review/SKILL.md)

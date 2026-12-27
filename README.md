# 交付核对台 · Delivery Evidence Check

[![CI](https://github.com/m8500321/delivery-evidence-check/actions/workflows/test.yml/badge.svg)](https://github.com/m8500321/delivery-evidence-check/actions/workflows/test.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-amber.svg)](LICENSE)
[![Live Demo](https://img.shields.io/badge/GitHub%20Pages-在线核对台-orange.svg)](https://m8500321.github.io/delivery-evidence-check/)
[![Claude 5.6 Ready](https://img.shields.io/badge/Claude_5.6-1M_Context_Evidence_QA-38bdf8.svg)](https://cchello.com/docs/claude-opus-5-6-sonnet-5-6?utm_source=github&utm_medium=oss&utm_campaign=delivery_evidence_check&utm_content=readme_badge)
[![Offline Ready](https://img.shields.io/badge/Offline-Single%20HTML-green.svg)](https://github.com/m8500321/delivery-evidence-check/releases/latest/download/delivery-evidence-check.html)

给商品页、客户需求和实验记录中的每条说法标出处。记录冲突或证据缺口，导出一张同事能独立复核的交付表。

[打开中文核对台](https://m8500321.github.io/delivery-evidence-check/) · [Open in English](https://m8500321.github.io/delivery-evidence-check/?lang=en) · [下载离线 HTML / Download for offline use](https://github.com/m8500321/delivery-evidence-check/releases/latest/download/delivery-evidence-check.html)

[下载中文离线练习包](https://m8500321.github.io/delivery-evidence-check/downloads/delivery-review-cn.zip)。解压后打开 `start.html`，可离线阅读四份练习，并用随附核对台复做。

[香港繁中練習與工具](https://m8500321.github.io/delivery-evidence-check/regions/hk/) · [Практикум и инструмент на русском](https://m8500321.github.io/delivery-evidence-check/regions/ru/)

[代运营周报复算器](https://m8500321.github.io/delivery-evidence-check/weekly/)接受线索和收退款 TSV，复算净成交和回款。[口径与可下载算例](https://m8500321.github.io/delivery-evidence-check/weekly/guide.html)

[做一道两分钟核对题](https://claudeu.com/practice/?utm_source=delivery-evidence-check&utm_medium=owned_tool&utm_campaign=task-starter)。先在浏览器核对周报、扫描件改名或 PPT 指标，再复制合成材料给你使用的工具。

两份可本地复做的表格练习

- [周报流水异常核对](field-kits/weekly-ledger-audit/) 提供合成 TSV、Python 核对和 Dify 导入候选。
- [CSV 金额导入前核对原值](field-kits/csv-amount-review.zh-CN.md) 逐行区分有效金额、缺值和需要回查的格式。
- [CSV 金额复核台](https://claudeu.com/tools/csv-review/) 可以在浏览器粘贴或读取 UTF-8 CSV/TSV 并导出逐行复核结果。

- [周报流水复核 Skill](skills/)可安装到项目，附三份合成账单和只读复算脚本。
- [运营退款周报复核练习](field-kits/refund-handoff/) 用同一张合成表演示两笔退款、重复实付和冲突行如何影响净额。
- [运营交接 SQLite 与 Notebook](field-kits/operations-review/) 从源流水、退款净额和 SKU 规格逐条复算，附可重建的合成数据库。

## 开始

1. 点击「查看示例」并载入，看看一条已核对记录、一条冲突和一条证据缺口长什么样。
2. 选一套练习。先读输入，记下交付项、可公开的说法和对应原文。做完再导入练习附带的 `ledger.tsv` 对照。
3. 改用你自己的公开或脱敏材料。填来源定位、选择状态、写下一步。在关闭页面前导出 TSV。

| 任务 | 练习材料 | 要解决的判断 |
| --- | --- | --- |
| 代运营周交付验收 | [代运营周交付验收](field-kits/代运营周交付验收/) | 新增语言、预算和发布动作，哪些真正获批，哪些要补件？ |
| 用户访谈到产品验收 | [产品访谈证据到需求验收](field-kits/product-interview-acceptance/) | 访谈希望和试点范围冲突时，怎样形成可测试的需求？ |
| 实验交接和补跑 | [科研实验复现交接](field-kits/research-reproduction-handoff/) | 找出唯一可比的种子，给出可以照着执行的补跑清单。 |

核对台可直接打开单个 HTML 文件，提供中英界面，并接受中英两种 TSV 表头。每行五列，按「交付项、拟交付内容、来源定位、核对状态、下一步」排列。状态为「已核对」「有冲突」「缺证据」。工具检查表格式和状态，只由复核者判断原文是否支持某条说法。导出会用一个前导单引号隔离以 `=`、`+`、`-` 或 `@` 开头的字段，以避免表格软件当成公式解析。

## Quick start in English

Delivery Evidence Check is a free browser tool for keeping proposed claims next to their references. Open the example, load the three rows, and try changing a row or filtering for conflicts. To use it for your own work, add items one by one or import UTF-8 TSV using these columns in order: `Item`, `Proposed claim`, `Source reference`, `Review status`, `Next action`. Review status can be `Checked`, `Conflict`, or `Missing evidence`. A checked item requires a source reference. The checker records human decisions and validates table structure.

The built-in example is available in English. The case materials linked above are in Simplified Chinese. The downloadable standalone HTML works without a network connection. The app has no account, telemetry, or file upload to a server. Export your table before leaving or switching languages. Please use synthetic or authorized materials and keep client data out of public bug reports.

## 相关开源工具与许可

本仓库采用 [MIT License](LICENSE) 开源，由 [CChello](https://cchello.com/?utm_source=github&utm_medium=oss&utm_campaign=delivery_evidence_check) 团队及社区贡献者维护（提供面向 Windows / macOS 的官方原版 Claude 桌面版网关接入服务）。

配套开源工具：
- [`claude-5-6-toolkit`](https://github.com/m8500321/claude-5-6-toolkit)：Claude Opus 5.6 / Sonnet 5.6 破坏性参数迁移、512-token 缓存状态栏与 `PreToolUse` 安全网（[在线工作台](https://m8500321.github.io/claude-5-6-toolkit/)）
- [`agent-skills-zh`](https://github.com/m8500321/agent-skills-zh)：Addy Osmani 12.7 万★ 26 套生产级工程 Skill 中文与 5.6 适配版（[在线浏览器](https://m8500321.github.io/agent-skills-zh/)）
- [`claude-cowork-cn-workflows`](https://github.com/m8500321/claude-cowork-cn-workflows)：10 套 Claude 桌面版 Cowork 中文工作流模板库（含 5.6 迁移、周报多表核对、文献矩阵与财报对比）
- [`claude-desktop-cn-toolkit`](https://github.com/m8500321/claude-desktop-cn-toolkit)：Claude 桌面版 `20.3155.1` 只读环境体检脚本与封号/KYC 诊断台
- [`token-bill-check`](https://github.com/m8500321/token-bill-check)：四类 Token 按量账单高精度核对器（已支持 Opus/Sonnet 5.6）

延伸阅读：[Claude Opus 5.6 & Sonnet 5.6 1M 长上下文交付与防幻觉实测指南](https://cchello.com/docs/claude-opus-5-6-sonnet-5-6?utm_source=github&utm_medium=oss&utm_campaign=delivery_evidence_check&utm_content=readme_56_guide) · Made by [CChello](https://cchello.com/?utm_source=github&utm_medium=oss&utm_campaign=delivery_evidence_check). [Report a reproducible tool issue](https://github.com/m8500321/delivery-evidence-check/issues/new).

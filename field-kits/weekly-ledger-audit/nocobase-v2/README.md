# 周报退款复核 · NocoBase V2 JavaScript 节点

如果一条实付流水重复导出，或退款找不到原实付，周报金额可能提前写进交接单。这份练习按流水 ID 去重、回查原支付，并把每个输入整理为状态、净额和原因。全部样例为合成数据。

| 样例 | 预期 | 人工验算 |
| --- | --- | --- |
| [可核](../sample-clean.tsv) | 净回款 15.10 元 | 19.90 + 0.10 − 4.90，重复行只计一次 |
| [流水冲突](../sample-conflict.tsv) | 净额留空 | P200 的两条金额不同，需要查原单 |
| [退款缺原实付](../sample-missing-refund.tsv) | 净额留空 | R300 对应的 P999 缺失，需要补齐凭证 |

## 在已有 NocoBase V2 环境复做

1. 创建「周报复核」测试集合，给每条样例留一个长文本字段（例如 `ledger_tsv`）。保留 TSV 的制表符和末尾空列。
2. 在工作流中使用「自定义操作事件 → 单行数据」，并用表格行操作触发。给 JavaScript 节点增加参数 `ledger`，将值绑定到触发记录的长文本字段。把 [节点代码](node-body.js) 粘贴到节点编辑器，选择默认隔离环境。
3. 在节点试运行时依次传入三份 TSV，核对返回的 `status`、`net_yuan`、`detail`。只把「可核」结果用于交接。该节点先做单批次测试；跨期流水需单独核对入账范围。

实测覆盖独立 QuickJS/WASM 0.32.0 的三份原始样例及三个边界条件。NocoBase V2 的节点界面、触发和写回待原生复验。 [公开运行回执](quickjs-check.json) · [JavaScript 节点说明](https://nocode.docs.nocobase.com/cn/workflow/nodes/javascript) · [V2 与 V3 的工作流差异](https://docs.nocobase.com/faq/from-v2/)

## 本地复验

在克隆后的当前目录运行以下命令。依赖固定为 0.32.0。 [测试源码](verify-quickjs.mjs)

```sh
npm install --no-save --no-package-lock --ignore-scripts quickjs-emscripten@0.32.0
node verify-quickjs.mjs
```

由 CChello 团队整理。可用 [桌面任务手册的周报复算题](https://claudeu.com/practice/weekly-lead-cutoff/) 跟练证据核对。

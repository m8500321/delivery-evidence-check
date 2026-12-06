# 周报流水异常核对

周报收尾前，把两份流水合并成一个 TSV，然后查找重复冲突，核对退款对应的原实付并复算净回款。三份样本完全虚构；这份练习核对传入流水的完整性和算术，周报的入账时间范围要在导出时确定，引用到较早订单的退款需在输入中附带原实付证据。当前版本会把所附实付也计入合计，所以跨期退款请先单独核对，避免把较早实付算进本期。

## 运行三份合成样本

在此目录打开终端，使用 Python 3 执行，无需安装第三方包。

```sh
python audit_ledger.py sample-clean.tsv
python audit_ledger.py sample-conflict.tsv
python audit_ledger.py sample-missing-refund.tsv
```

| 样本 | status | net_yuan | 人工复核 |
| --- | --- | --- | --- |
| `sample-clean.tsv` | 可核 | `15.10` | 同一笔 19.90 元的 P100 重复一遍，只计一次。19.90 ＋ 0.10 − 4.90 ＝ 15.10 元。 |
| `sample-conflict.tsv` | 重复冲突 | 空字符串 | P200 分别记了 12.80 和 18.20 元，先回原始流水确认金额。 |
| `sample-missing-refund.tsv` | 退款缺原支付证据 | 空字符串 | R300 引用的 P999 缺失，先补齐 O999 的原实付凭证。 |

[完整预期 JSON](expected.json)记录了三个输出字段的精确值。表头固定为 `流水ID`、`订单ID`、`类型`、`金额`、`原实付流水ID`，分隔符为 Tab。实付最后一列为空，需保留行尾 Tab。金额填正数，单位为元，最多两位小数。程序内部用整数分相加。原实付与退款须为同一订单，且这一笔原实付的累计退款不得超过其金额。先处理重复冲突，再核退款证据。表头、列数或金额格式错误会终止，提示修正输入。

## 在 Dify 工作区试跑

[最小 DSL 候选](dify-workflow.yml)含用户输入、Python Code 和 Output 三个节点，按官方仓库当前的 DSL 版本 0.7.0 组织。样本内容粘贴到必填长文本 `ledger`，保留制表符；Code 接收 `ledger`，返回 `status`、`net_yuan` 和 `detail` 三个字符串，Output 原样带出。编辑器如需手建，复制 [Python 源码](audit_ledger.py) 中 `# 本地命令行` 之前的部分，再按上述变量名逐项绑定。需要为这三种情况分配不同动作时，可按 `status` 加 If/Else，而可核结果才能用于填写交接表。

DSL 文件是 YAML 1.2 的 JSON 子集写法。导入前可先查看节点和内嵌代码；定义中无模型、插件、HTTP 节点或密钥，代码在 Code 节点部分只处理传入字符串。用合成样本测试。真实流水涉及受保护数据时请在获准环境处理。

本地用 Python 3.12.10 验证三条 CLI 输出和三条 DSL 内嵌代码的结果与预期逐项相同，并核对节点连接和变量映射。补测了打乱顺序、UTF-8 BOM、退款单号不符、退款超额、原实付 ID 留空、金额超过两位和漏掉行尾 Tab。当前 Docker Desktop Linux 引擎不可连接，没有 Dify 原生导入或运行记录。持有工作区权限的读者可按 [Dify 应用导入指引](https://docs.dify.ai/en/cloud/use-dify/workspace/export-import-apps) 上传候选文件，先用三份样本观察输出，再决定是否采用。

Dify 的输入与返回值约定、Output 映射、版本号见 [Code 节点](https://docs.dify.ai/en/cloud/use-dify/nodes/code)、[Output 节点](https://docs.dify.ai/en/cloud/use-dify/nodes/output)和 [DSL 版本常量](https://github.com/langgenius/dify/blob/main/api/constants/dsl_version.py)。

## NocoBase V2 JavaScript 复验

可用相同的三份合成样例复做。已保留 QuickJS 实跑结果和节点设置步骤。[查看 NocoBase V2 节点代码与复验](nocobase-v2/README.md)。

# 运营交接双练习

把合成退款流水和两份 SKU 规格材料放在同一 SQLite 文件中，用源文件、原行号和来源编号核对每一条结论。这个练习聚焦运营交接和商品文案审核。实际冲销、跨币种、会计关账或平台佣金使用业务团队规定的凭证和口径。

| 文件 | 打开方式 |
| --- | --- |
| [运营复核.sqlite](%E8%BF%90%E8%90%A5%E5%A4%8D%E6%A0%B8.sqlite) | 使用 SQLite 工具直接打开，本机运行无需平台注册。 |
| [运营复核.sql](%E8%BF%90%E8%90%A5%E5%A4%8D%E6%A0%B8.sql) | 在一份空白 SQLite 数据库中运行整份 SQL，完成建表、插入合成样例和建立审核视图。 |
| [从源流水和SKU原件复核交接.ipynb](%E4%BB%8E%E6%BA%90%E6%B5%81%E6%B0%B4%E5%92%8CSKU%E5%8E%9F%E4%BB%B6%E5%A4%8D%E6%A0%B8%E4%BA%A4%E6%8E%A5.ipynb) | 和数据库放在同一目录，在 Python 3 的 Jupyter 内核执行全部单元。Notebook 以只读方式打开数据库。 |

```sql
SELECT * FROM refund_review ORDER BY scenario;
SELECT * FROM refund_issues ORDER BY scenario, flow_id;
SELECT approved_zh, approved_en, source_ids FROM sku_approved ORDER BY position;
```

正常退款样例应看到逐行合计 397.60 元、唯一实付 231.60 元、有效退款 38.00 元、业务净额 193.60 元。冲突样例的逐行合计为 398.60 元，业务净额保留 SQL `NULL`。查看 `refund_source` 可定位 `000101` 的原件第 2、4 行。查询中的金额整数以分为单位。

SKU 矩阵有 7 条记录，其中 3 条可用、2 条冲突或超范围、2 条待补证明或审批。`sku_approved` 仅显示当批确认的 TR-01 尺寸、干燥室内使用条件和包装。`sku_claim_source` 提供到 `sku_source` 的逐条关联，便于复核人查看 S/O 编号、原件文件和行号。

两个练习均由 CChello 团队整理。 [退款练习及原件](https://claudeu.com/guides/refund-ledger-handoff/) · [SKU 主张审核练习](https://claudeu.com/practice/sku-claims-review/)

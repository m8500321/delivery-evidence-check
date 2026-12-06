# CSV 金额看起来是数字，导入表格前先核原值

可直接打开 [CSV 金额复核台](https://claudeu.com/tools/csv-review/)。选择金额和编号列即可核对下面的合成样例。

适合每周或每月从报销系统、投放后台或 AI 整理结果交接费用明细的运营和小团队数据负责人。先核对费用编号、币种和金额格式，交付时同时报出可加总金额与待核行数。

## 最近四条公开问题

| 时间与场景 | 核到的问题 |
| --- | --- |
| 12 月 2 日，WPS 社区河北创作者 | 作者自述，系统导出的文本数字在 SUM 中算不进去，过去逐项处理。同帖上海用户描述了相同现象。[WPS 社区原帖](https://forum.wps.cn/topic/103110) |
| 11 月 26 日，西安软件从业者的公开示例 | 同一个 CSV 示例直接打开后，编号的前导零消失。编号要按文本保留，金额另走数值校验。[原始示例](https://dingshift.com/lab/csv-open-in-excel-broken/) |
| 11 月 18 日，WPS 社区浙江用户求助 | 两个 SUBTOTAL 公式没得到预期合计，提问者给出公式和截图。该问题涉及嵌套小计规则，也说明仅看最终合计无法判断有多少行被纳入。[WPS 求助原帖](https://forum.wps.cn/topic/102066) |
| 11 月 14 日，SeeWorld 作者记录的 macOS 复现 | 同一份带千分逗号金额的 CSV，添加 UTF-8 BOM 后字节发生变化。作者实跑的是文件编码检测。交接 CSV 时，编码和金额类型要分别核对。[原始复现](https://seeworld.app/blog/chatgpt-csv-encoding-excel/) |

公开材料支持这些具体问题。团队规模、处理频次和付费预算仍需向实际任务负责人核实。微软文档确认，Excel 的 SUM 会略过引用区域内的文本值，导入时也可以将编号指定为文本。[SUM 官方说明](https://support.microsoft.com/zh-cn/excel/use-the-sum-function-to-sum-numbers-in-a-range) · [保留前导零的 Excel 官方说明](https://support.microsoft.com/zh-cn/excel/keeping-leading-zeros-and-large-numbers)

## 五分钟练习

某内容工作室交接办公工具费用，已从来源确认空白币种标记代表人民币。把下面的代码块保存为 UTF-8 的 `review_amounts.py`，用 Python 3 运行 `python review_amounts.py`。输入全部为合成数据，脚本用标准库读取内置 CSV，逐行保留编号和金额原值。

```python
from csv import DictReader
from decimal import Decimal
from io import StringIO
import re

source = """费用编号,原始金额
0012,"¥1,280.50"
0013,"2,400.00"
0014,￥９９．５０
0015,(300.00)
0016,—
0017,"1,2,00.00"
0018,USD 20.00
0019,0
0020,100
0021,12.345
0022,"1.234,56"
"""

full_width = str.maketrans("０１２３４５６７８９．，￥（）－", "0123456789.,¥()-")
rmb_format = re.compile(
    r"(?:[0-9]{1,12}|[0-9]{1,3}(?:,[0-9]{3}){1,3})(?:\.[0-9]{1,2})?"
)


def parse_rmb(raw):
    amount = raw.translate(full_width).strip()
    if amount in {"", "—"}:
        return None, "缺金额"
    if amount.upper().startswith(("USD", "$", "HKD", "EUR")):
        return None, "币种待核"

    negative = amount.startswith("(") and amount.endswith(")")
    if negative:
        amount = amount[1:-1].strip()
    elif amount.startswith("-"):
        negative = True
        amount = amount[1:].strip()
    if amount.startswith("¥"):
        amount = amount[1:].strip()
    if not rmb_format.fullmatch(amount):
        return None, "金额格式待核"

    value = Decimal(amount.replace(",", ""))
    return (-value if negative else value), "已核"


total = Decimal("0")
passed = 0
pending = 0
for row in DictReader(StringIO(source), strict=True):
    raw = row["原始金额"]
    if None in row or raw is None:
        raise ValueError(f"CSV 列数异常：{row['费用编号']}")

    value, status = parse_rmb(raw)
    if value is None:
        pending += 1
        print(f"{row['费用编号']} | {raw} | {status}")
    else:
        passed += 1
        total += value
        print(f"{row['费用编号']} | {raw} | {value:.2f} 元")

print(f"已核 {passed} 行 | 待核 {pending} 行 | 已核金额合计 {total:.2f} 元")
```

**人工验收**。首行费用编号仍为 `0012`，`0019` 是已核的 0 元。已核 6 行，合计 **3,580.00 元**（1,280.50 + 2,400.00 + 99.50 − 300.00 + 0.00 + 100.00）。待核的 5 行为 `0016` 缺金额、`0017` 千分分组异常、`0018` 币种待核、`0021` 有三位小数、`0022` 分隔符规则不同。

**交接边界**。示例约定人民币金额可用小数点、每三位一个千分逗号，最多两位小数，整数部分最多十二位。前置负号和整笔括号代表负值。真实交接先向数据源确认币种和分隔符口径，待核行全部返回源系统查证。发送表格时保留原始金额列，把已核金额单独填入数值列，并把 5 行待核编号和原因附在合计旁。只有五行全部确认后，才出具该批最终合计。

本例的实际验收通过本机 Python 完成。上面的 WPS 和 Excel 行为来自所引公开材料。

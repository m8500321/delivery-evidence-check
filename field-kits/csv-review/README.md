# CSV 金额复核台核心

[直接打开网页](https://claudeu.com/tools/csv-review/)。数据在浏览器内解析，支持粘贴 CSV/TSV 或读取 UTF-8 文件。金额按整数分核算，保留原编号与原金额的文本，并逐行输出异常原因。

[下载离线版与两组练习](https://claudeu.com/downloads/csv-review-offline.zip)。解压后可直接在浏览器打开单个 HTML。已在 Chrome 的离线环境验证文件导入、金额复核和 TSV 导出。

在此目录用 Node.js 22 或兼容版本运行 `node --test csv-review-core.test.mjs`。测试使用合成输入，覆盖 CSV 引号、精确累计、缺值与外币、TSV 分隔字符和公式前缀保护。表格软件的原生打开或粘贴行为以实际版本为准。

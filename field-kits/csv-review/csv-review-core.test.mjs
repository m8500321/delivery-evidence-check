import test from "node:test";
import assert from "node:assert/strict";
import {
  exportReviewTsv,
  formatCents,
  parseAmount,
  parseTable,
  reviewAmounts,
  safeTsvText,
} from "./csv-review-core.mjs";

test("CSV 识别 BOM、CRLF、带引号分组、双引号和跨行字段", () => {
  const table = parseTable('\uFEFF编号,金额,备注\r\n0007,"￥1,024.30","林""某,\r\n交接"\r\n0008,(11.20),\r\n');
  assert.equal(table.delimiter, ",");
  assert.deepEqual(table.headers, ["编号", "金额", "备注"]);
  assert.deepEqual(table.rows, [
    { line: 2, cells: ["0007", "￥1,024.30", '林"某,\r\n交接'] },
    { line: 4, cells: ["0008", "(11.20)", ""] },
  ]);
  const report = reviewAmounts(table, { amountColumn: 1, idColumn: 0 });
  assert.deepEqual(report.rows[0], {line: 2, id: "0007", raw: "￥1,024.30", status: "valid", cents: 102430n, reason: ""});
  assert.equal(report.totalCents, 101310n);
});

test("TSV 允许金额中有逗号，通过列位置处理重复表头", () => {
  const text = '\n金,额\t金,额\t编号\n1,337.01\t13.00\t001\n\t0\t002\n';
  const table = parseTable(text);
  assert.equal(table.delimiter, "\t");
  assert.equal(table.rows[0].line, 3);
  const report = reviewAmounts(table, { amountColumn: 0, idColumn: 2 });
  assert.deepEqual(report.rows.map((row) => [row.raw, row.id, row.status]), [
    ["1,337.01", "001", "valid"], ["", "002", "missing"],
  ]);
  assert.equal(report.totalCents, 133701n);
  const noID = reviewAmounts(table, { amountColumn: 1 });
  assert.equal(noID.rows[0].id, "");
  assert.deepEqual(noID.counts, {valid: 1, zero: 1, missing: 0, "non-cny": 0, invalid: 0});
  assert.equal(noID.totalCents, 1300n);
});

test("单列、一行、显式格式、混合分隔符回退", () => {
  assert.deepEqual(parseTable("\uFEFF金额\r0.0\r").rows, [{ line: 2, cells: ["0.0"] }]);
  assert.equal(parseTable('编号,备注\t文字\n001,成年\n').delimiter, ",");
  assert.equal(parseTable('编号\t金额\n0001\t10.20\n', {delimiter: "tsv"}).delimiter, "\t");
  assert.equal(parseTable('编号,金额\n0001,10.20\n', {delimiter: "csv"}).delimiter, ",");
  assert.deepEqual(parseTable("编号,金额").rows, []);
});

test("表结构错误报告中文原因与源行", () => {
  assert.throws(() => parseTable(""), /含表头/);
  assert.throws(() => parseTable(",\n"), /表头至少/);
  assert.throws(() => parseTable("编号,金额\n001\n"), (err) => err.line === 2 && /字段数/.test(err.message));
  assert.throws(() => parseTable('编号,金额\n001,"金额\n'), (err) => err.line === 2 && /引号未关闭/.test(err.message));
  assert.throws(() => parseTable('编号,金额\n001,"3"余\n'), /引号关闭后/);
  assert.throws(() => parseTable('编号,金额\n001,3"00\n'), /双引号/);
  assert.throws(() => parseTable("金额", {delimiter: ";"}), /分隔符/);
  const table = parseTable("ID,金额");
  assert.throws(() => reviewAmounts(table, {amountColumn: 7}), /金额列/);
  assert.throws(() => reviewAmounts(table, {amountColumn: 1, idColumn: -1}), /编号列/);
});

test("严格人民币、全角、千分、括号负数和整数分保精度", () => {
  for (const [value, cents] of [
    ["人民币 1,234.56 元", 123456n],
    ["（￥１，２３４．５０）", -123450n],
    ["ＲＭＢ（１２．３）", -1230n],
    ["1,234,567.01CNY", 123456701n],
    ["+ ￥ 12.3", 1230n],
    ["￥−2.34", -234n],
    ["-9007199254740993.01", -900719925474099301n],
    ["9007199254740993.01", 900719925474099301n],
  ]) assert.deepEqual(parseAmount(value), {status: "valid", cents, reason: ""}, value);

  assert.equal(formatCents(-1n), "-0.01");
  assert.equal(formatCents(0n), "0.00");
  assert.equal(formatCents(900719925474099301n), "9007199254740993.01");
});

test("零、空白、外币及异常列为不同状态", () => {
  for (const text of ["0", "-0.0", "（０．００）", "￥０", " 0 元 "]) {
    assert.equal(parseAmount(text).status, "zero", text);
    assert.equal(parseAmount(text).cents, 0n, text);
  }
  for (const text of ["", "　 ", "\t \uFEFF", "—"]) assert.equal(parseAmount(text).status, "missing", text);
  for (const text of ["USD1", "12 EUR", "＄０", "JPY ¥1", "20港币", "0.00 欧元", "12 BTC"]) {
    assert.equal(parseAmount(text).status, "non-cny", text);
  }
  for (const text of ["12,34", "1234,567", "1 234", "1e3", "0.001", ".5", "1.", "￥￥1", "CNY1RMB", "(+1)", "(-1)", "-￥-1", "3ABC", "=1+1", "<img>"]) {
    assert.equal(parseAmount(text).status, "invalid", text);
    assert.equal(parseAmount(text).cents, null, text);
  }
});

test("公式前缀跨空格、BOM、不可见字和控制符仍防护", () => {
  const formulas = ["=1+1", "+12", "-12", "@SUM(1)", "  \uFEFF=1+1", "\t \uFEFF+3", "\u200B-1", "\r\n\u2028@SUM(1)", "\0 \uFEFF@1", "＝1", "＋1", "－1", "＠1", '"=1+1"'];
  for (const input of formulas) {
    const safe = safeTsvText(input);
    assert.ok(safe.startsWith("'") && !/[\t\r\n\u2028\u2029\0]/u.test(safe), JSON.stringify(input));
  }
  assert.equal(safeTsvText("00123", {forceText: true}), "'00123");
  assert.equal(safeTsvText("普通文本"), "普通文本");
  assert.equal(safeTsvText("a\\t\tb\r\nc"), "a\\\\t\\tb\\r\\nc");
});

test("复制 TSV 的编号和原值是文本，合法负额仍为可汇总的数值", () => {
  const table = parseTable('编号,金额\n000018,-12.34\n"可疑\t\r\n=1","  \uFEFF@1"\n');
  const report = reviewAmounts(table, {amountColumn: 1, idColumn: 0});
  assert.equal(report.rows[1].id, "可疑\t\r\n=1");
  assert.equal(report.rows[1].raw, "  \uFEFF@1");
  const [header, safe, suspicious] = exportReviewTsv(report).split("\r\n").map((line) => line.split("\t"));
  assert.equal(header.length, 6);
  assert.deepEqual(safe, ["2", "'000018", "'-12.34", "有效", "-12.34", ""]);
  assert.deepEqual(suspicious.slice(0, 5), ["3", "'可疑\\t\\r\\n=1", "'  \uFEFF@1", "异常", ""]);
  assert.equal(suspicious.length, 6);
});

const LABELS = Object.freeze({
  valid: "有效",
  zero: "零",
  missing: "缺值",
  "non-cny": "非人民币",
  invalid: "异常",
});

function tableError(message, line) {
  const error = new Error(line ? "第 " + line + " 行：" + message : message);
  if (line) error.line = line;
  return error;
}

function detectDelimiters(text) {
  let quoted = false;
  let comma = false;
  let tab = false;
  let hasContent = false;

  for (const character of text) {
    if (character === '"') quoted = !quoted;
    if (!quoted) {
      if (character === "\t") tab = true;
      if (character === ",") comma = true;
      if ((character === "\n" || character === "\r") && hasContent) break;
    }
    if (character !== "\n" && character !== "\r") hasContent = true;
  }
  if (tab && comma) return ["\t", ","];
  return [tab ? "\t" : ","];
}

function parseDelimited(text, delimiter) {
  const records = [];
  let cells = [];
  let field = "";
  let state = "plain";
  let line = 1;
  let startLine = 1;
  let touched = false;

  function finishField() {
    cells.push(field);
    field = "";
    state = "plain";
  }

  function finishRecord() {
    if (touched) {
      finishField();
      records.push({ line: startLine, cells });
      cells = [];
      touched = false;
    }
  }

  for (let index = 0; index < text.length; index++) {
    const character = text[index];
    if (character === "\r" || character === "\n") {
      const crlf = character === "\r" && text[index + 1] === "\n";
      if (crlf) index++;
      if (state === "quoted") {
        field += crlf ? "\r\n" : character;
      } else {
        finishRecord();
        startLine = line + 1;
      }
      line++;
      continue;
    }
    touched = true;
    if (state === "quoted") {
      if (character !== '"') {
        field += character;
      } else if (text[index + 1] === '"') {
        field += '"';
        index++;
      } else {
        state = "closed";
      }
    } else if (character === delimiter) {
      finishField();
    } else if (state === "closed") {
      throw tableError("引号关闭后应接分隔符或换行。", line);
    } else if (character === '"') {
      if (field) throw tableError("字段里的双引号需放在成对引号中并写成两个双引号。", line);
      state = "quoted";
    } else {
      field += character;
    }
  }

  if (state === "quoted") throw tableError("引号未关闭。", startLine);
  finishRecord();
  if (!records.length) throw tableError("请粘贴含表头的 CSV 或 TSV。");

  const [header, ...rows] = records;
  if (header.cells.every((cell) => !cell.trim())) throw tableError("表头至少需要一个列名。", header.line);
  for (const row of rows) {
    if (row.cells.length !== header.cells.length) {
      const message = "字段数为 " + row.cells.length + "，表头有 " + header.cells.length + " 列。请核对分隔符、引号和空列。";
      throw tableError(message, row.line);
    }
  }
  return { delimiter, headers: header.cells, rows };
}

export function parseTable(text, { delimiter = "auto" } = {}) {
  if (typeof text !== "string") throw tableError("请粘贴文本格式的 CSV 或 TSV。");
  const body = text.replace(/^\uFEFF/u, "");
  if (delimiter === "csv") delimiter = ",";
  if (delimiter === "tsv") delimiter = "\t";
  if (delimiter === "," || delimiter === "\t") return parseDelimited(body, delimiter);
  if (delimiter !== "auto") throw tableError("分隔符须为逗号、制表符或自动识别。");

  const [first, fallback] = detectDelimiters(body);
  try {
    return parseDelimited(body, first);
  } catch (error) {
    if (fallback) {
      try {
        return parseDelimited(body, fallback);
      } catch {
        // Report the primary dialect's error if neither matches.
      }
    }
    throw error;
  }
}

const FOREIGN_CURRENCY = /[$€£₱₽₩₹฿₫₺₴₪₦₿¢₸₲₡₭₮₨₼₾₵₯₰₢₳₠]|(?:^|[^A-Z])(?:USD|EUR|GBP|JPY|HKD|MOP|TWD|KRW|CAD|AUD|NZD|SGD|CHF|RUB|INR|THB|VND|PHP|MYR|IDR|AED|SAR|BRL|MXN|SEK|NOK|DKK|ZAR|ILS|TRY|PLN|BTC|USDT)(?=$|[^A-Z])|港[元币幣]|澳[元币幣]|美元|美金|歐元|欧元|日[元圓币幣]|英鎊|英镑|台幣|臺幣|台币|韓[元圜]|韩[元圜]|加[元币幣]|盧布|卢布|盧比|卢比/u;
const CNY_PREFIX = "(?:人民币|人民幣|CNY|RMB|¥)";
const CNY_SUFFIX = "(?:元|圓|圆|CNY|RMB)";
const NUMBER = "(?:[0-9]{1,3}(?:,[0-9]{3})+|[0-9]+)(?:\\.[0-9]{1,2})?";
const ACCOUNTING = new RegExp("^(" + CNY_PREFIX + ")?\\s*\\(([^()]+)\\)\\s*(" + CNY_SUFFIX + ")?$", "u");
const MONEY = new RegExp("^([+-])?\\s*(" + CNY_PREFIX + ")?\\s*([+-])?\\s*(" + NUMBER + ")\\s*(" + CNY_SUFFIX + ")?$", "u");

function amountResult(status, cents, reason = "") {
  return { status, cents, reason };
}

function normalizeAmount(raw) {
  return raw.trim()
    .replace(/[！-～]/gu, (character) => String.fromCodePoint(character.codePointAt(0) - 0xFEE0))
    .replace(/￥/gu, "¥")
    .replace(/−/gu, "-")
    .toUpperCase();
}

export function parseAmount(raw) {
  if (typeof raw !== "string") return amountResult("invalid", null, "金额必须是文本字段。");
  const value = normalizeAmount(raw);
  if (!value) return amountResult("missing", null, "金额字段为空。");
  if (value === "—") return amountResult("missing", null, "破折号标记为缺金额。");
  if (FOREIGN_CURRENCY.test(value)) return amountResult("non-cny", null, "识别到外币标记。");

  const accounting = value.match(ACCOUNTING);
  const body = accounting ? [accounting[1], accounting[2], accounting[3]].filter(Boolean).join(" ").trim() : value;
  const match = body.match(MONEY);
  if (!match) return amountResult("invalid", null, "请检查货币单位、千分位、符号和小数位。");
  const [, leadingSign, prefix, innerSign, number, suffix] = match;
  const sign = leadingSign || innerSign;
  if ((leadingSign && innerSign) || (sign && accounting) || (prefix && /^(CNY|RMB)$/u.test(suffix))) {
    return amountResult("invalid", null, "金额含重复符号或重复的货币单位。");
  }
  const [whole, fraction = ""] = number.replace(/,/gu, "").split(".");
  const magnitude = BigInt(whole) * 100n + BigInt(fraction.padEnd(2, "0"));
  const cents = sign === "-" || accounting ? -magnitude : magnitude;
  return amountResult(cents === 0n ? "zero" : "valid", cents);
}

function checkedColumn(index, width, name) {
  if (!Number.isInteger(index) || index < 0 || index >= width) {
    throw tableError("请选择有效的" + name + "列。");
  }
}

export function reviewAmounts(table, { amountColumn, idColumn = null } = {}) {
  const width = table.headers.length;
  checkedColumn(amountColumn, width, "金额");
  if (idColumn !== null) checkedColumn(idColumn, width, "编号");
  const counts = Object.fromEntries(Object.keys(LABELS).map((status) => [status, 0]));
  let totalCents = 0n;
  const rows = table.rows.map(({ line, cells }) => {
    const id = idColumn === null ? "" : cells[idColumn];
    const raw = cells[amountColumn];
    const result = parseAmount(raw);
    counts[result.status]++;
    if (result.cents !== null) totalCents += result.cents;
    return { line, id, raw, ...result };
  });
  return { rows, counts, totalCents };
}

export function formatCents(cents) {
  const absolute = cents < 0n ? -cents : cents;
  const sign = cents < 0n ? "-" : "";
  return sign + (absolute / 100n) + "." + String(absolute % 100n).padStart(2, "0");
}

const FORMULA_PREFIX = /^[\s\p{Cf}\p{Cc}]*[=+\-@＝＋－＠−"']/u;
const CELL_BREAK = /[\\\p{Cc}\u2028\u2029]/gu;

export function safeTsvText(raw, { forceText = false } = {}) {
  const text = String(raw ?? "");
  if (!text) return "";
  const escaped = text.replace(CELL_BREAK, (character) => {
    if (character === "\\") return "\\\\";
    if (character === "\t") return "\\t";
    if (character === "\r") return "\\r";
    if (character === "\n") return "\\n";
    return "\\u" + character.codePointAt(0).toString(16).padStart(4, "0");
  });
  return forceText || FORMULA_PREFIX.test(text) ? "'" + escaped : escaped;
}

export function exportReviewTsv(review) {
  const lines = ["源行\t编号（文本）\t原金额（文本）\t核对状态\t金额（元）\t说明"];
  for (const row of review.rows) {
    lines.push([
      safeTsvText(row.line),
      safeTsvText(row.id, { forceText: true }),
      safeTsvText(row.raw, { forceText: true }),
      safeTsvText(LABELS[row.status] ?? row.status),
      typeof row.cents === "bigint" ? formatCents(row.cents) : "",
      safeTsvText(row.reason),
    ].join("\t"));
  }
  return lines.join("\r\n");
}

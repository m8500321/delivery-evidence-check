// 作为 NocoBase 2.x「JavaScript」节点的脚本正文，参数 ledger 是纯文本 TSV。
function formatYuan(cents) {
  return `${cents / 100n}.${String(cents % 100n).padStart(2, '0')}`;
}

function auditLedger(input) {
  if (typeof input !== 'string') {
    throw new TypeError('ledger 参数须是 TSV 文本。');
  }

  const lines = input.replace(/^\uFEFF/, '').split(/\r\n|\n|\r/);
  const header = '流水ID\t订单ID\t类型\t金额\t原实付流水ID';
  if (lines.shift() !== header) {
    throw new Error('表头不匹配，请按样本保留五列。');
  }

  const entries = new Map();
  const conflicts = new Set();
  let duplicates = 0;

  for (const [index, text] of lines.entries()) {
    if (text === '') continue;
    const line = index + 2;
    const fields = text.split('\t');
    if (fields.length !== 5 || text.includes('"')) {
      throw new Error(`第 ${line} 行须含五列，保留末列 Tab，使用未经引号包裹的纯文本字段。`);
    }

    const [id, order, kind, amount, originalId] = fields;
    if (!id || !order || !['实付', '退款'].includes(kind)) {
      throw new Error(`第 ${line} 行的流水ID、订单ID或类型有误。`);
    }
    if ((kind === '实付' && originalId !== '') || !/^[0-9]+(?:\.[0-9]{1,2})?$/.test(amount)) {
      throw new Error(`第 ${line} 行的原实付流水ID或金额有误。`);
    }

    const [whole, fraction = ''] = amount.split('.');
    const cents = BigInt(whole) * 100n + BigInt(fraction.padEnd(2, '0'));
    if (cents <= 0n) throw new Error(`第 ${line} 行的金额须大于零。`);

    if (entries.has(id)) {
      if (entries.get(id).text === text) duplicates += 1;
      else conflicts.add(id);
    } else {
      entries.set(id, { id, order, kind, originalId, cents, text });
    }
  }

  if (conflicts.size) {
    return {
      status: '重复冲突',
      net_yuan: '',
      detail: `以下流水ID存在不同记录：${[...conflicts].sort().join('、')}`,
    };
  }

  if (!entries.size) throw new Error('请至少粘贴一条流水。');
  let gross = 0n;
  let refunds = 0n;
  const byOriginal = new Map();
  const missing = [];

  for (const entry of entries.values()) {
    if (entry.kind === '实付') {
      gross += entry.cents;
      continue;
    }

    const original = entries.get(entry.originalId);
    if (!original || original.kind !== '实付' || original.order !== entry.order) {
      missing.push(`${entry.id}（找不到同订单原实付）`);
      continue;
    }

    const linked = byOriginal.get(original.id) || { total: 0n, ids: [] };
    linked.total += entry.cents;
    linked.ids.push(entry.id);
    byOriginal.set(original.id, linked);
    refunds += entry.cents;
  }

  for (const [originalId, linked] of byOriginal) {
    if (linked.total > entries.get(originalId).cents) {
      missing.push(`${linked.ids.sort().join('、')}（累计退款超过 ${originalId} 的原实付）`);
    }
  }

  if (missing.length) {
    return { status: '退款缺原支付证据', net_yuan: '', detail: missing.sort().join('；') };
  }

  return {
    status: '可核',
    net_yuan: formatYuan(gross - refunds),
    detail: `唯一实付 ${formatYuan(gross)} 元，退款 ${formatYuan(refunds)} 元，跳过完全重复 ${duplicates} 行。`,
  };
}

return auditLedger(ledger);

import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { getQuickJS } from 'quickjs-emscripten';

const here = new URL('./', import.meta.url);
const fixtures = new URL('../', import.meta.url);
const script = readFileSync(new URL('node-body.js', here), 'utf8');
const expected = JSON.parse(readFileSync(new URL('expected.json', fixtures), 'utf8'));
const engine = await getQuickJS();

function run(input) {
  const call = `JSON.stringify((function (ledger) { ${script}\n })(${JSON.stringify(input)}))`;
  return JSON.parse(engine.evalCode(call, { memoryLimitBytes: 16 * 1024 * 1024 }));
}

for (const [file, answer] of Object.entries(expected)) {
  assert.deepEqual(run(readFileSync(new URL(file, fixtures), 'utf8')), answer, file);
}

const header = '流水ID\t订单ID\t类型\t金额\t原实付流水ID';
const large = `\uFEFF${header}\r\n0001\t0003\t实付\t9007199254740992.01\t\r\n0010\t0003\t退款\t0.02\t0001`;
assert.equal(run(large).net_yuan, '9007199254740991.99');
assert.equal(run(`${header}\n0001\t0003\t实付\t1.00\t\n0010\t0003\t退款\t1.01\t0001`).net_yuan, '');
assert.throws(() => run(`${header}\n0001\t0003\t实付\t1.00`));

console.log('3 frozen TSV fixtures and 3 boundary checks passed in QuickJS.');

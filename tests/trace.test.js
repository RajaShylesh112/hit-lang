'use strict';

const assert = require('node:assert/strict');
const { spawnSync } = require('node:child_process');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const { buildTrace } = require('../src/trace');

test('plain source comments link expectations and check flags dangling links', t => {
  const cwd = fs.mkdtempSync(path.join(os.tmpdir(), 'hit trace '));
  t.after(() => fs.rmSync(cwd, { recursive: true, force: true }));
  fs.mkdirSync(path.join(cwd, 'hit'));
  fs.writeFileSync(path.join(cwd, 'hit/main.hit'), 'goal links { expect: [reload] Saved links survive reload; }\n');
  fs.writeFileSync(path.join(cwd, 'save.js'), '// hit:implements @expect.links.reload\n');
  fs.writeFileSync(path.join(cwd, 'save.test.js'), '// hit:verifies @expect.links.reload\n');
  assert.deepEqual(buildTrace(cwd).links.map(({ kind }) => kind), ['implements', 'verifies']);
  fs.writeFileSync(path.join(cwd, 'bad.js'), '// hit:implements @expect.links.missing\n');
  const checked = spawnSync(process.execPath, [path.resolve(__dirname, '../bin/hit.js'), 'check'], { cwd, encoding: 'utf8' });
  assert.equal(checked.status, 1);
  assert.match(checked.stderr, /Unknown expectation ID @expect.links.missing/);
});

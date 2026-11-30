'use strict';

const assert = require('node:assert/strict');
const { spawnSync } = require('node:child_process');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');

const cli = path.resolve(__dirname, '../bin/nth.js');

test('approval and test results are tied to the currently approved intent', t => {
  const cwd = fs.mkdtempSync(path.join(os.tmpdir(), 'nth review '));
  t.after(() => fs.rmSync(cwd, { recursive: true, force: true }));
  const run = (...args) => spawnSync(process.execPath, [cli, ...args], { cwd, encoding: 'utf8' });
  assert.equal(run('init', 'Save articles', '--yes', '--compiler-only').status, 0);
  assert.equal(run('approve').status, 1);
  const file = path.join(cwd, 'nth/main.nth');
  const source = 'goal main {\n    Save articles;\n    expect: [reload] A saved article appears after reload;\n}\n';
  fs.writeFileSync(file, source.replace(/\n/g, '\r\n'));
  assert.match(run('status').stdout, /Approval: pending\nNext: .*nth approve/);
  assert.equal(run('status', '--require-approval').status, 1);
  assert.equal(run('approve').status, 0);
  fs.writeFileSync(path.join(cwd, 'verify.test.js'), '// nth:verifies @expect.main.reload\n');
  fs.writeFileSync(path.join(cwd, 'report.tap'), 'TAP version 13\nok 1 - reload [nth:@expect.main.reload]\n1..1\n');
  assert.equal(run('check', '--tap', 'report.tap').status, 0);
  assert.match(run('status').stdout, /\[test pass\].*after reload/);

  fs.writeFileSync(file, source.replace('after reload', 'without an internet connection'));
  const stale = run('status');
  assert.match(stale.stdout, /Approval: stale/);
  assert.match(stale.stdout, /- +expect:.*after reload/);
  assert.match(stale.stdout, /^1\. @expect\.main\.reload  A saved article appears without an internet connection/m);
  assert.match(stale.stdout, /^Next: .*nth approve/m);
  assert.equal(run('check', '--tap', 'report.tap').status, 1);
  assert.equal(run('approve').status, 0);
  const current = run('status').stdout;
  assert.doesNotMatch(current, /\[unverified\]|^Next:/m);
  assert.match(current, /^1\. @expect\.main\.reload/m);
});

test('pending review identifies a blocking open choice before recommending approval', t => {
  const cwd = fs.mkdtempSync(path.join(os.tmpdir(), 'nth blocked '));
  t.after(() => fs.rmSync(cwd, { recursive: true, force: true }));
  const run = (...args) => spawnSync(process.execPath, [cli, ...args], { cwd, encoding: 'utf8' });
  assert.equal(run('init', '--yes', '--compiler-only').status, 0);
  fs.writeFileSync(path.join(cwd, 'nth/main.nth'), 'goal main { select { Keep local; Sync across devices; } expect: Saved titles are visible; }');
  const output = run('status', 'filter-saved').stdout;
  assert.match(output, /^Approval: pending\nNext: resolve open select blocks/m);
  assert.equal(output.match(/^Next:/gm).length, 1);
});

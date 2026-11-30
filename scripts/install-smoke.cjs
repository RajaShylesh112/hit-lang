'use strict';

const assert = require('node:assert/strict');
const { spawnSync } = require('node:child_process');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const meta = require('../package.json');

const windows = process.platform === 'win32';
const pkg = path.resolve(__dirname, '..', `${meta.name}-${meta.version}.tgz`);
const tmp = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'nth package smoke ')));

function run(command, args, cwd, env = process.env) {
  const result = windows && command.endsWith('.cmd')
    ? spawnSync([command, ...args].map(value => '"' + value + '"').join(' '), { cwd, env, encoding: 'utf8', shell: true })
    : spawnSync(command, args, { cwd, env, encoding: 'utf8' });
  if (result.status !== 0) {
    throw Error(`${command} ${args.join(' ')} failed: ${result.error || result.stderr}\n${result.stdout}`);
  }
  return result.stdout;
}

try {
  const prefix = path.join(tmp, 'prefix');
  const installArgs = ['install', '--offline', '--no-audit', '--no-fund', '--ignore-scripts', '--prefix', prefix, pkg];
  if (windows) {
    const npmCli = path.join(path.dirname(process.execPath), 'node_modules', 'npm', 'bin', 'npm-cli.js');
    run(process.execPath, [npmCli, ...installArgs], tmp);
  } else {
    run('npm', installArgs, tmp);
  }
  const exe = path.join(prefix, 'node_modules', '.bin', windows ? 'nth.cmd' : 'nth');
  const vsix = path.join(prefix, 'node_modules', meta.name, 'extensions', 'vscode', 'nth-language.vsix');

  const codeScript = path.join(tmp, 'fake-code.cjs');
  fs.writeFileSync(codeScript, `
    const assert = require('node:assert/strict');
    const fs = require('node:fs');
    if (process.argv[2] === '--version') process.exit(0);
    assert.deepEqual(process.argv.slice(2), ['--install-extension', process.env.NTH_SMOKE_VSIX, '--force']);
    assert.equal(fs.readFileSync(process.argv[3]).subarray(0, 4).toString('hex'), '504b0304');
    fs.writeFileSync(process.env.NTH_SMOKE_MARKER, 'installed');
  `);
  fs.writeFileSync(path.join(tmp, windows ? 'code.cmd' : 'code'),
    windows ? '@"%NTH_SMOKE_NODE%" "%NTH_SMOKE_CODE%" %*\r\n' : '#!/bin/sh\nexec "$NTH_SMOKE_NODE" "$NTH_SMOKE_CODE" "$@"\n',
    { mode: 0o755 });
  const pathKey = Object.keys(process.env).find(key => key.toUpperCase() === 'PATH') || 'PATH';
  const marker = path.join(tmp, 'extension-installed');
  const env = {
    ...process.env,
    [pathKey]: tmp + path.delimiter + (process.env[pathKey] || ''),
    NTH_SMOKE_NODE: process.execPath,
    NTH_SMOKE_CODE: codeScript,
    NTH_SMOKE_VSIX: vsix,
    NTH_SMOKE_MARKER: marker,
  };

  for (const name of ['empty', 'existing']) {
    const dir = path.join(tmp, name);
    fs.mkdirSync(dir);
    if (name === 'existing') {
      fs.writeFileSync(path.join(dir, 'main.py'), 'print("preserve me")\n');
      fs.writeFileSync(path.join(dir, 'AGENTS.md'), 'Existing rules\n');
    }
    assert.equal(run(exe, ['--version'], dir).trim(), meta.version);
    const setupArgs = ['init', '--yes', '--tools', 'all'];
    if (name === 'empty') {
      const output = run(exe, [...setupArgs, '--vscode'], dir, env);
      assert.match(output, /Installed NTH Language/);
      assert.match(output, /0 errors/);
      assert.equal(fs.readFileSync(marker, 'utf8'), 'installed');
    } else {
      assert.match(run(exe, [...setupArgs, '--compiler-only'], dir), /0 errors/);
    }
    if (name === 'existing') assert.match(run(exe, ['init', '--yes', '--vscode'], dir, env), /Installed NTH Language/);
    else run(exe, ['init', '--yes', '--compiler-only'], dir);
    assert.match(run(exe, ['check'], dir), /0 errors/);
    run(exe, ['check', '--fix'], dir);
    assert.match(run(exe, ['status'], dir), /Approval: pending/);
    assert.deepEqual(fs.readdirSync(path.join(dir, 'nth')).sort(), ['.internal', 'intents', 'kits', 'main.nth']);
    const commands = ['build', 'develop', 'kit', 'new', 'plan', 'test'];
    const sharedSkills = path.join(dir, '.agents/skills');
    assert.deepEqual(fs.readdirSync(sharedSkills).sort(), commands.map(name => 'nth-' + name));
    for (const name of commands) {
      const skill = path.join(sharedSkills, 'nth-' + name, 'SKILL.md');
      assert.match(fs.readFileSync(skill, 'utf8'), new RegExp('^name: nth-' + name + '$', 'm'));
    }
    assert.equal(fs.existsSync(path.join(dir, '.agent/workflows')), false);
    fs.unlinkSync(path.join(sharedSkills, 'nth-plan/SKILL.md'));
    run(exe, ['init', '--yes', '--compiler-only'], dir);
    assert.match(fs.readFileSync(path.join(sharedSkills, 'nth-plan/SKILL.md'), 'utf8'), /^name: nth-plan$/m);
    for (const [folder, suffix] of [
      ['.cursor/commands', '.md'],
      ['.claude/commands', '.md'], ['.github/prompts', '.prompt.md'],
    ]) {
      assert.deepEqual(fs.readdirSync(path.join(dir, folder)).sort(), commands.map(name => 'nth-' + name + suffix));
      for (const name of commands) {
        const content = fs.readFileSync(path.join(dir, folder, 'nth-' + name + suffix), 'utf8');
        const [, skill] = content.match(/Read `([^`]+)`/);
        assert.ok(fs.existsSync(path.join(dir, skill)), skill);
      }
    }
    if (name === 'existing') {
      assert.equal(fs.readFileSync(path.join(dir, 'main.py'), 'utf8'), 'print("preserve me")\n');
      assert.match(fs.readFileSync(path.join(dir, 'AGENTS.md'), 'utf8'), /^Existing rules/);
    }
    console.log(`PASS installed executable in unrelated ${name} repository`);
  }
} finally {
  fs.rmSync(tmp, { recursive: true, force: true });
}

'use strict';

const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const root = path.resolve(__dirname, '..');
const pkg = require('../package.json');
const version = process.argv[2] || pkg.version;

if (!/^\d+\.\d+\.\d+$/.test(version || '')) throw Error('Usage: npm run pack:intent -- <npm-version>');
if (!process.env.npm_execpath) throw Error('Run this command through npm run pack:intent.');
const stage = fs.mkdtempSync(path.join(os.tmpdir(), 'nth-intent-pack-'));
try {
  for (const file of pkg.files) {
    fs.cpSync(path.join(root, file), path.join(stage, file), { recursive: true });
  }
  fs.writeFileSync(path.join(stage, 'package.json'), JSON.stringify({
    ...pkg,
    name: 'nth-intent',
    version,
    nthRelease: pkg.nthRelease || pkg.version,
    scripts: undefined
  }, null, 2) + '\n');
  execFileSync(process.execPath, [process.env.npm_execpath, 'pack', '--ignore-scripts', '--pack-destination', root], {
    cwd: stage,
    stdio: 'inherit'
  });
} finally {
  fs.rmSync(stage, { recursive: true, force: true });
}

'use strict';
const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '..');
const read = file => JSON.parse(fs.readFileSync(path.join(root, file), 'utf8'));
const pkg = read('package.json'), ext = read('extensions/vscode/package.json');
const expected = process.env.RELEASE_VERSION || pkg.version;
const errors = [];
if (pkg.version !== expected || ext.version !== expected) errors.push('Compiler and extension versions must match the requested release version.');
if (!pkg.license || pkg.license === 'UNLICENSED' || pkg.license !== ext.license || !fs.existsSync(path.join(root,'LICENSE'))) errors.push('Select a license, supply LICENSE, and update both manifests.');
for (const [name, manifest] of [['compiler', pkg], ['extension', ext]]) {
  const repository = typeof manifest.repository === 'string' ? manifest.repository : manifest.repository?.url;
  if (!repository || !/^((git\+)?https:\/\/github\.com\/[^/]+\/[^/]+|git@github\.com:[^/]+\/[^/]+)$/.test(repository)) errors.push(`${name}: configure the actual GitHub repository URL.`);
}
if (!pkg.name || !ext.publisher || !ext.name) errors.push('Configure public package and publisher identifiers.');
if (errors.length) { for (const error of errors) console.error('RELEASE BLOCKED: ' + error); process.exitCode = 1; }
else console.log('Local release metadata valid. Registry ownership and credentials must be verified separately.');

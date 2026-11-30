'use strict';

const fs = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');

const ignored = new Set(['.git', '.nth-review', 'node_modules', 'vendor', 'dist', 'build', 'coverage', '.venv']);
const sourceExtensions = new Set((
  '.c .cc .cpp .cs .css .cjs .cts .dart .ex .exs .go .h .hpp .html .java .js .jsx .kt .kts ' +
  '.lua .mjs .mts .php .pl .ps1 .py .rb .rs .scala .sh .sql .swift .ts .tsx .vue .svelte .yaml .yml'
).split(' '));
const maxSourceBytes = 1024 * 1024;

function sourceFiles(root) {
  const result = spawnSync('git', ['-C', root, 'ls-files', '--cached', '--others', '--exclude-standard', '-z', '--', '.'],
    { encoding: 'utf8', maxBuffer: 32 * 1024 * 1024, windowsHide: true, env: { ...process.env, LC_ALL: 'C' } });
  if (result.status === 0) {
    return [...new Set(result.stdout.split('\0').filter(Boolean))]
      .filter(file => !file.split('/').some(part => ignored.has(part)))
      .map(file => path.resolve(root, file));
  }
  if (result.error?.code !== 'ENOENT' && !result.stderr?.includes('not a git repository')) {
    throw Error('Could not enumerate workspace sources: ' + (result.error?.message || result.stderr?.trim()));
  }

  const files = [];
  const folders = [root];
  while (folders.length) {
    const folder = folders.pop();
    for (const entry of fs.readdirSync(folder, { withFileTypes: true })) {
      if (ignored.has(entry.name)) continue;
      const file = path.join(folder, entry.name);
      if (entry.isDirectory() && !entry.name.startsWith('.')) folders.push(file);
      if (entry.isFile()) files.push(file);
    }
  }
  return files;
}

function* workspaceSources(root) {
  const realRoot = fs.realpathSync(root);
  for (const file of sourceFiles(root).sort()) {
    const name = path.relative(root, file);
    if (!name || name === '..' || name.startsWith('..' + path.sep) || path.isAbsolute(name) ||
        !sourceExtensions.has(path.extname(file).toLowerCase())) continue;
    const stat = fs.lstatSync(file, { throwIfNoEntry: false });
    if (!stat?.isFile() || stat.size > maxSourceBytes) continue;
    if (fs.realpathSync(file) !== path.join(realRoot, name)) continue;
    const source = fs.readFileSync(file);
    if (!source.includes(0)) yield { file, lines: source.toString('utf8').split(/\r?\n/) };
  }
}

module.exports = { workspaceSources };

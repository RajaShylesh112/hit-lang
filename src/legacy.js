'use strict';

const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { hash } = require('./project');
const skills = require('../templates/legacy-skill-hashes.json');
const commands = require('../templates/legacy-command-hashes.json');

const projectSkills = [
    '.agents/skills', '.agent/skills', '.claude/skills', '.cursor/skills',
    '.github/skills', '.agents/plugins/nth/skills'
];
const userSkills = [
    '.agents/skills', '.claude/skills', '.cursor/skills', '.copilot/skills',
    '.gemini/config/skills', '.gemini/antigravity/skills', '.gemini/config/plugins/nth/skills'
];

const workflowFolders = [
  '.agent/workflows', '.agents/workflows', '.github/prompts', '.claude/commands/nth',
  '.cursor/commands', '.claude/commands', '.gemini/antigravity/global_workflows', '.gemini/config/workflows'
];
function pruneLegacy(root, home = os.homedir()) {
  const changes = [];
  function consider(base, relative, fingerprints) {
    let target = base;
    const segments = relative.split('/');
    for (const segment of segments.slice(0, -1)) {
      target = path.join(target, segment);
      const stat = fs.lstatSync(target, { throwIfNoEntry: false });
      if (!stat) return;
      if (!stat.isDirectory()) {
        changes.push(['preserved', target]);
        return;
      }
    }
    target = path.join(base, relative);
    const stat = fs.lstatSync(target, { throwIfNoEntry: false });
    if (!stat) return;
    if (!stat.isFile() || !fingerprints.includes(hash(fs.readFileSync(target)))) {
      changes.push(['preserved', target]);
      return;
    }
    fs.unlinkSync(target);
    changes.push(['retired', target]);
  }

  for (const [name, hashes] of Object.entries(skills)) {
    for (const folder of projectSkills) consider(root, folder + '/' + name + '/SKILL.md', hashes);
    for (const folder of userSkills) consider(home, folder + '/' + name + '/SKILL.md', hashes);
  }
  for (const [name, hashes] of Object.entries(commands)) {
    consider(root, '.agent/workflows/' + name + '.md', hashes.default);
    consider(root, '.agents/workflows/' + name + '.md', hashes.default);
    consider(root, '.github/prompts/' + name + '.prompt.md', hashes.default);
    consider(root, '.claude/commands/nth/' + name.slice(4) + '.md', hashes.default);
    consider(root, '.cursor/commands/' + name + '.md', hashes.cursor);
  }
  return changes;
}

function resetSkills(root, home = os.homedir(), { permanent = false } = {}) {
  const session = require('node:crypto').randomUUID();
  const moved = [];
  const seen = new Set();
  function directory(base, relative) {
    let target = base;
    for (const segment of relative.split('/')) {
      target = path.join(target, segment);
      if (!fs.lstatSync(target, { throwIfNoEntry: false })?.isDirectory()) return null;
    }
    return target;
  }
  function collect(base, folders, skillFolders, label) {
    for (const relative of folders) {
      const folder = directory(base, relative);
      if (!folder || seen.has(folder)) continue;
      seen.add(folder);
      for (const entry of fs.readdirSync(folder, { withFileTypes: true })) {
        const namespaced = relative === '.claude/commands/nth';
        const match = skillFolders ? /^nth-[\w-]+$/i : namespaced ? /^[\w-]+\.md$/i : /^nth-[\w-]+(?:\.prompt)?\.md$/i;
        if (!match.test(entry.name)) continue;
        if (skillFolders ? !(entry.isDirectory() || entry.isSymbolicLink()) : !(entry.isFile() || entry.isSymbolicLink())) continue;
        const target = path.join(folder, entry.name);
        if (permanent) {
          fs.rmSync(target, { recursive: true, force: true });
          moved.push(target);
          continue;
        }
        const backupRoot = path.join(base, '.nth-skill-backups');
        fs.mkdirSync(backupRoot, { recursive: true });
        if (!fs.lstatSync(backupRoot).isDirectory()) throw Error('Backup path must be a local directory: ' + backupRoot);
        const backup = path.join(backupRoot, session, label, relative, entry.name);
        fs.mkdirSync(path.dirname(backup), { recursive: true });
        fs.renameSync(target, backup);
        moved.push(backup);
      }
    }
  }
  collect(root, projectSkills, true, 'project');
  collect(home, userSkills, true, 'profile');
  collect(root, workflowFolders, false, 'project');
  collect(home, workflowFolders, false, 'profile');
  if (permanent) {
    const pluginPaths = ['.agents/plugins/nth', '.gemini/config/plugins/nth', '.gemini/antigravity/plugins/nth'];
    for (const base of new Set([root, home])) {
      for (const relative of ['.nth-skill-backups', ...pluginPaths]) {
        const parent = directory(base, path.posix.dirname(relative));
        if (!parent) continue;
        const target = path.join(parent, path.posix.basename(relative));
        if (!fs.lstatSync(target, { throwIfNoEntry: false })) continue;
        fs.rmSync(target, { recursive: true, force: true });
        moved.push(target);
      }
    }
    const config = directory(home, '.gemini/config');
    if (config) {
      const file = path.join(config, 'import_manifest.json');
      if (fs.lstatSync(file, { throwIfNoEntry: false })?.isFile()) {
        const manifest = JSON.parse(fs.readFileSync(file, 'utf8'));
        if (Array.isArray(manifest.imports)) {
          const remaining = manifest.imports.filter(entry => entry?.name !== 'nth');
          if (remaining.length !== manifest.imports.length) {
            fs.writeFileSync(file, JSON.stringify({ ...manifest, imports: remaining }, null, 2) + '\n');
            moved.push(file + ' (NTH plugin registration)');
          }
        }
      }
    }
  }
  return moved;
}

module.exports = { pruneLegacy, resetSkills };

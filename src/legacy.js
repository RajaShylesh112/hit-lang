'use strict';

const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { hash } = require('./project');
const skills = require('../templates/legacy-skill-hashes.json');
const commands = require('../templates/legacy-command-hashes.json');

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

  const projectSkills = [
    '.agents/skills', '.agent/skills', '.claude/skills', '.cursor/skills',
    '.github/skills', '.agents/plugins/nth/skills'
  ];
  const userSkills = [
    '.agents/skills', '.claude/skills', '.cursor/skills', '.copilot/skills',
    '.gemini/config/skills', '.gemini/antigravity/skills', '.gemini/config/plugins/nth/skills'
  ];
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

module.exports = { pruneLegacy };

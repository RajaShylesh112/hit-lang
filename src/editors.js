'use strict';

const targets = {
  agents: ['.agents/skills'],
  codex: ['.agents/skills'],
  antigravity: ['.agents/skills'],
  cursor: ['.cursor/skills', '.cursor/commands', '.md'],
  claude: ['.claude/skills', '.claude/commands', '.md'],
  'github-copilot': ['.github/skills', '.github/prompts', '.prompt.md'],
};

const workflows = [
  ['kit', 'Research a domain or create a knowledge kit.'],
  ['new', 'Help write a goal, problem, or strategy.'],
  ['plan', 'Draft a plan for the selected intent.'],
  ['build', 'Implement an approved plan within its scope.'],
  ['test', 'Run the checks and report the observed results.'],
  ['develop', 'Carry a requested follow-up change from intent through design, code, and tests.'],
];

function selectTools(value) {
  const names = value === 'all' ? Object.keys(targets) : value.split(',').map(name => name.trim());
  if (names.some(name => !Object.hasOwn(targets, name))) {
    throw Error('Choose --tools all or a comma-separated list: ' + Object.keys(targets).join(', '));
  }
  return [...new Set(names)];
}

function commandsFor(tool) {
  const [skills, commands, suffix] = targets[tool];
  if (!commands) return [];
  return workflows.map(([name, description]) => {
    const id = 'nth-' + name;
    const header = tool === 'github-copilot' ? { name: id, description } : { description };
    const frontmatter = Object.entries(header).map(([key, value]) => key + ': ' + JSON.stringify(value));
    return {
      target: commands + '/' + id + suffix,
      data: Buffer.from(['---', ...frontmatter, '---', '', '# ' + id, '',
        'Read `' + skills + '/' + id + '/SKILL.md` and follow its instructions.', '',
      ].join('\n')),
    };
  });
}

module.exports = { targets, commandsFor, selectTools, workflows };

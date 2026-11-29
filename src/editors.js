'use strict';

const targets = {
  agents: ['.agents/skills'],
  codex: ['.agents/skills'],
  antigravity: ['.agent/skills', '.agent/workflows', '.md'],
  cursor: ['.cursor/skills', '.cursor/commands', '.md'],
  claude: ['.claude/skills', '.claude/commands', '.md'],
  'github-copilot': ['.github/skills', '.github/prompts', '.prompt.md'],
};

const workflows = [
  ['start', 'intent', 'Explain the project, checks, and first steps.',
    'Read nth/plan/main.nth and run nth check and nth status. Explain the results, the workspace, and the available NTH workflows. Ask what the human wants to explore.'],
  ['kit', 'kit', 'Research and create a CSV or XML knowledge kit.',
    'Ask for the domain if it is missing, then follow the kit workflow.'],
  ['new', 'intent', 'Scaffold a requested goal, flow, or feature.',
    'Ask for the declaration kind and name if missing. Scaffold the requested file without choosing its intent or overwriting a file.'],
  ['plan', 'compile', 'Draft an implementation plan for the named intent.',
    'Follow the compile workflow for the requested scope. Present the plan for explicit approval.'],
  ['build', 'apply', 'Implement a specific approved NTH plan.',
    'Verify approval and fingerprints for the named change before applying it.'],
  ['diff', 'verify', 'Compare intent and the implementation diff.',
    'Review the code diff against approved intent. Report deviations and evidence. Leave project files untouched.'],
  ['test', 'verify', 'Run relevant checks and record verification evidence.',
    'Follow the verification workflow through review.md. Leave acceptance and archiving to the sync workflow.'],
  ['sync', 'verify', 'Detect drift and archive an explicitly accepted change.',
    'Check the review and current evidence for the named change. Report drift and stop if unresolved. Sync and archive only after explicit acceptance.'],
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
  return workflows.map(([name, skill, description, instruction]) => {
    const header = tool === 'github-copilot' ? { name: 'nth-' + name, description } : { description };
    const frontmatter = Object.entries(header).map(([key, value]) => key + ': ' + JSON.stringify(value));
    return {
      target: commands + '/nth-' + name + suffix,
      data: Buffer.from(['---', ...frontmatter, '---', '',
        '# NTH ' + name, '',
        'Read `' + skills + '/nth-' + skill + '/SKILL.md` and follow its constraints.',
        instruction, '',
      ].join('\n')),
    };
  });
}

module.exports = { targets, commandsFor, selectTools, workflows };

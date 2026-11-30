'use strict';

const assert = require('node:assert/strict');
const { spawnSync } = require('node:child_process');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const { format, parse, KEYWORDS } = require('../src/language');

const cli = path.resolve(__dirname, '../bin/hit.js');

function fixture(t) {
  const cwd = fs.mkdtempSync(path.join(os.tmpdir(), 'hit v2 '));
  t.after(() => fs.rmSync(cwd, { recursive: true, force: true }));
  const run = (...args) => spawnSync(process.execPath, [cli, ...args], { cwd, encoding: 'utf8' });
  const write = (name, text) => {
    const file = path.join(cwd, name);
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, text);
  };
  return { cwd, run, write };
}

test('the default parser supports all three V2 blocks and preserves parent references', () => {
  const source = 'goal knowledge { problem retrieval: Saved notes are hard to find; }\n' +
    'strategy search (@problem.retrieval) { expect: [latency] Results appear quickly; }\n';
  assert.deepEqual(parse(source).diagnostics, []);
  assert.match(format(source).text, /problem retrieval: Saved notes/);
  assert.match(format(source).text, /strategy search \(@problem.retrieval\)/);
  assert.equal(KEYWORDS.length, 8);
  for (const statement of ['using (Reference) { Save; }', 'A > B;', 'A -> B;', 'if (A) { Save; }']) {
    assert.ok(parse('goal main { ' + statement + ' }').diagnostics.length);
  }
  assert.ok(parse(source, { version: 1 }).diagnostics.length);
});

test('init, scoped approval, and local MCP use the minimal interface', t => {
  const { cwd, run, write } = fixture(t);
  assert.equal(run('init', 'Save links', '--yes', '--compiler-only', '--tools', 'github-copilot').status, 0);
  assert.deepEqual(fs.readdirSync(path.join(cwd, 'hit')).sort(), ['.internal', 'intents', 'kits', 'main.hit']);
  assert.match(fs.readFileSync(path.join(cwd, '.github/skills/hit-plan/SKILL.md'), 'utf8'), /name: hit-plan/);
  assert.match(fs.readFileSync(path.join(cwd, '.github/prompts/hit-plan.prompt.md'), 'utf8'), /skills\/hit-plan\/SKILL.md/);
  for (const command of ['start', 'graph', 'impact', 'trace', 'context', 'evidence', 'review']) {
    assert.match(run(command).stderr, /Unknown command/);
  }
  write('hit/main.hit', 'goal knowledge { must: Keep notes local; problem retrieval: Notes are hard to find; }\n');
  write('hit/intents/feature.hit', 'strategy search (@problem.retrieval) {\n' +
    '    Use @kit.storage.Local_storage;\n    expect: [latency] Results appear quickly;\n}\n');
  write('hit/kits/storage.md', '# Storage\n\n## Local storage\n\nAvailable offline.\n');
  write('src/search.js', '// hit:implements @expect.search.latency\nexport function rank() {}\n');
  write('test/search.test.js', '// hit:verifies @expect.search.latency\n');
  write('hit/output/changes/search/plan.md', '# Plan\n\nImplement local search.\n');

  const validation = run('check', '--fix');
  assert.equal(validation.status, 0, validation.stderr);
  assert.equal(run('approve', 'search', '--scope', '@strategy.search').status, 0);
  write('hit/intents/unrelated.hit', 'goal unrelated: Organize notes;\n');
  assert.equal(run('status', '--require-approval', 'search').status, 0);
  write('hit/output/changes/search/plan.md', '# Plan\n\nChange the intended implementation.\n');
  assert.equal(run('status', '--require-approval', 'search').status, 1);
  assert.equal(fs.existsSync(path.join(cwd, 'hit/output/trace.json')), false);

  const messages = [
    { id: 1, method: 'initialize', params: { protocolVersion: '2025-06-18' } },
    { method: 'notifications/initialized' },
    { id: 2, method: 'tools/list' },
    { id: 3, method: 'tools/call', params: { name: 'hit_query', arguments: { target: '@strategy.search' } } },
    { id: 4, method: 'tools/call', params: { name: 'hit_search', arguments: { query: 'search' } } },
    { id: 5, method: 'tools/call', params: { name: 'hit_status', arguments: { change: 'search' } } },
    { id: 6, method: 'tools/call', params: { name: 'hit_query', arguments: { target: '@strategy.search', budget: 1 } } },
    { id: 7, method: 'tools/call', params: { name: 'hit_query', arguments: { target: '@strategy.searc' } } },
    { id: 8, method: 'tools/call', params: { name: 'hit_knowledge', arguments: { target: '@kit.storage.Local_storag' } } },
  ];
  const mcp = spawnSync(process.execPath, [cli, 'mcp', '--workspace', cwd], {
    cwd: os.tmpdir(), encoding: 'utf8',
    input: messages.map(message => JSON.stringify({ jsonrpc: '2.0', ...message })).join('\n') + '\n',
  });
  assert.equal(mcp.status, 0, mcp.stderr);
  const results = mcp.stdout.trim().split('\n').map(JSON.parse);
  const content = index => JSON.parse(results[index].result.content[0].text);
  assert.deepEqual(results[1].result.tools.map(tool => tool.name),
    ['hit_query', 'hit_check', 'hit_status', 'hit_knowledge', 'hit_search']);
  assert.deepEqual(content(2).intentions.map(item => item.id), ['@strategy.search', '@problem.retrieval', '@goal.knowledge']);
  assert.equal(content(2).expectations[0].links.length, 2);
  assert.ok(content(3).some(item => item.id === '@strategy.search'));
  assert.equal(content(4).approval, 'stale');
  assert.deepEqual(content(4).targets, ['@goal.knowledge', '@goal.unrelated', '@kit.storage.Local_storage', '@problem.retrieval', '@strategy.search']);
  const querySchema = results[1].result.tools[0].inputSchema;
  assert.match(querySchema.properties.target.description, /@strategy/);
  assert.equal(querySchema.properties.budget.minimum, 1);
  assert.equal(querySchema.required.includes('budget'), false);
  assert.equal(results[5].result.isError, true);
  assert.equal(results[6].result.isError, true);
  assert.equal(results[6].result.structuredContent.suggestions[0], '@strategy.search');
  assert.equal(results[7].result.isError, true);
  assert.equal(results[7].result.structuredContent.suggestions[0], '@kit.storage.Local_storage');
});

test('init migrates V1 while preserving the original source', t => {
  const { cwd, run, write } = fixture(t);
  write('hit/plan/main.hit', 'goal notes { Save useful notes; }\n');
  write('hit/plan/read/main.hit', 'flow read { Find a saved note; }\n');
  write('hit/plan/read/display.hit', 'feature display { expect: Show the saved note; }\n');
  const migrated = run('init', '--migrate', '--yes', '--compiler-only');
  assert.equal(migrated.status, 0, migrated.stderr);
  assert.match(fs.readFileSync(path.join(cwd, 'hit/intents/read/display.hit'), 'utf8'), /strategy display \(@problem.read\)/);
  assert.match(fs.readFileSync(path.join(cwd, 'hit/plan/read/display.hit'), 'utf8'), /^feature display/);
  assert.equal(run('check').status, 0);
});

test('alpha XML and older syntax migrate without dropping expectation IDs', t => {
  const { cwd, run, write } = fixture(t);
  write('hit/main.hit', '#include "kits/storage.xml"\ngoal main {\n' +
    '    using (Existing reader) { must: Preserve local data; }\n' +
    '    if (Offline) { expect: [offline] Save local data; }\n' +
    '    Simplicity > Customisability;\n    Use @kit.storage.Storage;\n}\n');
  write('hit/kits/storage.xml', '<kit><topic name="Storage"><description>Store locally.</description></topic></kit>');
  assert.equal(run('check').status, 1);
  const applied = run('init', '--migrate', '--yes', '--compiler-only');
  assert.equal(applied.status, 0, applied.stderr);
  const migrated = fs.readFileSync(path.join(cwd, 'hit/main.hit'), 'utf8');
  assert.match(migrated, /must: Preserve local data/);
  assert.match(migrated, /expect: \[offline\] When Offline, Save local data/);
  assert.match(migrated, /prefer: Simplicity over Customisability/);
  assert.match(fs.readFileSync(path.join(cwd, 'hit/kits/storage.md'), 'utf8'), /Store locally/);
});

test('standalone problem and strategy files use the current parser', t => {
  const { cwd, run, write } = fixture(t);
  const source = 'problem retrieval: Saved notes are hard to find;\nstrategy search (@problem.retrieval) { expect: Find notes; }\n';
  write('draft.hit', source);
  assert.equal(run('check', 'draft.hit', '--fix').status, 0);
  assert.match(fs.readFileSync(path.join(cwd, 'draft.hit'), 'utf8'), /^problem retrieval:/);
  write('hit/plan/main.hit', source);
  const legacy = run('check');
  assert.equal(legacy.status, 1);
  assert.match(legacy.stderr, /HIT206.*hit\/main\.hit/);
});

test('init and update install hit-develop for every editor and preserve workspace customizations', t => {
  const { cwd, run, write } = fixture(t);
  assert.match(run('update', '--yes', '--compiler-only').stderr, /Run hit init/);
  assert.equal(run('init', '--yes', '--compiler-only', '--tools', 'all').status, 0);
  const skillPaths = ['.agents', '.cursor', '.claude', '.github'].map(folder =>
    folder + '/skills/hit-develop/SKILL.md');
  const commandPaths = ['.cursor/commands/hit-develop.md', '.claude/commands/hit-develop.md',
    '.github/prompts/hit-develop.prompt.md'];
  const read = file => fs.readFileSync(path.join(cwd, file), 'utf8');
  for (const file of skillPaths) assert.match(read(file), /^name: hit-develop$/m);
  for (const file of commandPaths) assert.match(read(file), /skills\/hit-develop\/SKILL\.md/);

  const manifestFile = 'hit/.internal/install.json';
  const manifest = JSON.parse(read(manifestFile));
  for (const file of [...skillPaths, ...commandPaths]) {
    fs.unlinkSync(path.join(cwd, file));
    delete manifest.files[file];
  }
  write(manifestFile, JSON.stringify(manifest));
  const originalIntent = 'goal main { expect: Saved articles remain available offline; }\n';
  write('hit/main.hit', originalIntent);
  const customizedSkill = '# Custom planning instructions\n';
  const planSkill = '.agents/skills/hit-plan/SKILL.md';
  write(planSkill, customizedSkill);
  const oldGuidance = 'Use the five hit-* skills.';
  const currentGuidance = 'Use hit-kit, hit-new, hit-plan, hit-build, hit-test, and hit-develop.';
  const currentAuthority = 'Use hit-build for current plans approved with hit approve. For an existing implementation, a direct request to make a scoped change authorizes hit-develop to update intent, document the design, implement it, and run tests. Resolve material ambiguity or conflicting requirements with the developer. Leave recorded approval to the developer.';
  write('AGENTS.md', '# Project guidance\n\n' + read('AGENTS.md')
    .replace('## HIT intent-driven development', '## HIT intent-driven development')
    .replace('Use hit check and hit status;', 'Use hit check and hit status;')
    .replace(currentGuidance, oldGuidance).replace(currentAuthority, 'Only implement explicitly approved, current change artifacts.'));
  const updated = run('update', '--yes', '--compiler-only');
  assert.equal(updated.status, 0, updated.stderr);
  for (const file of [...skillPaths, ...commandPaths]) assert.match(read(file), /hit-develop/);
  assert.match(read('AGENTS.md'), /^# Project guidance/);
  assert.ok(read('AGENTS.md').includes(currentGuidance));
  assert.equal(read(planSkill), customizedSkill);
  assert.equal(read('hit/main.hit'), originalIntent);
  assert.equal(run('check').status, 0);
});

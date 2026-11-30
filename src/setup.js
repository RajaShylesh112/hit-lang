'use strict';

const fs = require('node:fs');
const path = require('node:path');
const { emitKeypressEvents } = require('node:readline');
const { createInterface } = require('node:readline/promises');
const { resetSkills } = require('./legacy');
const { findRoot } = require('./project');
const { install, installVersion, manifestPath } = require('./install');
const { selectTools, targets, workflows } = require('./editors');
const pkg = require('../package.json');
const { editors, activeEditor, editorTargets, findLauncher, installExtension, showManualInstallation } = require('./editor-extension');

function options(args, command = 'init') {
  const flags = new Set(['--yes', '--compiler-only', '--vscode', '--clean-skills']);
  const selected = new Set();
  let project;
  let tools;
  let editor;
  for (let index = 0; index < args.length; index++) {
    const value = args[index];
    if (value === '--project' && project === undefined && args[index + 1] && !args[index + 1].startsWith('--')) {
      project = args[++index];
    } else if (value === '--tools' && tools === undefined && args[index + 1]) {
      tools = selectTools(args[++index]);
    } else if (value === '--editor' && !editor && Object.hasOwn(editors, args[index + 1])) {
      editor = args[++index];
    } else if (!flags.has(value) || selected.has(value)) {
      const mode = command === 'init' ? ' | --clean-skills' : '';
      throw Error(`Usage: hit ${command} [--project <directory>] [--yes] [--tools <list>] [--compiler-only | --editor antigravity|cursor|vscode | --vscode${mode}]`);
    } else {
      selected.add(value);
    }
  }
  if ((editor || selected.has('--vscode')) && selected.has('--compiler-only')) {
    throw Error('Choose either --compiler-only or an editor to install into.');
  }
  if (editor && selected.has('--vscode')) throw Error('Use either --editor or --vscode.');
  if (selected.has('--vscode')) editor = 'vscode';
  if (selected.has('--clean-skills') && (selected.has('--compiler-only') || editor || tools)) {
    throw Error('--clean-skills is a separate operation. Run setup with --tools after cleanup.');
  }
  return { project, selected, tools, editor };
}

const color = process.stdout.isTTY && !('NO_COLOR' in process.env) && process.env.TERM !== 'dumb';
const paint = (text, code) => color ? '\x1b[' + code + 'm' + text + '\x1b[0m' : text;
const editorLabels = {
  agents: 'Shared agent skills',
  codex: 'Codex',
  antigravity: 'Antigravity',
  cursor: 'Cursor',
  claude: 'Claude Code',
  'github-copilot': 'GitHub Copilot',
};

function banner(title) {
  console.log('\n' + paint(' HIT ', '1;30;46') + '  ' + paint(title, '1') + '  ' + paint('v' + pkg.version, '2'));
  console.log('      Intent -> Plan -> Build -> Verify');
}

function menu(title, choices, { checked, initial = 0, allowEmpty = false } = {}) {
  const input = process.stdin;
  const output = process.stdout;
  const multiple = checked !== undefined;
  const selected = new Set(checked);
  let cursor = initial;
  const render = () => {
    const width = Math.max(1, (output.columns || 80) - 1);
    for (const [index, label] of choices.entries()) {
      const focused = cursor === index;
      const marker = multiple ? (selected.has(index) ? '[x]' : '[ ]') : (focused ? '(*)' : '( )');
      const row = ((focused ? ' > ' : '   ') + marker + ' ' + label).slice(0, width);
      output.clearLine(0);
      output.write(paint(row, focused ? '1;30;46' : selected.has(index) ? '32' : '0') + '\n');
    }
  };

  console.log('\n' + paint(title, '1;36'));
  console.log(paint('Up/Down: move  ' + (multiple ? 'Space: toggle  ' : '') + 'Enter: select  Esc: cancel', '2'));
  render();
  const wasRaw = input.isRaw;
  emitKeypressEvents(input);
  return new Promise(resolve => {
    const finish = value => {
      input.off('keypress', onKey);
      input.setRawMode(wasRaw);
      input.pause();
      resolve(value);
    };
    const onKey = (_text, key = {}) => {
      if (key.name === 'escape' || (key.ctrl && key.name === 'c')) return finish(null);
      if (key.name === 'return' || key.name === 'enter') {
        if (!multiple) return finish(cursor);
        if (selected.size || allowEmpty) return finish(choices.filter((_label, index) => selected.has(index)));
        return;
      }
      if (key.name === 'up') cursor = (cursor + choices.length - 1) % choices.length;
      else if (key.name === 'down') cursor = (cursor + 1) % choices.length;
      else if (key.name === 'space' && multiple) {
        if (selected.has(cursor)) selected.delete(cursor);
        else selected.add(cursor);
      } else return;
      output.moveCursor(0, -choices.length);
      render();
    };
    input.on('keypress', onKey);
    input.setRawMode(true);
    input.resume();
  });
}

async function setup(args, check, { refresh = false } = {}) {
  const { project, selected, tools: requestedTools, editor } = options(args, refresh ? 'update' : 'init');
  const interactive = !selected.has('--yes') && process.stdin.isTTY && process.stdout.isTTY;
  const clean = selected.has('--clean-skills');
  if (refresh && clean) throw Error('Use hit init --clean-skills to back up and remove editor entries.');
  if (clean && !interactive && !selected.has('--yes')) throw Error('Use --yes to confirm cleanup in a non-interactive terminal.');
  banner(clean ? 'Skill reset' : refresh ? 'Workspace update' : 'Setup wizard');
  let requested = path.resolve(project || findRoot() || process.cwd());
  if (interactive && !project && !refresh) {
    const choice = await menu('01  Workspace', [findRoot() ? 'Use this workspace' : 'Use current folder', 'Choose another folder', 'Cancel']);
    if (choice === null || choice === 2) return 0;
    if (choice === 1) {
      const terminal = createInterface({ input: process.stdin, output: process.stdout });
      try {
        const answer = await terminal.question('Project directory: ');
        if (!answer.trim()) return 0;
        requested = path.resolve(answer.trim());
      } finally {
        terminal.close();
      }
    }
  }
  if (!fs.statSync(requested, { throwIfNoEntry: false })?.isDirectory()) {
    throw Error('Project directory does not exist: ' + requested);
  }
  const root = fs.realpathSync(requested);
  console.log(paint('  Folder: ', '2') + root);
  const cancel = () => {
    console.log('Setup cancelled.');
    return 0;
  };

  if (clean) {
    if (interactive && await menu('Back up and remove HIT editor entries?', ['Yes', 'No'], { initial: 1 }) !== 0) return cancel();
    const moved = resetSkills(root);
    for (const backup of moved) console.log('Backed up  ' + backup);
    console.log(`Moved ${moved.length} HIT skill or command entries. Restart the editor before checking its menu.`);
    return 0;
  }

  const version = installVersion(root);
  const manifest = manifestPath(root, version);
  const previous = fs.existsSync(manifest) ? JSON.parse(fs.readFileSync(manifest, 'utf8')) : undefined;
  if (refresh && version === 1) throw Error('This workspace uses V1. Run hit init --migrate.');
  if (refresh && !previous) {
    if (!fs.statSync(path.join(root, 'hit/main.hit'), { throwIfNoEntry: false })?.isFile()) {
      throw Error('No installation manifest. Run hit init.');
    }
    console.log('Recovering setup for the existing HIT workspace.');
  }
  let customize = interactive && !refresh;
  if (interactive && previous && !refresh) {
    const choice = await menu('02  Existing workspace', ['Use saved editor settings', 'Customize setup', 'Cancel']);
    if (choice === null || choice === 2) return cancel();
    customize = choice === 1;
  }

  const editorIds = Object.keys(targets);
  const active = activeEditor();
  let tools = requestedTools || previous?.tools;
  const current = editor || active;
  if (!requestedTools && (current === 'antigravity' || current === 'cursor')) {
    tools = [...new Set([...(tools || ['agents']), current])];
  }
  if (!requestedTools && customize) {
    const labels = editorIds.map(id => editorLabels[id]);
    const defaults = tools || ['agents'];
    const choices = await menu('Editor integrations', labels, {
      checked: editorIds.flatMap((id, index) => defaults.includes(id) ? [index] : []),
    });
    if (!choices) return cancel();
    tools = editorIds.filter(id => choices.includes(editorLabels[id]));
  }
  let agentGuidance = previous?.agentGuidance ?? true;
  if (customize) {
    const choice = await menu('Project instructions', ['Include HIT guidance in AGENTS.md', 'Skip adding project instructions'], { initial: agentGuidance ? 0 : 1 });
    if (choice === null) return cancel();
    agentGuidance = choice === 0;
  }

  const compilerOnly = selected.has('--compiler-only');
  const availableEditors = Object.keys(editors);
  const savedEditors = Array.isArray(previous?.extensionEditors)
    ? previous.extensionEditors.filter(id => availableEditors.includes(id))
    : undefined;
  const seed = (!editor && !requestedTools ? savedEditors : undefined) ?? editorTargets(editor, active, tools);
  let installTargets = compilerOnly ? [] : seed;
  let extensionEditors = savedEditors;
  if (interactive && !compilerOnly && !editor) {
    const labels = availableEditors.map(id => editors[id].label);
    const choices = await menu('Install HIT Language in', labels, {
      checked: availableEditors.flatMap((id, index) => seed.includes(id) ? [index] : []),
      allowEmpty: true,
    });
    if (!choices) return cancel();
    installTargets = availableEditors.filter(id => choices.includes(editors[id].label));
    extensionEditors = installTargets;
    if (!requestedTools) {
      const matchingTools = installTargets.filter(id => id === 'antigravity' || id === 'cursor');
      tools = [...new Set([...(tools || ['agents']), ...matchingTools])];
    }
  }

  if (interactive) {
    console.log('\n' + paint('03  Review', '1;36'));
    console.log('  Editors      ' + (tools || ['agents']).map(id => editorLabels[id]).join(', '));
    console.log('  AGENTS.md    ' + (agentGuidance ? 'Include HIT guidance' : 'Skip adding guidance'));
    console.log('  Language     ' + (installTargets.map(id => editors[id].label).join(', ') || 'Skip extension'));
    if (await menu('Apply setup?', ['Apply configuration', 'Cancel']) !== 0) return cancel();
  }

  const changes = install(root, { update: Boolean(previous), tools, agentGuidance, version, extensionEditors });
  const installedTools = JSON.parse(fs.readFileSync(manifest, 'utf8')).tools;
  if (interactive) {
    const written = changes.filter(([action]) => action === 'installed').length;
    console.log('\n' + paint(' Workspace ready ', '1;30;42') + '  ' + written + ' entries written');
  } else {
    for (const [action, file] of changes) {
      if (action !== 'unchanged') console.log(`${action.padEnd(10)} ${file}`);
    }
  }
  console.log('Editor integrations: ' + installedTools.map(id => editorLabels[id]).join(', '));
  const slashEditors = installedTools.filter(tool => tool === 'antigravity' || targets[tool][1]);
  if (slashEditors.length) {
    console.log(slashEditors.map(tool => editorLabels[tool]).join(', ') + ' chat: ' +
      workflows.map(([name]) => '/hit-' + name).join(', '));
  }
  if (installedTools.includes('codex') || installedTools.includes('agents')) {
    console.log('Codex skills: ' + workflows.map(([name]) => '$hit-' + name).join(', '));
  }
  if (slashEditors.length) console.log('Open this workspace in your editor and start a new chat.');
  let extensionFailed = false;
  for (const id of installTargets) {
    const launcher = findLauncher(id);
    try {
      if (!launcher && !editor && !interactive && !savedEditors && id === 'vscode' && !active) {
        console.error('VS Code was not found. The HIT Language extension was not installed.');
        showManualInstallation(id);
        continue;
      }
      installExtension(id, launcher);
    } catch (error) {
      console.error(`Compiler and project skills are ready. ${error.message}`);
      showManualInstallation(id);
      extensionFailed = true;
    }
  }
  console.log('Open ' + (version === 2 ? 'hit/main.hit' : 'hit/plan/main.hit') + ' to get started.');
  return check(root) || Number(extensionFailed);
}

module.exports = { setup, options };

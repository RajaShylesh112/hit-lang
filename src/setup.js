'use strict';

const { spawnSync } = require('node:child_process');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { emitKeypressEvents } = require('node:readline');
const { createInterface } = require('node:readline/promises');
const { resetSkills } = require('./legacy');
const { findRoot } = require('./project');
const { install, installVersion, manifestPath } = require('./install');
const { selectTools, targets, workflows } = require('./editors');
const pkg = require('../package.json');

const windows = process.platform === 'win32';
const vsix = path.join(__dirname, '../extensions/vscode/hit-language.vsix');

function options(args, command = 'init') {
  const flags = new Set(['--yes', '--compiler-only', '--vscode', '--clean-skills']);
  const selected = new Set();
  let project;
  let tools;
  for (let index = 0; index < args.length; index++) {
    const value = args[index];
    if (value === '--project' && project === undefined && args[index + 1] && !args[index + 1].startsWith('--')) {
      project = args[++index];
    } else if (value === '--tools' && tools === undefined && args[index + 1]) {
      tools = selectTools(args[++index]);
    } else if (!flags.has(value) || selected.has(value)) {
      const mode = command === 'init' ? ' | --clean-skills' : '';
      throw Error(`Usage: hit ${command} [--project <directory>] [--yes] [--tools <list>] [--compiler-only | --vscode${mode}]`);
    } else {
      selected.add(value);
    }
  }
  if (selected.has('--compiler-only') && selected.has('--vscode')) {
    throw Error('Choose either --compiler-only or --vscode.');
  }
  if (selected.has('--clean-skills') && (selected.has('--compiler-only') || selected.has('--vscode') || tools)) {
    throw Error('--clean-skills is a separate operation. Run setup with --tools after cleanup.');
  }
  return { project, selected, tools };
}

function runCode(command, args, file) {
  const options = { stdio: 'pipe', encoding: 'utf8' };
  if (!windows) return spawnSync(command, args, options);
  const invocation = file ? '--install-extension "%HIT_SETUP_VSIX%" --force' : '--version';
  return spawnSync('"%HIT_SETUP_CODE%" ' + invocation, {
    ...options,
    shell: process.env.ComSpec || 'cmd.exe',
    env: { ...process.env, HIT_SETUP_CODE: command, ...(file && { HIT_SETUP_VSIX: file }) },
  });
}

function findCode() {
  let paths;
  if (windows) {
    paths = [
      process.env.LOCALAPPDATA && path.join(process.env.LOCALAPPDATA, 'Programs'),
      process.env.ProgramW6432, process.env.ProgramFiles, process.env['ProgramFiles(x86)'],
    ].filter(Boolean).map(root => path.join(root, 'Microsoft VS Code', 'bin', 'code.cmd'));
  } else if (process.platform === 'darwin') {
    paths = ['/Applications', path.join(os.homedir(), 'Applications')]
      .map(root => path.join(root, 'Visual Studio Code.app', 'Contents', 'Resources', 'app', 'bin', 'code'));
  } else {
    paths = ['/usr/share/code/bin/code', '/snap/bin/code', '/usr/bin/code'];
  }
  return [...new Set([windows ? 'code.cmd' : 'code', ...paths])]
    .find(command => runCode(command, ['--version']).status === 0);
}

function installExtension(code) {
  if (!fs.existsSync(vsix)) throw Error('Bundled VSIX missing. Reinstall the npm package, or run npm run pack:extension in a source checkout.');
  if (!code) throw Error('VS Code was not found on PATH or in its standard install locations.');
  const result = runCode(code, ['--install-extension', vsix, '--force'], vsix);
  if (result.error || result.status !== 0) {
    const detail = result.stderr?.trim() || result.stdout?.trim() || result.error?.message;
    throw Error('VS Code could not install the bundled VSIX.' + (detail ? '\n' + detail : ''));
  }
  console.log('Installed HIT Language ' + pkg.version + '. Reload the VS Code window to use it.');
}

function showManualInstallation() {
  if (fs.existsSync(vsix)) console.error('In VS Code, use Extensions → Install from VSIX and select:\n' + vsix);
  else console.error('Bundled VSIX missing. Reinstall hit-intent to restore it.');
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

function menu(title, choices, { checked, initial = 0 } = {}) {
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
        if (selected.size) return finish(choices.filter((_label, index) => selected.has(index)));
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
  const { project, selected, tools: requestedTools } = options(args, refresh ? 'update' : 'init');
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
  if (refresh && !previous) throw Error('No installation manifest. Run hit init.');
  if (refresh && version === 1) throw Error('This workspace uses V1. Run hit init --migrate.');
  let customize = interactive && !refresh;
  if (interactive && previous && !refresh) {
    const choice = await menu('02  Existing workspace', ['Use saved editor settings', 'Customize setup', 'Cancel']);
    if (choice === null || choice === 2) return cancel();
    customize = choice === 1;
  }

  const editorIds = Object.keys(targets);
  let tools = requestedTools || previous?.tools;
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
  const code = compilerOnly ? undefined : findCode();
  const detected = Boolean(code);
  let addExtension = selected.has('--vscode') || detected;
  if (customize && detected && !selected.has('--vscode')) {
    const choice = await menu('VS Code language support', ['Install bundled extension', 'Skip extension'], { initial: 0 });
    if (choice === null) return cancel();
    addExtension = choice === 0;
  }

  if (interactive) {
    console.log('\n' + paint('03  Review', '1;36'));
    console.log('  Editors      ' + (tools || ['agents']).map(id => editorLabels[id]).join(', '));
    console.log('  AGENTS.md    ' + (agentGuidance ? 'Include HIT guidance' : 'Skip adding guidance'));
    console.log('  VS Code      ' + (addExtension ? 'Install bundled extension' : 'Skip extension'));
    if (await menu('Apply setup?', ['Apply configuration', 'Cancel']) !== 0) return cancel();
  }

  const changes = install(root, { update: Boolean(previous), tools, agentGuidance, version });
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
  if (addExtension) {
    try {
      console.log('Installing bundled VS Code extension...');
      installExtension(code);
    } catch (error) {
      console.error(`Compiler and project skills are ready. ${error.message}`);
      showManualInstallation();
      return check(root) || 1;
    }
  }
  if (!compilerOnly && !detected) {
    console.error('VS Code was not found. The HIT Language extension was not installed.');
    showManualInstallation();
  }
  console.log('Open ' + (version === 2 ? 'hit/main.hit' : 'hit/plan/main.hit') + ' to get started.');
  return check(root);
}

module.exports = { setup, options };

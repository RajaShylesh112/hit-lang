'use strict';

const { spawnSync } = require('node:child_process');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { version } = require('../package.json');

const editors = {
  antigravity: {
    label: 'Antigravity',
    launchers: [
      { cli: 'antigravity-ide', windows: ['Antigravity IDE', 'Google Antigravity IDE'], mac: ['Antigravity IDE'] },
      { cli: 'antigravity', windows: ['Antigravity', 'Google Antigravity', 'Google/Antigravity'], mac: ['Antigravity', 'Google Antigravity'] },
    ],
  },
  cursor: {
    label: 'Cursor',
    launchers: [{ cli: 'cursor', windows: ['cursor', 'Cursor'], mac: ['Cursor'] }],
  },
  vscode: {
    label: 'VS Code',
    launchers: [{ cli: 'code', windows: ['Microsoft VS Code'], mac: ['Visual Studio Code'] }],
  },
};
const windows = process.platform === 'win32';
const vsix = path.join(__dirname, '../extensions/vscode/hit-language.vsix');

function activeEditor(env = process.env) {
  const terminal = env.TERM_PROGRAM?.toLowerCase();
  const hints = [env.VSCODE_GIT_ASKPASS_NODE, env.VSCODE_GIT_ASKPASS_MAIN, env.VSCODE_IPC_HOOK_CLI]
    .filter(Boolean).join(' ').toLowerCase();
  const branded = Object.keys(editors).find(id => id !== 'vscode' &&
    ((terminal === id || terminal === id + '-ide') || new RegExp('(?:^|[\\\\/ ])(?:google[ -])?' + id + '(?:[\\\\/ .-]|$)').test(hints)));
  if (branded) return branded;
  if (terminal === 'vscode' && /(?:visual studio code|microsoft vs code|[\\/]code[\\/])/.test(hints)) return 'vscode';
}

function editorTargets(explicit, active, tools) {
  if (explicit || active) return [explicit || active];
  const selected = (tools || []).filter(id => id === 'antigravity' || id === 'cursor');
  if (selected.length) return selected;
  return !tools?.length || tools.includes('agents') || tools.includes('github-copilot') ? ['vscode'] : [];
}

function candidates({ cli, windows: windowsFolders, mac: macApps }) {
  if (windows) {
    const roots = [
      process.env.LOCALAPPDATA && path.join(process.env.LOCALAPPDATA, 'Programs'),
      process.env.ProgramW6432, process.env.ProgramFiles, process.env['ProgramFiles(x86)'],
    ].filter(Boolean);
    return [cli + '.cmd', ...roots.flatMap(root =>
      windowsFolders.map(folder => path.join(root, folder, 'bin', cli + '.cmd')))];
  }
  if (process.platform === 'darwin') {
    const roots = ['/Applications', path.join(os.homedir(), 'Applications')];
    return [cli, ...roots.flatMap(root => macApps.map(app =>
      path.join(root, app + '.app', 'Contents', 'Resources', 'app', 'bin', cli)))];
  }
  return [cli, '/usr/share/' + cli + '/bin/' + cli, '/snap/bin/' + cli, '/usr/bin/' + cli];
}

function launch(command, args, file) {
  const options = { stdio: 'pipe', encoding: 'utf8', timeout: 60000 };
  if (!windows) return spawnSync(command, args, options);
  const invocation = file ? '--install-extension "%HIT_SETUP_VSIX%" --force' : args.join(' ');
  return spawnSync('"%HIT_SETUP_CODE%" ' + invocation, {
    ...options,
    shell: process.env.ComSpec || 'cmd.exe',
    env: { ...process.env, HIT_SETUP_CODE: command, ...(file && { HIT_SETUP_VSIX: file }) },
  });
}

function findLauncher(id) {
  return [...new Set(editors[id].launchers.flatMap(candidates))].find(command => {
    if (path.isAbsolute(command) && !fs.existsSync(command)) return false;
    const result = launch(command, ['--help']);
    return result.status === 0 && /(?:^|\s)--install-extension(?:\s|[=<]|$)/m.test(result.stdout);
  });
}

function installExtension(id, command) {
  const { label } = editors[id];
  if (!fs.existsSync(vsix)) throw Error('Bundled VSIX missing. Reinstall hit-intent to restore it.');
  if (!command) throw Error(id === 'antigravity'
    ? 'Antigravity IDE launcher not found. Checked antigravity-ide and antigravity on PATH and in standard install locations.'
    : label + ' did not expose a CLI that installs extensions.');
  const result = launch(command, ['--install-extension', vsix, '--force'], vsix);
  if (result.status !== 0) {
    const detail = result.stderr?.trim() || result.stdout?.trim() || result.error?.message;
    throw Error(label + ' could not install the bundled VSIX.' + (detail ? '\n' + detail : ''));
  }
  const installed = launch(command, ['--list-extensions', '--show-versions']);
  const expected = 'hit-lang.hit-language@' + version;
  if (installed.status !== 0 || !installed.stdout.toLowerCase().split(/\r?\n/).some(line => line.trim() === expected)) {
    throw Error('Could not verify HIT Language ' + version + ' in ' + label + '.');
  }
  console.log('Installed HIT Language ' + version + ' in ' + label + '. Reload that editor window to use it.');
}

function showManualInstallation(id) {
  if (fs.existsSync(vsix)) {
    console.error('In ' + editors[id].label + ', use Extensions → Install from VSIX and select:\n' + vsix);
  }
}

module.exports = { editors, activeEditor, editorTargets, findLauncher, installExtension, showManualInstallation };

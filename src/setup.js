'use strict';

const { spawnSync } = require('node:child_process');
const { createHash } = require('node:crypto');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { createInterface } = require('node:readline/promises');
const { resetSkills } = require('./legacy');
const { install } = require('./install');
const { selectTools, targets, workflows } = require('./editors');
const pkg = require('../package.json');

const windows = process.platform === 'win32';
const release = pkg.nthRelease || pkg.version;
const releaseUrl = 'https://github.com/RajaShylesh112/nth-lang/releases/download/v' + release;
const vsixName = 'nth-language-' + pkg.version + '.vsix';

function options(args) {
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
      throw Error('Usage: nth setup [--project <directory>] [--yes] [--tools <list>] [--compiler-only | --vscode | --clean-skills]');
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

function vscode(args, { quiet = false, file, capture = false } = {}) {
  const stdio = capture ? 'pipe' : quiet ? 'ignore' : 'inherit';
  if (windows) {
    const command = file ? 'code --install-extension "%NTH_SETUP_VSIX%" --force' : ['code', ...args].join(' ');
    return spawnSync(command, { shell: process.env.ComSpec || 'cmd.exe', stdio, encoding: 'utf8',
      env: { ...process.env, ...(file ? { NTH_SETUP_VSIX: file } : {}) } });
  }
  return spawnSync('code', args, { stdio, encoding: 'utf8' });
}

function download(name, destination) {
  const curl = windows ? 'curl.exe' : 'curl';
  const result = spawnSync(curl, ['--fail', '--silent', '--show-error', '--location',
    '--max-time', '90', '--output', destination, releaseUrl + '/' + name], { stdio: 'inherit' });
  if (result.error || result.status !== 0) throw Error('Could not download ' + name + '. Check your connection and curl installation.');
}

function installExtension() {
  const temp = fs.mkdtempSync(path.join(os.tmpdir(), 'nth-vscode-'));
  try {
    const checksums = path.join(temp, 'SHA256SUMS');
    const file = path.join(temp, vsixName);
    download('SHA256SUMS', checksums);
    download(vsixName, file);
    const expected = fs.readFileSync(checksums, 'utf8').split(/\r?\n/)
      .map(line => /^([a-f\d]{64})\s+\*?(.+)$/i.exec(line))
      .find(match => match && match[2] === vsixName)?.[1];
    const actual = createHash('sha256').update(fs.readFileSync(file)).digest('hex');
    if (!expected || expected.toLowerCase() !== actual) throw Error('The VSIX did not match the release checksum.');
    const result = vscode(['--install-extension', file, '--force'], { file });
    if (result.error || result.status !== 0) throw Error('VS Code could not install the verified VSIX.');
  } finally {
    fs.rmSync(temp, { recursive: true, force: true });
  }
}

function uninstall(args) {
  const skillsOnly = args.includes('--skills-only');
  if (!args.includes('--yes') || args.length !== (skillsOnly ? 2 : 1)) {
    throw Error('Usage: nth uninstall --yes [--skills-only]');
  }
  const removed = resetSkills(process.cwd(), os.homedir(), { permanent: true });
  for (const file of removed) console.log('Removed  ' + file);
  console.log(`Removed ${removed.length} NTH editor entries. Reopen your editor and start a new chat.`);
  if (skillsOnly) return 0;

  let failed = false;
  if (vscode(['--version'], { quiet: true }).status === 0) {
    const list = vscode(['--list-extensions'], { quiet: true, capture: true });
    if (list.status !== 0) {
      console.error('Could not list VS Code extensions. Check for NTH Language in the Extensions panel.');
      failed = true;
    } else if (list.stdout.toLowerCase().split(/\r?\n/).includes('nth-lang.nth-language')) {
      failed = vscode(['--uninstall-extension', 'nth-lang.nth-language']).status !== 0;
    }
  } else {
    console.log('VS Code CLI unavailable. If you installed NTH Language, remove it in VS Code’s Extensions panel.');
  }

  if (windows && process.env.LOCALAPPDATA) {
    const base = path.join(process.env.LOCALAPPDATA, 'NTH');
    if (fs.lstatSync(base, { throwIfNoEntry: false })?.isDirectory()) {
      for (const name of ['workflow-0.1.0', 'nth-intent', 'wizard-0.1.0']) {
        fs.rmSync(path.join(base, name), { recursive: true, force: true });
      }
    }
  }

  const npm = spawnSync(windows ? 'npm.cmd uninstall -g nth-intent nth @nth-lang/compiler' : 'npm',
    windows ? [] : ['uninstall', '-g', 'nth-intent', 'nth', '@nth-lang/compiler'],
    { shell: windows, stdio: 'inherit' });
  if (npm.error || npm.status !== 0) {
    console.error('Global npm uninstall failed.');
    failed = true;
  }
  console.log('Project files are preserved. Start a fresh editor session to refresh its command menu.');
  return failed ? 1 : 0;
}

function banner(title) {
  const colour = process.stdout.isTTY && !('NO_COLOR' in process.env);
  const line = colour ? '\x1b[1;36m' : '';
  const end = colour ? '\x1b[0m' : '';
  console.log(`\n${line}N T H  /  ${title}  ${pkg.version}${end}\n`);
}

async function setup(args, check) {
  const { project, selected, tools: requestedTools } = options(args);
  const interactive = !selected.has('--yes') && process.stdin.isTTY && process.stdout.isTTY;
  const terminal = interactive ? createInterface({ input: process.stdin, output: process.stdout }) : null;
  const clean = selected.has('--clean-skills');
  if (clean && !terminal && !selected.has('--yes')) throw Error('Use --yes to confirm cleanup in a non-interactive terminal.');
  let root;
  let addExtension;
  let tools = requestedTools;
  try {
    banner(clean ? 'Skill reset' : 'Setup wizard');
    const answer = !project && terminal ? await terminal.question(`Project directory [${process.cwd()}]: `) : '';
    const requested = path.resolve(project || answer.trim() || process.cwd());
    if (!fs.statSync(requested, { throwIfNoEntry: false })?.isDirectory()) {
      throw Error('Project directory does not exist: ' + requested);
    }
    root = fs.realpathSync(requested);
    if (clean) {
      if (terminal && !/^y(?:es)?$/i.test((await terminal.question('Move NTH skills and commands from this project and your user profile to backups? [y/N]: ')).trim())) return 0;
      const moved = resetSkills(root);
      for (const backup of moved) console.log('Backed up  ' + backup);
      console.log(`Moved ${moved.length} NTH skill or command entries. Restart the editor before checking its menu.`);
      return 0;
    }
    if (!tools && terminal) {
      console.log('  01  Editor integrations\n      ' + Object.keys(targets).join(' · '));
      const choice = (await terminal.question('Editors (comma-separated, Enter for all): ')).trim();
      tools = selectTools(choice || 'all');
    }
    const detected = !selected.has('--compiler-only') && vscode(['--version'], { quiet: true }).status === 0;
    addExtension = selected.has('--vscode') || detected;
    if (detected && terminal && !selected.has('--vscode')) {
      const choice = (await terminal.question('Install the NTH extension in VS Code? [Y/n]: ')).trim();
      addExtension = !/^no?$/i.test(choice);
    }
    const scope = addExtension ? 'compiler, project skills, and VS Code extension' : 'compiler and project skills';
    console.log(`  Project    ${root}\n  Includes   ${scope}`);
    if (terminal && /^no?$/i.test((await terminal.question('Continue? [Y/n]: ')).trim())) {
      console.log('Setup cancelled.');
      return 0;
    }
  } finally {
    terminal?.close();
  }

  const manifest = path.join(root, 'nth', 'dev', 'install.json');
  console.log('  02  Project and skills');
  for (const [action, file] of install(root, { update: fs.existsSync(manifest), tools })) {
    if (action !== 'unchanged') console.log(`${action.padEnd(10)} ${file}`);
  }
  const installedTools = JSON.parse(fs.readFileSync(manifest, 'utf8')).tools;
  console.log('Editor integrations: ' + installedTools.join(', '));
  if (installedTools.some(tool => targets[tool][1])) {
    console.log('In a new editor chat, use: ' +
      workflows.map(([name]) => '/nth-' + name).join(', '));
  }
  if (addExtension) {
    try {
      if (vscode(['--version'], { quiet: true }).status !== 0) throw Error('The VS Code code command is unavailable.');
      console.log('  03  VS Code language support');
      installExtension();
      console.log('VS Code extension installed.');
    } catch (error) {
      console.error(`Compiler and project skills are ready. ${error.message}`);
      console.error(`Install the VSIX manually from ${releaseUrl}/${vsixName}`);
      return check(root) || 1;
    }
  }
  console.log('Open nth/plan/main.nth to get started.');
  return check(root);
}

module.exports = { setup, uninstall };

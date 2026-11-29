'use strict';

const { spawnSync } = require('node:child_process');
const { createHash } = require('node:crypto');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { createInterface } = require('node:readline/promises');
const { install } = require('./install');
const pkg = require('../package.json');

const windows = process.platform === 'win32';
const release = pkg.nthRelease || pkg.version;
const releaseUrl = 'https://github.com/RajaShylesh112/nth-lang/releases/download/v' + release;
const vsixName = 'nth-language-' + release + '.vsix';

function options(args) {
  const flags = new Set(['--yes', '--compiler-only', '--vscode']);
  const selected = new Set();
  let project;
  for (let index = 0; index < args.length; index++) {
    const value = args[index];
    if (value === '--project' && project === undefined && args[index + 1] && !args[index + 1].startsWith('--')) {
      project = args[++index];
    } else if (!flags.has(value) || selected.has(value)) {
      throw Error('Usage: nth setup [--project <directory>] [--yes] [--compiler-only | --vscode]');
    } else {
      selected.add(value);
    }
  }
  if (selected.has('--compiler-only') && selected.has('--vscode')) {
    throw Error('Choose either --compiler-only or --vscode.');
  }
  return { project, selected };
}

function vscode(args, { quiet = false, file } = {}) {
  const stdio = quiet ? 'ignore' : 'inherit';
  if (windows) {
    const command = file ? 'code --install-extension "%NTH_SETUP_VSIX%"' : 'code --version';
    return spawnSync(command, { shell: process.env.ComSpec || 'cmd.exe', stdio,
      env: { ...process.env, ...(file ? { NTH_SETUP_VSIX: file } : {}) } });
  }
  return spawnSync('code', args, { stdio });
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
    const result = vscode(['--install-extension', file], { file });
    if (result.error || result.status !== 0) throw Error('VS Code could not install the verified VSIX.');
  } finally {
    fs.rmSync(temp, { recursive: true, force: true });
  }
}

async function setup(args, check) {
  const { project, selected } = options(args);
  const interactive = !selected.has('--yes') && process.stdin.isTTY && process.stdout.isTTY;
  const terminal = interactive ? createInterface({ input: process.stdin, output: process.stdout }) : null;
  let root;
  let addExtension;
  try {
    console.log('NTH setup');
    const answer = !project && terminal ? await terminal.question(`Project directory [${process.cwd()}]: `) : '';
    const requested = path.resolve(project || answer.trim() || process.cwd());
    if (!fs.statSync(requested, { throwIfNoEntry: false })?.isDirectory()) {
      throw Error('Project directory does not exist: ' + requested);
    }
    root = fs.realpathSync(requested);
    const detected = !selected.has('--compiler-only') && vscode(['--version'], { quiet: true }).status === 0;
    addExtension = selected.has('--vscode') || detected;
    if (detected && terminal && !selected.has('--vscode')) {
      const choice = (await terminal.question('Install the NTH extension in VS Code? [Y/n]: ')).trim();
      addExtension = !/^no?$/i.test(choice);
    }
    const scope = addExtension ? 'compiler, project skills, and VS Code extension' : 'compiler and project skills';
    console.log(`Setting up ${scope} in ${root}`);
    if (terminal && /^no?$/i.test((await terminal.question('Continue? [Y/n]: ')).trim())) {
      console.log('Setup cancelled.');
      return 0;
    }
  } finally {
    terminal?.close();
  }

  const manifest = path.join(root, 'nth', 'dev', 'install.json');
  for (const [action, file] of install(root, { update: fs.existsSync(manifest) })) {
    if (action !== 'unchanged') console.log(`${action.padEnd(10)} ${file}`);
  }
  if (addExtension) {
    try {
      if (vscode(['--version'], { quiet: true }).status !== 0) throw Error('The VS Code code command is unavailable.');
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

module.exports = { setup };

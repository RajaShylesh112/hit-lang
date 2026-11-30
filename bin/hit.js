#!/usr/bin/env node
'use strict';

const fs = require('node:fs');
const path = require('node:path');
const { parse, format, position } = require('../src/language');
const { findRoot, loadProject, syntaxOptions, workspaceVersion } = require('../src/project');
const { setup, options: setupOptions } = require('../src/setup');
const { reviewCommand } = require('../src/review');
const { migrate } = require('../src/migrate');
const { serveMcp } = require('../src/mcp');
const { buildTrace } = require('../src/trace');
const { version } = require('../package.json');
const { workflows } = require('../src/editors');

const help = [
  'HIT ' + version,
  '',
  '  hit init ["Describe the change"]   Set up intent and editor skills',
  '  hit update                        Refresh an existing workspace and its editor skills',
  '  hit check [file] [--fix]           Check intent or fix formatting',
  '  hit approve [change]               Approve intent or a named plan',
  '  hit status [change]                See choices, approval, and checks',
  '',
  'Use --editor antigravity|cursor|vscode with hit init or hit update to target an editor.',
  'Editor skills: ' + workflows.map(([name]) => 'hit-' + name).join(', '),
  'Docs: https://hit-lang.readthedocs.io/',
].join('\n');

function diagnostic(item) {
  const source = fs.existsSync(item.file) ? fs.readFileSync(item.file, 'utf8') : '';
  const line = item.line || position(source, item.start || 0).line + 1;
  console.error((path.relative(process.cwd(), item.file) || item.file) + ':' + line +
    ' ' + (item.severity || 'error') + ' ' + (item.code ? item.code + ': ' : '') + item.message);
}

function check(args, root) {
  const fix = args.includes('--fix');
  const options = args.filter(arg => arg !== '--fix');
  if (options[0] === '--tap') {
    if (fix || options.length !== 2) throw Error('Usage: hit check --tap <report-file>');
    return reviewCommand('evidence', options);
  }
  if (options.length > 1 || options[0]?.startsWith('-') || args.length - options.length > 1) {
    throw Error('Usage: hit check [file] [--fix]');
  }
  const target = options[0] && path.resolve(options[0]);
  if (!root && !target) throw Error('Run hit init to start a workspace.');
  if (target && path.extname(target) !== '.hit') throw Error('Expected an .hit file.');
  const project = root && loadProject(root, target ? { entry: target } : {});
  const selected = target ? [target] : [...project.docs.keys()];
  let issues = project ? project.diagnostics : [];
  if (target && !project?.docs.has(target)) {
    if (!fs.lstatSync(target).isFile()) throw Error('Expected a regular .hit file.');
    const source = fs.readFileSync(target, 'utf8');
    issues = parse(source, syntaxOptions(target, source)).diagnostics.map(item => ({ ...item, file: target }));
  }
  if (project && !target) issues = issues.concat(buildTrace(root, project).issues.map(item => ({ ...item, file: path.resolve(root, item.file) })));
  for (const issue of issues) diagnostic(issue);
  const errors = issues.filter(item => item.severity !== 'warning').length;
  const choices = issues.filter(item => item.code === 'HIT300').length;
  if (!errors && fix) for (const file of selected) {
    if (!fs.lstatSync(file).isFile()) throw Error('Expected a regular .hit file.');
    const source = fs.readFileSync(file, 'utf8');
    const formatted = format(source, syntaxOptions(file, source));
    if (!formatted.diagnostics.length && formatted.text !== source) {
      fs.writeFileSync(file, formatted.text);
      console.log('Formatted ' + path.relative(process.cwd(), file));
    }
  }
  console.log(errors + ' errors, ' + choices + ' open choices.');
  return errors ? 1 : 0;
}

function main([command, ...args]) {
  if (!command || ['-h', '--help', 'help'].includes(command)) { console.log(help); return 0; }
  if (command === '--version' || command === '-v') { console.log(version); return 0; }
  const root = findRoot();
  if (command === 'init') {
    const title = args[0] && !args[0].startsWith('-') ? args.shift() : undefined;
    const migrateProject = args.includes('--migrate');
    if (migrateProject) {
      if (title || args.filter(flag => flag === '--migrate').length !== 1) throw Error('Usage: hit init --migrate');
      args = args.filter(flag => flag !== '--migrate');
      if (setupOptions(args).project) throw Error('Run hit init --migrate from the workspace to migrate.');
      migrate(root, ['--write']);
    }
    if (!migrateProject && root && workspaceVersion(root) === 1) {
      throw Error('This workspace uses V1. Run hit init --migrate to create hit/main.hit.');
    }
    if (title) {
      if (setupOptions(args).project) throw Error('Run hit init with a title from the project folder.');
      reviewCommand('start', [title]);
    }
    return setup(args, directory => check([], directory));
  }
  if (command === 'update') return setup(args, directory => check([], directory), { refresh: true });
  if (command === 'check') return check(args, root);
  if (command === 'approve') return reviewCommand(command, args);
  if (command === 'status') {
    if (!root) throw Error('Run hit init to start a workspace.');
    return reviewCommand('review', args);
  }
  if (command === 'mcp') {
    if (!args.length) return serveMcp(root, version);
    if (args.length !== 2 || args[0] !== '--workspace') throw Error('Usage: hit mcp [--workspace <directory>]');
    const directory = path.resolve(args[1]);
    if (!fs.statSync(directory, { throwIfNoEntry: false })?.isDirectory()) throw Error('MCP workspace directory does not exist.');
    return serveMcp(findRoot(directory), version);
  }
  throw Error('Unknown command ' + command + '. See hit --help.');
}

Promise.resolve().then(() => main(process.argv.slice(2))).then(code => { process.exitCode = code; })
  .catch(error => { console.error('HIT: ' + error.message); process.exitCode = 1; });

'use strict';

const fs = require('node:fs');
const path = require('node:path');
const { randomUUID } = require('node:crypto');
const { parse, references, walk } = require('./language');
const { findRoot, hash, loadProject, relative } = require('./project');
const { buildTrace, expectation } = require('./trace');
const { approvalInputs } = require('./approval-scope');
const { readApproval, readRecord, stateDirectory, validChange } = require('./review-state');


function inspect(project, scope = []) {
  const { root } = project;
  const { inputs, owners, diagnostics } = approvalInputs(project, scope);
  const checks = project.graph ? [...project.graph.expectations.values()].filter(check => !owners || owners.has(check.owner)).map(check => ({
    id: check.id, text: check.text, file: relative(root, check.file),
  })) : [];
  if (!project.graph) for (const [file] of inputs) {
    const doc = project.docs.get(path.resolve(root, file));
    if (doc) walk(doc.ast.items, node => {
      if (node.kind === 'modifier' && node.label === 'expect') checks.push({ file, ...expectation(node.text) });
    });
  }
  const dependencies = [...project.deps].map(([file, imported]) =>
    [relative(root, file), imported.map(item => relative(root, item))]);
  return { inputs, checks, dependencies, diagnostics };
}

function writeRecord(dir, name, value) {
  const temporary = path.join(dir, randomUUID() + '.tmp');
  try {
    fs.writeFileSync(temporary, JSON.stringify(value, null, 2) + '\n', { flag: 'wx' });
    fs.renameSync(temporary, path.join(dir, name));
  } finally {
    fs.rmSync(temporary, { force: true });
  }
}

function showChanges(previous, current) {
  const old = new Map(previous);
  const next = new Map(current);
  for (const file of new Set([...old.keys(), ...next.keys()])) {
    if (old.get(file) === next.get(file)) continue;
    const before = old.get(file)?.split('\n') || [];
    const after = next.get(file)?.split('\n') || [];
    let first = 0;
    while (first < before.length && first < after.length && before[first] === after[first]) first++;
    let lastBefore = before.length;
    let lastAfter = after.length;
    while (lastBefore > first && lastAfter > first && before[lastBefore - 1] === after[lastAfter - 1]) {
      lastBefore--;
      lastAfter--;
    }
    console.log('\n' + file);
    for (const line of before.slice(first, lastBefore)) console.log('- ' + line);
    for (const line of after.slice(first, lastAfter)) console.log('+ ' + line);
  }
}

function nextApprovalStep(diagnostics, checks, change, planHash) {
  if (diagnostics.some(item => item.severity === 'error')) return 'run "hit check" and fix the errors.';
  if (diagnostics.some(item => item.code === 'NTH300')) return 'resolve open select blocks with the developer.';
  if (!checks.length) return 'add an expect: statement with the developer.';
  if (change && !planHash) return 'prepare the plan for ' + change + ' with /nth-plan.';
  return 'review the current intent and plan, then run "hit approve' + (change ? ' ' + change : '') + '".';
}

function reviewCommand(command, args, cwd = process.cwd(), { summary = false } = {}) {
  if (command === 'start') {
    const title = args.join(' ').trim();
    if (!title || /[\r\n]/.test(title)) throw Error('Usage: hit init "Describe the change"');
    if (findRoot(cwd)) throw Error('An NTH workspace already exists. Edit its intent or run hit status.');
    let folder = cwd;
    for (const segment of ['nth']) {
      folder = path.join(folder, segment);
      fs.mkdirSync(folder, { recursive: true });
      if (!fs.lstatSync(folder).isDirectory()) throw Error('Expected a regular workspace directory.');
    }
    const goal = text => 'goal main {\n    ' + text + ';\n}\n';
    const draft = goal(title.replace(/[\\{};"]/g, '\\$&'));
    const parsed = parse(draft);
    const entry = parsed.ast.items[0]?.items?.[0];
    const source = entry?.kind === 'plain' && !entry.expression && !references(entry.text, 0).length
      ? draft : goal(JSON.stringify(title));
    fs.writeFileSync(path.join(folder, 'main.nth'), source, { flag: 'wx' });
    console.log('Created nth/main.nth. Add an expect: statement for each result you want to verify.');
    return 0;
  }

  const gate = command === 'review' && args[0] === '--require-approval';
  const scopes = [];
  let requestedChange = gate ? args[1] : ['approve', 'review'].includes(command) ? args[0] : undefined;
  if (command === 'approve') {
    if (requestedChange === '--scope') requestedChange = undefined;
    const options = args.slice(requestedChange ? 1 : 0);
    while (options.length) {
      if (options.shift() !== '--scope' || !options[0]?.startsWith('@')) {
        throw Error('Usage: hit approve [change] [--scope @intent]');
      }
      scopes.push(options.shift());
    }
  } else if (command === 'review' && args.length > (gate ? 2 : 1)) {
    throw Error('Usage: hit status [change] or hit status --require-approval [change]');
  }
  if (requestedChange !== undefined && !validChange(requestedChange)) throw Error('Invalid change name.');

  const root = findRoot(cwd);
  if (!root) throw Error('No NTH workspace. Run hit init.');
  const project = loadProject(root);
  const approval = readApproval(root, requestedChange);
  const change = requestedChange || (command !== 'approve' && approval?.change);
  const scope = command === 'approve' && scopes.length ? [...new Set(scopes)] :
    command === 'approve' && !requestedChange && approval?.change ? [] : approval?.scope || [];
  const state = inspect(project, scope);
  const { inputs, checks, dependencies, diagnostics } = state;
  const fingerprint = hash(JSON.stringify(inputs));
  const dir = stateDirectory(root, false);
  const planHash = readPlanHash(root, change);
  if (requestedChange && !planHash && command === 'approve') throw Error('Missing or unsafe plan for change ' + change + '.');
  const blocked = diagnostics.some(d => d.severity === 'error' || d.code === 'NTH300');
  const approved = Boolean(approval && !blocked && hash(JSON.stringify(approval.inputs)) === fingerprint);
  const planApproved = approved && (!change || (planHash && approval.change === change && approval.planHash === planHash));

  if (command === 'approve') {
    if (blocked) throw Error('Resolve validation errors and open selections before approving. Run hit check.');
    if (!checks.length) throw Error('Add at least one expect: statement before approving.');
    if (planApproved) {
      console.log('The workspace intent already has a current approval.');
      return 0;
    }
    stateDirectory(root, true);
    const record = { id: randomUUID(), inputs, dependencies, ...(scope.length && { scope }),
      ...(change && {change, planHash}), recordedAt: new Date().toISOString() };
    if (change) writeRecord(dir, 'approval-' + change + '.json', record);
    writeRecord(dir, 'intent-approval.json', record);
    console.log('Recorded approval for ' + (scope.length ? scope.join(', ') : 'the workspace intent') + ' (' + fingerprint.slice(0, 12) + ').');
    return 0;
  }

  const evidenceName = index => 'evidence-' + approval.id + '-' + index + '.json';
  if (command === 'evidence') {
    if (args[0] === '--tap') {
      if (args.length !== 2) throw Error('Usage: hit check --tap <report-file>');
      if (!planApproved) throw Error('Approve the current intent and plan before importing test results.');
      const report = path.resolve(cwd, args[1]);
      const source = fs.readFileSync(report, 'utf8');
      const plan = /^1\.\.([1-9]\d*)(?:[ \t]+#.*)?\r?$/m.exec(source);
      const topLevel = [...source.matchAll(/^(?:not ok|ok)\s+(\d+)(?:[ \t]|$)/gm)].map(item => Number(item[1]));
      if (!/^TAP version (?:13|14)\r?$/m.test(source) || !plan ||
          topLevel.length !== Number(plan[1]) || topLevel.some((number, index) => number !== index + 1) ||
          /^\s*Bail out!/im.test(source)) throw Error('Expected a complete TAP 13 or 14 report.');
      const verification = new Set(buildTrace(root, project).links.filter(link => link.kind === 'verifies').map(link => link.id));
      const results = new Map();
      const rank = { pass: 1, blocked: 2, fail: 3 };
      for (const line of source.split(/\r?\n/)) {
        const item = /^\s*(not ok|ok)\s+\d+\s+(?:-\s+)?(.+)$/.exec(line);
        const id = item && /\[nth:([^\]\s]+)\]/.exec(item[2])?.[1];
        if (!id) continue;
        const index = checks.findIndex(check => check.id === id);
        if (index < 0 || !verification.has(id)) throw Error('TAP result has no approved linked expectation: ' + id);
        const result = /#\s*(?:SKIP|TODO)\b/i.test(item[2]) ? 'blocked' : item[1] === 'not ok' ? 'fail' : 'pass';
        if (rank[result] > (rank[results.get(index)?.result] || 0)) {
          results.set(index, { result, note: 'TAP ' + relative(root, report) + ': ' + item[2],
            method: 'tap', recordedAt: new Date().toISOString() });
        }
      }
      if (!results.size) throw Error('No test result names contained [nth:<expectation-id>].');
      for (const [index, evidence] of results) writeRecord(dir, evidenceName(index + 1), evidence);
      console.log('Imported test evidence for ' + results.size + ' expectation(s).');
      return 0;
    }
    throw Error('Usage: hit check --tap <report-file>');
  }

  console.log(planApproved ? 'Approval: current' : approval ? 'Approval: stale' : 'Approval: pending');
  if (!planApproved) console.log('Next: ' + nextApprovalStep(diagnostics, checks, change, planHash));
  if (gate) return planApproved ? 0 : 1;
  if (summary) return blocked ? 1 : 0;
  if (blocked) console.log('Resolve validation errors and open selections. Run hit check.');
  if (approval && !approved) showChanges(approval.inputs, inputs);
  if (approval && approved && !planApproved) console.log('The approved plan changed or is missing.');
  if (!approval) {
    for (const [file, source] of inputs) console.log('\n' + file + '\n' + source.trim());
  }
  if (!checks.length) console.log('Add at least one expect: statement.');
  for (const [index, check] of checks.entries()) {
    const evidence = planApproved ? readRecord(path.join(dir, evidenceName(index + 1))) : undefined;
    const label = evidence ? '[' + (evidence.method === 'tap' ? 'test ' : 'reported ') + evidence.result + '] ' : '';
    console.log((index + 1) + '. ' + label + (check.id ? check.id + '  ' : '') + check.text + ' (' + check.file + ')');
    if (evidence) console.log('   ' + evidence.note);
  }
  return 0;
}

function readPlanHash(root, change) {
  if (!change) return undefined;
  const plan = path.join(root, 'nth/output/changes', change, 'plan.md');
  const stat = fs.lstatSync(plan, { throwIfNoEntry: false });
  if (!stat?.isFile() || fs.realpathSync(plan) !== path.join(fs.realpathSync(root), path.relative(root, plan))) return undefined;
  return hash(fs.readFileSync(plan));
}

function reviewResult(root, change, project = loadProject(root)) {
  const approval = readApproval(root, change);
  const state = inspect(project, approval?.scope);
  const planHash = readPlanHash(root, approval?.change || change);
  const blocked = state.diagnostics.some(item => item.severity === 'error' || item.code === 'NTH300');
  const before = new Map(approval?.inputs);
  const after = new Map(state.inputs);
  const changes = approval ? [...new Set([...before.keys(), ...after.keys()])]
    .filter(key => before.get(key) !== after.get(key))
    .map(key => ({ input: key, before: before.get(key) ?? null, after: after.get(key) ?? null })) : [];
  const planChanged = Boolean(approval?.change && approval.planHash !== planHash);
  const current = approval && !blocked && !changes.length && !planChanged;
  const directory = stateDirectory(root, false);
  return {
    approval: current ? 'current' : approval ? 'stale' : 'pending',
    change: approval?.change || change,
    scope: approval?.scope || [],
    planChanged, changes,
    ...(!current && { next: nextApprovalStep(state.diagnostics, state.checks, approval?.change || change, planHash) }),
    checks: state.checks.map((check, index) => ({ ...check, number: index + 1,
      evidence: current ? readRecord(path.join(directory, 'evidence-' + approval.id + '-' + (index + 1) + '.json')) ?? null : null })),
  };
}

module.exports = { reviewCommand, reviewResult };

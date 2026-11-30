'use strict';

const { relative } = require('./project');
const { intentContext } = require('./intent-graph');

function snapshotInputs(project) {
  return [...project.docs.values(), ...project.kits.values()]
    .map(({ file, source }) => [relative(project.root, file), source.replace(/^\uFEFF/, '').replace(/\r\n/g, '\n')])
    .sort(([a], [b]) => a.localeCompare(b, 'en'));
}

function approvalInputs(project, scope = []) {
  const { root } = project;
  let inputs = snapshotInputs(project);
  let owners;
  let diagnostics = project.diagnostics;
  if (scope.length) {
    if (!project.graph) throw Error('Scoped approval requires a V2 workspace.');
    const { graph } = project;
    owners = new Map();
    const knowledge = new Map();
    for (const target of scope) {
      if (!graph.nodes.has(target)) {
        diagnostics = [...diagnostics, { severity: 'error', message: 'Missing approved intention ' + target }];
        continue;
      }
      const context = intentContext(graph, target);
      for (const node of context.intentions) owners.set(node.id, node);
      for (const item of context.knowledge) knowledge.set(item.id, item);
    }
    const stable = (key, value) => /^(start|end|textStart|nameStart|nameEnd|parentRefs|file|line)$/.test(key) ? undefined : value;
    inputs = [
      ...[...owners.values()].map(node => [node.id, JSON.stringify(node, stable, 2)]),
      ...[...knowledge.values()].map(item => [item.id, JSON.stringify({
        id: item.id, label: item.label, documentation: item.documentation, file: relative(root, item.file),
      }, null, 2)]),
    ].sort(([a], [b]) => a.localeCompare(b));
    const files = new Set([...owners.values(), ...knowledge.values()].map(item => item.file));
    diagnostics = diagnostics.filter(item => !item.file || (files.has(item.file) &&
      (item.code !== 'NTH300' || [...owners.values()].some(node =>
        node.file === item.file && node.items.some(part => item.start >= part.start && item.start < part.end)))));
  }
  return { inputs, owners, diagnostics };
}

module.exports = { approvalInputs, snapshotInputs };

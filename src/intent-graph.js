'use strict';

const { createHash } = require('node:crypto');
const { references } = require('./language');
const { slug } = require('./kits');

const parentsByType = {
  goal: new Set(['goal']),
  problem: new Set(['goal', 'problem']),
  strategy: new Set(['problem', 'strategy']),
};

function createIntentGraph(docs, knowledge, diagnose) {
  const nodes = new Map();
  const expectations = new Map();
  const statements = new Map();
  const backlinks = new Map();

  function collect(items, doc, enclosing) {
    for (const item of items) {
      if (item.kind !== 'declaration') continue;
      const id = '@' + item.type + '.' + item.name;
      if (nodes.has(id)) {
        diagnose(doc.file, 'Duplicate intent reference ' + id + '.', item.nameStart, item.nameEnd, 'NTH205');
        continue;
      }
      const node = {
        id, name: item.name, type: item.type, file: doc.file, start: item.start, nameStart: item.nameStart,
        end: item.end, parentRefs: item.parentRefs, items: item.items.filter(child => child.kind !== 'declaration'),
        parents: [...new Set([...(enclosing ? [enclosing] : []), ...item.parents])], references: [],
      };
      nodes.set(id, node);
      collect(item.items, doc, id);
    }
  }
  for (const doc of docs.values()) collect(doc.ast.items, doc);

  function addBacklink(target, source, kind) {
    const incoming = backlinks.get(target) || [];
    if (!incoming.some(link => link.source === source && link.kind === kind)) incoming.push({ source, kind });
    backlinks.set(target, incoming);
  }
  function visitStatements(items, node, conditions = []) {
    for (const item of items) {
      if (item.text && item.kind !== 'comment') {
        for (const ref of references(item.text, item.textStart)) {
          node.references.push({ target: ref.value, start: ref.start, end: ref.end });
        }
      }
      if (item.kind === 'plain' || item.kind === 'modifier') {
        const explicit = /^\[([A-Za-z][\w-]*)\]\s+/.exec(item.text)?.[1];
        const fingerprint = createHash('sha256').update(JSON.stringify([
          item.label || item.kind, item.text, conditions,
        ])).digest('hex').slice(0, 16);
        const id = node.id + '#' + (explicit || fingerprint);
        if (explicit && statements.has(id)) {
          diagnose(node.file, 'Duplicate statement ID ' + id + '.', item.start, item.end, 'NTH205');
        }
        statements.set(id, { id, owner: node.id, file: node.file, start: item.start, kind: item.label || item.kind,
          text: item.text, conditions });
      }
      if (item.kind === 'modifier' && item.label === 'expect') {
        const tagged = /^\[([A-Za-z][\w-]*)\]\s+([\s\S]+)$/.exec(item.text);
        const name = tagged?.[1] || slug(item.text);
        const id = '@expect.' + node.name + '.' + name;
        if (expectations.has(id)) diagnose(node.file, 'Duplicate expectation reference ' + id + '.', item.start, item.end, 'NTH205');
        else expectations.set(id, { id, owner: node.id, file: node.file, start: item.start, text: tagged?.[2] || item.text, conditions });
      }
      if (item.kind === 'select') diagnose(node.file, 'Human selection required; alternatives are not approved.', item.start, item.end, 'NTH300', 'warning');
      if (item.items) visitStatements(item.items, node, item.kind === 'if' ?
        [...conditions, { condition: item.text, branch: 'if' }] : conditions);
      if (item.alternate) visitStatements(item.alternate, node, [...conditions, { condition: item.text, branch: 'else' }]);
    }
  }
  for (const node of nodes.values()) visitStatements(node.items, node);
  for (const node of nodes.values()) {
    for (const parent of node.parents) {
      const target = nodes.get(parent);
      if (!target || !parentsByType[node.type].has(target.type)) {
        diagnose(node.file, 'Invalid parent ' + parent + ' for ' + node.id + '.', node.start, node.nameStart, 'NTH205');
      } else addBacklink(parent, node.id, target.type === node.type ? 'decomposes' :
        node.type === 'problem' ? 'contributes_to' : 'addresses');
    }
    for (const ref of node.references) {
      if (nodes.has(ref.target) || expectations.has(ref.target) || knowledge.has(ref.target)) {
        addBacklink(ref.target, node.id, 'references');
      } else {
        diagnose(node.file, 'Unknown or ambiguous reference ' + ref.target + '.', ref.start, ref.end, 'NTH204');
      }
    }
  }

  const state = new Map();
  function visitParents(node) {
    if (state.get(node.id) === 'active') {
      diagnose(node.file, 'Cyclic intent parent relationship at ' + node.id + '.', node.start, node.nameStart, 'NTH205');
      return;
    }
    if (state.has(node.id)) return;
    state.set(node.id, 'active');
    for (const id of node.parents) if (nodes.has(id)) visitParents(nodes.get(id));
    state.set(node.id, 'done');
  }
  for (const node of nodes.values()) visitParents(node);
  return { nodes, statements, expectations, backlinks, knowledge };
}

function intentContext(graph, target) {
  const root = graph.nodes.get(target);
  if (!root) throw Error('Unknown intention ' + target + '.');
  const required = new Set([target]);
  const related = new Set();
  for (const id of required) {
    const node = graph.nodes.get(id);
    for (const parent of node.parents) if (graph.nodes.has(parent)) required.add(parent);
    for (const { target: ref } of node.references) {
      related.add(ref);
      if (graph.nodes.has(ref)) required.add(ref);
      const expectation = graph.expectations.get(ref);
      if (expectation) required.add(expectation.owner);
    }
  }
  return {
    target,
    intentions: [...required].map(id => graph.nodes.get(id)),
    constraints: [...graph.statements.values()].filter(item => item.kind === 'must' && required.has(item.owner)),
    expectations: [...graph.expectations.values()].filter(item => required.has(item.owner) || related.has(item.id)),
    knowledge: [...related].filter(id => graph.knowledge.has(id)).map(id => graph.knowledge.get(id)),
    references: [...related],
  };
}

module.exports = { createIntentGraph, intentContext };

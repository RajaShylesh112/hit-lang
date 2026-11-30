'use strict';

const { position, walk } = require('./language');
const { relative } = require('./project');

const idPattern = '[A-Za-z][A-Za-z0-9_-]*';
const expectationPattern = new RegExp('^\\[(' + idPattern + ')\\]\\s+(\\S[\\s\\S]*)$');
const annotationPattern = new RegExp('^\\s*(?://|#|--|;|/\\*|\\*|<!--)\\s*hit:(implements|verifies)\\s+(\\S+)');
const validId = new RegExp('^(?:' + idPattern + '|@expect\\.[A-Za-z_][\\w-]*\\.[A-Za-z0-9_-]+)$');

function expectation(text) {
  const match = expectationPattern.exec(text);
  return match ? { id: match[1], text: match[2] } : { text };
}

function annotation(line) {
  const match = annotationPattern.exec(line);
  if (!match) return undefined;
  const [, kind, id] = match;
  const start = match[0].length - id.length;
  return { kind, id, start, end: start + id.length, valid: validId.test(id) };
}

function traceDefinitions(project) {
  const definitions = [];
  const byId = new Map();
  if (project.graph) {
    for (const check of project.graph.expectations.values()) {
      const doc = project.docs.get(check.file);
      const definition = { id: check.id, text: check.text, file: relative(project.root, check.file),
        line: position(doc.source, check.start).line + 1 };
      definitions.push(definition);
      byId.set(definition.id, [definition]);
    }
    return { definitions, byId };
  }
  for (const doc of project.docs.values()) {
    walk(doc.ast.items, node => {
      if (node.kind !== 'modifier' || node.label !== 'expect') return;
      const check = expectation(node.text);
      if (!check.id) return;
      const entry = { ...check, file: relative(project.root, doc.file), line: position(doc.source, node.start).line + 1 };
      definitions.push(entry);
      const matches = byId.get(entry.id) || [];
      matches.push(entry);
      byId.set(entry.id, matches);
    });
  }
  return { definitions, byId };
}

module.exports = { annotation, expectation, traceDefinitions };

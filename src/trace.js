'use strict';

const { relative, loadProject } = require('./project');
const { workspaceSources } = require('./source-index');
const { annotation, expectation, traceDefinitions } = require('./trace-links');

function buildTrace(root, project = loadProject(root)) {
  const links = [];
  const issues = [];
  const { definitions, byId } = traceDefinitions(project);

  for (const [id, entries] of byId) {
    if (entries.length > 1) for (const { file, line } of entries) {
      issues.push({ file, line, message: 'Duplicate expectation ID ' + id + '.' });
    }
  }

  for (const { file, lines } of workspaceSources(root)) {
    const name = relative(root, file);
    for (const [index, line] of lines.entries()) {
      const match = annotation(line);
      if (!match) continue;
      const { kind, id, valid } = match;
      if (!valid || !byId.has(id)) {
        issues.push({ file: name, line: index + 1, message: 'Unknown expectation ID ' + id + '.' });
      } else {
        links.push({ id, kind, file: name, line: index + 1 });
      }
    }
  }
  return { definitions, links, issues };
}

function linkExpectations(project, expectations) {
  if (!expectations.length) return [];
  const { links } = buildTrace(project.root, project);
  const byId = new Map();
  for (const link of links) {
    const matching = byId.get(link.id) || [];
    matching.push(link);
    byId.set(link.id, matching);
  }
  return expectations.map(item => ({ ...item, links: byId.get(item.id) || [] }));
}

module.exports = { buildTrace, expectation, linkExpectations };

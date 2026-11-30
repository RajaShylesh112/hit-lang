'use strict';

const readline = require('node:readline');
const { loadProject, relative } = require('./project');
const { intentContext } = require('./intent-graph');
const { buildTrace, linkExpectations } = require('./trace');
const { reviewResult } = require('./review');

const target = (description, ...examples) => ({ type: 'string', description, examples });
const tools = [
  ['hit_query', 'Read an intention, its constraints, and its checks.',
    { target: target('Use an exact @goal.<name>, @problem.<name>, or @strategy.<name> ID from hit_status or hit_search.', '@strategy.save_link', '@problem.slow_search', '@goal.find_links'),
      budget: { type: 'integer', minimum: 1, description: 'Optional approximate token limit for the result.', examples: [2000] } }, ['target']],
  ['hit_check', 'List intent errors and open choices.'],
  ['hit_status', 'Read approval, checks, and all declared intent and kit target IDs.',
    { change: target('Optional plan name.', 'save-link') }],
  ['hit_knowledge', 'Read a knowledge kit entry.',
    { target: target('Use an exact @kit.<domain>.<TopicId> from hit_status or hit_search.', '@kit.storage.Local_storage') }, ['target']],
  ['hit_search', 'Find intentions, expectations, and kit entries.',
    { query: target('Optional keywords or ID.', 'save link') }],
].map(([name, description, properties = {}, required = []]) => ({
  name, description,
  inputSchema: { type: 'object', properties, required, additionalProperties: false },
  annotations: { readOnlyHint: true },
}));
const versions = new Set(['2024-11-05', '2025-03-26', '2025-06-18', '2025-11-25']);

function callTool(root, name, args = {}, parseCache) {
  const tool = tools.find(item => item.name === name);
  if (!tool) throw Error('Unknown tool ' + name + '.');
  if (!args || typeof args !== 'object' || Array.isArray(args) ||
      tool.inputSchema.required.some(key => !Object.hasOwn(args, key)) ||
      Object.entries(args).some(([key, value]) => {
        const field = tool.inputSchema.properties[key];
        return !field || (field.type === 'string' ? typeof value !== 'string' || !value.trim() :
          !Number.isSafeInteger(value) || value < 1);
      })) {
    throw Error('Invalid arguments for ' + name + '. See its tool schema for examples.');
  }
  const project = loadProject(root, { parseCache });
  const graph = project.graph;
  const diagnostics = project.diagnostics.map(item => ({ ...item, file: relative(root, item.file) }));
  if (name === 'hit_check') return diagnostics.concat(buildTrace(root, project).issues);
  if (!graph) throw Error('A V2 workspace is required.');
  const local = item => ({ ...item, file: relative(root, item.file) });
  const kits = [...graph.knowledge.values()].filter(item => item.id.startsWith('@kit.'));
  const declared = [...graph.nodes.values(), ...kits];
  const invalid = candidates => {
    const needle = (args.target || '').toLowerCase().replace(/^@/, '');
    const pieces = needle.split(/[._-]/).filter(Boolean).reverse();
    const ids = candidates.map(item => typeof item === 'string' ? item : item.id);
    const ranked = ids.map(id => [id, pieces.reduce((score, word, index) =>
      score + (id.toLowerCase().includes(word) ? Math.max(1, 8 - index) : 0), 0)])
      .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
    const suggestions = ranked.slice(0, 5).map(([id]) => id);
    const error = Error('Unknown target ' + args.target + '. Try hit_search.' +
      (suggestions.length ? ' Available or similar IDs: ' + suggestions.join(', ') : ''));
    error.suggestions = suggestions;
    throw error;
  };
  if (name === 'hit_status') {
    const targets = declared.map(item => item.id).sort();
    return { ...reviewResult(root, args.change, project), targets };
  }
  if (name === 'hit_search') {
    const words = args.query?.toLowerCase().split(/\\s+/) || [];
    return [...declared, ...graph.expectations.values()].filter(item => {
      const text = [item.id, item.text, item.label, item.documentation, ...(item.items || []).map(node => node.text)]
        .filter(Boolean).join(' ').toLowerCase();
      return words.every(word => text.includes(word));
    }).slice(0, 30).map(item => ({ id: item.id, file: relative(root, item.file) }));
  }
  if (name === 'hit_knowledge') {
    const entry = graph.knowledge.get(args.target);
    if (!entry) invalid(kits);
    return local(entry);
  }
  if (!graph.nodes.has(args.target)) invalid([...graph.nodes.values()]);
  const context = intentContext(graph, args.target);
  const result = {
    target: context.target, intentions: context.intentions.map(local), constraints: context.constraints.map(local),
    expectations: linkExpectations(project, context.expectations).map(local), knowledge: context.knowledge.map(local),
  };
  const estimate = Math.ceil(Buffer.byteLength(JSON.stringify(result)) / 4);
  if (args.budget && estimate > args.budget) {
    throw Error('The required intent and checks need approximately ' + estimate + ' tokens. Increase budget.');
  }
  return result;
}

async function serveMcp(root, version, input = process.stdin, output = process.stdout) {
  if (!root) throw Error('Start hit mcp in an HIT workspace.');
  const parseCache = new Map();
  const lines = readline.createInterface({ input, crlfDelay: Infinity });
  const send = message => output.write(JSON.stringify({ jsonrpc: '2.0', ...message }) + '\n');
  for await (const line of lines) {
    let request;
    try {
      request = JSON.parse(line);
    } catch {
      send({ id: null, error: { code: -32700, message: 'Parse error' } });
      continue;
    }
    if (!request || request.jsonrpc !== '2.0' || typeof request.method !== 'string') {
      send({ id: request?.id ?? null, error: { code: -32600, message: 'Invalid Request' } });
      continue;
    }
    if (!Object.hasOwn(request, 'id')) continue;
    const { id, method, params } = request;
    if (method === 'initialize') {
      const requested = params?.protocolVersion;
      send({ id, result: { protocolVersion: versions.has(requested) ? requested : '2025-11-25',
        capabilities: { tools: {} }, serverInfo: { name: 'hit', version } } });
    } else if (method === 'ping') send({ id, result: {} });
    else if (method === 'tools/list') send({ id, result: { tools } });
    else if (method === 'tools/call') {
      try {
        const result = callTool(root, params?.name, params?.arguments, parseCache);
        send({ id, result: { content: [{ type: 'text', text: JSON.stringify(result) }] } });
      } catch (error) {
        send({ id, result: { isError: true, content: [{ type: 'text', text: error.message }],
          ...(error.suggestions && { structuredContent: { suggestions: error.suggestions } }) } });
      }
    } else send({ id, error: { code: -32601, message: 'Method not found' } });
  }
  return 0;
}

module.exports = { serveMcp };

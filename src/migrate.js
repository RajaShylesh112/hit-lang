'use strict';

const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { parse, references, walk } = require('./language');
const { parseXML, topics } = require('./legacy-xml');
const { files, loadProject, relative, workspaceVersion } = require('./project');

function markdownKit(source) {
  const sections = topics(parseXML(source)).map(item => [
    '## ' + item.name.replace(/\s+/g, ' ') + ' {#' + item.id + '}',
    '### Description', item.description,
    ...(item.source.length ? ['### Sources', item.source.map(url => '- ' + url.replace(/\s+/g, ' ')).join('\n')] : []),
  ].join('\n\n'));
  return ['# Knowledge kit', ...sections].join('\n\n') + '\n';
}

function convertUsing(source) {
  while (true) {
    const parsed = parse(source, { version: 2, legacyUsing: true, legacyPriority: true, legacyConditional: true });
    if (parsed.diagnostics.length) return source;
    let target;
    walk(parsed.ast.items, item => {
      if (item.kind === 'using' || item.kind === 'if' || item.expression) target = item;
    });
    if (!target) {
      const retired = [];
      walk(parsed.ast.items, item => {
        if (item.kind === 'comment' || !item.text) return;
        retired.push(...references(item.text, item.textStart).filter(ref => /^@(?:code|test)\\./.test(ref.value)));
      });
      return retired.sort((a, b) => b.start - a.start).reduce((text, ref) =>
        text.slice(0, ref.start) + '"' + ref.value + '"' + text.slice(ref.end), source);
    }
    if (target.expression) {
      const priority = target.expression.kind === 'priority';
      if (target.expression.kind === 'invalid') throw Error('Resolve mixed operators before migration.');
      const short = /[:]/.test(source.slice(source.lastIndexOf('\n', target.start - 1) + 1, target.start));
      const value = target.expression.parts.join(priority ? ' over ' : ', then ');
      source = source.slice(0, target.start) + (priority && !short ? 'prefer: ' : short ? ' ' : '') +
        value + ';' + source.slice(target.end);
      continue;
    }
    if (target.kind === 'if') {
      const lead = source.slice(source.lastIndexOf('\n', target.start - 1) + 1, target.start).match(/^\s*/)[0];
      const statements = (items, condition) => items.map(item => {
        if (item.kind === 'plain' || item.kind === 'modifier') {
          const tag = /^\[([A-Za-z][\w-]*)\]\s+/.exec(item.text);
          const label = tag ? tag[0] : '';
          return (item.label ? item.label + ': ' : '') + label + 'When ' + condition + ', ' +
            item.text.slice(label.length) + ';';
        }
        return '// Applies when ' + condition.replace(/\s+/g, ' ') + '\n' + lead + source.slice(item.start, item.end);
      });
      const converted = [
        ...statements(target.items, target.text),
        ...statements(target.alternate || [], 'the following condition is false: ' + target.text),
      ].join('\n' + lead);
      source = source.slice(0, target.start) + converted + source.slice(target.end);
      continue;
    }
    const prefix = source.slice(source.lastIndexOf('\n', target.start - 1) + 1, target.start).match(/^\s*/)[0];
    const body = target.items.map(item => prefix + source.slice(item.start, item.end)).join('\n');
    source = source.slice(0, target.start) + '// Reference: ' + target.text.replace(/\s+/g, ' ') + '\n' + body + source.slice(target.end);
  }
}

function migrateV2(root, write) {
  const hit = path.join(root, 'hit');
  const intents = [path.join(hit, 'main.hit'), ...files(path.join(hit, 'intents'), f => f.endsWith('.hit'))];
  const kitFiles = files(path.join(hit, 'kits'), f => /\.(md|csv|xml)$/.test(f));
  const output = new Map();
  const xmlFiles = new Set(kitFiles.filter(file => file.endsWith('.xml')));
  for (const file of [...intents, ...kitFiles]) {
    if (fs.realpathSync(file) !== path.join(fs.realpathSync(root), path.relative(root, file))) {
      throw Error('Refusing symlinked migration file: ' + relative(root, file));
    }
    const source = fs.readFileSync(file, 'utf8');
    if (xmlFiles.has(file)) {
      const destination = file.replace(/\.xml$/, '.md');
      if (fs.existsSync(destination) && fs.readFileSync(destination, 'utf8') !== markdownKit(source)) {
        throw Error('Refusing to overwrite ' + relative(root, destination));
      }
      output.set(destination, markdownKit(source));
    } else if (!output.has(file)) {
      let next = source;
      if (file.endsWith('.hit')) {
        const parsed = parse(source, { version: 2, legacyUsing: true, legacyPriority: true, legacyConditional: true });
        if (parsed.diagnostics.length) throw Error('Fix syntax before migrating ' + relative(root, file));
        for (const entry of parsed.ast.items.filter(item => item.kind === 'import').reverse()) {
          if (!xmlFiles.has(path.resolve(path.dirname(file), entry.target))) continue;
          next = next.slice(0, entry.pathStart) + JSON.stringify(entry.target.replace(/\.xml$/, '.md')) + next.slice(entry.pathEnd);
        }
        next = convertUsing(next);
      }
      output.set(file, next);
    }
  }
  const changes = [...output].filter(([file, source]) => !fs.existsSync(file) || fs.readFileSync(file, 'utf8') !== source);
  if (!changes.length) { console.log('No legacy syntax or XML imports need conversion.'); return 0; }
  const checked = loadProject(root, { overrides: new Map(output) });
  const errors = checked.diagnostics.filter(item => item.severity === 'error');
  if (errors.length) throw Error('Migrated source requires attention:\n' + errors.map(item => item.message).join('\n'));
  for (const [file, content] of changes) {
    if (write) fs.writeFileSync(file, content);
    console.log(relative(root, file));
  }
  console.log(write ? 'Converted older syntax and XML references. Original XML kits remain on disk.' :
    'Preview only. Run hit init --migrate to apply the conversion.');
  return 0;
}

function migrate(root, args) {
  if (!root) throw Error('Open an HIT workspace to migrate.');
  if (args.length && (args.length !== 1 || args[0] !== '--write')) throw Error('Usage: hit migrate [--write]');
  if (workspaceVersion(root) === 2) return migrateV2(root, args.length > 0);
  const legacy = loadProject(root, {readLegacyKit: source => topics(parseXML(source))});
  if (legacy.diagnostics.some(diagnostic => diagnostic.severity === 'error')) {
    throw Error('Resolve V1 validation errors with hit check before migrating.');
  }
  const mappings = new Map();
  const goal = legacy.docs.get(path.join(legacy.plan, 'main.hit'))?.declaration;
  if (!goal) throw Error('The V1 workspace needs its root goal.');
  for (const file of [...legacy.docs.keys(), ...legacy.kits.keys()]) {
    const name = relative(legacy.plan, file);
    mappings.set(file, 'hit/' + (name === 'main.hit' || name.startsWith('kits/') ? name.replace(/\.xml$/, '.md') : 'intents/' + name));
  }
  const featureCounts = new Map();
  for (const doc of legacy.docs.values()) if (doc.declaration.type === 'feature') {
    const name = doc.declaration.name;
    featureCounts.set(name, (featureCounts.get(name) || 0) + 1);
  }
  const output = new Map();
  for (const doc of legacy.docs.values()) {
    const { declaration, source, file } = doc;
    const destination = mappings.get(file);
    const folder = relative(legacy.plan, file).split('/')[0];
    const changes = [];
    for (const item of doc.ast.items) if (item.kind === 'import') {
      const mapped = mappings.get(path.resolve(path.dirname(file), item.target));
      if (!mapped) throw Error('Could not migrate import ' + item.target);
      changes.push([item.pathStart, item.pathEnd, JSON.stringify(relative(path.dirname(destination), mapped))]);
    }
    if (declaration.type === 'flow') {
      changes.push([declaration.start, declaration.nameEnd,
        'problem ' + declaration.name + ' (@goal.' + goal.name + ')']);
    } else if (declaration.type === 'feature') {
      const name = featureCounts.get(declaration.name) > 1 ? folder + '-' + declaration.name : declaration.name;
      changes.push([declaration.start, declaration.nameEnd, 'strategy ' + name + ' (@problem.' + folder + ')']);
    }
    const content = changes.sort((a, b) => b[0] - a[0]).reduce(
      (text, [begin, end, replacement]) => text.slice(0, begin) + replacement + text.slice(end), source);
    output.set(destination, convertUsing(content));
  }
  for (const kit of legacy.kits.values()) {
    const destination = mappings.get(kit.file);
    if (output.has(destination)) throw Error('Multiple kits would migrate to ' + destination);
    output.set(destination, kit.kind === 'xml' ? markdownKit(kit.source) : kit.source);
  }

  const scratch = fs.mkdtempSync(path.join(os.tmpdir(), 'hit-migrate-'));
  try {
    for (const [name, content] of output) {
      const file = path.join(scratch, name);
      fs.mkdirSync(path.dirname(file), { recursive: true });
      fs.writeFileSync(file, content);
    }
    const checked = loadProject(scratch);
    const errors = checked.diagnostics.filter(item => item.severity === 'error');
    if (errors.length) throw Error('Migrated source requires attention:\n' + errors.map(item => item.message).join('\n'));
    if (args.length) {
      for (const name of output.keys()) {
        let directory = root;
        for (const part of name.split('/').slice(0, -1)) {
          directory = path.join(directory, part);
          const stat = fs.lstatSync(directory, { throwIfNoEntry: false });
          if (stat && !stat.isDirectory()) throw Error('Refusing unsafe directory ' + relative(root, directory));
        }
        const target = path.join(root, name);
        if (fs.lstatSync(target, { throwIfNoEntry: false })) throw Error('Refusing to overwrite ' + name);
      }
      const written = [];
      try {
        const names = [...output.keys()].filter(name => name !== 'hit/main.hit').concat('hit/main.hit');
        for (const name of names) {
          const target = path.join(root, name);
          fs.mkdirSync(path.dirname(target), { recursive: true });
          fs.copyFileSync(path.join(scratch, name), target, fs.constants.COPYFILE_EXCL);
          written.push(target);
        }
      } catch (error) {
        for (const file of written) fs.rmSync(file, { force: true });
        throw error;
      }
    }
    for (const [from, to] of mappings) console.log(relative(root, from) + ' -> ' + to);
    console.log(args.length ? 'Created validated V2 files. The original V1 files remain in place.' :
      'Preview only. Run hit init --migrate to create the validated V2 files.');
    return 0;
  } finally {
    fs.rmSync(scratch, { recursive: true, force: true });
  }
}

module.exports = { migrate };

'use strict';
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const {parse,walk,references}=require('./language');const {parseCSV,parseMarkdown,slug,alias}=require('./kits');
const { createIntentGraph, intentContext } = require('./intent-graph');
const hash=s=>crypto.createHash('sha256').update(s).digest('hex');
const relative=(root,p)=>path.relative(root,p).split(path.sep).join('/');
function inside(root,p){const r=path.relative(root,p);return r!==''&&!r.startsWith('..'+path.sep)&&r!=='..'&&!path.isAbsolute(r);}
function files(dir,filter=()=>true){if(!fs.existsSync(dir))return [];return fs.readdirSync(dir,{withFileTypes:true}).sort((a,b)=>a.name.localeCompare(b.name,'en')).flatMap(e=>{const p=path.join(dir,e.name);return e.isDirectory()?files(p,filter):e.isFile()&&filter(p)?[p]:[];});}
function findRoot(start=process.cwd()){let dir=path.resolve(start);if(fs.existsSync(dir)&&fs.statSync(dir).isFile())dir=path.dirname(dir);while(true){if(fs.existsSync(path.join(dir,'hit','main.hit'))||fs.existsSync(path.join(dir,'hit','plan')))return dir;const p=path.dirname(dir);if(p===dir)return null;dir=p;}}
function inferRoot(file){return findRoot(path.dirname(file));}
function workspaceVersion(root) {
  return root && fs.existsSync(path.join(root, 'hit/main.hit')) ? 2 : 1;
}
function syntaxOptions(file) {
  file = path.resolve(file);
  const root = inferRoot(file);
  if (root && workspaceVersion(root) === 1 && inside(path.join(root, 'hit/plan'), file)) return { version: 1 };
  return { version: 2 };
}
function loadProject(root,{overrides=new Map(),entry=null,parseCache,readLegacyKit}={}){
  root=path.resolve(root);const version=workspaceVersion(root);const plan=path.join(root,version===2?'hit':'hit/plan');const diagnostics=[],docs=new Map(),kits=new Map(),deps=new Map();
  const diag=(file,message,start=0,end=start+1,code='HIT200',severity='error')=>diagnostics.push({file,message,start,end,code,severity});
  const read=p=>overrides.has(p)?overrides.get(p):fs.readFileSync(p,'utf8');
  const secure=(p)=>{p=path.resolve(p);if(!inside(plan,p))throw Error('Import must stay within hit/plan.');if(overrides.has(p)&&!fs.existsSync(p))return p;const real=fs.realpathSync(p),base=fs.realpathSync(plan);if(!inside(base,real)||real!==path.join(base,path.relative(plan,p)))throw Error('Symlinked imports are not supported.');if(!fs.statSync(p).isFile())throw Error('Import is not a file.');return p;};
  function parents(p){if(version===2)return [];const r=relative(plan,p).split('/');if(r.length===2&&r[0]!=='kits')return [path.join(plan,'main.hit'),...(r[1]==='main.hit'?[]:[path.join(plan,r[0],'main.hit')])];return [];}
  function load(p){if(docs.has(p)||kits.has(p))return;let source;try{source=read(p);}catch(e){diag(p,'Cannot read: '+e.message);return;}
    const ext=path.extname(p);
    if (ext!=='.hit') {
      try {
        const readers = { '.csv': parseCSV, '.md': parseMarkdown, ...(readLegacyKit && { '.xml': readLegacyKit }) };
        if (!readLegacyKit && ext === '.xml') throw Error('V2 uses Markdown and CSV kits. Run hit init --migrate to convert older kits.');
        if (!Object.hasOwn(readers, ext)) throw Error('Unsupported kit extension: ' + ext);
        const data = readers[ext](source);
        kits.set(p,{file:p,alias:alias(p),kind:ext.slice(1),data,source});
      } catch(e) { diag(p,e.message,0,1,'HIT203'); }
      return;
    }
    const previous = parseCache?.get(p);
    const parsed = previous?.source === source && previous.version === version ? previous.parsed : parse(source,{version});
    if (parseCache && parsed !== previous?.parsed) parseCache.set(p, { source, version, parsed });
    const declaration=parsed.ast.items.find(i=>i.kind==='declaration');const doc={file:p,source,...parsed,declaration};docs.set(p,doc);deps.set(p,[]);
    for(const d of parsed.diagnostics)diagnostics.push({...d,file:p});
    if (version === 1 && parsed.diagnostics.length && !parse(source, { version: 2 }).diagnostics.length) {
      diagnostics.splice(diagnostics.length - parsed.diagnostics.length, parsed.diagnostics.length);
      diag(p, 'This workspace uses V1. Put V2 source in hit/main.hit or migrate your valid V1 project with hit init --migrate.',
        parsed.diagnostics[0].start, parsed.diagnostics[0].end, 'HIT206');
    }
    const parts=relative(plan,p).split('/'),filename=parts.at(-1);let type,name;
    if(version===1){
    if(parts.length===1&&filename==='main.hit')type='goal';else if(parts.length===2&&parts[0]!=='kits'){type=filename==='main.hit'?'flow':'feature';name=type==='flow'?parts[0]:path.basename(filename,'.hit');}else diag(p,'Use plan/main.hit or plan/<action>/<feature>.hit (kits are not intent files).',0,1,'HIT201');
    if(declaration&&(declaration.type!==type||(name&&declaration.name!==name)))diag(p,`Expected ${type||'valid'} ${name||'<name>'} for this path.`,declaration.start,declaration.nameEnd,'HIT201');
    }
    const add=(target,where)=>{try{const q=secure(target);if(!['.hit','.csv','.md','.xml'].includes(path.extname(q)))throw Error('Use a .hit, .csv or .md import. Existing .xml kit imports are also supported.');if(!deps.get(p).includes(q))deps.get(p).push(q);load(q);}catch(e){diag(p,e.message,where.start,where.end,'HIT202');}};
    for(const parent of parents(p))add(parent,declaration||{start:0,end:1});
    for(const item of parsed.ast.items.filter(x=>x.kind==='import')){if(path.isAbsolute(item.target)||/^[A-Za-z]:/.test(item.target))diag(p,'Imports must be relative paths.',item.pathStart,item.pathEnd,'HIT202');else add(path.resolve(path.dirname(p),item.target),item);}
  }
  if(!fs.existsSync(plan)){diag(plan,'HIT workspace not found. Run hit init.');return {root,plan,docs,kits,deps,diagnostics};}
  if(entry&&version===1){try{load(secure(path.resolve(entry)));}catch(e){diag(entry,e.message);}}else{const main=path.join(plan,'main.hit');if(!fs.existsSync(main)&&!overrides.has(main))diag(main,'Missing root goal: plan/main.hit.');const eligible = p => /\.(hit|csv)$/.test(p) || (readLegacyKit && p.endsWith('.xml')) ||
      (relative(plan,p).startsWith('kits/')&&path.extname(p)==='.md'&&path.basename(p).toLowerCase()!=='readme.md');
    const discovered = version === 2
      ? [main, ...files(path.join(plan, 'intents'), p => path.extname(p) === '.hit'), ...files(path.join(plan, 'kits'), p => eligible(p) && path.extname(p) !== '.xml')]
      : files(plan, eligible);
    const changed = [...overrides.keys()].filter(p => version === 1 || p === main ||
      (inside(path.join(plan, 'intents'), p) && path.extname(p) === '.hit') ||
      (inside(path.join(plan, 'kits'), p) && eligible(p) && path.extname(p) !== '.xml'));
    for(const p of new Set([...discovered, ...changed])){try{load(secure(p));}catch(e){diag(p,e.message);}}
  }
  const visiting=new Set(),visited=new Set();function cycle(p){if(visiting.has(p)){diag(p,'Cyclic intent import or inheritance.');return;}if(visited.has(p))return;visiting.add(p);for(const d of deps.get(p)||[])if(docs.has(d))cycle(d);visiting.delete(p);visited.add(p);}for(const p of docs.keys())cycle(p);
  if (parseCache && !entry) {
    for (const file of parseCache.keys()) if (inside(plan, file) && !docs.has(file)) parseCache.delete(file);
  }
  if (version === 2) {
    const knowledge = new Map();
    const duplicates = new Set();
    for (const item of candidates([...kits.values()])) {
      for (const id of [item.ref, '@kit.' + item.ref.slice(1)]) {
        if (knowledge.has(id)) duplicates.add(id);
        knowledge.set(id, { ...item, id });
      }
    }
    for (const id of duplicates) knowledge.delete(id);
    const graph = createIntentGraph(docs, knowledge, diag);
    for (const node of graph.nodes.values()) {
      const inputs = deps.get(node.file);
      for (const ref of [...node.parents, ...node.references.map(item => item.target)]) {
        const owner = graph.nodes.get(ref) || graph.expectations.get(ref) || graph.knowledge.get(ref);
        if (owner && owner.file !== node.file && !inputs.includes(owner.file)) inputs.push(owner.file);
      }
    }
    return { root, plan, version, docs, kits, deps, diagnostics, graph };
  }
  for(const doc of docs.values()){
    if(!doc.declaration)continue;const available=scopeKits({kits,deps},doc.file);
    const seen=new Set();for(const k of available){const key=(k.kind==='csv'?'csv':'knowledge')+':'+k.alias;if(seen.has(key))diag(doc.file,'Ambiguous kit alias: '+k.alias,0,1,'HIT204');seen.add(key);}
    walk([doc.declaration],n=>{if(n.kind==='select')diag(doc.file,'Human selection required; alternatives are not approved.',n.start,n.end,'HIT300','warning');if(n.text&&n.kind!=='comment')for(const ref of references(n.text,n.textStart)){if(!lookup(available,ref.value))diag(doc.file,`Unknown or ambiguous kit reference ${ref.value}.`,ref.start,ref.end,'HIT204');}});
  }
  return {root,plan,docs,kits,deps,diagnostics};
}
function closure(project,file){const result=[],seen=new Set();function visit(p){if(seen.has(p))return;seen.add(p);for(const d of project.deps.get(p)||[])visit(d);result.push(p);}visit(file);return result;}
function scopeKits(project,file){return closure(project,file).map(p=>project.kits.get(p)).filter(Boolean);}
function candidates(kits) {
  const knowledge = kits.filter(kit => kit.kind !== 'csv').flatMap(kit => kit.data);
  const describe = topic => topic.description + (topic.source.length ? '\nSources: ' + topic.source.join(', ') : '');
  const list = [];
  for (const kit of kits) {
    if (kit.kind === 'csv') {
      for (const column of kit.data) for (const value of column.values) {
        const id = slug(value);
        const normalized = id.toLowerCase();
        const matches = knowledge.filter(topic =>
          topic.id.toLowerCase() === normalized || slug(topic.name).toLowerCase() === normalized);
        list.push({ref: '@' + kit.alias + '.' + column.id + '.' + id, label: value,
          dimension: column.name, documentation: matches.map(describe).join('\n\n'), file: kit.file});
      }
    } else {
      for (const topic of kit.data) {
        list.push({ref: '@' + kit.alias + '.' + topic.id, label: topic.name,
          dimension: kit.kind === 'md' ? 'Markdown topic' : 'XML topic', documentation: describe(topic), file: kit.file});
      }
    }
  }
  return list;
}
function lookup(kits,ref){const r=candidates(kits).filter(x=>x.ref===ref);return r.length===1?r[0]:null;}
function context(project,file){
  if (project.graph) {
    const targets = [...project.graph.nodes.values()].filter(node => node.file === file);
    const slices = targets.map(node => intentContext(project.graph, node.id));
    const inputs = [...new Set(slices.flatMap(slice => [
      ...slice.intentions.map(node => node.file), ...slice.knowledge.map(item => item.file),
      ...slice.expectations.map(item => item.file),
    ]))].sort().map(p => ({ file: relative(project.root, p), sha256: hash((project.docs.get(p) || project.kits.get(p))?.source || '') }));
    return { schema: 'hit-context/2', target: relative(project.root, file), fingerprint: hash(JSON.stringify(inputs)), inputs, slices };
  }
  const all=closure(project,file),rel=p=>relative(project.root,p);const inputs=all.map(p=>{const d=project.docs.get(p)||project.kits.get(p);return {file:rel(p),sha256:hash(d?.source||'')};});
  const dev=path.join(project.root,'hit','dev');for(const p of [...files(path.join(dev,'standards')), ...files(path.join(dev,'compiler')),path.join(dev,'context.md'),path.join(dev,'config.yaml')])if(fs.existsSync(p)&&fs.statSync(p).isFile())inputs.push({file:rel(p),sha256:hash(fs.readFileSync(p))});
  inputs.sort((a,b)=>a.file.localeCompare(b.file,'en'));const scope=all.filter(p=>project.docs.has(p)).map(p=>({file:rel(p),ast:project.docs.get(p).ast,source:project.docs.get(p).source}));
  return {schema:'hit-context/0.1',target:rel(file),fingerprint:hash(JSON.stringify(inputs)),inputs,scope,kits:all.filter(p=>project.kits.has(p)).map(p=>({file:rel(p),kind:project.kits.get(p).kind,source:project.kits.get(p).source})),diagnostics:project.diagnostics.map(d=>({...d,file:rel(d.file)}))};
}
module.exports={loadProject,findRoot,inferRoot,workspaceVersion,syntaxOptions,files,scopeKits,candidates,lookup,context,hash,relative,inside};

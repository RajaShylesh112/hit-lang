'use strict';
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const {parse,walk,references}=require('./language');const {parseCSV,parseXML,topics,slug,alias}=require('./kits');
const hash=s=>crypto.createHash('sha256').update(s).digest('hex');
const relative=(root,p)=>path.relative(root,p).split(path.sep).join('/');
function inside(root,p){const r=path.relative(root,p);return r!==''&&!r.startsWith('..'+path.sep)&&r!=='..'&&!path.isAbsolute(r);}
function files(dir,filter=()=>true){if(!fs.existsSync(dir))return [];return fs.readdirSync(dir,{withFileTypes:true}).sort((a,b)=>a.name.localeCompare(b.name,'en')).flatMap(e=>{const p=path.join(dir,e.name);return e.isDirectory()?files(p,filter):e.isFile()&&filter(p)?[p]:[];});}
function findRoot(start=process.cwd()){let dir=path.resolve(start);if(fs.existsSync(dir)&&fs.statSync(dir).isFile())dir=path.dirname(dir);while(true){if(fs.existsSync(path.join(dir,'nth','plan')))return dir;const p=path.dirname(dir);if(p===dir)return null;dir=p;}}
function inferRoot(file){return findRoot(path.dirname(file));}
function loadProject(root,{overrides=new Map(),entry=null}={}){
  root=path.resolve(root);const plan=path.join(root,'nth','plan');const diagnostics=[],docs=new Map(),kits=new Map(),deps=new Map();
  const diag=(file,message,start=0,end=start+1,code='NTH200',severity='error')=>diagnostics.push({file,message,start,end,code,severity});
  const read=p=>overrides.has(p)?overrides.get(p):fs.readFileSync(p,'utf8');
  const secure=(p)=>{p=path.resolve(p);if(!inside(plan,p))throw Error('Import must stay within nth/plan.');if(overrides.has(p)&&!fs.existsSync(p))return p;const real=fs.realpathSync(p),base=fs.realpathSync(plan);if(!inside(base,real)||real!==path.join(base,path.relative(plan,p)))throw Error('Symlinked imports are not supported.');if(!fs.statSync(p).isFile())throw Error('Import is not a file.');return p;};
  function parents(p){const r=relative(plan,p).split('/');if(r.length===2&&r[0]!=='kits')return [path.join(plan,'main.nth'),...(r[1]==='main.nth'?[]:[path.join(plan,r[0],'main.nth')])];return [];}
  function load(p){if(docs.has(p)||kits.has(p))return;let source;try{source=read(p);}catch(e){diag(p,'Cannot read: '+e.message);return;}
    const ext=path.extname(p);if(ext!=='.nth'){try{const data=ext==='.csv'?parseCSV(source):topics(parseXML(source));kits.set(p,{file:p,alias:alias(p),kind:ext.slice(1),data,source});}catch(e){diag(p,e.message,0,1,'NTH203');}return;}
    const parsed=parse(source),declaration=parsed.ast.items.find(i=>i.kind==='declaration');const doc={file:p,source,...parsed,declaration};docs.set(p,doc);deps.set(p,[]);
    for(const d of parsed.diagnostics)diagnostics.push({...d,file:p});
    const parts=relative(plan,p).split('/'),filename=parts.at(-1);let type,name;
    if(parts.length===1&&filename==='main.nth')type='goal';else if(parts.length===2&&parts[0]!=='kits'){type=filename==='main.nth'?'flow':'feature';name=type==='flow'?parts[0]:path.basename(filename,'.nth');}else diag(p,'Use plan/main.nth or plan/<action>/<feature>.nth (kits are not intent files).',0,1,'NTH201');
    if(declaration&&(declaration.type!==type||(name&&declaration.name!==name)))diag(p,`Expected ${type||'valid'} ${name||'<name>'} for this path.`,declaration.start,declaration.nameEnd,'NTH201');
    const add=(target,where)=>{try{const q=secure(target);if(!['.nth','.csv','.xml'].includes(path.extname(q)))throw Error('Only .nth, .csv and .xml imports are supported.');if(!deps.get(p).includes(q))deps.get(p).push(q);load(q);}catch(e){diag(p,e.message,where.start,where.end,'NTH202');}};
    for(const parent of parents(p))add(parent,declaration||{start:0,end:1});
    for(const item of parsed.ast.items.filter(x=>x.kind==='import')){if(path.isAbsolute(item.target)||/^[A-Za-z]:/.test(item.target))diag(p,'Imports must be relative paths.',item.pathStart,item.pathEnd,'NTH202');else add(path.resolve(path.dirname(p),item.target),item);}
  }
  if(!fs.existsSync(plan)){diag(plan,'NTH workspace not found. Run nth init.');return {root,plan,docs,kits,deps,diagnostics};}
  if(entry){try{load(secure(path.resolve(entry)));}catch(e){diag(entry,e.message);}}else{const main=path.join(plan,'main.nth');if(!fs.existsSync(main)&&!overrides.has(main))diag(main,'Missing root goal: plan/main.nth.');for(const p of new Set([...files(plan,p=>/\.(nth|csv|xml)$/.test(p)),...overrides.keys()])){try{load(secure(p));}catch(e){diag(p,e.message);}}}
  const visiting=new Set(),visited=new Set();function cycle(p){if(visiting.has(p)){diag(p,'Cyclic intent import or inheritance.');return;}if(visited.has(p))return;visiting.add(p);for(const d of deps.get(p)||[])if(docs.has(d))cycle(d);visiting.delete(p);visited.add(p);}for(const p of docs.keys())cycle(p);
  for(const doc of docs.values()){
    if(!doc.declaration)continue;const available=scopeKits({kits,deps},doc.file);
    const seen=new Set();for(const k of available){const key=k.kind+':'+k.alias;if(seen.has(key))diag(doc.file,'Ambiguous kit alias: '+k.alias,0,1,'NTH204');seen.add(key);}
    walk([doc.declaration],n=>{if(n.kind==='select')diag(doc.file,'Human selection required; alternatives are not approved.',n.start,n.end,'NTH300','warning');if(n.text&&n.kind!=='comment')for(const ref of references(n.text,n.textStart)){if(!lookup(available,ref.value))diag(doc.file,`Unknown or ambiguous kit reference ${ref.value}.`,ref.start,ref.end,'NTH204');}});
  }
  return {root,plan,docs,kits,deps,diagnostics};
}
function closure(project,file){const result=[],seen=new Set();function visit(p){if(seen.has(p))return;seen.add(p);for(const d of project.deps.get(p)||[])visit(d);result.push(p);}visit(file);return result;}
function scopeKits(project,file){return closure(project,file).map(p=>project.kits.get(p)).filter(Boolean);}
function candidates(kits){const list=[];for(const k of kits){if(k.kind==='csv')for(const col of k.data)for(const v of col.values){const ref=`@${k.alias}.${col.id}.${slug(v)}`;const info=kits.filter(x=>x.kind==='xml').flatMap(x=>x.data).filter(x=>x.id.toLowerCase()===slug(v).toLowerCase()||slug(x.name).toLowerCase()===slug(v).toLowerCase());list.push({ref,label:v,dimension:col.name,documentation:info.map(x=>x.description+(x.source.length?'\nSources: '+x.source.join(', '):'')).join('\n\n'),file:k.file});}else for(const t of k.data)list.push({ref:`@${k.alias}.${t.id}`,label:t.name,dimension:'XML topic',documentation:t.description+(t.source.length?'\nSources: '+t.source.join(', '):''),file:k.file});}return list;}
function lookup(kits,ref){const r=candidates(kits).filter(x=>x.ref===ref);return r.length===1?r[0]:null;}
function context(project,file){const all=closure(project,file),rel=p=>relative(project.root,p);const inputs=all.map(p=>{const d=project.docs.get(p)||project.kits.get(p);return {file:rel(p),sha256:hash(d?.source||'')};});
  const dev=path.join(project.root,'nth','dev');for(const p of [...files(path.join(dev,'standards')), ...files(path.join(dev,'compiler')),path.join(dev,'context.md'),path.join(dev,'config.yaml')])if(fs.existsSync(p)&&fs.statSync(p).isFile())inputs.push({file:rel(p),sha256:hash(fs.readFileSync(p))});
  inputs.sort((a,b)=>a.file.localeCompare(b.file,'en'));const scope=all.filter(p=>project.docs.has(p)).map(p=>({file:rel(p),ast:project.docs.get(p).ast,source:project.docs.get(p).source}));
  return {schema:'nth-context/0.1',target:rel(file),fingerprint:hash(JSON.stringify(inputs)),inputs,scope,kits:all.filter(p=>project.kits.has(p)).map(p=>({file:rel(p),kind:project.kits.get(p).kind,source:project.kits.get(p).source})),diagnostics:project.diagnostics.map(d=>({...d,file:rel(d.file)}))};
}
module.exports={loadProject,findRoot,inferRoot,files,scopeKits,candidates,lookup,context,hash,relative,inside};

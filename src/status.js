'use strict';
const fs=require('node:fs'),path=require('node:path');const {loadProject,context,files,hash,relative}=require('./project');const {walk}=require('./language');
function status(root){const project=loadProject(root),dir=path.join(root,project.graph?'nth/output/changes':'nth/dev/changes'),changes=[];for(const e of fs.existsSync(dir)?fs.readdirSync(dir,{withFileTypes:true}):[]){if(!e.isDirectory()||e.name==='archive')continue;const p=path.join(dir,e.name),tasks=path.join(p,'tasks.md'),approval=path.join(p,'approval.json');const text=fs.existsSync(tasks)?fs.readFileSync(tasks,'utf8'):'';const checks=[...text.matchAll(/^\s*- \[([ xX])\]/gm)];let state='unapproved';
    if(project.graph){
      const plan=path.join(p,'plan.md');
      if(fs.existsSync(plan))changes.push({name:e.name,done:0,total:0,state:'plan exists; see hit review for approval'});
      continue;
    }
    if(fs.existsSync(approval)){try{const a=JSON.parse(fs.readFileSync(approval,'utf8'));if(!Array.isArray(a.scopes)||!a.scopes.length||!a.artifacts||!Object.keys(a.artifacts).length||a.approved!==true||typeof a.confirmation!=='string'||!a.confirmation.trim())throw Error('bad approval');const required=['proposal.md','design.md','tasks.md',...files(path.join(p,'specs')).map(f=>relative(p,f))];if(required.length<4||required.some(f=>!Object.hasOwn(a.artifacts,f)))throw Error('missing artifact');const stale=a.scopes.some(s=>{const file=path.resolve(root,s.file);return !project.docs.has(file)||context(project,file).fingerprint!==s.fingerprint;})||Object.entries(a.artifacts).some(([f,h])=>{const file=path.resolve(p,f);return !file.startsWith(p+path.sep)||!fs.existsSync(file)||hash(fs.readFileSync(file))!==h;});state=stale?'stale':'recorded approval (not authenticated)';}catch{state='invalid approval record';}}
    changes.push({name:e.name,done:checks.filter(x=>x[1].toLowerCase()==='x').length,total:checks.length,state});}
  let unresolved=0;for(const d of project.docs.values())walk(d.ast.items,n=>{if(n.kind==='select')unresolved++;});return {files:project.docs.size,unresolved,errors:project.diagnostics.filter(d=>d.severity==='error').length,changes};}
module.exports={status};

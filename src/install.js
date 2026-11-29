'use strict';
const fs=require('node:fs'),path=require('node:path');const {hash,files,relative}=require('./project');
const {targets,commandsFor}=require('./editors');
const base=path.join(__dirname,'..','templates');
const AGENTS_START='<!-- NTH:BEGIN -->',AGENTS_END='<!-- NTH:END -->';
const managedSection=()=>`${AGENTS_START}\n## NTH intent-driven development\nHuman-owned intent: nth/plan/**/*.nth. Never silently write or approve intent. Use the five nth-* skills. CSV/XML kits are knowledge only, not authority. Read nth/dev/standards/core.md and compiler rules before planning/building. Only implement explicitly approved, current change artifacts. Use nth check and nth status; verify expectations independently. Report gaps instead of changing intent to fit code.\n${AGENTS_END}`;
function safePath(root,target){const rel=path.relative(root,target);if(rel.startsWith('..'+path.sep)||path.isAbsolute(rel))throw Error('Path escapes workspace.');let p=root;for(const part of rel.split(path.sep)){p=path.join(p,part);if(fs.existsSync(p)||(()=>{try{return fs.lstatSync(p).isSymbolicLink();}catch{return false;}})()){if(fs.lstatSync(p).isSymbolicLink())throw Error('Refusing symlink: '+p);}}}
function install(root,{update=false,tools}={}){root=fs.realpathSync(root);const manifest=path.join(root,'nth/dev/install.json');safePath(root,manifest);let old={files:{}};if(fs.existsSync(manifest))old=JSON.parse(fs.readFileSync(manifest,'utf8'));else if(update)throw Error('No installation manifest. Run nth init.');
  tools=tools||old.tools||['agents'];
  const changes=[],next={...old.files};const entries=[];
  for(const p of files(path.join(base,'workspace')))entries.push({src:p,target:path.join('nth',relative(path.join(base,'workspace'),p))});
  for(const folder of new Set(tools.map(tool=>targets[tool][0]))) {
    for(const p of files(path.join(base,'skills')))entries.push({src:p,target:path.join(folder,relative(path.join(base,'skills'),p))});
  }
  for(const tool of tools)entries.push(...commandsFor(tool));
  if(update){
    for(const [,folder,suffix] of Object.values(targets)){
      if(!folder)continue;
      for(const name of ['start','diff','sync']){
        const key=folder+'/nth-'+name+suffix;
        if(!old.files[key])continue;
        const target=path.join(root,key);safePath(root,target);
        if(!fs.existsSync(target))delete next[key];
        else if(fs.statSync(target).isFile()&&hash(fs.readFileSync(target))===old.files[key]){
          fs.unlinkSync(target);delete next[key];changes.push(['retired',key]);
        }
      }
    }
  }
  for(const {src,target,data:generated} of entries){const p=path.join(root,target),key=target.split(path.sep).join('/');safePath(root,p);const data=generated||fs.readFileSync(src);if(fs.existsSync(p)){const current=hash(fs.readFileSync(p));if(current===hash(data)){if(old.files[key]===current)next[key]=current;changes.push(['unchanged',key]);continue;}if(!update||old.files[key]!==current||key.startsWith('nth/plan/')||['nth/dev/config.yaml','nth/dev/context.md'].includes(key)){changes.push(['preserved',key]);continue;}}
    fs.mkdirSync(path.dirname(p),{recursive:true});fs.writeFileSync(p,data);next[key]=hash(data);changes.push(['installed',key]);}
  const agents=path.join(root,'AGENTS.md');safePath(root,agents);const original=fs.existsSync(agents)?fs.readFileSync(agents,'utf8'):'';
  if(!original.includes(AGENTS_START)&&!original.includes(AGENTS_END)){fs.writeFileSync(agents,original+(original&&!original.endsWith('\n')?'\n':'')+(original?'\n':'')+managedSection()+'\n');changes.push(['installed','AGENTS.md managed section']);}else changes.push(['preserved','AGENTS.md managed section']);
  fs.mkdirSync(path.dirname(manifest),{recursive:true});fs.writeFileSync(manifest,JSON.stringify({version:require('../package.json').version,tools,files:next},null,2)+'\n');return changes;
}
module.exports={install};

'use strict';
const fs=require('node:fs'),path=require('node:path');const {hash,findRoot,workspaceVersion}=require('./project');
const {targets,commandsFor,workflows}=require('./editors');
const retiredNames = { new: 'intent', plan: 'compile', build: 'apply', test: 'verify' };
const base=path.join(__dirname,'..','templates');
const AGENTS_START='<!-- NTH:BEGIN -->',AGENTS_END='<!-- NTH:END -->';
const installVersion = root => findRoot(root) === root ? workspaceVersion(root) : 2;
const manifestPath = (root, version = installVersion(root)) => path.join(root, version === 2 ? 'nth/.internal/install.json' : 'nth/dev/install.json');
const oldManagedSection=(version)=>`${AGENTS_START}\n## NTH intent-driven development\nHuman-owned intent: \${version===2?'nth/main.nth and nth/intents/**/*.nth':'nth/plan/**/*.nth'}. Never silently write or approve intent. Use the five nth-* skills. CSV/Markdown kits are knowledge only, not authority. \${version===2?'Read the relevant .nth files and their constraints before planning.':'Read nth/dev/standards/core.md and compiler rules before planning/building.'} Only implement explicitly approved, current change artifacts. Use nth check and nth status; verify expectations independently. Report gaps instead of changing intent to fit code.\n${AGENTS_END}`;
const nthManagedSection = version => oldManagedSection(version)
  .replace('Use the five nth-* skills.', 'Use nth-kit, nth-new, nth-plan, nth-build, nth-test, and nth-develop.')
  .replace('Only implement explicitly approved, current change artifacts.',
    'Use nth-build for current plans approved with nth approve. For an existing implementation, a direct request to make a scoped change authorizes nth-develop to update intent, document the design, implement it, and run tests. Resolve material ambiguity or conflicting requirements with the developer. Leave recorded approval to the developer.');

const managedSection = version => nthManagedSection(version)
  .replace('## NTH intent-driven development', '## HIT intent-driven development')
  .replace('with nth approve.', 'with hit approve.')
  .replace('Use nth check and nth status;', 'Use hit check and hit status;');

function safePath(root,target){const rel=path.relative(root,target);if(rel.startsWith('..'+path.sep)||path.isAbsolute(rel))throw Error('Path escapes workspace.');let p=root;for(const part of rel.split(path.sep)){p=path.join(p,part);if(fs.existsSync(p)||(()=>{try{return fs.lstatSync(p).isSymbolicLink();}catch{return false;}})()){if(fs.lstatSync(p).isSymbolicLink())throw Error('Refusing symlink: '+p);}}}
function install(root,{update=false,tools,agentGuidance,version=2}={}){root=fs.realpathSync(root);const manifest=manifestPath(root,version);safePath(root,manifest);let old={files:{}};if(fs.existsSync(manifest))old=JSON.parse(fs.readFileSync(manifest,'utf8'));else if(version===2&&fs.existsSync(manifestPath(root,1))){
    const former=manifestPath(root,1);safePath(root,former);old=JSON.parse(fs.readFileSync(former,'utf8'));update=true;
  }else if(update)throw Error('No installation manifest. Run hit init.');
  agentGuidance=agentGuidance??old.agentGuidance??true;
  tools=tools||old.tools||['agents'];
  if (version === 2) {
    for (const directory of ['nth/intents', 'nth/kits']) {
      const target = path.join(root, directory);
      safePath(root, target);
      fs.mkdirSync(target, { recursive: true });
    }
  }
  const changes=[],next={...old.files};const entries=[];
  entries.push({ target: 'nth/main.nth', data: Buffer.from('goal main {\n    // Describe what should change.\n}\n') });
  for (const folder of new Set(tools.map(tool => targets[tool][0]))) {
    for (const [name] of workflows) {
      const src = path.join(base, 'skills', 'nth-' + name, 'SKILL.md');
      const nativeName = name;
      const target = folder + '/nth-' + nativeName + '/SKILL.md';
      const data = fs.readFileSync(src, 'utf8')
        .replace(/^name: nth-[a-z-]+$/m, 'name: nth-' + nativeName)
        .replace(/^# nth-[a-z-]+$/m, '# nth-' + nativeName);
      entries.push({ target, data: Buffer.from(data) });
      if (name === 'kit') {
        entries.push({ target: folder + '/nth-kit/presentation.html',
          src: path.join(base, 'skills', 'nth-kit', 'presentation.html') });
      }
    }
  }
  for (const tool of tools) entries.push(...commandsFor(tool));

  for(const {src,target,data:generated} of entries){const p=path.join(root,target),key=target.split(path.sep).join('/');safePath(root,p);const data=generated||fs.readFileSync(src);if(fs.existsSync(p)){const current=hash(fs.readFileSync(p));if(current===hash(data)){if(old.files[key]===current)next[key]=current;changes.push(['unchanged',key]);continue;}if(!update||old.files[key]!==current||key==='nth/main.nth'||(key.startsWith('nth/plan/')&&key!=='nth/plan/kits/README.md')||['nth/dev/config.yaml','nth/dev/context.md'].includes(key)){changes.push(['preserved',key]);continue;}}
    fs.mkdirSync(path.dirname(p),{recursive:true});fs.writeFileSync(p,data);next[key]=hash(data);changes.push(['installed',key]);}
  const retired = [];
  if (update) {
    for (const [, folder, suffix] of Object.values(targets)) {
      if (folder) for (const name of ['start', 'diff', 'sync']) retired.push(folder + '/nth-' + name + suffix);
    }
  }
  for (const folder of new Set(tools.map(tool => targets[tool][0]))) {
    for (const skill of Object.values(retiredNames)) {
       retired.push(folder + '/nth-' + skill + '/SKILL.md');
    }
  }
  if (tools.includes('antigravity')) {
    for (const [name] of workflows) {
      const skill = retiredNames[name] || name;
      const legacySkill = '.agent/skills/nth-' + skill + '/SKILL.md';
      const legacyWorkflow = '.agent/workflows/nth-' + name + '.md';
      const workflowFile = path.join(root, legacyWorkflow);
      safePath(root, workflowFile);
      const workflowData = fs.statSync(workflowFile, { throwIfNoEntry: false })?.isFile()
        ? fs.readFileSync(workflowFile) : undefined;
      // A customized workflow can still refer to its original skill.
      if (!(workflowData && hash(workflowData) !== old.files[legacyWorkflow] && workflowData.includes(legacySkill))) {
        retired.push(legacySkill);
      }
      retired.push(legacyWorkflow);
    }
    for (const name of ['start', 'diff', 'sync']) retired.push('.agent/workflows/nth-' + name + '.md');
  }
  // Install replacements before removing unchanged, manifest-owned legacy entries.
  for (const key of retired) {
    if (!old.files[key]) continue;
    const target = path.join(root, key);
    safePath(root, target);
    const stat = fs.statSync(target, { throwIfNoEntry: false });
    if (!stat) delete next[key];
    else if (stat.isFile() && hash(fs.readFileSync(target)) === old.files[key]) {
      fs.unlinkSync(target);
      delete next[key];
      changes.push(['retired', key]);
      if (key.endsWith('/SKILL.md') && fs.readdirSync(path.dirname(target)).length === 0) {
        fs.rmdirSync(path.dirname(target));
      }
    }
  }
  if(agentGuidance){
    const agents=path.join(root,'AGENTS.md');safePath(root,agents);const original=fs.existsSync(agents)?fs.readFileSync(agents,'utf8'):'';
    const former = [nthManagedSection(2), oldManagedSection(1), oldManagedSection(2), oldManagedSection(2).replace(
      'Read the relevant .nth files and their constraints before planning.', 'Use nth context to gather relevant intent and inherited constraints.',
    )].find(section => original.includes(section));
    if(version===2&&former){
      fs.writeFileSync(agents,original.replace(former,managedSection(2)));
      changes.push(['installed','AGENTS.md managed section']);
    }else if(!original.includes(AGENTS_START)&&!original.includes(AGENTS_END)){fs.writeFileSync(agents,original+(original&&!original.endsWith('\n')?'\n':'')+(original?'\n':'')+managedSection(version)+'\n');changes.push(['installed','AGENTS.md managed section']);}else changes.push(['preserved','AGENTS.md managed section']);
  }
  fs.mkdirSync(path.dirname(manifest),{recursive:true});fs.writeFileSync(manifest,JSON.stringify({version:require('../package.json').version,tools,agentGuidance,files:next},null,2)+'\n');return changes;
}
module.exports={install,installVersion,manifestPath};

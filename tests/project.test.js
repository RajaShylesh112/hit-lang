'use strict';
const test=require('node:test'),a=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os'),path=require('node:path');const {install}=require('../src/install');const {loadProject,scopeKits,candidates,context,hash}=require('../src/project');const {status}=require('../src/status');
function fixture(t){const root=fs.mkdtempSync(path.join(os.tmpdir(),'nth-conformance-'));t.after(()=>fs.rmSync(root,{recursive:true,force:true}));const put=(p,text)=>{p=path.join(root,p);fs.mkdirSync(path.dirname(p),{recursive:true});fs.writeFileSync(p,text);return p;};const goal=put('nth/plan/main.nth','#include "kits/web.csv"\n#include "kits/web.md"\ngoal main { must: Preserve privacy; }');put('nth/plan/kits/web.csv','Rendering,Layout\nSSR,Grid\nCSR,Sidebar\n');put('nth/plan/kits/web.md','# Web\n\n## Server rendering {#SSR}\n\n### Description\n\nRender on server.');const flow=put('nth/plan/read/main.nth','flow read { Read a page; }');const feature=put('nth/plan/read/display.nth','feature display { Use @web.Rendering.SSR; }');return {root,put,goal,flow,feature};}
test('installer preserves code, existing AGENTS instructions, customized files',t=>{const root=fs.mkdtempSync(path.join(os.tmpdir(),'nth-init-'));t.after(()=>fs.rmSync(root,{recursive:true,force:true}));fs.writeFileSync(path.join(root,'AGENTS.md'),'# Existing instructions\n');fs.writeFileSync(path.join(root,'app.js'),'console.log("keep");\n');install(root);const file=path.join(root,'nth/main.nth');fs.writeFileSync(file,'goal main { My idea; }');install(root);install(root,{update:true});a.equal(fs.readFileSync(file,'utf8'),'goal main { My idea; }');a.match(fs.readFileSync(path.join(root,'AGENTS.md'),'utf8'),/^# Existing instructions/);a.equal(fs.readFileSync(path.join(root,'AGENTS.md'),'utf8').match(/NTH:BEGIN/g).length,1);a.deepEqual(fs.readdirSync(path.join(root,'nth')).sort(),['.internal','intents','kits','main.nth']);a.equal(fs.readdirSync(path.join(root,'.agents/skills')).length,5);a.equal(fs.readFileSync(path.join(root,'app.js'),'utf8'),'console.log("keep");\n');});
test('scope includes parents and kits, not siblings',t=>{const {root,put,feature}=fixture(t);put('nth/plan/read/other.nth','feature other { Another; }');const r=loadProject(root,{entry:feature});a.deepEqual(r.diagnostics,[]);a.equal(r.docs.size,3);const c=context(r,feature);a.equal(c.scope.length,3);a.equal(c.kits.length,2);const items=candidates(scopeKits(r,feature));a.match(items.find(x=>x.ref==='@web.Rendering.SSR').documentation,/Render on server/);a.equal(items.find(x=>x.ref==='@web.SSR').label,'Server rendering');});
test('filesystem path types and names',t=>{const {root,put,feature}=fixture(t);put('nth/plan/read/display.nth','feature wrong {}');a.ok(loadProject(root,{entry:feature}).diagnostics.some(d=>d.code==='NTH201'));});
test('missing, invalid and escaping imports rejected',t=>{const {root,put,feature}=fixture(t);put('nth/plan/read/display.nth','#include "../../dev/config.yaml"\n#include "missing.xml"\nfeature display {}');const r=loadProject(root,{entry:feature});a.equal(r.diagnostics.filter(d=>d.code==='NTH202').length,2);});
test('cycle in explicit imports or parent inheritance',t=>{const {root,put,feature}=fixture(t);put('nth/plan/read/main.nth','#include "display.nth"\nflow read {}');a.ok(loadProject(root,{entry:feature}).diagnostics.some(d=>/Cyclic/.test(d.message)));});
test('unknown reference, choice warning and unsaved overrides',t=>{const {root,feature}=fixture(t);const r=loadProject(root,{entry:feature,overrides:new Map([[feature,'feature display { Use @web.Rendering.Unknown; select { A; B; } }']])});a.ok(r.diagnostics.some(d=>d.code==='NTH204'));a.ok(r.diagnostics.some(d=>d.code==='NTH300'&&d.severity==='warning'));});
test('fingerprint changes when inherited goal or relevant kit changes',t=>{const {root,put,feature}=fixture(t);const fingerprint=()=>context(loadProject(root,{entry:feature}),feature).fingerprint;const old=fingerprint();put('nth/plan/kits/web.csv','Rendering,Layout\nSSR,Grid\nISR,Sidebar\n');a.notEqual(fingerprint(),old);const second=fingerprint();put('nth/plan/main.nth','goal main { must: Preserve privacy; }');a.notEqual(fingerprint(),second);});
test('status tracks checkboxes and stale approval',t=>{const {root,put,feature}=fixture(t);const folder='nth/dev/changes/test/';const artifacts={};for(const [name,text] of Object.entries({'proposal.md':'proposal','design.md':'design','specs/display/spec.md':'spec','tasks.md':'- [x] Done\n- [ ] Todo\n'})){put(folder+name,text);artifacts[name]=hash(text);}put(folder+'approval.json',JSON.stringify({approved:true,confirmation:'Example approval fixture, not real approval',scopes:[{file:'nth/plan/read/display.nth',fingerprint:context(loadProject(root,{entry:feature}),feature).fingerprint}],artifacts}));let r=status(root).changes[0];a.equal(r.done,1);a.equal(r.total,2);a.match(r.state,/recorded approval/);put('nth/plan/read/display.nth','feature display { New idea; }');a.equal(status(root).changes[0].state,'stale');});
test('no symlinked imported kit', {skip:process.platform==='win32'},t=>{const {root,put,feature}=fixture(t);fs.symlinkSync(path.join(root,'nth/plan/kits/web.csv'),path.join(root,'nth/plan/kits/alias.csv'));put('nth/plan/read/display.nth','#include "../kits/alias.csv"\nfeature display {}');a.ok(loadProject(root,{entry:feature}).diagnostics.some(d=>/Symlinked/.test(d.message)));});

test('installer creates intent and kit folders and provides the HTML presentation template', t=>{
  const root=fs.mkdtempSync(path.join(os.tmpdir(),'nth-presentation-'));
  t.after(()=>fs.rmSync(root,{recursive:true,force:true}));
  install(root);
  for (const folder of ['nth/intents', 'nth/kits']) {
    a.equal(fs.statSync(path.join(root, folder)).isDirectory(), true);
  }
  const kit = path.join(root, 'nth/kits/storage.md');
  const draft = path.join(root, 'nth/intents/retrieval.nth');
  fs.writeFileSync(kit, '## Local storage\nA browser API.\n');
  fs.writeFileSync(draft, 'problem retrieval: Finding titles takes too long;\n');
  install(root, {update:true});
  a.equal(fs.readFileSync(kit, 'utf8'), '## Local storage\nA browser API.\n');
  a.equal(fs.readFileSync(draft, 'utf8'), 'problem retrieval: Finding titles takes too long;\n');
  a.deepEqual(loadProject(root).diagnostics, []);
  a.equal(fs.existsSync(path.join(root,'nth/output')),false);
  const html=fs.readFileSync(path.join(root,'.agents/skills/nth-kit/presentation.html'),'utf8');
  const data=html.match(/<script id="kit-data" type="application\/json">([\s\S]+?)<\/script>/)[1];
  a.equal(JSON.parse(data).pages.length,8);
  a.match(html,/prefers-reduced-motion/);
});

test('complete display example resolves its kits with one human selection pending',()=>{
  const root=path.resolve(__dirname,'../examples/display');
  const feature=path.join(root,'nth','plan','browse','display.nth');
  const project=loadProject(root,{entry:feature});
  a.deepEqual(project.diagnostics.map(d=>[d.code,d.severity]),[['NTH300','warning']]);
  a.equal(project.docs.size,3);
  a.equal(project.kits.size,2);
  a.match(candidates(scopeKits(project,feature)).find(item=>item.ref==='@display.Finish.Matte').documentation,/scatters reflected light/);
});

test('cleanup retires only fingerprinted NTH skills and commands', t=>{
  const {pruneLegacy}=require('../src/legacy');
  const scratch=fs.mkdtempSync(path.join(os.tmpdir(),'nth-legacy-cleanup-'));
  t.after(()=>fs.rmSync(scratch,{recursive:true,force:true}));
  const project=path.join(scratch,'project');
  const home=path.join(scratch,'home');
  const source=fs.readFileSync(path.join(__dirname,'fixtures','legacy-nth-plan.md'),'utf8').replaceAll('\r\n','\n');
  const description=source.match(/^description: (.+)$/m)[1];
  const body=source.replace(/^---\n[\s\S]*?\n---\n/,'').trim();
  const command='---\ndescription: '+JSON.stringify(description)+'\n---\n\n'+body+'\n';
  function put(root,relative,content){
    const file=path.join(root,relative);
    fs.mkdirSync(path.dirname(file),{recursive:true});
    fs.writeFileSync(file,content);
    return file;
  }
  const copy=put(project,'.agent/workflows/nth-plan.md',command);
  const global=put(home,'.gemini/config/skills/nth-plan/SKILL.md',source.replaceAll('\n','\r\n'));
  const custom=put(project,'.agents/skills/nth-plan/SKILL.md',source+'\nCustomized\n');
  const unrelated=put(home,'.agents/skills/custom/SKILL.md','Custom skill');
  const changes=pruneLegacy(project,home);
  a.equal(changes.filter(([action])=>action==='retired').length,2);
  a.equal(fs.existsSync(copy),false);
  a.equal(fs.existsSync(global),false);
  a.match(fs.readFileSync(custom,'utf8'),/Customized/);
  a.equal(fs.readFileSync(unrelated,'utf8'),'Custom skill');
});

test('skill reset moves both custom NTH workflows and old skills into backups', t=>{
  const {resetSkills}=require('../src/legacy');
  const scratch=fs.mkdtempSync(path.join(os.tmpdir(),'nth-reset-'));
  t.after(()=>fs.rmSync(scratch,{recursive:true,force:true}));
  const project=path.join(scratch,'project'),home=path.join(scratch,'profile');
  function put(base, relative, content){
    const file=path.join(base,relative);
    fs.mkdirSync(path.dirname(file),{recursive:true});
    fs.writeFileSync(file,content);
    return file;
  }
  const skill=put(project,'.agents/skills/nth-kit/SKILL.md','Customized kit');
  const command=put(project,'.agent/workflows/nth-review.md','Old slash command');
  const global=put(home,'.gemini/config/skills/nth-plan/SKILL.md','Retired skill');
  const other=put(home,'.agents/skills/other/SKILL.md','Unrelated');
  const intent=put(project,'nth/plan/main.nth','goal main {}');
  const backups=resetSkills(project,home);
  a.equal(backups.length,3);
  a.deepEqual(backups.map(file=>fs.readFileSync(fs.statSync(file).isDirectory()?path.join(file,'SKILL.md'):file,'utf8')).sort(),
    ['Customized kit','Old slash command','Retired skill']);
  for(const removed of [skill,command,global])a.equal(fs.existsSync(removed),false);
  a.equal(fs.readFileSync(intent,'utf8'),'goal main {}');
  a.equal(fs.readFileSync(other,'utf8'),'Unrelated');
  a.deepEqual(resetSkills(project,home),[]);
});

test('permanent cleanup removes the native Antigravity plugin and its registration', t => {
  const temp = fs.mkdtempSync(path.join(os.tmpdir(), 'nth-native-cleanup-'));
  t.after(() => fs.rmSync(temp, { recursive: true, force: true }));
  const home = path.join(temp, 'profile');
  const root = path.join(temp, 'project');
  const workspacePlugin = path.join(root, '.agents/plugins/nth');
  const config = path.join(home, '.gemini/config');
  const profilePlugin = path.join(config, 'plugins/nth');
  for (const folder of [workspacePlugin, profilePlugin]) {
    fs.mkdirSync(folder, { recursive: true });
    fs.writeFileSync(path.join(folder, 'plugin.json'), '{"name":"nth"}');
  }
  const registration = path.join(config, 'import_manifest.json');
  fs.writeFileSync(registration, JSON.stringify({ imports: [{ name: 'nth' }, { name: 'another-plugin' }] }));
  require('../src/legacy').resetSkills(root, home, { permanent: true });
  a.equal(fs.existsSync(workspacePlugin), false);
  a.equal(fs.existsSync(profilePlugin), false);
  a.deepEqual(JSON.parse(fs.readFileSync(registration, 'utf8')).imports, [{ name: 'another-plugin' }]);
});

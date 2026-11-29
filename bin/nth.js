#!/usr/bin/env node
'use strict';
const fs=require('node:fs'),path=require('node:path');const {parse,format,position,highlightTokens}=require('../src/language');const {loadProject,findRoot,context,files,relative}=require('../src/project');const {install}=require('../src/install');const {status}=require('../src/status');const {pruneLegacy}=require('../src/legacy');const {setup,uninstall}=require('../src/setup');const version=require('../package.json').version;
const {selectTools}=require('../src/editors');
const HELP=`NTH ${version} — Think freely. Compile deliberately.\n\nUsage: nth <command>\n  setup [--tools <list>]  Set up editor integrations and optionally install the VS Code extension\n  setup --clean-skills    Back up and remove existing NTH skills and commands\n  uninstall --yes [--skills-only]  Remove NTH tools and editor entries\n  init [--tools <list>]   Install a workspace in the current directory\n  update [--prune-legacy] Update managed files; optionally retire old NTH skills\n  check [file]            Validate syntax, scope, imports and kit references\n  check --context <file>  Emit structured context for an AI agent\n  check --ast <file>      Emit deterministic AST and diagnostics\n  check --tokens <file>   List contextual syntax tokens and source locations\n  status                  Show choices, errors and active changes\n  fmt [--check] [file]    Format structural syntax only\n  --version               Print version\n\nAI workflows: $nth-kit, $nth-intent, $nth-compile, $nth-apply, $nth-verify\n`;
function diagnostic(d){let loc={line:0,character:0};try{loc=position(fs.readFileSync(d.file,'utf8'),d.start);}catch{}console.error(`${path.relative(process.cwd(),d.file)||d.file}:${loc.line+1}:${loc.character+1} ${d.severity} ${d.code}: ${d.message}`);}
function main(args){const [cmd,...rest]=args;if(!cmd||['-h','--help','help'].includes(cmd)){console.log(HELP);return 0;}if(['--version','-v'].includes(cmd)){console.log(version);return 0;}
  if(cmd==='uninstall')return uninstall(rest);
  if(cmd==='setup')return setup(rest,root=>{
    const previous=process.cwd();
    try{process.chdir(root);return main(['check']);}finally{process.chdir(previous);}
  });
  if(['init','update'].includes(cmd)){const prune=cmd==='update'&&rest.length===1&&rest[0]==='--prune-legacy';const tools=cmd==='init'&&rest.length===2&&rest[0]==='--tools'?selectTools(rest[1]):undefined;if(rest.length&&!prune&&!tools)throw Error('Unexpected argument.');const root=cmd==='init'?process.cwd():findRoot();if(!root)throw Error('Workspace not found.');if(prune){
    const installed=path.join(root,'nth/dev/install.json');
    if(!fs.existsSync(installed))throw Error('Run nth init before retiring legacy skills.');
    JSON.parse(fs.readFileSync(installed,'utf8'));
  }const retired=prune?pruneLegacy(root):[];for(const [action,file] of [...retired,...install(root,{update:cmd==='update',tools})])console.log(`${action.padEnd(10)} ${file}`);return 0;}
  const root=findRoot();if(cmd==='check'){
    if(rest[0]==='--tokens'){
      if(rest.length!==2)throw Error('Usage: nth check --tokens <file>');
      const file=path.resolve(rest[1]),source=fs.readFileSync(file,'utf8'),parsed=parse(source);
      for(const token of highlightTokens(source)){
        const loc=position(source,token.start);
        console.log(`${loc.line+1}:${loc.character+1} ${token.type} ${JSON.stringify(source.slice(token.start,token.end))}`);
      }
      parsed.diagnostics.forEach(d=>diagnostic({...d,file}));
      return parsed.diagnostics.length?1:0;
    }
    if(rest[0]==='--ast'){if(rest.length!==2)throw Error('Usage: nth check --ast <file>');const p=path.resolve(rest[1]);const r=parse(fs.readFileSync(p,'utf8'));console.log(JSON.stringify(r,null,2));return r.diagnostics.length?1:0;}
    if(!root)throw Error('No workspace. Use nth init or nth check --ast <file>.');
    if(rest[0]==='--context'){if(rest.length!==2)throw Error('Usage: nth check --context <file>');const p=path.resolve(rest[1]);const r=loadProject(root,{entry:p});if(!r.docs.has(p)){r.diagnostics.forEach(diagnostic);return 1;}console.log(JSON.stringify(context(r,p),null,2));return r.diagnostics.some(d=>d.severity==='error')?1:0;}
    if(rest.length>1||rest[0]?.startsWith('-'))throw Error('Usage: nth check [file]');const r=loadProject(root,rest[0]?{entry:path.resolve(rest[0])}:{});r.diagnostics.forEach(diagnostic);const count=r.diagnostics.filter(d=>d.severity==='error').length;console.log(`${r.docs.size} intent files, ${r.kits.size} kits, ${count} errors. Semantic verification requires an agent.`);return count?1:0;
  }
  if(cmd==='status'){if(!root)throw Error('Workspace not found.');if(rest.length)throw Error('Unexpected argument.');const r=status(root);console.log(`${r.files} intent files | ${r.unresolved} unresolved select blocks | ${r.errors} structural errors`);for(const c of r.changes)console.log(`${c.name}: ${c.done}/${c.total} tasks; ${c.state}`);if(!r.changes.length)console.log('No active changes.');return r.errors?1:0;}
  if(cmd==='fmt'){const check=rest.includes('--check'),names=rest.filter(x=>x!=='--check');if(names.length>1||names[0]?.startsWith('-'))throw Error('Usage: nth fmt [--check] [file]');if(!names.length&&!root)throw Error('Workspace not found.');const targets=names.length?[path.resolve(names[0])]:files(path.join(root,'nth/plan'),p=>p.endsWith('.nth'));let fail=false;for(const p of targets){if(path.extname(p)!=='.nth'||fs.lstatSync(p).isSymbolicLink())throw Error('Only regular .nth files may be formatted.');const old=fs.readFileSync(p,'utf8'),r=format(old);if(r.diagnostics.length){r.diagnostics.forEach(d=>diagnostic({...d,file:p}));fail=true;continue;}if(r.text!==old){console.log(`${check?'needs format':'formatted'} ${p}`);if(check)fail=true;else fs.writeFileSync(p,r.text);}}return fail?1:0;}
  throw Error('Unknown command '+cmd+'; see nth --help.');}
Promise.resolve().then(()=>main(process.argv.slice(2))).then(code=>{process.exitCode=code;}).catch(e=>{console.error('NTH: '+e.message);process.exitCode=1;});

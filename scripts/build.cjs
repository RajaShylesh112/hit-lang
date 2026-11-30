'use strict';
const fs=require('node:fs'),path=require('node:path');const root=path.resolve(__dirname,'..'),ext=path.join(root,'extensions/vscode');
fs.mkdirSync(path.join(ext,'core'),{recursive:true});for(const f of ['index.js','language.js','kits.js','project.js','source-index.js','intent-graph.js','trace-links.js'])fs.copyFileSync(path.join(root,'src',f),path.join(ext,'core',f));
for (const f of ['LICENSE','LICENSE-PENDING.md']) { const src=path.join(root,f), dest=path.join(ext,f); if(fs.existsSync(src)) fs.copyFileSync(src,dest); else if(fs.existsSync(dest)) fs.unlinkSync(dest); }console.log('Shared compiler copied byte-for-byte into VS Code extension.');

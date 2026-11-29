'use strict';
const vscode=require('vscode'),path=require('node:path');
const core=require('./core'); // build copies exact CLI library, not a second parser
const selector={language:'nth',scheme:'file'};
function activate(ctx){
  const legend=new vscode.SemanticTokensLegend(['keyword','macro','type','operator','enumMember','string','comment','nthPunctuation','nthEscape']);
  ctx.subscriptions.push(vscode.languages.registerDocumentSemanticTokensProvider(selector,{
    provideDocumentSemanticTokens(doc){
      const builder=new vscode.SemanticTokensBuilder(legend);
      for(const {start,end,type} of core.highlightTokens(doc.getText())){
        const first=doc.positionAt(start),last=doc.positionAt(end);
        for(let line=first.line;line<=last.line;line++){
          const left=line===first.line?first.character:0;
          const right=line===last.line?last.character:doc.lineAt(line).text.length;
          if(right>left) builder.push(new vscode.Range(new vscode.Position(line,left),new vscode.Position(line,right)),type);
        }
      }
      return builder.build();
    }
  },legend));
  if(vscode.workspace.isTrusted) activateWorkspaceFeatures(ctx);
  else ctx.subscriptions.push(vscode.workspace.onDidGrantWorkspaceTrust(()=>activateWorkspaceFeatures(ctx)));
}
function activateWorkspaceFeatures(ctx){
  const diagnostics=vscode.languages.createDiagnosticCollection('nth');ctx.subscriptions.push(diagnostics);
  const range=(doc,start,end)=>new vscode.Range(doc.positionAt(start),doc.positionAt(Math.max(start,end)));
  const ast=doc=>core.parse(doc.getText());

  function project(doc){const root=core.inferRoot(doc.uri.fsPath);if(!root)return null;const overrides=new Map(vscode.workspace.textDocuments.filter(d=>d.uri.scheme==='file'&&core.inside(path.join(root,'nth','plan'),d.uri.fsPath)&&/\.(nth|csv|xml)$/.test(d.uri.fsPath)).map(d=>[path.resolve(d.uri.fsPath),d.getText()]));overrides.set(path.resolve(doc.uri.fsPath),doc.getText());return core.loadProject(root,{entry:doc.uri.fsPath,overrides});}
  function refresh(doc){if(doc.languageId!=='nth'||doc.uri.scheme!=='file')return;try{const p=project(doc);const ds=p?p.diagnostics.filter(d=>path.resolve(d.file)===path.resolve(doc.uri.fsPath)):ast(doc).diagnostics;
    diagnostics.set(doc.uri,ds.map(d=>{const v=new vscode.Diagnostic(range(doc,d.start,d.end),d.message,d.severity==='warning'?vscode.DiagnosticSeverity.Warning:vscode.DiagnosticSeverity.Error);v.code=d.code;v.source='nth';return v;}));}catch(e){const d=new vscode.Diagnostic(range(doc,0,0),String(e.message),vscode.DiagnosticSeverity.Error);d.source='nth';diagnostics.set(doc.uri,[d]);}}
  let timer;function schedule(){clearTimeout(timer);timer=setTimeout(()=>vscode.workspace.textDocuments.forEach(refresh),180);}
  const watcher=vscode.workspace.createFileSystemWatcher('**/nth/plan/**/*.{nth,csv,xml}');ctx.subscriptions.push(watcher,watcher.onDidChange(schedule),watcher.onDidCreate(schedule),watcher.onDidDelete(schedule),vscode.workspace.onDidOpenTextDocument(refresh),vscode.workspace.onDidChangeTextDocument(schedule),vscode.workspace.onDidCloseTextDocument(doc=>{diagnostics.delete(doc.uri);schedule();}),{dispose(){clearTimeout(timer);}});vscode.workspace.textDocuments.forEach(refresh);
  function kitItems(doc){const p=project(doc);return p?core.candidates(core.scopeKits(p,path.resolve(doc.uri.fsPath))):[];}
  ctx.subscriptions.push(vscode.languages.registerCompletionItemProvider(selector,{
    provideCompletionItems(doc,pos){const prefix=doc.lineAt(pos.line).text.slice(0,pos.character);const match=prefix.match(/(?:^|[^\w@])(@[\w.-]*)$/);if(match){const typed=match[1];return kitItems(doc).filter(k=>k.ref.toLowerCase().startsWith(typed.toLowerCase())).map(k=>{const c=new vscode.CompletionItem(k.ref,vscode.CompletionItemKind.Value);c.detail=`${k.dimension}: ${k.label}`;c.documentation=k.documentation;c.range=new vscode.Range(pos.translate(0,-typed.length),pos);c.insertText=k.ref;return c;});}
      const before=doc.getText().slice(0,doc.offsetAt(pos));const atStart=/(?:^|[;{}])\s*[A-Za-z_]*$/u.test(before.replace(/\/\/[^\n]*/g,''));if(!atStart)return [];
      return core.KEYWORDS.map(word=>{const c=new vscode.CompletionItem(word,vscode.CompletionItemKind.Keyword);if(core.MODIFIERS.includes(word))c.insertText=word+': ';else if(core.TYPES.includes(word))c.insertText=new vscode.SnippetString(word+' ${1:name} {\n\t$0\n}');else if(['if','using'].includes(word))c.insertText=new vscode.SnippetString(word+' (${1:description}) {\n\t$0\n}');else c.insertText=new vscode.SnippetString(word+' {\n\t$0\n}');return c;});
    }},'@','.'),
    vscode.languages.registerHoverProvider(selector,{provideHover(doc,pos){const offset=doc.offsetAt(pos);const r=ast(doc);let found;core.walk(r.ast.items,n=>{if(n.text&&n.kind!=='comment')for(const ref of core.references(n.text,n.textStart))if(offset>=ref.start&&offset<ref.end)found=ref;});if(!found)return;const k=kitItems(doc).find(x=>x.ref===found.value);if(!k)return;const md=new vscode.MarkdownString();md.appendText(`${k.label} — ${k.dimension}\n\n${k.documentation||'CSV picker value. No matching XML explanation imported.'}`);md.isTrusted=false;return new vscode.Hover(md,range(doc,found.start,found.end));}}),
    vscode.languages.registerDocumentFormattingEditProvider(selector,{provideDocumentFormattingEdits(doc){const r=core.format(doc.getText());return r.diagnostics.length||r.text===doc.getText()?[]:[vscode.TextEdit.replace(range(doc,0,doc.getText().length),r.text)];}}),
    vscode.languages.registerDocumentSymbolProvider(selector,{provideDocumentSymbols(doc){const r=ast(doc);return r.ast.items.filter(n=>n.kind==='declaration').map(n=>new vscode.DocumentSymbol(n.name,n.type,vscode.SymbolKind.Module,range(doc,n.start,n.end),range(doc,n.nameStart,n.nameEnd)));}}),
    vscode.languages.registerFoldingRangeProvider(selector,{provideFoldingRanges(doc){const ranges=[];core.walk(ast(doc).ast.items,n=>{if(n.items){const a=doc.positionAt(n.start).line,b=doc.positionAt(n.end).line;if(b>a)ranges.push(new vscode.FoldingRange(a,b));}});return ranges;}}),
    vscode.languages.registerDefinitionProvider(selector,{provideDefinition(doc,pos){const offset=doc.offsetAt(pos);const r=ast(doc),p=project(doc);if(!p)return;const item=r.ast.items.find(n=>n.kind==='import'&&offset>=n.pathStart&&offset<n.pathEnd);if(item){const target=path.resolve(path.dirname(doc.uri.fsPath),item.target);if(p.docs.has(target)||p.kits.has(target))return new vscode.Location(vscode.Uri.file(target),new vscode.Position(0,0));}let ref;core.walk(r.ast.items,n=>{if(n.text&&n.kind!=='comment')for(const x of core.references(n.text,n.textStart))if(offset>=x.start&&offset<x.end)ref=x;});if(ref){const k=kitItems(doc).find(x=>x.ref===ref.value);if(k)return new vscode.Location(vscode.Uri.file(k.file),new vscode.Position(0,0));}}}));
}
module.exports={activate,deactivate(){}};

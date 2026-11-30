'use strict';
const test=require('node:test'),a=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),Module=require('node:module');
const ext=process.env.HIT_TEST_EXTENSION||path.resolve(__dirname,'../extensions/vscode');
const core=require('../src');
const sourcePath=path.resolve(__dirname,'../examples/notes/hit/plan/remember/storage.hit');
class Position{constructor(line,character){this.line=line;this.character=character;}translate(l,c){return new Position(this.line+l,this.character+c);}}
class Range{constructor(start,end){this.start=start;this.end=end;}}
const noop=()=>({dispose(){}});
function doc(text,file=sourcePath){const lines=text.split('\n');return {languageId:'hit',uri:{scheme:'file',fsPath:file},getText:()=>text,lineAt:i=>({text:lines[i]}),positionAt:i=>{const p=core.position(text,i);return new Position(p.line,p.character);},offsetAt:p=>lines.slice(0,p.line).reduce((s,l)=>s+l.length+1,0)+p.character};}
test('extension shares compiler and valid contribution manifest',()=>{for(const f of ['language.js','kits.js','project.js','index.js','trace-links.js'])a.deepEqual(fs.readFileSync(path.join(ext,'core',f)),fs.readFileSync(path.join(__dirname,'../src',f)));const pkg=require(path.join(ext,'package.json'));a.equal(pkg.contributes.languages[0].id,'hit');a.deepEqual(pkg.contributes.languages[0].extensions,['.hit']);for(const item of [...pkg.contributes.languages.map(x=>x.configuration),...pkg.contributes.grammars.map(x=>x.path),...pkg.contributes.snippets.map(x=>x.path)])a.ok(fs.existsSync(path.join(ext,item)));});
test('extension provider integration with mock VS Code API',()=>{const providers={},source=fs.readFileSync(sourcePath,'utf8'),d=doc(source),sets=[];const disposables=[];const register=name=>(sel,p)=>{providers[name==='definition'&&!sel.language?'traceDefinition':name]=p;return noop();};
  const v={commands:{registerCommand:(id,fn)=>{providers[id]=fn;return noop();}},Range,Position,SemanticTokensLegend:class{},SemanticTokensBuilder:class{
    constructor(){this.items=[];} push(range,type){this.items.push({range,type});} build(){return this.items;}
  },Diagnostic:class{constructor(range,message,severity){Object.assign(this,{range,message,severity});}},DiagnosticSeverity:{Warning:1,Error:0},CompletionItem:class{constructor(label,kind){Object.assign(this,{label,kind});}},CompletionItemKind:{Value:1,Keyword:2},SnippetString:class{constructor(value){this.value=value;}},MarkdownString:class{appendText(s){this.text=s;}},Hover:class{constructor(contents,range){Object.assign(this,{contents,range});}},TextEdit:{replace:(range,newText)=>({range,newText})},DocumentSymbol:class{constructor(name,detail,kind,range,selectionRange){Object.assign(this,{name,detail,kind,range,selectionRange});}},SymbolKind:{Module:1},FoldingRange:class{constructor(start,end){Object.assign(this,{start,end});}},Location:class{constructor(uri,range){Object.assign(this,{uri,range});}},Uri:{file:fsPath=>({fsPath,scheme:'file'})},languages:{registerDocumentSemanticTokensProvider:register('semantic'),createDiagnosticCollection:()=>({set:(uri,ds)=>sets.push(ds),delete(){},dispose(){}}),registerCompletionItemProvider:register('completion'),registerHoverProvider:register('hover'),registerReferenceProvider:register('references'),registerDocumentFormattingEditProvider:register('format'),registerDocumentSymbolProvider:register('symbols'),registerFoldingRangeProvider:register('fold'),registerDefinitionProvider:register('definition')},workspace:{isTrusted:true,textDocuments:[d],createFileSystemWatcher:()=>({onDidChange:noop,onDidCreate:noop,onDidDelete:noop,dispose(){}}),onDidOpenTextDocument:fn=>{providers.open=fn;return noop();},onDidChangeTextDocument:noop,onDidCloseTextDocument:noop}};
  const original=Module._load;let e;try{Module._load=function(name,...args){return name==='vscode'?v:original.call(this,name,...args);};e=require(path.join(ext,'extension.js'));e.activate({subscriptions:disposables});}finally{Module._load=original;}
  a.equal(typeof providers['hit.resolveSelection'],'function');
  a.ok(providers.semantic.provideDocumentSemanticTokens(d).some(item=>item.type==='keyword'));
  a.deepEqual(sets[0],[]);providers.open(doc('feature storage { broken }'));a.equal(sets.at(-1)[0].source,'hit');
  const offset=source.indexOf('@notes.Storage.Local_storage')+3;const pos=d.positionAt(offset);a.match(providers.hover.provideHover(d,pos).contents.text,/Browser key-value storage/);a.ok(providers.definition.provideDefinition(d,pos).uri.fsPath.endsWith('notes.csv'));
  const completionDoc=doc('feature storage {\n    Use @notes.Storage.\n}');v.workspace.textDocuments=[completionDoc];const items=providers.completion.provideCompletionItems(completionDoc,new Position(1,'    Use @notes.Storage.'.length));a.ok(items.some(i=>i.label==='@notes.Storage.Local_storage'));
  v.workspace.textDocuments=[d];a.equal(providers.symbols.provideDocumentSymbols(d)[0].name,'storage');a.ok(providers.fold.provideFoldingRanges(d).length);a.equal(providers.format.provideDocumentFormattingEdits(doc('feature storage{ Use local storage; }'))[0].newText,'feature storage {\n    Use local storage;\n}\n');
  const keyDoc=doc('feature storage {\n    mu\n}');a.ok(providers.completion.provideCompletionItems(keyDoc,new Position(1,6)).some(x=>x.label==='must'));
  const annotated=doc('feature storage {\n    expect: [saved-links] A saved link appears after reload;\n}');
  v.workspace.textDocuments=[annotated];
  const code=doc('// hit:verifies saved-links',path.resolve(sourcePath,'../../../../save.test.js'));code.languageId='javascript';
  const jump=providers.traceDefinition.provideDefinition(code,new Position(0,20));
  a.equal(jump.uri.fsPath,sourcePath);a.equal(jump.range.line,1);
  const standalone = doc('problem retrieval: Saved titles are hard to find;\nstrategy search (@problem.retrieval) { must: Preserve offline access; }', path.resolve(sourcePath,'../../../../draft.hit'));
  providers.open(standalone);
  a.deepEqual(sets.at(-1), []);
  a.ok(providers.semantic.provideDocumentSemanticTokens(standalone).filter(item=>item.type==='keyword').length >= 3);
  const main=path.resolve(sourcePath,'../../main.hit');const md=doc(fs.readFileSync(main,'utf8'),main);const importPos=md.positionAt(md.getText().indexOf('kits/notes.csv')+3);a.ok(providers.definition.provideDefinition(md,importPos).uri.fsPath.endsWith('notes.csv'));disposables.forEach(x=>x.dispose?.());
});

test('restricted mode registers highlighting before workspace analysis',()=>{
  const providers=[];
  let grant;
  const stub={
    SemanticTokensLegend:class{},
    languages:{registerDocumentSemanticTokensProvider:()=>{providers.push('syntax');return noop();}},
    workspace:{isTrusted:false,onDidGrantWorkspaceTrust:fn=>{grant=fn;return noop();}}
  };
  const original=Module._load;
  const file=path.join(ext,'extension.js');
  const cached=require.cache[file];
  delete require.cache[file];
  try{
    Module._load=function(name,...args){return name==='vscode'?stub:original.call(this,name,...args);};
    require(file).activate({subscriptions:[]});
    a.deepEqual(providers,['syntax']);
    a.equal(typeof grant,'function');
  }finally{
    Module._load=original;
    delete require.cache[file];
    if(cached)require.cache[file]=cached;
  }
});

test('TextMate highlights V2 declarations with bodies, parents, and inline prose', () => {
  const grammar = JSON.parse(fs.readFileSync(path.join(ext, 'syntaxes/hit.tmLanguage.json'), 'utf8'));
  const declaration = new RegExp(grammar.repository.declaration.match);
  for (const [source, keyword, name] of [
    ['goal reading {', 'goal', 'reading'],
    ['    problem retrieval: Saved titles are hard to find;', 'problem', 'retrieval'],
    ['strategy search (@problem.retrieval) {', 'strategy', 'search'],
  ]) {
    a.deepEqual(declaration.exec(source)?.slice(1), [keyword, name]);
  }
  a.equal(declaration.test('strategy search quickly;'), false);
});

'use strict';
const vscode=require('vscode'),path=require('node:path');
const core=require('./core'); // build copies exact CLI library, not a second parser
const {annotation,traceDefinitions}=require('./core/trace-links');
const {intentContext}=require('./core/intent-graph');
const selector={language:'nth',scheme:'file'};
function activate(ctx){
  const legend=new vscode.SemanticTokensLegend(['keyword','macro','type','operator','enumMember','string','comment','nthPunctuation','nthEscape']);
  ctx.subscriptions.push(vscode.languages.registerDocumentSemanticTokensProvider(selector,{
    provideDocumentSemanticTokens(doc){
      const builder=new vscode.SemanticTokensBuilder(legend);
      for(const {start,end,type} of core.highlightTokens(doc.getText(),core.syntaxOptions(doc.uri.fsPath,doc.getText()))){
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
  const parseCache = new Map();
  const ast=doc=>core.parse(doc.getText(),core.syntaxOptions(doc.uri.fsPath,doc.getText()));

  function overridesFor(root) {
    return new Map(vscode.workspace.textDocuments
      .filter(doc => doc.uri.scheme === 'file' && core.inside(path.join(root, core.workspaceVersion(root) === 2 ? 'nth' : 'nth/plan'), doc.uri.fsPath) &&
        /\.(nth|csv|md|xml)$/.test(doc.uri.fsPath))
      .map(doc => [path.resolve(doc.uri.fsPath), doc.getText()]));
  }
  function project(doc) {
    const root = core.inferRoot(doc.uri.fsPath);
    if (!root) return null;
    const overrides = overridesFor(root);
    overrides.set(path.resolve(doc.uri.fsPath), doc.getText());
    return core.loadProject(root, { entry: doc.uri.fsPath, overrides, parseCache });
  }
  ctx.subscriptions.push(vscode.languages.registerDefinitionProvider({scheme: 'file'}, {
    provideDefinition(doc, pos) {
      if (doc.languageId === 'nth') return;
      const link = annotation(doc.lineAt(pos.line).text);
      if (!link?.valid || pos.character < link.start || pos.character >= link.end) return;
      const root = core.inferRoot(doc.uri.fsPath);
      if (!root) return;
      const project = core.loadProject(root, { overrides: overridesFor(root), parseCache });
      const matches = traceDefinitions(project).byId.get(link.id);
      if (matches?.length !== 1) return;
      const match = matches[0];
      return new vscode.Location(vscode.Uri.file(path.resolve(root, match.file)), new vscode.Position(match.line - 1, 0));
    },
  }));
  function refresh(doc){if(doc.languageId!=='nth'||doc.uri.scheme!=='file')return;try{const p=project(doc);const issues=p?.diagnostics.filter(d=>path.resolve(d.file)===path.resolve(doc.uri.fsPath));
    const ds=issues?.length||p?.docs.has(path.resolve(doc.uri.fsPath))?issues:ast(doc).diagnostics;
    diagnostics.set(doc.uri,ds.map(d=>{const v=new vscode.Diagnostic(range(doc,d.start,d.end),d.message,d.severity==='warning'?vscode.DiagnosticSeverity.Warning:vscode.DiagnosticSeverity.Error);v.code=d.code;v.source='nth';return v;}));}catch(e){const d=new vscode.Diagnostic(range(doc,0,0),String(e.message),vscode.DiagnosticSeverity.Error);d.source='nth';diagnostics.set(doc.uri,[d]);}}
  let timer;function schedule(){clearTimeout(timer);timer=setTimeout(()=>vscode.workspace.textDocuments.forEach(refresh),180);}
  const watcher=vscode.workspace.createFileSystemWatcher('**/nth/**/*.{nth,csv,md,xml}');ctx.subscriptions.push(watcher,watcher.onDidChange(schedule),watcher.onDidCreate(schedule),watcher.onDidDelete(schedule),vscode.workspace.onDidOpenTextDocument(refresh),vscode.workspace.onDidChangeTextDocument(schedule),vscode.workspace.onDidCloseTextDocument(doc=>{diagnostics.delete(doc.uri);schedule();}),{dispose(){clearTimeout(timer);}});vscode.workspace.textDocuments.forEach(refresh);
  function kitItems(doc) {
    const projectState = project(doc);
    if (!projectState) return [];
    if (!projectState.graph) return core.candidates(core.scopeKits(projectState,path.resolve(doc.uri.fsPath)));
    const { nodes, expectations, knowledge } = projectState.graph;
    return [
      ...knowledge.values(),
      ...[...nodes.values(), ...expectations.values()].map(item => ({
        ref: item.id, label: item.name || item.text, dimension: item.type || 'expectation',
        file: item.file, start: item.start, documentation: item.text || '',
      })),
    ].map(item => ({ ...item, ref: item.id || item.ref }));
  }
  async function browse(kind) {
    const editor = vscode.window.activeTextEditor;
    const state = editor?.document.uri.scheme === 'file' && project(editor.document);
    if (!state?.graph) {
      vscode.window.showInformationMessage('Open a file in an NTH V2 workspace.');
      return;
    }
    const items = kind === 'knowledge'
      ? [...state.graph.knowledge.values()].filter(item => item.id.startsWith('@kit.'))
      : [...state.graph.nodes.values()];
    const pick = await vscode.window.showQuickPick(items.map(item => ({
      label: item.id, description: core.relative(state.root, item.file),
      detail: item.documentation?.split('\\n')[0] || undefined, item,
    })), { placeHolder: kind === 'knowledge' ? 'Choose a knowledge topic' : 'Choose an intention' });
    if (!pick) return;
    if (kind === 'context') {
      const slice = intentContext(state.graph, pick.item.id);
      const content = JSON.stringify(slice, null, 2);
      const preview = await vscode.workspace.openTextDocument({ language: 'json', content });
      await vscode.window.showTextDocument(preview, { preview: true });
      return;
    }
    const document = await vscode.workspace.openTextDocument(vscode.Uri.file(pick.item.file));
    const target = await vscode.window.showTextDocument(document);
    const position = document.positionAt(pick.item.nameStart || pick.item.start || 0);
    target.selection = new vscode.Selection(position, position);
    target.revealRange(new vscode.Range(position, position));
  }

  async function resolveSelection() {
    const editor = vscode.window.activeTextEditor;
    if (editor?.document.languageId !== 'nth') return;
    const doc = editor.document;
    const parsed = ast(doc);
    if (parsed.diagnostics.length) {
      vscode.window.showInformationMessage('Fix syntax errors before resolving a selection.');
      return;
    }
    const selections = [];
    core.walk(parsed.ast.items, item => { if (item.kind === 'select') selections.push(item); });
    if (!selections.length) {
      vscode.window.showInformationMessage('This file has no unresolved selections.');
      return;
    }
    const revision = doc.version;
    const offset = doc.offsetAt(editor.selection.active);
    let selected = selections.find(item => offset >= item.start && offset <= item.end);
    if (!selected && selections.length === 1) selected = selections[0];
    if (!selected) {
      const choice = await vscode.window.showQuickPick(selections.map(item => ({
        label: 'Selection on line ' + (doc.positionAt(item.start).line + 1),
        description: item.items.filter(option => option.kind === 'plain').map(option => option.text).join(' / '),
        item,
      })), { placeHolder: 'Choose the decision to resolve' });
      selected = choice?.item;
    }
    if (!selected) return;
    const option = await vscode.window.showQuickPick(selected.items.filter(item => item.kind === 'plain')
      .map(item => ({ label: item.text })), { placeHolder: 'Choose the option to keep in your intent' });
    if (!option) return;
    if (doc.version !== revision || vscode.window.activeTextEditor !== editor) {
      vscode.window.showInformationMessage('The intent changed. Run Resolve Selection again.');
      return;
    }
    await editor.edit(edit => edit.replace(range(doc, selected.start, selected.end), option.label + ';'));
  }

  ctx.subscriptions.push(
    vscode.commands.registerCommand('nth.browseIntent', () => browse('intent')),
    vscode.commands.registerCommand('nth.browseKnowledge', () => browse('knowledge')),
    vscode.commands.registerCommand('nth.previewContext', () => browse('context')),
    vscode.commands.registerCommand('nth.resolveSelection', resolveSelection),
  );
  function referenceAt(doc, pos) {
    const offset = doc.offsetAt(pos);
    let found;
    core.walk(ast(doc).ast.items, node => {
      if (node.kind === 'comment') return;
      const refs = node.text ? core.references(node.text, node.textStart) : [];
      for (const ref of refs.concat((node.parentRefs || []).map(item => ({ ...item, value: item.target })))) {
        if (offset >= ref.start && offset < ref.end) found = ref;
      }
    });
    return found;
  }
  ctx.subscriptions.push(vscode.languages.registerReferenceProvider(selector, {
    provideReferences(doc, pos, options) {
      const state = project(doc);
      if (!state?.graph) return [];
      const offset = doc.offsetAt(pos);
      const definition = [...state.graph.nodes.values()].find(node =>
        node.file === path.resolve(doc.uri.fsPath) && offset >= node.nameStart &&
        offset < node.nameStart + node.name.length);
      const id = referenceAt(doc, pos)?.value || definition?.id;
      if (!id) return [];
      const locations = [];
      const locate = (file, start) => {
        const location = core.position(state.docs.get(file).source, start);
        return new vscode.Location(vscode.Uri.file(file), new vscode.Position(location.line, location.character));
      };
      for (const entry of state.graph.backlinks.get(id) || []) {
        const owner = state.graph.nodes.get(entry.source);
        const refs = entry.kind === 'references' ? owner.references : owner.parentRefs;
        for (const ref of refs) if (ref.target === id) locations.push(locate(owner.file, ref.start));
      }
      const target = state.graph.nodes.get(id);
      if (options.includeDeclaration && target) locations.push(locate(target.file, target.nameStart));
      return locations;
    },
  }));
  ctx.subscriptions.push(vscode.languages.registerCompletionItemProvider(selector,{
    provideCompletionItems(doc,pos){const prefix=doc.lineAt(pos.line).text.slice(0,pos.character);const match=prefix.match(/(?:^|[^\w@])(@[\w.-]*)$/);if(match){const typed=match[1];return kitItems(doc).filter(k=>k.ref.toLowerCase().startsWith(typed.toLowerCase())).map(k=>{const c=new vscode.CompletionItem(k.ref,vscode.CompletionItemKind.Value);c.detail=`${k.dimension}: ${k.label}`;c.documentation=k.documentation;c.range=new vscode.Range(pos.translate(0,-typed.length),pos);c.insertText=k.ref;return c;});}
      const before=doc.getText().slice(0,doc.offsetAt(pos));const atStart=/(?:^|[;{}])\s*[A-Za-z_]*$/u.test(before.replace(/\/\/[^\n]*/g,''));if(!atStart)return [];
      const types=core.syntaxOptions(doc.uri.fsPath,doc.getText()).version===2?core.TYPES:core.LEGACY_TYPES;
      return [...types,...core.KEYWORDS.slice(core.TYPES.length),...(types===core.LEGACY_TYPES?['if','else','using']:[])].map(word=>{const c=new vscode.CompletionItem(word,vscode.CompletionItemKind.Keyword);if(core.MODIFIERS.includes(word))c.insertText=word+': ';else if(types.includes(word))c.insertText=new vscode.SnippetString(word+' ${1:name} {\n\t$0\n}');else if(['if','using'].includes(word))c.insertText=new vscode.SnippetString(word+' (${1:description}) {\n\t$0\n}');else c.insertText=new vscode.SnippetString(word+' {\n\t$0\n}');return c;});
    }},'@','.'),
    vscode.languages.registerHoverProvider(selector,{provideHover(doc,pos){const offset=doc.offsetAt(pos);const r=ast(doc);let found;core.walk(r.ast.items,n=>{if(n.text&&n.kind!=='comment')for(const ref of core.references(n.text,n.textStart))if(offset>=ref.start&&offset<ref.end)found=ref;});if(!found)return;const k=kitItems(doc).find(x=>x.ref===found.value);if(!k)return;const md=new vscode.MarkdownString();md.appendText(`${k.label} — ${k.dimension}\n\n${k.documentation||'CSV picker value. No matching knowledge topic imported.'}`);md.isTrusted=false;return new vscode.Hover(md,range(doc,found.start,found.end));}}),
    vscode.languages.registerDocumentFormattingEditProvider(selector,{provideDocumentFormattingEdits(doc){const r=core.format(doc.getText(),core.syntaxOptions(doc.uri.fsPath,doc.getText()));return r.diagnostics.length||r.text===doc.getText()?[]:[vscode.TextEdit.replace(range(doc,0,doc.getText().length),r.text)];}}),
    vscode.languages.registerDocumentSymbolProvider(selector,{provideDocumentSymbols(doc){const r=ast(doc);return r.ast.items.filter(n=>n.kind==='declaration').map(n=>new vscode.DocumentSymbol(n.name,n.type,vscode.SymbolKind.Module,range(doc,n.start,n.end),range(doc,n.nameStart,n.nameEnd)));}}),
    vscode.languages.registerFoldingRangeProvider(selector,{provideFoldingRanges(doc){const ranges=[];core.walk(ast(doc).ast.items,n=>{if(n.items){const a=doc.positionAt(n.start).line,b=doc.positionAt(n.end).line;if(b>a)ranges.push(new vscode.FoldingRange(a,b));}});return ranges;}}),
    vscode.languages.registerDefinitionProvider(selector,{provideDefinition(doc,pos){const offset=doc.offsetAt(pos);const r=ast(doc),p=project(doc);if(!p)return;const item=r.ast.items.find(n=>n.kind==='import'&&offset>=n.pathStart&&offset<n.pathEnd);if(item){const target=path.resolve(path.dirname(doc.uri.fsPath),item.target);if(p.docs.has(target)||p.kits.has(target))return new vscode.Location(vscode.Uri.file(target),new vscode.Position(0,0));}const ref=referenceAt(doc,pos);if(ref){const k=kitItems(doc).find(x=>x.ref===ref.value);if(k){const source=p.docs.get(k.file)?.source;const pos=source?core.position(source,k.start||0):{line:Math.max(0,(k.line||1)-1),character:0};return new vscode.Location(vscode.Uri.file(k.file),new vscode.Position(pos.line,pos.character));}}}}));
}
module.exports={activate,deactivate(){}};

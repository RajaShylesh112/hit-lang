'use strict';
const assert=require('node:assert/strict'),vscode=require('vscode'),path=require('node:path');
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
async function run(){const file=path.resolve(__dirname,'../../../examples/notes/nth/plan/remember/storage.nth');const doc=await vscode.workspace.openTextDocument(file);const editor=await vscode.window.showTextDocument(doc);assert.equal(doc.languageId,'nth');await vscode.extensions.getExtension('nth-lang.nth-language').activate();await sleep(400);assert.equal(vscode.languages.getDiagnostics(doc.uri).filter(d=>d.source==='nth').length,0);
  const legend=await vscode.commands.executeCommand('vscode.provideDocumentSemanticTokensLegend',doc.uri);
  const semantic=await vscode.commands.executeCommand('vscode.provideDocumentSemanticTokens',doc.uri);
  assert.ok(legend&&semantic?.data.length,'NTH semantic token provider returned no tokens');
  const highlighted=new Map();
  let line=0,column=0;
  for(let i=0;i<semantic.data.length;i+=5){
    const [lineDelta,columnDelta,length,type]=semantic.data.slice(i,i+4);
    line+=lineDelta;column=lineDelta?columnDelta:column+columnDelta;
    highlighted.set(doc.lineAt(line).text.slice(column,column+length),legend.tokenTypes[type]);
  }
  assert.equal(highlighted.get('feature'),'keyword');
  assert.equal(highlighted.get('must'),'keyword');
  assert.equal(highlighted.get('@notes.Storage.Local_storage'),'enumMember');
  assert.equal(highlighted.get('>'),'operator');
  const pos=doc.positionAt(doc.getText().indexOf('@notes.Storage.Local_storage')+5);const hover=await vscode.commands.executeCommand('vscode.executeHoverProvider',doc.uri,pos);assert.ok(hover.some(h=>h.contents.some(value=>value.value?.replaceAll('&nbsp;',' ').replaceAll('\\-','-').includes('Browser key-value storage'))),JSON.stringify(hover));const symbols=await vscode.commands.executeCommand('vscode.executeDocumentSymbolProvider',doc.uri);assert.equal(symbols[0].name,'storage');const defs=await vscode.commands.executeCommand('vscode.executeDefinitionProvider',doc.uri,pos);assert.ok(defs.length);
  const end=doc.positionAt(doc.getText().length);await editor.edit(e=>e.replace(new vscode.Range(new vscode.Position(0,0),end),'feature storage {\n    Use @notes.Storage.\n}'));await sleep(400);assert.ok(vscode.languages.getDiagnostics(doc.uri).some(d=>d.source==='nth'));const completions=await vscode.commands.executeCommand('vscode.executeCompletionItemProvider',doc.uri,new vscode.Position(1,'    Use @notes.Storage.'.length),' .'.trim());assert.ok(completions.items.some(i=>i.label==='@notes.Storage.Local_storage'));await vscode.commands.executeCommand('workbench.action.revertAndCloseActiveEditor');console.log('NTH real editor host smoke test passed.');}
module.exports={run};

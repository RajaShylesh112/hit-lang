'use strict';
const LEGACY_TYPES = ['goal','flow','feature'];
const TYPES = ['goal','problem','strategy'];
const MODIFIERS = ['why','must','expect','prefer'];
const KEYWORDS = [...TYPES,...MODIFIERS,'select'];
class SyntaxFault extends Error {
  constructor(message,start,end=start+1,code='HIT100'){super(message);Object.assign(this,{start,end,code});}
}
// Contextual scanner: prose is a single token, not a stream of English words.
class Scanner {
  constructor(source){this.source=source;this.pos=0;this.tokens=[];}
  get rest(){return this.source.slice(this.pos);}
  get eof(){return this.pos>=this.source.length;}
  ws(){while(!this.eof && /\s/u.test(this.source[this.pos]))this.pos++;}
  take(kind,raw){const start=this.pos;this.pos+=raw.length;const t={kind,value:raw,start,end:this.pos};this.tokens.push(t);return t;}
  match(re,kind){const m=this.rest.match(re);return m?this.take(kind,m[0]):null;}
  fail(msg,code){throw new SyntaxFault(msg,this.pos,Math.min(this.pos+1,this.source.length),code);}
  punct(ch){this.ws();if(!this.rest.startsWith(ch))this.fail(`Expected '${ch}'.`);return this.take('punctuation',ch);}
  comment(){this.ws();return this.match(/^\/\/[^\r\n]*/,'comment');}
  string(){this.ws();const t=this.match(/^"(?:[^"\\\r\n]|\\["\\])*"/,'string');if(!t)this.fail('Expected a double-quoted path.');return t;}
  // Read until an unquoted delimiter. Escaping protects literal punctuation.
  text(stop){this.ws();let i=this.pos,quote=false,depth=0;const s=this.source;
    for(;i<s.length;i++){
      const c=s[i];if(c==='\\'){if(i+1<s.length)i++;continue;}
      if(c==='"'){quote=!quote;continue;}if(quote)continue;
      if(c==='('){depth++;continue;}
      if(c===')'){if(depth>0){depth--;continue;}if(stop===')')break;}
      if(c===stop && depth===0)break;
      if(c==='{'||c==='}'|| (c===';' && stop===')'))throw new SyntaxFault(`Expected '${stop}' before '${c}'.`,i,i+1);
    }
    if(i===s.length)throw new SyntaxFault(quote?'Unterminated quoted text.':`Expected '${stop}' before end of file.`,i,i);
    const raw=s.slice(this.pos,i);if(!raw.trim())this.fail('Empty intention or condition.');
    return this.take('text',raw);
  }
}
function structuralExpression(text, onOperator){
  let quote=false,depth=0,parts=[],ops=[],start=0;
  for(let i=0;i<text.length;i++){
    const c=text[i];if(c==='\\'){i++;continue;}if(c==='"'){quote=!quote;continue;}if(quote)continue;
    if(c==='('){depth++;continue;}if(c===')'){depth--;continue;}if(depth)continue;
    const op=text.startsWith('->',i)?'->':c==='>'?'>':null;
    if(op && i>0 && /\s/u.test(text[i-1]) && /\s/u.test(text[i+op.length]||'')){
      onOperator?.(i,op.length);parts.push(text.slice(start,i).trim());ops.push(op);i+=op.length-1;start=i+1;
    }
  }
  if(!ops.length)return null;parts.push(text.slice(start).trim());
  if(new Set(ops).size!==1||parts.some(p=>!p))return {kind:'invalid',parts,ops};
  return {kind:ops[0]==='->'?'sequence':'priority',parts};
}
function references(text,offset=0){
  const out=[];let quote=false;
  for(let i=0;i<text.length;i++){
    if(text[i]==='\\'){i++;continue;}if(text[i]==='"'){quote=!quote;continue;}if(quote||text[i]!=='@')continue;
    if(i>0 && /[\w@]/u.test(text[i-1]))continue;
    const m=text.slice(i).match(/^@([A-Za-z_][\w-]*(?:\.[A-Za-z0-9_][\w-]*)*)/u);
    if(m){out.push({value:m[0],parts:m[1].split('.'),start:offset+i,end:offset+i+m[0].length});i+=m[0].length-1;}
  }return out;
}
function parse(source, { version = 2, legacyUsing = false, legacyPriority = false, legacyConditional = false } = {}){
  const modern = version === 2;
  const types = modern ? TYPES : LEGACY_TYPES;
  const typePattern = new RegExp('^(' + types.join('|') + ')\\b', 'u');
  const declarationPattern = new RegExp('^(?:' + types.join('|') + ')\\b\\s+[A-Za-z_][\\w-]*\\s*' + (modern ? '[({:]' : '\\{'), 'u');
  const keywords = [...types, ...KEYWORDS.slice(TYPES.length), ...(!modern ? ['if','else','using'] : [])];
  const s=new Scanner(source),ast={kind:'program',items:[],start:0,end:source.length},diagnostics=[];
  const node=(kind,start,fields={})=>({kind,start,...fields,end:s.pos});
  function readText(stop){const t=s.text(stop);return {text:t.value.trim(),textStart:t.start+t.value.length-t.value.trimStart().length};}
  function body(depth=0, declarations=false){if(depth>128)s.fail('Maximum nesting depth exceeded.');s.punct('{');const items=[];
    while(true){s.ws();if(s.eof)s.fail("Missing closing '}'.");if(s.rest.startsWith('}')){s.punct('}');return items;}items.push(statement(depth, declarations));}
  }
  function statement(depth, declarations){s.ws();const start=s.pos;const c=s.comment();if(c)return node('comment',start,{text:c.value});
    let m=s.rest.match(/^(why|must|expect|prefer)\b\s*(?=:)/u);
    if(m){const label=m[1];s.take('keyword',label);s.punct(':');const value=readText(';');s.punct(';');return node('modifier',start,{label,...value});}
    m=s.rest.match(/^(if|using)\b\s*(?=\()/u);
    if(m && m[1] === 'if' && modern && !legacyConditional){
      s.fail('Write conditional behavior as prose inside a statement. Use hit init --migrate for older intent.');
    }
    if(m && m[1] === 'using' && modern && !legacyUsing){
      s.fail('V2 uses prose, prefer:, or a kit reference in place of a using block. Run hit init --migrate to convert older intent.');
    }
    if(m){const kind=m[1];s.take('keyword',kind);s.punct('(');const condition=readText(')');s.punct(')');const items=body(depth+1);let alternate=null,between=[];
      if(kind==='if'){
        // Look ahead over comments without consuming unless an else follows.
        const save=s.pos,count=s.tokens.length;let comment;while((comment=s.comment()))between.push({kind:'comment',text:comment.value,start:comment.start,end:comment.end});s.ws();
        if(/^else\b\s*\{/u.test(s.rest)){s.take('keyword','else');alternate=body(depth+1);}else{s.pos=save;s.tokens.length=count;between=[];}
      }
      return node(kind,start,{...condition,items,alternate,between});
    }
    if(/^else\b\s*\{/u.test(s.rest))s.fail('Orphaned else: it must follow an if block.','HIT102');
    if(/^select\b\s*\{/u.test(s.rest)){s.take('keyword','select');const items=body(depth+1);const options=items.filter(x=>x.kind!=='comment');if(options.length<2||options.some(x=>x.kind!=='plain'||x.expression))throw new SyntaxFault('select requires at least two plain alternatives.',start,s.pos,'HIT103');if(new Set(options.map(x=>x.text)).size!==options.length)throw new SyntaxFault('Duplicate alternatives in select.',start,s.pos,'HIT103');return node('select',start,{items});}
    if(declarationPattern.test(s.rest)){
      if(!modern||!declarations)s.fail('A declaration must be at the top level or directly inside another declaration.');
      return declaration(start,depth+1);
    }
    if(/^#include\b/u.test(s.rest))s.fail('Imports belong before the declaration.');
    const value=readText(';');s.punct(';');const expression=structuralExpression(value.text);
    if(modern&&!legacyPriority&&expression?.kind==='sequence'){
      throw new SyntaxFault('Write ordered steps as prose. Use hit init --migrate for older intent.',start,s.pos,'HIT207');
    }
    if(modern&&!legacyPriority&&expression?.kind==='priority'){
      throw new SyntaxFault('Use prefer: to express a priority. Use hit init --migrate for older intent.',start,s.pos,'HIT207');
    }
    if(expression?.kind==='invalid')throw new SyntaxFault('Do not mix sequence and priority operators in one statement.',start,s.pos,'HIT104');
    return node('plain',start,{...value,expression});
  }
  function declaration(start, depth = 0) {
    const type = s.match(typePattern, 'keyword');
    s.ws();
    const name = s.match(/^[A-Za-z_][\w-]*/u, 'identifier');
    if (!name) s.fail('Expected a declaration name.');
    if (keywords.includes(name.value)) throw new SyntaxFault('A declaration name cannot be a keyword.',name.start,name.end);
    const parents = [];
    const parentRefs = [];
    s.ws();
    if (modern && s.rest.startsWith('(')) {
      s.punct('(');
      while (true) {
        s.ws();
        const ref = s.match(/^@(?:goal|problem|strategy)\.[A-Za-z_][\w-]*/u, 'text');
        if (!ref) s.fail('Expected an intent reference in the parent list.');
        parents.push(ref.value);
        parentRefs.push({ target: ref.value, start: ref.start, end: ref.end });
        s.ws();
        if (!s.rest.startsWith(',')) break;
        s.punct(',');
      }
      s.punct(')');
    }
    s.ws();
    if (modern && s.rest.startsWith(':')) {
      s.punct(':');
      const startText = s.pos;
      const content = readText(';');
      s.punct(';');
      const expression = structuralExpression(content.text);
      if (expression && !legacyPriority) {
        throw new SyntaxFault('Write preferences and ordered steps as prose. Use hit init --migrate for older intent.',
          startText, s.pos, 'HIT207');
      }
      return node('declaration',start,{type:type.value,name:name.value,nameStart:name.start,nameEnd:name.end,
        parents,parentRefs,short:true,items:[node('plain',startText,{ ...content, expression })]});
    }
    const items = body(depth, modern);
    return node('declaration',start,{type:type.value,name:name.value,nameStart:name.start,nameEnd:name.end,
      ...(modern && {parents,parentRefs}),items});
  }
  try{let declared=false;while(true){s.ws();if(s.eof)break;const start=s.pos;const c=s.comment();if(c){ast.items.push(node('comment',start,{text:c.value}));continue;}
      if(/^#include\b/u.test(s.rest)){if(declared)s.fail('Imports must precede the declaration.');s.take('directive','#include');const p=s.string();const raw=p.value;const target=raw.slice(1,-1).replace(/\\(["\\])/g,'$1');const save=s.pos;s.ws();if(s.rest.startsWith(';'))s.punct(';');else s.pos=save;ast.items.push(node('import',start,{target,raw,pathStart:p.start,pathEnd:p.end}));continue;}
      if(!typePattern.test(s.rest))s.fail('Expected '+types.join(', ')+' or #include.');
      if(declared&&!modern)s.fail('Only one declaration per file.');
      declared=true;
      ast.items.push(declaration(start));
    }if(!declared&&!modern)s.fail('Expected one goal, flow or feature declaration.');
  }catch(e){if(!(e instanceof SyntaxFault))throw e;diagnostics.push({code:e.code,message:e.message,start:e.start,end:e.end,severity:'error'});}
  return {ast,tokens:s.tokens,diagnostics};
}
function walk(items,visit){for(const item of items){visit(item);if(item.items)walk(item.items,visit);if(item.alternate)walk(item.alternate,visit);}}
function format(source,options){const parsed=parse(source,options);if(parsed.diagnostics.length)return {text:source,diagnostics:parsed.diagnostics};
  const lines=[];const emit=(n,text)=>lines.push('    '.repeat(n)+text);
  function write(items,n){for(const x of items){switch(x.kind){
    case 'comment':emit(n,x.text);break;
    case 'import':emit(n,'#include '+x.raw);break;
    case 'plain':emit(n,x.text+';');break;
    case 'modifier':emit(n,x.label+': '+x.text+';');break;
    case 'declaration': {
      const head = x.type + ' ' + x.name + (x.parents?.length ? ' (' + x.parents.join(', ') + ')' : '');
      if (x.short) emit(n, head + ': ' + x.items[0].text + ';');
      else {emit(n, head + ' {');write(x.items,n+1);emit(n,'}');}
      break;
    }
    case 'select':emit(n,'select {');write(x.items,n+1);emit(n,'}');break;
    case 'if':case 'using':emit(n,`${x.kind} (${x.text}) {`);write(x.items,n+1);emit(n,'}');if(x.alternate){write(x.between,n);emit(n,'else {');write(x.alternate,n+1);emit(n,'}');}break;
  }}}
  const eol=source.match(/\r\n|\n|\r/)?.[0]||'\n';
  write(parsed.ast.items,0);return {text:lines.join(eol)+eol,diagnostics:[]};
}
function position(source,offset){const before=source.slice(0,offset),lines=before.split(/\r\n|\n|\r/);return {line:lines.length-1,character:lines.at(-1).length};}
// Semantic highlighting shares the parser's contextual keyword and operator rules.
function highlightTokens(source, options) {
  const {ast,tokens}=parse(source, options);
  const kinds={keyword:'keyword',directive:'macro',identifier:'type',punctuation:'hitPunctuation',comment:'comment',string:'string'};
  const result=[];
  const add=(start,end,type)=>result.push({start,end,type});
  for(const token of tokens){
    if(kinds[token.kind]) add(token.start,token.end,kinds[token.kind]);
    if(token.kind==='text'){
      for(const literal of token.value.matchAll(/"(?:\\[\s\S]|[^"\\])*"|\\[\s\S]/g)){
        const start=token.start+literal.index;
        add(start,start+literal[0].length,literal[0][0]==='"'?'string':'hitEscape');
      }
      for(const ref of references(token.value,token.start)) add(ref.start,ref.end,'enumMember');
    }
  }
  walk(ast.items,node=>{
    if(node.kind==='plain'&&node.expression){
      structuralExpression(node.text,(offset,length)=>add(node.textStart+offset,node.textStart+offset+length,'operator'));
    }
  });
  return result.sort((a,b)=>a.start-b.start);
}
module.exports={LEGACY_TYPES,TYPES,MODIFIERS,KEYWORDS,Scanner,parse,format,walk,references,position,structuralExpression,highlightTokens};

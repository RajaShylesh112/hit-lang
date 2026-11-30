'use strict';
const test=require('node:test'),a=require('node:assert/strict');const {parse:parseSource,format:formatSource,KEYWORDS,LEGACY_TYPES,references,structuralExpression,parseCSV,parseMarkdown}=require('../src');
const {parseXML,topics}=require('../src/legacy-xml');
const parse=s=>parseSource(s,{version:1});const format=s=>formatSource(s,{version:1});
const ok=s=>{const r=parse(s);a.deepEqual(r.diagnostics,[]);return r;};const bad=s=>a.ok(parse(s).diagnostics.length);
test('exactly eight V2 contextual keywords',()=>a.equal(KEYWORDS.length,8));
test('ordinary English keyword words remain text',()=>{const r=ok('feature camera { The user must know why it failed; must: Explain why; }');const decl=r.ast.items[0];a.equal(decl.items[0].kind,'plain');a.equal(decl.items[1].label,'must');a.deepEqual(r.tokens.filter(t=>t.kind==='keyword').map(t=>t.value),['feature','must']);});
test('all declaration types and modifiers',()=>{for(const type of ['goal','flow','feature']){const r=ok(`${type} main { why: reason; must: constraint; expect: outcome; prefer: option; }`);a.equal(r.ast.items[0].items.length,4);}});
test('nested if, else, using and interstitial comment',()=>{const r=ok('flow main { if (A (nested) state) { using (Reference) { Adopt only this; } } // comment\n else { Try another; } }');const n=r.ast.items[0].items[0];a.equal(n.text,'A (nested) state');a.equal(n.items[0].kind,'using');a.equal(n.alternate[0].text,'Try another');a.equal(n.between.length,1);});
test('empty and quoted text and escapes',()=>{ok('goal a { Say "hello; {world}"; Use \\; literally; Don\'t give up; }');bad('goal a { must: ; }');bad('goal a { if () {} }');});
test('sequence and priority chains',()=>{a.deepEqual(structuralExpression('A -> B -> C'),{kind:'sequence',parts:['A','B','C']});a.deepEqual(structuralExpression('A > B'),{kind:'priority',parts:['A','B']});a.equal(structuralExpression('Say "A > B"'),null);bad('goal a { A -> B > C; }');});
test('unresolved select requires distinct options',()=>{ok('feature a { select { A; B; } }');for(const s of ['select {}','select { A; }','select { A; A; }','select { must: A; B; }'])bad(`feature a { ${s} }`);});
test('orphan else and missing delimiters rejected',()=>{for(const s of ['feature a { else {} }','goal a { No end }','goal a { Unfinished;','goal a { "open; }','goal a {} goal b {}','goal goal {}','goal a { feature b {} }','goal a { #include "x" }'])bad(s);});
test('comments, URL text and multiline prose',()=>{const r=ok('// before\ngoal main {\n Describe https://example.org and\n    explain why it matters; // inline\n}');a.equal(r.ast.items[1].items[1].kind,'comment');a.match(r.ast.items[1].items[0].text,/https:\/\/example/);});
test('formatter is idempotent and retains prose',()=>{const source='// intro\n#include "a.csv";\nfeature foo{ if (some (thing)) {   Hello\n   world; } // next\n else { must: Preserve "literal; text"; } }';const r=format(source);a.deepEqual(r.diagnostics,[]);a.equal(format(r.text).text,r.text);a.equal(parse(r.text).ast.items[2].items[0].items[0].text,'Hello\n   world');a.equal(format('bad').text,'bad');});
test('reference scanner skips quoted and escaped text',()=>{a.deepEqual(references('Use @web.Rendering.SSR and "@quoted" \\@escaped; email x@y.test').map(x=>x.value),['@web.Rendering.SSR']);});
test('independent CSV columns, ragged values and quote escapes',()=>{const c=parseCSV('Rendering,Layout\r\nSSR,"Wide, screen"\r\nCSR\r\nSSR,"He said ""yes"""\r\n');a.deepEqual(c.map(x=>x.values),[['SSR','CSR'],['Wide, screen','He said "yes"']]);a.throws(()=>parseCSV('a,b\nx,y,z'));a.throws(()=>parseCSV('a,a\nx,y'));a.throws(()=>parseCSV('a\n"broken'));});
test('XML topic content, entities, CDATA and no DTD',()=>{const x=parseXML('<?xml version="1.0"?><kit><!-- note --><topic id="SSR" name="Rendering"><meaning>A &amp; B <![CDATA[<code>]]></meaning><source url="https://example.org"/></topic></kit>');a.match(topics(x)[0].description,/A & B <code>/);a.throws(()=>parseXML('<!DOCTYPE x [<!ENTITY e SYSTEM "file:///etc/passwd">]><x>&e;</x>'));a.throws(()=>parseXML('<a><b></a>'));a.throws(()=>parseXML('<a>&evil;</a>'));});
test('source locations are deterministic',()=>{const r=ok('goal a { must: X; }');const m=r.ast.items[0].items[0];a.equal(m.textStart,15);a.equal(m.text,'X');});

test('formatter keeps CRLF in Windows workspaces',()=>{const source='goal main {\r\n    Plan a note;\r\n}\r\n';a.equal(format(source).text,source);});

test('semantic highlighting recognizes all contextual keywords and syntax',()=>{
  const {highlightTokens}=require('../src');
  const programs=[
    'goal main { Explain why people must act; }',
    'flow save { Open -> Save; }',
    '#include "kits/world.csv"\nfeature search\n{\nwhy\n: Use local options;\nmust: Search locally;\nexpect: Fast results;\nprefer: Short labels;\nusing\n(Spotlight) { Copy the flow; }\nif\n(Offline) { Search locally; } else { Search online; }\nselect\n{ Fast; Exact; }\nReadability > Speed;\nUse @world.search.local;\n// note\nSay "must: fake -> @ignored";\n}'
  ];
  const items=programs.flatMap(source=>highlightTokens(source,{version:1}).map(t=>[source.slice(t.start,t.end),t.type]));
  a.deepEqual(new Set(items.filter(([,type])=>type==='keyword').map(([text])=>text)),new Set([...LEGACY_TYPES,...KEYWORDS.slice(3),'if','else','using']));
  for(const token of [['#include','macro'],['@world.search.local','enumMember'],['->','operator'],['>','operator'],['{','nthPunctuation'],['// note','comment'],['"must: fake -> @ignored"','string']]){
    a.ok(items.some(item=>JSON.stringify(item)===JSON.stringify(token)),String(token));
  }
  a.equal(items.filter(([text,type])=>text==='must'&&type==='keyword').length,1);
});

test('Markdown kits preserve diagrams and sources, and reject duplicate topic IDs', () => {
  const input = [
    '# Web', '## Server rendering {#SSR}', '### Block diagram', '```text',
    '## This is part of the diagram', '[Client] -> [Server]', '```', '### Sources',
    '- [Source](https://example.org)', '## Client Rendering', 'Render in the browser.',
  ].join('\r\n');
  const [server, client] = parseMarkdown(input);
  a.equal(server.id, 'SSR');
  a.match(server.description, /## This is part of the diagram/);
  a.match(server.description, /https:\/\/example\.org/);
  a.equal(client.id, 'Client_Rendering');
  a.throws(() => parseMarkdown('## A {#SSR}\n## B {#SSR}'), /Duplicate Markdown topic identifier/);
});

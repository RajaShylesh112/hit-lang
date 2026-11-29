"""NTH reference structural compiler; no AI semantic transformation."""
import re, csv, hashlib, xml.etree.ElementTree as ET
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1]
files=sorted((ROOT/'intent').rglob('*.nth')); graph={}; functions={}; bodies={}; hashes={}
pattern=re.compile(r'(goal|act|make|test)\s+(\w+)\(\)\s*\{\n(.*?)^\}',re.M|re.S)
for f in files:
    text=f.read_text(); rel=str(f.relative_to(ROOT)); graph[f]=[]; hashes[rel]=hashlib.sha256(text.encode()).hexdigest()[:12]
    for path in re.findall(r'^#include\s+"([^"]+)"\s*$',text,re.M):
        target=(f.parent/path).resolve(); assert target.is_relative_to(ROOT) and target.is_file(),f'ERR 404: {rel}: {path}'
        if target.suffix=='.nth': graph[f].append(target)
        elif target.suffix=='.xml': ET.parse(target)
        elif target.suffix=='.csv':
            with target.open(newline='') as stream:
                rows=list(csv.reader(stream)); assert rows and len(set(rows[0]))==len(rows[0]) and all(len(row)==len(rows[0]) for row in rows),f'ERR CSV: {target}'
        else: raise ValueError(f'ERR IMPORT: {target}')
    matches=list(pattern.finditer(text)); assert matches,f'ERR NULL: {rel}'
    residue=pattern.sub('',text); residue=re.sub(r'^#include\s+"[^"]+"\s*$|^\s*//.*$', '',residue,flags=re.M);assert not residue.strip(),f'ERR SYNTAX: {rel}'
    for m in matches:
        kind,name,body=m.groups(); assert kind==f.parent.name,f'ERR TYPE: {rel}'
        assert name not in functions,f'ERR NAME: {name}'
        body=re.sub(r'^\s*//.*$','',body,flags=re.M).strip(); assert body,f'ERR NULL: {name}'
        functions[name]=(kind,rel);bodies[name]=body
seen=set(); active=set()
def visit(f):
    if f in active: raise ValueError(f'ERR DEADLOCK: import cycle {f.name}')
    if f in seen:return
    active.add(f)
    for dep in graph[f]:visit(dep)
    active.remove(f);seen.add(f)
for f in files:visit(f)
# Whole-line calls compose intent; verify names and reject recursion.
calls={name:re.findall(r'^\s*(\w+)\(\);\s*$',body,re.M) for name,body in bodies.items()}
for name,refs in calls.items():
    for ref in refs:assert ref in functions,f'ERR 404: {name} -> {ref}'
seen.clear();active.clear()
def callvisit(name):
    if name in active:raise ValueError(f'ERR DEADLOCK: composition cycle {name}')
    if name in seen:return
    active.add(name)
    for ref in calls[name]:callvisit(ref)
    active.remove(name);seen.add(name)
for name in functions:callvisit(name)
for kind in ('goal','act','make','test','core'):assert (ROOT/'compiler'/f'{kind}.rules').read_text().strip()
output=['# NTH structural compile','', 'Semantic transformation: NOT RUN; manually authored outputs are not automatically approved.','', '## Source and revisions']
for name,(kind,path) in functions.items():output.extend([f'### {kind} {name}()',f'`{path}` • `{hashes[path]}`','',bodies[name],''])
(ROOT/'review'/'compiled.md').write_text('\n'.join(output)+'\n')
print(f'PASS: {len(files)} source files, {len(functions)} intent functions; structural compile only.')

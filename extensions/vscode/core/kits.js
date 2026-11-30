'use strict';
const path=require('node:path');
// RFC 4180-style quoted fields, including doubled quotes and multiline cells.
function parseCSV(source){
  source=source.replace(/^\uFEFF/,'');let rows=[],row=[],field='',state='start';
  const cell=()=>{row.push(field);field='';state='start';};const line=()=>{cell();rows.push(row);row=[];};
  for(let i=0;i<source.length;i++){let c=source[i];if(state==='quoted'){if(c==='"'){if(source[i+1]==='"'){field+='"';i++;}else state='closed';}else field+=c;continue;}
    if(c===','){cell();continue;}if(c==='\r'||c==='\n'){if(c==='\r'&&source[i+1]==='\n')i++;line();continue;}
    if(state==='closed')throw Error('Unexpected character after closing CSV quote.');
    if(c==='"'){if(state!=='start')throw Error('Unexpected quote in CSV field.');state='quoted';}else{state='unquoted';field+=c;}
  }
  if(state==='quoted')throw Error('Unterminated CSV quoted field.');if(row.length||field||state!=='start')line();
  if(!rows.length)throw Error('CSV requires a header.');const headers=rows.shift().map(x=>x.trim());
  if(headers.some(x=>!x)||new Set(headers.map(slug)).size!==headers.length)throw Error('CSV headers must be nonempty and have unique reference identifiers.');
  const columns=headers.map(name=>({name,id:slug(name),values:[]}));
  for(const r of rows){if(r.every(x=>!x.trim()))continue;if(r.length>headers.length)throw Error('CSV row has more fields than the header.');r.forEach((v,i)=>{v=v.trim();if(v&&!columns[i].values.includes(v))columns[i].values.push(v);});}
  for(const c of columns){if(new Set(c.values.map(slug)).size!==c.values.length)throw Error(`Ambiguous value identifiers in CSV column ${c.name}.`);}
  return columns;
}
function slug(s){return s.trim().normalize('NFKD').replace(/[\u0300-\u036f]/g,'').replace(/[^A-Za-z0-9_-]+/g,'_').replace(/^_+|_+$/g,'')||'_';}
function alias(file){let a=slug(path.basename(file,path.extname(file)));return /^[0-9-]/.test(a)?'_'+a:a;}
function parseMarkdown(source) {
  const result = [];
  const ids = new Set();
  let topic;
  let fence;
  for (const line of source.replace(/^\uFEFF/, '').split(/\r\n?|\n/)) {
    const marker = /^ {0,3}([~]{3,}|[`]{3,})(.*)$/.exec(line);
    if (fence) {
      if (marker && marker[1][0] === fence[0] && marker[1].length >= fence.length && !marker[2].trim()) fence = undefined;
    } else if (marker) {
      fence = marker[1];
    } else {
      const heading = /^ {0,3}##[ \t]+(.+?)\s*$/.exec(line);
      if (heading) {
        const title = heading[1].replace(/[ \t]+#+$/, '');
        const explicit = /^(.*?)\s+\{#([A-Za-z0-9_-]+)\}$/.exec(title);
        const name = explicit ? explicit[1].trim() : title;
        const id = slug(explicit ? explicit[2] : name);
        if (ids.has(id)) throw Error('Duplicate Markdown topic identifier: ' + id + '.');
        ids.add(id);
        topic = { id, name, lines: [] };
        result.push(topic);
        continue;
      }
    }
    if (topic) topic.lines.push(line);
  }
  return result.map(({ id, name, lines }) => ({ id, name, description: lines.join('\n').trim(), source: [] }));
}

module.exports={parseCSV,parseMarkdown,slug,alias};

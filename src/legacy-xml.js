'use strict';
const {slug}=require('./kits');
// Small non-validating XML 1.0 subset reader. No network or entity expansion.
function decode(s){return s.replace(/&([^;\s]*);|&/g,(m,k)=>{if(!k)throw Error('Unescaped XML ampersand.');const predefined={amp:'&',lt:'<',gt:'>',quot:'"',apos:"'"};if(Object.hasOwn(predefined,k))return predefined[k];if(/^#(?:x[0-9a-fA-F]+|[0-9]+)$/.test(k)){const cp=k.startsWith('#x')?parseInt(k.slice(2),16):Number(k.slice(1));if(cp===9||cp===10||cp===13||(cp>=32&&cp<=0xD7FF)||(cp>=0xE000&&cp<=0xFFFD)||(cp>=0x10000&&cp<=0x10FFFF))return String.fromCodePoint(cp);}throw Error('Unsupported XML entity: '+m);});}
function parseXML(source){
  let s=source.replace(/^\uFEFF/,''),i=0,roots=[],stack=[];
  if(/[\x00-\x08\x0b\x0c\x0e-\x1f]/.test(s))throw Error('Invalid XML control character.');
  function append(t){if(stack.length)stack.at(-1).children.push(t);else if(typeof t==='string'){if(t.trim())throw Error('Text outside XML root.');}else roots.push(t);}
  while(i<s.length){const rest=s.slice(i);
    if(rest.startsWith('<!--')){const end=s.indexOf('-->',i+4);if(end<0||s.slice(i+4,end).includes('--'))throw Error('Invalid XML comment.');i=end+3;continue;}
    if(rest.startsWith('<?xml ')&&i===0){const end=s.indexOf('?>',i);if(end<0)throw Error('Invalid XML declaration.');i=end+2;continue;}
    if(rest.startsWith('<![CDATA[')){if(!stack.length)throw Error('CDATA outside root.');const end=s.indexOf(']]>',i+9);if(end<0)throw Error('Unterminated CDATA.');append(s.slice(i+9,end));i=end+3;continue;}
    if(rest.startsWith('<!')||rest.startsWith('<?'))throw Error('DTD, entity declarations and processing instructions are unsupported.');
    if(rest.startsWith('</')){const m=rest.match(/^<\/([A-Za-z_][\w:.-]*)\s*>/);if(!m||!stack.length||stack.at(-1).name!==m[1])throw Error('Mismatched XML closing tag.');stack.pop();i+=m[0].length;continue;}
    if(rest.startsWith('<')){const m=rest.match(/^<([A-Za-z_][\w:.-]*)/);if(!m)throw Error('Invalid XML tag.');i+=m[0].length;const n={name:m[1],attrs:Object.create(null),children:[]};
      while(true){const tail=s.slice(i);const close=tail.match(/^\s*(\/?>)/);if(close){i+=close[0].length;append(n);if(close[1]==='>'){stack.push(n);if(stack.length>128)throw Error('XML nesting limit exceeded.');}break;}
        const a=tail.match(/^\s+([A-Za-z_][\w:.-]*)\s*=\s*(?:"([^"<]*)"|'([^'<]*)')/);if(!a||Object.hasOwn(n.attrs,a[1]))throw Error('Invalid or duplicate XML attribute.');n.attrs[a[1]]=decode(a[2]??a[3]);i+=a[0].length;}
      continue;}
    const end=s.indexOf('<',i);const raw=s.slice(i,end<0?s.length:end);if(raw.includes(']]>'))throw Error('Invalid XML text.');append(decode(raw));i=end<0?s.length:end;
  }
  if(stack.length||roots.length!==1)throw Error('XML requires exactly one closed root.');return roots[0];
}
function textContent(n){return typeof n==='string'?n:n.children.map(textContent).join(' ');}
function topics(root){let out=[];function visit(n){if(typeof n==='string')return;if(n.name==='topic'){const name=n.attrs.name||n.attrs.id;if(name)out.push({id:slug(n.attrs.id||name),name,description:textContent(n).replace(/\s+/g,' ').trim(),source:n.children.filter(x=>typeof x!=='string'&&x.name==='source').map(x=>x.attrs.url||textContent(x))});}n.children.forEach(visit);}visit(root);return out;}
module.exports={parseXML,topics};

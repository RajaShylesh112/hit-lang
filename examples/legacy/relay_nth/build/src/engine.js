(function(root){
function initial(){return {locked:false,connected:true,shutter:false,online:true,pending:null,items:[],events:[],notice:'Ready. Choose an action.'};}
function update(state,event){
 const s=JSON.parse(JSON.stringify(state)); const msg=t=>(s.notice=t,s); const clearCapture=()=>{if(s.pending?.verb==='look')s.pending=null;};
 switch(event.type){
 case 'lock': s.locked=!s.locked; if(s.locked)s.pending=null; return msg(s.locked?'Core locked. Draft cleared.':'Core unlocked.');
 case 'connect': s.connected=!s.connected;if(!s.connected)clearCapture();return msg(s.connected?'Pin connected (simulated).':'Pin disconnected.');
 case 'shutter': s.shutter=!s.shutter;if(!s.shutter)clearCapture();return msg(s.shutter?'Shutter open (simulated).':'Shutter closed.');
 case 'network': s.online=!s.online;return msg(s.online?'Online (simulated).':'Offline.');
 case 'clear': if(s.locked)return msg('Unlock Core first.');s.items=[];s.events=[];s.pending=null;return msg('Local session cleared.');
 case 'cancel':s.pending=null;return msg('Draft discarded.');
 case 'request': {
  if(s.locked)return msg('Unlock Core first.');
  const m=String(event.text||'').trim().match(/^(call|go|remember|look)(?:\s+(.*))?$/i);
  if(!m)return msg('Unknown action. Nothing executed.');
  const verb=m[1].toLowerCase(), value=(m[2]||'').trim();
  if(verb!=='look'&&!value)return msg('Enter a recipient, destination or note.');
  if(verb==='look'&&(!s.connected||!s.shutter))return msg('Open shutter and connect Pin before capture.');
  if(verb==='go'&&!s.online)return msg('No cached map available. Navigation blocked.');
  s.pending={verb,value:verb==='look'?'Simulated Pin JPEG':value};return msg('Review the draft. Nothing has been executed or saved.');
 }
 case 'confirm': {
  if(s.locked||!s.pending)return msg('No approvable draft.');
  const p=s.pending;s.pending=null;
  if(p.verb==='look'&&(!s.connected||!s.shutter))return msg('Capture canceled.');
  if(p.verb==='go'&&!s.online)return msg('Offline: no cached map.');
  if(p.verb==='remember'||p.verb==='look')s.items.push(p);
  else s.events.push(p);
  return msg(p.verb==='call'?'Simulated dialer handoff; no call made.':p.verb==='go'?'Simulated maps handoff; no route calculated.':'Saved to this session only.');
 }
 default:return msg('Unknown event.');
 }
}
const api={initial,update};if(typeof module!=='undefined')module.exports=api;else root.Relay=api;
})(typeof globalThis!=='undefined'?globalThis:this);

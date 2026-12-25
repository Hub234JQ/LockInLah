/* swap emoji in the page for the line icons above (skips chat, inputs and the chess board) */
const EMOJI_ICON={'❓':'help','🔔':'bell','📖':'book','🆕':'star','🚀':'zap','🔢':'hash','🔀':'shuffle','✅':'check','📝':'note','🗺':'map','🗺️':'map','📄':'file','💡':'bulb','🚩':'flag','📚':'book','📘':'book','🎮':'gamepad','👤':'user','📋':'clipboard','🗑️':'trash','🗑':'trash','✨':'bulb','🪙':'coin','🔞':'eyeoff','⚡':'zap','🎬':'film','🎵':'music','🧑':'user','🎌':'tv','🏆':'trophy','📷':'camera','🔍':'search','↩️':'undo','✏️':'pencil','👥':'users','⚙️':'gear','📁':'folder','⭐':'star','⏳':'hourglass','⏰':'clock','🗓':'calendar','🗓️':'calendar','🎯':'target','💻':'code','🎉':'star','🔗':'link','👋':'wave','📤':'share','🙂':'user','🌐':'globe','🤖':'bot','🏁':'flag','🏳️':'flag','🖼️':'image','📄':'file','⏱️':'clock','⏱':'clock','💬':'chat','🎨':'palette','📝':'pencil','✅':'check','📥':'inbox','🔒':'lock','🛡️':'shield','🟢':'dot','♟️':'pawn','🎲':'dice','🔊':'volume','🔇':'mute','🔕':'belloff','📌':'pin','🔄':'refresh','🔑':'key','🔐':'lock','📂':'folder','👁️':'eye','👁':'eye','🎙️':'mic','🎙':'mic','🎧':'headphones','📅':'calendar','🕐':'clock','🕒':'clock','🔎':'search','📎':'clip','🔥':'flame','🤝':'users','🔧':'gear','🐞':'bug','🧹':'trash','🎴':'cards'};
const EMOJI_RE=new RegExp(Object.keys(EMOJI_ICON).sort((a,b)=>b.length-a.length).map(k=>k.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')).join('|'),'gu');
const EMOJI_SKIP='#chatbody,.ch-board,.ptcg-card,textarea,input,script,style,code,pre,[contenteditable],.q-text,.msg-answer,.no-ic';
function iconizeText(node){
  const t=node.nodeValue;EMOJI_RE.lastIndex=0;if(!EMOJI_RE.test(t))return;
  const p=node.parentElement;if(!p||p.closest(EMOJI_SKIP))return;
  const frag=document.createDocumentFragment();let last=0;EMOJI_RE.lastIndex=0;
  for(const m of t.matchAll(EMOJI_RE)){
    if(m.index>last)frag.append(t.slice(last,m.index));
    const rest=t.slice(m.index+m[0].length);
    const tpl=document.createElement('template');tpl.innerHTML=ic(EMOJI_ICON[m[0]]);const svg=tpl.content.firstChild;
    if(!rest.trim()&&m.index+m[0].length===t.length)svg.classList.add('solo');
    frag.append(svg);last=m.index+m[0].length;if(t[last]===' ')last++;
  }
  if(last<t.length)frag.append(t.slice(last));
  node.replaceWith(frag);
}
function iconize(root){
  if(root.nodeType===3)return iconizeText(root);
  if(root.nodeType!==1||root.closest?.(EMOJI_SKIP))return;
  const w=document.createTreeWalker(root,NodeFilter.SHOW_TEXT),list=[];while(w.nextNode())list.push(w.currentNode);list.forEach(iconizeText);
}
new MutationObserver(ms=>{for(const m of ms){if(m.type==='characterData')iconizeText(m.target);else m.addedNodes.forEach(iconize)}}).observe(document.body,{childList:true,subtree:true,characterData:true});
iconize(document.body);

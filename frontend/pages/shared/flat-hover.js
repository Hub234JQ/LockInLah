/* ---------- The colour block under the mouse ----------
   Buttons get a light tint under the mouse (frontend/css/shared/buttons.css). A button without a box of its own, whose words or
   picture reach its edge, would get a square stuck to the words. Those are marked here with data-flat and get a line under the
   words instead (tabs, cards and pictures: nothing, they have their own). One rule for every page, so new buttons follow it by themselves. */
{let last=null;
const side=b=>{ // how much room there is between the edge and the first word or picture
  const x=b.getBoundingClientRect(),r=document.createRange(),w=document.createTreeWalker(b,NodeFilter.SHOW_TEXT);let room=99,words=false,card=!!b.querySelector('b,strong,h2,h3,h4,p,small');
  const near=c=>{if(c.width>1&&c.height>1)room=Math.min(room,Math.abs(c.left-x.left),Math.abs(x.right-c.right))};
  for(let n=w.nextNode();n;n=w.nextNode())if(n.data.trim()&&!n.parentElement.closest('svg')){r.selectNodeContents(n);words=true;for(const c of r.getClientRects())near(c)}
  for(const p of b.querySelectorAll('svg,img,video,canvas')){const c=p.getBoundingClientRect();near(c);if(c.width>60)card=true}
  return {room,words:words&&!card};
};
if(matchMedia('(hover:hover) and (pointer:fine)').matches)document.addEventListener('pointerover',e=>{
  const b=e.target.closest?.('button,summary,[role=button]');if(b===last)return;last=b;if(!b)return;
  const c=getComputedStyle(b),plain=/^(?:transparent|rgba\(0, 0, 0, 0\))$/.test(c.backgroundColor)&&c.backgroundImage==='none'&&(c.borderLeftStyle==='none'||parseFloat(c.borderLeftWidth)<.5||/, 0\)$|transparent/.test(c.borderLeftColor));
  const s=plain?side(b):null;if(s&&s.room<6)b.dataset.flat=s.words?'words':'';else delete b.dataset.flat;
},{capture:true,passive:true})}

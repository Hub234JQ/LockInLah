/* ---------- the same list changed on two devices: keep both changes ----------
   Before the first change here, the copy that the server also has is kept as the base (amlq-sync-b:<key>).
   When another device's copy arrives, base + mine + theirs are put together, so nothing is lost. */
const SYNC_MIX=/^amlq-(?:ideas|revi-(?:lib|mem|gone)|daily-notes|weekly-classes|off-weeks-v1|tracker|courts|anime-list|list-gone|manga-(?:list|lib|prog|shelves|shelfmap|pins)|manga-private:.+|fun-folders-v1|kk-(?:favs|playlist)|bus-favs|dir-saved|fx-stars|book-colors|proj-pins|lang-v1|bible|story-cast|aw-pos|nt-days|nt-tt-seen|timeline:.+|.+:(?:p|quiz-sets|gen|bank))$/;
const SYNC_BASE='amlq-sync-b:',SYNC_BASE_MAX=400000;
/* one list: the thing that tells its items apart, or null */
function syncItemKey(lists){
  const all=lists.flat();if(!all.length)return null;
  const tries=[x=>typeof x==='string'||typeof x==='number'?typeof x+x:null,x=>Array.isArray(x)&&typeof x[0]==='string'?x[0]:null,
    ...['id','key','k','url','name','u'].map(f=>x=>x&&typeof x==='object'&&!Array.isArray(x)&&(typeof x[f]==='string'||typeof x[f]==='number')&&x[f]!==''?String(x[f]):null)];
  return tries.find(f=>all.every(x=>f(x)!==null)&&lists.every(l=>new Set(l.map(f)).size===l.length))||null;
}
/* b: the copy both devices had (undefined: not known, then nothing counts as deleted), m: here, t: the other device, mine: here is newer */
function syncMix(b,m,t,mine){
  const J=JSON.stringify,jm=J(m),jt=J(t);
  if(jm===jt)return m;
  if(b!==undefined){const jb=J(b);if(jm===jb)return t;if(jt===jb)return m}
  const map=x=>!!x&&typeof x==='object'&&!Array.isArray(x);
  if(map(m)&&map(t)){
    const base=map(b)?b:null,had=k=>!!base&&Object.hasOwn(base,k),out={};
    for(const k of new Set([...Object.keys(t),...Object.keys(m)])){
      const inM=Object.hasOwn(m,k),inT=Object.hasOwn(t,k);
      if(inM&&inT)out[k]=syncMix(had(k)?base[k]:undefined,m[k],t[k],mine);
      else if(!had(k)||J(base[k])!==J(inM?m[k]:t[k]))out[k]=inM?m[k]:t[k]; // new, or changed after the other device deleted it
    }
    return out;
  }
  if(Array.isArray(m)&&Array.isArray(t)){
    const base=Array.isArray(b)?b:null,key=syncItemKey(base?[m,t,base]:[m,t]);
    if(!key)return mine?m:t;
    const M=new Map(m.map(x=>[key(x),x])),T=new Map(t.map(x=>[key(x),x])),B=new Map((base||[]).map(x=>[key(x),x]));
    const pick=k=>{
      if(M.has(k)&&T.has(k))return syncMix(B.get(k),M.get(k),T.get(k),mine);
      const only=M.has(k)?M.get(k):T.get(k);
      return B.has(k)&&J(B.get(k))===J(only)?undefined:only;
    };
    const first=mine?m:t,second=mine?t:m,order=first.map(key),seen=new Set(order);
    let at=-1;for(const x of second){const k=key(x);if(seen.has(k)){at=order.indexOf(k);continue}order.splice(++at,0,k);seen.add(k)}
    return order.map(pick).filter(x=>x!==undefined);
  }
  return mine?m:t;
}
const syncBaseGet=id=>{const v=localStorage.getItem(SYNC_BASE+id);return v==null?null:v};
const syncBaseSet=(id,v)=>rawSet(SYNC_BASE+id,v);
/* first change since the last sync: remember what it was. '' means the server had nothing */
function syncBaseKeep(k,was){
  if(!SYNC_MIX.test(k)||was===localStorage.getItem(k)||syncBaseGet(k)!==null||(was||'').length>SYNC_BASE_MAX)return;
  const known=lsr(SYNC_KNOWN,{})[k];
  if(was==null){if((lsr(SUID,'')||SY.user)&&(!known||known.del)&&SY.pushed[k]==null)syncBaseSet(k,'');return}
  if(SY.pushed[k]===was||known&&!known.del&&known.h===syncHash(was))syncBaseSet(k,was);
}
/* the server took this value: the next change starts from here */
function syncSent(id,value){if(syncBaseGet(id)!==null)syncBaseSet(id,value==null||localStorage.getItem(id)===value?null:value)}
/* both copies put together, or null when this list was not changed here */
function syncBoth(id,theirs,mine){
  const base=syncBaseGet(id),here=localStorage.getItem(id);
  if(base===null||here==null||theirs==null)return null;
  if(base===here)return theirs; // changed and put back
  try{return JSON.stringify(syncMix(base?JSON.parse(base):undefined,JSON.parse(here),JSON.parse(theirs),mine))}catch{return null}
}

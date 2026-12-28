// Revi uses the same built-in SDXL graph as Story, with a separate local preference.
window.reviArt = (() => {
  const key = 'rq-revi-sdxl';
  const model = () => localStorage.getItem(key) || '';
  // With one model in ComfyUI there is nothing to choose: use it.
  async function find(bridge) {
    if (model()) return model();
    const names=await bridge.artModels();
    if (names.length===1) localStorage.setItem(key,names[0]);
    return model();
  }
  function request(input) {
    if(typeof input!=='string')return null;
    const q = input.trim().replace(/^(?:(?:hey )?revi[, ]+|please |(?:can|could|would) you )+/i,'');
    if (/^(?:draw\s+(?:up|out|back)|sketch\s+out|paint\s+(?:over|a\s+rosy\s+picture))\b/i.test(q)) return null;
    if (/^draw\s+(?:an?\s+|the\s+|your\s+|my\s+)?(?:conclusions?|inferences?|lines?|comparisons?|distinctions?|parallels?|blanks?|cards?|lots?|breaths?|attention|interest|salar(?:y|ies)|blood|curtains?|water)\b/i.test(q)) return null;
    if (/^(?:illustrate|sketch)\s+(?:the |this |that |my |your |an? )?(?:point|idea|concept|argument|difference|process|example|theory|plan|outline|how|why|what)\b/i.test(q)) return null;
    if (/^paint\s+(?:an?\s+)?picture\s+of\s+(?:the\s+)?(?:economic|political|social|financial|market|current|overall|global|historical|situation|state)\b/i.test(q)) return null;
    if (/\bphoto\s+(?:album|gallery|booth|frame|strip|editor|folder|collage|book)\b/i.test(q)) return null;
    if (/^(?:generate|create|make|render)(?: me)? (?:an? |the )?photo\b/i.test(q) && !/^(?:generate|create|make|render)(?: me)? (?:an? |the )?photo (?:of|showing|depicting)\b/i.test(q)) return null;
    const illustrated=q.match(/^(?:generate|create|make|render|draw|paint|sketch|illustrate|doodle)(?: me)? (?:an? )?((?:18\+|adult|nsfw|hentai|porn(?:ographic)?) (?:manga |anime )?(?:image|picture|artwork|art|illustration|drawing)\b.*)$/i);
    if(illustrated)return illustrated[1];
    const match = q.match(/^(?:(?:generate|create|make|render|draw|paint|sketch|illustrate)(?: me)? (?:an? |the )?(?:image|picture|illustration|painting|photo|drawing|artwork)(?: (?:of|showing|depicting|for))?|(?:draw|paint|sketch|illustrate|doodle)(?: me)?)(?:[\s,:]+(.*)|[?.!]*)$/is);
    return match ? (match[1] || '').trim().replace(/\?$/,'') : null;
  }
  const setup = () => `<details class="noe-more" id="noe-art"><summary>Drawing with ComfyUI</summary>
    <div class="noe-opt"><label for="art-model">Model</label><select id="art-model"></select></div>
    <div class="noe-opt"><span>Models on this computer</span><button type="button" class="noe-chip" id="art-find">Find</button></div>
    <p class="noe-note" role="status" id="art-status"></p>
    <p class="noe-note">Type “Generate an image of Tokyo at night”. ComfyUI draws it here with an SDXL model and keeps the words and pictures on this computer, also in a temporary chat. <a href="docs/local-setup.html#revi-art" target="_blank" rel="noopener">How to set it up on Windows</a></p></details>`;
  function bind(root, bridge) {
    const find=root.querySelector('#art-find'), select=root.querySelector('#art-model'), status=root.querySelector('#art-status');
    const show = names => {
      const current=model();
      select.replaceChildren(new Option('Choose a model',''), ...names.map(n=>new Option(n,n)));
      select.value=names.includes(current)?current:'';
    };
    show(model()?[model()]:[]);
    select.onchange=()=>{
      if (select.value) localStorage.setItem(key,select.value); else localStorage.removeItem(key);
      status.textContent=select.value?'Selected for Revi on this device.':'Choose a model.';
    };
    find.onclick=async()=>{
      find.disabled=true; status.textContent='Looking for ComfyUI…';
      try {
        const names=await bridge.artModels();
        if(names.length===1) localStorage.setItem(key,names[0]);
        show(names);
        if(!select.value) localStorage.removeItem(key);
        status.textContent=names.length===1?'Connected. '+names[0]+' is ready for Revi.':names.length?'Connected. Choose a model.':'Connected. Add an SDXL model (.safetensors), then press Find again.';
      } catch {
        status.textContent='Cannot reach ComfyUI. Check port 8188, browser local network permission and the allowed origin '+location.origin+'.';
      } finally {find.disabled=false;}
    };
  }
  return {model,find,request,setup,bind};
})();

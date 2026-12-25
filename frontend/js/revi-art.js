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
    const q = input.trim().replace(/^(?:(?:hey )?revi[, ]+|please |(?:can|could|would) you )+/i,'');
    const match = q.match(/^(?:(?:generate|create|make|render|draw|paint)(?: me)? (?:an? |the )?(?:image|picture|illustration|painting|photo|drawing|artwork)(?: (?:of|showing|depicting|for))?|(?:draw|paint)(?: me)?)(?:[\s,:]+(.*)|[?.!]*)$/is);
    return match ? (match[1] || '').trim().replace(/\?$/,'') : null;
  }
  const setup = () => `<details class="noe-more" id="noe-art"><summary>Image generation · ComfyUI</summary>
    <p>Draw with an SDXL checkpoint on this computer. ComfyUI keeps prompts and output files locally, even in temporary chat.</p>
    <p><a href="docs/local-setup.html#revi-art" target="_blank" rel="noopener">Windows setup guide</a></p>
    <button type="button" class="noe-chip" id="art-find">Find checkpoints</button>
    <label for="art-model">SDXL checkpoint</label>
    <select id="art-model"></select><p role="status" id="art-status"></p>
    <small>Try “Generate an image of Tokyo at night”.</small></details>`;
  function bind(root, bridge) {
    const find=root.querySelector('#art-find'), select=root.querySelector('#art-model'), status=root.querySelector('#art-status');
    const show = names => {
      const current=model();
      select.replaceChildren(new Option('Choose a checkpoint',''), ...names.map(n=>new Option(n,n)));
      select.value=names.includes(current)?current:'';
    };
    show(model()?[model()]:[]);
    select.onchange=()=>{
      if (select.value) localStorage.setItem(key,select.value); else localStorage.removeItem(key);
      status.textContent=select.value?'Selected for Revi on this device.':'Choose an SDXL checkpoint.';
    };
    find.onclick=async()=>{
      find.disabled=true; status.textContent='Checking port 8188…';
      try {
        const names=await bridge.artModels();
        if(names.length===1) localStorage.setItem(key,names[0]);
        show(names);
        if(!select.value) localStorage.removeItem(key);
        status.textContent=names.length===1?'Connected. '+names[0]+' is ready for Revi.':names.length?'Connected. Select an SDXL model.':'Connected. Add a .safetensors checkpoint and check again.';
      } catch {
        status.textContent='Cannot reach ComfyUI. Check port 8188, browser local network permission and the allowed origin '+location.origin+'.';
      } finally {find.disabled=false;}
    };
  }
  return {model,find,request,setup,bind};
})();

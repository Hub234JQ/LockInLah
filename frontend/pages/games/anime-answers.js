const animeAnswerKey=text=>text.normalize('NFKC').toLowerCase().replace(/[^\p{L}\p{N}]/gu,'');
function animeTitleSuggestions(titles,query){
  const key=animeAnswerKey(query);
  if(key.length<2)return [];
  return titles.flatMap(title=>{
    const candidate=animeAnswerKey(title);
    if(candidate.startsWith(key))return [{title,rank:0}];
    if(candidate.includes(key))return [{title,rank:1}];
    if(key.length<4||candidate.length<key.length-1)return [];
    // Match a partial title with one wrong, missing, or extra character.
    const first=[...key].findIndex((letter,index)=>letter!==candidate[index]);
    const rest=key.slice(first+1),tail=candidate.slice(first);
    return tail.startsWith(rest)||tail.slice(1).startsWith(rest)||tail.slice(1).startsWith(key.slice(first))
      ?[{title,rank:2}]:[];
  }).sort((a,b)=>a.rank-b.rank||a.title.localeCompare(b.title)).slice(0,6).map(match=>match.title);
}
function mountAnimeTitleInput(run){
  const input=app.querySelector('#uq-answer');
  if(!input)return;
  const list=app.querySelector('#uq-title-options');
  let options=[],selected=-1;
  const close=()=>{
    list.hidden=true;input.setAttribute('aria-expanded','false');
    input.removeAttribute('aria-activedescendant');selected=-1;
  };
  const show=()=>{
    options=animeTitleSuggestions(run.titles,input.value);
    if(!options.length){close();return}
    selected=-1;input.removeAttribute('aria-activedescendant');
    list.innerHTML=options.map((title,index)=>`<li id="uq-match-${index}" role="option" aria-selected="false" data-uq-match="${index}">${esc(title)}</li>`).join('');
    list.hidden=false;input.setAttribute('aria-expanded','true');
  };
  const choose=index=>{
    input.value=options[index];run.typed=input.value;
    input.focus();close();
  };
  input.addEventListener('input',()=>{run.typed=input.value;show()});
  input.addEventListener('focus',show);
  input.addEventListener('blur',close);
  input.addEventListener('keydown',event=>{
    if(event.key==='Escape'&&!list.hidden){event.preventDefault();close();return}
    if(event.key==='Enter'&&!list.hidden&&selected>=0){event.preventDefault();choose(selected);return}
    if(event.key!=='ArrowDown'&&event.key!=='ArrowUp')return;
    if(list.hidden)show();
    if(list.hidden)return;
    event.preventDefault();
    selected=selected<0?(event.key==='ArrowDown'?0:options.length-1)
      :(selected+(event.key==='ArrowDown'?1:-1)+options.length)%options.length;
    const option=list.children[selected];
    for(const child of list.children)child.setAttribute('aria-selected',child===option);
    input.setAttribute('aria-activedescendant',option.id);
    option.scrollIntoView({block:'nearest'});
  });
  list.addEventListener('mousedown',event=>event.preventDefault());
  list.addEventListener('click',event=>{
    const option=event.target.closest('[data-uq-match]');
    if(option)choose(Number(option.dataset.uqMatch));
  });
}

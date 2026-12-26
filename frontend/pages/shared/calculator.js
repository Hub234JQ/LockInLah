/* Arithmetic only: the calculator never evaluates JavaScript. */
function calculate(text){
  const src=String(text??'').replace(/×/g,'*').replace(/÷/g,'/').replace(/−/g,'-').replace(/(?<=\d),(?=\d)/g,'');
  let i=0;
  function take(token){
    while(/\s/.test(src[i]||''))i++;
    if(src[i]!==token)return false;
    i++;return true;
  }
  function atom(){
    let value;
    while(/\s/.test(src[i]||''))i++;
    /* functions: √ or sqrt, ln, log (base 10), exp */
    const fn=/^(sqrt|√|ln|log|exp)/i.exec(src.slice(i));
    if(fn){i+=fn[0].length;const x=factor(),f=fn[0].toLowerCase();
      if((f==='sqrt'||f==='√')&&x<0)throw new Error('Cannot take the square root of a negative number.');
      if((f==='ln'||f==='log')&&x<=0)throw new Error('Log needs a number above 0.');
      value=f==='ln'?Math.log(x):f==='log'?Math.log10(x):f==='exp'?Math.exp(x):Math.sqrt(x);}
    else if(take('(')){value=sum();if(!take(')'))throw new Error('Close the parentheses.');}
    else{
      const number=/^(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?/i.exec(src.slice(i));
      if(!number)throw new Error('Enter a number or an expression in parentheses.');
      i+=number[0].length;value=Number(number[0]);
    }
    while(take('%'))value/=100;
    return value;
  }
  function factor(){
    if(take('+'))return factor();if(take('-'))return -factor();
    const value=atom();return take('^')?value**factor():value;
  }
  function product(){
    let value=factor();
    for(;;){
      if(take('*'))value*=factor();
      else if(take('/')){const divisor=factor();if(!divisor)throw new Error('Cannot divide by zero.');value/=divisor;}
      else{
        while(/\s/.test(src[i]||''))i++;
        if(src[i]==='('||/^(?:sqrt|√|ln|log|exp)/i.test(src.slice(i)))value*=factor();
        else return value;
      }
    }
  }
  function sum(){
    let value=product();
    for(;;){if(take('+'))value+=product();else if(take('-'))value-=product();else return value;}
  }
  const result=sum();
  if(src.slice(i).trim())throw new Error('Check the operators between numbers.');
  if(!Number.isFinite(result))throw new Error('This result is outside the calculator’s range.');
  return String(Number(result.toPrecision(12)));
}

const calcState={input:'',message:'',recent:[]};
/* drag to move a floating button or panel; the spot is saved per item. A short tap still works as a click. */
/* temp=true: the spot is kept only until the page reloads (the menu bubble goes back to the bottom-right corner on refresh) */
const POS_MEM={};
function dragMove(el,key,handle,temp,{active=()=>true,signal,grab=el,onDrop,movable=()=>true}={}){
  const K=()=>typeof key==='function'?key():key;
  let d=null;
  const store=temp?{get:k=>POS_MEM[k]||null,set:(k,v)=>{POS_MEM[k]=v},del:k=>{delete POS_MEM[k]}}:{get:k=>ls.get(k,null),set:(k,v)=>ls.set(k,v),del:k=>ls.del(k)};
  if(temp)ls.del(K());
  const clampTo=(x,y)=>{const w=el.offsetWidth,h=el.offsetHeight;Object.assign(el.style,{left:Math.max(4,Math.min(innerWidth-w-4,x))+'px',top:Math.max(4,Math.min(innerHeight-h-4,y))+'px',right:'auto',bottom:'auto'})};
  el._place=()=>{const p=store.get(K());if(!p||el.hidden||el.hasAttribute('data-docked')||!active())return;clampTo(p.x*innerWidth-el.offsetWidth/2,p.y*innerHeight-el.offsetHeight/2)};
  el._reset=()=>{store.del(K());['left','top','right','bottom'].forEach(k=>el.style[k]='')};
  el.addEventListener('pointerdown',e=>{if(e.button>0||el.hasAttribute('data-docked')||!active()||!movable())return;if(handle&&(!e.target.closest(handle)||e.target.closest('button,input')))return;const r=el.getBoundingClientRect();d={sx:e.clientX,sy:e.clientY,dx:e.clientX-r.left,dy:e.clientY-r.top,moved:false,id:e.pointerId};try{grab.setPointerCapture(e.pointerId)}catch(x){}});
  el.addEventListener('pointermove',e=>{if(!d)return;if(!d.moved){if(Math.hypot(e.clientX-d.sx,e.clientY-d.sy)<6)return;d.moved=true;el.classList.add('dragging')}e.preventDefault();clampTo(e.clientX-d.dx,e.clientY-d.dy)});
  el.addEventListener('pointerup',event=>{if(!d)return;if(d.moved){const r=el.getBoundingClientRect();store.set(K(),{x:(r.left+r.width/2)/innerWidth,y:(r.top+r.height/2)/innerHeight});el._dragEnd=Date.now();el.classList.remove('dragging');onDrop?.(event)}d=null});
  el.addEventListener('pointercancel',()=>{d=null;el.classList.remove('dragging')});
  el.addEventListener('click',e=>{if(Date.now()-(el._dragEnd||0)<400){e.stopPropagation();e.preventDefault()}},true);
  addEventListener('resize',()=>el._place(),{signal});
}
/* Calc button: where you dragged it, else next to AI; with the chat open it sits just beside the chat window */
function placeCalc(){
  const calc=document.getElementById('calcfab'),pan=document.getElementById('chatpanel');if(!calc||calc.hidden)return;
  if(ls.get('amlq-pos-calcfab',null))return calc._place?.();
  ['left','top','right','bottom'].forEach(k=>calc.style[k]='');
  if(!pan||pan.hidden)return;
  const r=pan.getBoundingClientRect(),w=calc.offsetWidth||80,bottom=Math.max(8,innerHeight-r.bottom)+'px';
  if(r.left>=w+20)Object.assign(calc.style,{right:(innerWidth-r.left+10)+'px',left:'auto',bottom,top:'auto'});
  else Object.assign(calc.style,{left:Math.min(innerWidth-w-8,r.right+10)+'px',right:'auto',bottom,top:'auto'});
}
addEventListener('resize',()=>setTimeout(placeCalc,150));
function closeCalculator(restoreFocus=false,keepPin=false){
  const panel=document.getElementById('calc-panel'),launcher=document.getElementById('calcfab');
  if(!panel||panel.hidden)return;
  panel.hidden=true;launcher?.setAttribute('aria-expanded','false');
  if(!keepPin&&!UTILITY_MOBILE.matches)ls.set(toolPinKey(panel.id),false);
  refreshUtilityOrder();
  if(restoreFocus)launcher?.focus({preventScroll:true});
}
function calculator(){
  let panel=document.getElementById('calc-panel');
  if(!panel){
    panel=document.createElement('aside');panel.id='calc-panel';panel.className='calculator';
    panel.setAttribute('role','dialog');panel.setAttribute('aria-labelledby','calc-title');
    panel.addEventListener('click',e=>{
      const action=e.target.closest('button');
      if(action?.id==='calc-close')closeCalculator(true);
      else if(action?.dataset.calcUse!=null){calcState.input=action.dataset.calcUse;calcState.message='';calculator();document.getElementById('calc-input').focus()}
      else if(action?.dataset.calc)calculatorInput(action.dataset.calc);
    });
    panel.addEventListener('input',e=>{if(e.target.id==='calc-input')calcState.input=e.target.value});
    document.body.append(panel);dragMove(panel,'amlq-pos-calc','.calculator-head[data-floating]');
    panel.addEventListener('dblclick',e=>{if(e.target.closest('[data-floating]')&&!e.target.closest('button'))panel._reset()});
  }
  panel.hidden=false;requestAnimationFrame(()=>panel._place());
  document.getElementById('calcfab')?.setAttribute('aria-expanded','true');
  const keys=[['(', 'Open parentheses'],[')', 'Close parentheses'],['⌫','Delete last character'],['C','Clear'],['7'],['8'],['9'],['÷','Divide'],['4'],['5'],['6'],['×','Multiply'],['1'],['2'],['3'],['−','Subtract'],['0'],['.','Decimal point'],['^','Power'],['+','Add'],['%','Percent'],['√','Square root'],['=','Equals']];
  panel.innerHTML=`<header class="calculator-head"><h2 id="calc-title">Calculator</h2><div class="tool-header-actions"><button class="chip" id="calc-close" type="button" aria-label="Close calculator">✕</button></div></header>
    <section class="zone"><div class="calc-screen">${calcState.recent.length?`<div class="calc-hist" aria-label="Recent calculations">${calcState.recent.slice(0,3).reverse().map(x=>{const ans=x.split(' = ').pop();return `<button type="button" data-calc-use="${esc(ans)}" title="Use ${esc(ans)}">${esc(x)}</button>`}).join('')}</div>`:''}<input id="calc-input" type="text" maxlength="100" autocomplete="off" spellcheck="false" inputmode="decimal" aria-label="Expression" value="${esc(calcState.input)}" placeholder="0"></div>
    <div class="calc-pad">${keys.map(([key,label])=>`<button class="btn ${key==='='?'':'alt'}" type="button" data-calc="${key}" ${label?`aria-label="${label}"`:''} ${key==='='?'style="grid-column:span 2"':''}>${key}</button>`).join('')}</div>
    <p class="mut calc-msg" role="status">${esc(calcState.message||(calcState.recent.length?'Tap an earlier answer to use it again.':'50% = 0.5 · √ or sqrt, ln, log, exp work too.'))}</p></section>`;
  dockUtilityPanel(panel,toolShouldPin(panel.id));
}

function calculatorInput(key){
  const input=document.getElementById('calc-input');
  if(!input)return;
  calcState.input=input.value;
  calcState.message='';
  if(key==='='){
    if(!calcState.input.trim())return;
    try{
      const answer=calculate(calcState.input);
      calcState.recent.unshift(`${calcState.input} = ${answer}`);calcState.recent.length=Math.min(calcState.recent.length,5);
      calcState.input=answer;calcState.message='';
    }catch(error){calcState.message=error.message}
    calculator();document.getElementById('calc-input').focus();return;
  }
  if(key==='C')input.value='';
  else{
    const start=input.selectionStart??input.value.length,end=input.selectionEnd??start;
    if(key==='⌫')input.setRangeText('',start===end?Math.max(0,start-1):start,end,'end');
    else if(input.value.length-(end-start)<100)input.setRangeText(key,start,end,'end');
  }
  calcState.input=input.value;input.focus();
}


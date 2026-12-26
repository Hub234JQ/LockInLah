/* ---------- formulas in notes: $x^2$ in a line and $$ … $$ on its own, drawn with the browser's own MathML ---------- */
const TEX_SIGN=Object.fromEntries((
'alpha α|beta β|gamma γ|delta δ|epsilon ϵ|varepsilon ε|zeta ζ|eta η|theta θ|vartheta ϑ|iota ι|kappa κ|lambda λ|mu μ|nu ν|xi ξ|pi π|rho ρ|sigma σ|tau τ|upsilon υ|phi ϕ|varphi φ|chi χ|psi ψ|omega ω|'+
'Gamma Γ|Delta Δ|Theta Θ|Lambda Λ|Xi Ξ|Pi Π|Sigma Σ|Phi Φ|Psi Ψ|Omega Ω|infty ∞|partial ∂|nabla ∇|ell ℓ|hbar ℏ|emptyset ∅|dots …|ldots …|cdots ⋯|vdots ⋮|ddots ⋱|prime ′|top ⊤|bot ⊥|'+
'times ×|div ÷|cdot ⋅|pm ±|mp ∓|ast ∗|star ⋆|circ ∘|bullet ∙|oplus ⊕|otimes ⊗|odot ⊙|le ≤|leq ≤|ge ≥|geq ≥|ne ≠|neq ≠|approx ≈|sim ∼|simeq ≃|equiv ≡|propto ∝|ll ≪|gg ≫|in ∈|notin ∉|ni ∋|subset ⊂|subseteq ⊆|supset ⊃|supseteq ⊇|cup ∪|cap ∩|setminus ∖|'+
'to →|rightarrow →|leftarrow ←|Rightarrow ⇒|Leftarrow ⇐|leftrightarrow ↔|Leftrightarrow ⇔|iff ⇔|implies ⇒|mapsto ↦|uparrow ↑|downarrow ↓|forall ∀|exists ∃|neg ¬|land ∧|wedge ∧|lor ∨|vee ∨|mid ∣|parallel ∥|perp ⊥|angle ∠|triangle △|therefore ∴|because ∵|'+
'sum ∑|prod ∏|coprod ∐|int ∫|iint ∬|oint ∮|bigcup ⋃|bigcap ⋂|langle ⟨|rangle ⟩|lfloor ⌊|rfloor ⌋|lceil ⌈|rceil ⌉|lVert ‖|rVert ‖|Vert ‖|lvert ||rvert ||vert |').split(/\|(?=[a-zA-Z])/).map(x=>{const i=x.indexOf(' ');return [x.slice(0,i),x.slice(i+1).replace(/\|+$/,'')||'|']}));
const TEX_BIG=new Set(['sum','prod','coprod','bigcup','bigcap','lim','max','min','sup','inf','argmax','argmin']);
const TEX_WORD=new Set('log ln exp sin cos tan sec csc cot sinh cosh tanh arcsin arccos arctan det dim ker deg gcd Pr lim max min sup inf argmax argmin'.split(' '));
const TEX_ACCENT={hat:'^',widehat:'^',bar:'¯',overline:'¯',vec:'→',tilde:'~',widetilde:'~',dot:'˙',ddot:'¨'};
const TEX_FONT={mathbf:'bold',boldsymbol:'bold',bm:'bold',textbf:'bold',mathrm:'normal',text:'normal',textit:'italic',operatorname:'normal',mathbb:'double-struck',mathcal:'script',mathsf:'normal',mathtt:'normal'};
const TEX_BB={R:'ℝ',N:'ℕ',Z:'ℤ',Q:'ℚ',C:'ℂ',E:'𝔼',P:'ℙ',1:'𝟙'};
const TEX_ENV={pmatrix:['(',')'],bmatrix:['[',']'],vmatrix:['|','|'],Bmatrix:['{','}'],cases:['{',''],matrix:['',''],aligned:['',''],align:['',''],'align*':['',''],array:['',''],split:['',''],gathered:['','']};
function texHTML(src,block=false){
  const s=String(src??'').trim();
  if(!s)return '';
  const tk=s.match(/\\[a-zA-Z]+\*?|\\.|[{}^_&]|\d+(?:\.\d+)?|\s+|[^\s]/gu)||[];let at=0,deep=0;
  const mo=(c,x='')=>`<mo${x}>${esc(c)}</mo>`,row=a=>a.length===1?a[0]:`<mrow>${a.join('')}</mrow>`,skip=()=>{while(/^\s+$/.test(tk[at]||''))at++};
  const plain=()=>{skip();if(tk[at]!=='{')return tk[at++]||'';let n=0,out='';do{const t=tk[at++];if(t==='{'){if(n++)out+=t}else if(t==='}'){if(--n)out+=t}else out+=t??''}while(n&&at<tk.length);return out};
  const one=()=>{skip();if(tk[at]==='{'){at++;const r=line(['}']);at++;return row(r)}return atom()||'<mrow></mrow>'};
  const side=()=>{skip();const t=tk[at++]||'';return t==='.'?'':t[0]==='\\'?TEX_SIGN[t.slice(1)]||({'\\{':'{','\\}':'}','\\|':'‖'})[t]||'':t};
  function atom(){
    skip();const t=tk[at++];if(t===undefined)return '';
    if(t==='{'){const r=line(['}']);at++;return row(r)}
    if(/^\d/.test(t))return `<mn>${t}</mn>`;
    if(/^\p{L}$/u.test(t))return `<mi>${esc(t)}</mi>`;
    if(t==="'")return mo('′');
    if(t[0]!=='\\')return mo(t==='-'?'−':t==='*'?'∗':t,/[()[\]|]/.test(t)?' stretchy="false"':'');
    const c=t.slice(1);
    if(/^[dt]?frac$/.test(c)){const a=one(),b=one();return `<mfrac>${a}${b}</mfrac>`}
    if(c==='binom'){const a=one(),b=one();return `<mrow>${mo('(')}<mfrac linethickness="0">${a}${b}</mfrac>${mo(')')}</mrow>`}
    if(c==='sqrt'){skip();if(tk[at]==='['){at++;const n=row(line([']']));at++;return `<mroot>${one()}${n}</mroot>`}return `<msqrt>${one()}</msqrt>`}
    if(TEX_ACCENT[c])return `<mover accent="true">${one()}${mo(TEX_ACCENT[c],/^(?:over|wide)/.test(c)?'':' stretchy="false"')}</mover>`;
    if(c==='underbrace'||c==='overbrace'){const u=c[0]==='u';return `<m${u?'under':'over'}>${one()}${mo(u?'⏟':'⏞')}</m${u?'under':'over'}>`}
    if(TEX_FONT[c]){const w=plain().trim();return c==='mathbb'?`<mi mathvariant="normal">${esc([...w].map(x=>TEX_BB[x]||x).join(''))}</mi>`:TEX_FONT[c]==='bold'&&/\\/.test(w)?`<mrow style="font-weight:700">${texRow(w)}</mrow>`:c==='text'||c==='textit'||c==='textbf'?`<mtext${c==='textbf'?' style="font-weight:700"':''}>${esc(w.replace(/ /g,' '))}</mtext>`:`<mi mathvariant="normal"${TEX_FONT[c]==='bold'?' style="font-weight:700"':c==='mathcal'?' style="font-family:cursive;font-style:italic"':''}>${esc(w)}</mi>`}
    if(c==='left'){const a=side(),r=line(['\\right']);at++;const b=side();return `<mrow>${a?mo(a):''}${r.join('')}${b?mo(b):''}</mrow>`}
    if(c==='begin'){const e=plain();if(e==='array')plain();const [a,b]=TEX_ENV[e]||['',''],rows=[[]];let cell=[];
      while(at<tk.length&&tk[at]!=='\\end'){const x=tk[at];if(x==='&'){at++;rows.at(-1).push(row(cell));cell=[]}else if(x==='\\\\'){at++;rows.at(-1).push(row(cell));cell=[];rows.push([])}else cell.push(...line(['&','\\\\','\\end']))}
      at++;plain();if(cell.length||rows.at(-1).length)rows.at(-1).push(row(cell));
      const left=/^(?:cases|align|split)/.test(e);return `<mrow>${a?mo(a):''}<mtable${left?' columnalign="left"':''}>${rows.filter(r=>r.length).map(r=>`<mtr>${r.map((x,i)=>`<mtd${left?` style="text-align:${/^(?:align|split)/.test(e)&&i%2===0?'right':'left'}"`:''}>${x}</mtd>`).join('')}</mtr>`).join('')}</mtable>${b?mo(b):''}</mrow>`}
    if(/^[,:;! ]$/.test(c))return `<mspace width="${c==='!'?'0':c===' '?'.3':'.2'}em"/>`;
    if(c==='quad'||c==='qquad')return `<mspace width="${c==='quad'?1:2}em"/>`;
    if(c==='\\')return '<mspace linebreak="newline"/>';
    if(TEX_WORD.has(c))return `<mi>${c==='argmax'||c==='argmin'?c.slice(0,3)+' '+c.slice(3):c}</mi>`;
    if(TEX_SIGN[c])return /^[a-zA-Z]+$/.test(c)&&/\p{L}/u.test(TEX_SIGN[c])&&c!=='ell'?`<mi>${TEX_SIGN[c]}</mi>`:mo(TEX_SIGN[c]);
    if(/^(?:big|Big|bigg|Bigg)[lr]?$|^(?:displaystyle|limits|nolimits|textstyle|label|tag|nonumber)\*?$/.test(c))return '';
    return /^[a-zA-Z]/.test(c)?`<mtext>${esc(c)}</mtext>`:mo(c);
  }
  function line(end){
    const out=[];if(++deep>60)return out;
    for(;;){
      skip();if(at>=tk.length||end.includes(tk[at]))break;
      if(!end.length&&/^[}&]$/.test(tk[at])){at++;continue}
      const name=(tk[at]||'').slice(1),big=block&&tk[at][0]==='\\'&&TEX_BIG.has(name);
      let base=/^[\^_]$/.test(tk[at])?'<mrow></mrow>':atom(),lo='',hi='';
      for(;;){skip();if(tk[at]==='_'&&!lo){at++;lo=one()}else if(tk[at]==='^'&&!hi){at++;hi=one()}else if(tk[at]==="'"&&!hi){at++;hi=mo('′')}else break}
      if(!base&&!lo&&!hi)continue;
      out.push(lo&&hi?(big?`<munderover>${base}${lo}${hi}</munderover>`:`<msubsup>${base}${lo}${hi}</msubsup>`):lo?(big?`<munder>${base}${lo}</munder>`:`<msub>${base}${lo}</msub>`):hi?(big?`<mover>${base}${hi}</mover>`:`<msup>${base}${hi}</msup>`):base);
    }
    deep--;return out;
  }
  const texRow=s=>texHTML(s,'row');
  const body=line([]).join('');
  return block==='row'?body:`<math class="obs-math"${block?' display="block"':''} title="${esc(s)}"><mrow>${body}</mrow></math>`;
}

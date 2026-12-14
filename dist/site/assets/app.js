/* ============================================================
   Motor del sitio: dibuja páginas, quizzes y actividades interactivas.
   Funciona igual como sitio completo (mode:'site') o como
   fragmento para incrustar en Google Sites (mode:'embed').
   ============================================================ */
(function(){
'use strict';
const $ = (s,r=document)=>r.querySelector(s);
const $$ = (s,r=document)=>Array.from(r.querySelectorAll(s));
const shuffle = a=>{a=a.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
const store = {
  get(k){try{return localStorage.getItem('ca4:'+k)}catch(e){return null}},
  set(k,v){try{localStorage.setItem('ca4:'+k,v)}catch(e){}}
};
const NOTE = {tip:['','Dato útil'],warn:['warn','Cuidado'],safe:['safe','Seguridad'],bad:['bad','Error común']};

/* ---------------- QUIZ ---------------- */
function quiz(el, items, opt={}){
  let i=0, score=0;
  const order = shuffle(items.map((_,k)=>k));
  function show(){
    if(i>=items.length) return end();
    const it = items[order[i]];
    const opts = shuffle(it.o.map((t,k)=>({t,k})));
    el.innerHTML = `<div class="quiz-box">
      <div class="q-top"><span>${opt.label||'Pregunta'} ${i+1} de ${items.length}</span><span>${score} acierto${score===1?'':'s'}</span></div>
      <div class="progress"><i style="width:${i/items.length*100}%"></i></div>
      ${it.ctx?`<div class="q-ctx">${it.ctx}</div>`:''}
      <div class="q-text">${it.q}</div>
      <div class="opts">${opts.map(o=>`<button class="opt" data-k="${o.k}">${o.t}</button>`).join('')}</div>
      <div class="why"></div>
      <div style="margin-top:12px;text-align:right"><button class="btn dark sm next" style="display:none">${i+1<items.length?'Siguiente →':'Ver resultado'}</button></div>
    </div>`;
    $$('.opt',el).forEach(b=>b.addEventListener('click',()=>{
      const k = +b.dataset.k, good = k===it.a;
      $$('.opt',el).forEach(x=>{x.disabled=true; if(+x.dataset.k===it.a) x.classList.add('right')});
      if(good) score++; else b.classList.add('wrong');
      const w = $('.why',el);
      w.innerHTML = (good?'<b>¡Correcto!</b> ':'<b>No exactamente.</b> ')+(it.why||'');
      w.classList.add('on');
      $('.next',el).style.display='inline-flex';
    }));
    $('.next',el).addEventListener('click',()=>{i++;show()});
  }
  function end(){
    const pct = Math.round(score/items.length*100);
    const [medal,msg] = pct===100?['','¡Perfecto! Dominas el tema.']:pct>=70?['','¡Muy bien! Estás listo para la práctica.']:pct>=50?['','Vas bien, repasa los puntos que fallaste.']:['','Repasa el contenido y vuelve a intentarlo.'];
    if(opt.key){const prev=+store.get('q:'+opt.key)||0; if(pct>prev) store.set('q:'+opt.key,pct)}
    el.innerHTML = `<div class="quiz-box result"><div class="score">${score}/${items.length}</div><p><b>${pct}%</b> · ${msg}</p><button class="btn dark">Intentar de nuevo</button></div>`;
    $('.btn',el).addEventListener('click',()=>{i=0;score=0;show()});
  }
  show();
}

/* ---------------- EMPAREJAR ---------------- */
function match(el,g){
  const L = g.pairs.map((p,i)=>({t:p[0],i}));
  const R = shuffle(g.pairs.map((p,i)=>({t:p[1],i})));
  let sel=null, ok=0, tries=0;
  el.innerHTML = `<div class="match"><div class="col" data-s="l">${L.map(x=>`<button class="mchip" data-i="${x.i}">${x.t}</button>`).join('')}</div><div class="col" data-s="r">${R.map(x=>`<button class="mchip" data-i="${x.i}">${x.t}</button>`).join('')}</div></div>
  <div class="stat-row"><span>Parejas: <b class="ok">0</b>/${g.pairs.length}</span><span>Intentos: <b class="tr">0</b></span><span class="fin"></span></div>`;
  $$('.mchip',el).forEach(b=>b.addEventListener('click',()=>{
    if(b.classList.contains('ok')) return;
    const side = b.parentElement.dataset.s;
    if(!sel || sel.side===side){
      $$('.mchip.sel',el).forEach(x=>x.classList.remove('sel'));
      b.classList.add('sel'); sel={side,i:+b.dataset.i,b}; return;
    }
    tries++; $('.tr',el).textContent=tries;
    if(sel.i===+b.dataset.i){
      sel.b.classList.remove('sel'); sel.b.classList.add('ok'); b.classList.add('ok'); ok++;
      $('.ok',el).textContent=ok;
      if(ok===g.pairs.length) $('.fin',el).innerHTML='<b>¡Completado!</b> '+(tries===ok?'Sin errores ':'Con '+(tries-ok)+' error(es).');
    }else{
      [sel.b,b].forEach(x=>{x.classList.add('shake');setTimeout(()=>x.classList.remove('shake'),400)});
      sel.b.classList.remove('sel');
    }
    sel=null;
  }));
}

/* ---------------- ORDENAR ---------------- */
function order(el,g){
  let arr;
  const mix = ()=>{do{arr=shuffle(g.items.map((t,i)=>({t,i})))}while(arr.every((x,k)=>x.i===k)&&arr.length>1)};
  mix();
  function draw(res){
    el.innerHTML = `<ol class="order">${arr.map((x,k)=>`<li class="${res?(x.i===k?'ok':'bad'):''}"><span class="num">${k+1}</span><span class="tx">${x.t}</span><span class="mv"><button data-k="${k}" data-d="-1" aria-label="Subir">▲</button><button data-k="${k}" data-d="1" aria-label="Bajar">▼</button></span></li>`).join('')}</ol>
    <div style="display:flex;gap:10px;flex-wrap:wrap;margin-top:10px"><button class="btn dark sm chk">Comprobar orden</button><button class="btn line sm mx">Mezclar</button></div><div class="stat-row"><span class="fin"></span></div>`;
    $$('.mv button',el).forEach(b=>b.addEventListener('click',()=>{
      const k=+b.dataset.k, d=+b.dataset.d, j=k+d; if(j<0||j>=arr.length) return;
      [arr[k],arr[j]]=[arr[j],arr[k]]; draw();
    }));
    $('.chk',el).addEventListener('click',()=>{
      draw(true);
      const good = arr.filter((x,k)=>x.i===k).length;
      $('.fin',el).innerHTML = good===arr.length?'<b>¡Orden correcto!</b>':`Vas ${good} de ${arr.length} en su lugar. Los rojos están mal ubicados.`;
    });
    $('.mx',el).addEventListener('click',()=>{mix();draw()});
  }
  draw();
}

/* ---------------- CLASIFICAR ---------------- */
function classify(el,g){
  let q, i, score, busy;
  function start(){q=shuffle(g.items);i=0;score=0;busy=false;show()}
  function show(){
    if(i>=q.length){
      el.innerHTML=`<div class="result"><div class="score">${score}/${q.length}</div><p>${score===q.length?'¡Clasificación perfecta!':'Repasa las categorías y vuelve a intentarlo.'}</p><button class="btn dark">Intentar de nuevo</button></div>`;
      $('.btn',el).addEventListener('click',start); return;
    }
    el.innerHTML=`<div class="stat-row" style="margin:0 0 6px"><span>Elemento <b>${i+1}</b>/${q.length}</span><span>Aciertos: <b>${score}</b></span></div>
      <div class="cls-card">${q[i][0]}</div><div class="cls-opts">${g.cats.map((c,k)=>`<button class="btn dark" data-k="${k}">${c}</button>`).join('')}</div><div class="stat-row"><span class="fb"></span></div>`;
    $$('.cls-opts button',el).forEach(b=>b.addEventListener('click',()=>{
      if(busy) return; busy=true;
      const good=+b.dataset.k===q[i][1], card=$('.cls-card',el);
      card.classList.add(good?'flash-ok':'flash-bad');
      if(good) score++;
      $('.fb',el).innerHTML = good?'¡Correcto!':`Era: <b>${g.cats[q[i][1]]}</b>${q[i][2]?' — '+q[i][2]:''}`;
      setTimeout(()=>{i++;busy=false;show()}, good?650:1900);
    }));
  }
  start();
}

/* ---------------- MEMORIA ---------------- */
function flip(el,g){
  const cards = shuffle(g.pairs.flatMap((p,i)=>[{t:p[0],i,id:i+'a'},{t:p[1],i,id:i+'b'}]));
  let open=[], done=0, moves=0, lock=false;
  el.innerHTML = `<div class="memory">${cards.map((c,k)=>`<button class="mem" data-k="${k}"><div class="in"><div class="f">?</div><div class="b">${c.t}</div></div></button>`).join('')}</div><div class="stat-row"><span>Parejas: <b class="dn">0</b>/${g.pairs.length}</span><span>Movimientos: <b class="mv">0</b></span><span class="fin"></span></div>`;
  $$('.mem',el).forEach(b=>b.addEventListener('click',()=>{
    if(lock||b.classList.contains('flip')||b.classList.contains('done')) return;
    b.classList.add('flip'); open.push(b);
    if(open.length===2){
      moves++; $('.mv',el).textContent=moves; lock=true;
      const [a,c]=open.map(x=>cards[+x.dataset.k]);
      setTimeout(()=>{
        if(a.i===c.i){open.forEach(x=>{x.classList.remove('flip');x.classList.add('done')});done++;$('.dn',el).textContent=done;
          if(done===g.pairs.length) $('.fin',el).innerHTML='<b>¡Lo lograste!</b> en '+moves+' movimientos.'}
        else open.forEach(x=>x.classList.remove('flip'));
        open=[];lock=false;
      },a.i===c.i?350:900);
    }
  }));
}

/* ---------------- TERMINAL SIMULADA ---------------- */
function terminal(el,g){
  const keys = Object.keys(g.cmds);
  el.innerHTML = `${g.task?`<div class="note"><b class="t">Reto</b>${g.task}</div>`:''}
    <div class="cmd"><div class="bar"><i></i><i></i><i></i>&nbsp; ${g.shell||'Símbolo del sistema (simulado)'}</div><div class="out"></div><div class="in-row"><span>${g.prompt||'C:\\&gt;'}</span><input type="text" autocomplete="off" spellcheck="false" aria-label="Comando" placeholder="escribe un comando y presiona Enter"></div></div>
    <div class="chips">${keys.map(k=>`<button data-c="${k.replace(/"/g,'&quot;')}">${k.replace(/</g,'&lt;')}</button>`).join('')}${keys.includes('ayuda')?'':'<button data-c="ayuda">ayuda</button>'}</div>`;
  const out=$('.out',el), inp=$('input',el);
  const print = t=>{out.textContent += t+'\n'; out.scrollTop=out.scrollHeight};
  print(g.intro||'Simulador educativo. Escribe "ayuda" para ver los comandos disponibles.');
  function run(line){
    const t=line.trim(); if(!t) return;
    print((g.prompt||'C:\\>').replace('&gt;','>')+' '+t);
    const low=t.toLowerCase(), first=low.split(/\s+/)[0];
    if(first==='help'||first==='ayuda') print('Comandos disponibles:\n  '+keys.filter(k=>k!=='ayuda').join('\n  ')+'\n  cls  (limpia la pantalla)');
    else if(first==='cls'||first==='clear') out.textContent='';
    else if(g.cmds[low]) print(g.cmds[low]);
    else if(g.cmds[first]) print(g.cmds[first]);
    else print(`'${first}' no se reconoce o no está en este simulador. Escribe ayuda.`);
    print('');
  }
  inp.addEventListener('keydown',e=>{if(e.key==='Enter'){run(inp.value);inp.value=''}});
  $$('.chips button',el).forEach(b=>b.addEventListener('click',()=>{run(b.dataset.c);inp.focus()}));
}

/* ---------------- HOTSPOTS ---------------- */
function hotspot(el,g){
  const spots = ART.spots[g.art], svg = ART.map[g.art]();
  el.innerHTML = `<div class="hot"><div>${svg}</div><div class="info"><h4>Toca una pieza</h4><p>Selecciona cualquier componente del diagrama para ver qué hace y cómo reconocerlo.</p></div></div>
  <div class="stat-row"><span>Explorados: <b class="n">0</b>/${Object.keys(spots).length}</span></div>`;
  const seen=new Set();
  $$('[data-id]',el).forEach(n=>n.addEventListener('click',()=>{
    $$('[data-id]',el).forEach(x=>x.classList.remove('sel')); n.classList.add('sel');
    const s=spots[n.dataset.id]; if(!s) return;
    $('.info',el).innerHTML=`<h4>${s[0]}</h4><p>${s[1]}</p>`;
    seen.add(n.dataset.id); $('.n',el).textContent=seen.size;
  }));
}

/* ---------------- Juego genérico ---------------- */
/* ============================================================
   Juegos de mecánica distinta al quiz (se insertan dentro de app.js):
   semáforo, caza de errores, pizarrón (cuadrícula), ruleta,
   escenario (decisiones), armar (constructor) y caída (clasificar al vuelo).
   Comparten marcador (puntos, vidas, racha), sonido opcional y confeti.
   Respetan prefers-reduced-motion.
   ============================================================ */
const SND = {on:true};
let ACX = null;
const RM = ()=>!!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
function tone(f,d,type,v,when){
  if(!SND.on) return;
  try{
    ACX = ACX || new (window.AudioContext||window.webkitAudioContext)();
    const t=ACX.currentTime+(when||0), o=ACX.createOscillator(), g=ACX.createGain();
    o.type=type||'triangle'; o.frequency.setValueAtTime(f,t);
    g.gain.setValueAtTime(v||.07,t); g.gain.exponentialRampToValueAtTime(.001,t+d);
    o.connect(g); g.connect(ACX.destination); o.start(t); o.stop(t+d+.02);
  }catch(e){}
}
const sfx = {
  ok:()=>{tone(659,.12);tone(988,.2,'triangle',.07,.1)},
  bad:()=>{tone(220,.16,'sawtooth',.035);tone(160,.22,'sawtooth',.035,.1)},
  tap:()=>tone(740,.06),
  win:()=>[523,659,784,1047].forEach((f,i)=>tone(f,.22,'triangle',.07,i*.12))
};
const STAR = on=>`<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2l2.9 6.6 7.1.6-5.4 4.7 1.6 7L12 17.3 5.8 20.9l1.6-7L2 9.2l7.1-.6z" fill="${on?'#e07a2c':'#e6e8ee'}" stroke="#2e3340" stroke-width="1.2" stroke-linejoin="round"/></svg>`;
function confetti(host){
  if(RM()) return;
  const cv=document.createElement('canvas'); cv.className='ar-cf'; host.appendChild(cv);
  const w=cv.width=host.clientWidth||600, h=cv.height=host.clientHeight||400, cx=cv.getContext('2d');
  const cols=['#e07a2c','#f2a65a','#2e3340','#1e9e5a','#8a93a8'];
  let bits=Array.from({length:90},()=>({x:w/2,y:h/3,vx:(Math.random()-.5)*12,vy:-Math.random()*10-3,s:5+Math.random()*6,c:cols[Math.floor(Math.random()*cols.length)],r:Math.random()*6,l:80+Math.floor(Math.random()*40)}));
  (function loop(){
    cx.clearRect(0,0,w,h); bits=bits.filter(b=>b.l-->0);
    bits.forEach(b=>{b.vy+=.32;b.x+=b.vx;b.y+=b.vy;b.r+=.2;cx.save();cx.translate(b.x,b.y);cx.rotate(b.r);cx.fillStyle=b.c;cx.fillRect(-b.s/2,-b.s/4,b.s,b.s/2);cx.restore()});
    if(bits.length) requestAnimationFrame(loop); else cv.remove();
  })();
}
/* Marco común: marcador + escenario */
function arFrame(el,o){
  o=o||{};
  el.innerHTML=`<div class="ar ${o.cls||''}"><div class="ar-hud"><span class="ar-pill">Puntos <b class="pt">0</b></span>${o.lives?`<span class="ar-pill">Vidas <span class="lv">${'<i class="on"></i>'.repeat(o.lives)}</span></span>`:''}${o.streak?`<span class="ar-pill">Racha <b class="st">0</b></span>`:''}<button type="button" class="ar-snd">Sonido: ${SND.on?'sí':'no'}</button></div><div class="ar-stage"></div></div>`;
  const box=$('.ar',el), st=$('.ar-stage',el);
  $('.ar-snd',el).addEventListener('click',e=>{SND.on=!SND.on;e.target.textContent='Sonido: '+(SND.on?'sí':'no')});
  const F={box,st,pts:0,lives:o.lives||0,streak:0,
    add(n){F.pts+=n;$('.pt',el).textContent=F.pts},
    hit(){F.streak++;const s=$('.st',el);if(s)s.textContent=F.streak},
    miss(){F.streak=0;const s=$('.st',el);if(s)s.textContent=0;if(o.lives){F.lives--;$$('.lv i',el).forEach((d,k)=>d.classList.toggle('on',k<F.lives))}},
    dead(){return !!o.lives&&F.lives<=0}
  };
  return F;
}
function arEnd(F,o){
  const pct=o.total?Math.round(o.score/o.total*100):0, n=pct>=90?3:pct>=60?2:pct>0?1:0;
  const msg=o.msg||(pct>=90?'¡Excelente! Dominas este tema.':pct>=60?'¡Muy bien! Repasa lo que falló para llegar a la perfección.':'Vuelve al contenido de la semana y vuelve a intentarlo.');
  F.st.innerHTML=`<div class="ar-end"><div class="ar-stars">${[0,1,2].map(k=>STAR(k<n)).join('')}</div><div class="ar-big">${o.score}/${o.total}</div><p>${msg}</p>${o.review||''}<button class="btn dark" type="button">Intentar de nuevo</button></div>`;
  if(n>=2){sfx.win();confetti(F.box)}
  $('.btn',F.st).addEventListener('click',o.retry);
}
const fbHTML=(ok,t)=>`<div class="ar-banner ${ok?'ok':'bad'}"><b>${ok?'Correcto.':'No exactamente.'}</b> ${t||''}</div>`;

/* ---------------- SEMÁFORO: verde o rojo ---------------- */
function semaforo(el,g){
  const yes=g.yes||'Verdadero', no=g.no||'Falso';
  function start(){
    const F=arFrame(el,{lives:3,streak:1}), q=shuffle(g.items); let i=0, good=0;
    function show(){
      if(i>=q.length||F.dead()) return arEnd(F,{score:good,total:q.length,retry:start,msg:F.dead()?'Se acabaron las vidas. Repasa el contenido y vuelve a intentarlo.':null});
      const it=q[i];
      F.st.innerHTML=`<p class="ar-count">Tarjeta ${i+1} de ${q.length}</p><div class="ar-card">${it[3]?`<span class="ar-tag">${it[3]}</span>`:''}<p class="ar-say">${it[0]}</p></div><div class="ar-lights"><button class="ar-light g" data-v="1" type="button">${yes}</button><button class="ar-light r" data-v="0" type="button">${no}</button></div><div class="ar-fb" aria-live="polite"></div>`;
      $$('.ar-light',F.st).forEach(b=>b.addEventListener('click',()=>{
        const ok=(+b.dataset.v===1)===!!it[1];
        $$('.ar-light',F.st).forEach(x=>x.disabled=true); b.classList.add('on');
        if(ok){good++;F.hit();F.add(10+Math.min(F.streak-1,5)*2);sfx.ok()}else{F.miss();sfx.bad()}
        $('.ar-fb',F.st).innerHTML=fbHTML(ok,it[2])+`<button class="btn dark sm nx" type="button">${i+1<q.length&&!F.dead()?'Siguiente':'Ver resultado'}</button>`;
        $('.nx',F.st).addEventListener('click',()=>{i++;show()}); $('.nx',F.st).focus({preventScroll:true});
      }));
    }
    show();
  }
  start();
}

/* ---------------- CAZA DE ERRORES: toca lo que está mal ---------------- */
function caza(el,g){
  const rounds=g.rounds||[{ask:g.ask,parts:g.parts}];
  function start(){
    const F=arFrame(el,{}); let r=0, found=0, total=0, wrong=0;
    function show(){
      if(r>=rounds.length) return arEnd(F,{score:Math.max(0,found-wrong),total,retry:start});
      const R=rounds[r];
      F.st.innerHTML=`<p class="ar-count">Texto ${r+1} de ${rounds.length}</p><p class="ar-ask">${R.ask||g.ask||'Toca las partes que tienen un problema.'}</p><div class="ar-text">${R.parts.map((p,k)=>`<span class="tk" role="button" tabindex="0" data-k="${k}">${p[0]}</span>`).join(' ')}</div><div class="ar-row"><button class="btn dark sm chk" type="button">Revisar</button></div><div class="ar-fb" aria-live="polite"></div>`;
      const tk=$$('.tk',F.st), flip=t=>t.classList.toggle('pick');
      tk.forEach(t=>{t.addEventListener('click',()=>{if(!t.dataset.done){flip(t);sfx.tap()}});t.addEventListener('keydown',e=>{if((e.key==='Enter'||e.key===' ')&&!t.dataset.done){e.preventDefault();flip(t)}})});
      $('.chk',F.st).addEventListener('click',function(){
        let f=0,w=0,n=0,notes=[];
        tk.forEach((t,k)=>{const p=R.parts[k],bad=!!p[1],pick=t.classList.contains('pick');t.dataset.done=1;
          if(bad){n++;notes.push(`<li><b>${p[0]}</b> — ${p[2]||''}</li>`)}
          if(bad&&pick){f++;t.classList.add('hit')}else if(bad){t.classList.add('miss')}else if(pick){w++;t.classList.add('fa')}});
        found+=f;wrong+=w;total+=n;F.add(Math.max(0,f*10-w*5));
        (f===n&&w===0)?sfx.ok():sfx.bad();
        $('.ar-fb',F.st).innerHTML=`<div class="ar-banner ${f===n&&w===0?'ok':'bad'}"><b>Encontraste ${f} de ${n}${w?` y marcaste ${w} parte${w>1?'s':''} que no ten${w>1?'ían':'ía'} error`:''}.</b></div><ul class="ar-notes">${notes.join('')}</ul><button class="btn dark sm nx" type="button">${r+1<rounds.length?'Siguiente texto':'Ver resultado'}</button>`;
        this.style.display='none';
        $('.nx',F.st).addEventListener('click',()=>{r++;show()});
      });
    }
    show();
  }
  start();
}

/* ---------------- PIZARRÓN: selecciona en la cuadrícula ---------------- */
function cuadricula(el,g){
  function start(){
    const F=arFrame(el,{cls:'board'}), q=shuffle(g.rounds); let r=0, perfect=0;
    function show(){
      if(r>=q.length) return arEnd(F,{score:perfect,total:q.length,retry:start});
      const R=q[r], cells=shuffle(R.cells);
      F.st.innerHTML=`<p class="ar-count">Ronda ${r+1} de ${q.length}</p><p class="ar-ask">${R.ask}</p><div class="grid9">${cells.map((c,k)=>`<button type="button" class="cell" data-k="${k}">${c[0]}</button>`).join('')}</div><div class="ar-row"><button class="btn sm chk" type="button">Comprobar</button></div><div class="ar-fb" aria-live="polite"></div>`;
      $$('.cell',F.st).forEach(b=>b.addEventListener('click',()=>{if(!b.dataset.done){b.classList.toggle('pick');sfx.tap()}}));
      $('.chk',F.st).addEventListener('click',function(){
        let right=0,bad=0,miss=0;
        $$('.cell',F.st).forEach((b,k)=>{const want=!!cells[k][1],pick=b.classList.contains('pick');b.dataset.done=1;
          if(want&&pick){right++;b.classList.add('ok')}else if(want){miss++;b.classList.add('miss')}else if(pick){bad++;b.classList.add('bad')}});
        const ok=!miss&&!bad; if(ok) perfect++;
        F.add(Math.max(0,right*10-bad*5)); ok?sfx.ok():sfx.bad();
        $('.ar-fb',F.st).innerHTML=fbHTML(ok,ok?(R.why||''):`Acertaste ${right}, te faltaron ${miss} y marcaste ${bad} de más. ${R.why||''}`)+`<button class="btn sm nx" type="button">${r+1<q.length?'Siguiente ronda':'Ver resultado'}</button>`;
        this.style.display='none';
        $('.nx',F.st).addEventListener('click',()=>{r++;show()});
      });
    }
    show();
  }
  start();
}

/* ---------------- RULETA: sortea un reto ---------------- */
function ruleta(el,g){
  const S=g.sectors, n=S.length, seg=360/n, cols=['#2e3340','#e07a2c','#59607a','#f2a65a'];
  const pt=(a,r)=>[(Math.sin(a)*r).toFixed(2),(-Math.cos(a)*r).toFixed(2)];
  const slices=S.map((s,i)=>{
    const a0=i*seg*Math.PI/180, a1=(i+1)*seg*Math.PI/180, am=(a0+a1)/2, p0=pt(a0,150), p1=pt(a1,150), tp=pt(am,96);
    return `<g data-i="${i}"><path d="M0 0L${p0[0]} ${p0[1]}A150 150 0 ${seg>180?1:0} 1 ${p1[0]} ${p1[1]}Z" fill="${cols[i%cols.length]}" stroke="#fff" stroke-width="3"/><text x="${tp[0]}" y="${tp[1]}" transform="rotate(${(am*180/Math.PI).toFixed(1)} ${tp[0]} ${tp[1]})" text-anchor="middle" dominant-baseline="middle" fill="#fff" font-size="${n>8?10:12}" font-weight="700" font-family="Roboto,sans-serif">${s[0]}</text></g>`;
  }).join('');
  let cur=0, used=new Set(), busy=false;
  el.innerHTML=`<div class="ar ruleta"><div class="ar-stage"><div class="wheelbox"><div class="pointer"></div><svg class="wheel" viewBox="-160 -160 320 320" aria-hidden="true">${slices}<circle r="26" fill="#fff" stroke="#2e3340" stroke-width="4"/></svg></div><div class="ar-row"><button class="btn spin" type="button">Girar la ruleta</button><button class="btn line sm rst" type="button" style="display:none">Reiniciar</button></div><div class="wres" aria-live="polite"><p class="ar-ask">Gira la ruleta y cumple el reto que te toque.</p></div><p class="ar-count" style="text-align:center">Retos realizados: <b class="rn">0</b> de ${n}</p></div></div>`;
  const w=$('.wheel',el), res=$('.wres',el), btn=$('.spin',el);
  function done(i){
    used.add(i); busy=false; btn.disabled=false; sfx.ok();
    $$('g[data-i]',w).forEach(x=>x.style.opacity=used.has(+x.dataset.i)?.45:1);
    $('.rn',el).textContent=used.size;
    const s=S[i];
    res.innerHTML=`<div class="ar-card"><span class="ar-tag">${s[0]}</span><p class="ar-say">${s[1]}</p>${s[2]?`<details><summary>Ver respuesta</summary><p>${s[2]}</p></details>`:''}</div>`;
    if(used.size===n){btn.style.display='none';$('.rst',el).style.display='';res.insertAdjacentHTML('beforeend','<div class="ar-banner ok"><b>¡Completaste toda la ruleta!</b></div>');sfx.win();confetti($('.ar',el))}
  }
  btn.addEventListener('click',()=>{
    if(busy) return; busy=true; btn.disabled=true; sfx.tap();
    const pool=S.map((_,i)=>i).filter(i=>!used.has(i)), i=pool[Math.floor(Math.random()*pool.length)];
    const target=i*seg+seg*(.15+.7*Math.random());
    cur+=360*4+((360-target)-(cur%360)+360)%360;
    res.innerHTML='<p class="ar-ask">Girando…</p>';
    if(RM()){w.style.transition='none'}else{w.style.transition=''}
    w.style.transform=`rotate(${cur}deg)`;
    setTimeout(()=>done(i),RM()?50:4100);
  });
  $('.rst',el).addEventListener('click',()=>{used.clear();$$('g[data-i]',w).forEach(x=>x.style.opacity=1);$('.rn',el).textContent=0;btn.style.display='';$('.rst',el).style.display='none';res.innerHTML='<p class="ar-ask">Gira la ruleta y cumple el reto que te toque.</p>'});
}

/* ---------------- ESCENARIO: toma decisiones ---------------- */
function escenario(el,g){
  function start(){
    const F=arFrame(el,{streak:1}); let i=0, good=0, log=[];
    function show(){
      if(i>=g.steps.length) return arEnd(F,{score:good,total:g.steps.length,retry:start,review:log.length?`<div class="ar-notes"><b>Para mejorar:</b><ul>${log.join('')}</ul></div>`:''});
      const s=g.steps[i], opts=shuffle(s.opts.map((o,k)=>({t:o[0],ok:o[1],fb:o[2],k})));
      F.st.innerHTML=`${i===0&&g.intro?`<div class="ar-intro">${g.intro}</div>`:''}<p class="ar-count">Decisión ${i+1} de ${g.steps.length}</p><div class="ar-chat"><span class="av">${(s.who||'?').trim().charAt(0).toUpperCase()}</span><div class="bub"><b>${s.who||''}</b><p>${s.say}</p></div></div>${s.ask?`<p class="ar-ask">${s.ask}</p>`:''}<div class="ar-tiles">${opts.map((o,k)=>`<button type="button" class="tile" data-k="${k}"><span class="l">${'ABCD'[k]}</span><span>${o.t}</span></button>`).join('')}</div><div class="ar-fb" aria-live="polite"></div>`;
      $$('.tile',F.st).forEach(b=>b.addEventListener('click',()=>{
        const o=opts[+b.dataset.k];
        $$('.tile',F.st).forEach((x,k)=>{x.disabled=true;if(opts[k].ok)x.classList.add('ok')});
        if(o.ok){good++;F.hit();F.add(10);sfx.ok()}else{b.classList.add('bad');F.miss();sfx.bad();log.push(`<li><b>${s.who||'Decisión '+(i+1)}:</b> ${(s.opts.find(x=>x[1])||[,,''])[0]}</li>`)}
        $('.ar-fb',F.st).innerHTML=fbHTML(o.ok,o.fb)+`<button class="btn dark sm nx" type="button">${i+1<g.steps.length?'Continuar':'Ver resultado'}</button>`;
        $('.nx',F.st).addEventListener('click',()=>{i++;show()}); $('.nx',F.st).focus({preventScroll:true});
      }));
    }
    show();
  }
  start();
}

/* ---------------- ARMAR: construye la pieza con vista previa ---------------- */
function armar(el,g){
  function start(){
    const F=arFrame(el,{}); const sel=g.slots.map(()=>-1);
    const prev=()=>g.preview.map(l=>`<div class="pv-${l[0]}">${l[1].replace(/\{(\d+)\}/g,(m,k)=>sel[+k]>=0?g.slots[+k].o[sel[+k]]:'<i class="blank">______</i>')}</div>`).join('');
    F.st.innerHTML=`${g.task?`<p class="ar-ask">${g.task}</p>`:''}<div class="armar"><div class="slots">${g.slots.map((s,k)=>`<div class="slot" data-k="${k}"><b>${s.l}</b><div class="opts2">${s.o.map((t,j)=>`<button type="button" class="ch" data-j="${j}">${t}</button>`).join('')}</div><small class="sw"></small></div>`).join('')}</div><div class="pv ${g.skin||''}"><span class="ar-tag">${g.pvTitle||'Vista previa'}</span><div class="pvb">${prev()}</div></div></div><div class="ar-row"><button class="btn dark sm chk" type="button">Comprobar</button></div><div class="ar-fb" aria-live="polite"></div>`;
    $$('.slot',F.st).forEach(sl=>$$('.ch',sl).forEach(b=>b.addEventListener('click',()=>{
      if(F.locked) return; const k=+sl.dataset.k; sel[k]=+b.dataset.j;
      $$('.ch',sl).forEach(x=>x.classList.toggle('sel',x===b)); $('.pvb',F.st).innerHTML=prev(); sfx.tap();
    })));
    $('.chk',F.st).addEventListener('click',function(){
      if(sel.includes(-1)){$('.ar-fb',F.st).innerHTML='<div class="ar-banner bad"><b>Elige una opción en cada fila antes de comprobar.</b></div>';return}
      F.locked=true; let ok=0;
      g.slots.forEach((s,k)=>{const sl=$$('.slot',F.st)[k],good=sel[k]===s.a; if(good)ok++;
        $$('.ch',sl).forEach((x,j)=>{x.disabled=true;if(j===s.a)x.classList.add('ok');else if(j===sel[k])x.classList.add('bad')});
        $('.sw',sl).innerHTML=good?'':s.why||''; });
      F.add(ok*10); ok===g.slots.length?sfx.ok():sfx.bad(); this.style.display='none';
      $('.ar-fb',F.st).innerHTML=fbHTML(ok===g.slots.length,`${ok} de ${g.slots.length} piezas correctas.`)+`<button class="btn dark sm nx" type="button">Armar otra vez</button>`;
      if(ok===g.slots.length) confetti(F.box);
      $('.nx',F.st).addEventListener('click',start);
    });
  }
  start();
}

/* ---------------- CAÍDA: clasifica al vuelo ---------------- */
function caida(el,g){
  function start(){
    const F=arFrame(el,{lives:3,streak:1}), q=shuffle(g.items); let i=0, good=0, y=0, paused=false, over=false, last=0, lock=false, raf=0;
    const H=250, speed=(g.speed||34);
    F.st.innerHTML=`<p class="ar-count">Elemento <b class="ar-i">1</b> de ${q.length}</p><div class="arena" style="height:${H}px"><div class="drop"></div></div><div class="bins"><button type="button" class="bin" data-k="0"><span>${g.cats[0]}</span><small>tecla ←</small></button><button type="button" class="bin" data-k="1"><span>${g.cats[1]}</span><small>tecla →</small></button></div><div class="ar-row"><button class="btn line sm pz" type="button">Pausa</button></div><div class="ar-fb" aria-live="polite"></div>`;
    const drop=$('.drop',F.st), arena=$('.arena',F.st), fb=$('.ar-fb',F.st);
    function put(){ if(i>=q.length||F.dead()){over=true;cancelAnimationFrame(raf);return arEnd(F,{score:good,total:q.length,retry:start,msg:F.dead()?'Se acabaron las vidas. Repasa las categorías y vuelve a intentarlo.':null})}
      drop.innerHTML=q[i][0]; y=0; drop.style.transform='translate(-50%,0)'; $('.ar-i',F.st).textContent=i+1; lock=false; }
    function answer(k){
      if(lock||over||paused) return; lock=true;
      const it=q[i], ok=k===it[1];
      if(ok){good++;F.hit();F.add(10+Math.min(F.streak-1,5)*2);sfx.ok()}else{F.miss();sfx.bad()}
      fb.innerHTML=fbHTML(ok,ok?'':`Iba en <b>${g.cats[it[1]]}</b>. ${it[2]||''}`);
      setTimeout(()=>{fb.innerHTML='';i++;put()},ok?350:1700);
    }
    function tick(t){
      if(over||!document.body.contains(el)) return;
      const dt=Math.min(.25,(t-last)/1000||0); last=t;
      if(!paused&&!lock&&!RM()){ y+=speed*dt; drop.style.transform=`translate(-50%,${Math.min(y,H-46)}px)`;
        if(y>=H-46){ lock=true; F.miss(); sfx.bad(); const it=q[i]; fb.innerHTML=fbHTML(false,`Se cayó. Iba en <b>${g.cats[it[1]]}</b>. ${it[2]||''}`); setTimeout(()=>{fb.innerHTML='';i++;put()},1700); } }
      raf=requestAnimationFrame(tick);
    }
    $$('.bin',F.st).forEach(b=>b.addEventListener('click',()=>answer(+b.dataset.k)));
    $('.pz',F.st).addEventListener('click',function(){paused=!paused;this.textContent=paused?'Seguir':'Pausa';arena.classList.toggle('paused',paused)});
    el.tabIndex=0; el.onkeydown=e=>{if(e.key==='ArrowLeft'){e.preventDefault();answer(0)}else if(e.key==='ArrowRight'){e.preventDefault();answer(1)}};
    put(); raf=requestAnimationFrame(t=>{last=t;tick(t)});
  }
  start();
}

/* ============================================================
   Actividades interactivas adicionales (se insertan dentro de app.js):
   - lab: editor de código (HTML, CSS y JavaScript) con vista previa y
     retos que se comprueban solos.
   - crucigrama: se arma automáticamente a partir de palabras y pistas.
   - reloj: reto contrarreloj de preguntas.
   - escape: escape room por salas con acertijos.
   Usan el mismo marcador, sonido y confeti que los demás juegos.
   ============================================================ */

/* ---------------- LABORATORIO DE CÓDIGO ---------------- */
function labDoc(code,mode,id){
  if(mode==='js'){
    return '<!doctype html><html><head><meta charset="utf-8"><base target="_blank"><style>body{font:15px/1.5 system-ui,Arial,sans-serif;margin:10px;color:#222}</style></head><body><div id="salida"></div><script>'
    +'(function(){var id='+JSON.stringify(id)+',L=[];function s(k){parent.postMessage({lab:id,k:k,v:L.slice()},"*")}'
    +'function f(a){return Array.prototype.map.call(a,function(x){try{return typeof x==="object"?JSON.stringify(x):String(x)}catch(e){return String(x)}}).join(" ")}'
    +'console.log=function(){L.push(f(arguments));s("out")};console.error=function(){L.push("Error: "+f(arguments));s("out")};'
    +'window.onerror=function(m){L.push("Error: "+m);s("out");return true};'
    +'window.addEventListener("load",function(){setTimeout(function(){s("done")},60)});})();'
    +'<\/script><script>try{\n'+code+'\n}catch(e){console.error(e.message)}<\/script></body></html>';
  }
  const base='<base target="_blank">';
  if(/<html[\s>]/i.test(code)){
    return /<head[^>]*>/i.test(code)?code.replace(/<head[^>]*>/i,m=>m+'<meta charset="utf-8">'+base):'<meta charset="utf-8">'+base+code;
  }
  return '<!doctype html><html><head><meta charset="utf-8">'+base+'<style>body{font:16px/1.5 system-ui,Arial,sans-serif;margin:12px;color:#222}</style></head><body>'+code+'</body></html>';
}
function labChecks(rules,doc,code,out){
  const norm = v=>String(v).replace(/\s/g,'').toLowerCase();
  return rules.map(r=>{
    let ok=false;
    try{
      if(r.has){ ok = doc.querySelectorAll(r.has).length >= (r.min||1); }
      else if(r.text){ const re=new RegExp(r.re||'\\S','i'); ok = Array.from(doc.querySelectorAll(r.text)).some(e=>re.test(e.textContent)); }
      else if(r.attr){ const re=new RegExp(r.re||'.','i'); ok = Array.from(doc.querySelectorAll(r.attr)).some(e=>e.hasAttribute(r.name)&&re.test(e.getAttribute(r.name))); }
      else if(r.css){ const w=doc.defaultView, els=Array.from(doc.querySelectorAll(r.css));
        ok = els.some(e=>{const v=w.getComputedStyle(e)[r.prop]; return r.eq!==undefined?norm(v)===norm(r.eq):r.not!==undefined?norm(v)!==norm(r.not):!!v}); }
      else if(r.code){ ok = new RegExp(r.code,'i').test(code); }
      else if(r.out!==undefined){ ok = out!==null && new RegExp(r.out,'i').test(out.join('\n')); }
    }catch(e){ ok=false; }
    return {d:r.d,ok};
  });
}
function lab(el,g){
  const steps=g.steps, id=g.id||('lab'+Math.random().toString(36).slice(2,7));
  let cur=0, passed=new Set(), timer=null, onMsg=null;
  try{ passed=new Set(JSON.parse(store.get('lab:'+id)||'[]')) }catch(e){}
  function draw(){
    if(onMsg){ window.removeEventListener('message',onMsg); onMsg=null }
    clearTimeout(timer);
    const s=steps[cur], mode=s.mode||g.mode||'web', hasChecks=!!(s.checks&&s.checks.length);
    const saved=store.get('labc:'+id+':'+cur);
    el.innerHTML=`<div class="lab">
      <div class="lab-nav" role="tablist">${steps.map((x,k)=>`<button type="button" class="${k===cur?'on':''}${passed.has(k)?' ok':''}" data-k="${k}" aria-label="Paso ${k+1}${passed.has(k)?' (superado)':''}">${k+1}</button>`).join('')}<span class="lab-prog">${hasChecks?`<b class="lp">${passed.size}</b> de ${steps.filter(x=>x.checks&&x.checks.length).length} retos superados`:''}</span></div>
      <h4 class="lab-h">${s.h}</h4>
      ${(Array.isArray(s.p)?s.p:s.p?[s.p]:[]).map(t=>`<p>${t}</p>`).join('')}
      ${s.task?`<div class="note"><b class="t">Tu reto</b>${s.task}</div>`:''}
      <div class="lab-ed">
        <div class="lab-pane"><div class="lab-bar"><b>${mode==='js'?'JavaScript':'HTML y CSS'}</b><span><button class="btn dark sm run" type="button">Ejecutar</button> <button class="btn line sm rst" type="button">Restablecer</button></span></div>
          <div class="lab-code"><pre class="lab-ln" aria-hidden="true"></pre><textarea class="lab-ta" spellcheck="false" autocapitalize="off" autocomplete="off" aria-label="Editor de código del paso ${cur+1}"></textarea></div></div>
        <div class="lab-pane"><div class="lab-bar"><b>Resultado</b><span class="lab-st"></span></div>
          <iframe class="lab-out" title="Resultado del código" sandbox="${mode==='js'?'allow-scripts':'allow-same-origin allow-popups allow-popups-to-escape-sandbox'}"></iframe>
          ${mode==='js'?'<pre class="lab-console" aria-live="polite">La consola aparecerá aquí al ejecutar.</pre>':''}</div>
      </div>
      ${hasChecks?'<ul class="lab-checks"></ul>':''}
      <div class="lab-fb" aria-live="polite"></div>
      <div class="lab-foot">${cur>0?'<button class="btn line sm prev" type="button">Anterior</button>':''}${s.hint?'<button class="btn line sm hint" type="button">Ver pista</button>':''}${s.sol?'<button class="btn line sm sol" type="button">Ver una solución posible</button>':''}${cur<steps.length-1?'<button class="btn dark sm next" type="button">Siguiente paso</button>':''}</div>
    </div>`;
    const ta=$('.lab-ta',el), ln=$('.lab-ln',el), ifr=$('.lab-out',el), fb=$('.lab-fb',el), ul=$('.lab-checks',el);
    ta.value = saved!==null&&saved!==undefined ? saved : s.code||'';
    const gut=()=>{ln.textContent=Array.from({length:ta.value.split('\n').length},(_,k)=>k+1).join('\n')};
    const showChecks=res=>{
      if(!ul) return;
      ul.innerHTML=res.map(r=>`<li class="${r.ok?'ok':'no'}"><span aria-hidden="true">${r.ok?'&#10003;':'&#9675;'}</span> ${String(r.d).replace(/&/g,'&amp;').replace(/</g,'&lt;')}<span class="sr"> ${r.ok?'(cumple)':'(aún no cumple)'}</span></li>`).join('');
      const all=res.every(r=>r.ok);
      if(all){
        fb.innerHTML=fbHTML(true,'¡Reto superado! '+(s.why||'Tu código cumple todo lo pedido.'));
        if(!passed.has(cur)){ passed.add(cur); store.set('lab:'+id,JSON.stringify(Array.from(passed))); sfx.ok();
          const b=$$('.lab-nav button',el)[cur]; if(b) b.classList.add('ok'); const lp=$('.lp',el); if(lp) lp.textContent=passed.size; }
      }else fb.innerHTML=`<div class="ar-banner bad"><b>Todavía no.</b> Revisa los puntos marcados con círculo y vuelve a ejecutar. Si te atascas, usa «Ver pista».</div>`;
    };
    const initial=()=>{ ul&&(ul.innerHTML=s.checks.map(r=>`<li><span aria-hidden="true">&#9675;</span> ${r.d}</li>`).join('')) };
    function run(){
      store.set('labc:'+id+':'+cur,ta.value);
      if(mode==='js'){
        $('.lab-console',el).textContent='Ejecutando…';
        ifr.srcdoc=labDoc(ta.value,'js',id+cur);
        clearTimeout(timer);
        timer=setTimeout(()=>{ const c=$('.lab-console',el); if(c&&c.textContent==='Ejecutando…') c.textContent='(El programa no mostró nada con console.log.)' },1500);
      }else{
        ifr.onload=()=>{ if(hasChecks){ try{ showChecks(labChecks(s.checks,ifr.contentDocument,ta.value,null)) }catch(e){} } };
        ifr.srcdoc=labDoc(ta.value,'web',id);
      }
    }
    if(mode==='js'){
      onMsg=e=>{
        const d=e.data; if(!d||d.lab!==id+cur||e.source!==ifr.contentWindow) return;
        const c=$('.lab-console',el); if(c) c.textContent=d.v.length?d.v.join('\n'):'(El programa no mostró nada con console.log.)';
        if(d.k==='done'&&hasChecks) showChecks(labChecks(s.checks,null,ta.value,d.v));
      };
      window.addEventListener('message',onMsg);
    }
    gut(); if(hasChecks) initial();
    ta.addEventListener('input',()=>{ gut(); if(mode==='web'){ clearTimeout(timer); timer=setTimeout(run,650) } });
    ta.addEventListener('scroll',()=>{ln.scrollTop=ta.scrollTop});
    ta.addEventListener('keydown',e=>{
      if(e.key==='Tab'&&!e.shiftKey){ e.preventDefault(); const a=ta.selectionStart,b=ta.selectionEnd; ta.value=ta.value.slice(0,a)+'  '+ta.value.slice(b); ta.selectionStart=ta.selectionEnd=a+2; gut(); }
      if(e.key==='Enter'&&(e.ctrlKey||e.metaKey)){ e.preventDefault(); run(); }
    });
    $('.run',el).addEventListener('click',()=>{ clearTimeout(timer); run() });
    $('.rst',el).addEventListener('click',()=>{ ta.value=s.code||''; store.set('labc:'+id+':'+cur,ta.value); gut(); fb.innerHTML=''; if(hasChecks) initial(); run() });
    const hb=$('.hint',el); if(hb) hb.addEventListener('click',()=>{ fb.innerHTML=`<div class="ar-banner"><b>Pista.</b> ${String(s.hint).replace(/&/g,'&amp;').replace(/</g,'&lt;')}</div>` });
    const sb=$('.sol',el); if(sb) sb.addEventListener('click',()=>{ ta.value=s.sol; gut(); fb.innerHTML=`<div class="ar-banner"><b>Una solución posible.</b> Compárala con la tuya: puede haber más de una forma correcta. Usa «Restablecer» para volver al código inicial.</div>`; run() });
    $$('.lab-nav button',el).forEach(b=>b.addEventListener('click',()=>{cur=+b.dataset.k;draw()}));
    const nx=$('.next',el); if(nx) nx.addEventListener('click',()=>{cur++;draw()});
    const pv=$('.prev',el); if(pv) pv.addEventListener('click',()=>{cur--;draw()});
    run();
  }
  draw();
}

/* ---------------- CRUCIGRAMA ---------------- */
function xwLayout(list){
  const ws=list.map(x=>({w:String(x[0]).toUpperCase().replace(/[^A-ZÑ]/g,''),clue:x[1],why:x[2]||''})).filter(x=>x.w.length>1).sort((a,b)=>b.w.length-a.w.length);
  const G=new Map(), D=new Map(), P=[], k=(r,c)=>r+','+c;
  const can=(w,r,c,d)=>{
    const dr=d?1:0, dc=d?0:1;
    if(G.has(k(r-dr,c-dc))||G.has(k(r+dr*w.length,c+dc*w.length))) return -1;
    let n=0;
    for(let i=0;i<w.length;i++){
      const rr=r+dr*i, cc=c+dc*i, ex=G.get(k(rr,cc));
      if(ex!==undefined){ if(ex!==w[i]||D.get(k(rr,cc)).has(d)) return -1; n++; }
      else if(G.has(k(rr+dc,cc+dr))||G.has(k(rr-dc,cc-dr))) return -1;
    }
    return n;
  };
  const put=(x,r,c,d)=>{ const dr=d?1:0, dc=d?0:1;
    for(let i=0;i<x.w.length;i++){ const kk=k(r+dr*i,c+dc*i); G.set(kk,x.w[i]); if(!D.has(kk)) D.set(kk,new Set()); D.get(kk).add(d); }
    P.push(Object.assign({},x,{r,c,d})); };
  if(!ws.length) return {cells:[],words:[],rows:0,cols:0,skipped:[]};
  put(ws[0],0,0,0);
  let rest=ws.slice(1);
  for(let pass=0;pass<3&&rest.length;pass++){
    const again=[];
    rest.forEach(x=>{
      let best=null;
      P.forEach(p=>{
        for(let i=0;i<x.w.length;i++) for(let j=0;j<p.w.length;j++){
          if(x.w[i]!==p.w[j]) continue;
          const d=p.d?0:1, r=p.d?p.r+j:p.r-i, c=p.d?p.c-i:p.c+j, n=can(x.w,r,c,d);
          if(n<1) continue;
          const rs=P.map(q=>q.r).concat([r]), cs=P.map(q=>q.c).concat([c]);
          const r2=P.map(q=>q.r+(q.d?q.w.length:1)).concat([r+(d?x.w.length:1)]), c2=P.map(q=>q.c+(q.d?1:q.w.length)).concat([c+(d?1:x.w.length)]);
          const area=(Math.max.apply(0,r2)-Math.min.apply(0,rs))*(Math.max.apply(0,c2)-Math.min.apply(0,cs));
          const sc=n*1000-area; if(!best||sc>best.sc) best={r,c,d,sc};
        }
      });
      if(best) put(x,best.r,best.c,best.d); else again.push(x);
    });
    rest=again;
  }
  const mr=Math.min.apply(0,P.map(p=>p.r)), mc=Math.min.apply(0,P.map(p=>p.c));
  P.forEach(p=>{p.r-=mr;p.c-=mc});
  const cells=new Map();
  P.forEach(p=>{ for(let i=0;i<p.w.length;i++){ const r=p.r+(p.d?i:0), c=p.c+(p.d?0:i), kk=k(r,c); if(!cells.has(kk)) cells.set(kk,{r,c,ch:p.w[i],w:{}}); cells.get(kk).w[p.d]=p; } });
  const starts=P.map(p=>[p.r,p.c]).sort((a,b)=>a[0]-b[0]||a[1]-b[1]); const num={}; let n=0;
  starts.forEach(s=>{ const kk=k(s[0],s[1]); if(!num[kk]) num[kk]=++n; });
  P.forEach(p=>{p.n=num[k(p.r,p.c)]});
  return {cells:Array.from(cells.values()),words:P,rows:Math.max.apply(0,P.map(p=>p.r+(p.d?p.w.length:1))),cols:Math.max.apply(0,P.map(p=>p.c+(p.d?1:p.w.length))),skipped:rest,num};
}
function crucigrama(el,g){
  const L=xwLayout(g.words);
  if(L.skipped.length) console.warn('crucigrama sin cruce:',L.skipped.map(x=>x.w).join(', '));
  const cellAt={}; L.cells.forEach(c=>{cellAt[c.r+','+c.c]=c});
  let dir=0, hints=0, checks=0, won=false, curCell=null;
  const across=L.words.filter(p=>!p.d).sort((a,b)=>a.n-b.n), down=L.words.filter(p=>p.d).sort((a,b)=>a.n-b.n);
  let rowsHTML='';
  for(let r=0;r<L.rows;r++){
    rowsHTML+='<tr>';
    for(let c=0;c<L.cols;c++){
      const cl=cellAt[r+','+c];
      rowsHTML+=cl?`<td class="xc"><span class="xn">${L.num[r+','+c]||''}</span><input maxlength="1" data-r="${r}" data-c="${c}" autocomplete="off" autocapitalize="characters" aria-label="Fila ${r+1}, columna ${c+1}${L.num[r+','+c]?', pista '+L.num[r+','+c]:''}"></td>`:'<td class="x0"></td>';
    }
    rowsHTML+='</tr>';
  }
  const clue=(p)=>`<li><button type="button" class="xclue" data-n="${p.n}" data-d="${p.d}"><b>${p.n}.</b> ${p.clue} <small>(${p.w.length} letras)</small></button></li>`;
  el.innerHTML=`<div class="xw"><div class="xw-main"><div class="xw-gridwrap"><table class="xw-grid" role="grid">${rowsHTML}</table></div>
    <div class="xw-clues"><h4>Horizontales</h4><ul>${across.map(clue).join('')}</ul><h4>Verticales</h4><ul>${down.map(clue).join('')}</ul></div></div>
    <div class="xw-bar"><button class="btn dark sm chk" type="button">Comprobar</button><button class="btn line sm hint" type="button">Revelar una letra</button><button class="btn line sm clr" type="button">Reintentar</button><button class="btn line sm ans" type="button">Ver respuestas</button><span class="xw-stat" aria-live="polite"></span></div>
    <div class="xw-fb" aria-live="polite"></div></div>`;
  const inputs=$$('.xw-grid input',el), byPos={}; inputs.forEach(i=>{byPos[i.dataset.r+','+i.dataset.c]=i});
  const wordOf=(r,c,d)=>cellAt[r+','+c]&&cellAt[r+','+c].w[d];
  const mark=()=>{ $$('.xc',el).forEach(t=>t.classList.remove('cur'));
    if(!curCell) return; const w=wordOf(curCell.r,curCell.c,dir); if(!w) return;
    for(let i=0;i<w.w.length;i++){ const inp=byPos[(w.r+(w.d?i:0))+','+(w.c+(w.d?0:i))]; if(inp) inp.parentElement.classList.add('cur'); } };
  const focusAt=(r,c)=>{ const i=byPos[r+','+c]; if(i){ i.focus(); i.select&&i.select(); } };
  inputs.forEach(inp=>{
    const r=+inp.dataset.r, c=+inp.dataset.c;
    inp.addEventListener('focus',()=>{ curCell={r,c}; const cl=cellAt[r+','+c]; if(!cl.w[dir]) dir=dir?0:1; mark(); });
    inp.addEventListener('click',()=>{ const cl=cellAt[r+','+c]; if(curCell&&curCell.r===r&&curCell.c===c&&cl.w[0]&&cl.w[1]) dir=dir?0:1; curCell={r,c}; mark(); });
    inp.addEventListener('input',()=>{
      inp.value=inp.value.toUpperCase().replace(/[^A-ZÑ]/g,'').slice(-1); inp.parentElement.classList.remove('ok','bad');
      if(inp.value){ const nr=r+(dir?1:0), nc=c+(dir?0:1); if(byPos[nr+','+nc]) focusAt(nr,nc); }
    });
    inp.addEventListener('keydown',e=>{
      const mv={ArrowRight:[0,1],ArrowLeft:[0,-1],ArrowDown:[1,0],ArrowUp:[-1,0]}[e.key];
      if(mv){ e.preventDefault(); let nr=r+mv[0], nc=c+mv[1]; while(nr>=0&&nc>=0&&nr<L.rows&&nc<L.cols&&!byPos[nr+','+nc]){nr+=mv[0];nc+=mv[1]} if(byPos[nr+','+nc]){ dir=mv[0]?1:0; focusAt(nr,nc); } }
      else if(e.key==='Backspace'&&!inp.value){ const pr=r-(dir?1:0), pc=c-(dir?0:1); if(byPos[pr+','+pc]){ e.preventDefault(); byPos[pr+','+pc].value=''; focusAt(pr,pc); } }
      else if(e.key==='Enter'){ e.preventDefault(); const cl=cellAt[r+','+c]; if(cl.w[0]&&cl.w[1]){ dir=dir?0:1; mark(); } }
    });
  });
  $$('.xclue',el).forEach(b=>b.addEventListener('click',()=>{ const p=L.words.find(x=>x.n===+b.dataset.n&&x.d===+b.dataset.d); dir=p.d; focusAt(p.r,p.c); mark(); }));
  const stat=()=>{ let done=0; L.words.forEach(p=>{ let ok=true; for(let i=0;i<p.w.length;i++){ const inp=byPos[(p.r+(p.d?i:0))+','+(p.c+(p.d?0:i))]; if(inp.value!==p.w[i]) ok=false; } if(ok) done++; });
    $('.xw-stat',el).innerHTML=`Palabras completas y correctas: <b>${done}</b> de ${L.words.length}`; return done; };
  $('.chk',el).addEventListener('click',()=>{
    checks++; let wrong=0, empty=0;
    inputs.forEach(inp=>{ const t=inp.parentElement, ch=cellAt[inp.dataset.r+','+inp.dataset.c].ch; t.classList.remove('ok','bad'); if(!inp.value) empty++; else if(inp.value===ch) t.classList.add('ok'); else{ t.classList.add('bad'); wrong++; } });
    const done=stat(), fb=$('.xw-fb',el);
    if(done===L.words.length){ won=true; sfx.win(); confetti(el);
      const n=hints===0&&checks<=2?3:hints<=2?2:1;
      fb.innerHTML=`<div class="ar-banner ok"><b>¡Crucigrama completo!</b> ${[0,1,2].map(i=>'<span class="xs">'+STAR(i<n)+'</span>').join('')} Usaste ${hints} pista${hints===1?'':'s'} y ${checks} comprobación${checks===1?'':'es'}.</div>`; }
    else{ sfx.bad(); fb.innerHTML=`<div class="ar-banner bad"><b>Todavía no está completo.</b> ${wrong?`Hay ${wrong} letra${wrong===1?'':'s'} incorrecta${wrong===1?'':'s'} (en rojo). `:''}${empty?`Faltan ${empty} casilla${empty===1?'':'s'} por llenar. `:''}Relee las pistas, corrige y vuelve a comprobar.</div>`; }
  });
  $('.hint',el).addEventListener('click',()=>{
    const wrongCell=i=>i.value!==cellAt[i.dataset.r+','+i.dataset.c].ch;
    const here=curCell&&byPos[curCell.r+','+curCell.c];
    const pick=(here&&wrongCell(here))?here:inputs.find(wrongCell);
    if(!pick) return; const target={r:+pick.dataset.r,c:+pick.dataset.c}; const inp=pick; inp.value=cellAt[target.r+','+target.c].ch; inp.parentElement.classList.add('ok'); hints++; sfx.tap(); stat();
    $('.xw-fb',el).innerHTML=`<div class="ar-banner"><b>Letra revelada.</b> Pistas usadas: ${hints}.</div>`;
  });
  $('.clr',el).addEventListener('click',()=>{ inputs.forEach(i=>{i.value='';i.parentElement.classList.remove('ok','bad')}); hints=0; checks=0; won=false; $('.xw-fb',el).innerHTML=''; stat(); if(inputs[0]) inputs[0].focus(); });
  $('.ans',el).addEventListener('click',()=>{
    inputs.forEach(i=>{i.value=cellAt[i.dataset.r+','+i.dataset.c].ch; i.parentElement.classList.add('ok')}); stat();
    const list=L.words.filter(p=>p.why).sort((a,b)=>a.d-b.d||a.n-b.n);
    $('.xw-fb',el).innerHTML=`<div class="ar-banner"><b>Respuestas.</b> Usa «Reintentar» para volver a jugar.</div>`+(list.length?`<ul class="xw-why">${list.map(p=>`<li><b>${p.w}</b> (${p.d?'vertical':'horizontal'} ${p.n}): ${p.why}</li>`).join('')}</ul>`:'');
  });
  stat();
}

/* ---------------- RETO CONTRARRELOJ ---------------- */
function reloj(el,g){
  const total=g.seconds||90, bonus=g.bonus===undefined?3:g.bonus, penalty=g.penalty===undefined?4:g.penalty;
  function intro(){
    el.innerHTML=`<div class="rl-intro"><h4>Reto contrarreloj</h4><p>Tienes <b>${total} segundos</b>. Cada acierto suma puntos y <b>+${bonus} s</b>; cada error resta <b>${penalty} s</b>. Responde todas las preguntas que puedas antes de que se acabe el tiempo.</p><button class="btn dark" type="button">Comenzar</button></div>`;
    $('.btn',el).addEventListener('click',start);
  }
  function start(){
    const F=arFrame(el,{streak:1}), q=shuffle(g.items); let i=0, good=0, left=total, missed=[], busy=false;
    F.st.innerHTML=`<div class="rl-time"><span class="rl-n">${left}</span> s<div class="rl-bar"><i></i></div></div><div class="rl-q"></div>`;
    const tick=setInterval(()=>{
      if(!el.isConnected){ clearInterval(tick); return; }
      if(busy) return;
      left--; paint(); if(left<=0){ clearInterval(tick); finish(); }
    },1000);
    function paint(){ const n=$('.rl-n',F.st); if(!n) return; n.textContent=Math.max(0,left); $('.rl-bar i',F.st).style.width=Math.max(0,Math.min(100,left/total*100))+'%'; $('.rl-time',F.st).classList.toggle('low',left<=10); }
    function finish(){ clearInterval(tick); arEnd(F,{score:good,total:q.length,retry:intro,msg:`Respondiste bien ${good} de ${Math.min(i,q.length)} preguntas intentadas${left>0&&i>=q.length?' y terminaste con '+left+' s de sobra':''}.`,review:missed.length?`<div class="rl-rev"><b>Para repasar:</b><ul>${missed.map(m=>`<li>${m}</li>`).join('')}</ul></div>`:''}); }
    function show(){
      if(i>=q.length||left<=0) return finish();
      const it=q[i], opts=shuffle(it.o.map((t,k)=>({t,k})));
      $('.rl-q',F.st).innerHTML=`<p class="ar-count">Pregunta ${i+1} de ${q.length}</p><div class="ar-card"><p class="ar-say">${it.q}</p></div><div class="opts">${opts.map(o=>`<button class="opt" data-k="${o.k}" type="button">${o.t}</button>`).join('')}</div><div class="ar-fb" aria-live="polite"></div>`;
      $$('.opt',F.st).forEach(b=>b.addEventListener('click',()=>{
        if(busy) return; busy=true;
        const ok=+b.dataset.k===it.a;
        $$('.opt',F.st).forEach(x=>{x.disabled=true; if(+x.dataset.k===it.a) x.classList.add('right')});
        if(ok){ good++; F.hit(); F.add(10+Math.min(F.streak-1,5)*2); left+=bonus; sfx.ok(); paint(); setTimeout(()=>{busy=false;i++;show()},650); }
        else{ b.classList.add('wrong'); F.miss(); left-=penalty; sfx.bad(); paint(); missed.push(`${it.q} <b>${it.o[it.a]}</b>. ${it.why||''}`);
          $('.ar-fb',F.st).innerHTML=fbHTML(false,it.why||'')+'<button class="btn dark sm nx" type="button">Continuar</button>';
          $('.nx',F.st).addEventListener('click',()=>{busy=false;i++;show()}); $('.nx',F.st).focus({preventScroll:true}); }
      }));
    }
    paint(); show();
  }
  intro();
}

/* ---------------- ESCAPE ROOM ---------------- */
const DOOR = open=>`<svg viewBox="0 0 90 120" role="img" aria-label="${open?'Puerta abierta':'Puerta cerrada'}"><rect x="6" y="6" width="78" height="112" rx="6" fill="#d9dde5" stroke="#2e3340" stroke-width="4"/>${open?'<path d="M14 14 L58 22 V108 L14 112 Z" fill="#2e3340"/><circle cx="52" cy="66" r="3" fill="#e07a2c"/><path d="M60 24 H78 V106 H60 Z" fill="#fff6ec"/>':'<rect x="16" y="16" width="58" height="92" rx="4" fill="#2e3340"/><rect x="34" y="58" width="22" height="22" rx="4" fill="#e07a2c"/><path d="M38 58 v-7 a7 7 0 0 1 14 0 v7" fill="none" stroke="#e07a2c" stroke-width="4"/><circle cx="45" cy="69" r="3" fill="#2e3340"/>'}</svg>`;
const normTxt = s=>String(s).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g,'').replace(/[^a-z0-9ñ]+/g,' ').trim();
function escapeRoom(el,g){
  function intro(){
    el.innerHTML=`<div class="esc-intro"><div class="esc-door">${DOOR(false)}</div><div><h4>${g.title}</h4><p>${g.story}</p><p><b>Cómo se juega:</b> hay ${g.rooms.length} salas. Resuelve el acertijo de cada una para abrir la puerta. Puedes pedir una pista, pero te cuesta puntos.</p><button class="btn dark" type="button">Entrar a la primera sala</button></div></div>`;
    $('.btn',el).addEventListener('click',start);
  }
  function start(){
    const F=arFrame(el,{}), R=g.rooms; let i=0, tries=0, hints=0, pts=0, sec=0;
    const tm=setInterval(()=>{ if(!el.isConnected){clearInterval(tm);return} sec++; const t=$('.esc-time',F.st); if(t) t.textContent=Math.floor(sec/60)+':'+String(sec%60).padStart(2,'0'); },1000);
    function room(){
      if(i>=R.length){ clearInterval(tm); return end(); }
      const r=R[i]; let fails=0, usedHint=false;
      F.st.innerHTML=`<p class="ar-count">Sala ${i+1} de ${R.length} · <span class="esc-time">${Math.floor(sec/60)+':'+String(sec%60).padStart(2,'0')}</span></p>
        <div class="esc-room"><div class="esc-door" id="ed">${DOOR(false)}</div><div class="esc-scene"><h4>${r.name}</h4><p>${r.scene}</p>${r.clue?`<p class="esc-clue"><b>Objeto en la sala:</b> ${r.clue}</p>`:''}</div></div>
        <div class="ar-card"><p class="ar-say">${r.q}</p>${r.o?`<div class="opts">${shuffle(r.o.map((t,k)=>({t,k}))).map(o=>`<button class="opt" data-k="${o.k}" type="button">${o.t}</button>`).join('')}</div>`:`<form class="esc-form"><input type="text" autocomplete="off" aria-label="Tu respuesta" placeholder="Escribe tu respuesta"><button class="btn dark sm" type="submit">Probar</button></form>`}</div>
        <div class="ar-fb" aria-live="polite"></div><div class="esc-foot">${r.hint?'<button class="btn line sm hb" type="button">Pedir pista (-15 puntos)</button>':''}</div>`;
      const open=why=>{ $('#ed',F.st).innerHTML=DOOR(true); sfx.ok(); const got=Math.max(20,100-fails*20-(usedHint?15:0)); pts+=got; F.add(got);
        $('.ar-fb',F.st).innerHTML=fbHTML(true,(why||r.why||'')+' <b>La puerta se abre.</b>')+`<button class="btn dark sm nx" type="button">${i+1<R.length?'Pasar a la siguiente sala':'Salir'}</button>`;
        $$('.opt,.esc-form input,.esc-form button',F.st).forEach(x=>x.disabled=true); $('.nx',F.st).addEventListener('click',()=>{i++;room()}); $('.nx',F.st).focus({preventScroll:true}); };
      const wrong=()=>{ fails++; tries++; sfx.bad(); $('.ar-fb',F.st).innerHTML=`<div class="ar-banner bad"><b>La cerradura no cede.</b> Esa no es la respuesta. ${fails>=2&&r.hint&&!usedHint?'Quizá te convenga pedir una pista.':'Relee la escena y el objeto de la sala.'}</div>`; };
      $$('.opt',F.st).forEach(b=>b.addEventListener('click',()=>{ if(+b.dataset.k===r.a) open(); else{ b.classList.add('wrong'); b.disabled=true; wrong(); } }));
      const fm=$('.esc-form',F.st); if(fm) fm.addEventListener('submit',e=>{ e.preventDefault(); const v=normTxt($('input',fm).value); if(!v) return; const ok=(r.answers||[]).some(a=>normTxt(a)===v); if(ok) open(); else wrong(); });
      const hb=$('.hb',F.st); if(hb) hb.addEventListener('click',()=>{ if(!usedHint){ usedHint=true; hints++; } $('.ar-fb',F.st).innerHTML=`<div class="ar-banner"><b>Pista.</b> ${r.hint}</div>`; });
    }
    function end(){
      const total=R.length*100, pct=Math.round(pts/total*100);
      arEnd(F,{score:pts,total,retry:intro,msg:`¡Escapaste! Tiempo: ${Math.floor(sec/60)}:${String(sec%60).padStart(2,'0')} · intentos fallidos: ${tries} · pistas: ${hints}. ${g.finale||''}`});
    }
    room();
  }
  intro();
}

/* ============================================================
   EXPLORA: un simulador distinto para cada semana, dentro del
   CONTENIDO (se inserta dentro de app.js). La clave es el id de
   la semana, por ejemplo 'u1-semana-7'.
   Cada uno: { t:'título', i:'instrucción', m:function(el){...} }
   ============================================================ */
const wEsc = s=>String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/"/g,'&quot;');
const wIcon = n=>`<svg class="wic" viewBox="0 0 100 100" aria-hidden="true">${ART.ICON[n]||''}</svg>`;
const wChips = (g,items,on)=>`<div class="wchips" data-g="${g}">${items.map((t,i)=>`<button type="button" class="wchip${i===on?' on':''}" data-v="${i}">${t}</button>`).join('')}</div>`;
function wOn(el,g,fn){
  const bs=$$(`[data-g="${g}"] .wchip`,el);
  bs.forEach(b=>b.addEventListener('click',()=>{bs.forEach(x=>x.classList.remove('on'));b.classList.add('on');fn(+b.dataset.v)}));
}
const wBar = (l,v,max,txt)=>`<div class="wbar"><span>${l}</span><i><b style="width:${Math.max(0,Math.min(100,v/max*100))}%"></b></i><em>${txt===undefined?v+'/'+max:txt}</em></div>`;
const wSel = (k,l,opts,def)=>`<label class="wl">${l}<select data-k="${k}">${opts.map((o,i)=>`<option value="${i}"${i===(def||0)?' selected':''}>${o}</option>`).join('')}</select></label>`;
const wRange = (k,l,min,max,val,step)=>`<label class="wl">${l}: <output data-o="${k}">${val}</output><input type="range" data-k="${k}" min="${min}" max="${max}" value="${val}" step="${step||1}"></label>`;
const wText = (k,l,val,ph)=>`<label class="wl">${l}<input type="text" data-k="${k}" value="${wEsc(val||'')}" placeholder="${wEsc(ph||'')}"></label>`;
const wGet = (el,k)=>$(`[data-k="${k}"]`,el);
function wInput(el,fn){
  $$('input,select,textarea',el).forEach(x=>x.addEventListener('input',()=>{const o=$(`[data-o="${x.dataset.k}"]`,el); if(o) o.textContent=x.value; fn()}));
  fn();
}
const WIDGETS = {};
function widgetHTML(id){
  const w=WIDGETS[id]; if(!w) return '';
  return `<div class="wg"><div class="wg-h"><span>Explora</span><h4>${w.t}</h4><p>${w.i}</p></div><div class="wg-b" data-w="${id}"></div></div>`;
}
function mountWidgets(root){ $$('.wg-b',root).forEach(el=>{const w=WIDGETS[el.dataset.w]; if(w) w.m(el)}); }

/* Explora - Unidad 1 */
const wTable = (head,rows)=>`<div class="tblwrap"><table><thead><tr>${head.map(h=>`<th>${h}</th>`).join('')}</tr></thead><tbody>${rows.map(r=>`<tr>${r.map(c=>`<td>${c}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
const wBox = (small,big,p)=>`<div class="wbox best"><small>${small}</small><div class="wbig sm">${big}</div><p>${p}</p></div>`;
const wSteps = (list,on)=>`<ul class="wchk">${list.map((t,i)=>`<li class="${i<on?'ok':'no'}">${i+1}. ${t}</li>`).join('')}</ul>`;

Object.assign(WIDGETS,{
'u1-semana-1':{t:'Sigue el viaje de un dato',i:'Elige una acción y avanza paso a paso para ver qué parte trabaja.',m(el){
  const A=['Escribir una letra','Abrir una foto guardada','Imprimir un documento'];
  const P=[['Teclado: envía la tecla (entrada)','Procesador: la interpreta','RAM: la agrega al documento abierto','Pantalla: la muestra (salida)'],
    ['Mouse: haces doble clic (entrada)','Almacenamiento: entrega el archivo','RAM: recibe la foto para trabajarla','Procesador y video: la preparan','Pantalla: la muestra (salida)'],
    ['Mouse: eliges Imprimir (entrada)','Procesador: prepara las páginas','RAM: guarda el trabajo mientras se envía','Impresora: pone el texto en papel (salida)']];
  let a=0,n=1;
  el.innerHTML=wChips('a',A,0)+'<div class="out"></div><button type="button" class="wchip nx">Siguiente paso</button>';
  const draw=()=>{$('.out',el).innerHTML=wSteps(P[a],n);$('.nx',el).textContent=n<P[a].length?'Siguiente paso':'Volver a empezar'};
  wOn(el,'a',v=>{a=v;n=1;draw()});
  $('.nx',el).addEventListener('click',()=>{n=n<P[a].length?n+1:1;draw()});draw();
}},

'u1-semana-2':{t:'¿Ya puedes tocar el interior?',i:'Marca lo que hiciste. Solo con todo cumplido es seguro continuar.',m(el){
  const C=['Apagué el equipo','Desconecté el cable de la pared','Presioné el botón de encendido para descargar','Me puse la pulsera unida a metal sin pintura','La mesa está despejada y sin alfombra','La fuente de poder se queda cerrada'];
  const on=C.map(()=>false);
  el.innerHTML=`<div class="wchips">${C.map((t,i)=>`<button type="button" class="wchip" data-i="${i}">${t}</button>`).join('')}</div><div class="out"></div>`;
  const draw=()=>{const f=C.filter((_,i)=>!on[i]);$('.out',el).innerHTML=wBox(`${C.length-f.length} de ${C.length} condiciones`,f.length?'Todavía no':'Listo para trabajar',f.length?'Falta: '+f[0].toLowerCase()+'.':'Toma las tarjetas por los bordes y fotografía cada conexión.')};
  $$('.wchips button',el).forEach(b=>b.addEventListener('click',()=>{const i=+b.dataset.i;on[i]=!on[i];b.classList.toggle('on',on[i]);draw()}));draw();
}},

'u1-semana-3':{t:'¿Entra este módulo?',i:'Elige el equipo y el módulo que piensas comprar.',m(el){
  const E=[['Laptop con ranuras SO-DIMM DDR4','DDR4','SO'],['PC de escritorio DIMM DDR4','DDR4','D'],['PC de escritorio DIMM DDR5','DDR5','D'],['Laptop con ranuras SO-DIMM DDR5','DDR5','SO']];
  const M=[['SO-DIMM DDR4','DDR4','SO'],['DIMM DDR4','DDR4','D'],['DIMM DDR5','DDR5','D'],['SO-DIMM DDR5','DDR5','SO']];
  el.innerHTML=`<div class="wrow">${wSel('e','Equipo',E.map(x=>x[0]),0)}${wSel('m','Módulo',M.map(x=>x[0]),1)}${wRange('g','Capacidad del módulo (GB)',4,32,8,4)}</div><div class="out"></div>`;
  wInput(el,()=>{const e=E[+wGet(el,'e').value],m=M[+wGet(el,'m').value],g=+wGet(el,'g').value;
    const why=e[2]!==m[2]?'El formato no coincide: '+(m[2]==='SO'?'SO-DIMM es el módulo corto de laptop.':'DIMM es el módulo largo de escritorio.'):e[1]!==m[1]?'La generación no coincide: la muesca impide instalarlo.':`Coinciden formato y generación. Antes de comprar confirma que el equipo admita ${g} GB en esa ranura.`;
    $('.out',el).innerHTML=wBox(`${m[0]} de ${g} GB`,e[1]===m[1]&&e[2]===m[2]?'Es compatible en forma':'No es compatible',why)});
}},

'u1-semana-4':{t:'¿En qué puerto va?',i:'Elige el dispositivo y mira qué conector le corresponde.',m(el){
  const D=['Monitor moderno','Mouse con cable','Cable de red','Auriculares con conector redondo','Proyector antiguo'];
  const R=[['HDMI o DisplayPort','Llevan video y audio digital.',`<path d="M40 30h120v22l-18 18H58L40 52z"/><path d="M62 46h76"/>`],
    ['USB-A','Conectar y usar: el sistema lo reconoce solo.',`<rect x="46" y="32" width="108" height="36" rx="3"/><path d="M60 44h80"/>`],
    ['RJ45','Va a la tarjeta de red; hace clic con su pestaña.',`<path d="M52 22h96v48h-22v10H74V70H52z"/><path d="M68 22v14M80 22v14M92 22v14M104 22v14M116 22v14M128 22v14"/>`],
    ['Jack de 3.5 mm','Revisa el símbolo: audífonos o micrófono.',`<circle cx="100" cy="48" r="30"/><circle cx="100" cy="48" r="11"/>`],
    ['VGA','Video analógico de tres filas de contactos.',`<path d="M40 28h120l-14 42H54z"/><path d="M66 40h4M82 40h4M98 40h4M114 40h4M130 40h4M74 50h4M90 50h4M106 50h4M122 50h4M70 60h4M86 60h4M102 60h4M118 60h4"/>`]];
  el.innerHTML=wChips('d',D,0)+'<div class="out"></div>';
  const draw=d=>{$('.out',el).innerHTML=`<svg viewBox="0 0 200 100" style="width:220px;max-width:100%;display:block;margin:10px auto" fill="none" stroke="#2e3340" stroke-width="4">${R[d][2]}</svg>`+wBox(D[d],R[d][0],R[d][1])};
  wOn(el,'d',draw);draw(0);
}},

'u1-semana-5':{t:'¿Qué instalador descargo?',i:'Elige el sistema y el procesador del equipo.',m(el){
  const O=['Windows','Linux (Ubuntu o Mint)','macOS'], P=['Intel o AMD de 64 bits','ARM de 64 bits','Intel de 32 bits (antiguo)'];
  const R=[[['programa-windows-x64.exe','La opción habitual en las laptops.'],['programa-windows-arm64.exe','Si no hay versión ARM, Windows puede emular la x64 con menor rendimiento.'],['programa-windows-x86.exe','Muchos programas actuales ya no publican versión de 32 bits.']],
    [['programa_amd64.deb','En Linux, x64 suele llamarse amd64 o x86_64.'],['programa_arm64.deb','En Linux, ARM de 64 bits se llama arm64 o aarch64.'],['programa_i386.deb','Cada vez hay menos soporte para 32 bits: revisa los requisitos.']],
    [['programa-mac-intel.dmg','Para Mac con procesador Intel.'],['programa-mac-arm64.dmg','Para Mac con chip Apple.'],['No existe','No hay Mac actuales con procesador de 32 bits.']]];
  let o=0,p=0;
  el.innerHTML=wChips('o',O,0)+wChips('p',P,0)+'<div class="out"></div>';
  const draw=()=>{$('.out',el).innerHTML=wBox('Nombre de ejemplo',R[o][p][0],R[o][p][1])};
  wOn(el,'o',v=>{o=v;draw()});wOn(el,'p',v=>{p=v;draw()});draw();
}},

'u1-semana-6':{t:'¿Qué pesa más para tu área?',i:'Mueve cuánto importa cada necesidad. El resultado es orientativo, no una verdad.',m(el){
  el.innerHTML=`<div class="wrow">${wRange('c','No pagar licencia',0,5,4)}${wRange('p','Programas comerciales de Windows',0,5,2)}${wRange('m','Funcionar en equipos modestos',0,5,4)}</div><div class="out"></div>`;
  wInput(el,()=>{const c=+wGet(el,'c').value,p=+wGet(el,'p').value,m=+wGet(el,'m').value;
    const S=[['Windows',c*1+p*5+m*2],['Linux',c*5+p*1+m*5],['macOS',c*1+p*2+m*1]],max=5*Math.max(1,c+p+m);
    const best=S.slice().sort((a,b)=>b[1]-a[1])[0];
    $('.out',el).innerHTML=S.map(s=>wBar(s[0],s[1],max,Math.round(s[1]/max*100)+' %')).join('')+wBox('Con estas prioridades',c+p+m?best[0]:'Sin prioridades','Comprueba siempre que los programas que necesitas existan para ese sistema.')});
}},

'u1-semana-7':{t:'¿La descarga llegó completa?',i:'Compara la huella calculada con la oficial (son ejemplos acortados).',m(el){
  const OF='9f3a7c1e5b20d48a';
  const C=[OF,'9f3a7c1e5b20d48e','4b81e0aa93f7c215'], T=['Descarga normal','Un carácter distinto','Archivo de otra página'];
  el.innerHTML=wChips('d',T,0)+'<div class="out"></div>';
  const draw=d=>{const c=C[d];const marked=c.split('').map((x,i)=>x===OF[i]?x:`<b style="color:#c0392b;text-decoration:underline">${x}</b>`).join('');
    $('.out',el).innerHTML=`<pre class="codeblock" style="background:#f4f5f8;color:#2e3340">oficial:   ${OF}\ncalculada: ${marked}</pre>`+wBox(T[d],c===OF?'Coinciden':'No coinciden',c===OF?'Puedes usar la imagen.':'No la uses: bórrala y descarga de nuevo desde la página oficial.')};
  wOn(el,'d',draw);draw(0);
}},

'u1-semana-8':{t:'Reparte la memoria',i:'Elige la RAM de tu laptop y cuánta darás a la máquina virtual.',m(el){
  const H=[4,8,16];
  el.innerHTML=`<div class="wrow">${wSel('h','RAM del anfitrión',H.map(x=>x+' GB'),1)}${wRange('v','RAM para la máquina virtual (GB)',1,12,4)}</div><div class="out"></div>`;
  wInput(el,()=>{const h=H[+wGet(el,'h').value],v=+wGet(el,'v').value,r=h-v;
    const msg=v>=h?['Imposible','No puedes entregar toda o más memoria de la que existe.']:v>h/2?['Arriesgado','El anfitrión quedará con poca memoria y todo irá lento.']:v<2?['Muy justo para la invitada','Un Linux de escritorio necesita más: revisa sus requisitos.']:v<4?['Apenas suficiente','Funciona para pruebas ligeras.']:['Equilibrado','Ambos sistemas pueden trabajar.'];
    $('.out',el).innerHTML=wBar('Invitada',Math.min(v,h),h,v+' GB')+wBar('Anfitrión',Math.max(r,0),h,Math.max(r,0)+' GB')+wBox(`${v} GB de ${h} GB`,msg[0],msg[1])});
}},

'u1-semana-9':{t:'Terminal de práctica',i:'Toca una orden y lee la respuesta simulada.',m(el){
  const C=['sudo apt update','python3 --version','ls /dev/ttyACM*','code --version','sudo apt instal python3-pip'];
  const R=[['Obteniendo listas de paquetes…\nSe pueden actualizar 12 paquetes.','Solo actualiza la lista. Para instalar las mejoras falta sudo apt upgrade.'],['Python 3.x.x','Python está instalado. El número exacto depende de tu distribución.'],['/dev/ttyACM0','El sistema ve una placa conectada en ese puerto.'],['1.x.x','Visual Studio Code responde: está instalado.'],['E: Operación inválida: instal','Hay un error de escritura: la orden es install.']];
  el.innerHTML=wChips('c',C,0)+'<div class="out"></div>';
  const draw=c=>{$('.out',el).innerHTML=`<pre class="term">$ ${C[c]}\n${R[c][0]}</pre><div class="wres">${R[c][1]}</div>`};
  wOn(el,'c',draw);draw(0);
}},

'u1-semana-10':{t:'Diagnóstico paso a paso',i:'Elige el síntoma y revela las revisiones en orden.',m(el){
  const S=['No enciende','Va muy lento','Se apaga caliente','Aparecen anuncios raros'];
  const P=[['Probar otra toma de corriente','Revisar cargador y cable','Retirar periféricos y volver a intentar','Reportar con lo observado'],['Mirar el Administrador de tareas','Revisar espacio libre','Desactivar programas de inicio innecesarios','Actualizar y reiniciar'],['Apoyarlo en superficie dura','Despejar las rejillas','Limpiar polvo con el equipo apagado','Vigilar el ventilador'],['Desconectar de la red','Analizar con el antivirus','Quitar extensiones y programas desconocidos','Cambiar contraseñas desde un equipo limpio']];
  let s=0,n=1;
  el.innerHTML=wChips('s',S,0)+'<div class="out"></div><button type="button" class="wchip nx">Siguiente revisión</button>';
  const draw=()=>{$('.out',el).innerHTML=wSteps(P[s],n);$('.nx',el).textContent=n<P[s].length?'Siguiente revisión':'Volver a empezar'};
  wOn(el,'s',v=>{s=v;n=1;draw()});$('.nx',el).addEventListener('click',()=>{n=n<P[s].length?n+1:1;draw()});draw();
}}
});

/* Explora - Unidad 2 */
Object.assign(WIDGETS,{
'u2-semana-1':{t:'Apaga un equipo de la red',i:'Toca un componente para apagarlo y observa qué deja de funcionar.',m(el){
  const D=['Router','Switch','Punto de acceso','Servidor'], on=[true,true,true,true];
  el.innerHTML=`<div class="wchips">${D.map((t,i)=>`<button type="button" class="wchip on" data-i="${i}">${t}: encendido</button>`).join('')}</div><ul class="wchk"></ul>`;
  const draw=()=>{const [r,s,a,v]=on;
    const C=[['Internet',r&&s],['Equipos por cable entre sí',s],['Equipos por Wi-Fi hacia la red',a&&s],['Archivos del servidor',v&&s]];
    $('.wchk',el).innerHTML=C.map(c=>`<li class="${c[1]?'ok':'no'}">${c[1]?'Funciona':'Se cae'} · ${c[0]}</li>`).join('')};
  $$('.wchips button',el).forEach(b=>b.addEventListener('click',()=>{const i=+b.dataset.i;on[i]=!on[i];b.classList.toggle('on',on[i]);b.textContent=D[i]+': '+(on[i]?'encendido':'apagado');draw()}));draw();
}},

'u2-semana-2':{t:'¿Directo o cruzado?',i:'Elige la norma de cada extremo.',m(el){
  const N={A:['bl/verde','verde','bl/naranja','azul','bl/azul','naranja','bl/café','café'],B:['bl/naranja','naranja','bl/verde','azul','bl/azul','verde','bl/café','café']};
  let a='B',b='B';
  el.innerHTML='<p><b>Extremo 1</b></p>'+wChips('a',['T568A','T568B'],1)+'<p><b>Extremo 2</b></p>'+wChips('b',['T568A','T568B'],1)+'<div class="out"></div>';
  const draw=()=>{$('.out',el).innerHTML=wTable(['Pin','Extremo 1','Extremo 2'],N[a].map((c,i)=>[i+1,c,N[b][i]]))+wBox(`T568${a} y T568${b}`,a===b?'Cable directo':'Cable cruzado',a===b?'El que usarás para conectar un equipo al switch.':'Se usaba para unir dos equipos iguales; hoy la mayoría de puertos se adapta sola.')};
  wOn(el,'a',v=>{a=v?'B':'A';draw()});wOn(el,'b',v=>{b=v?'B':'A';draw()});draw();
}},

'u2-semana-3':{t:'Corta y observa',i:'Elige una topología y provoca una falla.',m(el){
  const T=['Estrella','Bus','Anillo simple','Malla'], F=['Se rompe el cable de un equipo','Falla la parte central o principal'];
  const R=[[[1,'Solo ese equipo queda fuera. Los demás siguen.'],[5,'El switch central falla: nadie se comunica.']],
    [[1,'Si es la derivación de un equipo, solo él queda fuera.'],[5,'Se corta el cable principal: la red deja de funcionar.']],
    [[5,'El círculo se interrumpe y la comunicación se detiene.'],[5,'Sin un segundo anillo, no hay camino alternativo.']],
    [[0,'Los datos usan otro camino.'],[0,'No hay un centro único: quedan rutas alternativas.']]];
  let t=0,f=0;
  el.innerHTML=wChips('t',T,0)+wChips('f',F,0)+'<div class="out"></div>';
  const draw=()=>{const r=R[t][f];$('.out',el).innerHTML=`<div style="display:flex;gap:8px;justify-content:center;margin:12px 0">${[0,1,2,3,4].map(i=>`<span style="width:46px;height:46px;border-radius:10px;display:flex;align-items:center;justify-content:center;font-weight:700;color:#fff;background:${i<r[0]?'#aab0be':'#e07a2c'}">${i+1}</span>`).join('')}</div>`+wBox(`${T[t]} · ${F[f]}`,r[0]?`${r[0]} de 5 sin comunicación`:'Todos siguen conectados',r[1])};
  wOn(el,'t',v=>{t=v;draw()});wOn(el,'f',v=>{f=v;draw()});draw();
}},

'u2-semana-4':{t:'¿De qué tamaño es la red?',i:'Mueve el control para cambiar el alcance.',m(el){
  const L=[['3 metros','PAN','Un teléfono con audífonos y reloj.'],['80 metros','LAN','El área de robótica o una casa.'],['2 kilómetros','LAN extendida o de campus','Varios edificios de un mismo lugar.'],['20 kilómetros','MAN','Sedes dentro de una ciudad.'],['3000 kilómetros','WAN','Redes que unen países.']];
  el.innerHTML=wRange('d','Nivel de distancia',1,5,2)+'<div class="out"></div>';
  wInput(el,()=>{const x=L[+wGet(el,'d').value-1];$('.out',el).innerHTML=wBox('Distancia aproximada: '+x[0],x[1],x[2])});
}},

'u2-semana-5':{t:'¿Están en la misma red?',i:'Cambia las direcciones y la máscara.',m(el){
  el.innerHTML=`<div class="wrow">${wText('a','Equipo A','192.168.1.25')}${wText('b','Equipo B','192.168.2.40')}${wSel('m','Máscara',['255.255.255.0','255.255.0.0'],0)}</div><div class="out"></div>`;
  const ok=s=>{const p=s.trim().split('.');return p.length===4&&p.every(x=>/^\d{1,3}$/.test(x)&&+x<=255)?p.map(Number):null};
  wInput(el,()=>{const a=ok(wGet(el,'a').value),b=ok(wGet(el,'b').value),n=+wGet(el,'m').value?2:3;
    if(!a||!b){$('.out',el).innerHTML=wBox('Revisa','Dirección no válida','Escribe cuatro números de 0 a 255 separados por puntos.');return}
    const same=a.slice(0,n).join('.')===b.slice(0,n).join('.'), dup=a.join('.')===b.join('.');
    $('.out',el).innerHTML=wBox(`Red de A: ${a.slice(0,n).join('.')} · Red de B: ${b.slice(0,n).join('.')}`,dup?'Dirección repetida':same?'Misma red':'Redes distintas',dup?'Dos equipos no pueden usar la misma dirección.':same?'Pueden comunicarse directamente.':'Necesitan un router para comunicarse.')});
}},

'u2-semana-6':{t:'Calculadora de subred',i:'Elige el prefijo y el último número de un equipo de 192.168.10.x.',m(el){
  el.innerHTML=`<div class="wrow">${wSel('p','Prefijo',['/24','/25','/26','/27','/28'],2)}${wRange('h','Último número del equipo',0,255,77)}</div><div class="out"></div>`;
  wInput(el,()=>{const p=24+ +wGet(el,'p').value,h=+wGet(el,'h').value,s=2**(32-p),n=Math.floor(h/s)*s,b=n+s-1;
    const blocks=Array.from({length:256/s},(_,i)=>`<span style="flex:1;height:26px;background:${i*s===n?'#e07a2c':'#d6dae2'};border-radius:3px"></span>`).join('');
    $('.out',el).innerHTML=`<div style="display:flex;gap:2px;margin:10px 0">${blocks}</div>`+wTable(['Dato','Valor'],[['Red','192.168.10.'+n],['Primer equipo','192.168.10.'+(n+1)],['Último equipo','192.168.10.'+(b-1)],['Difusión','192.168.10.'+b],['Equipos utilizables',s-2]])+`<div class="wres">${h===n?'Ese número es la dirección de la red: no se asigna a un equipo.':h===b?'Ese número es la difusión: no se asigna a un equipo.':'Ese número puede asignarse a un equipo.'}</div>`});
}},

'u2-semana-7':{t:'Interpreta los ping',i:'Elige una situación y mira las tres pruebas.',m(el){
  const S=['Todo bien','Cable suelto','Router sin internet','DNS mal configurado'];
  const R=[[1,1,1,'La conexión funciona de extremo a extremo.'],[0,0,0,'No llegas ni al router: revisa cable, Wi-Fi y dirección IP.'],[1,0,0,'Tu red local funciona; el problema está del router hacia afuera.'],[1,1,0,'Hay internet, pero no se traducen nombres: revisa el DNS.']];
  el.innerHTML=wChips('s',S,0)+'<div class="out"></div>';
  const draw=s=>{const r=R[s],N=['ping 192.168.1.1  (router)','ping 8.8.8.8      (IP pública)','ping ejemplo.com  (nombre)'];
    $('.out',el).innerHTML=`<pre class="term">${N.map((n,i)=>n+'   '+(r[i]?'responde':'sin respuesta')).join('\n')}</pre>`+wBox(S[s],'Conclusión',r[3])};
  wOn(el,'s',draw);draw(0);
}},

'u2-semana-8':{t:'¿Me deja hacerlo?',i:'Elige el permiso de la carpeta y la acción que intenta un compañero.',m(el){
  const P=['Sin acceso','Lectura','Lectura y escritura'], A=['Abrir un manual','Guardar un archivo nuevo','Borrar un archivo','Copiarlo a su equipo'], need=[1,2,2,1];
  let p=1,a=0;
  el.innerHTML=wChips('p',P,1)+wChips('a',A,0)+'<div class="out"></div>';
  const draw=()=>{const ok=p>=need[a];$('.out',el).innerHTML=wBox(`${P[p]} · ${A[a]}`,ok?'Permitido':'Acceso denegado',ok?(need[a]===2?'Puede cambiar la carpeta: úsalo solo con quien lo necesita.':'Puede ver y copiar sin alterar el original.'):'El permiso asignado no alcanza para esa acción.')};
  wOn(el,'p',v=>{p=v;draw()});wOn(el,'a',v=>{a=v;draw()});draw();
}},

'u2-semana-9':{t:'¿Correo, chat o videollamada?',i:'Elige la situación y mira cómo conviene comunicarla.',m(el){
  const S=['Entregar el informe final','Avisar que ya se puede usar la impresora','Enseñar a configurar la red a distancia','Recibir un mensaje que pide tu clave'];
  const R=[['Correo','Asunto: Informe final de la red. Adjunto o enlace con permiso de lectura.'],['Chat','«La impresora ya responde. Prueben imprimir una página.»'],['Videollamada','Se comparte pantalla y se resume al final por escrito.'],['Ninguna respuesta','No contestes ni abras enlaces. Avisa a la persona docente.']];
  el.innerHTML=wChips('s',S,0)+'<div class="out"></div>';
  const draw=s=>{$('.out',el).innerHTML=wBox(S[s],R[s][0],R[s][1])};
  wOn(el,'s',draw);draw(0);
}},

'u2-semana-10':{t:'El día que se perdió todo',i:'Se hace copia completa el lunes. Elige el método y el día de la falla.',m(el){
  const M=['Completa cada día','Completa el lunes e incrementales','Completa el lunes y diferenciales'], D=['Martes','Miércoles','Jueves','Viernes'];
  let m=1,d=2;
  el.innerHTML=wChips('m',M,1)+wChips('d',D,2)+'<div class="out"></div>';
  const draw=()=>{const prev=['lunes','martes','miércoles','jueves'].slice(0,d+1);
    const need=m===0?['Completa del '+prev[d]]:m===1?['Completa del lunes'].concat(prev.slice(1).map(x=>'Incremental del '+x)):['Completa del lunes'].concat(d?['Diferencial del '+prev[d]]:[]);
    $('.out',el).innerHTML=wSteps(need,need.length)+wBox(`Falla el ${D[d].toLowerCase()} antes de la copia del día`,`Restauras ${need.length} ${need.length===1?'copia':'copias'}`,m===0?'Restaurar es simple, pero ocupa más espacio.':m===1?'Ahorra espacio; necesitas todas las piezas.':'Equilibrio: la completa y la última diferencial.')};
  wOn(el,'m',v=>{m=v;draw()});wOn(el,'d',v=>{d=v;draw()});draw();
}}
});

/* Explora - Unidad 3 */
Object.assign(WIDGETS,{
'u3-semana-1':{t:'Pide una página',i:'Elige el archivo que quieres abrir y mira qué responde el servidor.',m(el){
  const F=['index.html','proyectos.html','Proyectos.html','secreto.html'];
  const R=[['200','El servidor entrega la página de inicio.'],['200','El archivo existe: se muestra la lista de proyectos.'],['404','En ese servidor las mayúsculas cuentan: no existe con ese nombre.'],['403','El archivo existe, pero no tienes permiso.']];
  el.innerHTML=wChips('f',F,0)+'<div class="out"></div>';
  const draw=f=>{$('.out',el).innerHTML=`<pre class="term">GET https://robotica.ejemplo.org/${F[f]}\nRespuesta: ${R[f][0]}</pre>`+wBox('Código de respuesta',R[f][0],R[f][1])};
  wOn(el,'f',draw);draw(0);
}},

'u3-semana-2':{t:'Arma tu búsqueda',i:'Escribe palabras y activa filtros; copia el resultado en un buscador.',m(el){
  el.innerHTML=`<div class="wrow">${wText('w','Palabras','sensor ultrasónico')}${wText('x','Excluir','','ej. automóvil')}${wSel('s','Sitio',['Cualquiera','arduino.cc','developer.mozilla.org'],0)}${wSel('t','Tipo',['Cualquiera','pdf'],0)}${wSel('c','Frase exacta',['No','Sí'],0)}</div><pre class="codeblock"></pre><div class="wres"></div>`;
  wInput(el,()=>{const w=wGet(el,'w').value.trim(),x=wGet(el,'x').value.trim(),s=+wGet(el,'s').value,t=+wGet(el,'t').value,c=+wGet(el,'c').value;
    const q=[c&&w?`"${w}"`:w,x?'-'+x.split(/\s+/)[0]:'',s?'site:'+['','arduino.cc','developer.mozilla.org'][s]:'',t?'filetype:pdf':''].filter(Boolean).join(' ');
    $('pre',el).textContent=q||'(escribe algo)';
    const n=[c&&w,x,s,t].filter(Boolean).length;$('.wres',el).textContent=n?`Usas ${n} filtro${n>1?'s':''}: menos resultados, pero más precisos.`:'Sin filtros: muchos resultados de todo tipo.'});
}},

'u3-semana-3':{t:'Mide una contraseña inventada',i:'Escribe una de ejemplo. No pongas una contraseña real tuya.',m(el){
  el.innerHTML=`${wText('c','Contraseña de ejemplo','robot123')}<ul class="wchk"></ul><div class="wres"></div>`;
  wInput(el,()=>{const c=wGet(el,'c').value;
    const R=[['Tiene 14 caracteres o más',c.length>=14],['Combina varias palabras o grupos',c.split(/[-_ .]+/).filter(x=>x.length>2).length>=3],['No usa secuencias comunes',c.length>0&&!/123|abc|qwerty|password|contrase/i.test(c)],['No repite un mismo carácter seguido tres veces',c.length>0&&!/(.)\1\1/.test(c)]];
    $('.wchk',el).innerHTML=R.map(r=>`<li class="${r[1]?'ok':'no'}">${r[1]?'Cumple':'Falta'} · ${r[0]}</li>`).join('');
    const n=R.filter(r=>r[1]).length;$('.wres',el).textContent=n===4?'Buena estructura. Además usa una distinta por servicio y activa el segundo factor.':n>=2?'Mejorable: alárgala con palabras sin relación entre sí.':'Débil: se adivina con facilidad.'});
}},

'u3-semana-4':{t:'Califica una fuente',i:'Marca lo que sí cumple la página que estás revisando.',m(el){
  const C=['Dice quién la escribió','Tiene fecha de publicación o revisión','Su propósito es informar','Indica de dónde salen los datos','Otra fuente independiente coincide'], on=C.map(()=>false);
  el.innerHTML=`<div class="wchips">${C.map((t,i)=>`<button type="button" class="wchip" data-i="${i}">${t}</button>`).join('')}</div><div class="out"></div>`;
  const draw=()=>{const n=on.filter(Boolean).length;$('.out',el).innerHTML=wBar('Criterios',n,5)+wBox('Dictamen',n===5?'Sólida':n>=3?'Úsala con reservas':'No la uses sola',n===5?'Cítala y guarda la fecha de consulta.':'Busca otra fuente que cubra lo que falta.')};
  $$('.wchips button',el).forEach(b=>b.addEventListener('click',()=>{const i=+b.dataset.i;on[i]=!on[i];b.classList.toggle('on',on[i]);draw()}));draw();
}},

'u3-semana-5':{t:'Escribe HTML y míralo',i:'Cambia el código: abajo se dibuja al instante.',m(el){
  const ini='<h1>Robótica TEC</h1>\n<p>Nuestros robots:</p>\n<ul>\n  <li>Rayo</li>\n  <li>Nova</li>\n</ul>\n<a href="#">Ver más</a>';
  el.innerHTML=`<label class="wl">Código<textarea data-k="h" rows="8" spellcheck="false" style="width:100%;font-family:monospace;font-size:14px">${wEsc(ini)}</textarea></label><iframe title="Vista previa" sandbox="" style="width:100%;height:220px;border:2px solid #2e3340;border-radius:10px;background:#fff"></iframe>`;
  wInput(el,()=>{$('iframe',el).srcdoc='<meta charset="utf-8"><body style="font-family:Arial,sans-serif;color:#2e3340;padding:8px">'+wGet(el,'h').value});
}},

'u3-semana-6':{t:'Juega con la caja y Flexbox',i:'Mueve los controles y observa las tarjetas.',m(el){
  const J=['flex-start','center','space-between','space-around'];
  el.innerHTML=`<div class="wrow">${wRange('p','padding (px)',0,28,10)}${wRange('b','border (px)',0,10,3)}${wRange('g','gap (px)',0,40,12)}${wSel('j','justify-content',J,0)}</div><div class="stage" style="display:flex;flex-wrap:wrap;background:#eef0f4;border-radius:10px;padding:10px;min-height:110px;align-items:center">${['Sumo','Línea','Laberinto'].map(t=>`<div style="background:#fff3e8;border-style:solid;border-color:#e07a2c;border-radius:8px;font-weight:700">${t}</div>`).join('')}</div><pre class="codeblock"></pre>`;
  wInput(el,()=>{const p=wGet(el,'p').value,b=wGet(el,'b').value,g=wGet(el,'g').value,j=J[+wGet(el,'j').value],s=$('.stage',el);
    s.style.gap=g+'px';s.style.justifyContent=j;$$('div',s).forEach(d=>{d.style.padding=p+'px';d.style.borderWidth=b+'px'});
    $('pre',el).textContent=`.galeria { display: flex; gap: ${g}px; justify-content: ${j}; }\n.tarjeta { padding: ${p}px; border-width: ${b}px; }`});
}},

'u3-semana-7':{t:'Construye un historial',i:'Escribe un mensaje, haz commit y súbelo.',m(el){
  const H=[{m:'Crea la página de inicio',p:true}];
  el.innerHTML=`${wText('m','Mensaje del commit','','ej. Agrega tabla de robots')}<div class="wchips"><button type="button" class="wchip c">Hacer commit</button><button type="button" class="wchip s">Subir (push)</button></div><div class="out"></div><div class="wres"></div>`;
  const draw=()=>{$('.out',el).innerHTML=wTable(['Versión','Mensaje','¿Está en GitHub?'],H.map((c,i)=>[i+1,wEsc(c.m),c.p?'Sí':'Todavía no']).reverse())};
  $('.c',el).addEventListener('click',()=>{const m=wGet(el,'m').value.trim();
    if(m.length<10||/^(cambios|arreglos|nuevo|update)\.?$/i.test(m)){$('.wres',el).textContent='Describe qué cambió, con al menos unas palabras claras.';return}
    H.push({m,p:false});wGet(el,'m').value='';$('.wres',el).textContent='Commit guardado en tu equipo. Falta subirlo.';draw()});
  $('.s',el).addEventListener('click',()=>{const n=H.filter(c=>!c.p).length;H.forEach(c=>c.p=true);$('.wres',el).textContent=n?`Subiste ${n} commit${n>1?'s':''}.`:'No hay nada nuevo que subir.';draw()});
  draw();
}},

'u3-semana-8':{t:'Se ve aquí, ¿y allá?',i:'Elige un descuido y compara el sitio local con el publicado.',m(el){
  const C=['Sin descuidos','Olvidé hacer push','La imagen se llama Sumo.jpg y escribí sumo.jpg','Usé una ruta C:\\ en la imagen'];
  const card=(t,title,img)=>`<div style="flex:1 1 200px;border:3px solid #2e3340;border-radius:12px;overflow:hidden;text-align:center"><div style="background:#2e3340;color:#fff;padding:6px;font-weight:700">${t}</div><div style="padding:10px"><b>${title}</b><div style="margin:8px auto 0;width:120px;height:64px;border-radius:8px;display:flex;align-items:center;justify-content:center;font-size:13px;${img?'background:#e07a2c;color:#fff':'border:2px dashed #aab0be;color:#566074'}">${img?'foto del robot':'imagen rota'}</div></div></div>`;
  const R=[['Torneo 2027',1,'Ambos coinciden.'],['Torneo 2026',1,'El cambio solo existe en tu equipo: falta subirlo.'],['Torneo 2027',0,'El servidor distingue mayúsculas de minúsculas.'],['Torneo 2027',0,'Esa ruta apunta a tu disco: copia la imagen a la carpeta del sitio.']];
  el.innerHTML=wChips('c',C,0)+'<div class="out"></div>';
  const draw=c=>{const r=R[c];$('.out',el).innerHTML=`<div style="display:flex;flex-wrap:wrap;gap:12px;margin:12px 0">${card('Local','Torneo 2027',1)}${card('En línea',r[0],r[1])}</div><div class="wres">${r[2]}</div>`};
  wOn(el,'c',draw);draw(0);
}},

'u3-semana-9':{t:'Agrega un registro válido',i:'Intenta ingresar robots. La base cuida la clave primaria.',m(el){
  const D=[[1,'Rayo','Sumo'],[2,'Nova','Seguidor de línea']];
  el.innerHTML=`<div class="wrow">${wText('i','id','2')}${wText('n','nombre','Orión')}${wSel('c','categoria',['Sumo','Seguidor de línea','Laberinto'],2)}</div><div class="wchips"><button type="button" class="wchip a">Insertar</button></div><div class="wres"></div><div class="out"></div>`;
  const K=['Sumo','Seguidor de línea','Laberinto'];
  const draw=()=>{$('.out',el).innerHTML=wTable(['id','nombre','categoria'],D.map(r=>[r[0],wEsc(r[1]),r[2]]))};
  $('.a',el).addEventListener('click',()=>{const i=wGet(el,'i').value.trim(),n=wGet(el,'n').value.trim(),c=K[+wGet(el,'c').value];
    const err=!/^\d+$/.test(i)?'Rechazado: la clave debe ser un número entero.':D.some(r=>r[0]===+i)?'Rechazado: esa clave primaria ya existe.':!n?'Rechazado: el nombre no puede quedar vacío.':D.length>=8?'La tabla de práctica está llena.':'';
    if(!err){D.push([+i,n,c]);wGet(el,'i').value=Math.max(...D.map(r=>r[0]))+1;wGet(el,'n').value='';draw()}
    $('.wres',el).textContent=err||'Registro agregado.'});
  draw();
}},

'u3-semana-10':{t:'Consulta en vivo',i:'Elige las condiciones: se escribe el SQL y se muestra el resultado.',m(el){
  const D=[['Rayo','Sumo',2027],['Nova','Línea',2027],['Orión','Laberinto',2026],['Voltio','Sumo',2026],['Ánima','Línea',2027],['Delta','Laberinto',2027]];
  const C=['Todas','Sumo','Línea','Laberinto'], Y=['Todos','2026','2027'], O=['nombre','anio'];
  el.innerHTML=`<div class="wrow">${wSel('c','categoria',C,0)}${wSel('y','anio',Y,0)}${wSel('o','ORDER BY',O,0)}</div><pre class="codeblock"></pre><div class="out"></div>`;
  wInput(el,()=>{const c=+wGet(el,'c').value,y=+wGet(el,'y').value,o=+wGet(el,'o').value;
    const W=[c?`categoria = '${C[c]}'`:'',y?`anio = ${Y[y]}`:''].filter(Boolean).join(' AND ');
    const R=D.filter(r=>(!c||r[1]===C[c])&&(!y||r[2]===+Y[y])).sort((a,b)=>o?a[2]-b[2]||a[0].localeCompare(b[0],'es'):a[0].localeCompare(b[0],'es'));
    $('pre',el).textContent=`SELECT nombre, categoria, anio\nFROM robots${W?'\nWHERE '+W:''}\nORDER BY ${O[o]};`;
    $('.out',el).innerHTML=R.length?wTable(['nombre','categoria','anio'],R)+`<div class="wres">${R.length} registro${R.length>1?'s':''}.</div>`:'<div class="wres">Sin resultados con esas condiciones.</div>'});
}}
});

/* ============================================================
   Actividades interactivas con otras mecánicas (dentro de app.js):
   arrastrar y soltar, sopa de letras, unir con líneas,
   completar el texto, atrapar las correctas y armar palabras.
   ============================================================ */

/* ---------------- ARRASTRAR Y SOLTAR ----------------
   zones:[[nombre, icono?]]  items:[[texto, zona, icono? | número de plano]] */
function arrastrar(el,g){
  const pic=v=>typeof v==='number'?`<span class="dd-shot">${wScene(wShots[v][1])}</span>`:v?wIcon(v):'';
  function start(){
    const F=arFrame(el,{}); let picked=null, tries=0, first=null;
    F.st.innerHTML=`<p class="ar-ask">${g.ask||'Arrastra cada tarjeta a su caja (en celular: toca la tarjeta y luego la caja).'}</p><div class="dd-pool">${shuffle(g.items.map((x,i)=>i)).map(i=>`<button type="button" class="dd-item" draggable="true" data-i="${i}">${pic(g.items[i][2])}<span>${g.items[i][0]}</span></button>`).join('')}</div><div class="dd-zones">${g.zones.map((z,i)=>`<div class="dd-zone" data-z="${i}" tabindex="0" role="button" aria-label="Colocar en ${z[0]}"><h5>${z[1]?wIcon(z[1]):''}${z[0]}</h5></div>`).join('')}</div><div class="ar-row"><button type="button" class="btn dark chk">Revisar</button></div><div class="ar-fb" aria-live="polite"></div>`;
    const clear=()=>{$$('.dd-item.pick',F.st).forEach(x=>x.classList.remove('pick'));picked=null};
    const put=(c,z)=>{if(!c)return;c.classList.remove('ok','bad');z.appendChild(c);clear();sfx.tap()};
    $$('.dd-item',F.st).forEach(c=>{
      c.addEventListener('click',e=>{e.stopPropagation();const was=picked===c;clear();if(!was){picked=c;c.classList.add('pick')}});
      c.addEventListener('dragstart',e=>{e.dataTransfer.setData('text/plain',c.dataset.i);picked=c});
    });
    $$('.dd-zone,.dd-pool',F.st).forEach(z=>{
      z.addEventListener('click',()=>put(picked,z));
      z.addEventListener('keydown',e=>{if(e.target===z&&picked&&(e.key==='Enter'||e.key===' ')){e.preventDefault();put(picked,z)}});
      z.addEventListener('dragover',e=>{e.preventDefault();z.classList.add('over')});
      z.addEventListener('dragleave',()=>z.classList.remove('over'));
      z.addEventListener('drop',e=>{e.preventDefault();z.classList.remove('over');put($(`.dd-item[data-i="${e.dataTransfer.getData('text/plain')}"]`,F.st),z)});
    });
    $('.chk',F.st).addEventListener('click',()=>{
      if($('.dd-pool .dd-item',F.st)){$('.ar-fb',F.st).innerHTML=fbHTML(false,'Todavía hay tarjetas sin colocar.');return}
      tries++; let good=0;
      $$('.dd-zone .dd-item',F.st).forEach(c=>{const ok=g.items[+c.dataset.i][1]===+c.parentElement.dataset.z;c.classList.toggle('ok',ok);c.classList.toggle('bad',!ok);if(ok)good++});
      if(first===null){first=good;F.add(good*10)}
      if(good===g.items.length){setTimeout(()=>arEnd(F,{score:first,total:g.items.length,retry:start,msg:tries===1?'¡Todo correcto al primer intento!':'Completado. El puntaje muestra tus aciertos del primer intento.'}),700);sfx.ok()}
      else{sfx.bad();$('.ar-fb',F.st).innerHTML=fbHTML(false,`Tienes ${good} de ${g.items.length}. Mueve las tarjetas marcadas y vuelve a revisar.`)}
    });
  }
  start();
}

/* ---------------- SOPA DE LETRAS ----------------  words:[[PALABRA, pista]] */
function sopa(el,g){
  const words=g.words.map(w=>[w[0].toUpperCase(),w[1]]);
  const N=Math.max(11,...words.map(w=>w[0].length));
  function build(){
    for(let t=0;t<60;t++){
      const G=Array.from({length:N},()=>Array(N).fill('')); let ok=true;
      for(const [w] of words.slice().sort((a,b)=>b[0].length-a[0].length)){
        let done=false;
        for(let k=0;k<200&&!done;k++){
          const [dx,dy]=[[1,0],[0,1],[1,1]][Math.floor(Math.random()*3)];
          const x=Math.floor(Math.random()*(N-(w.length-1)*dx)), y=Math.floor(Math.random()*(N-(w.length-1)*dy));
          if([...w].every((c,i)=>!G[y+dy*i][x+dx*i]||G[y+dy*i][x+dx*i]===c)){[...w].forEach((c,i)=>G[y+dy*i][x+dx*i]=c);done=true}
        }
        if(!done){ok=false;break}
      }
      if(ok) return G.map(r=>r.map(c=>c||'ABCDEFGHIJLMNOPRSTUV'[Math.floor(Math.random()*20)]));
    }
    return null;
  }
  function start(){
    const F=arFrame(el,{}), G=build(), found=new Set(); let a=null;
    F.st.innerHTML=`<p class="ar-ask">Toca la primera y la última letra de cada palabra. Las palabras van en horizontal, vertical o diagonal.</p><div class="so"><div class="so-grid" style="grid-template-columns:repeat(${N},1fr)">${G.map((r,y)=>r.map((c,x)=>`<button type="button" data-x="${x}" data-y="${y}">${c}</button>`).join('')).join('')}</div><ol class="so-list">${words.map((w,i)=>`<li data-i="${i}"><span>${w[1]}</span><b>${w[0].length} letras</b></li>`).join('')}</ol></div><div class="ar-fb" aria-live="polite"></div>`;
    const cell=(x,y)=>$(`.so-grid [data-x="${x}"][data-y="${y}"]`,F.st);
    $$('.so-grid button',F.st).forEach(b=>b.addEventListener('click',()=>{
      const p=[+b.dataset.x,+b.dataset.y];
      if(!a){a=p;b.classList.add('sel');sfx.tap();return}
      const dx=p[0]-a[0], dy=p[1]-a[1], n=Math.max(Math.abs(dx),Math.abs(dy));
      cell(a[0],a[1]).classList.remove('sel');
      const cells=[]; if(n&&(!dx||!dy||Math.abs(dx)===Math.abs(dy))) for(let i=0;i<=n;i++) cells.push(cell(a[0]+Math.sign(dx)*i,a[1]+Math.sign(dy)*i));
      a=null;
      const s=cells.map(c=>c.textContent).join(''), r=[...s].reverse().join('');
      const k=words.findIndex((w,i)=>!found.has(i)&&(w[0]===s||w[0]===r));
      if(k<0){sfx.bad();return}
      found.add(k); F.add(10); sfx.ok(); cells.forEach(c=>c.classList.add('hit'));
      const li=$(`.so-list [data-i="${k}"]`,F.st); li.classList.add('done'); $('b',li).textContent=words[k][0];
      if(found.size===words.length) setTimeout(()=>arEnd(F,{score:found.size,total:words.length,retry:start,msg:'¡Encontraste todas las palabras!'}),900);
    }));
  }
  start();
}

/* ---------------- UNIR CON LÍNEAS ----------------  pairs:[[izquierda, derecha, icono?]] */
function conectar(el,g){
  function start(){
    const F=arFrame(el,{lives:4,streak:1}), n=g.pairs.length; let sel=null, done=0, good=0;
    const missed=new Set();
    const L=shuffle(g.pairs.map((p,i)=>i)), R=shuffle(g.pairs.map((p,i)=>i));
    F.st.innerHTML=`<p class="ar-ask">${g.ask||'Toca un elemento de la izquierda y después su pareja de la derecha para trazar la línea.'}</p><div class="cn"><svg class="cn-lines" aria-hidden="true"></svg><div class="cn-col l">${L.map(i=>`<button type="button" data-i="${i}">${g.pairs[i][2]?wIcon(g.pairs[i][2]):''}<span>${g.pairs[i][0]}</span></button>`).join('')}</div><div class="cn-col r">${R.map(i=>`<button type="button" data-i="${i}"><span>${g.pairs[i][1]}</span></button>`).join('')}</div></div>`;
    const box=$('.cn',F.st), svg=$('.cn-lines',F.st), links=[];
    function paint(){const b=box.getBoundingClientRect();svg.innerHTML=links.map(([a,c])=>{const p=a.getBoundingClientRect(),q=c.getBoundingClientRect();return `<line x1="${p.right-b.left}" y1="${p.top+p.height/2-b.top}" x2="${q.left-b.left}" y2="${q.top+q.height/2-b.top}"/>`}).join('')}
    if(window.ResizeObserver) new ResizeObserver(paint).observe(box);
    $$('.cn-col.l button',F.st).forEach(b=>b.addEventListener('click',()=>{if(b.classList.contains('ok'))return;$$('.cn-col button.sel',F.st).forEach(x=>x.classList.remove('sel'));b.classList.add('sel');sel=b;sfx.tap()}));
    $$('.cn-col.r button',F.st).forEach(b=>b.addEventListener('click',()=>{
      if(!sel||b.classList.contains('ok'))return;
      if(sel.dataset.i===b.dataset.i){
        sel.classList.remove('sel'); sel.classList.add('ok'); b.classList.add('ok'); links.push([sel,b]); paint();
        if(!missed.has(sel.dataset.i)) good++;
        done++; F.hit(); F.add(10); sfx.ok(); sel=null;
      }else{ missed.add(sel.dataset.i); F.miss(); sfx.bad(); const s=sel; [s,b].forEach(x=>{x.classList.add('shake');setTimeout(()=>x.classList.remove('shake'),400)}); }
      if(done===n||F.dead()) setTimeout(()=>arEnd(F,{score:good,total:n,retry:start,msg:F.dead()?'Se acabaron las vidas. Repasa el contenido e inténtalo otra vez.':null}),900);
    }));
  }
  start();
}

/* ---------------- COMPLETAR EL TEXTO ----------------  text:['... [palabra] ...'], extra:[distractores] */
function completar(el,g){
  function start(){
    const F=arFrame(el,{}), ans=[]; let picked=null, active=null, first=null, tries=0;
    const lines=g.text.map(t=>t.replace(/\[([^\]]+)\]/g,(m,w)=>{ans.push(w);return `<button type="button" class="cp-gap" data-k="${ans.length-1}">&nbsp;</button>`}));
    const bank=shuffle(ans.concat(g.extra||[]));
    F.st.innerHTML=`<p class="ar-ask">Toca una palabra y luego el espacio donde va (toca un espacio lleno para vaciarlo).</p><div class="cp-bank">${bank.map((w,i)=>`<button type="button" class="cp-word" data-w="${i}">${w}</button>`).join('')}</div><div class="cp-text">${lines.map(l=>`<p>${l}</p>`).join('')}</div><div class="ar-row"><button type="button" class="btn dark chk">Revisar</button></div><div class="ar-fb" aria-live="polite"></div>`;
    const word=i=>$(`.cp-word[data-w="${i}"]`,F.st);
    function fill(gap,w){
      empty(gap); gap.textContent=w.textContent; gap.dataset.w=w.dataset.w; w.hidden=true;
      $$('.cp-word.pick',F.st).forEach(x=>x.classList.remove('pick')); picked=null;
      $$('.cp-gap.on',F.st).forEach(x=>x.classList.remove('on')); active=null; sfx.tap();
    }
    function empty(gap){ if(gap.dataset.w!==undefined){word(gap.dataset.w).hidden=false;delete gap.dataset.w;gap.innerHTML='&nbsp;';gap.classList.remove('ok','bad')} }
    $$('.cp-word',F.st).forEach(w=>w.addEventListener('click',()=>{
      if(active) return fill(active,w);
      $$('.cp-word.pick',F.st).forEach(x=>x.classList.remove('pick')); picked=w; w.classList.add('pick');
    }));
    $$('.cp-gap',F.st).forEach(gp=>gp.addEventListener('click',()=>{
      if(picked) return fill(gp,picked);
      if(gp.dataset.w!==undefined) return empty(gp);
      $$('.cp-gap.on',F.st).forEach(x=>x.classList.remove('on')); active=gp; gp.classList.add('on');
    }));
    $('.chk',F.st).addEventListener('click',()=>{
      const gaps=$$('.cp-gap',F.st);
      if(gaps.some(x=>x.dataset.w===undefined)){$('.ar-fb',F.st).innerHTML=fbHTML(false,'Completa todos los espacios antes de revisar.');return}
      tries++; let good=0;
      gaps.forEach(x=>{const ok=x.textContent===ans[+x.dataset.k];x.classList.toggle('ok',ok);x.classList.toggle('bad',!ok);if(ok)good++});
      if(first===null){first=good;F.add(good*10)}
      if(good===ans.length){sfx.ok();setTimeout(()=>arEnd(F,{score:first,total:ans.length,retry:start,msg:tries===1?'¡Texto perfecto al primer intento!':'Texto completo. El puntaje muestra tus aciertos del primer intento.'}),900)}
      else{sfx.bad();$('.ar-fb',F.st).innerHTML=fbHTML(false,`${good} de ${ans.length} correctas. Toca las marcadas para cambiarlas.`)}
    });
  }
  start();
}

/* ---------------- ATRAPA LAS CORRECTAS ----------------  rule, good:[], bad:[], seconds? */
function atrapa(el,g){
  const total=g.seconds||40;
  function intro(){
    el.innerHTML=`<div class="rl-intro"><h4>Atrapa solo: ${g.rule}</h4><p>Las tarjetas aparecen y cambian. Tienes <b>${total} segundos</b>. Toca únicamente las que cumplen la regla; las demás restan puntos.</p><button class="btn dark" type="button">Comenzar</button></div>`;
    $('.btn',el).addEventListener('click',start);
  }
  function start(){
    const F=arFrame(el,{streak:1}); let left=total, good=0, seen=0;
    const pool=shuffle(g.good.map(t=>[t,1]).concat(g.bad.map(t=>[t,0]))); let k=0;
    const next=()=>{const x=pool[k++%pool.length];if(x[1])seen++;return x};
    F.st.innerHTML=`<div class="rl-time"><span class="rl-n">${left}</span> s<div class="rl-bar"><i></i></div></div><p class="ar-ask">Toca solo: ${g.rule}</p><div class="at">${Array.from({length:6},()=>'<button type="button"></button>').join('')}</div>`;
    const cells=$$('.at button',F.st), data=[];
    const load=i=>{const b=cells[i];data[i]=next();b.textContent=data[i][0];b.className='in';b.disabled=false;b.dataset.t=3+Math.floor(Math.random()*3)};
    cells.forEach((b,i)=>{load(i);b.addEventListener('click',()=>{
      if(b.disabled)return; b.disabled=true;
      if(data[i][1]){good++;F.hit();F.add(10);b.className='ok';sfx.ok()}else{F.miss();F.add(-5);b.className='bad';sfx.bad()}
      b.dataset.t=1;
    })});
    const tick=setInterval(()=>{
      if(!el.isConnected){clearInterval(tick);return}
      left--; $('.rl-n',F.st).textContent=left; $('.rl-bar i',F.st).style.width=(left/total*100)+'%';
      if(left<=0){clearInterval(tick);arEnd(F,{score:good,total:Math.max(seen,good),retry:intro,msg:`Atrapaste ${good} de las ${seen} tarjetas correctas que aparecieron.`,review:`<div class="rl-rev"><b>Cumplían la regla:</b> ${g.good.join(' · ')}</div>`});return}
      cells.forEach((b,i)=>{b.dataset.t=b.dataset.t-1;if(+b.dataset.t<=0)load(i)});
    },1000);
  }
  intro();
}

/* ---------------- ARMAR PALABRAS ----------------  words:[[PALABRA, pista]] */
function anagrama(el,g){
  function start(){
    const F=arFrame(el,{streak:1}), q=shuffle(g.words); let i=0, good=0;
    function show(){
      if(i>=q.length) return arEnd(F,{score:good,total:q.length,retry:start});
      const w=q[i][0].toUpperCase(); let mix; do{mix=shuffle([...w]).join('')}while(mix===w&&new Set(w).size>1);
      let typed=[], helped=false, over=false;
      F.st.innerHTML=`<p class="ar-count">Palabra ${i+1} de ${q.length}</p><div class="ar-card"><p class="ar-say">${q[i][1]}</p></div><div class="an-out">${[...w].map(()=>'<span></span>').join('')}</div><div class="an-keys">${[...mix].map((c,k)=>`<button type="button" data-k="${k}">${c}</button>`).join('')}</div><div class="ar-row"><button type="button" class="btn line sm undo">Borrar</button><button type="button" class="btn line sm hint">Dar una pista</button><button type="button" class="btn line sm skip">Saltar</button></div><div class="ar-fb" aria-live="polite"></div>`;
      const keys=$$('.an-keys button',F.st), out=$$('.an-out span',F.st);
      const paint=()=>{out.forEach((s,k)=>s.textContent=typed[k]!==undefined?mix[typed[k]]:'');keys.forEach((b,k)=>b.disabled=typed.includes(k))};
      function end(ok){over=true;if(ok){if(!helped)good++;F.hit();F.add(helped?5:10);sfx.ok()}else{F.miss();sfx.bad()}
        out.forEach((s,k)=>{s.textContent=w[k];s.className=ok?'ok':'bad'});
        $('.ar-fb',F.st).innerHTML=fbHTML(ok,`La palabra es <b>${w}</b>.`)+'<button type="button" class="btn dark sm nx">Continuar</button>';
        $('.nx',F.st).addEventListener('click',()=>{i++;show()});}
      function check(){ if(typed.length!==w.length) return; if(typed.map(k=>mix[k]).join('')===w) end(true); else{sfx.bad();$('.ar-fb',F.st).innerHTML=fbHTML(false,'Todavía no. Borra y reordena.')} }
      keys.forEach((b,k)=>b.addEventListener('click',()=>{if(over)return;typed.push(k);paint();sfx.tap();check()}));
      $('.undo',F.st).addEventListener('click',()=>{if(over)return;typed.pop();paint();$('.ar-fb',F.st).innerHTML=''});
      $('.hint',F.st).addEventListener('click',()=>{if(over)return;helped=true;let n=0;while(n<typed.length&&mix[typed[n]]===w[n])n++;typed=typed.slice(0,n);const k=[...mix].findIndex((c,j)=>c===w[n]&&!typed.includes(j));typed.push(k);paint();check()});
      $('.skip',F.st).addEventListener('click',()=>{if(!over)end(false)});
    }
    show();
  }
  start();
}

/* ============================================================
   Juegos de acción (se insertan dentro de app.js)
   Usan el mismo marco que los demás: arFrame, arEnd, fbHTML, sfx.
   ============================================================ */

/* ---------------- DRON: vuela por la puerta correcta ----------------
   gates:[2 nombres de puerta]  items:[[texto, índice de puerta, explicación]]  n: cuántos por partida */
function dron(el,g){
  function start(){
    const F=arFrame(el,{lives:4,streak:1});
    const q=shuffle(g.items).slice(0,g.n||8), missed=[];
    F.st.innerHTML=`<p class="ar-count">Vuelo <b class="dr-ci">1</b> de ${q.length}</p>
      <p class="dr-name" aria-live="polite"></p>
      <div class="dr-box"><canvas class="dr-cv" tabindex="0" role="img" aria-label="Juego del dron. Barra espaciadora o flecha arriba para subir."></canvas></div>
      <div class="dr-bar"><button type="button" class="btn dark dr-up">Subir</button><button type="button" class="btn line sm dr-pa">Pausa</button><span>Toca el cielo, o usa la barra espaciadora.</span></div>
      <div class="ar-fb"></div>`;
    const cv=$('.dr-cv',F.st), cx=cv.getContext('2d'), fb=$('.ar-fb',F.st), pa=$('.dr-pa',F.st);
    const H=320, R=13, GW=96, GAP=112, TOPS=[24,184];
    let W=0, DX=90, y=H/2, vy=0, gx=0, order=[0,1], state='ready', i=0, good=0, inside=-1, spin=0, last=0, seen=true, old=null, hurt=0;

    function size(){
      const w=Math.max(200,cv.parentNode.clientWidth||600), r=window.devicePixelRatio||1;
      if(w===W&&cv.width) return;
      W=w; cv.width=Math.round(W*r); cv.height=Math.round(H*r); cv.style.height=H+'px'; cx.setTransform(r,0,0,r,0,0); DX=W<460?56:96;
    }
    function newGate(){ gx=Math.max(W+10,DX+(W<460?330:430)); order=Math.random()<.5?[0,1]:[1,0]; inside=-1; }
    function show(){ $('.dr-ci',F.st).textContent=i+1; $('.dr-name',F.st).innerHTML=`<small>${g.ask}</small><b>${q[i][0]}</b>`; newGate(); }

    function flap(){
      if(state==='end') return;
      if(state==='pause'){ state='fly'; pa.textContent='Pausa'; return; }
      state='fly'; vy=-250; sfx.tap();
    }
    function finish(){
      state='end';
      arEnd(F,{score:good,total:q.length,retry:start,
        msg:F.dead()?'Te quedaste sin vidas. Repasa y vuelve a despegar.':null,
        review:missed.length?`<div class="ar-notes"><b>Para repasar:</b><ul>${missed.map(m=>`<li>${m}</li>`).join('')}</ul></div>`:''});
    }
    /* al cruzar (o chocar) se marca abajo y llega el siguiente sin detener el vuelo */
    function answer(ok,crashed){
      const it=q[i], t=`<b>${it[0]}</b>: ${crashed?'chocaste. Va':'va'} por «${g.gates[it[1]]}». ${it[2]||''}`;
      if(ok){ good++; F.hit(); F.add(10+Math.min(F.streak-1,5)*2); sfx.ok(); }
      else { F.miss(); sfx.bad(); missed.push(t); }
      fb.innerHTML=`<div class="ar-banner ${ok?'ok':'bad'}"><b>${ok?'Correcto.':'Incorrecto.'}</b> ${t}</div>`;
      old=crashed?null:{gx,order}; if(crashed) hurt=.9;
      i++;
      if(F.dead()||i>=q.length){ state='end'; setTimeout(finish,1700); return; }
      show();
    }
    function update(dt){
      if(hurt>0) hurt-=dt;
      spin+=dt*(state==='pause'?0:26);
      if(state!=='fly') return;
      vy=Math.min(vy+700*dt,330); y+=vy*dt;
      if(y<R){y=R;vy=0} if(y>H-R){y=H-R;vy=0}
      const dx=(W<460?92:118)*dt;
      gx-=dx; if(old){ old.gx-=dx; if(old.gx+GW<0) old=null; }
      if(gx<DX+R && gx+GW>DX-R){
        const k=TOPS.findIndex(t=>y-R*.6>=t && y+R*.6<=t+GAP);
        if(k<0) return answer(false,true);
        inside=k;
      } else if(gx+GW<=DX-R && inside>=0) answer(order[inside]===q[i][1],false);
    }
    function box(x,y0,w,h,c){ cx.fillStyle=c; cx.fillRect(x,y0,w,h); }
    function wall(x,ord){ /* muro con dos puertas */
      box(x,0,GW,H,'#2e3340');
      TOPS.forEach((t,k)=>{ box(x,t,GW,GAP,'#fff3e8'); box(x,t-5,GW,5,'#e07a2c'); box(x,t+GAP,GW,5,'#e07a2c');
        cx.fillStyle='#2e3340'; cx.font='700 '+(g.gates[ord[k]].length>9?13:16)+'px Roboto,Arial,sans-serif'; cx.textAlign='center'; cx.textBaseline='middle'; cx.fillText(g.gates[ord[k]],x+GW/2,t+GAP/2); });
    }
    function draw(){
      box(0,0,W,H,'#e9f1fa');
      cx.fillStyle='#fff';
      [[.12,46],[.46,92],[.8,38]].forEach(([p,cy])=>{const x=W*p; [[0,0,18],[20,-6,22],[42,0,16]].forEach(([a,b,r])=>{cx.beginPath();cx.arc(x+a,cy+b,r,0,7);cx.fill()})});
      box(0,H-8,W,8,'#c9d3e1');
      if(old) wall(old.gx,old.order);
      wall(gx,order);
      /* dron */
      cx.save(); if(hurt>0 && Math.floor(hurt*10)%2) cx.globalAlpha=.25; cx.translate(DX,y); cx.rotate(Math.max(-.25,Math.min(.35,vy/900)));
      box(-20,-9,40,3,'#2e3340'); box(-19,-9,3,8,'#2e3340'); box(16,-9,3,8,'#2e3340');
      const s=Math.abs(Math.sin(spin))*11+3; box(-17.5-s,-13,s*2,3,'#8a93a8'); box(17.5-s,-13,s*2,3,'#8a93a8');
      cx.fillStyle='#e07a2c'; cx.beginPath(); cx.ellipse(0,2,15,10,0,0,7); cx.fill();
      cx.fillStyle='#fff'; cx.beginPath(); cx.arc(6,1,4,0,7); cx.fill(); cx.fillStyle='#2e3340'; cx.beginPath(); cx.arc(7,1,2,0,7); cx.fill();
      box(-8,11,2,5,'#2e3340'); box(6,11,2,5,'#2e3340'); cx.restore();
      if(state==='ready'||state==='pause'){
        const t=state==='pause'?'En pausa. Toca para seguir.':'Toca para volar', w=Math.min(W-20,260);
        const px=Math.max(10,Math.min(W-w-10,DX-20));
        box(px,H-52,w,32,'#2e3340'); cx.fillStyle='#fff'; cx.font='700 14px Roboto,Arial,sans-serif'; cx.textAlign='center'; cx.textBaseline='middle'; cx.fillText(t,px+w/2,H-36);
      }
    }
    function frame(t){
      if(state==='end'||!cv.isConnected) return;
      const dt=Math.min(.033,(t-last)/1000||0); last=t;
      size(); if(seen) update(dt); if(cv.isConnected) draw();
      requestAnimationFrame(frame);
    }
    cv.addEventListener('pointerdown',e=>{e.preventDefault();cv.focus({preventScroll:true});flap()});
    cv.addEventListener('keydown',e=>{ if(e.code==='Space'||e.key==='ArrowUp'||e.key==='Enter'){e.preventDefault();if(!e.repeat)flap()} });
    $('.dr-up',F.st).addEventListener('click',flap);
    pa.addEventListener('click',()=>{ if(state==='fly'){state='pause';pa.textContent='Seguir'} else if(state==='pause'){state='fly';pa.textContent='Pausa'} });
    if('IntersectionObserver' in window) new IntersectionObserver(e=>{ seen=e[0].isIntersecting; if(!seen&&state==='fly'){state='pause';pa.textContent='Seguir'} }).observe(cv);
    size(); show(); draw(); requestAnimationFrame(frame);
  }
  start();
}

/* ---------------- RANITA: salta a la hoja correcta ----------------
   stages:[{name, from, jumps:[[pregunta, correcta, falsa, falsa, explicación]]}] */
const FROG = `<svg viewBox="0 0 64 56" aria-hidden="true"><ellipse cx="13" cy="46" rx="12" ry="7" fill="#247a49"/><ellipse cx="51" cy="46" rx="12" ry="7" fill="#247a49"/><ellipse cx="32" cy="34" rx="21" ry="19" fill="#2f9e5e"/><ellipse cx="32" cy="41" rx="12" ry="10" fill="#cdeeda"/><circle cx="20" cy="16" r="11" fill="#2f9e5e"/><circle cx="44" cy="16" r="11" fill="#2f9e5e"/><circle cx="20" cy="15" r="7" fill="#fff"/><circle cx="44" cy="15" r="7" fill="#fff"/><circle cx="21" cy="16" r="3.5" fill="#2e3340"/><circle cx="43" cy="16" r="3.5" fill="#2e3340"/><path d="M23 29q9 7 18 0" fill="none" stroke="#2e3340" stroke-width="2.5" stroke-linecap="round"/></svg>`;
function ranita(el,g){
  function start(){
    const F=arFrame(el,{lives:3,streak:1});
    const all=g.stages.flatMap((s,k)=>s.jumps.map((j,n)=>({s,k,n,j}))), missed=[];
    let i=0, good=0, lock=false, tried=false, base='';
    F.st.innerHTML=`<p class="ar-count"></p><p class="rn-ask" aria-live="polite"></p><p class="rn-path"></p>
      <div class="rn-river"><div class="rn-row"></div><div class="rn-base"><span></span></div><div class="rn-frog">${FROG}</div></div>
      <div class="ar-fb"></div>`;
    const river=$('.rn-river',F.st), row=$('.rn-row',F.st), frog=$('.rn-frog',F.st), fb=$('.ar-fb',F.st);
    const home=()=>{ frog.className='rn-frog'; frog.style.left=''; frog.style.top=''; };
    function show(){
      const a=all[i], j=a.j;
      if(a.n===0){ base=a.s.from; path=[]; }
      $('.ar-count',F.st).textContent=`Tramo ${a.k+1} de ${g.stages.length}: ${a.s.name} · salto ${a.n+1} de ${a.s.jumps.length}`;
      $('.rn-ask',F.st).textContent=j[0];
      $('.rn-path',F.st).innerHTML=path.map(p=>`<i>${p}</i>`).join('');
      $('.rn-base span',F.st).textContent=base;
      row.innerHTML=shuffle([1,2,3]).map((x,k)=>`<button type="button" class="rn-pad p${k}" data-x="${x}"><span>${j[x]}</span></button>`).join('');
      home(); lock=false; tried=false;
      $$('.rn-pad',row).forEach(b=>b.addEventListener('click',()=>jump(b)));
    }
    let path=[];
    function jump(b){
      if(lock) return; lock=true;
      const a=all[i], ok=b.dataset.x==='1', r=river.getBoundingClientRect();
      $$('.rn-pad',row).forEach(p=>p.style.animationPlayState='paused');
      const p=b.getBoundingClientRect();
      frog.classList.add('go'); frog.style.left=(p.left-r.left+p.width/2)+'px'; frog.style.top=(p.top-r.top+p.height/2-14)+'px'; sfx.tap();
      setTimeout(()=>{
        if(!frog.isConnected) return;
        if(ok){
          if(!tried) good++; F.hit(); F.add(10+Math.min(F.streak-1,5)*2); sfx.ok(); b.classList.add('ok'); fb.innerHTML=fbHTML(true,a.j[4]||'');
          base=a.j[1]; path.push(a.j[1]); i++;
          setTimeout(()=>{ if(!frog.isConnected) return; if(i>=all.length) end(); else show(); },900);
        } else {
          F.miss(); sfx.bad(); b.classList.add('sink'); frog.classList.add('splash'); b.disabled=true;
          if(!tried) missed.push(`${a.j[0]} Respuesta: <b>${a.j[1]}</b>.`); tried=true;
          fb.innerHTML=fbHTML(false,`¡Al agua! «${b.textContent}» no es. Salta a otra hoja.`);
          setTimeout(()=>{ if(!frog.isConnected) return; if(F.dead()) return end(); home(); $$('.rn-pad',row).forEach(x=>x.style.animationPlayState=''); lock=false; },1100);
        }
      },520);
    }
    function end(){
      arEnd(F,{score:good,total:all.length,retry:start,
        msg:F.dead()?'La ranita se cansó. Repasa el recorrido y vuelve a saltar.':null,
        review:missed.length?`<div class="ar-notes"><b>Para repasar:</b><ul>${missed.map(m=>`<li>${m}</li>`).join('')}</ul></div>`:''});
    }
    show();
  }
  start();
}

/* ============================================================
   Marco común de los juegos de acción (se inserta dentro de app.js)
   - Al resolver cada reto se marca abajo «Correcto» o «Incorrecto» y sigue el siguiente.
   - Pausa propia (también si el juego sale de la pantalla).
   ============================================================ */
function juego(el,g,o,build){
  function start(){
    const F=arFrame(el,{lives:o.lives||3,streak:1});
    F.st.innerHTML=`<p class="ar-count"></p><div class="jg-ask" aria-live="polite"></div><div class="jg-area" tabindex="0"></div><div class="jg-bar"></div><div class="ar-fb" aria-live="polite"></div>`;
    const area=$('.jg-area',F.st), bar=$('.jg-bar',F.st), fb=$('.ar-fb',F.st);
    let paused=false, seen=true, was=false, over=false, timers=[], last=0, tick=null, veil=null, pa=null;
    function setPause(v){
      if(over||v===paused) return; paused=v; pa.textContent=v?'Seguir':'Pausa';
      if(v){ veil=document.createElement('button'); veil.type='button'; veil.className='jg-veil'; veil.textContent='En pausa. Toca para seguir.'; veil.addEventListener('click',e=>{e.stopPropagation();setPause(false)}); veil.addEventListener('pointerdown',e=>e.stopPropagation()); area.appendChild(veil); }
      else if(veil){ veil.remove(); veil=null; }
    }
    function finish(){
      if(!area.isConnected) return;
      const m=[...new Set(A.missed)];
      arEnd(F,{score:A.good,total:A.total,retry:start,
        msg:F.dead()?'Se acabaron las vidas. Repasa el contenido y vuelve a intentarlo.':null,
        review:m.length?`<div class="ar-notes"><b>Para repasar:</b><ul>${m.map(x=>`<li>${x}</li>`).join('')}</ul></div>`:''});
    }
    function close(){ over=true; setTimeout(finish,1700); }
    function say(cls,head,t){ fb.innerHTML=`<div class="ar-banner ${cls}">${head?`<b>${head}</b> `:''}${t}</div>`; }
    const A={F,area,bar,total:o.total,n:0,good:0,missed:[],
      live:()=>!over&&!paused,
      count(){ $('.ar-count',F.st).textContent=`${o.unit||'Reto'} ${Math.min(A.n+1,A.total)} de ${A.total}`; },
      ask(small,big){ $('.jg-ask',F.st).innerHTML=`<small>${small}</small><b>${big}</b>`; },
      note(t){ say('jg-info','',t); },
      /* resuelve un reto; devuelve true si la partida terminó */
      mark(ok,t){
        if(over) return true;
        A.n++;
        if(ok){ A.good++; F.hit(); F.add(10+Math.min(F.streak-1,5)*2); sfx.ok(); } else { F.miss(); sfx.bad(); A.missed.push(t); }
        say(ok?'ok':'bad',ok?'Correcto.':'Incorrecto.',t);
        if(F.dead()||A.n>=A.total){ close(); return true; }
        A.count(); return false;
      },
      /* fallo que resta una vida sin avanzar de reto */
      slip(t){ if(over) return true; F.miss(); sfx.bad(); A.missed.push(t); say('bad','Incorrecto.',t); if(F.dead()){ close(); return true; } return false; },
      later(s,fn){ timers.push({s,fn}); },
      loop(fn){ tick=fn; },
      btn(html,cls,fn){ const b=document.createElement('button'); b.type='button'; b.className='btn '+cls; b.innerHTML=html; b.addEventListener('click',()=>{ if(over) return; if(paused) return setPause(false); fn(b); }); bar.appendChild(b); return b; },
      keys(map){ F.box.addEventListener('keydown',e=>{ const f=map[e.key]; if(!f) return; e.preventDefault(); if(A.live()) f(e); }); }
    };
    function step(dt){
      if(over) return;
      timers.forEach(t=>t.s-=dt);
      const due=timers.filter(t=>t.s<=0); timers=timers.filter(t=>t.s>0); due.forEach(t=>t.fn());
    }
    function frame(t){
      if(over||!area.isConnected) return;
      const dt=Math.min(.033,(t-last)/1000||0); last=t;
      const run=!paused&&seen; if(run) step(dt); if(tick&&!over) tick(run?dt:0);
      requestAnimationFrame(frame);
    }
    build(A);
    pa=document.createElement('button'); pa.type='button'; pa.className='btn line sm jg-pa'; pa.textContent='Pausa'; pa.addEventListener('click',()=>setPause(!paused)); bar.appendChild(pa);
    A.count(); if(tick) tick(0);
    if('IntersectionObserver' in window) new IntersectionObserver(e=>{ seen=e[0].isIntersecting; if(seen) was=true; else if(was) setPause(true); }).observe(area);
    area.focus({preventScroll:true});
    requestAnimationFrame(frame);
  }
  start();
}

/* lienzo adaptable al ancho disponible */
function lienzo(A,H,label){
  const cv=document.createElement('canvas'); cv.className='jg-cv'; cv.setAttribute('role','img'); cv.setAttribute('aria-label',label); A.area.appendChild(cv);
  const cx=cv.getContext('2d');
  const C={cv,cx,W:0,H,
    fit(){ const w=Math.max(200,A.area.clientWidth||600), r=window.devicePixelRatio||1; if(w===C.W) return false; C.W=w; cv.width=Math.round(w*r); cv.height=Math.round(H*r); cv.style.height=H+'px'; cx.setTransform(r,0,0,r,0,0); return true; },
    at(e){ const b=cv.getBoundingClientRect(); return {x:(e.clientX-b.left)*C.W/b.width, y:(e.clientY-b.top)*H/b.height}; },
    box(x,y,w,h,c){ cx.fillStyle=c; cx.fillRect(x,y,w,h); },
    rr(x,y,w,h,r,fill,line){ cx.beginPath(); cx.moveTo(x+r,y); cx.arcTo(x+w,y,x+w,y+h,r); cx.arcTo(x+w,y+h,x,y+h,r); cx.arcTo(x,y+h,x,y,r); cx.arcTo(x,y,x+w,y,r); cx.closePath(); if(fill){cx.fillStyle=fill;cx.fill()} if(line){cx.strokeStyle=line;cx.lineWidth=2.5;cx.stroke()} },
    dot(x,y,r,c){ cx.fillStyle=c; cx.beginPath(); cx.arc(x,y,r,0,7); cx.fill(); },
    font(s){ cx.font='700 '+s+'px Roboto,Arial,sans-serif'; },
    lines(t,max,s){ C.font(s); const out=[]; let l=''; String(t).split(' ').forEach(w=>{ const n=l?l+' '+w:w; if(l&&cx.measureText(n).width>max){out.push(l);l=w}else l=n }); if(l) out.push(l); return out; },
    text(t,x,y,max,s,color){ const ls=C.lines(t,max,s); cx.fillStyle=color; cx.textAlign='center'; cx.textBaseline='middle'; ls.forEach((l,k)=>cx.fillText(l,x,y+(k-(ls.length-1)/2)*(s+3),max)); return ls.length*(s+3); }
  };
  C.fit(); return C;
}
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const CHEV={l:'M15 5l-7 7 7 7',r:'M9 5l7 7-7 7',u:'M5 15l7-7 7 7',d:'M5 9l7 7 7-7'};
const chev=(k,name)=>`<svg class="jg-chev" viewBox="0 0 24 24" aria-hidden="true"><path d="${CHEV[k]}"/></svg><span class="jg-sr">${name}</span>`;

/* ---------- Juegos de la unidad 1 ---------- */

/* ATRAPA EL ERROR: las tarjetas asoman; solo se golpean las señales de mala calidad
   items:[[texto, 1 si es error, explicación]] */
function topo(el,g){
  juego(el,g,{lives:3,total:g.n||12,unit:'Tarjeta'},A=>{
    const bad=shuffle(g.items.filter(x=>x[1])), fine=shuffle(g.items.filter(x=>!x[1]));
    const q=shuffle(bad.slice(0,Math.ceil(A.total*.6)).concat(fine.slice(0,Math.floor(A.total*.4))));
    A.area.innerHTML=`<div class="jg-holes">${[0,1,2,3,4,5].map(k=>`<button type="button" class="jg-hole" data-k="${k}" aria-label="Hueco ${k+1}"><span><b></b><i></i></span></button>`).join('')}</div>`;
    const holes=$$('.jg-hole',A.area); let cur=-1, left=0, max=1, prev=-1;
    A.ask(g.ask||'Golpea solo los errores',g.sub||'Deja pasar lo correcto');
    function spawn(){
      let k; do{k=Math.floor(Math.random()*6)}while(k===prev); prev=cur=k;
      max=left=Math.max(3.4,5-A.n*.14);
      $('b',holes[k]).textContent=q[A.n][0]; holes[k].setAttribute('aria-label',q[A.n][0]); holes[k].classList.add('up');
    }
    function resolve(hit){
      const it=q[A.n], k=cur; cur=-1; holes[k].classList.remove('up');
      const ok=hit===!!it[1];
      const t=`«${it[0]}» ${(g.words||['es un error','está bien hecho'])[it[1]?0:1]}. ${it[2]||''}`;
      if(!A.mark(ok,t)) A.later(.7,spawn);
    }
    holes.forEach((h,k)=>h.addEventListener('click',()=>{ if(A.live()&&k===cur) resolve(true); }));
    const map={}; [1,2,3,4,5,6].forEach(n=>map[n]=()=>{ if(n-1===cur) resolve(true); }); A.keys(map);
    A.loop(dt=>{ if(cur<0) return; left-=dt; $('i',holes[cur]).style.width=Math.max(0,left/max*100)+'%'; if(left<=0) resolve(false); });
    A.peek=()=>({cur,hit:cur>=0&&!!q[A.n][1]});
    A.later(.8,spawn);
  });
}

/* PIRÁMIDE INVERTIDA: se toca el bloque que corresponde a cada piso; sin reloj
   slots:[nombre de cada piso]  stories:[{name, parts:[textos en orden]}] */
function piramide(el,g){
  juego(el,g,{lives:4,total:g.stories.reduce((a,s)=>a+s.parts.length,0),unit:'Bloque'},A=>{
    A.area.innerHTML='<div class="jg-pyr"></div><div class="jg-pool"></div>';
    const pyr=$('.jg-pyr',A.area), pool=$('.jg-pool',A.area);
    let s=0, p=0, lock=false;
    function ask(){ A.ask(`${g.unit||"Historia"} ${s+1} de ${g.stories.length}: ${g.stories[s].name}`,`Toca el bloque para: ${g.slots[p]}`); $$('.jg-slot',pyr).forEach((x,k)=>x.classList.toggle('now',k===p)); }
    function story(){
      const st=g.stories[s]; p=0; lock=false;
      pyr.innerHTML=st.parts.map((_,k)=>`<div class="jg-slot" style="width:${g.up?100-(st.parts.length-1-k)*9:100-k*9}%">${g.slots[k]}</div>`).join('');
      pool.innerHTML=shuffle(st.parts.map((t,k)=>k)).map(k=>`<button type="button" class="jg-pick" data-k="${k}">${st.parts[k]}</button>`).join('');
      $$('.jg-pick',pool).forEach(b=>b.addEventListener('click',()=>pick(b)));
      ask();
    }
    function pick(b){
      if(!A.live()||lock) return;
      const st=g.stories[s], ok=+b.dataset.k===p, slot=$$('.jg-slot',pyr)[p];
      const t=ok?`Ese bloque es ${g.roles[p]}.`:`Para ${g.roles[p]} iba: <b>${st.parts[p]}</b>.`;
      slot.textContent=st.parts[p]; slot.classList.remove('now'); slot.classList.add('full'); if(!ok) slot.classList.add('shown');
      $(`.jg-pick[data-k="${p}"]`,pool).remove(); p++;
      if(A.mark(ok,t)) return;
      if(p>=st.parts.length){ lock=true; A.later(1.6,()=>{ s++; story(); }); } else ask();
    }
    A.loop(()=>{});
    A.peek=()=>({p,lock});
    story();
  });
}

/* TIRO AL BLANCO: tres dianas que apenas se mecen; se toca la licencia correcta
   key:[[sigla, significado]]  targets:[nombres]  items:[[condiciones, nombre correcto, explicación]] */
function tiro(el,g){
  juego(el,g,{lives:4,total:g.items.length,unit:'Disparo'},A=>{
    const q=shuffle(g.items);
    A.area.insertAdjacentHTML('beforebegin',`<ul class="jg-key">${g.key.map(k=>`<li><b>${k[0]}</b> ${k[1]}</li>`).join('')}</ul>`);
    const C=lienzo(A,290,'Tres dianas. Toca la diana correcta, o usa las teclas 1, 2 y 3.');
    let t=0, names=[], dart=null, flash=null, lock=false;
    const R=()=>Math.min(50,C.W/6-3);
    const targets=()=>names.map((name,i)=>{ const m=RM()?0:1; return {name,r:R(),x:C.W*(i*2+1)/6+Math.sin(t*.9+i*2.1)*3*m,y:(i===1?170:105)+Math.cos(t*.8+i*1.6)*10*m}; });
    function ask(){ const right=q[A.n][1]; names=shuffle([right].concat(shuffle(g.targets.filter(x=>x!==right)).slice(0,2))); flash=null; lock=false; A.ask(g.ask||'Toca la diana correcta',q[A.n][0]); }
    function shoot(x,y){ if(!A.live()||dart||lock) return; dart={x,y,u:0}; sfx.tap(); }
    function land(){
      const d=dart; dart=null;
      const h=targets().map(o=>({o,d:Math.hypot(o.x-d.x,o.y-d.y)})).sort((a,b)=>a.d-b.d)[0];
      if(h.d>h.o.r+12) return A.note('Disparo al aire. Toca sobre una diana.');
      const it=q[A.n], ok=h.o.name===it[1];
      flash={name:h.o.name,ok}; lock=true;
      if(!A.mark(ok,ok?`<b>${it[1]}</b>: ${it[2]}`:`Diste en ${h.o.name}. Era <b>${it[1]}</b>: ${it[2]}`)) A.later(1,ask);
    }
    C.cv.addEventListener('pointerdown',e=>{ e.preventDefault(); A.area.focus({preventScroll:true}); const p=C.at(e); shoot(p.x,p.y); });
    const map={}; [0,1,2].forEach(i=>map[i+1]=()=>{ const o=targets()[i]; shoot(o.x,o.y); }); A.keys(map);
    A.loop(dt=>{
      C.fit(); t+=dt;
      if(dart){ dart.u+=dt/.2; if(dart.u>=1) land(); }
      const cx=C.cx; C.box(0,0,C.W,C.H,'#f4f5f8');
      targets().forEach(o=>{ const f=flash&&flash.name===o.name;
        C.box(o.x-1,0,2,o.y-o.r,'#c9ced9');
        C.dot(o.x,o.y,o.r,'#2e3340'); C.dot(o.x,o.y,o.r-4,'#fff'); C.dot(o.x,o.y,o.r-8,f?(flash.ok?'#1e9e5a':'#c0392b'):'#e07a2c'); C.dot(o.x,o.y,o.r-14,'#fff');
        const sp=o.name.indexOf('-'), a=sp<0?o.name:o.name.slice(0,sp), b=sp<0?'':o.name.slice(sp+1), s=C.W<420?11:15;
        C.text(a,o.x,o.y-(b?s*.65:0),o.r*1.5,s,'#2e3340'); if(b) C.text(b,o.x,o.y+s*.65,o.r*1.5,s,'#2e3340'); });
      C.rr(C.W/2-26,C.H-18,52,26,8,'#2e3340');
      if(dart){ const u=Math.min(1,dart.u), x=C.W/2+(dart.x-C.W/2)*u, y=C.H-16+(dart.y-C.H+16)*u; C.dot(x,y,8,'#e07a2c'); C.dot(x,y,3,'#2e3340'); }
    });
    A.peek=()=>({T:targets(),want:q[A.n]&&q[A.n][1],busy:!!dart||lock,W:C.W});
    ask();
  });
}

/* PAREJAS EN LAS NUBES: revienta de dos en dos las nubes que van juntas
   waves:[[[concepto, ejemplo] x3]] */
function nubes(el,g){
  juego(el,g,{lives:4,total:g.waves.reduce((a,w)=>a+w.length,0),unit:'Pareja'},A=>{
    A.area.innerHTML='<div class="jg-sky"></div>';
    const sky=$('.jg-sky',A.area); let w=0, t=0, C=[], sel=null, rest=0;
    A.ask('Toca dos nubes que vayan juntas','Un concepto y su ejemplo');
    function wave(){
      sel=null; sky.innerHTML='';
      C=shuffle(g.waves[w].flatMap((p,i)=>[{t:p[0],i,k:1},{t:p[1],i,k:0}]));
      rest=g.waves[w].length;
      C.forEach((c,n)=>{ c.n=n; c.el=document.createElement('button'); c.el.type='button'; c.el.className='jg-cloud'+(c.k?' key':''); c.el.textContent=c.t; c.el.addEventListener('click',()=>pick(c)); sky.appendChild(c.el); });
    }
    function pick(c){
      if(!A.live()||c.gone) return;
      if(sel===c){ sel=null; c.el.classList.remove('sel'); return; }
      if(!sel){ sel=c; c.el.classList.add('sel'); sfx.tap(); return; }
      const a=sel; sel=null; a.el.classList.remove('sel');
      if(a.i===c.i&&a.k!==c.k){
        a.gone=c.gone=true; a.el.classList.add('pop'); c.el.classList.add('pop'); rest--;
        const key=a.k?a:c, ex=a.k?c:a;
        if(!A.mark(true,`<b>${key.t}</b>: ${ex.t}.`) && !rest) A.later(1,()=>{ w++; wave(); });
      } else {
        [a,c].forEach(x=>{ x.el.classList.remove('no'); void x.el.offsetWidth; x.el.classList.add('no'); });
        A.slip(`«${a.t}» no va con «${c.t}».`);
      }
    }
    A.loop(dt=>{
      t+=dt*(RM()?0:1); const W=sky.clientWidth||600, cw=Math.min(220,W/2-16);
      C.forEach(c=>{ const col=c.n%2, row=Math.floor(c.n/2);
        const x=W/4+col*W/2-cw/2+Math.sin(t*.8+c.n*1.7)*7, y=24+row*122+(col?18:0)+Math.cos(t*.65+c.n*2.3)*8;
        c.el.style.width=cw+'px'; c.el.style.transform=`translate(${x}px,${y}px)`; });
    });
    A.peek=()=>({C:C.map(c=>({i:c.i,k:c.k,gone:!!c.gone,el:c.el})),w});
    wave();
  });
}

/* ---------- Juegos de la unidad 2 ---------- */

/* CORTES AL RITMO: el problema avanza por la línea de tiempo; se aplica la herramienta en la zona
   tools:[nombres]  items:[[problema, índice de herramienta, explicación]] */
function ritmo(el,g){
  juego(el,g,{lives:3,total:g.n||9,unit:'Problema'},A=>{
    const q=shuffle(g.items).slice(0,A.total);
    A.area.classList.add('jg-narrow');
    A.area.innerHTML=`<div class="jg-track"><div class="jg-hit"><span>${g.zone||'Zona de edición'}</span></div><div class="jg-clip" hidden><b>Problema</b></div></div>`;
    const track=$('.jg-track',A.area), hit=$('.jg-hit',A.area), clip=$('.jg-clip',A.area);
    let x=0, on=false, W=0, cw=150;
    const zoneR=()=>cw*.65+30;
    function spawn(){ W=track.clientWidth||500; cw=Math.min(160,W*.5); x=W; on=true; clip.hidden=false; clip.className='jg-clip'; A.ask(g.ask||'¿Con qué herramienta se arregla?',q[A.n][0]); }
    function resolve(k){
      const it=q[A.n]; on=false; const ok=k===it[1];
      clip.classList.add(ok?'ok':'bad');
      const t=k<0?`Se pasó: «${it[0]}» se arregla con <b>${g.tools[it[1]]}</b>. ${it[2]||''}`:`«${it[0]}»: <b>${g.tools[it[1]]}</b>. ${it[2]||''}`;
      if(!A.mark(ok,t)) A.later(.9,spawn);
    }
    function press(k){ if(!A.live()||!on) return; if(x>zoneR()*.75) return A.note('Todavía no llega a la zona marcada.'); resolve(k); }
    const map={}; g.tools.forEach((n,k)=>{ A.btn(`${n}`,'dark jg-tool',()=>press(k)); map[k+1]=()=>press(k); }); A.keys(map);
    A.loop(dt=>{
      W=track.clientWidth||500; hit.style.width=(zoneR()+cw*.6)+'px';
      if(!on) return;
      x-=dt*(RM()?55:Math.min(110,W*.2)); clip.style.width=cw+'px'; clip.style.transform=`translateX(${x}px)`;
      if(x<-cw*.4) resolve(-1);
    });
    A.peek=()=>({on,ready:on&&x<=zoneR()*.75,k:q[A.n]&&q[A.n][1]});
    A.later(.8,spawn);
  });
}

/* ENCESTA EL FORMATO: se arrastra para apuntar y al soltar se lanza
   hoops:[3 proporciones]  items:[[situación, índice, explicación]] */
function cesta(el,g){
  juego(el,g,{lives:3,total:g.n||7,unit:'Tiro'},A=>{
    const q=shuffle(g.items).slice(0,A.total), G=900, RY=170;
    const C=lienzo(A,370,'Tres canastas. Arrastra para apuntar y suelta para lanzar; o usa flechas y barra espaciadora.');
    let order=shuffle([0,1,2]), aim=null, ball=null, drag=false, got=null;
    const X=i=>C.W*(i*2+1)/6, rw=()=>Math.min(70,C.W/3-20), home=()=>({x:C.W/2,y:C.H-30});
    function vel(){ const h0=home(), ay=clamp(aim.y,24,h0.y-60), vy=-Math.sqrt(2*G*(h0.y-ay)), T=-vy/G; return {vx:(aim.x-h0.x)/T,vy,T}; }
    function ask(){ order=shuffle([0,1,2]); got=null; A.ask(g.ask||'Encesta en el formato que conviene',q[A.n][0]); }
    function shoot(){ if(!A.live()||ball||got) return; const v=vel(), h=home(); ball={x:h.x,y:h.y,vx:v.vx,vy:v.vy}; sfx.tap(); }
    C.cv.addEventListener('pointerdown',e=>{ e.preventDefault(); A.area.focus({preventScroll:true}); if(!A.live()||ball) return; drag=true; aim=C.at(e); try{C.cv.setPointerCapture(e.pointerId)}catch(_){} });
    C.cv.addEventListener('pointermove',e=>{ if(drag) aim=C.at(e); });
    C.cv.addEventListener('pointerup',e=>{ if(!drag) return; drag=false; aim=C.at(e); shoot(); });
    C.cv.addEventListener('pointercancel',()=>{ drag=false; });
    const mv=(dx,dy)=>()=>{ aim={x:clamp(aim.x+dx,0,C.W),y:clamp(aim.y+dy,24,C.H-90)}; };
    A.keys({ArrowLeft:mv(-10,0),ArrowRight:mv(10,0),ArrowUp:mv(0,-12),ArrowDown:mv(0,12),' ':shoot,Enter:shoot});
    A.btn('Lanzar','dark',shoot);
    function score(slot){
      const it=q[A.n], k=order[slot], ok=k===it[1]; got={slot,ok}; ball=null;
      if(!A.mark(ok,ok?`<b>${g.hoops[it[1]]}</b>: ${it[2]}`:`Entró en ${g.hoops[k]}. Convenía <b>${g.hoops[it[1]]}</b>: ${it[2]}`)) A.later(1,ask);
    }
    function update(dt){
      for(let n=0;n<3&&ball;n++){
        const d=dt/3, py=ball.y; ball.vy+=G*d; ball.x+=ball.vx*d; ball.y+=ball.vy*d;
        if(ball.vy>0&&py<RY&&ball.y>=RY){ const s=[0,1,2].find(i=>Math.abs(ball.x-X(i))<rw()/2-3); if(s!==undefined){ score(s); return; } }
        if(ball.y>C.H+20||ball.x<-20||ball.x>C.W+20){ ball=null; A.note('No entró.'); }
      }
    }
    A.loop(dt=>{
      if(C.fit()||!aim) aim={x:C.W/2,y:90};
      if(dt) update(dt);
      const cx=C.cx; C.box(0,0,C.W,C.H,'#f4f5f8'); C.box(0,C.H-14,C.W,14,'#d9a066');
      [0,1,2].forEach(i=>{ const x=X(i), w=rw(), f=got&&got.slot===i, name=g.hoops[order[i]], p=name.split(':').map(Number), s=34/Math.max(p[0],p[1]);
        cx.strokeStyle='#9aa1b4'; cx.lineWidth=1.5; cx.beginPath(); for(let k=0;k<=4;k++){ cx.moveTo(x-w/2+k*w/4,RY); cx.lineTo(x-w*.32+k*w*.16,RY+40); } cx.moveTo(x-w*.32,RY+40); cx.lineTo(x+w*.32,RY+40); cx.stroke();
        C.box(x-w/2,RY-3,w,6,f?(got.ok?'#1e9e5a':'#c0392b'):'#e07a2c'); C.dot(x-w/2,RY,4,'#2e3340'); C.dot(x+w/2,RY,4,'#2e3340');
        C.text(name,x,RY+58,w+14,16,'#2e3340');
        if(p.length===2&&s>0) C.rr(x-p[0]*s/2,RY+88-p[1]*s/2,p[0]*s,p[1]*s,3,'#fff','#2e3340'); });
      const h=home();
      // La guía punteada llega hasta la altura del aro: donde termina, ahí cae el balón
      if(!ball&&!got){ const v=vel(), top=h.y+v.vy*v.T/2, end=top<RY?v.T+Math.sqrt(2*(RY-top)/G):v.T; for(let k=1;k<=18;k++){ const tt=end*k/18; C.dot(h.x+v.vx*tt,h.y+v.vy*tt+G*tt*tt/2,k===18?5:3,k===18?'#e07a2c':'#8a93a8'); }cx.strokeStyle='#2e3340'; cx.lineWidth=2; cx.beginPath(); cx.arc(aim.x,clamp(aim.y,24,h.y-60),9,0,7); cx.stroke(); }
      const b=ball||(got?{x:X(got.slot),y:RY+18}:h);
      C.dot(b.x,b.y,11,'#e07a2c'); cx.strokeStyle='#2e3340'; cx.lineWidth=1.5; cx.beginPath(); cx.arc(b.x,b.y,11,0,7); cx.moveTo(b.x-11,b.y); cx.lineTo(b.x+11,b.y); cx.moveTo(b.x,b.y-11); cx.lineTo(b.x,b.y+11); cx.stroke();
    });
    A.peek=()=>({W:C.W,H:C.H,G,RY,slot:order.indexOf(q[A.n]&&q[A.n][1]),X:[0,1,2].map(X),home:home(),busy:!!ball||!!got,aim(x,y){aim={x,y}}});
    ask();
  });
}

/* CATAPULTA: la marca recorre el suelo; se lanza cuando está sobre la caja correcta
   items:[[enunciado, correcta, falsa, falsa, explicación]] */
function catapulta(el,g){
  juego(el,g,{lives:3,total:g.n||8,unit:'Lanzamiento'},A=>{
    const q=shuffle(g.items).slice(0,A.total), GY=250;
    const C=lienzo(A,300,'Catapulta. Toca o usa la barra espaciadora para lanzar cuando la marca esté sobre la caja.');
    let boxes=[], ph=0, shot=null, hit=null, lock=false;
    const X=i=>C.W*[.40,.63,.86][i], cw=()=>Math.min(60,C.W*.17), mark=()=>{ const u=ph%2; return C.W*.24+(C.W*.72)*(u<1?u:2-u); };
    function ask(){ boxes=shuffle([1,2,3]).map(k=>({k,t:q[A.n][k]})); hit=null; lock=false; A.ask(g.ask||'Lanza a la caja correcta',q[A.n][0]); }
    function fire(){ if(!A.live()||shot||lock) return; shot={tx:mark(),u:0}; sfx.tap(); }
    function land(){
      const s=shot; shot=null;
      const i=[0,1,2].find(i=>Math.abs(s.tx-X(i))<=cw()/2+5);
      if(i===undefined) return A.note('Cayó fuera de las cajas.');
      const it=q[A.n], ok=boxes[i].k===1; hit={i,ok,s:0}; lock=true;
      if(!A.mark(ok,ok?`<b>${it[1]}</b>. ${it[4]}`:`Diste en «${boxes[i].t}». Era <b>${it[1]}</b>. ${it[4]}`)) A.later(1.1,ask);
    }
    C.cv.addEventListener('pointerdown',e=>{ e.preventDefault(); A.area.focus({preventScroll:true}); fire(); });
    A.keys({' ':fire,Enter:fire});
    A.btn('Lanzar','dark',fire);
    A.loop(dt=>{
      C.fit();
      if(!shot&&!lock) ph+=dt*(RM()?.4:.62);
      if(shot){ shot.u+=dt/.75; if(shot.u>=1) land(); }
      if(hit) hit.s+=dt;
      const cx=C.cx, w=cw(); C.box(0,0,C.W,C.H,'#e9f1fa'); C.box(0,GY,C.W,C.H-GY,'#c9d3e1'); C.box(0,GY,C.W,4,'#2e3340');
      boxes.forEach((b,i)=>{ const x=X(i), f=hit&&hit.i===i;
        cx.save(); cx.translate(x,GY-22); if(f){ cx.translate(Math.min(hit.s,.7)*40,Math.min(0,-90*hit.s+120*hit.s*hit.s)); cx.rotate(Math.min(hit.s,.7)*2.2); }
        C.rr(-w/2,-22,w,44,6,f?(hit.ok?'#1e9e5a':'#c0392b'):'#d98b4a','#2e3340'); cx.strokeStyle='#2e3340'; cx.lineWidth=2; cx.beginPath(); cx.moveTo(-w/2+5,-17); cx.lineTo(w/2-5,17); cx.moveTo(w/2-5,-17); cx.lineTo(-w/2+5,17); cx.stroke(); cx.restore();
        const lw=Math.min(130,C.W*.23-4), s=C.W<420?11:14, n=C.lines(b.t,lw-8,s).length, bh=n*(s+3)+12, ly=GY-62-(i===1?52:0);
        C.rr(x-lw/2,ly-bh/2,lw,bh,8,'#fff','#2e3340'); C.text(b.t,x,ly,lw-8,s,'#2e3340'); });
      const bx=Math.max(26,C.W*.08);
      C.box(bx-14,GY-12,30,12,'#2e3340'); C.dot(bx-9,GY,7,'#2e3340'); C.dot(bx+11,GY,7,'#2e3340');
      cx.strokeStyle='#8a5a2b'; cx.lineWidth=6; cx.beginPath(); cx.moveTo(bx,GY-10); cx.lineTo(shot?bx+16:bx-14,GY-40); cx.stroke();
      if(shot){ const u=Math.min(1,shot.u); C.dot(bx+(shot.tx-bx)*u,(GY-40)+18*u-4*150*u*(1-u),10,'#e07a2c'); }
      else { C.dot(bx-14,GY-46,10,'#e07a2c');
        if(!lock){ const m=mark(); cx.fillStyle='#e07a2c'; cx.beginPath(); cx.moveTo(m,GY+8); cx.lineTo(m-10,GY+26); cx.lineTo(m+10,GY+26); cx.closePath(); cx.fill(); C.box(m-1,GY-6,2,14,'#e07a2c'); } }
    });
    A.peek=()=>({mark:mark(),want:X(boxes.findIndex(b=>b.k===1)),busy:!!shot||lock,w:cw()});
    ask();
  });
}

/* FOTÓGRAFO CON PERMISO: se mueve el encuadre y la foto solo puede incluir a quienes autorizaron
   yes:[etiquetas con permiso]  no:[etiquetas sin permiso, explicación] */
function foto(el,g){
  const body=c=>`<svg viewBox="0 0 44 90" aria-hidden="true"><circle cx="22" cy="15" r="13" fill="#e9b48a"/><path d="M9 13c0-12 26-14 26 0-8-5-18-5-26 0z" fill="#2e3340"/><circle cx="17" cy="16" r="1.8" fill="#2e3340"/><circle cx="27" cy="16" r="1.8" fill="#2e3340"/><path d="M17 22q5 4 10 0" fill="none" stroke="#2e3340" stroke-width="1.6"/><rect x="7" y="30" width="30" height="34" rx="11" fill="${c}"/><rect x="12" y="60" width="8" height="28" rx="4" fill="#2e3340"/><rect x="24" y="60" width="8" height="28" rx="4" fill="#2e3340"/></svg>`;
  juego(el,g,{lives:3,total:g.n||6,unit:'Foto'},A=>{
    A.area.innerHTML='<div class="jg-scene"><div class="jg-view"></div></div>';
    const sc=$('.jg-scene',A.area), view=$('.jg-view',A.area);
    let P=[], fx=.5, lock=false, drag=false;
    A.ask('Encuadra solo a quienes puedes publicar','Mueve el marco y toma la foto');
    const fw=()=>(sc.clientWidth||600)<420?.4:.3;
    /* cada persona camina en su mitad: así las etiquetas de una misma fila nunca se enciman */
    const range=side=>{ const W=sc.clientWidth||600, lo=Math.max(.08,39/W), gap=80/W; return side?[.5+gap/2,1-lo]:[lo,.5-gap/2]; };
    function scene(){
      P.forEach(p=>p.el.remove()); lock=false; view.className='jg-view';
      const yes=shuffle(g.yes).slice(0,2).map(t=>({t,ok:true})), no=shuffle(g.no).slice(0,2).map(t=>({t,ok:false}));
      const cols=shuffle(['#e07a2c','#565d6e','#3b7dc4','#2f9e5e']);
      P=shuffle(yes.concat(no)).map((p,i)=>{ p.side=i<2?0:1; const r=range(p.side); p.x=r[0]+Math.random()*(r[1]-r[0]); p.v=(Math.random()<.5?-1:1)*(.035+Math.random()*.05); p.el=document.createElement('div'); p.el.className='jg-p'+(i%2?' back':''); p.el.innerHTML=body(cols[i])+`<small>${p.t}</small>`; sc.insertBefore(p.el,view); return p; });
    }
    const inside=()=>P.filter(p=>Math.abs(p.x-fx)<=fw()/2);
    function snap(){
      if(!A.live()||lock) return;
      const got=inside(); if(!got.length) return A.note('La foto salió vacía.');
      const bad=got.filter(p=>!p.ok), ok=!bad.length; lock=true; view.classList.add(ok?'ok':'bad');
      const list=a=>a.map(p=>`«${p.t}»`).join(' y ');
      if(!A.mark(ok,ok?`Puedes publicarla: salió ${list(got)}.`:`Salió ${list(bad)}: sin permiso esa foto no se publica.`)) A.later(1.3,scene);
    }
    function move(e){ const b=sc.getBoundingClientRect(); fx=clamp((e.clientX-b.left)/b.width,fw()/2,1-fw()/2); }
    sc.addEventListener('pointerdown',e=>{ e.preventDefault(); A.area.focus({preventScroll:true}); if(!A.live()) return; drag=true; move(e); try{sc.setPointerCapture(e.pointerId)}catch(_){} });
    sc.addEventListener('pointermove',e=>{ if(drag&&A.live()) move(e); });
    ['pointerup','pointercancel'].forEach(n=>sc.addEventListener(n,()=>drag=false));
    const nudge=d=>()=>{ fx=clamp(fx+d,fw()/2,1-fw()/2); };
    A.btn(chev('l','Mover marco a la izquierda'),'line sm',nudge(-.08)); A.btn('Tomar foto','dark',snap); A.btn(chev('r','Mover marco a la derecha'),'line sm',nudge(.08));
    A.keys({ArrowLeft:nudge(-.05),ArrowRight:nudge(.05),' ':snap,Enter:snap});
    A.loop(dt=>{
      if(!lock) P.forEach(p=>{ const r=range(p.side); p.x+=p.v*dt*(RM()?.5:1); if(p.x<r[0]){p.x=r[0];p.v=Math.abs(p.v)} if(p.x>r[1]){p.x=r[1];p.v=-Math.abs(p.v)} });
      const f=fw(); fx=clamp(fx,f/2,1-f/2); view.style.left=(fx-f/2)*100+'%'; view.style.width=f*100+'%';
      P.forEach(p=>p.el.style.left=p.x*100+'%');
    });
    A.peek=()=>({P:P.map(p=>({x:p.x,ok:p.ok})),fw:fw(),lock,aim(x){fx=x}});
    scene();
  });
}

/* ---------- Juegos de la unidad 3 ---------- */

/* PESCA DE OPERADORES: se mueve la lancha y baja el anzuelo
   items:[[necesidad, operador correcto, explicación]] */
function pesca(el,g){
  juego(el,g,{lives:3,total:g.n||7,unit:'Pesca'},A=>{
    const q=shuffle(g.items).slice(0,A.total);
    const C=lienzo(A,350,'Mar con peces. Toca el agua para lanzar el anzuelo en ese punto, o usa flechas y barra espaciadora.');
    let F=[], bx=300, tx=300, hy=0, st='idle', fish=null, t=0;
    const TOP=62, HOOK0=70;
    function school(){
      const right=q[A.n][1], others=shuffle(g.items.map(x=>x[1]).filter(x=>x!==right)).slice(0,3);
      F=shuffle([right].concat(others)).map((name,i)=>{ C.font(13); const w=Math.min(C.cx.measureText(name).width+30,C.W-30);
        return {name,w,x:w/2+Math.random()*(C.W-w),y:122+i*60,v:(i%2?-1:1)*(22+Math.random()*26)*(RM()?.5:1)}; });
      fish=null; hy=HOOK0; st='idle'; A.ask(g.ask||'Pesca la respuesta que resuelve',q[A.n][0]);
    }
    function cast(x){ if(!A.live()||st!=='idle') return; if(x!==undefined) tx=clamp(x,14,C.W-14); st='move'; sfx.tap(); }
    function land(){
      const it=q[A.n], f=fish, ok=f.name===it[1]; st='wait';
      if(!A.mark(ok,ok?`<b>${it[1]}</b>: ${it[2]}`:`Pescaste ${f.name}. Servía <b>${it[1]}</b>: ${it[2]}`)) A.later(.9,school);
    }
    C.cv.addEventListener('pointerdown',e=>{ e.preventDefault(); A.area.focus({preventScroll:true}); cast(C.at(e).x); });
    const mv=d=>()=>{ if(st==='idle'){ bx=tx=clamp(bx+d,14,C.W-14); } };
    A.keys({ArrowLeft:mv(-22),ArrowRight:mv(22),' ':()=>cast(),ArrowDown:()=>cast(),Enter:()=>cast()});
    A.btn(chev('l','Mover lancha a la izquierda'),'line sm',mv(-30)); A.btn('Lanzar','dark',()=>cast()); A.btn(chev('r','Mover lancha a la derecha'),'line sm',mv(30));
    function update(dt){
      t+=dt;
      F.forEach(f=>{ if(f===fish) return; f.x+=f.v*dt; if(f.x<f.w/2){f.x=f.w/2;f.v=Math.abs(f.v)} if(f.x>C.W-f.w/2){f.x=C.W-f.w/2;f.v=-Math.abs(f.v)} });
      if(st==='move'){ const d=tx-bx, s=420*dt; if(Math.abs(d)<=s){bx=tx;st='drop'} else bx+=Math.sign(d)*s; }
      else if(st==='drop'){ hy+=250*dt; const f=F.find(f=>Math.abs(bx-f.x)<f.w/2-4&&Math.abs(hy-f.y)<14); if(f){fish=f;st='reel'} else if(hy>=C.H-8) st='reel'; }
      else if(st==='reel'){ hy-=330*dt; if(fish){fish.x=bx;fish.y=hy+10} if(hy<=HOOK0){ hy=HOOK0; if(fish) land(); else st='idle'; } }
    }
    A.loop(dt=>{
      if(C.fit()){ bx=tx=C.W/2; school(); }
      if(dt) update(dt);
      const cx=C.cx; C.box(0,0,C.W,C.H,'#eef4fb'); C.box(0,TOP,C.W,C.H-TOP,'#bcd9f0'); C.box(0,C.H-10,C.W,10,'#d9c08f');
      cx.strokeStyle='#fff'; cx.lineWidth=2; cx.beginPath(); for(let x=-30+(t*14)%30;x<C.W+30;x+=30){ cx.moveTo(x,TOP+4); cx.quadraticCurveTo(x+7,TOP-3,x+15,TOP+4); } cx.stroke();
      cx.strokeStyle='#2e3340'; cx.lineWidth=1.5; cx.beginPath(); cx.moveTo(bx,28); cx.lineTo(bx,hy); cx.stroke();
      cx.lineWidth=3; cx.beginPath(); cx.arc(bx-5,hy,5,0,Math.PI); cx.stroke();
      cx.fillStyle='#2e3340'; cx.beginPath(); cx.moveTo(bx-44,TOP-16); cx.lineTo(bx+44,TOP-16); cx.lineTo(bx+28,TOP+6); cx.lineTo(bx-28,TOP+6); cx.closePath(); cx.fill();
      C.dot(bx-18,TOP-32,8,'#e9b48a'); C.box(bx-26,TOP-25,16,10,'#e07a2c'); cx.strokeStyle='#8a5a2b'; cx.lineWidth=3; cx.beginPath(); cx.moveTo(bx-12,TOP-20); cx.lineTo(bx,28); cx.stroke();
      F.forEach(f=>{ const d=f.v>0?1:-1, c=f===fish?'#e07a2c':'#2e3340';
        cx.fillStyle=c; cx.beginPath(); cx.moveTo(f.x-d*(f.w/2-4),f.y); cx.lineTo(f.x-d*(f.w/2+14),f.y-13); cx.lineTo(f.x-d*(f.w/2+14),f.y+13); cx.closePath(); cx.fill();
        C.rr(f.x-f.w/2,f.y-17,f.w,34,17,'#fff',c); C.text(f.name,f.x,f.y+1,f.w-14,13,'#2e3340'); C.dot(f.x+d*(f.w/2-7),f.y-7,2.4,c); });
    });
    A.peek=()=>({F:F.map(f=>({name:f.name,x:f.x,y:f.y,v:f.v,w:f.w})),want:q[A.n]&&q[A.n][1],st,bx,cast});
    bx=tx=C.W/2; school();
  });
}

/* PORTERO DE FUENTES: se atajan las dudosas y se dejan entrar las confiables
   items:[[fuente, 1 si es dudosa, explicación]] */
function portero(el,g){
  juego(el,g,{lives:3,total:g.n||9,unit:g.unit||'Turno'},A=>{
    const bad=shuffle(g.items.filter(x=>x[1])), fine=shuffle(g.items.filter(x=>!x[1]));
    const q=shuffle(bad.slice(0,Math.ceil(A.total/2)).concat(fine.slice(0,Math.floor(A.total/2))));
    const C=lienzo(A,350,'Portería. Arrastra al portero, o usa las flechas.');
    let kx=300, ball=null, res=null, drag=false;
    const kw=()=>Math.min(100,C.W*.3), LY=292;
    function kick(){ res=null; ball={sx:C.W*(.3+Math.random()*.4),tx:26+Math.random()*(C.W-52),u:0}; A.ask(g.ask||'Ataja lo peligroso; deja entrar lo seguro',q[A.n][0]); }
    function arrive(){
      const it=q[A.n], blocked=Math.abs(ball.tx-kx)<kw()/2+10, ok=blocked===!!it[1];
      res={blocked,ok,x:ball.tx}; ball=null;
      const t=`«${it[0]}» ${(g.words||['es peligroso','es seguro'])[it[1]?0:1]}. ${it[2]||''}`;
      if(!A.mark(ok,t)) A.later(1.1,kick);
    }
    const set=x=>{ kx=clamp(x,kw()/2,C.W-kw()/2); };
    C.cv.addEventListener('pointerdown',e=>{ e.preventDefault(); A.area.focus({preventScroll:true}); if(!A.live()) return; drag=true; set(C.at(e).x); try{C.cv.setPointerCapture(e.pointerId)}catch(_){} });
    C.cv.addEventListener('pointermove',e=>{ if(A.live()&&(drag||e.pointerType==='mouse')) set(C.at(e).x); });
    ['pointerup','pointercancel'].forEach(n=>C.cv.addEventListener(n,()=>drag=false));
    A.btn(chev('l','Mover portero a la izquierda'),'dark',()=>set(kx-Math.max(50,C.W*.16))); A.btn(chev('r','Mover portero a la derecha'),'dark',()=>set(kx+Math.max(50,C.W*.16)));
    A.keys({ArrowLeft:()=>set(kx-34),ArrowRight:()=>set(kx+34)});
    A.loop(dt=>{
      if(C.fit()) kx=C.W/2;
      if(ball){ ball.u+=dt/(RM()?6:4.4); if(ball.u>=1) arrive(); }
      const cx=C.cx; C.box(0,0,C.W,C.H,'#4c9f63'); for(let k=0;k<7;k+=2) C.box(0,k*50,C.W,50,'#55aa6c');
      cx.strokeStyle='#fff'; cx.lineWidth=2; cx.beginPath(); cx.arc(C.W/2,20,46,0,Math.PI); cx.stroke();
      C.box(8,LY+16,C.W-16,40,'#e9f1fa'); cx.strokeStyle='#c3cddd'; cx.lineWidth=1; cx.beginPath(); for(let x=8;x<C.W-8;x+=14){cx.moveTo(x,LY+16);cx.lineTo(x,LY+56)} cx.moveTo(8,LY+36); cx.lineTo(C.W-8,LY+36); cx.stroke();
      C.box(6,LY+12,C.W-12,6,'#fff');
      const k=kw();
      C.dot(kx,LY-22,11,'#e9b48a'); C.rr(kx-17,LY-12,34,26,8,'#e07a2c','#2e3340');
      cx.strokeStyle='#e07a2c'; cx.lineWidth=9; cx.lineCap='round'; cx.beginPath(); cx.moveTo(kx-15,LY-4); cx.lineTo(kx-k/2+8,LY-12); cx.moveTo(kx+15,LY-4); cx.lineTo(kx+k/2-8,LY-12); cx.stroke(); cx.lineCap='butt';
      C.dot(kx-k/2+6,LY-12,8,'#fff'); C.dot(kx+k/2-6,LY-12,8,'#fff');
      const draw=(x,y,r)=>{ C.dot(x,y,r,'#fff'); cx.strokeStyle='#2e3340'; cx.lineWidth=2; cx.beginPath(); cx.arc(x,y,r,0,7); cx.stroke(); C.text('?',x,y+1,r*2,Math.round(r),'#2e3340'); };
      if(ball){ const u=ball.u, x=ball.sx+(ball.tx-ball.sx)*u, y=34+(LY-14-34)*u*u*.55+(LY-48)*u*.45; draw(x,Math.min(y,LY-10),10+u*11);
        C.box(ball.tx-16,LY+4,32,4,'rgba(255,255,255,.75)'); }
      if(res){ draw(res.x,res.blocked?LY-38:LY+34,20); C.rr(C.W/2-90,120,180,38,10,res.ok?'#1e9e5a':'#c0392b'); C.text(res.blocked?'Atajada':'Entró',C.W/2,139,170,17,'#fff'); }
    });
    A.peek=()=>({tx:ball&&ball.tx,bad:!!(q[A.n]&&q[A.n][1]),W:C.W,set,kw:kw()});
    kx=C.W/2; A.later(.8,kick);
  });
}

/* MENSAJERO DE TRÁMITES: la moto cambia de carril hacia la institución correcta
   places:[nombres]  items:[[pedido, índice, explicación]] */
function moto(el,g){
  juego(el,g,{lives:3,total:g.n||8,unit:'Entrega'},A=>{
    const q=shuffle(g.items).slice(0,A.total);
    const C=lienzo(A,370,'Calle de tres carriles. Toca un carril o usa las flechas.');
    let lane=1, px=0, gate=null, road=0, flash=null;
    const X=i=>C.W*(i*2+1)/6, MY=320;
    function send(){ const it=q[A.n]; const others=shuffle(g.places.map((_,k)=>k).filter(k=>k!==it[1])).slice(0,2); gate={y:-36,k:shuffle([it[1]].concat(others))}; flash=null; A.ask(g.ask||'Lleva cada pedido a su destino',it[0]); }
    function arrive(){
      const it=q[A.n], k=gate.k[lane], ok=k===it[1]; flash={lane,ok,k:gate.k}; gate=null;
      if(!A.mark(ok,ok?`<b>${g.places[it[1]]}</b> ${it[2]}`:`Llegaste a ${g.places[k]}. Lo correcto: <b>${g.places[it[1]]}</b> ${it[2]}`)) A.later(.9,send);
    }
    const go=l=>{ lane=clamp(l,0,2); sfx.tap(); };
    C.cv.addEventListener('pointerdown',e=>{ e.preventDefault(); A.area.focus({preventScroll:true}); if(A.live()) go(Math.floor(C.at(e).x/(C.W/3))); });
    A.btn(chev('l','Carril izquierdo'),'dark',()=>go(lane-1)); A.btn(chev('r','Carril derecho'),'dark',()=>go(lane+1));
    A.keys({ArrowLeft:()=>go(lane-1),ArrowRight:()=>go(lane+1),1:()=>go(0),2:()=>go(1),3:()=>go(2)});
    function sign(i,y,name,c){ const w=C.W/3-10, s=C.W<420?11:15; C.rr(X(i)-w/2,y-27,w,54,10,c,'#2e3340'); C.text(name,X(i),y+1,w-8,s,c==='#fff'?'#2e3340':'#fff'); }
    A.loop(dt=>{
      if(C.fit()) px=X(lane);
      road=(road+dt*(gate?150:60))%48; px+=(X(lane)-px)*Math.min(1,dt*14);
      if(gate){ gate.y+=dt*(RM()?52:72); if(gate.y>=MY-46) arrive(); }
      const cx=C.cx; C.box(0,0,C.W,C.H,'#565d6e'); C.box(0,0,4,C.H,'#fff'); C.box(C.W-4,0,4,C.H,'#fff');
      [1,2].forEach(k=>{ for(let y=-48+road;y<C.H;y+=48) C.box(C.W*k/3-2,y,4,26,'#f2c14e'); });
      if(gate) gate.k.forEach((k,i)=>sign(i,gate.y,g.places[k],'#fff'));
      if(flash) flash.k.forEach((k,i)=>sign(i,MY-52,g.places[k],i===flash.lane?(flash.ok?'#1e9e5a':'#c0392b'):'#fff'));
      C.rr(px-6,MY-16,12,18,5,'#1e2129'); C.rr(px-6,MY+24,12,18,5,'#1e2129');
      C.rr(px-13,MY-4,26,36,9,'#e07a2c','#2e3340'); C.box(px-19,MY-6,38,5,'#2e3340');
      C.rr(px-12,MY+16,24,18,4,'#fff','#2e3340'); C.dot(px,MY+6,9,'#2e3340');
    });
    A.peek=()=>({lane,want:gate?gate.k.indexOf(q[A.n][1]):-1,go});
    px=X(1); A.later(.8,send);
  });
}

/* CULEBRITA DEL BIENESTAR: come la letra del hábito saludable
   good:[hábitos]  bad:[señales de alerta] */
function culebra(el,g){
  juego(el,g,{lives:3,total:g.n||7,unit:'Ronda'},A=>{
    const aw=A.area.clientWidth||600, side=Math.min(30,Math.floor(Math.max(200,aw)/(aw<420?11:15)));
    const C=lienzo(A,side*11,'Tablero de la culebrita. Usa las flechas o toca hacia donde quieres girar.');
    const goods=shuffle(g.good), bads=shuffle(g.bad), ROWS=11;
    let cols=15, cell=30, ox=0, oy=0, body=[], dir=[1,0], queue=[], foods=[], acc=0, wait=3.5, grow=0;
    function layout(){ cols=C.W<420?11:15; cell=Math.min(30,Math.floor(C.W/cols)); ox=(C.W-cols*cell)/2; oy=(C.H-ROWS*cell)/2; body=[[3,5],[2,5],[1,5]]; dir=[1,0]; queue=[]; }
    const mod=(a,n)=>((a%n)+n)%n;
    function serve(){
      const h=body[0], pick=[{t:goods[A.n%goods.length],good:true},{t:bads[(A.n*2)%bads.length],good:false},{t:bads[(A.n*2+1)%bads.length],good:false}];
      foods=[];
      shuffle(pick).forEach((f,i)=>{ let p,n=0; do{ p=[Math.floor(Math.random()*cols),Math.floor(Math.random()*ROWS)]; n++; }
        while(n<400&&(body.some(b=>b[0]===p[0]&&b[1]===p[1])||foods.some(o=>Math.abs(o.p[0]-p[0])+Math.abs(o.p[1]-p[1])<4)||Math.abs(p[0]-h[0])+Math.abs(p[1]-h[1])<4||(dir[0]?p[1]===h[1]:p[0]===h[0])));
        f.p=p; f.l='ABC'[i]; foods.push(f); });
      A.ask(g.ask||'Come la letra correcta',`<ul class="jg-legend">${foods.map(f=>`<li><i>${f.l}</i>${f.t}</li>`).join('')}</ul>`);
    }
    function turn(d){ if(!A.live()) return; const last=queue.length?queue[queue.length-1]:dir; if((d[0]&&last[0])||(d[1]&&last[1])) { wait=0; return; } if(queue.length<2) queue.push(d); wait=0; }
    function move(){
      if(queue.length) dir=queue.shift();
      const h=[mod(body[0][0]+dir[0],cols),mod(body[0][1]+dir[1],ROWS)];
      body.unshift(h); if(grow>0) grow--; else body.pop();
      const f=foods.find(f=>f.p[0]===h[0]&&f.p[1]===h[1]);
      if(f){ const right=foods.find(x=>x.good); if(f.good) grow+=2;
        if(!A.mark(f.good,f.good?`«${f.t}» ${(g.words||[])[0]||"es correcta"}.`:`«${f.t}» ${(g.words||[])[1]||"no es correcta"}. Era «${right.t}».`)){ serve(); acc=-1.2; } }
    }
    const U=[0,-1],D=[0,1],L=[-1,0],R=[1,0];
    A.keys({ArrowUp:()=>turn(U),ArrowDown:()=>turn(D),ArrowLeft:()=>turn(L),ArrowRight:()=>turn(R)});
    C.cv.addEventListener('pointerdown',e=>{ e.preventDefault(); A.area.focus({preventScroll:true}); const p=C.at(e), h=body[0], dx=p.x-(ox+(h[0]+.5)*cell), dy=p.y-(oy+(h[1]+.5)*cell); if(dir[0]) turn(dy<0?U:D); else turn(dx<0?L:R); });
    A.bar.classList.add('jg-pad');
    A.btn(chev('l','Izquierda'),'dark',()=>turn(L)); A.btn(chev('u','Arriba'),'dark',()=>turn(U)); A.btn(chev('d','Abajo'),'dark',()=>turn(D)); A.btn(chev('r','Derecha'),'dark',()=>turn(R));
    A.loop(dt=>{
      if(C.fit()){ layout(); serve(); }
      if(dt){ if(wait>0) wait-=dt; else { acc+=dt; const s=RM()?.45:.3; while(acc>=s&&A.live()){ acc-=s; move(); } } }
      const cx=C.cx; C.box(0,0,C.W,C.H,'#e6e8ee');
      for(let x=0;x<cols;x++) for(let y=0;y<ROWS;y++) C.box(ox+x*cell,oy+y*cell,cell,cell,(x+y)%2?'#f4f5f8':'#fff');
      body.forEach((b,i)=>{ C.rr(ox+b[0]*cell+1.5,oy+b[1]*cell+1.5,cell-3,cell-3,7,i?'#565d6e':'#2e3340'); });
      const h=body[0]; C.dot(ox+(h[0]+.5)*cell+dir[0]*4-dir[1]*5,oy+(h[1]+.5)*cell+dir[1]*4-dir[0]*5,3,'#fff'); C.dot(ox+(h[0]+.5)*cell+dir[0]*4+dir[1]*5,oy+(h[1]+.5)*cell+dir[1]*4+dir[0]*5,3,'#fff');
      foods.forEach(f=>{ const x=ox+(f.p[0]+.5)*cell, y=oy+(f.p[1]+.5)*cell; C.dot(x,y,cell/2,'#e07a2c'); C.text(f.l,x,y+1,cell,Math.round(cell*.6),'#fff'); });
    });
    layout(); serve();
    A.peek=()=>({head:body[0],dir,cols,ROWS,foods:foods.map(f=>({p:f.p,good:f.good})),turn,wait});
  });
}

/* ---------- Juegos propios de Laboratorio I ---------- */

/* INTERRUPTORES: se encienden bits hasta formar el número pedido (sin reloj)
   bits:[16,8,4,2,1]  targets:[números] */
function bits(el,g){
  juego(el,g,{lives:3,total:g.n||8,unit:'Número'},A=>{
    const W=g.bits||[16,8,4,2,1], q=shuffle(g.targets).slice(0,A.total);
    A.area.innerHTML='<div class="jg-bits"></div>';
    const box=$('.jg-bits',A.area); let v=W.map(()=>0), lock=false;
    function draw(cls){ box.innerHTML=W.map((w,i)=>`<button type="button" class="jg-bit${v[i]?' on':''}${cls?' '+cls:''}" data-i="${i}" aria-pressed="${!!v[i]}" aria-label="Interruptor de valor ${w}"><b>${v[i]}</b><small>${w}</small></button>`).join(''); }
    function ask(){ v=W.map(()=>0); lock=false; draw(); A.ask('Enciende los interruptores que forman',q[A.n]); }
    function toggle(i){ if(!A.live()||lock) return; v[i]^=1; sfx.tap(); draw(); }
    function send(){
      if(!A.live()||lock) return;
      const n=q[A.n], sum=W.reduce((a,w,i)=>a+w*v[i],0), ok=sum===n, bin=n.toString(2).padStart(W.length,'0');
      const parts=W.filter((w,i)=>bin[i]==='1').join(' + '); lock=true; draw(ok?'ok':'bad');
      if(!A.mark(ok,(ok?'':`Formaste ${sum}. `)+`<b>${n} = ${bin}</b> en binario (${parts}).`)) A.later(1.4,ask);
    }
    box.addEventListener('click',e=>{ const b=e.target.closest('.jg-bit'); if(b) toggle(+b.dataset.i); });
    A.btn('Entregar número','dark',send);
    const map={}; W.forEach((w,i)=>map[i+1]=()=>toggle(i)); A.keys(map);
    A.peek=()=>({n:q[A.n],lock,W,v:v.slice(),toggle,send});
    ask();
  });
}

/* CUADRÍCULA DE CELDAS: marcar la celda o el rango que se pide
   items:[[orden, 'B2:C4' o 'B6;C6', explicación]] */
function celdas(el,g){
  juego(el,g,{lives:3,total:g.n||7,unit:'Selección'},A=>{
    const cols=g.cols||5, rows=g.rows||6, L='ABCDEFGH', q=shuffle(g.items).slice(0,A.total);
    const expand=s=>{ const out=new Set(); s.split(';').forEach(p=>{ const [a,b=a]=p.split(':'); for(let c=L.indexOf(a[0]);c<=L.indexOf(b[0]);c++) for(let r=+a.slice(1);r<=+b.slice(1);r++) out.add(L[c]+r); }); return out; };
    let h='<span></span>'+Array.from({length:cols},(_,c)=>`<span>${L[c]}</span>`).join('');
    for(let r=1;r<=rows;r++) h+=`<span>${r}</span>`+Array.from({length:cols},(_,c)=>`<button type="button" data-c="${L[c]}${r}" aria-label="Celda ${L[c]}${r}" aria-pressed="false"></button>`).join('');
    A.area.innerHTML=`<div class="jg-sheet" style="grid-template-columns:38px repeat(${cols},1fr)">${h}</div>`;
    const cells=$$('.jg-sheet button',A.area); let lock=false;
    function ask(){ lock=false; cells.forEach(b=>{b.className='';b.setAttribute('aria-pressed','false')}); A.ask('Marca en la hoja y confirma',q[A.n][0]); }
    cells.forEach(b=>b.addEventListener('click',()=>{ if(!A.live()||lock) return; b.setAttribute('aria-pressed',String(b.classList.toggle('on'))); sfx.tap(); }));
    function send(){
      if(!A.live()||lock) return;
      if(!cells.some(b=>b.classList.contains('on'))) return A.note('Marca al menos una celda.');
      const it=q[A.n], want=expand(it[1]); let ok=true; lock=true;
      cells.forEach(b=>{ const w=want.has(b.dataset.c), p=b.classList.contains('on'); if(w!==p) ok=false; b.className=w&&p?'ok':w?'miss':p?'bad':''; });
      if(!A.mark(ok,(ok?'':`Era <b>${it[1].replace(/;/g,' y ')}</b>. `)+(it[2]||''))) A.later(1.6,ask);
    }
    A.btn('Confirmar selección','dark',send);
    A.peek=()=>({want:[...expand(q[A.n][1])],lock,send,cells});
    ask();
  });
}

/* ---------- Juego propio de Sistemas e Instalación de Software ---------- */

/* PINES: colocar los ocho hilos en el conector RJ45, en orden (sin reloj)
   rounds:[{name:'…', guide:true|false}] · orden T568B */
function pines(el,g){
  const NAMES=['Blanco-naranja','Naranja','Blanco-verde','Azul','Blanco-azul','Verde','Blanco-café','Café'];
  const COL=[['#e07a2c',1],['#e07a2c',0],['#2f9e5f',1],['#2f6fd0',0],['#2f6fd0',1],['#2f9e5f',0],['#8a5a36',1],['#8a5a36',0]];
  const wire=i=>{ const [c,striped]=COL[i];
    return `<svg viewBox="0 0 24 60" preserveAspectRatio="none" aria-hidden="true"><rect x="1" y="1" width="22" height="58" rx="5" fill="${striped?'#fff':c}"/>${striped?[0,1,2,3].map(k=>`<path d="M1 ${10+k*14}l22-9v7l-22 9z" fill="${c}"/>`).join(''):''}<rect x="1" y="1" width="22" height="58" rx="5" fill="none" stroke="#2e3340" stroke-width="1.5"/></svg>`; };
  const rounds=g.rounds||[{name:'Primer extremo, con guía',guide:true},{name:'Segundo extremo, de memoria',guide:false}];
  juego(el,g,{lives:4,total:rounds.length*8,unit:'Hilo'},A=>{
    let r=0, p=0, bag=shuffle([0,1,2,3,4,5,6,7]), lock=false;
    A.area.innerHTML='<div class="jg-rj"></div><div class="jg-wires"></div>';
    const rj=$('.jg-rj',A.area), box=$('.jg-wires',A.area);
    function draw(){
      const R=rounds[r];
      rj.innerHTML=NAMES.map((n,i)=>`<div class="jg-pin${i===p?' next':''}"><b>${i+1}</b>${i<p?wire(i):'<span class="jg-hole"></span>'}${R.guide?`<small>${n.replace('-','-<wbr>')}</small>`:''}</div>`).join('');
      box.innerHTML=bag.map(i=>`<button type="button" class="jg-wire" data-i="${i}"${i<p?' disabled':''}>${wire(i)}<small>${NAMES[i].replace('-','-<wbr>')}</small></button>`).join('');
    }
    function ask(){ lock=false; draw(); A.ask(`${rounds[r].name} · norma T568B`,`¿Qué hilo va en el pin ${p+1}?`); }
    function pick(i){
      if(!A.live()||lock||i<p) return;
      const ok=i===p, n=p+1; sfx.tap(); p++; lock=true; draw();
      const done=A.mark(ok,ok?`Pin ${n}: <b>${NAMES[n-1]}</b>.`:`En el pin ${n} va <b>${NAMES[n-1]}</b>, no ${NAMES[i].toLowerCase()}.`);
      if(done) return;
      if(p===8) A.later(1.5,()=>{ r++; p=0; bag=shuffle(bag); ask(); });
      else A.later(ok?.5:1.4,ask);
    }
    box.addEventListener('click',e=>{ const b=e.target.closest('.jg-wire'); if(b) pick(+b.dataset.i); });
    A.peek=()=>({r,p,lock,pick});
    ask();
  });
}

/* ============================================================
   Una ilustración propia por semana (dentro de app.js). Se coloca
   en el desarrollo del contenido, después de la primera sección.
   Clave: id de la semana. Cada una: [pie de figura, () => dibujo].
   Lienzo 640 × 360. Colores: naranja, gris pizarra y blanco.
   ============================================================ */
const iS='#2e3340', iO='#e07a2c', iL='#fff3e8', iG='#566074', iM='#aab0be', iP='#eef0f4', iW='#fff', iSk='#f6c9a0';
const iT=(x,y,t,fs,fill,anchor,w)=>`<text x="${x}" y="${y}" font-size="${fs||18}" fill="${fill||iS}" text-anchor="${anchor||'middle'}" font-weight="${w||700}" font-family="Roboto,Segoe UI,Arial,sans-serif">${t}</text>`;
const iR=(x,y,w,h,fill,r,st,sw,extra)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r===undefined?10:r}" fill="${fill}"${st?` stroke="${st}" stroke-width="${sw||3}"`:''} ${extra||''}/>`;
const iC=(x,y,r,fill,st,sw)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}"${st?` stroke="${st}" stroke-width="${sw||3}"`:''}/>`;
const iP_=(d,fill,st,sw,extra)=>`<path d="${d}" fill="${fill||'none'}"${st?` stroke="${st}" stroke-width="${sw||3}" stroke-linecap="round" stroke-linejoin="round"`:''} ${extra||''}/>`;
const iA=(d,c)=>iP_(d,'none',c||iO,4,'marker-end="url(#iah)"');
const iIc=(n,x,y,s)=>`<g transform="translate(${x} ${y}) scale(${s/100})">${ART.ICON[n]||''}</g>`;
const iLines=(x,y,w,n,gap,c)=>Array.from({length:n},(_,i)=>iR(x,y+i*(gap||12),i===n-1?w*.6:w,5,c||iM,2.5)).join('');
const iCheck=(x,y,ok)=>iC(x,y,12,ok?iO:iG)+iP_(ok?`M${x-6} ${y}l4 5 8-9`:`M${x-5} ${y-5}l10 10M${x+5} ${y-5}l-10 10`,'none',iW,3);
/* persona sencilla: (x,y) es el centro de la cabeza */
const iMan=(x,y,s,shirt)=>`<g transform="translate(${x} ${y}) scale(${s||1})">${iP_('M-34 82q0-52 34-52t34 52z',shirt||iO,iS,3)}${iC(0,0,24,iSk,iS,3)}${iP_('M-24 -2q0-30 25-28t23 28q-10-14-24-12t-24 12z',iS)}${iC(-8,1,2.6,iS)}${iC(8,1,2.6,iS)}${iP_('M-7 11q7 6 14 0','none',iS,2.4)}</g>`;
const iScreen=(x,y,w,h)=>iR(x,y,w,h,iS,10)+iR(x+8,y+8,w-16,h-16,iW,4)+iR(x+w/2-12,y+h,24,18,iG,2)+iR(x+w/2-44,y+h+16,88,8,iS,4);
const iPhone=(x,y,w,h)=>iR(x,y,w,h,iS,16)+iR(x+6,y+14,w-12,h-30,iW,5)+iC(x+w/2,y+h-8,3.5,iW);
const iTag=(x,y,w,t,fill,col,fs)=>iR(x-w/2,y-18,w,28,fill||iS,14)+iT(x,y+2,t,fs||16,col||iW);

const ILLUS = {};
function illusHTML(id){
  const x=ILLUS[id]; if(!x) return '';
  return `<figure class="art illus"><svg viewBox="0 0 640 360" role="img" aria-label="${x[0]}"><defs><marker id="iah" markerWidth="4" markerHeight="4" refX="2.6" refY="2" orient="auto"><path d="M0 0L4 2L0 4z" fill="${iO}"/></marker></defs>${x[1]()}</svg><figcaption>${x[0]}</figcaption></figure>`;
}

/* Ilustraciones Unidad 1 */
const iPage=(x,y,w,h)=>iP_(`M${x} ${y}h${w-22}l22 22v${h-22}h${-w}z`,iW,iS,3)+iP_(`M${x+w-22} ${y}v22h22`,iP,iS,3);
const iFolder=(x,y,w,h,c)=>iP_(`M${x} ${y+6}v${h-6}h${w}v${-(h-12)}h${-w*.5}l-6-6h${-(w*.5-6)}z`,c||iO,iS,2.5);
const iChip=(x,y,s,fill,t,fs)=>Array.from({length:5},(_,i)=>{const o=s*.17+i*s*.165;return iR(x+o-3,y-9,6,11,iG,1)+iR(x+o-3,y+s-2,6,11,iG,1)+iR(x-9,y+o-3,11,6,iG,1)+iR(x+s-2,y+o-3,11,6,iG,1)}).join('')+iR(x,y,s,s,fill||iS,8)+(t?iT(x+s/2,y+s/2+(fs||18)*.36,t,fs||18,iW):'');
const iStick=(x,y,w,h,notch)=>iR(x,y,w,h,iG,4)+Array.from({length:Math.floor((w-24)/34)},(_,i)=>iR(x+14+i*34,y+8,24,h-26,iS,3)).join('')+Array.from({length:Math.floor((w-16)/8)},(_,i)=>iR(x+9+i*8,y+h-10,4,10,iO,0)).join('')+iR(x+w*notch-6,y+h-12,12,14,iW,0);
const iKeyb=(x,y,w,h)=>iR(x,y,w,h,iS,6)+Array.from({length:3},(_,r)=>Array.from({length:8},(_,c)=>iR(x+6+c*(w-12)/8,y+6+r*(h-12)/3,(w-12)/8-3,(h-12)/3-3,iW,2)).join('')).join('');
const iLap=(x,y,w,h)=>iR(x,y,w,h,iS,8)+iR(x+7,y+7,w-14,h-14,iW,3)+iP_(`M${x-16} ${y+h}h${w+32}l-8 12h${-(w+16)}z`,iG,iS,2);

Object.assign(ILLUS,{
'u1-semana-1':['Los datos entran, el procesador los trabaja apoyado en la memoria y el almacenamiento, y sale un resultado.',()=>
  iKeyb(24,96,130,62)+iT(89,186,'Entrada',16,iO)
  +iA('M162 127h66')+iChip(262,76,104,iS,'CPU',22)+iA('M400 127h60')
  +iScreen(472,72,144,96)+iT(544,214,'Salida',16,iO)
  +iR(150,248,160,70,iL,10,iO,3)+iT(230,278,'Memoria RAM',16)+iT(230,300,'lo que se usa ahora',12,iG,'middle',400)
  +iR(330,248,160,70,iP,10,iS,3)+iT(410,278,'Almacenamiento',16)+iT(410,300,'lo que se conserva',12,iG,'middle',400)
  +iP_('M314 192v32M230 224h180M230 224v22M410 224v22','none',iO,5)+iT(436,218,'buses',14,iO,'start')
  +iT(314,48,'Proceso',16,iO)],

'u1-semana-2':['Dentro del gabinete, cada componente se conecta a la placa base o recibe energía de la fuente.',()=>
  iR(150,16,340,328,iS,14)+iR(166,32,308,222,'#3d4659',8)
  +iC(250,104,46,iM,iW,3)+Array.from({length:6},(_,i)=>`<g transform="rotate(${i*60} 250 104)">${iP_('M250 104q22-8 20-34q-22 4-20 34z',iW)}</g>`).join('')+iC(250,104,10,iO)
  +[326,346,366,386].map((x,i)=>iR(x,46,12,120,i<2?iO:iG,2)).join('')
  +iR(180,186,200,34,iM,5)+iC(220,203,12,iS)+iC(262,203,12,iS)+iR(412,184,50,58,iW,5)+iT(437,218,'SSD',13)
  +iR(166,266,180,64,iM,8)+iC(206,298,22,iS)+iT(286,303,'Fuente',15)
  +iR(362,268,110,60,iP,6)+iC(400,298,22,iM,iS,2)+iC(400,298,5,iS)+iT(446,303,'HDD',14)
  +[[76,70,'Procesador',204,98],[76,206,'Video',182,204],[76,302,'Energía',170,298]].map(([x,y,t,tx,ty])=>iP_(`M${x+54} ${y-4}L${tx} ${ty}`,'none',iO,3)+iTag(x,y,124,t,iO,iW,14)).join('')
  +[[566,86,'RAM',398,96],[566,196,'SSD',462,206],[566,300,'Disco duro',472,298]].map(([x,y,t,tx,ty])=>iP_(`M${x-58} ${y-4}L${tx} ${ty}`,'none',iO,3)+iTag(x,y,116,t,iS,iW,14)).join('')],

'u1-semana-3':['La muesca de cada generación está en un lugar distinto; las laptops usan módulos cortos.',()=>
  iT(40,34,'DDR4 DIMM · 288 contactos',16,iS,'start')+iStick(40,46,400,70,.52)
  +iT(40,152,'DDR5 DIMM · 288 contactos, muesca en otra posición',16,iS,'start')+iStick(40,164,400,70,.49-.09)
  +iT(40,270,'SO-DIMM · para laptops',16,iS,'start')+iStick(40,282,230,64,.42)
  +iP_('M248 118v22M200 236v20','none',iO,3,'stroke-dasharray="5 5"')
  +iR(470,46,146,188,iL,14,iO,3)+iT(543,82,'Antes de',16)+iT(543,104,'comprar',16)
  +['Generación','Formato','Máximo','Ranuras'].map((t,i)=>iCheck(494,136+i*28,true)+iT(512,141+i*28,t,14,iS,'start',400)).join('')
  +iR(296,282,320,64,iP,12)+iT(456,310,'Si la muesca no coincide,',14)+iT(456,331,'no se fuerza',14,iO)],

'u1-semana-4':['Alrededor del equipo hay periféricos que entregan datos, otros que muestran resultados y otros que hacen ambas cosas.',()=>
  iLap(234,96,172,118)+iT(320,160,'Equipo',18)
  +iT(86,30,'Entrada',17,iO)+iKeyb(30,50,112,48)+iR(62,132,46,70,iS,23)+iP_('M85 140v18','none',iW,3)+iR(68,238,36,52,iG,18)+iP_('M54 270q0 34 32 34t32-34M86 304v18M70 322h32','none',iS,4)
  +iT(554,30,'Salida',17,iO)+iScreen(504,50,104,66)+iR(512,170,88,34,iG,6)+iR(528,146,56,26,iW,3,iS,2)+iR(528,196,56,30,iW,3,iS,2)+iR(530,254,52,70,iS,8)+iC(556,274,8,iM)+iC(556,303,14,iM)
  +iA('M150 126l76 20')+iA('M412 146l80-20')
  +iR(212,262,216,80,iP,14)+iR(238,288,62,28,iS,5)+iR(300,294,22,16,iM,2)+iT(376,292,'Entrada',13)+iT(376,310,'y salida',13)+iT(320,282,'',1)
  +iP_('M320 232v22','none',iO,4,'marker-start="url(#iah)" marker-end="url(#iah)"')],

'u1-semana-5':['Cada familia de procesadores entiende sus propias instrucciones; los programas se preparan para una de ellas.',()=>
  [[104,'x86','32 bits','PC antiguas',iG],[320,'x64','64 bits','PC y laptops',iO],[536,'ARM','32 y 64 bits','Móviles y placas',iS]].map(([x,a,b,c,f])=>
    iChip(x-52,46,104,f,a,28)+iT(x,194,b,18)+iT(x,218,c,14,iG,'middle',400)).join('')
  +iLap(66,252,76,46)+iLap(282,252,76,46)+iPhone(514,236,44,76)
  +iR(150,328,340,30,iL,15)+iT(320,348,'El instalador debe coincidir',14,iO)],

'u1-semana-6':['Distintos sistemas operativos, la misma tarea: administrar el equipo y darte una forma de usarlo.',()=>
  iScreen(24,40,180,128)+[0,1].map(r=>[0,1].map(c=>iR(80+c*36,66+r*36,30,30,iO,3)).join('')).join('')+iT(114,214,'Escritorio con ventanas',13)
  +iScreen(230,40,180,128)+iR(240,50,160,108,iS,3)+iT(252,76,'$ uname -m',13,iW,'start',400)+iT(252,98,'x86_64',13,iO,'start',400)+iT(252,120,'$ _',13,iW,'start',400)+iT(320,214,'Terminal de Linux',13)
  +iScreen(436,40,180,128)+iR(446,50,160,16,iP,2)+iC(456,58,4,iO)+iC(469,58,4,iM)+[476,500,524,548,572].map(x=>iR(x-14,126,20,20,iG,6)).join('')+iT(526,214,'Barra de aplicaciones',13)
  +iPhone(250,236,60,106)+iPhone(330,236,60,106)+[0,1,2].map(r=>[0,1].map(c=>iR(262+c*20,258+r*20,15,15,iO,4)+iR(342+c*20,258+r*20,15,15,iS,4)).join('')).join('')
  +iT(140,296,'Móviles',16,iO)+iA('M178 292h58')+iT(500,296,'iOS y Android',14)],

'u1-semana-7':['La imagen ISO se descarga, se comprueba su huella y se usa para instalar.',()=>
  iR(30,60,120,150,iW,10,iS,3)+iC(90,120,40,iP,iS,3)+iC(90,120,10,iW,iS,3)+iT(90,190,'sistema.iso',14)
  +iA('M164 134h60')
  +iR(236,60,170,150,iL,12,iO,3)+iT(321,90,'SHA-256',18)+iT(321,122,'oficial: 9f3a…c41',13,iS,'middle',400)+iT(321,146,'calculada: 9f3a…c41',13,iS,'middle',400)+iCheck(321,180,true)
  +iA('M420 134h54')
  +iR(488,98,100,46,iS,8)+iR(588,108,30,26,iM,3,iS,2)+iT(538,127,'USB',15,iW)+iT(545,176,'Arranque',14)
  +iLap(250,244,140,76)+iR(268,262,104,9,iO,3)+iR(268,280,70,6,iM,3)+iT(320,348,'Máquina virtual o equipo autorizado',13,iG,'middle',400)
  +iA('M530 190q-20 80-120 96')],

'u1-semana-8':['La máquina virtual usa una parte de los recursos de la laptop; el resto sigue siendo del anfitrión.',()=>
  iLap(40,24,330,230)+iT(62,56,'Anfitrión: Windows',14,iS,'start')+iR(70,72,270,164,iP,8,iS,3)+iR(70,72,270,26,iS,6)+iT(84,90,'Robótica TEC · VirtualBox',12,iW,'start')
  +iR(90,114,230,106,iW,6,iO,3)+iT(205,150,'Invitado: Linux',18)+iT(205,176,'con sus propios programas',13,iG,'middle',400)+iR(150,188,110,20,iL,10)+iT(205,203,'instantánea',12,iO)
  +iT(510,50,'Recursos prestados',15)
  +[[80,'RAM',4,8,'4 de 8 GB'],[146,'Núcleos',2,8,'2 de 8'],[212,'Disco',40,160,'40 GB libres']].map(([y,l,v,m,t])=>iT(420,y+4,l,13,iS,'start')+iR(420,y+12,180,18,iP,9)+iR(420,y+12,180*v/m,18,iO,9)+iT(600,y+4,t,12,iG,'end',400)).join('')
  +iR(200,290,240,46,iS,10)+iT(320,319,'robotica.ova',17,iW)+iA('M205 262v18')+iA('M448 313h60')+iLap(524,282,76,46)],

'u1-semana-9':['Cada programa se instala desde su fuente oficial, se comprueba su versión y se prueba con el hardware.',()=>
  iR(30,30,360,180,iS,12)+iC(52,50,6,iO)+iC(70,50,6,iM)
  +['$ sudo apt update','$ sudo apt install python3-pip','$ python3 --version','Python 3.x'].map((t,i)=>iT(50,90+i*30,t,15,i===3?iO:iW,'start',400)).join('')
  +[[52,'Python','lenguaje'],[104,'Visual Studio Code','editor'],[156,'IDE de Arduino','placas']].map(([y,t,s])=>iR(420,y-20,196,46,iW,10,iS,3)+iCheck(444,y+3,true)+iT(464,y+1,t,14,iS,'start')+iT(464,y+18,s,11,iG,'start',400)).join('')
  +iLap(80,238,130,72)+iT(145,280,'Invitado',14)+iP_('M222 300q60 40 130-6','none',iS,5)+iT(280,342,'cable USB',13,iG,'middle',400)
  +iR(352,240,190,92,iS,10)+iR(342,256,22,22,iM,2,iS,2)+iR(430,276,70,24,'#14171f',3)+Array.from({length:9},(_,i)=>iR(372+i*17,246,8,8,iO,1)).join('')+iC(520,310,8,iO)+iT(447,322,'Arduino',13,iW)],

'u1-semana-10':['Cuidar un equipo es una rutina: limpiar, actualizar, respaldar y dejarlo anotado.',()=>
  iLap(40,96,170,112)+iR(70,122,110,10,iM,3)+iR(70,122,76,10,iO,3)+iT(125,162,'Actualizando',14)
  +iR(70,262,40,70,iG,8)+iR(82,246,16,18,iS,3)+iP_('M100 252l44-14M104 258l46 0M100 264l44 14','none',iM,3)+iT(130,352,'Limpiar sin energía',13)
  +iR(238,40,168,230,iW,12,iS,3)+iR(292,28,60,24,iO,6)+iT(322,80,'Bitácora',17)
  +[[ 'Limpieza',true],['Actualizar',true],['Antivirus',true],['Espacio',true],['Respaldo',false]].map(([t,ok],i)=>iCheck(264,116+i*32,ok)+iT(286,121+i*32,t,14,iS,'start',400)).join('')
  +iR(450,60,150,54,iS,10)+iC(472,87,6,iO)+iT(540,92,'Disco externo',12,iW)
  +iP_('M486 196q-30 0-26-28 4-22 32-17 9-28 40-23 30 4 35 29 31-2 31 21 0 18-25 18z',iL,iO,3)+iT(528,184,'Nube',15)
  +iA('M412 94h30')+iA('M412 170h40')
  +iR(438,246,176,86,iP,14)+iT(526,276,'Regla 3-2-1',17,iO)+iT(526,300,'3 copias · 2 medios',13,iS,'middle',400)+iT(526,320,'1 fuera del lugar',13,iS,'middle',400)]
});

/* Ilustraciones Unidad 2 */
const iNet=(x,y,t,fill)=>iR(x-46,y-20,92,40,fill||iS,8)+[0,1,2,3,4].map(i=>iR(x-36+i*15,y+4,10,9,iW,1)).join('')+iT(x,y-3,t,12,iW);
const iNode=(x,y,on)=>iR(x-17,y-13,34,24,on?iO:iS,4)+iR(x-12,y-9,24,16,iW,2)+iR(x-21,y+12,42,5,on?iO:iS,2);
const iEnv=(x,y,w,h,f)=>iR(x,y,w,h,f||iW,8,iS,3)+iP_(`M${x+4} ${y+6}l${w/2-4} ${h*.45} ${w/2-4} ${-h*.45}`,'none',iS,3);
const iCloud=(x,y,t)=>iP_(`M${x-42} ${y+22}q-30 0-26-28 4-22 32-17 9-28 40-23 30 4 35 29 31-2 31 21 0 18-25 18z`,iL,iO,3)+iT(x+4,y+10,t,15);

Object.assign(ILLUS,{
'u2-semana-1':['Una red local: el router sale a internet y el switch reparte la conexión a los equipos del área.',()=>
  iCloud(108,58,'Internet')+iA('M174 58h66')+iNet(300,58,'Router',iO)
  +iP_('M300 80v62','none',iS,5)+iNet(300,164,'Switch')
  +iP_('M262 186L100 254M286 186L240 254M314 186L400 254M338 186L540 254','none',iS,4)
  +iLap(62,260,76,46)+iLap(202,260,76,46)+iR(362,272,76,34,iG,6)+iR(376,252,48,22,iW,3,iS,2)+iR(376,298,48,24,iW,3,iS,2)+iR(512,250,56,74,iS,6)+[0,1,2].map(i=>iR(520,260+i*20,40,12,iM,2)+iC(552,266+i*20,3,iO)).join('')
  +[[100,'Estación'],[240,'Estación'],[400,'Impresora'],[540,'Servidor']].map(([x,t])=>iT(x,348,t,14)).join('')
  +iP_('M352 52h60','none',iO,3,'stroke-dasharray="6 6"')+iR(416,30,170,56,iP,10)+iT(501,54,'Punto de acceso',14)+iP_('M478 74q23-14 46 0','none',iO,3)],

'u2-semana-2':['Norma T568B: con la pestaña hacia abajo, el pin 1 queda a la izquierda.',()=>{
  const C=[['#fff','#e07a2c'],['#e07a2c'],['#fff','#2f9e5f'],['#2f6fd0'],['#fff','#2f6fd0'],['#2f9e5f'],['#fff','#8a5a36'],['#8a5a36']];
  const N=['bl/naranja','naranja','bl/verde','azul','bl/azul','verde','bl/café','café'];
  return iR(118,24,404,206,iP,16,iS,3)+C.map((c,i)=>{const x=140+i*47;return iR(x,56,30,196,c[0],4,iS,2)+(c[1]?[0,1,2,3,4,5].map(k=>iP_(`M${x+1} ${76+k*30}l28-14v12l-28 14z`,c[1])).join(''):'')+iR(x+5,34,20,34,'#d9a441',3,iS,2)+iT(x+15,282,String(i+1),20,iO)+iT(x+15,i%2?326:306,N[i],11,iS,'middle',400)}).join('')
    +iR(170,252,300,8,iS,3)+iT(62,120,'Contactos',13)+iA('M62 104q8-56 68-56')+iT(580,120,'RJ45',20)+iT(320,352,'Mismo orden en los dos extremos = cable directo',13,iG,'middle',400)}],

'u2-semana-3':['Cuatro formas físicas de unir equipos: bus, anillo, estrella y malla.',()=>{
  const box=(x,y,t)=>iR(x,y,296,160,iW,14,iM,2)+iT(x+16,y+28,t,16,iO,'start');
  return box(16,12,'Bus')+iP_('M44 118h240','none',iS,5)+[72,142,212,262].map((x,i)=>iP_(`M${x} ${i%2?118:118}v${i%2?30:-30}`,'none',iS,3)+iNode(x,i%2?150:76)).join('')
    +box(328,12,'Anillo')+iP_('M476 52a76 52 0 1 0 .1 0','none',iS,4)+[[476,52],[550,104],[476,156],[402,104]].map(([x,y])=>iNode(x,y)).join('')
    +box(16,188,'Estrella')+[[72,236],[262,236],[72,320],[262,320]].map(([x,y])=>iP_(`M168 278L${x} ${y}`,'none',iS,3)+iNode(x,y)).join('')+iC(168,278,24,iO,iS,3)
    +box(328,188,'Malla')+iP_('M394 238L562 238L562 320L394 320zM394 238L562 320M562 238L394 320','none',iS,3)+[[394,238],[562,238],[562,320],[394,320]].map(([x,y])=>iNode(x,y,true)).join('')}],

'u2-semana-4':['Cada tipo de red cubre un espacio mayor que la anterior.',()=>
  [[320,184,310,172,iP],[290,204,232,136,iL],[256,226,160,100,'#f9dcc2'],[222,250,92,64,iO]].map(([x,y,rx,ry,f])=>`<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${f}" stroke="${iS}" stroke-width="2.5"/>`).join('')
  +iPhone(180,230,24,42)+iR(222,238,26,26,iS,13)+iT(222,294,'PAN',20,iW)
  +iLap(330,236,42,28)+iT(372,300,'LAN',20)
  +[432,456,484].map((x,i)=>iR(x,128-i*8,20,46+i*8,iS,3)).join('')+iT(448,206,'MAN',20)
  +iC(568,176,26,iW,iS,3)+iP_('M542 176h52M568 150q-28 26 0 52M568 150q28 26 0 52','none',iS,2.5)+iT(552,246,'WAN',20)
  +iT(116,44,'Más alcance',15,iO,'start')+iA('M122 58h130')],

'u2-semana-5':['La dirección IP identifica al equipo; la máscara dice qué parte es la red y la puerta de enlace, por dónde salir.',()=>
  iT(320,34,'Dirección de este equipo',15,iG,'middle',400)
  +iR(116,48,306,64,iS,12)+iR(428,48,96,64,iO,12)+iT(269,90,'192 . 168 . 1',30,iW)+iT(476,90,'25',30,iW)
  +iT(269,136,'parte de la red',15)+iT(476,136,'equipo',15,iO)
  +iT(320,170,'Máscara 255.255.255.0',16)
  +iLap(70,218,120,76)+iT(130,262,'.25',20)+iT(130,330,'Tu equipo',14)
  +iA('M208 256h120')+iNet(386,256,'Router',iO)+iT(386,300,'Puerta de enlace',13)+iT(386,320,'192.168.1.1',13,iG,'middle',400)
  +iA('M440 256h56')+iCloud(562,246,'Internet')],

'u2-semana-6':['Una red de 256 direcciones repartida en cuatro bloques de 64.',()=>
  iT(320,40,'192.168.10.0 /24 · 256 direcciones',18)
  +iR(40,58,560,44,iS,10)+iT(320,87,'Una sola red',16,iW)
  +iA('M320 108v34')
  +[['.0','.63','Robótica',iO],['.64','.127','Computación',iS],['.128','.191','Oficinas',iG],['.192','.255','Reserva',iM]].map(([a,b,t,f],i)=>{const x=40+i*142;return iR(x,154,134,92,f,10)+iT(x+67,190,t,16,iW)+iT(x+67,218,`${a} a ${b}`,15,iW,'middle',400)+iNode(x+45,286,i===0)+iNode(x+90,286,i===0)+iT(x+67,330,'62 equipos',14,iS,'middle',400)}).join('')
  +iT(320,354,'/26 · máscara 255.255.255.192',14,iO)],

'u2-semana-7':['Probar de lo cercano a lo lejano muestra en qué tramo está la falla.',()=>
  iLap(24,120,96,62)+iT(72,214,'Tu equipo',14)
  +iNet(232,152,'Router')+iT(232,214,'Puerta de enlace',14)
  +iCloud(398,142,'Internet')+iT(402,214,'IP pública',14)
  +iR(528,114,70,80,iS,8)+[0,1,2].map(i=>iR(537,124+i*22,52,14,iM,2)).join('')+iT(563,214,'Dominio',14)
  +iP_('M128 152h52M282 152h52M462 152h58','none',iS,5)
  +[[154,true],[308,true],[490,false]].map(([x,ok])=>iCheck(x,118,ok)).join('')
  +iR(70,244,500,100,iS,12)+iT(92,276,'ping 192.168.1.1   responde',15,iW,'start',400)+iT(92,302,'ping 8.8.8.8       responde',15,iW,'start',400)+iT(92,328,'ping ejemplo.com   falla: revisar DNS',15,iO,'start')
  +iT(320,50,'¿En qué tramo se corta?',20)],

'u2-semana-8':['Un mismo equipo puede compartir carpetas con permisos distintos y una impresora para todos.',()=>
  iFolder(112,60,130,100,iO)+iT(177,128,'Manuales',16,iW)+iTag(177,192,124,'Solo leer',iS,iW,14)
  +iFolder(398,60,130,100,iG)+iT(463,128,'Entregas',16,iW)+iTag(463,192,150,'Leer y escribir',iO,iW,14)
  +iLap(48,248,104,64)+iLap(268,248,104,64)+iR(484,262,100,48,iG,8)+iR(504,238,60,28,iW,3,iS,2)+iR(504,300,60,30,iW,3,iS,2)
  +iP_('M100 244L160 212M300 244L200 212M340 244L440 212M370 270h106','none',iS,3,'stroke-dasharray="7 6"')
  +iT(100,346,'Equipo A',14)+iT(320,346,'Equipo B',14)+iT(534,352,'Impresora',14)
  +iR(284,76,74,60,iL,10,iS,3)+iP_('M303 76v-12q18-26 36 0v12','none',iS,5)+iC(321,106,7,iS)],

'u2-semana-9':['Correo y chat sirven para cosas distintas; los mensajes que apuran y piden claves son señal de alerta.',()=>
  iEnv(36,52,210,130)+iT(141,214,'Correo: formal y ordenado',14)
  +iR(300,44,150,44,iP,18)+iT(375,72,'¿Probaron ping?',14,iS,'middle',400)+iR(340,100,150,44,iO,18)+iT(415,128,'Sí, responde',14,iW)+iR(300,156,150,44,iP,18)+iT(375,184,'Reviso la cola',14,iS,'middle',400)
  +iMan(556,100,.9,iS)+iT(400,232,'Chat: rápido y breve',14)
  +iR(80,252,480,92,iL,14,iO,4)+iP_('M126 318l28-48 28 48z',iO,iS,3)+iT(154,313,'!',22,iW)
  +iT(206,286,'«Tu cuenta se cerrará hoy.',17,iS,'start')+iT(206,314,'Envía tu contraseña»',17,iS,'start')+iT(206,334,'No respondas: avisa',13,iO,'start')],

'u2-semana-10':['El plano, la tabla de direcciones y los respaldos permiten reparar y recuperar la red.',()=>
  iR(24,28,300,210,iW,10,iS,3)+iT(42,56,'Plano de la red',15,iS,'start')+iP_('M80 110h180M170 110v70M80 180h180','none',iO,4)+[[80,110],[260,110],[80,180],[260,180]].map(([x,y],i)=>iNode(x,y)+iT(x,y+36,'C-0'+(i+1),11,iG)).join('')+iC(170,145,17,iS)+iT(170,150,'SW',12,iW)
  +iR(344,28,272,210,iP,10,iS,3)+iR(356,40,248,30,iS,4)+iT(372,60,'Equipo',13,iW,'start')+iT(484,60,'Dirección IP',13,iW,'start')
  +[['Laptop 1','.21'],['Laptop 2','.22'],['Impresora','.10'],['Respaldo','.5']].map(([a,b],i)=>iR(356,78+i*38,248,32,iW,4)+iT(372,99+i*38,a,13,iS,'start',400)+iT(484,99+i*38,'192.168.1'+b,13,iS,'start',400)).join('')
  +iFolder(60,262,80,60,iS)+iT(100,348,'Proyectos',13)+iA('M160 282h120')+iT(220,270,'respaldar',13,iO)
  +iR(296,264,110,56,iO,10)+iT(351,298,'Copia',16,iW)+iA('M282 314h-120')+iT(220,338,'restaurar',13,iO)
  +iA('M418 292h50')+iCloud(540,284,'Nube')]
});

/* Ilustraciones Unidad 3 */
const iWin=(x,y,w,h,url)=>iR(x,y,w,h,iW,10,iS,3)+iR(x,y,w,32,iS,8)+iC(x+14,y+16,4,iO)+iC(x+27,y+16,4,iM)+iR(x+40,y+7,w-50,18,iW,9)+(url?iT(x+50,y+20,url,11,iS,'start',400):'');
const iServer=(x,y,w,h)=>iR(x,y,w,h,iS,8)+[0,1,2,3].map(i=>iR(x+9,y+10+i*(h-20)/4,w-18,(h-20)/4-7,iM,3)+iC(x+w-19,y+10+i*(h-20)/4+(h-20)/8-3.5,3.5,iO)).join('');
const iCode=(x,y,lines,fs,gap)=>lines.map(([t,c,ind],i)=>iT(x+(ind||0)*14,y+i*(gap||22),t.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;'),fs||13,c||iW,'start',400)).join('');

Object.assign(ILLUS,{
'u3-semana-1':['El navegador pide la página, el servidor responde y el DNS traduce el nombre en dirección.',()=>
  iWin(24,96,220,170,'https://robotica…')+iR(44,144,120,14,iO,4)+iLines(44,172,180,4,18)+iT(134,296,'Cliente: tu navegador',15)
  +iServer(494,96,110,170)+iT(549,296,'Servidor',15)
  +iA('M262 150h214')+iT(369,138,'solicitud HTTPS',14,iO)+iA('M480 214H266')+iT(369,238,'respuesta: 200',14,iO)
  +iR(286,28,170,54,iL,12,iO,3)+iT(371,52,'DNS',18)+iT(371,71,'nombre a dirección',12,iG,'middle',400)
  +iP_('M200 92q20-44 80-40','none',iS,3,'stroke-dasharray="6 6" marker-end="url(#iah)"')
  +iR(180,318,280,30,iP,15)+iT(320,338,'Dominio + alojamiento = sitio en línea',13)],

'u3-semana-2':['El navegador es el programa; el buscador es la página que usas dentro de él para encontrar otras.',()=>
  iWin(34,28,420,304,'buscador.ejemplo')+iR(70,82,348,38,iP,19,iS,3)+iT(90,107,'site:arduino.cc servo',16,iS,'start',400)+iC(392,99,8,'none',iS,3)+iP_('M398 106l8 8','none',iS,3)
  +[142,206,270].map((y,i)=>iR(70,y,230,12,i?iS:iO,4)+iLines(70,y+22,330,2,14)).join('')
  +iP_('M458 60h26','none',iO,3)+iTag(548,64,122,'Navegador',iS,iW,15)
  +iP_('M424 101h60','none',iO,3)+iTag(548,105,122,'Buscador',iO,iW,15)
  +iR(478,150,142,170,iL,14)+iT(549,180,'Operadores',15)+['"frase"','-palabra','site:','filetype:','OR'].map((t,i)=>iT(549,210+i*24,t,15,iO)).join('')],

'u3-semana-3':['El candado habla de la conexión; la dirección y lo que pide el sitio hablan de su confianza.',()=>
  iWin(28,30,420,86)+iR(50,72,376,32,iP,16)+iR(64,84,16,13,iS,2)+iP_('M67 84v-4q5-8 10 0v4','none',iS,2.5)+iT(94,93,'https://banco-ejemplo.com',15,iS,'start',400)+iCheck(406,88,true)
  +iWin(28,132,420,86)+iR(50,174,376,32,iL,16,iO,3)+iR(64,186,16,13,iS,2)+iP_('M67 186v-4q5-8 10 0v4','none',iS,2.5)+iT(94,195,'https://banc0-ejemplo.com',15,iS,'start',400)+iCheck(406,190,false)
  +iT(238,244,'Mismo candado, dirección distinta',15,iO)
  +iR(28,264,420,78,iP,14)+iT(46,296,'Contraseña:',14,iS,'start')+iT(46,322,'cuatro-robots-suben-despacio',17,iS,'start',400)
  +iC(540,110,44,'none',iO,14)+iP_('M540 156v150M540 270h34M540 304h26','none',iO,14)+iC(540,110,9,iS)+iT(540,346,'+ segundo factor',13)],

'u3-semana-4':['Investigar es comparar varias fuentes, evaluar quién las publica y anotar de dónde salió cada dato.',()=>
  [[30,'Manual del fabricante',true],[188,'Artículo con autor',true],[346,'Sin autor ni fecha',false]].map(([x,t,ok])=>iPage(x,40,140,170)+iT(x+70,232,t,12.5)+iLines(x+18,84,100,5,18)+iCheck(x+70,262,ok)).join('')
  +iC(168,134,52,'none',iO,10)+iP_('M206 172l40 40','none',iO,12)
  +iR(506,40,112,242,iL,12,iO,3)+iT(562,68,'Cita',17)+['Autor','Título','Sitio','Fecha','Enlace','Consulta'].map((t,i)=>iR(518,84+i*31,88,25,iW,5)+iT(562,101+i*31,t,13,iS,'middle',400)).join('')
  +iR(90,298,460,44,iS,22)+iT(320,326,'Preguntar · Buscar · Evaluar · Contrastar · Citar',14,iW)],

'u3-semana-5':['A la izquierda, las etiquetas; a la derecha, lo que el navegador dibuja con ellas.',()=>
  iR(22,30,290,300,iS,12)+iCode(40,66,[['<body>',iM],['<h1>Robótica TEC</h1>',iO,1],['<p>Proyectos</p>',iW,1],['<ul>',iW,1],['<li>Sumo</li>',iW,2],['<li>Línea</li>',iW,2],['</ul>',iW,1],['<img src="r.jpg">',iW,1],['<a href="p.html">',iO,1],['Ver más</a>',iO,2],['</body>',iM]],14,24)
  +iA('M320 180h30')
  +iWin(360,30,258,300,'index.html')+iT(378,98,'Robótica TEC',22,iS,'start')+iT(378,126,'Proyectos',14,iS,'start',400)
  +iC(388,150,4,iS)+iT(400,155,'Sumo',14,iS,'start',400)+iC(388,176,4,iS)+iT(400,181,'Línea',14,iS,'start',400)
  +iR(378,196,150,82,iP,6)+iR(420,222,66,36,iS,6)+iC(437,262,9,iO)+iC(469,262,9,iO)
  +iT(378,310,'Ver más',14,iO,'start')+iP_('M378 314h52','none',iO,2)],

'u3-semana-6':['Cada elemento es una caja con capas; Flexbox reparte varias cajas en una fila.',()=>
  iR(24,24,330,248,iP,10,iM,2,'stroke-dasharray="8 6"')+iT(40,46,'margin',14,iS,'start')
  +iR(56,56,266,186,iL,8,iS,10)+iT(76,86,'border',14,iS,'start')
  +iR(90,96,198,114,'#f9dcc2',6)+iT(104,118,'padding',14,iS,'start')
  +iR(116,128,146,62,iO,4)+iT(189,165,'contenido',16,iW)
  +iR(374,24,244,248,iS,12)+iCode(392,58,[['.galeria {',iW],['display: flex;',iO,1],['gap: 16px;',iW,1],['}',iW],['.tarjeta {',iW],['padding: 12px;',iW,1],['}',iW]],14,28)
  +[40,246,452].map((x,i)=>iR(x,290,148,56,iW,10,iS,3)+iR(x+12,302,36,32,i===1?iO:iG,5)+iLines(x+60,310,74,2,16)).join('')],

'u3-semana-7':['Cada commit es una versión guardada; al subirlos a GitHub, el sitio puede publicarse.',()=>
  iT(40,40,'Historial del repositorio',16,iS,'start')+iP_('M64 70v230','none',iS,5)
  +[['Crea la página de inicio',iS],['Agrega tabla de robots',iS],['Aplica estilos',iS],['Corrige enlace a equipos',iO]].map(([t,f],i)=>iC(64,84+i*68,14,f,iW,3)+iR(92,66+i*68,232,38,i===3?iL:iP,8)+iT(106,90+i*68,t,13,iS,'start',400)).join('')
  +iA('M334 289q50 0 64-86')+iT(398,258,'git push',15,iO,'start')
  +iR(360,94,96,96,iS,48)+iP_('M390 124v36M390 160q0-18 36-22v-14','none',iW,5)+iC(390,122,8,iO)+iC(390,164,8,iW)+iC(426,122,8,iW)+iT(408,214,'GitHub',15)
  +iA('M464 142h28')+iWin(500,88,120,110)+iR(516,132,70,10,iO,3)+iLines(516,154,88,3,12)+iT(560,224,'Publicado',14)],

'u3-semana-8':['Primero se prueba en el servidor local; al publicar, el mismo cambio llega a todos.',()=>
  iLap(34,80,220,148)+iWin(52,98,184,112,'127.0.0.1:5500')+iR(68,146,110,12,iO,4)+iLines(68,170,150,3,12)+iT(144,266,'Local: solo tu equipo',15)
  +iA('M268 154h98')+iT(317,140,'publicar',15,iO)
  +iWin(380,60,190,132,'usuario.github.io')+iR(398,108,110,12,iO,4)+iLines(398,132,150,4,13)
  +iPhone(552,152,62,112)+iR(564,174,38,8,iO,3)+iLines(564,192,38,4,10)
  +iT(450,266,'Remoto: lo ve cualquiera',15)
  +iR(70,292,500,48,iP,24)+iT(320,322,'Editar → Probar → Commit → Push → Revisar',15)],

'u3-semana-9':['Una tabla guarda un registro por fila; la clave primaria identifica a cada uno sin repetirse.',()=>
  iT(40,42,'Tabla: robots',18,iS,'start')
  +iR(40,58,560,44,iS,6)+[['id',62],['nombre',150],['categoria',300],['equipo',480]].map(([t,x])=>iT(x,86,t,15,iW,'start')).join('')
  +[['1','Rayo','Sumo','Alfa'],['2','Nova','Seguidor de línea','Beta'],['3','Orión','Laberinto','Alfa']].map((r,i)=>iR(40,108+i*44,560,40,i%2?iP:iW,4,iM,1.5)+iR(46,112+i*44,60,32,iL,4,iO,2)+r.map((t,k)=>iT([68,150,300,480][k],133+i*44,t,14,iS,'start',400)).join('')).join('')
  +iP_('M76 246v34','none',iO,3)+iTag(110,300,130,'Clave primaria',iO,iW,14)
  +iR(36,193,568,46,'none',7,iO,3)+iT(396,276,'Fila = registro',15)+iA('M396 258v-14',iS)
  +iT(396,328,'Columna = campo',15,iG)],

'u3-semana-10':['La consulta elige columnas, filtra filas y ordena la respuesta sin cambiar la tabla.',()=>
  iR(28,40,300,210,iS,12)+iCode(48,80,[['SELECT nombre, equipo',iO],['FROM robots',iW],['WHERE anio = 2027',iW],['ORDER BY nombre;',iW]],17,40)
  +iA('M336 144h40')
  +iR(386,40,230,40,iO,6)+iT(406,66,'nombre',15,iW,'start')+iT(520,66,'equipo',15,iW,'start')
  +[['Delta','Gama'],['Nova','Beta'],['Rayo','Alfa']].map((r,i)=>iR(386,86+i*44,230,40,i%2?iP:iW,4,iM,1.5)+iT(406,111+i*44,r[0],15,iS,'start',400)+iT(520,111+i*44,r[1],15,iS,'start',400)).join('')
  +iT(501,240,'Resultado ordenado',14,iG,'middle',400)
  +iR(80,282,220,60,iL,12,iO,3)+iT(190,308,'Formulario',16)+iT(190,330,'para capturar',12,iG,'middle',400)
  +iR(340,282,220,60,iP,12,iS,3)+iT(450,308,'Informe',16)+iT(450,330,'para presentar',12,iG,'middle',400)]
});

const PJX=(function(){
/* ---------------- ejemplos «Así se puede ver» ----------------
   Cada fase trae uno o más ejemplos con datos inventados. El tipo (k) decide cómo se dibuja. */
const table = (head,rows)=>`<div class="pj-scroll"><table class="pj-t"><thead><tr>${head.map(h=>`<th>${h}</th>`).join('')}</tr></thead><tbody>${rows.map(r=>`<tr>${r.map((c,i)=>i?`<td data-h="${head[i]}">${c}</td>`:`<th scope="row">${c}</th>`).join('')}</tr>`).join('')}</tbody></table></div>`;
const docBox = (title,body)=>`<div class="pj-doc"><div class="pj-doc-h">${title}</div><div class="pj-doc-b">${body}</div></div>`;
const esc = s=>String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
const ARROW = {A:'<path d="M20 33V9M9 19L20 8l11 11"/>',I:'<path d="M31 33V21a6 6 0 0 0-6-6H10M17 7l-9 8 9 8"/>',D:'<path d="M9 33V21a6 6 0 0 1 6-6h15M23 7l9 8-9 8"/>'};
const arrow = c=>`<svg viewBox="0 0 40 40" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="5" stroke-linecap="round" stroke-linejoin="round">${ARROW[c]}</svg>`;
const CMD = {A:'Avanzar',I:'Girar a la izquierda',D:'Girar a la derecha'};
const face = n=>`<svg viewBox="0 0 48 48" aria-hidden="true"><circle cx="24" cy="24" r="21" fill="#fff3e8" stroke="#2e3340" stroke-width="3"/><circle cx="17" cy="19" r="3" fill="#2e3340"/><circle cx="31" cy="19" r="3" fill="#2e3340"/><path d="${['M15 30q9 9 18 0','M15 32h18','M15 35q9-9 18 0'][n]}" fill="none" stroke="#2e3340" stroke-width="3" stroke-linecap="round"/></svg>`;

const EX = {
  tabla:e=>table(e.h,e.r),
  ficha:e=>docBox(e.head||e.t,`<dl class="pj-dl">${e.d.map(x=>`<dt>${x[0]}</dt><dd>${x[1]}</dd>`).join('')}</dl>`),
  /* programa por bloques: [tipo, texto, nivel]  tipo: e evento · a acción · c control · s sensor */
  bloques:e=>`<ol class="blk">${e.p.map(b=>`<li class="b-${b[0]}" style="--l:${b[2]||0}">${b[1]}</li>`).join('')}</ol>`,
  codigo:e=>`<pre class="cod" tabindex="0"><code>${esc(e.c)}</code></pre>`,
  /* flujo: texto, o ['?', pregunta, si, no] */
  flujo:e=>`<ol class="flu">${e.s.map(s=>Array.isArray(s)?`<li class="dec"><b>${s[1]}</b><div><p><span>Sí</span>${s[2]}</p><p><span>No</span>${s[3]}</p></div></li>`:`<li>${s}</li>`).join('')}</ol>`,
  barras:e=>`<div class="pj-bars"><b>${e.q}</b>${e.rows.map(r=>`<div class="pj-bar"><span>${r[0]}</span><i><u style="width:${Math.round(r[1]/e.max*100)}%"></u></i><em>${r[2]!==undefined?r[2]:r[1]+' de '+e.max}</em></div>`).join('')}</div>${e.antes?`<div class="pj-two"><div class="pj-before"><span>${e.antes[0]}</span><p>${e.antes[1]}</p></div><div class="pj-after"><span>${e.despues[0]}</span><p>${e.despues[1]}</p></div></div>`:''}`,
  dos:e=>`<div class="pj-two"><div class="pj-before"><span>${e.antes[0]}</span><p>${e.antes[1]}</p></div><div class="pj-after"><span>${e.despues[0]}</span><p>${e.despues[1]}</p></div></div>`,
  laminas:e=>`<ol class="pj-slides">${e.s.map(x=>`<li><b>${x[0]}</b><span>${x[1]}</span></li>`).join('')}</ol>`,
  reflexion:e=>docBox('Reflexión escrita · fragmento',e.q.map((q,i)=>`<p class="pj-q">${q}</p><p class="pj-hand">${e.a[i]}</p>`).join('')),
  afiche:e=>`<div class="pj-poster"><small>Liceo TEC presenta</small><b>${e.b}</b><span>${e.sub}</span><ol>${e.s.map((x,i)=>`<li><em>${i+1}</em>${x}</li>`).join('')}</ol><span>${e.pie}</span></div>`,
  /* reto en cuadrícula, para programar rutas */
  ruta:e=>`<div class="pj-maze" data-maze='${JSON.stringify({n:e.n||4,start:e.start,goal:e.goal,walls:e.walls,meta:e.meta||'la bandera'})}'><div class="pj-grid" data-grid style="--n:${e.n||4}"></div><div class="pj-ctl"><p><b>Reto:</b> ${e.reto}</p><div class="cmds">${['I','A','D'].map(c=>`<button type="button" data-cmd="${c}" aria-label="${CMD[c]}" title="${CMD[c]}">${arrow(c)}<span>${CMD[c]}</span></button>`).join('')}</div><ol data-prog aria-label="Tu programa"></ol><div><button type="button" class="pj-btn" data-run>Ejecutar</button><button type="button" class="pj-btn line" data-clear>Borrar</button></div><p class="pj-msg" data-msg aria-live="polite">Arma tu programa tocando las flechas.</p></div></div>`,
  /* sensor simulado: zonas [hasta, estado, acción] en orden creciente */
  sensor:e=>`<div class="sen" data-zones='${JSON.stringify(e.zones)}' data-unit="${e.unit}"><label><span>${e.label}</span><output></output><input type="range" min="${e.min}" max="${e.max}" value="${e.val}" step="${e.step||1}"></label><div class="sen-r" aria-live="polite"><i></i><div><b></b><p></p></div></div></div>`,
  /* circuito: interruptor y la opción de quitar un LED */
  circuito:e=>{
    const led=(x,y,k)=>`<g class="led" data-led="${k}" transform="translate(${x} ${y})"><circle class="halo" r="25"/><circle class="bulb" r="15"/><path d="M-6 4l6-10 6 10" fill="none" stroke="#2e3340" stroke-width="2.5"/></g>`;
    const bat='<g><rect x="14" y="62" width="44" height="66" rx="6" fill="#2e3340"/><rect x="28" y="54" width="16" height="9" fill="#2e3340"/><text x="36" y="90" text-anchor="middle" font-size="18" font-weight="700" fill="#fff">+</text><text x="36" y="118" text-anchor="middle" font-size="18" font-weight="700" fill="#fff">−</text></g>';
    const serie=`<svg viewBox="0 0 320 180" role="img" aria-label="Circuito en serie: dos LED en el mismo camino"><path class="wire" d="M36 54V30h264v120H36v-22" /><g>${led(140,30,'1')}${led(230,30,'2')}</g>${bat}</svg>`;
    const para=`<svg viewBox="0 0 320 180" role="img" aria-label="Circuito en paralelo: cada LED tiene su propio camino"><path class="wire" d="M36 54V30h244v120H36v-22M170 30v120"/>${led(170,90,'1')}${led(280,90,'2')}${bat}</svg>`;
    return `<div class="cir"><div class="cir-g"><figure data-c="serie">${serie}<figcaption>En serie</figcaption></figure><figure data-c="paralelo">${para}<figcaption>En paralelo</figcaption></figure></div><div class="cir-b"><button type="button" class="pj-btn" data-sw aria-pressed="false">Cerrar el interruptor</button><button type="button" class="pj-btn line" data-out aria-pressed="false">Quitar el LED 1</button></div><p class="pj-msg" aria-live="polite">El circuito está abierto: no pasa corriente.</p></div>`;
  },
  caras:e=>`<div class="car3">${e.items.map(t=>`<div class="car3-r"><p>${t}</p><div role="group" aria-label="${t}">${['Lo logré','Casi','Me falta practicar'].map((l,i)=>`<button type="button" aria-pressed="false">${face(i)}<span>${l}</span></button>`).join('')}</div></div>`).join('')}<p class="pj-msg" aria-live="polite">Toca una carita en cada fila.</p></div>`,
  dibujo:e=>`<figure class="dib"><svg viewBox="${e.vb||'0 0 400 200'}" role="img" aria-label="${e.alt}">${e.svg}</svg></figure>`
};

function exampleBlock(list){
  const pane = e=>EX[e.k](e)+(e.note?`<p class="pj-note">${e.note}</p>`:'');
  return `<div class="pj-ex"><div class="pj-ex-h"><h3>Así se puede ver</h3><span>Ejemplo con datos inventados</span></div>
  ${list.length>1?`<div class="pj-tabs" role="group" aria-label="Ejemplos de la fase">${list.map((e,i)=>`<button type="button" class="${i?'':'on'}" aria-pressed="${!i}" data-tab="${i}">${e.t}</button>`).join('')}</div>`:''}
  ${list.map((e,i)=>`<div class="pj-pane" data-pane="${i}"${i?' hidden':''}>${list.length>1?'':`<h4>${e.t}</h4>`}${pane(e)}</div>`).join('')}</div>`;
}

function mountExamples(root){
  $$('.pj-ex',root).forEach(ex=>$$('[data-tab]',ex).forEach(b=>b.addEventListener('click',()=>{
    $$('[data-tab]',ex).forEach(x=>{x.classList.toggle('on',x===b);x.setAttribute('aria-pressed',x===b)});
    $$('[data-pane]',ex).forEach(p=>p.hidden=p.dataset.pane!==b.dataset.tab);
  })));
  $$('.pj-maze',root).forEach(mountMaze);
  $$('.sen',root).forEach(s=>{
    const z=JSON.parse(s.dataset.zones), i=$('input',s), o=$('output',s), r=$('.sen-r',s);
    const upd=()=>{
      const v=+i.value, k=z.findIndex(x=>v<=x[0]), n=k<0?z.length-1:k;
      o.textContent=v+' '+s.dataset.unit; $('b',r).textContent=z[n][1]; $('p',r).textContent=z[n][2];
      r.dataset.z=n;
    };
    i.addEventListener('input',upd); upd();
  });
  $$('.cir',root).forEach(c=>{
    const sw=$('[data-sw]',c), out=$('[data-out]',c), msg=$('.pj-msg',c);
    let on=false, gone=false;
    const upd=()=>{
      $$('figure',c).forEach(f=>$$('.led',f).forEach(l=>{
        const first=l.dataset.led==='1';
        l.classList.toggle('gone',gone&&first);
        l.classList.toggle('lit',on&&!(gone&&(first||f.dataset.c==='serie')));
      }));
      c.classList.toggle('on',on);
      sw.textContent=on?'Abrir el interruptor':'Cerrar el interruptor'; sw.setAttribute('aria-pressed',on);
      out.textContent=gone?'Poner el LED 1':'Quitar el LED 1'; out.setAttribute('aria-pressed',gone);
      msg.textContent=!on?'El circuito está abierto: no pasa corriente.':gone?'Sin el LED 1: en serie se apaga todo; en paralelo el LED 2 sigue encendido.':'Pasa corriente: los dos circuitos encienden. Ahora quita un LED.';
    };
    sw.addEventListener('click',()=>{on=!on;upd()}); out.addEventListener('click',()=>{gone=!gone;upd()}); upd();
  });
  $$('.car3',root).forEach(c=>{
    const rows=$$('.car3-r',c);
    rows.forEach(r=>$$('button',r).forEach(b=>b.addEventListener('click',()=>{
      $$('button',r).forEach(x=>x.setAttribute('aria-pressed',x===b));
      const n=rows.filter(x=>x.querySelector('[aria-pressed="true"]')).length;
      $('.pj-msg',c).textContent=n<rows.length?`Llevas ${n} de ${rows.length}.`:'Muy bien: así se hace tu autoevaluación. Cuéntale a alguien cuál quieres practicar.';
    })));
  });
}

function mountMaze(box){
  const c=JSON.parse(box.dataset.maze), N=c.n;
  const grid=$('[data-grid]',box), list=$('[data-prog]',box), msg=$('[data-msg]',box);
  let prog=[], bot, timer=0;
  for(let y=0;y<N;y++) for(let x=0;x<N;x++){
    const i=document.createElement('i'), k=x+','+y;
    i.dataset.k=k; if(c.walls.includes(k)) i.className='wall'; if(k===c.goal) i.className='goal';
    grid.appendChild(i);
  }
  const u=document.createElement('u'); u.innerHTML='<svg viewBox="0 0 40 40" role="img" aria-label="Robot"><rect x="4" y="4" width="32" height="32" rx="9" fill="#e07a2c"/><path d="M20 9l10 14H10z" fill="#fff"/></svg>';
  const draw=()=>{ grid.querySelector(`[data-k="${bot.x},${bot.y}"]`).appendChild(u); u.style.transform=`rotate(${bot.turn*90}deg)`; };
  const reset=()=>{ clearInterval(timer); timer=0; bot={x:c.start[0],y:c.start[1],turn:c.start[2]||0}; draw(); };
  const show=at=>{ list.innerHTML=prog.map((p,i)=>`<li class="${i===at?'on':''}" aria-label="${CMD[p]}">${arrow(p)}</li>`).join(''); };
  $$('[data-cmd]',box).forEach(b=>b.addEventListener('click',()=>{ if(prog.length>=16){msg.textContent='El programa admite 16 instrucciones.';return} reset(); prog.push(b.dataset.cmd); show(); msg.textContent=prog.length+(prog.length===1?' instrucción.':' instrucciones.')+' Toca «Ejecutar».'; }));
  $('[data-clear]',box).addEventListener('click',()=>{ prog=[]; reset(); show(); msg.textContent='Arma tu programa tocando las flechas.'; });
  $('[data-run]',box).addEventListener('click',()=>{
    reset(); if(!prog.length){ msg.textContent='Primero agrega instrucciones.'; return; }
    let i=0; msg.textContent='Ejecutando…';
    const end=t=>{ clearInterval(timer); timer=0; msg.textContent=t; };
    timer=setInterval(()=>{
      if(i>=prog.length) return end('Terminó el programa y no llegó a '+c.meta+'. Cambia las instrucciones.');
      const p=prog[i]; show(i); i++;
      if(p==='I') bot.turn--; else if(p==='D') bot.turn++;
      else{
        const d=((bot.turn%4)+4)%4, x=bot.x+[0,1,0,-1][d], y=bot.y+[-1,0,1,0][d];
        if(x<0||y<0||x>=N||y>=N||c.walls.includes(x+','+y)) return end('Chocó en la instrucción '+i+'. Revisa ese paso.');
        bot.x=x; bot.y=y;
      }
      draw();
      if(bot.x+','+bot.y===c.goal) end('Llegó a '+c.meta+' con '+i+' instrucciones.');
    },450);
  });
  reset();
}

return {exampleBlock,mountExamples};
})();
/* ============================================================
   Un diseño distinto para cada diagrama (dentro de app.js).
   La clave es el «figTitle» de la sección; los textos salen de
   los datos (fig.items, cols, cells o rows); los ejemplos
   ilustrativos se escriben aquí. Si un título no está aquí, se usa el
   dibujo genérico de art.js.
   ============================================================ */
const dgIco = n=>`<svg viewBox="0 0 100 100" aria-hidden="true">${ART.ICON[n]||''}</svg>`;
const dgN = i=>`<i class="dg-n">${i+1}</i>`;

/* dibujos pequeños para el instructivo de modelado 3D */
const dgCube = (x,y,s,hole)=>`<path d="M${x} ${y}l${s} ${s*.35}v${s}l${-s} ${-s*.35}z" fill="#e07a2c"/><path d="M${x+s} ${y+s*.35}l${s*.7} ${-s*.4}v${s}l${-s*.7} ${s*.4}z" fill="#b8651f"/><path d="M${x} ${y}l${s*.7} ${-s*.4}l${s} ${s*.35}l${-s*.7} ${s*.4}z" fill="#f2a65a"/>${hole?`<ellipse cx="${x+s*.85}" cy="${y-.02*s}" rx="${s*.3}" ry="${s*.13}" fill="#2e3340"/>`:''}`;
const DG_3D = [
  '<g fill="none" stroke="#2e3340" stroke-width="2.5" stroke-dasharray="6 4"><rect x="14" y="30" width="40" height="40"/><rect x="68" y="30" width="40" height="40"/><circle cx="88" cy="50" r="11"/></g><path d="M20 80h28M74 80h28" stroke="#e07a2c" stroke-width="3"/>',
  dgCube(8,36,26)+'<path d="M62 34v36a12 5 0 0 0 24 0V34" fill="#566074"/><ellipse cx="74" cy="34" rx="12" ry="5" fill="#aab0be"/><circle cx="104" cy="62" r="13" fill="#2e3340"/><circle cx="99" cy="57" r="4" fill="#aab0be"/>',
  dgCube(28,32,36,true)+'<path d="M58 2v18M52 14l6 8 6-8" fill="none" stroke="#2e3340" stroke-width="3"/>',
  dgCube(34,30,30)+'<g stroke="#2e3340" stroke-width="2" fill="none"><path d="M22 30v30M18 30h8M18 60h8M34 78l30 11M33 74l-2 8M66 84l-2 8"/></g><text x="12" y="49" font-size="11" fill="#2e3340" text-anchor="middle" font-weight="700">20</text>',
  '<path d="M30 12h40l20 20v50H30z" fill="#fff" stroke="#2e3340" stroke-width="3"/><path d="M70 12v20h20" fill="none" stroke="#2e3340" stroke-width="3"/><rect x="38" y="50" width="44" height="20" rx="4" fill="#e07a2c"/><text x="60" y="64" font-size="12" fill="#fff" text-anchor="middle" font-weight="700">.STL</text>'
];

const DIAG = {
/* U1 S1: mapa de metro */
'Recorrido de una noticia del liceo': it=>{
  const ic=['camera','laptop','globe','megaphone','chat'];
  return `<ol class="dg-metro">${it.map((x,i)=>`<li class="${i>2?'l2':'l1'}"><span class="st">${dgIco(ic[i])}</span><b>${x[0]}</b><small>${x[1]}</small></li>`).join('')}</ol><p class="dg-key"><i class="l1"></i>Línea del sitio <i class="l2"></i>Línea de redes</p>`;
},
/* U1 S6: escalera */
'Cinco pasos para usar un recurso con respeto': it=>
  `<ol class="dg-stairs">${it.map((x,i)=>`<li style="--i:${i}">${dgN(i)}<b>${x[0]}</b><small>${x[1]}</small></li>`).join('')}</ol>`,
/* U1 S10: pase de abordar */
'Cinco controles antes de publicar': it=>
  `<div class="dg-pass"><div class="head"><span>Pase de publicación</span><span>Cinco controles</span></div><ol>${it.map((x,i)=>`<li><em>Control ${i+1}</em><b>${x[0]}</b><small>${x[1]}</small><span class="back">${i?'Si falla, vuelve a: '+it[i-1][0]:'Aquí empieza'}</span></li>`).join('')}</ol></div>`,
/* U2 S2: tira de película */
'De la idea a la grabación': it=>{
  const ic=['lightbulb','document','image','calendar','camera'], holes=`<div class="holes">${'<i></i>'.repeat(26)}</div>`;
  return `<div class="dg-film">${holes}<ol>${it.map((x,i)=>`<li><em>Toma ${i+1}</em>${dgIco(ic[i])}<b>${x[0]}</b><small>${x[1]}</small></li>`).join('')}</ol>${holes}</div>`;
},
/* U2 S6: caminos que se separan y vuelven a unirse */
'Mapa de rutas de un video interactivo': it=>{
  const box=(x,c)=>`<div class="n ${c}"><b>${x[0]}</b><small>${x[1]}</small></div>`;
  return `<div class="dg-road"><p class="dg-hint">Toca una ruta para recorrerla.</p>${box(it[0],'on')}<span class="v on"></span>${box(it[1],'q on')}<div class="fork"><span class="h a"></span><span class="h b"></span></div><div class="two"><button type="button" class="n r" data-r="a"><b>${it[2][0]}</b><small>${it[2][1]}</small></button><button type="button" class="n r" data-r="b"><b>${it[3][0]}</b><small>${it[3][1]}</small></button></div><div class="fork up"><span class="h a"></span><span class="h b"></span></div>${box(it[4],'end')}</div>`;
},
/* U2 S7: instructivo de armado */
'Cómo se construye un modelo con formas básicas': it=>
  `<ol class="dg-manual">${it.map((x,i)=>`<li>${dgN(i)}<svg viewBox="0 0 120 92" aria-hidden="true">${DG_3D[i]}</svg><b>${x[0]}</b><small>${x[1]}</small></li>`).join('')}</ol>`,
/* U2 S9: árbol de decisión con rombos */
'Ruta para decidir antes de publicar': it=>{
  const side=[['No','Pasa directo a la licencia'],['No','Pasa a la licencia'],['Sí','También autoriza el adulto responsable']];
  return `<div class="dg-tree">${it.map((x,i)=>i<3
    ?`<div class="row"><div class="ask"><span class="rombo">?</span><div><b>${x[0]}</b><small>${i===0?'Fotos, video o voz':i===1?x[1]:'Revisa las edades'}</small></div></div><div class="side"><em>${side[i][0]}</em><span>${side[i][1]}</span></div></div><span class="down">${i===2?'Sigue':'Sí'}</span>`
    :`<div class="row one"><div class="do ${i===4?'last':''}"><b>${x[0]}</b><small>${x[1]}</small></div></div>${i<4?'<span class="down">Después</span>':''}`).join('')}</div>`;
},
/* U2 S10: un mensaje viral en el celular */
'Cinco pasos antes de compartir': it=>{
  const found=['El mensaje apura: «urgente», «reenvíalo». La prisa es una señal de alerta.','Te lo reenvió un contacto. No aparece quién lo publicó primero.','Ningún medio confiable ni cuenta oficial lo menciona.','Los labios no coinciden con la voz y las sombras cambian entre cuadros.','Con lo que encontraste, ¿qué haces?'];
  return `<div class="dg-phone" data-found='${JSON.stringify(found)}' data-steps='${JSON.stringify(it)}'><div class="cel"><div class="top">Grupo del salón</div><div class="msg"><b>¡URGENTE!</b> Miren este video antes de que lo borren. Reenvíenlo.<div class="vid"><span></span></div></div><small>Ejemplo inventado</small></div><div class="inv"><div class="dots">${it.map((x,i)=>`<button type="button" data-i="${i}" aria-label="Paso ${i+1}">${i+1}</button>`).join('')}</div><h5></h5><p class="q"></p><p class="f"></p><div class="dec" hidden>${['Compartir','Corregir','Descartar'].map((t,i)=>`<button type="button" data-d="${i}">${t}</button>`).join('')}</div><p class="dg-out" aria-live="polite"></p><button type="button" class="next">Siguiente paso</button></div></div>`;
},
/* U3 S4: diagrama de secuencia */
'Qué ocurre cuando abres una página': it=>{
  const m=[['1','2',0],['2','3',0],['3','2',1],['2','2',0],['2','1',1]];
  return `<div class="dg-seq"><div class="actors"><span>Tú</span><span>Navegador</span><span>Servidor</span></div><div class="lanes">${it.map((x,i)=>{
    const [a,b,back]=m[i], self=a===b;
    return `<div class="msg ${self?'self':''} ${back?'back':''} c${Math.min(a,b)}${Math.max(a,b)}">${dgN(i)}<span class="t">${x[1]}</span>${self?'':'<span class="dg-ar"></span>'}</div>`}).join('')}</div></div>`;
},
/* U3 S6: pantallas del trámite */
'Recorrido ideal del ciudadano': it=>{
  const scr=['<span class="sbar"></span><span class="ln"></span><span class="ln s"></span><span class="ln"></span>',
    '<span class="li"></span><span class="li"></span><span class="li"></span>',
    '<span class="field"></span><span class="field"></span><span class="btnx"></span>',
    '<span class="ok">✓</span><span class="ln s mid"></span>',
    '<span class="track"><i class="d"></i><i class="d"></i><i></i></span><span class="ln"></span>'];
  return `<ol class="dg-phones">${it.map((x,i)=>`<li><div class="mini">${scr[i]}</div>${dgN(i)}<b>${x[0]}</b><small>${x[1]}</small></li>`).join('')}</ol>`;
},
/* U3 S7: estante de libros */
'Etapas de una edición de calidad': it=>
  `<div class="dg-shelf" data-items='${JSON.stringify(it)}'><p class="dg-hint">Los libros van en orden. Toca cada uno.</p><div class="books">${it.map((x,i)=>`<button type="button" class="book b${i}" data-i="${i}"><i>${i+1}</i><span>${x[0]}</span></button>`).join('')}</div><div class="plank"></div><p class="dg-out" aria-live="polite"><b>1. ${it[0][0]}:</b> ${it[0][1]}.</p></div>`,
/* U1 S9: sellos en la hoja de entrega */
'Cuatro pasos antes de entregar un trabajo apoyado en IA': it=>
  `<div class="dg-stamps"><p class="dg-hint">Hoja de entrega: toca cada casilla para sellarla.</p><div class="grid">${it.map((x,i)=>`<button type="button" class="stamp" aria-pressed="false"><span>Paso ${i+1}</span><b>${x}</b></button>`).join('')}</div><p class="dg-out" aria-live="polite">0 de ${it.length} sellos.</p></div>`,
/* U3 S3: boletín de la fuente */
'Cinco criterios para decidir en qué fuentes confiar': it=>
  `<div class="dg-card"><p class="dg-hint">Califica una fuente tuya: 1 débil, 2 aceptable, 3 fuerte.</p>${it.map(x=>`<div class="crit"><b>${x}</b><span>${[1,2,3].map(v=>`<button type="button" data-v="${v}" aria-label="${x}: ${v}">${v}</button>`).join('')}</span></div>`).join('')}<p class="dg-out" aria-live="polite">Califica los cinco criterios.</p></div>`,
/* U3 S9: la burbuja se va cerrando */
'Cómo se refuerza lo que ves': it=>
  `<div class="dg-bubble"><div class="rings">${it.map((x,i)=>`<div class="ring r${i}"><span>${i+1}</span></div>`).join('')}</div><ol>${it.map(x=>`<li>${x}</li>`).join('')}</ol></div>`,
/* U3 S10: panal de diseño */
'Cinco pasos para producir con propósito': it=>
  `<ol class="dg-hex">${it.map((x,i)=>`<li><div>${dgN(i)}<b>${x}</b></div></li>`).join('')}</ol><p class="dg-key">Al terminar, se vuelve a escuchar a la comunidad.</p>`
};

/* ---------- comparaciones (antes: columnas iguales) ---------- */
const dgE = t=>String(t).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
const dgUl = a=>`<ul>${a.map(t=>`<li>${dgE(t)}</li>`).join('')}</ul>`;
/* un solo panel visible a la vez */
const dgPanels = (cols,first)=>cols.map((c,i)=>`<div class="dg-panel" data-p="${i}"${i===first?'':' hidden'}><b>${dgE(c[0])}</b>${dgUl(c[1])}</div>`).join('');

/* escena de realidad virtual, aumentada y mixta */
const dgHeart = (x,y,s)=>`<path transform="translate(${x} ${y}) scale(${s})" d="M0 26C-30 6-30-22-11-22c6 0 10 4 11 8 1-4 5-8 11-8 19 0 19 28-11 48z" fill="#e07a2c" stroke="#b8651f" stroke-width="2"/>`;
const DG_ROOM = '<rect width="320" height="200" fill="#eef0f4"/><rect y="150" width="320" height="50" fill="#d9dce3"/><rect x="24" y="24" width="70" height="56" fill="#fff" stroke="#aab0be" stroke-width="3"/><path d="M59 24v56M24 52h70" stroke="#aab0be" stroke-width="2"/><rect x="70" y="132" width="180" height="10" rx="3" fill="#566074"/><path d="M84 142v40M236 142v40" stroke="#566074" stroke-width="7"/>';
const DG_XR = [
  /* virtual */
  '<rect width="320" height="200" fill="#2e3340"/><circle cx="262" cy="42" r="18" fill="#f2a65a"/><path d="M0 160h320v40H0z" fill="#566074"/><path d="M92 160l14-26h12l10-24h10l8-22h28l8 22h10l10 24h12l14 26z" fill="#aab0be"/><path d="M146 88V66h28v22M152 66V54h16v12" fill="#d9dce3"/><path d="M150 160l6-72h8l6 72z" fill="#d9dce3"/><path d="M0 0h320v200H0z M40 22q-24 0-24 28v100q0 28 24 28h68q20 0 30-18q8-14 22-14t22 14q10 18 30 18h68q24 0 24-28V50q0-28-24-28z" fill="#111319" fill-rule="evenodd"/>',
  /* aumentada */
  DG_ROOM+dgHeart(160,96,1.1)+'<g fill="none" stroke="#2e3340" stroke-width="5"><path d="M96 52V36h24M224 52V36h-24M96 150v16h24M224 150v16h-24"/></g><text x="160" y="190" text-anchor="middle" font-size="12" font-weight="700" fill="#2e3340">Se ve encima, a través de la cámara</text>',
  /* mixta */
  DG_ROOM+dgHeart(150,108,1.1)+'<rect x="112" y="112" width="52" height="20" rx="2" fill="#2e3340"/><path d="M118 118h40M118 125h30" stroke="#aab0be" stroke-width="2"/><path d="M232 74q-14-8-30 4l-26 14q-4 8 8 8l16-6q-4 14 14 14q22-2 34-14z" fill="#fff" stroke="#2e3340" stroke-width="2.5"/><text x="160" y="190" text-anchor="middle" font-size="12" font-weight="700" fill="#2e3340">El libro real lo tapa y tu mano lo mueve</text>'
];

Object.assign(DIAG,{
/* U1 S2: ¿en qué grupo cae cada programa? */
'Libre, propietario y en la nube': cols=>{
  const apps=[['GIMP','0'],['Audacity','0'],['LibreOffice','0'],['Photoshop de escritorio','1'],['Word de escritorio','1'],['Canva','12'],['Google Docs','12'],['Genially','12']];
  const ic=[
    '<rect x="12" y="30" width="36" height="26" rx="5" fill="#e07a2c"/><path d="M20 30V18a10 10 0 0 1 20 0" fill="none" stroke="#2e3340" stroke-width="5" transform="translate(14 -2)"/>',
    '<rect x="12" y="30" width="36" height="26" rx="5" fill="#2e3340"/><path d="M20 30V18a10 10 0 0 1 20 0v12" fill="none" stroke="#2e3340" stroke-width="5"/>',
    '<path d="M16 48a12 12 0 0 1 1-24a15 15 0 0 1 28-1a12.5 12.5 0 0 1-1 25z" fill="#aab0be" stroke="#2e3340" stroke-width="3"/>'];
  return `<div class="dg-soft"><p class="dg-hint">Toca un programa y mira en qué grupos cae.</p><div class="apps">${apps.map(a=>`<button type="button" data-g="${a[1]}">${a[0]}</button>`).join('')}</div><p class="dg-out" aria-live="polite">Algunos caen en dos grupos.</p><div class="groups">${cols.map((c,i)=>`<div class="g" data-n="${dgE(c[0])}"><svg viewBox="0 0 64 60" aria-hidden="true">${ic[i]}</svg><b>${dgE(c[0])}</b>${dgUl(c[1])}</div>`).join('')}</div></div>`;
},
/* U1 S4: hoja impresa y pantalla */
'Dos formas de contar lo mismo': cols=>{
  const para=n=>`<p>${'<span><i></i></span>'.repeat(n)}</p>`;
  return `<div class="dg-read"><div class="two"><div><div class="sheet"><span class="h"></span>${para(6)}${para(5)}</div><b>${dgE(cols[0][0])}</b>${dgUl(cols[0][1])}</div><div><div class="screen"><span class="h"></span><span class="sub"></span>${para(2)}<span class="sub"></span><p class="bul"><span><i></i></span><span><i></i></span><span><i></i></span></p><span class="link"></span></div><b>${dgE(cols[1][0])}</b>${dgUl(cols[1][1])}</div></div><button type="button" class="eye" aria-pressed="false">Ver por dónde pasa la vista</button></div>`;
},
/* U1 S5: la misma noticia en cuatro géneros */
'Un torneo de robótica, cuatro maneras de contarlo': cols=>{
  const ex=[
    ['Equipo del colegio gana torneo de robótica','El club de robótica ganó el sábado el torneo intercolegial, realizado en el gimnasio.'],
    ['Tres horas para un abrazo','A las ocho nadie hablaba en el gimnasio. Tres horas después, el equipo saltaba abrazado alrededor de su robot.'],
    ['«El sensor falló diez minutos antes»','— ¿Qué fue lo más difícil? — Que el sensor dejara de responder justo antes de competir.'],
    ['La robótica merece más espacio','Creemos que el colegio debe apoyar el club: enseña a resolver problemas en equipo.']];
  return `<div class="dg-paper dg-tabs"><div class="mast">El Semanario Escolar</div><div class="dg-bar" role="group" aria-label="Género">${cols.map((c,i)=>`<button type="button" data-t="${i}" class="${i?'':'on'}">${dgE(c[0])}</button>`).join('')}</div>${cols.map((c,i)=>`<div class="dg-panel" data-p="${i}"${i?' hidden':''}><h5>${ex[i][0]}</h5><div class="cols"><p>${ex[i][1]}</p><div><b>Cómo reconocerlo</b>${dgUl(c[1])}</div></div></div>`).join('')}<small class="fake">Textos de ejemplo inventados.</small></div>`;
},
/* U2 S5: un cuadro que cambia de proporción */
'El mismo mensaje, tres formatos': cols=>
  `<div class="dg-ratio dg-tabs" data-shape="0"><div class="dg-bar" role="group" aria-label="Formato">${cols.map((c,i)=>`<button type="button" data-t="${i}" class="${i?'':'on'}">${dgE(c[0])}</button>`).join('')}</div><div class="stage"><div class="frame"><svg viewBox="0 0 100 100" aria-hidden="true">${ART.ICON.robot||ART.ICON.camera||''}</svg><div><strong>Feria de robótica</strong><span>Sábado, 9:00</span></div></div></div>${dgPanels(cols,0)}</div>`,
/* U3 S2: dos búsquedas, con la buena explicada por partes */
'Una pregunta bien escrita ahorra tiempo': cols=>{
  const q=cols[1][1][0], m=/^(".*?")\s+(.*?)\s+(filetype:\S+)$/.exec(q);
  const parts=m?[[m[1],'frase exacta'],[m[2],'quién y dónde'],[m[3],'tipo de archivo']]:[[q,'']];
  const lupa='<svg class="lupa" viewBox="0 0 24 24" aria-hidden="true"><circle cx="10" cy="10" r="6" fill="none" stroke="currentColor" stroke-width="3"/><path d="M15 15l6 6" stroke="currentColor" stroke-width="3"/></svg>';
  return `<div class="dg-query"><div class="one weak"><em>${dgE(cols[0][0])}</em><div class="bar">${lupa}<span>${dgE(cols[0][1][0])}</span></div>${dgUl(cols[0][1].slice(1))}</div><div class="one good"><em>${dgE(cols[1][0])}</em><div class="bar">${lupa}<span class="parts">${parts.map((p,i)=>`<span class="p p${i}"><code>${dgE(p[0])}</code><small>${p[1]}</small></span>`).join('')}</span></div>${dgUl(cols[1][1].slice(1))}</div></div>`;
},
/* U3 S4: la misma página, capa por capa */
'Estructura, aspecto y comportamiento': cols=>
  `<div class="dg-layers"><p class="dg-hint">Activa las capas y prueba el botón «Inscribirme».</p><div class="switches"><button type="button" class="on" disabled>HTML</button><button type="button" data-l="css" aria-pressed="false">+ CSS</button><button type="button" data-l="js" aria-pressed="false">+ JavaScript</button></div><div class="win"><div class="lbar"><i></i><i></i><i></i></div><div class="page"><h1>Club de robótica</h1><p>Nos reunimos los viernes.</p><button type="button" class="go">Inscribirme</button><p class="ans"></p></div></div><p class="dg-out" aria-live="polite">Solo HTML: hay contenido, sin diseño ni respuesta.</p><div class="legend">${cols.map((c,i)=>`<div class="${i?'':'on'}"><b>${dgE(c[0])}</b>${dgUl(c[1])}</div>`).join('')}</div></div>`,
/* U3 S5: de lo más rápido a lo de mayor control */
'Ventajas y límites de cada camino': cols=>{
  const ic=[
    '<rect x="6" y="8" width="52" height="44" rx="5" fill="#fff" stroke="#2e3340" stroke-width="3"/><rect x="13" y="15" width="38" height="9" fill="#e07a2c"/><path d="M13 33h38M13 42h26" stroke="#aab0be" stroke-width="4"/>',
    '<rect x="6" y="30" width="24" height="22" rx="3" fill="#2e3340"/><rect x="34" y="30" width="24" height="22" rx="3" fill="#aab0be"/><rect x="20" y="6" width="24" height="22" rx="3" fill="#e07a2c"/>',
    '<rect x="4" y="8" width="56" height="44" rx="5" fill="#2e3340"/><path d="M22 20L12 30l10 10M42 20l10 10-10 10" fill="none" stroke="#fff" stroke-width="4"/><path d="M36 18l-8 24" stroke="#e07a2c" stroke-width="4"/>'];
  return `<div class="dg-spec"><div class="axis"><span>Más rápido de empezar</span><span>Más control</span></div><ol>${cols.map((c,i)=>`<li><svg viewBox="0 0 64 60" aria-hidden="true">${ic[i]}</svg><b>${dgE(c[0])}</b>${dgUl(c[1])}</li>`).join('')}</ol></div>`;
},
/* U3 S8: del mundo real al digital */
'Tres formas de mezclar lo real y lo digital': cols=>
  `<div class="dg-xr dg-tabs"><p class="dg-hint">Muévete del mundo real al digital.</p><div class="line"><span>Real</span><div class="dg-bar" role="group" aria-label="Tipo de realidad">${[1,2,0].map((i,k)=>`<button type="button" data-t="${i}" class="${k?'':'on'}">${dgE(cols[i][0].replace('Realidad ',''))}</button>`).join('')}</div><span>Digital</span></div><div class="view">${DG_XR.map((g,i)=>`<svg class="dg-panel" data-p="${i}"${i===1?'':' hidden'} viewBox="0 0 320 200" role="img" aria-label="${dgE(cols[i][0])}">${g}</svg>`).join('')}</div>${dgPanels(cols,1)}</div>`
});

/* ---------- cuadrantes, maquetas, capas y embudo ---------- */
Object.assign(DIAG,{
/* U1 S3: arma la publicación con dos interruptores. Celdas: [arriba izq, arriba der, abajo izq, abajo der] */
'Información y presentación van juntas': (cells,f)=>
  `<div class="dg-eval" data-info="0" data-look="0"><p class="dg-hint">Cambia las dos cosas en esta publicación inventada y mira qué resulta.</p><div class="switches"><button type="button" data-k="info" aria-pressed="false">${f.x}: <span>${f.xl[0]}</span></button><button type="button" data-k="look" aria-pressed="false">${f.y}: <span>${f.xl[0]}</span></button></div><div class="ev-post"><strong>Robots que aprenden a clasificar</strong><div class="body"><span class="pic"></span><p>El club probó un sensor de color para separar piezas.</p><p>El robot acertó la mayoría de intentos.</p></div><div class="ev-src"><span class="no">Sin autor, sin fecha, sin fuente</span><span class="yes">Autor, fecha y fuente a la vista</span></div></div><div class="verdict" aria-live="polite">${[2,0,3,1].map((c,i)=>`<div class="v v${i}"><b>${cells[c][0]}</b><span>${cells[c][1]}</span></div>`).join('')}</div></div>`,
/* U2 S1: cuatro carteles reales, elige el que usarías */
'Dos decisiones que mejoran casi cualquier diseño': cells=>
  `<div class="dg-posters"><p class="dg-hint">Mismo texto, cuatro diseños. Toca el que pondrías en la puerta del aula.</p><div class="grid">${['soft','good','chaos','flat'].map((c,i)=>`<button type="button" data-i="${i}" aria-label="Cartel ${i+1}"><span class="poster ${c}"><span class="t">Feria de robótica</span><span class="d">Sábado 9:00</span><span class="p">Gimnasio. Entrada libre.</span></span><span class="tag"><b>${cells[i][0]}</b><small>${cells[i][1]}</small></span></button>`).join('')}</div><p class="dg-out" aria-live="polite">Todavía no has elegido.</p></div>`,
/* U1 S7: resultado de búsqueda con puntos numerados */
'Un resultado de búsqueda y sus metadatos': (rows,f)=>{
  const pin=i=>`<button type="button" class="pin${i?'':' on'}" data-i="${i}" aria-label="${dgE(rows[i][0])}">${i+1}</button>`;
  return `<div class="dg-serp"><p class="dg-hint">Toca cada número.</p><div class="win"><div class="url">${pin(2)}<span>${dgE(f.bar)}</span></div><div class="sr-res"><div class="txt"><div class="line">${pin(0)}<span class="title">Torneo de robótica: así competimos</span></div><div class="line">${pin(1)}<span class="desc">Conoce cómo el club diseñó, probó y mejoró su robot antes del torneo.</span></div></div><div class="img">${pin(3)}<span>Estudiantes ajustan las ruedas de un robot</span></div></div></div><div class="info" aria-live="polite">${rows.map((r,i)=>`<div class="dg-panel" data-p="${i}"${i?' hidden':''}><b>${i+1}. ${dgE(r[0])}</b><small>${dgE(r[1])}</small></div>`).join('')}</div><small class="fake">Ejemplo inventado.</small></div>`;
},
/* U2 S8: plano de una página */
'Las cuatro zonas de la mayoría de páginas': (rows,f)=>{
  const z=(i,tag,deco)=>`<div class="z pz-${tag}"><code>&lt;${tag}&gt;</code><b>${dgE(rows[i][0].replace(/\s*\(.*\)/,''))}</b>${deco}<small>${dgE(rows[i][1])}</small></div>`;
  return `<div class="dg-plan"><div class="url">${dgE(f.bar)}</div>${z(0,'header','')}${z(1,'nav','<span class="menu"><i></i><i></i><i></i><i></i></span>')}${z(2,'main','<span class="deco"><i class="h"></i><i></i><i></i><i class="img"></i></span>')}${z(3,'footer','')}</div>`;
},
/* U1 S8: el dominio por partes, de derecha a izquierda */
'Un dominio se lee de derecha a izquierda': it=>{
  const parts=['aula','liceotec','edu','gt'];
  return `<div class="dg-domain"><div class="addr">${parts.map((p,k)=>{const i=3-k;return `${k?'<i>.</i>':''}<span class="s s${i}"><code>${p}</code><em>${i+1}</em></span>`}).join('')}</div><div class="dir"><span>Se lee en este sentido</span></div><ol>${it.map((x,i)=>`<li class="s${i}">${dgN(i)}<div><b>${x[0]} <code>${parts[3-i]}</code></b><small>${x[1]}</small></div></li>`).join('')}</ol></div>`;
},
/* U2 S3: editor de video en miniatura */
'Capas de una línea de tiempo de edición': it=>{
  const wave=Array.from({length:40},(_,i)=>`<i style="height:${25+((i*37)%70)}%"></i>`).join('');
  const track=(k,i,inner)=>`<div class="track tk-${k}"><button type="button" data-k="${k}" aria-pressed="true" aria-label="${it[i][0]}: mostrar u ocultar">${['Video','Audio','Texto'][i]}</button><div class="clips">${inner}<span class="head"></span></div></div>`;
  return `<div class="dg-edit"><p class="dg-hint">Mueve el cursor de tiempo. Apaga una pista y fíjate que las otras no cambian.</p><div class="screen" data-clip="0"><span class="scene">Presentación del robot</span><span class="sub">Club de robótica</span><span class="vu"><i></i><i></i><i></i><i></i></span></div>${track('video',0,'<span class="c">Presentación</span><span class="c">Armado</span><span class="c">Prueba</span>')}${track('audio',1,`<span class="wave">${wave}</span>`)}${track('text',2,'<span class="c">Título</span><span class="c">Subtítulos</span>')}<input type="range" min="0" max="99" value="10" aria-label="Cursor de tiempo"><button type="button" class="export">${it[3][0]}</button><p class="dg-out" aria-live="polite"></p><ul>${it.map(x=>`<li><b>${x[0]}:</b> ${x[1]}</li>`).join('')}</ul></div>`;
},
/* U3 S1: muchos resultados que se van filtrando (el ejemplo es el de la tabla) */
'Cómo se reduce el tema hasta una investigación manejable': it=>{
  const ex=['Energía','¿Cómo se puede reducir el consumo de electricidad en el aula de computación del liceo?','Datos de consumo, artículos divulgativos y entrevista a mantenimiento.','De cada fuente: título, autoría, fecha y enlace.'];
  return `<div class="dg-sift" data-s="0"><p class="dg-hint">Desliza para estrechar la búsqueda.</p><div class="dots" aria-hidden="true">${Array.from({length:60},(_,i)=>`<i class="${i%20===7?'k3':i%4===1?'k1':''}"></i>`).join('')}</div><input type="range" min="0" max="3" value="0" step="1" aria-label="Etapa de la investigación"><div class="marks">${it.map((x,i)=>`<button type="button" data-i="${i}" class="${i?'':'on'}">${x[0]}</button>`).join('')}</div>${it.map((x,i)=>`<div class="dg-panel" data-p="${i}"${i?' hidden':''}><b>${x[0]}: ${x[1].toLowerCase()}</b><small>${ex[i]}</small></div>`).join('')}<small class="fake">Los puntos son una representación, no un conteo real.</small></div>`;
}
});

/* U3 S4: el mismo envío, con y sin cifrado (usa las pestañas de .dg-tabs) */
Object.assign(DIAG,{
'Lo que puede ver alguien en tu misma red': cols=>{
  const candado='<svg viewBox="0 0 40 44" aria-hidden="true"><path d="M10 20v-6a10 10 0 0 1 20 0v6" fill="none" stroke="#2e3340" stroke-width="5"/><rect x="4" y="20" width="32" height="22" rx="5" fill="#e07a2c"/><circle cx="20" cy="31" r="4" fill="#fff"/></svg>';
  return `<div class="dg-https dg-tabs" data-shape="0"><div class="dg-bar" role="group" aria-label="Protocolo">${cols.map((c,i)=>`<button type="button" data-t="${i}" class="${i?'':'on'}">${c[0]}</button>`).join('')}</div><div class="path"><span class="end">Tu navegador</span><div class="wire"><div class="pack"><code class="plain">usuario: ana<br>clave: robot123</code><span class="safe">${candado}Cifrado</span></div></div><span class="end">Servidor</span></div><div class="spy"><b>Alguien en tu misma red ve:</b><code class="plain">usuario: ana · clave: robot123</code><code class="safe">9f#Qm2 x7!kT4 Lp0@zR 8d$Wc1</code></div>${dgPanels(cols,0)}<small class="fake">Datos de ejemplo inventados.</small></div>`;
}
});

/* U3 S8: circuito armado como se ve en Tinkercad Circuits (dibujo propio, no es una captura) */
Object.assign(DIAG,{
'Un circuito como se ve en Tinkercad Circuits': it=>{
  const badge=(x,y,n)=>`<g><circle cx="${x}" cy="${y}" r="12" fill="#2e3340" stroke="#fff" stroke-width="2"/><text x="${x}" y="${y+5}" text-anchor="middle" font-size="14" font-weight="700" fill="#fff" font-family="Roboto,Arial,sans-serif">${n}</text></g>`;
  const pinsA=Array.from({length:10},(_,i)=>`<circle cx="${85+i*10}" cy="121" r="2.4" fill="#c9a227"/>`).join('');
  const pinsB=Array.from({length:8},(_,i)=>`<circle cx="${195+i*10}" cy="121" r="2.4" fill="#c9a227"/>`).join('');
  const powA=Array.from({length:8},(_,i)=>`<circle cx="${105+i*10}" cy="291" r="2.4" fill="#c9a227"/>`).join('');
  const powB=Array.from({length:8},(_,i)=>`<circle cx="${195+i*10}" cy="291" r="2.4" fill="#c9a227"/>`).join('');
  const svg=`<svg viewBox="0 0 680 318" role="img" aria-label="Circuito con un LED y una resistencia en una placa de pruebas, conectado a una placa Arduino Uno, como se ve en Tinkercad Circuits">
<defs>
<pattern id="tcHole" x="320" y="146" width="12" height="12" patternUnits="userSpaceOnUse"><rect x="3.5" y="3.5" width="5" height="5" rx="1" fill="#5b6070" opacity=".8"/></pattern>
<pattern id="tcGrid" x="0" y="0" width="24" height="24" patternUnits="userSpaceOnUse"><circle cx="2" cy="2" r="1.2" fill="#d5d9e2"/></pattern>
</defs>
<rect x="1" y="1" width="678" height="316" rx="12" fill="#fff" stroke="#cfd3dc" stroke-width="2"/>
<rect x="2" y="40" width="676" height="274" fill="url(#tcGrid)"/>
<path d="M1 13a12 12 0 0 1 12-12h654a12 12 0 0 1 12 12v27H1z" fill="#2e3340"/>
<text x="20" y="26" font-size="15" font-weight="700" fill="#fff" font-family="Roboto,Arial,sans-serif">Circuito 1</text>
<g class="tc-btn tc-b-code" data-tc="code" role="button" tabindex="0" aria-pressed="false" aria-label="Código: mostrar u ocultar el programa">
<rect class="hit" x="428" y="0" width="104" height="40"/><rect class="bx" x="438" y="8" width="88" height="24" rx="5"/>
<text x="482" y="25" text-anchor="middle" font-size="13" font-family="Roboto,Arial,sans-serif">Código</text></g>
<g class="tc-btn tc-b-run" data-tc="run" role="button" tabindex="0" aria-pressed="false" aria-label="Iniciar o detener la simulación">
<rect class="hit" x="532" y="0" width="148" height="40"/><rect class="bx" x="534" y="8" width="136" height="24" rx="5"/>
<text class="t-run" x="602" y="25" text-anchor="middle" font-size="12" font-weight="700" font-family="Roboto,Arial,sans-serif">Iniciar simulación</text>
<text class="t-stop" x="602" y="25" text-anchor="middle" font-size="12" font-weight="700" font-family="Roboto,Arial,sans-serif">Detener simulación</text></g>

<g data-part="placa-de-pruebas">
<rect x="300" y="84" width="370" height="216" rx="8" fill="#f1efe9" stroke="#c9c5b8" stroke-width="2"/>
<rect x="312" y="207" width="346" height="22" fill="#e1ded3"/>
<line x1="320" y1="96" x2="656" y2="96" stroke="#d9534f" stroke-width="2.5"/>
<line x1="320" y1="126" x2="656" y2="126" stroke="#3a6fb0" stroke-width="2.5"/>
<path d="M303 104h8M307 100v8" stroke="#d9534f" stroke-width="2"/><path d="M303 116h8" stroke="#3a6fb0" stroke-width="2"/>
<rect x="320" y="98" width="336" height="24" fill="url(#tcHole)"/>
<rect x="320" y="146" width="336" height="60" fill="url(#tcHole)"/>
<rect x="320" y="230" width="336" height="60" fill="url(#tcHole)"/>
</g>

<g data-part="arduino">
<rect x="14" y="112" width="266" height="190" rx="10" fill="#00979d" stroke="#00767b" stroke-width="3"/>
<rect x="4" y="132" width="50" height="52" rx="3" fill="#b8bcc6" stroke="#8a91a1" stroke-width="2"/>
<rect x="4" y="226" width="54" height="46" rx="4" fill="#2e3340"/><circle cx="24" cy="249" r="9" fill="#566074"/>
<circle cx="76" cy="164" r="8" fill="#e8ecef" stroke="#9aa0ad" stroke-width="2"/>
<rect x="80" y="114" width="100" height="14" rx="2" fill="#2e3340"/><rect x="190" y="114" width="80" height="14" rx="2" fill="#2e3340"/>
${pinsA}${pinsB}
<rect x="100" y="284" width="90" height="14" rx="2" fill="#2e3340"/><rect x="190" y="284" width="80" height="14" rx="2" fill="#2e3340"/>
${powA}${powB}
<rect x="110" y="214" width="124" height="30" rx="2" fill="#2e3340"/><circle cx="118" cy="229" r="3" fill="#00979d"/>
<text x="96" y="196" font-size="24" font-weight="700" fill="#fff" opacity=".92" font-family="Roboto,Arial,sans-serif">UNO</text>
<circle cx="115" cy="121" r="4.6" fill="none" stroke="#2e3340" stroke-width="2"/><circle cx="125" cy="121" r="4.6" fill="none" stroke="#e07a2c" stroke-width="2"/>
</g>

<g data-part="cables" fill="none" stroke-linecap="round">
<path d="M115 121C115 92 350 88 350 116" stroke="#2e3340" stroke-width="5"/>
<path d="M125 121C125 52 410 50 410 152" stroke="#e07a2c" stroke-width="5"/>
<path d="M482 116V152" stroke="#2e3340" stroke-width="5"/>
</g>
<g stroke="#fff" stroke-width="1.5"><circle cx="115" cy="121" r="4" fill="#2e3340"/><circle cx="350" cy="116" r="4" fill="#2e3340"/><circle cx="482" cy="116" r="4" fill="#2e3340"/><circle cx="482" cy="152" r="4" fill="#2e3340"/><circle cx="125" cy="121" r="4" fill="#e07a2c"/><circle cx="410" cy="152" r="4" fill="#e07a2c"/></g>

<g data-part="resistencia">
<path d="M410 164H422M458 164H470" stroke="#9aa0ad" stroke-width="3" fill="none"/>
<circle cx="410" cy="164" r="3" fill="#6b7280"/><circle cx="470" cy="164" r="3" fill="#6b7280"/>
<rect x="422" y="157" width="36" height="14" rx="7" fill="#d9b88f"/>
<rect x="428" y="157" width="4" height="14" fill="#c0392b"/><rect x="435" y="157" width="4" height="14" fill="#c0392b"/><rect x="442" y="157" width="4" height="14" fill="#7a4a21"/><rect x="451" y="157" width="4" height="14" fill="#c9a227"/>
</g>

<g data-part="led">
<circle class="tc-halo" cx="476" cy="182" r="38" fill="#ff5a5a" opacity=".12"/><circle class="tc-halo" cx="476" cy="182" r="28" fill="#ff5a5a" opacity=".18"/>
<path d="M470 194V200M482 194V200" stroke="#9aa0ad" stroke-width="3"/>
<circle cx="470" cy="200" r="2.6" fill="#6b7280"/><circle cx="482" cy="200" r="2.6" fill="#6b7280"/>
<path class="tc-dome" d="M464 194V182a12 12 0 0 1 24 0V194z" fill="#cf8a8a"/>
<rect class="tc-flange" x="461" y="192" width="30" height="4" rx="2" fill="#b87272"/>
<path d="M468 182a8 8 0 0 1 6-7" stroke="#fff" stroke-width="2.5" fill="none" stroke-linecap="round" opacity=".8"/>
</g>

${badge(200,160,1)}${badge(267,72,2)}${badge(440,136,3)}${badge(432,198,4)}${badge(352,262,5)}
<g class="tc-codep" font-family="Consolas,'Courier New',monospace">
<rect x="492" y="46" width="184" height="264" rx="6" fill="#fff" stroke="#cfd3dc" stroke-width="2"/>
<path d="M492 52a6 6 0 0 1 6-6h172a6 6 0 0 1 6 6v20H492z" fill="#2e3340"/>
<text x="504" y="64" font-size="12" font-weight="700" fill="#fff" font-family="Roboto,Arial,sans-serif">Código · Texto</text>
<rect class="tc-hl tc-hl-hi" x="494" y="174" width="180" height="37" fill="#fff3e8"/>
<rect class="tc-hl tc-hl-lo" x="494" y="212" width="180" height="37" fill="#fff3e8"/>
${["void setup() {","  pinMode(13, OUTPUT);","}","","void loop() {","  digitalWrite(13, HIGH);","  delay(1000);","  digitalWrite(13, LOW);","  delay(1000);","}"].map((t,i)=>`<text x="500" y="${92+i*19}" font-size="9" fill="#9aa0ad">${i+1}</text><text x="516" y="${92+i*19}" font-size="10" fill="#2e3340">${t.replace(/^ +/,m=>'&#160;'.repeat(m.length))}</text>`).join('')}
<line x1="494" y1="274" x2="674" y2="274" stroke="#e1e4ea"/>
<circle class="tc-ind" cx="660" cy="291" r="6" fill="#cf8a8a"/>
<text class="tc-st tc-st-off" x="504" y="295" font-size="11" fill="#566074" font-family="Roboto,Arial,sans-serif">Simulación detenida</text>
<text class="tc-st tc-st-hi" x="504" y="295" font-size="11" font-weight="700" fill="#2e3340" font-family="Roboto,Arial,sans-serif">Pin 13 = HIGH (LED encendido)</text>
<text class="tc-st tc-st-lo" x="504" y="295" font-size="11" font-weight="700" fill="#2e3340" font-family="Roboto,Arial,sans-serif">Pin 13 = LOW (LED apagado)</text>
</g>
</svg>`;
  return `<div class="dg-tc">${svg}<ol class="dg-tc-l">${it.map((x,i)=>`<li>${dgN(i)}<span><b>${dgE(x[0])}</b>${dgE(x[1])}</span></li>`).join('')}</ol></div>`;
}
});

function figVariant(s){
  const fn=DIAG[s.figTitle]; if(!fn) return null;
  const f=s.fig; return fn(f.items||f.cols||f.cells||f.rows, f);
}
function mountFigs(root){
  /* circuito estilo Tinkercad: «Iniciar simulación» hace parpadear el LED y «Código» muestra el programa */
  $$('.dg-tc',root).forEach(w=>{
    const run=$('[data-tc="run"]',w), code=$('[data-tc="code"]',w); let t=0, on=false;
    const tap=(b,fn)=>{ b.addEventListener('click',fn); b.addEventListener('keydown',e=>{ if(e.key==='Enter'||e.key===' '){ e.preventDefault(); fn(); } }); };
    const step=()=>{ on=!on; w.classList.toggle('lit',on); w.dataset.ph=on?'hi':'lo'; };
    const stop=()=>{ clearInterval(t); t=0; on=false; w.classList.remove('run','lit'); delete w.dataset.ph; run.setAttribute('aria-pressed','false'); };
    tap(run,()=>{ if(t){ stop(); return; } on=false; step(); t=setInterval(step,1000); w.classList.add('run'); run.setAttribute('aria-pressed','true'); });
    tap(code,()=>{ const open=w.classList.toggle('code'); code.setAttribute('aria-pressed',open); });
  });
  /* publicación con dos interruptores */
  $$('.dg-eval',root).forEach(el=>{
    $$('[data-k]',el).forEach(b=>b.addEventListener('click',()=>{
      const k=b.dataset.k, v=el.dataset[k]==='1'?'0':'1';
      el.dataset[k]=v; b.setAttribute('aria-pressed',v==='1');
      $('span',b).textContent=v==='1'?'alta':'baja';
    }));
  });
  /* carteles */
  $$('.dg-posters',root).forEach(el=>{
    const bs=$$('[data-i]',el), fb=['Se sabe qué leer primero, pero el texto casi no se ve. Prueba otro.','Buena elección: el título manda y todo se lee sin esfuerzo.','Cuesta leerlo y no se sabe por dónde empezar. Prueba otro.','Se lee, pero todo pesa igual: no se sabe qué es lo importante. Prueba otro.'];
    bs.forEach(b=>b.addEventListener('click',()=>{
      b.classList.add('open'); bs.forEach(x=>x.classList.toggle('on',x===b));
      $('.dg-out',el).textContent=fb[+b.dataset.i];
    }));
  });
  /* puntos del resultado de búsqueda */
  $$('.dg-serp',root).forEach(el=>{
    const pins=$$('.pin',el);
    pins.forEach(b=>b.addEventListener('click',()=>{
      pins.forEach(x=>x.classList.toggle('on',x===b));
      $$('.dg-panel',el).forEach(p=>p.toggleAttribute('hidden',p.dataset.p!==b.dataset.i));
    }));
  });
  /* editor de video */
  $$('.dg-edit',root).forEach(el=>{
    const screen=$('.screen',el), range=$('input',el), out=$('.dg-out',el);
    const move=()=>{
      const t=+range.value, clip=t<34?0:t<67?1:2;
      screen.dataset.clip=clip;
      $('.scene',el).textContent=['Presentación del robot','Armado de las piezas','Prueba en la pista'][clip];
      $('.sub',el).textContent=t<34?'Club de robótica':clip===1?'Primero armamos la base.':'Ahora lo probamos.';
      $$('.vu i',el).forEach((b,i)=>b.style.height=(25+((t*(i+3)*7)%75))+'%');
      $$('.head',el).forEach(h=>h.style.left=t+'%');
    };
    range.addEventListener('input',move);
    $$('[data-k]',el).forEach(b=>b.addEventListener('click',()=>{
      const on=b.getAttribute('aria-pressed')!=='true';
      b.setAttribute('aria-pressed',on); el.classList.toggle('no-'+b.dataset.k,!on); out.textContent='';
    }));
    $('.export',el).addEventListener('click',()=>{
      const off=$$('[aria-pressed=false]',el).map(b=>b.textContent.toLowerCase());
      out.textContent=off.length?`Ojo: el archivo saldría sin ${off.join(' ni ')}.`:'Listo: se unen las tres pistas en un solo archivo.';
    });
    move();
  });
  /* filtrar resultados */
  $$('.dg-sift',root).forEach(el=>{
    const range=$('input',el), bs=$$('.marks button',el);
    const show=i=>{el.dataset.s=i; range.value=i;
      bs.forEach((b,j)=>b.classList.toggle('on',j===i));
      $$('.dg-panel',el).forEach(p=>p.toggleAttribute('hidden',+p.dataset.p!==i));
    };
    range.addEventListener('input',()=>show(+range.value));
    bs.forEach(b=>b.addEventListener('click',()=>show(+b.dataset.i)));
  });
  /* pestañas de las comparaciones */
  $$('.dg-tabs',root).forEach(el=>{
    const bs=$$('.dg-bar button',el);
    bs.forEach(b=>b.addEventListener('click',()=>{
      bs.forEach(x=>x.classList.toggle('on',x===b));
      $$('.dg-panel',el).forEach(p=>p.toggleAttribute('hidden',p.dataset.p!==b.dataset.t));
      if(el.dataset.shape!==undefined) el.dataset.shape=b.dataset.t;
    }));
  });
  /* programas y grupos */
  $$('.dg-soft',root).forEach(el=>{
    const bs=$$('.apps button',el), gs=$$('.g',el);
    bs.forEach(b=>b.addEventListener('click',()=>{
      const on=b.dataset.g.split('').map(Number);
      bs.forEach(x=>x.classList.toggle('on',x===b));
      gs.forEach((g,i)=>g.classList.toggle('on',on.includes(i)));
      $('.dg-out',el).textContent=`${b.textContent}: ${on.map(i=>gs[i].dataset.n.toLowerCase()).join(' y ')}.`;
    }));
  });
  /* recorrido de la vista */
  $$('.dg-read',root).forEach(el=>{
    const b=$('.eye',el);
    b.addEventListener('click',()=>{
      const on=el.classList.toggle('seen'); b.setAttribute('aria-pressed',on); b.textContent=on?'Quitar el recorrido':'Ver por dónde pasa la vista';
    });
  });
  /* capas de una página */
  $$('.dg-layers',root).forEach(el=>{
    const page=$('.page',el), ans=$('.ans',el), out=$('.dg-out',el), on={css:false,js:false};
    let n=0;
    const say=()=>out.textContent=on.css&&on.js?'Las tres capas: contenido, diseño y respuesta.':on.css?'HTML y CSS: ya tiene diseño, pero el botón no responde.':on.js?'HTML y JavaScript: el botón responde, aunque se ve sin diseño.':'Solo HTML: hay contenido, sin diseño ni respuesta.';
    $$('[data-l]',el).forEach(b=>b.addEventListener('click',()=>{
      const l=b.dataset.l; on[l]=!on[l];
      b.classList.toggle('on',on[l]); b.setAttribute('aria-pressed',on[l]);
      page.classList.toggle('css',on.css); $$('.legend>div',el)[l==='css'?1:2].classList.toggle('on',on[l]);
      if(!on.js){ans.textContent=''; n=0} say();
    }));
    $('.go',el).addEventListener('click',()=>{
      if(on.js) ans.textContent=`¡Inscripción recibida! (${++n})`;
      else out.textContent='El botón no hace nada: falta JavaScript.';
    });
  });
  /* rutas */
  $$('.dg-road',root).forEach(el=>{
    $$('.r',el).forEach(b=>b.addEventListener('click',()=>{el.classList.remove('go-a','go-b'); el.classList.add('go-'+b.dataset.r)}));
  });
  /* mensaje viral */
  $$('.dg-phone',root).forEach(el=>{
    const found=JSON.parse(el.dataset.found), it=JSON.parse(el.dataset.steps), next=$('.next',el), out=$('.dg-out',el);
    let k=0;
    const show=i=>{k=i;
      $('h5',el).textContent=`${i+1}. ${it[i][0]}`; $('.q',el).textContent=it[i][1]; $('.f',el).textContent=found[i];
      $$('.dots button',el).forEach((b,j)=>{b.classList.toggle('on',j===i); b.classList.toggle('done',j<i)});
      $('.dec',el).hidden=i!==it.length-1; out.textContent=''; next.textContent=i===it.length-1?'Volver al inicio':'Siguiente paso';
    };
    $$('.dots button',el).forEach(b=>b.addEventListener('click',()=>show(+b.dataset.i)));
    next.addEventListener('click',()=>show((k+1)%it.length));
    const fb=['No: sin origen y sin confirmación, compartirlo puede dañar a alguien.','Sirve si ya lo habías compartido: avisa que no está confirmado y da la razón.','Bien. No lo reenvíes y explica a quien te lo mandó lo que revisaste.'];
    $$('[data-d]',el).forEach(b=>b.addEventListener('click',()=>out.textContent=fb[+b.dataset.d]));
    show(0);
  });
  /* libros */
  $$('.dg-shelf',root).forEach(el=>{
    const it=JSON.parse(el.dataset.items), bs=$$('.book',el);
    const show=i=>{bs.forEach((b,j)=>b.classList.toggle('on',j===i)); $('.dg-out',el).innerHTML=`<b>${i+1}. ${it[i][0]}:</b> ${it[i][1]}.`};
    bs.forEach(b=>b.addEventListener('click',()=>show(+b.dataset.i))); show(0);
  });
  /* sellos */
  $$('.dg-stamps',root).forEach(el=>{
    const bs=$$('.stamp',el);
    bs.forEach(b=>b.addEventListener('click',()=>{
      b.setAttribute('aria-pressed',b.getAttribute('aria-pressed')==='true'?'false':'true');
      const n=bs.filter(x=>x.getAttribute('aria-pressed')==='true').length;
      $('.dg-out',el).textContent=n===bs.length?'Hoja completa: revisas, declaras y respondes por el resultado.':`${n} de ${bs.length} sellos.`;
    }));
  });
  /* boletín CRAAP */
  $$('.dg-card',root).forEach(el=>{
    const rows=$$('.crit',el), val=rows.map(()=>0);
    rows.forEach((r,i)=>$$('button',r).forEach(b=>b.addEventListener('click',()=>{
      val[i]=+b.dataset.v; $$('button',r).forEach(x=>x.classList.toggle('on',x===b));
      const left=val.filter(v=>!v).length, sum=val.reduce((a,v)=>a+v,0), weak=rows.filter((_,j)=>val[j]===1).map(x=>$('b',x).textContent);
      $('.dg-out',el).textContent=left?`Faltan ${left} por calificar.`:`Total ${sum} de 15. ${weak.length?'Revisa antes de usarla: '+weak.join(', ')+'.':sum>=13?'Fuente sólida.':'Úsala junto con otra fuente.'}`;
    })));
  });
}

const GAMES = {pines,bits,celdas,dron,ranita,topo,piramide,tiro,nubes,ritmo,cesta,catapulta,foto,pesca,portero,moto,culebra,match,order,classify,flip,terminal,hotspot,semaforo,caza,cuadricula,ruleta,escenario,armar,caida,lab,crucigrama,reloj,escape:escapeRoom,arrastrar,sopa,conectar,completar,atrapa,anagrama,quiz:(el,g)=>quiz(el,g.items,{label:g.label||'Caso'})};
const KIND = {pines:'Juego de cableado',bits:'Juego de interruptores',celdas:'Juego de cuadrícula',dron:'Juego de vuelo',topo:'Juego de reflejos',piramide:'Juego de armado',tiro:'Tiro al blanco',nubes:'Parejas en las nubes',ritmo:'Juego de ritmo',cesta:'Juego de puntería',catapulta:'Juego de catapulta',foto:'Juego de encuadre',pesca:'Juego de pesca',portero:'Juego de portería',moto:'Juego de carriles',culebra:'Juego de la culebrita',ranita:'Juego de saltos',match:'Emparejamiento',order:'Ordenar pasos',classify:'Clasificación',flip:'Memoria',terminal:'Simulación',hotspot:'Diagrama interactivo',semaforo:'Verdadero o falso',caza:'Detección de errores',cuadricula:'Pizarrón',ruleta:'Ruleta de retos',escenario:'Toma de decisiones',armar:'Constructor',caida:'Clasificación al vuelo',lab:'Laboratorio de código',crucigrama:'Crucigrama',reloj:'Reto contrarreloj',escape:'Escape room',arrastrar:'Arrastrar y soltar',sopa:'Sopa de letras',conectar:'Unir con líneas',completar:'Completar el texto',atrapa:'Reto de reflejos',anagrama:'Armar palabras',quiz:'Casos'};
function gameSteps(g){
  const t=String(g.hint||'').replace(/<[^>]+>/g,'').trim();
  const parts=t?t.split(/(?<=[.!?])\s+/).filter(Boolean):[];
  return parts.length?parts:['Lee con calma lo que se pide.','Responde y revisa la retroalimentación.','Puedes repetir la actividad todas las veces que quieras.'];
}
function gameBlock(g){
  return `<div class="game"><div class="game-head"><h3>${g.title}</h3><span class="kindtag">${KIND[g.type]||'Actividad'}</span></div><div class="gintro"><h4>Instrucciones</h4><ol>${gameSteps(g).map(x=>`<li>${x}</li>`).join('')}</ol><button type="button" class="gplay">Empezar actividad</button></div><div class="gbody" data-type="${g.type}" hidden></div></div>`;
}
function mountGames(root,list){
  $$('.gbody',root).forEach((el,k)=>{ const g=list[k]; if(!g||!GAMES[g.type]) return;
    const intro=$('.gintro',el.parentNode), btn=$('.gplay',el.parentNode);
    btn.addEventListener('click',()=>{ intro.hidden=true; el.hidden=false; GAMES[g.type](el,g); },{once:true});
  });
}

/* ---------------- Bloques de contenido ---------------- */
const LVL = {1:'Nivel 1 · Panorama general',2:'Nivel 2 · De cerca',3:'Nivel 3 · En detalle'};
function planHTML(p){
  if(!p) return '';
  return `<div class="plan"><h4>Lo que trabajamos esta semana</h4><p class="ind"><b>Indicador de logro.</b> ${p.ind}</p><div class="plan-grid"><div><b>Saber</b><span>${p.con}</span></div><div><b>Hacer</b><span>${p.pro}</span></div><div><b>Ser</b><span>${p.act}</span></div></div></div>`;
}
const cleanH = h=>{const t=String(h).replace(/^(Panorama|De cerca|En detalle|Ilustración):\s*/,'').trim();return t.replace(/^([¿¡«"']*)(\S)/,(m,a,c)=>a+c.toUpperCase())};
const isDeep = s=>!s.lab && (/^Ejemplo guiado/.test(s.h||'') || ((s.lvl===3||!s.lvl) && !s.fig && !s.art));
function sectionHTML(s,fv){
  let h = `<div class="sec${s.lvl?' lv'+s.lvl:''}">${s.lvl?`<div class="lvl"><span class="dots">${[1,2,3].map(k=>`<i class="${k<=s.lvl?'on':''}"></i>`).join('')}</span>${LVL[s.lvl]}</div>`:''}${s.h?`<h3><span class="dot"></span>${cleanH(s.h)}</h3>`:''}${s.lead?`<p class="lead">${s.lead}</p>`:''}`;
  (Array.isArray(s.p)?s.p:s.p?[s.p]:[]).forEach(p=>h+=`<p>${p}</p>`);
  if(s.flow) h+=`<ol class="flow${fv?' fv-'+fv:''}">${s.flow.map(x=>`<li>${x}</li>`).join('')}</ol>`;
  if(s.cards) h+=`<div class="kcards">${s.cards.map((k,n)=>`<div class="kc"><span class="n">${n+1}</span><b>${k[0]}</b><p>${k[1]}</p></div>`).join('')}</div>`;
  if(s.vs) h+=`<div class="vs">${s.vs.map(c=>`<div class="${c.c||''}"><h4>${c.h}</h4><ul>${c.list.map(x=>`<li>${x}</li>`).join('')}</ul></div>`).join('')}</div>`;
  if(s.list) h+=`<ul>${s.list.map(x=>`<li>${x}</li>`).join('')}</ul>`;
  if(s.ol) h+=`<ol>${s.ol.map(x=>`<li>${x}</li>`).join('')}</ol>`;
  if(s.kv) h+=`<div class="kv">${s.kv.map(k=>`<div><b>${k[0]}</b><span>${k[1]}</span></div>`).join('')}</div>`;
  if(s.table) h+=`<div class="tblwrap"><table><thead><tr>${s.table.head.map(x=>`<th>${x}</th>`).join('')}</tr></thead><tbody>${s.table.rows.map(r=>`<tr>${r.map(x=>`<td>${x}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
  if(s.art) h+=`<figure class="art">${ART.map[s.art]()}${s.cap?`<figcaption>${s.cap}</figcaption>`:''}</figure>`;
  const own = s.fig?figVariant(s):null;
  if(own) h+=`<figure class="art dg"><div class="art-t">${s.figTitle}</div>${own}${s.cap?`<figcaption>${s.cap}</figcaption>`:''}</figure>`;
  else if(s.fig) h+=`<figure class="art"><div class="art-t">${s.figTitle||''}</div>${ART.fig(s.fig)}${s.cap?`<figcaption>${s.cap}</figcaption>`:''}</figure>`;
  if(s.code) h+=`<pre class="codeblock"><code>${String(s.code).replace(/&/g,'&amp;').replace(/</g,'&lt;')}</code></pre>`;
  if(s.lab) h+=`<div class="labbody"></div>`;
  if(s.term) h+=`<pre class="term">${s.term}</pre>`;
  (Array.isArray(s.note)?s.note:s.note?[s.note]:[]).forEach(n=>{const d=NOTE[n.k||'tip'];h+=`<div class="note ${d[0]}"><b class="t">${n.t||d[1]}</b>${n.x}</div>`});
  return h+'</div>';
}
/* imágenes y páginas interactivas (src/data/media.js) */
const escH = t=>String(t).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/"/g,'&quot;');
function imgHTML(m){
  return `<figure class="photo"${m.w?` style="max-width:${m.w}px"`:''}><h4>${m.title}</h4><img src="${m.src}" alt="${escH(m.alt)}" loading="lazy"><figcaption>${m.cap}<small>Imagen: <a href="${m.page}" target="_blank" rel="noopener">${escH(m.by)}</a> · <a href="${m.licurl}" target="_blank" rel="noopener">${m.lic}</a> · Wikimedia Commons</small></figcaption></figure>`;
}
function labHTML(m){
  return `<div class="xlab"><span class="xk">${m.kind}</span><h4>${m.title}</h4><ol>${m.do.map(x=>`<li>${x}</li>`).join('')}</ol>${m.code?`<pre class="codeblock"><code>${escH(m.code)}</code></pre>`:''}<div class="xbtns">${m.embed?`<button type="button" class="xopen" data-src="${m.embed}" data-title="${escH(m.title)}">Abrir aquí</button>`:''}${m.links?m.links.map((l,i)=>`<a class="${m.embed||i?'alt':''}" href="${l[1]}" target="_blank" rel="noopener">Abrir ${l[0]}</a>`).join(''):`<a class="${m.embed?'alt':''}" href="${m.url}" target="_blank" rel="noopener">Abrir en otra pestaña</a>`}</div><div class="xframe" hidden></div><small>${m.note}</small></div>`;
}
function mountLabs(root){
  root.querySelectorAll('.xopen').forEach(b=>b.addEventListener('click',()=>{
    const box=b.closest('.xlab').querySelector('.xframe');
    if(box.hidden){
      box.innerHTML=`<iframe src="${b.dataset.src}" title="${escH(b.dataset.title)}" allow="autoplay; fullscreen; xr-spatial-tracking" allowfullscreen></iframe><p>Puede tardar unos segundos en cargar. Si queda en blanco, usa «Abrir en otra pestaña».</p>`;
      box.hidden=false; b.textContent='Cerrar';
    }else{ box.hidden=true; box.innerHTML=''; b.textContent='Abrir aquí'; }
  }));
}
function contentHTML(P){
  /* las listas de pasos cambian de estilo de una semana a otra */
  const m=/u(\d)-semana-(\d+)/.exec(P.id||'')||[0,0,0], fv=['linea','chev','num','zig','nota'][(Number(m[1])*2+Number(m[2]))%5];
  const secs = P.sections.map(s=>isDeep(s)?`<details class="deep"><summary>${cleanH(s.h)}</summary>${sectionHTML(s,fv)}</details>`:sectionHTML(s,fv));
  secs.splice(Math.min(2,secs.length),0,widgetHTML(P.id));
  secs.splice(1,0,illusHTML(P.id));   // la ilustración va en el desarrollo, no al inicio
  const facts = P.facts?`<div class="facts">${P.facts.map(f=>`<div><b>${f[0].replace(/</g,'&lt;')}</b>${f[1]}</div>`).join('')}</div>`:'';
  const media = P.media||[];
  const labs = media.filter(x=>x.t==='lab');
  secs.splice(Math.min(4,secs.length),0,...media.filter(x=>x.t==='img').map(imgHTML));   // imágenes a media lectura
  return facts+secs.join('')+(labs.length?'<h3 class="rec-h">Explóralo tú</h3>'+labs.map(labHTML).join(''):'');
}
function videoHTML(v){
  if(!v) return '';
  const q = v.q?`https://www.youtube.com/results?search_query=${encodeURIComponent(v.q)}`:null;
  if(v.id) return `<h3 class="rec-h">Video recomendado</h3><div class="video"><iframe src="https://www.youtube-nocookie.com/embed/${v.id}" referrerpolicy="strict-origin-when-cross-origin" title="${v.title||'Video'}" loading="lazy" allow="accelerometer; clipboard-write; encrypted-media; gyroscope; picture-in-picture; fullscreen" allowfullscreen></iframe></div><p class="vcap">${v.title||''}${v.title?' · ':''}<a href="https://www.youtube.com/watch?v=${v.id}" target="_blank" rel="noopener">Abrir en YouTube</a></p>${v.why?`<p class="vwhy"><b>Qué observar:</b> ${v.why}</p>`:''}`;
  return `<h3 class="rec-h">Video sugerido</h3><div class="videoalt"><div class="pl">&#9654;&#xFE0E;</div><div><b>Busca un video de apoyo sobre este tema</b><br><span class="vcap">Consulta los recursos de abajo o <a href="${q}" target="_blank" rel="noopener">búscalo en YouTube</a>.</span></div></div>`;
}
function resourcesHTML(list){
  if(!list||!list.length) return '';
  const card=r=>`<a class="res" href="${r[1]}" target="_blank" rel="noopener"><span class="rt">${r[2]||'Recurso'}</span><b>${r[0]}</b>${r[3]?`<span class="rs">${r[3]}</span>`:''}</a>`;
  const first=list.slice(0,3), rest=list.slice(3);
  return `<h3 class="rec-h">Para profundizar</h3><div class="reslist">${first.map(card).join('')}</div>${rest.length?`<details class="more"><summary>Ver ${rest.length} recurso${rest.length>1?'s':''} más</summary><div class="reslist">${rest.map(card).join('')}</div></details>`:''}`;
}
function sourcesHTML(list){
  if(!list||!list.length) return '';
  return `<details class="more"><summary>Fuentes consultadas (${list.length})</summary><ul class="src">${list.map(s=>`<li><a href="${s[1]}" target="_blank" rel="noopener">${s[0]}</a></li>`).join('')}</ul></details>`;
}
function checklistHTML(items,key){
  return `<div class="progress"><i></i></div><ul class="check" data-key="${key}">${items.map((t,k)=>`<li data-k="${k}"><input type="checkbox"><span>${t}</span></li>`).join('')}</ul><div class="stat-row"><span class="cnt"></span></div>`;
}
function mountChecklists(root){
  $$('ul.check',root).forEach(ul=>{
    const key='c:'+ul.dataset.key; let saved=[]; try{saved=JSON.parse(store.get(key)||'[]')}catch(e){}
    const lis=$$('li',ul), bar=ul.previousElementSibling.firstElementChild, cnt=ul.nextElementSibling.firstElementChild;
    const upd=()=>{const n=lis.filter(l=>l.classList.contains('done')).length;bar.style.width=(n/lis.length*100)+'%';cnt.innerHTML=`Completado: <b>${n}</b> de ${lis.length}`+(n===lis.length?' ':'');store.set(key,JSON.stringify(lis.map((l,k)=>l.classList.contains('done')?k:-1).filter(k=>k>=0)))};
    lis.forEach((li,k)=>{
      const cb=$('input',li); if(saved.includes(k)){li.classList.add('done');cb.checked=true}
      li.addEventListener('click',e=>{ if(e.target!==cb) cb.checked=!cb.checked; li.classList.toggle('done',cb.checked); upd(); });
    });
    upd();
  });
}

/* ---------------- Tipos de página ---------------- */
/* Cada semana es UNA página de desplazamiento vertical con cinco secciones:
   1 CONTENIDO · 2 VIDEO O RECURSO DE APOYO · 3 ACTIVIDADES E INSTRUCCIONES DE TRABAJO
   · 4 ACTIVIDAD INTERACTIVA · 5 MINI QUIZ. Los objetivos no se muestran como sección. */
function secHead(id,title){ return `<div class="wsec-h" id="${id}"><h2>${title}</h2><hr></div>`; }
function practiceHTML(pr,key){
  const tools = pr.tools||pr.materials;
  const dl = Array.isArray(pr.deliverables)?pr.deliverables:(pr.deliver?[pr.deliver]:[]);
  return `<div class="prac"><div class="prac-head">${pr.kind?`<span class="kind">${pr.kind}</span>`:''}<h3>${pr.title}</h3></div>
    <div class="meta">${pr.mode?`<span>Modalidad: ${pr.mode}</span>`:''}${tools?`<span>Herramientas: ${tools}</span>`:''}</div>
    ${pr.intro?`<p>${pr.intro}</p>`:''}
    <h4 class="prac-h">Instrucciones paso a paso</h4>${checklistHTML(pr.steps,key)}
    ${dl.length?`<div class="note safe"><b class="t">Entregable${dl.length>1?'s':''}</b>${dl.length>1?`<ul>${dl.map(x=>`<li>${x}</li>`).join('')}</ul>`:dl[0]}</div>`:''}
    ${pr.criteria&&pr.criteria.length?`<details class="more"><summary>Revisa antes de entregar</summary><ul class="sq crit">${pr.criteria.map(x=>`<li>${x}</li>`).join('')}</ul></details>`:''}</div>`;
}
function weekPage(P,ctx){
  const col = P.color, pr = P.practice, games = (P.games||[]).slice(0,2), quizOn = P.quiz&&P.quiz.length;
  let h = `<div class="wkpage" style="--c:${col}">`;
  if(ctx.mode==='embed') h+=`<div class="week-head"><div><span class="badge">${P.unitLabel} · Semana ${P.n}</span><h2>${P.title}</h2><p>${P.summary}</p></div></div>`;
  h+=`<nav class="wnav" aria-label="Secciones de la semana">${[['contenido','Contenido'],['recurso','Video'],['actividades','Actividades'],['actividad-interactiva','Actividad interactiva'],['mini-quiz','Mini quiz']].filter(x=>x[0]!=='actividad-interactiva'||games.length).map(x=>`<a href="#${x[0]}">${x[1]}</a>`).join('')}</nav>`;
  h+=`<section class="wsec">${secHead('contenido','Contenido')}${contentHTML(P)}</section>`;
  h+=`<section class="wsec">${secHead('recurso','Video o recurso de apoyo')}${videoHTML(P.video)}${resourcesHTML(P.resources)}${sourcesHTML(P.sources)}</section>`;
  h+=`<section class="wsec">${secHead('actividades','Actividades e instrucciones de trabajo')}${practiceHTML(pr,P.id)}</section>`;
  if(games.length){
    h+=`<section class="wsec">${secHead('actividad-interactiva','Actividad interactiva')}${games.map(gameBlock).join('')}</section>`;
  }
  if(quizOn) h+=`<section class="wsec">${secHead('mini-quiz','Mini quiz')}<p class="wsec-intro">Comprueba lo aprendido. No afecta tu nota: es para practicar. Las respuestas cambian de lugar en cada intento.</p><div id="quizmount"></div></section>`;
  h+=`</div>`;
  return {html:h, mount(root){
    mountWidgets(root); mountLabs(root); mountFigs(root);
    const labs=P.sections.filter(s=>s.lab).map(s=>s.lab);
    $$('.labbody',root).forEach((el,k)=>{ if(labs[k]) lab(el,Object.assign({id:P.id+'-l'+k},labs[k])); });
    if(games.length) mountGames(root,games);
    if(quizOn) quiz($('#quizmount',root),P.quiz,{key:P.id});
    mountChecklists(root);
    const hs=location.hash.replace('#',''); if(hs){ const t=document.getElementById(hs); if(t) setTimeout(()=>t.scrollIntoView(),50); }
  }};
}

/* ============================================================
   Páginas de proyecto: objetivo, ruta por fases, y en cada fase
   instrucciones semanales, un ejemplo y su rúbrica.
   Textos, rúbricas, ejemplos y portadas: src/data/projects.js
   ============================================================ */
const PJ_ICO = {
  ask:'<path d="M18 18a6 6 0 1 1 9 5c-2 1.4-3 2.6-3 5"/><path d="M24 35v.5"/><circle cx="24" cy="24" r="21"/>',
  flag:'<path d="M12 44V6M12 8h24l-5 8 5 8H12"/>',
  box:'<path d="M24 4l18 9v22l-18 9-18-9V13zM6 13l18 9 18-9M24 22v22"/>',
  tool:'<path d="M31 6a11 11 0 0 0-10 15L6 36l6 6 15-15a11 11 0 0 0 15-10l-7 7-8-2-2-8z"/>',
  spark:'<path d="M24 4l5 14 15 6-15 6-5 14-5-14-15-6 15-6z"/>',
  globe:'<circle cx="24" cy="24" r="20"/><path d="M4 24h40M24 4c-12 12-12 28 0 40M24 4c12 12 12 28 0 40"/>',
  check:'<rect x="7" y="7" width="34" height="34" rx="6"/><path d="M15 24l7 7 12-14"/>'
};
const pjIco = n=>`<svg class="pj-ico" viewBox="0 0 48 48" aria-hidden="true">${PJ_ICO[n]}</svg>`;
const pjCover = P=>`<svg class="pj-cover" viewBox="0 0 320 200" role="img" aria-label="${P.coverAlt}"><rect x="22" y="12" width="276" height="176" rx="18" fill="#2e3340"/><rect x="34" y="24" width="252" height="152" rx="8" fill="#fff"/>${P.cover}</svg>`;

const PJ_LVL = ['Excelente','Bueno','En proceso','Inicial'];
const PJ_PTS = [2.5,2,1,0];
const pjPts = f=>f.rubric.length*PJ_PTS[0];
function pjRubric(f){
  if(!f.rubric.length) return '<p class="pj-nopts">Esta fase no tiene punteo: sirve para conocer el reto y organizarte.</p>';
  return `<div class="pj-rt-h"><h3>Rúbrica de esta fase</h3><b>${pjPts(f)} puntos</b></div><table class="pj-rt"><thead><tr><th scope="col">Criterio</th>${PJ_LVL.map(l=>`<th scope="col">${l}</th>`).join('')}</tr></thead><tbody>${f.rubric.map(([nom,...desc])=>`<tr><th scope="row">${nom}<em>${PJ_PTS[0]} pts</em></th>${desc.map((t,i)=>{const u=PJ_PTS[i]===1?'pt':'pts';return `<td data-h="${PJ_LVL[i]} · ${PJ_PTS[i]} ${u}"><b>${PJ_PTS[i]} ${u}</b>${t}</td>`}).join('')}</tr>`).join('')}</tbody></table>`;
}
const pjRango = f=>{const a=f.weeks[0].n,b=f.weeks[f.weeks.length-1].n;return a===b?`Semana ${a}`:`Semanas ${a} a ${b}`};

function projectPage(P,ctx){
  const emb = ctx.mode==='embed', x=P.ficha;
  const card=(ic,t,body,cls)=>`<div class="pj-card${cls?' '+cls:''}">${pjIco(ic)}<h4>${t}</h4>${body}</div>`;
  const total = P.phases.reduce((a,f)=>a+pjPts(f),0);
  let h = `<div class="pj">`;
  if(emb) h += `<div class="pj-head"><h2>${P.title}</h2><p>${P.summary}</p></div>`;
  h += `<nav class="pj-route-nav" aria-label="Partes del proyecto">${P.phases.map((f,i)=>`<button type="button" data-go="f${i+1}"><b>${i+1}</b><span>${f.name}</span><small>${pjRango(f)}</small><em>${pjPts(f)?pjPts(f)+' puntos':'Sin punteo'}</em></button>`).join('')}</nav>`;
  h += `<div class="pband"><h2>Objetivo</h2></div><div class="pj-wide">
    <div class="pj-hero">${pjCover(P)}<div><h3>Objetivo General del Proyecto</h3><p>${P.goal}</p></div></div>
    <div class="pj-question">${pjIco('ask')}<div><h4>Pregunta guía</h4><p>${x.pregunta}</p></div></div>
    <div class="pj-cards">${card('flag','Reto o situación motivadora',`<p>${x.reto}</p>`)}${card('box','Producto final',`<p>${x.producto}</p>`,'main')}${card('spark','Gran idea',`<p>${x.idea}</p>`)}${card('globe','Enfoque IB',`<p>${x.ib}</p>`)}${card('tool','Herramientas y plataformas',`<p>${x.herramientas}</p>`,'wide')}${card('check','Evaluación',`<p>${x.evaluacion}</p><ul class="pj-pts">${P.phases.filter(pjPts).map(f=>`<li>${f.name}<b>${pjPts(f)} pts</b></li>`).join('')}<li class="sum">Total<b>${total} pts</b></li></ul>`,'wide')}</div></div>`;
  P.phases.forEach((f,k)=>{
    h += `<div class="pband" id="f${k+1}"><h2>FASE ${['I','II','III','IV'][k]}: ${f.name}</h2></div><div class="pj-wide">
      <p class="pj-goal"><b>Objetivo:</b> ${f.goal}</p>
      <h3 class="pj-sub">Instrucciones y evidencias</h3>
      <ol class="pj-weeks">${f.weeks.map(w=>`<li><div class="pj-wn"><small>Semana</small><b>${w.n}</b></div><div><h4>${w.tarea}</h4><small class="pj-grado">Semana ${w.grado} del grado</small><p>${w.body}</p><p class="pj-evid">${pjIco('check')}<span><b>Evidencia:</b> ${w.evid}</span></p></div></li>`).join('')}</ol>
      ${PJX.exampleBlock(f.ex)}
      ${pjRubric(f)}</div>`;
  });
  h += `<div class="pband"><h2>GALERÍA DE EVIDENCIAS</h2></div><div class="pcol">${emb?'<p class="pj-galnote">Las fotos de este proyecto están en el menú <b>Proyectos</b>, en «Galería de Evidencias».</p>':`<a class="gbtn" href="${ctx.href(P.gallery)}">Ir a la Galería</a>`}</div></div>`;
  return {html:h,mount(root){
    $$('[data-go]',root).forEach(b=>b.addEventListener('click',()=>{
      const t=root.querySelector('#'+b.dataset.go);
      if(t) window.scrollTo({top:t.getBoundingClientRect().top+window.scrollY-(document.body.classList.contains('embed')?0:68),behavior:'smooth'});
    }));
    PJX.mountExamples(root);
  }};
}

function projectsPage(P,ctx){
  return {html:`<div class="pj-list">${P.projects.map((p,i)=>`<a class="pj-item" href="${ctx.href(p.id)}">${pjCover(p)}<span class="pj-num">${p.n}</span><div><small>${ORD[i]} unidad</small><h3>${p.title}</h3><p>${p.ask}</p><span class="pj-go">Entrar al proyecto</span></div></a>`).join('')}</div>`,mount(){}};
}


function galleryPage(P,ctx){
  const tiles = [1,2,3,4,5,6].map(k=>`<div class="gt">Espacio para evidencia ${k}</div>`).join('');
  return {html:`<div class="gal"><p class="j">Fotografías y capturas del trabajo realizado por los estudiantes durante el proyecto.</p><div class="gg">${tiles}</div><a class="gbtn line" href="${ctx.href(P.project)}">Volver al proyecto</a></div>`,mount(){}};
}

const ORD = ['1ra','2da','3ra'];

function unitPage(P,ctx){
  const rows = P.weeks.map(w=>`<div class="wk"><a class="c" href="${ctx.href(w.id)}" aria-label="Semana ${w.n}">${w.n}</a><div class="wk-r"><div class="wh" role="button" tabindex="0"><h2>Semana ${w.n}</h2><span class="chev"></span></div><hr><div class="wb"><p><a href="${ctx.href(w.id)}"><b>${w.title}</b></a></p><p>${w.summary}</p></div></div></div>`).join('');
  return {html:`<div class="wklist">${rows}</div>`,mount(root){
    $$('.wh',root).forEach(wh=>{const wb=wh.parentElement.querySelector('.wb');const tg=()=>{wb.classList.toggle('open');wh.classList.toggle('open')};wh.addEventListener('click',tg);wh.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();tg()}})});
  }};
}

function contentsPage(P,ctx){
  const S=ctx.site;
  return {html:`<div class="circles big">${S.units.map((u,i)=>`<a class="ci" href="${ctx.href(u.id)}"><span class="c">${i+1}</span><span class="lb">${ORD[i]} unidad</span></a>`).join('')}</div>`,mount(){}};
}

const SVG_TELESCOPE = '<svg viewBox="0 0 100 100" fill="none" stroke="#fff" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"><g transform="rotate(-32 50 42)"><rect x="22" y="32" width="56" height="16" rx="3"/><rect x="10" y="29" width="12" height="22" rx="3"/><rect x="78" y="28" width="9" height="24" rx="3"/></g><rect x="44" y="50" width="12" height="9" rx="1"/><path d="M50 59 L40 92 M50 59 L50 92 M50 59 L60 92"/></svg>';
const SVG_STAR = '<svg viewBox="0 0 100 100" fill="none" stroke="#fff" stroke-width="6" stroke-linejoin="round"><polygon points="50,11 61,38 90,38 67,56 76,86 50,68 24,86 33,56 10,38 39,38"/></svg>';
const SVG_PEOPLE = '<svg viewBox="0 0 120 120" fill="none" stroke="#30343f" stroke-width="12" stroke-linejoin="round"><circle cx="78" cy="34" r="18"/><path d="M48 92 V86 a30 30 0 0 1 60 0 V92 Z"/><circle cx="40" cy="62" r="16"/><path d="M12 112 V106 a28 28 0 0 1 56 0 V112 Z"/></svg>';

function homePage(P,ctx){
  return {html:`<section class="welcome"><div class="wh" role="button" tabindex="0"><h2>¡Bienvenidos a nuestro espacio digital educativo!</h2><span class="chev"></span></div><hr><div class="wb"><p>Aquí encontrarás los contenidos de cada semana, las prácticas, los proyectos ABP de cada unidad y actividades para repasar.</p></div></section>
  <section class="vm">
    <div class="vm-i"><div class="c">${SVG_TELESCOPE}</div><h3>Visión</h3><p>Ser una institución educativa líder en el oriente del país, reconocida por formar estudiantes éticos, autónomos, emprendedores y líderes, mediante una propuesta pedagógica innovadora que integra metodologías ágiles, inteligencia emocional, inteligencia artificial, robótica, experimentación e investigación científica.</p></div>
    <div class="vm-i"><div class="c">${SVG_STAR}</div><h3>Misión</h3><p>Brindar una educación de excelencia que forme estudiantes íntegros, autónomos y emprendedores a través de un modelo innovador que integra metodologías ágiles, inteligencia artificial y robótica.</p><p>Como institución líder en innovación metodológica, ofrecemos un enfoque moderno, flexible y efectivo de enseñanza-aprendizaje que prepara a nuestros estudiantes para enfrentar con éxito los retos del mundo actual.</p></div>
  </section>
  <section class="perfil"><h2>Perfil del Estudiante</h2><p>Al terminar el curso de Sistemas e Instalación de Software, el estudiante de 4to Bachillerato en Computación:</p><hr>
    <div class="perfil-g"><div><ul class="sq">
      <li>Identifica los componentes del computador e instala sistemas operativos y programas en equipos reales y en máquinas virtuales.</li>
      <li>Configura una red de área local básica y comparte recursos de forma ordenada y segura.</li>
      <li>Busca información en sitios seguros y diseña páginas web y bases de datos sencillas para comunicar proyectos tecnológicos y de robótica.</li>
    </ul><p class="vals"><b>Valores:</b> seguridad en sí mismos, empatía, liderazgo, trabajo en equipo, conciencia ambiental, conciencia social, creatividad y pensamiento crítico.</p></div><div class="pi">${SVG_PEOPLE}</div></div></section>`,
  mount(root){
    const wh=$('.wh',root), wb=$('.wb',root);
    const tg=()=>{wb.classList.toggle('open');wh.classList.toggle('open')};
    wh.addEventListener('click',tg);
    wh.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();tg()}});
  }};
}

function gamesPage(P,ctx){
  const S=ctx.site;
  const list = S.units.map(u=>`<h3 style="margin-top:18px;color:${u.color}">${u.label} · ${u.name}</h3><div class="chips" style="margin-top:6px">${u.weeks.filter(w=>w.games.length).map(w=>ctx.mode==='site'?`<a class="btn line sm" href="${ctx.href(w.id)}#actividad-interactiva" style="font-family:inherit">S${w.n} · ${w.games.join(' · ')}</a>`:`<span class="btn line sm" style="font-family:inherit">S${w.n} · ${w.games.join(' · ')}</span>`).join('')}</div>`).join('');
  return {html:`<div class="note"><b class="t">Retos extra</b>Estas actividades interactivas no pertenecen a una semana específica: úsalas como calentamiento o repaso antes de un examen.</div>${P.games.map(gameBlock).join('')}${ctx.mode==='site'?`<h2 class="section-title">Actividades interactivas por semana</h2>${list}`:''}`,mount(root){mountGames(root,P.games)}};
}

function glossaryPage(P,ctx){
  return {html:`<input class="search" id="gq" type="search" placeholder="Buscar término (ej. RAM, topología, selector…)" aria-label="Buscar"><div class="gl" id="gl">${P.terms.map(t=>`<div data-k="${(t[0]+' '+t[1]).toLowerCase()}"><b>${t[0]}</b><small>${t[2]}</small>${t[1]}</div>`).join('')}</div><p id="gn" style="display:none;color:var(--muted);text-align:center">No se encontró ese término.</p>`,mount(root){
    const q=$('#gq',root);q.addEventListener('input',()=>{const v=q.value.toLowerCase().trim();let n=0;$$('#gl div',root).forEach(d=>{const s=!v||d.dataset.k.includes(v);d.style.display=s?'':'none';if(s)n++});$('#gn',root).style.display=n?'none':'block'});
  }};
}

const TYPES={contents:contentsPage,week:weekPage,project:projectPage,gallery:galleryPage,projects:projectsPage,unit:unitPage,home:homePage,games:gamesPage,glossary:glossaryPage};

/* ---------------- Marco del sitio ---------------- */
function navHTML(S,ctx,P){
  const on = (id,types)=>(P.id===id||P.parent===id||(types&&types.includes(P.type)))?' on':'';
  const items = [`<div class="item"><a class="top${on('index')}" href="${ctx.href('index')}">Inicio</a></div>`];
  items.push(`<div class="item has"><a class="top${on('contenidos',['contents','unit','week'])}" href="${ctx.href('contenidos')}">Contenidos</a><div class="drop">${S.units.map(u=>`<a class="${P.unitId===u.id||P.id===u.id?'on':''}" href="${ctx.href(u.id)}">${u.label}</a>`).join('')}</div></div>`);
  items.push(`<div class="item has"><a class="top${on('proyectos',['projects','project','gallery'])}" href="${ctx.href('proyectos')}">Proyectos</a><div class="drop">${S.projects.map(p=>`<a class="${P.id===p.id?'on':''}" href="${ctx.href(p.id)}">Proyecto U${p.n}</a><a class="${P.id===p.gallery?'on':''}" href="${ctx.href(p.gallery)}">Galería de Evidencias U${p.n}</a>`).join('')}</div></div>`);
  return items.join('');
}

function pagerHTML(P,ctx){
  if(P.type!=='week') return '';
  const u=ctx.site.units.find(x=>x.id===P.unitId), k=u.weeks.findIndex(w=>w.id===P.id);
  const prev=u.weeks[k-1], next=u.weeks[k+1], nu=ctx.site.units[ctx.site.units.indexOf(u)+1];
  const card=(cls,href,lab,tit)=>`<a class="pg ${cls}" href="${href}"><span class="pg-l">${lab}</span><span class="pg-t">${tit}</span></a>`;
  const L = prev ? card('prev',ctx.href(prev.id),'← Semana anterior',`Semana ${prev.n}: ${prev.title}`)
                 : card('prev',ctx.href(u.id),'← Volver',`${u.label}: todas las semanas`);
  const R = next ? card('next',ctx.href(next.id),'Semana siguiente →',`Semana ${next.n}: ${next.title}`)
         : nu ? card('next end',ctx.href(nu.id),'Siguiente unidad →',`${nu.label}: ${nu.name}`)
              : card('next end',ctx.href('proyectos'),'Continuar →','Proyectos');
  return `<nav class="pgr" aria-label="Cambiar de semana">${L}${R}</nav>`;
}

function heroText(P){
  switch(P.type){
    case 'home': return {h:'Sistemas e Instalación de Software',it:true,tag:'EduTEC'};
    case 'week': return {h:'Semana '+P.n};
    case 'unit': return {h:'Semanas de Trabajo',it:true};
    case 'contents': return {h:'Unidades',it:true};
    case 'projects': return {h:'Unidades',it:true};
    case 'project': return {h:P.title,it:true,tag:P.summary};
    case 'gallery': return {h:P.title,it:true};
    case 'games': return {h:'Actividades interactivas'};
    default: return {h:P.title};
  }
}
let LOGO_SRC=null;
function logoImg(cls,fallback){
  if(!LOGO_SRC) return fallback.includes('remove')?'':'<div class="wordmark">LICEO TEC</div>';
  return `<img class="${cls}" src="${LOGO_SRC}" alt="Liceo TEC" onerror="${fallback}">`;
}
function bandHTML(P,ctx){
  switch(P.type){
    case 'home': return `<section class="band logo-band">${logoImg('band-logo',"this.outerHTML='<div class=&quot;wordmark&quot;>LICEO TEC</div>'")}</section>`;
    case 'week': return `<section class="band"><h2>${P.title}</h2></section>`;
    case 'project': return '';
    case 'gallery': return `<section class="band"><p class="it">Evidencias del proyecto de la unidad ${P.n}</p></section>`;
    case 'unit': return `<section class="band"><p class="it">¡Haz click en los íconos para ingresar a cada sesión de clases!</p></section>`;
    case 'contents': return `<section class="band"><p class="it">¡Haz click en los íconos para ingresar a la unidad correspondiente!</p></section>`;
    case 'projects': return `<section class="band"><p class="it">¡Haz click en los íconos para ingresar a los proyectos!</p></section>`;
    default: return `<section class="band"><h2>${P.title}</h2></section>`;
  }
}

function render(P,site,mode){
  const ctx={site,mode,href:id=>id==='index'?'index.html':id+'.html'};
  LOGO_SRC=site.logo||null;
  const comp=TYPES[P.type](P,ctx);
  const app=document.getElementById('app');
  if(mode==='embed'){
    document.body.classList.add('embed');
    app.innerHTML=`<div class="wrap${P.type==='project'?' full':''}">${comp.html}</div>`;
    comp.mount(app); return;
  }
  const ht=heroText(P);
  document.title = (P.type==='home'?'':P.title+' · ')+site.title;
  app.innerHTML=`<header class="site-header" id="hdr"><div class="in"><button class="burger" aria-label="Menú"><span></span><span></span><span></span></button><a class="brand" href="${ctx.href('index')}">${logoImg('hd-logo',"this.remove()")}<span>${site.shortTitle}</span></a><nav class="nav">${navHTML(site,ctx,P)}</nav></div></header>
  <section class="hero"><div class="in"><h1${ht.it?' class="it"':''}>${ht.h}</h1><span class="bar"></span>${ht.tag?`<p class="tag">${ht.tag}</p>`:''}</div></section>${bandHTML(P,ctx)}
  <main class="wrap${P.type==='unit'?' wide':''}${P.type==='home'?' home':''}${P.type==='project'?' full':''}">${comp.html}</main>
  <footer class="site-footer"><div class="fbs"><a class="fb" href="${ctx.href('index')}">Página Principal</a><a class="fb" href="${ctx.href('contenidos')}">Unidades de Trabajo</a></div></footer>`;
  const hdr=$('#hdr',app), nav=$('.nav',app);
  const sync=()=>hdr.classList.toggle('solid',window.scrollY>40||nav.classList.contains('open'));
  window.addEventListener('scroll',sync,{passive:true});
  $('.burger',app).addEventListener('click',()=>{nav.classList.toggle('open');sync()});
  sync();
  comp.mount(app);
}

window.RST={render};
})();

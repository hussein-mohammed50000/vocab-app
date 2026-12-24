'use strict';
const CEFR = ['A1','A2','B1','B2','C1','C2'];
const CEFR_AR = {A1:'مبتدئ',A2:'أساسي',B1:'متوسط',B2:'متوسط عالي',C1:'متقدم',C2:'إتقان'};
const KEY = 'vocab.v1';
const BANK = () => window.VB || [];
const $ = s => document.querySelector(s);
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const today = () => { const d = new Date(); return d.getFullYear() + '-' + String(d.getMonth()+1).padStart(2,'0') + '-' + String(d.getDate()).padStart(2,'0'); };
const addDays = (n) => { const d = new Date(); d.setDate(d.getDate() + n); return d.getFullYear() + '-' + String(d.getMonth()+1).padStart(2,'0') + '-' + String(d.getDate()).padStart(2,'0'); };
const BOX = [1,2,4,7,15,30];

let S = load();
function load(){ try { const raw = localStorage.getItem(KEY); if (raw) return JSON.parse(raw); } catch(e){} return {lv:'B2', box:{}, day:{}, streak:0, lastDay:''}; }
function save(){ try { localStorage.setItem(KEY, JSON.stringify(S)); } catch(e){} }
const ui = {tab:'home', card:null, queue:[], qi:0, mode:'new', open:null, bankQ:'', bankLv:'all', msg:''};

function wordsForLevel(lv){ const i = CEFR.indexOf(lv); const out = BANK().filter(x => Math.abs(CEFR.indexOf(x.lv) - i) <= 1); return out.length ? out : BANK(); }
function dueList(){ const t = today(); return Object.keys(S.box).filter(k => S.box[k].due <= t).map(k => BANK().find(x => x.w === k)).filter(Boolean); }
function newList(n){
  const pool = wordsForLevel(S.lv).filter(x => !S.box[x.w]);
  return pool.slice(0, n);
}
function markDone(w, ok){
  const b = S.box[w] || {b:0, n:0};
  b.b = ok ? Math.min(5, (b.b||0) + 1) : 0;
  b.due = addDays(BOX[b.b] || 1);
  b.n = (b.n||0) + 1;
  b.last = today();
  S.box[w] = b;
  if (S.lastDay !== today()) { S.lastDay = today(); S.streak = (S.streak||0) + 1; }
  save();
}
function stats(){
  const t = today();
  const all = BANK().length, mine = wordsForLevel(S.lv).length;
  const due = dueList().length;
  const learned = Object.keys(S.box).length;
  return {all, mine, due, learned};
}

// ---------- screens ----------
function vHome(){
  const st = stats(), day = S.day[today()] || {};
  const newDone = (day.newDone||[]).length, newTgt = 10;
  return `<div class="card"><h2>النهاردة</h2><div class="mut">١٠ كلمات جديدة من مستواك + مراجعة اللي مستحق. كل كلمة بمعناها بالمصري وجمل بتتقال في الحياة.</div>
  <div class="stats"><div><b>${st.mine}</b><small>كلمة في مستواك</small></div><div><b>${st.due}</b><small>مستحق للمراجعة</small></div><div><b>${st.learned}</b><small>دخلت في مراجعتك</small></div></div>
  <div class="prog"><div style="width:${Math.min(100, Math.round(newDone*100/newTgt))}%"></div></div>
  <div class="mut">جديد النهاردة: ${newDone} من ${newTgt}</div>
  <button class="btn" data-act="startnew">${newDone ? 'كمّل كلمات النهاردة' : 'ابدأ ١٠ كلمات'}</button>
  <button class="btn sec" data-act="startrev" ${st.due? '' : 'disabled'}>راجع المستحق (${st.due})</button>
  ${st.due ? '' : '<div class="note">مفيش مستحق للمراجعة دلوقتي. المراجعة بترجع لوحدها بعد يوم أو أكتر حسب اللي حفظته.</div>'}</div>
  <div class="card"><h2>البنك</h2><div class="mut">${st.all} كلمة وعبارة، مقسمة على المستويات. تقدر تشوف أي مستوى وتفتح أي كلمة.</div><button class="btn sec" data-act="tab" data-id="bank">افتح البنك</button></div>`;
}
function vCard(){
  const w = ui.card;
  if (!w) return vHome();
  const ex = (w.ex||[]).slice(0,3).map(e => `<div class="ex">${esc(e[0])}${e[1] ? `<div class="exar">${esc(e[1])}</div>` : ''}</div>`).join('');
  const to = (w.to||[]).map(t => `<span>${esc(t)}</span>`).join('');
  return `<div class="card"><div class="wh"><div class="mut">${ui.mode === 'rev' ? 'مراجعة' : 'كلمة جديدة'} · ${ui.qi + 1} من ${ui.queue.length}</div><span class="chip">${esc(w.lv)}</span></div>
  <div class="word">${esc(w.w)}</div>
  <div class="ar">${esc(w.ar)}</div>
  ${w.where ? `<div class="mut">بتتقال فين: ${esc(w.where)}</div>` : ''}
  ${to ? `<div class="chipsx">${to}</div>` : ''}
  ${ex}
  <div class="rec"><button class="btn mic" data-act="rec">🎤 سجّل وقارن</button><button class="btn sec small" data-act="play" data-id="${esc(w.w)}">🔊 اسمعها</button></div>
  <div class="mut" id="recMsg"></div>
  <div class="row2" style="margin-top:14px"><button class="btn" data-act="known">حفظتها ✓</button><button class="btn sec" data-act="again">شوية تاني</button></div></div>`;
}
function vDone(){
  return `<div class="card"><h2>خلصت ${ui.queue.length} ${ui.mode === 'rev' ? 'مراجعة' : 'كلمة'}</h2><div class="mut">اللي حفظته هيرجعلك بعد يوم، وبعدها ٢، ٤، ٧… كل مرة تبعد أكتر.</div>
  <div class="stats"><div><b>${stats().learned}</b><small>في مراجعتك</small></div><div><b>${stats().due}</b><small>مستحق بكرة</small></div><div><b>${S.streak||0}</b><small>يوم ورا بعض</small></div></div>
  <button class="btn" data-act="tab" data-id="home">رجوع للنهاردة</button></div>`;
}
function vBank(){
  const q = ui.bankQ.toLowerCase();
  let list = BANK().filter(x => (ui.bankLv === 'all' || x.lv === ui.bankLv) && (!q || (x.w + ' ' + x.ar).toLowerCase().includes(q)));
  const shown = list.slice(0, 80);
  return `<div class="card"><h2>البنك</h2><div class="mut">${BANK().length} كلمة وعبارة. ${ui.bankLv === 'all' ? '' : 'مستوى ' + ui.bankLv + ' · '}</div>
  <input id="q" placeholder="دور على كلمة أو معنى" value="${esc(ui.bankQ)}">
  <div class="seg">${[['all','الكل']].concat(CEFR.map(l => [l, l])).map(([k,n]) => `<button data-act="blv" data-id="${k}" class="${ui.bankLv === k ? 'on' : ''}">${n}</button>`).join('')}</div>
  <div class="mut">${list.length} نتيجة${list.length > 80 ? ' · بيظهر أول ٨٠' : ''}</div></div>
  ${shown.map(x => `<div class="it" data-act="openw" data-id="${esc(x.w)}"><div class="wh"><b>${esc(x.w)}</b><span class="chip">${esc(x.lv)}</span></div><div class="mut">${esc(x.ar)}</div></div>`).join('')}`;
}
function vOne(){
  const w = BANK().find(x => x.w === ui.open);
  if (!w) return vBank();
  const ex = (w.ex||[]).map(e => `<div class="ex">${esc(e[0])}${e[1] ? `<div class="exar">${esc(e[1])}</div>` : ''}</div>`).join('');
  const inBox = S.box[w.w];
  return `<div class="card"><button class="btn sec small" data-act="tab" data-id="bank">→ البنك</button>
  <div class="word">${esc(w.w)}</div><div class="ar">${esc(w.ar)}</div>
  ${w.where ? `<div class="mut">بتتقال فين: ${esc(w.where)}</div>` : ''}
  ${(w.to||[]).length ? `<div class="chipsx">${(w.to||[]).map(t => `<span>${esc(t)}</span>`).join('')}</div>` : ''}
  ${ex}
  <div class="rec"><button class="btn mic" data-act="rec">🎤 سجّل وقارن</button><button class="btn sec small" data-act="play" data-id="${esc(w.w)}">🔊 اسمعها</button></div>
  <div class="mut" id="recMsg"></div>
  <button class="btn ${inBox ? 'sec' : ''}" data-act="addbox" data-id="${esc(w.w)}">${inBox ? '✓ في مراجعتك' : 'ضيفها لمراجعتي'}</button></div>`;
}
function vSet(){
  const st = stats();
  return `<div class="card"><h2>مستواك</h2><div class="mut">الكلمات اليومية بتتجاب من مستواك واللي جنبه.</div>
  <div class="seg">${CEFR.map(l => `<button data-act="setlv" data-id="${l}" class="${S.lv === l ? 'on' : ''}">${l} · ${CEFR_AR[l]}</button>`).join('')}</div></div>
  <div class="card"><h2>أرقامك</h2><div class="stats"><div><b>${st.learned}</b><small>كلمة في المراجعة</small></div><div><b>${st.due}</b><small>مستحق</small></div><div><b>${S.streak||0}</b><small>يوم ورا بعض</small></div></div></div>
  <div class="card"><h2>الصوت</h2><div class="mut">زرار «اسمعه» بيستخدم صوت المتصفح (من غير مفتاح ومن غير نت). زرار «سجّل» بيسجل صوتك وانت بتقول الكلمة وتسمعه.</div></div>
  <div class="card"><h2>بياناتك</h2><div class="mut">كل حاجة متخزنة على موبايلك. مفيش سيرفر ومفيش حساب.</div><button class="btn sec small" data-act="reset">امسح كل حاجة وابدأ من جديد</button></div>`;
}

// ---------- actions ----------
function render(){
  $('#hdrDate').textContent = today();
  $('#lvChip').textContent = S.lv;
  const map = {home:vHome, card:()=>ui.qi >= ui.queue.length ? vDone() : vCard(), bank:vBank, one:vOne, set:vSet};
  $('#app').innerHTML = (map[ui.tab] || vHome)();
  $('#tabs').innerHTML = [['home','النهاردة'],['bank','البنك'],['set','إعدادات']].map(([k,n]) => `<button data-act="tab" data-id="${k}" class="${ui.tab === k || (ui.tab === 'card' && k === 'home') || (ui.tab === 'one' && k === 'bank') ? 'on' : ''}">${n}</button>`).join('');
}
function go(tab){ ui.tab = tab; render(); window.scrollTo(0,0); }
function startNew(){
  const q = newList(10 - ((S.day[today()]||{}).newDone||[]).length);
  if (!q.length) { ui.msg = 'خلصت كلمات مستواك في البنك. وسّع المستوى أو استنى البنك يكبر.'; go('home'); return; }
  ui.queue = q; ui.qi = 0; ui.mode = 'new'; ui.card = q[0]; go('card');
}
function startRev(){
  const q = dueList().slice(0, 20);
  if (!q.length) return;
  ui.queue = q; ui.qi = 0; ui.mode = 'rev'; ui.card = q[0]; go('card');
}
function nextCard(ok){
  const w = ui.card;
  if (w) {
    markDone(w.w, ok);
    if (ui.mode === 'new') { const d = S.day[today()] || (S.day[today()] = {newDone:[]}); d.newDone = (d.newDone||[]).concat([w.w]); save(); }
  }
  ui.qi++;
  ui.card = ui.queue[ui.qi] || null;
  render(); window.scrollTo(0,0);
}
function say(text){
  try { const u = new SpeechSynthesisUtterance(text); u.lang = 'en-US'; u.rate = .92; speechSynthesis.cancel(); speechSynthesis.speak(u); } catch(e){}
}
let rec = null, chunks = [], audioUrl = null;
async function toggleRec(){
  const msg = document.getElementById('recMsg');
  if (rec) { rec.stop(); return; }
  try {
    const stream = await navigator.mediaDevices.getUserMedia({audio:true});
    chunks = []; rec = new MediaRecorder(stream);
    rec.ondataavailable = e => chunks.push(e.data);
    rec.onstop = () => {
      stream.getTracks().forEach(t => t.stop());
      const blob = new Blob(chunks, {type:'audio/webm'});
      if (audioUrl) URL.revokeObjectURL(audioUrl);
      audioUrl = URL.createObjectURL(blob);
      rec = null;
      const b = document.querySelector('[data-act=rec]'); if (b) { b.classList.remove('on'); b.textContent = '🎤 سجّل تاني'; }
      if (msg) msg.innerHTML = 'سجلت ✓ <button class="btn sec small" data-act="playrec" style="margin-top:8px">▶ اسمع نفسك</button>';
    };
    rec.start();
    const b = document.querySelector('[data-act=rec]'); if (b) { b.classList.add('on'); b.textContent = '⏹ وقف'; }
    if (msg) msg.textContent = 'بسجل… قول الكلمة أو الجملة وبعدين دوس وقف.';
  } catch (e) {
    if (msg) msg.textContent = 'المتصفح مش سامح بالميكروفون. لازم تفتح التطبيق من اللينك (HTTPS) وتوافق على الميكروفون.';
  }
}

document.addEventListener('click', e => {
  const b = e.target.closest('[data-act]'); if (!b) return;
  const a = b.dataset.act, id = b.dataset.id;
  if (a === 'tab') return go(id);
  if (a === 'startnew') return startNew();
  if (a === 'startrev') return startRev();
  if (a === 'known') return nextCard(true);
  if (a === 'again') return nextCard(false);
  if (a === 'play') return say(id);
  if (a === 'rec') return toggleRec();
  if (a === 'playrec') { if (audioUrl) new Audio(audioUrl).play(); return; }
  if (a === 'blv') { ui.bankLv = id; return render(); }
  if (a === 'openw') { ui.open = id; return go('one'); }
  if (a === 'addbox') { markDone(id, true); return render(); }
  if (a === 'setlv') { S.lv = id; save(); return render(); }
  if (a === 'reset') { if (confirm('هتمسح كل حاجة. متأكد؟')) { localStorage.removeItem(KEY); S = load(); go('home'); } return; }
});
document.addEventListener('input', e => {
  if (e.target.id === 'q') { ui.bankQ = e.target.value; const y = window.scrollY; render(); window.scrollTo(0, y); const el = document.getElementById('q'); if (el) { el.focus(); el.setSelectionRange(el.value.length, el.value.length); } }
});
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
render();

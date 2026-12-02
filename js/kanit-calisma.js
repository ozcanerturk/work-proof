/* Kanıt Çalışma — uygulamanın bütün kodu.

   Bir kanıt destesi (JSON) yüklenir; her kanıt bölümlerden, bölümler cümlelerden oluşur.
   Cümlede $...$ satır içi, $$...$$ ayrı satırda formüldür (KaTeX dizer); [[doğru ;; yanlış ;; …
   ## not]] boşluk doldurma sorusudur; " // " cümleyi yarı eşleştirme için ikiye böler.

   Bölümler: yardımcılar · formüller · durum ve kayıt · deste okuma · ilerleme ve aralıklı
   tekrar · çalışma birimleri · ana ekran · kanıt sayfası · tur · boşluk doldurma · sıralama ·
   eşleştirme · ilk harflerle yaz · sıradaki cümle · kâğıda yaz · sonuç · deste yükleme ·
   menü · başlangıç */
(function(){
'use strict';

const KEY = 'kanit-calisma/v1';
const $ = (s, r) => (r || document).querySelector(s);
const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
const view = $('#view'), tools = $('#tools'), toastEl = $('#toast'), fileIn = $('#file');

/* ---------- yardımcılar ---------- */
function esc(s){ return String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])); }
function shuffle(a){ a = a.slice(); for(let i = a.length - 1; i > 0; i--){ const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
function hash(s){ let h = 2166136261; for(let i = 0; i < s.length; i++){ h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
function today(){ const d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }
function pct(v){ return Math.round(v * 100); }
function mmss(s){ return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); }
/* Yerel takvim gününün sıra numarası: iki zaman arasındaki gün farkı saatten bağımsız çıkar. */
function dayNo(ms){ const d = new Date(ms); return Math.round(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 864e5); }
/* Harfin klavyedeki karşılığı: büyük/küçük ve aksan farkı sayılmaz, Türkçe klavyedeki ı ve İ de i'dir. */
function keyOf(c){ c = c.normalize('NFD')[0].toLowerCase(); return c === 'ı' ? 'i' : c; }
let toastT;
function toast(msg){ toastEl.textContent = msg; toastEl.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => toastEl.classList.remove('on'), 3400); }
/* Geri alınamayan işlem için iki basış: ilk basış düğmeyi uyarıya çevirir, ikincisi yapar.
   (confirm() kullanılmıyor: her ortamda açılmıyor.) */
function twoStep(btn, warn, act){
  if(btn.dataset.armed){ act(); return; }
  const old = btn.textContent; btn.dataset.armed = '1'; btn.textContent = warn;
  setTimeout(() => { if(btn.isConnected){ delete btn.dataset.armed; btn.textContent = old; } }, 4000);
}

/* ---------- formüller ---------- */
const texCache = new Map();
function tex(src, display){
  const key = (display ? 'D' : 'I') + src;
  let h = texCache.get(key);
  if(h === undefined){
    if(window.katex){
      try { h = window.katex.renderToString(src, { displayMode: display, throwOnError: false, strict: 'ignore' }); }
      catch(e){ h = '<code>' + esc(src) + '</code>'; }
    } else h = '<code>' + esc(src) + '</code>';
    if(display) h = '<span class="dm">' + h + '</span>';
    texCache.set(key, h);
  }
  return h;
}
const MATH = /\$\$([\s\S]+?)\$\$|\$([^$]+?)\$/g;
function textBit(t){ return esc(t).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>'); }
function richLine(s){
  let h = '', i = 0, m; const re = new RegExp(MATH.source, 'g');
  while((m = re.exec(s))){
    h += textBit(s.slice(i, m.index));
    let mh = m[1] != null ? tex(m[1], true) : tex(m[2], false);
    i = re.lastIndex;
    // Kısa formül ardındaki noktalamayla aynı satırda kalsın. Uzun formül kendi içinde (=, ≤
    // gibi işaretlerden sonra) satır kırabilmeli; onu sarmak dar ekranda sayfayı yana taşırır.
    if(m[1] == null && m[2].length <= 24){ const p = /^[.,;:)!?]+/.exec(s.slice(i)); if(p){ mh = '<span class="nb">' + mh + esc(p[0]) + '</span>'; i += p[0].length; } }
    h += mh;
  }
  return h + textBit(s.slice(i));
}
/* Zengin metin: formül, **kalın**; baştan sona *…* içindeki satır eğik yazılır. */
function rich(s){
  return String(s == null ? '' : s).split('\n').map(line => {
    const m = /^\*([^*][\s\S]*)\*$/.exec(line.trim());
    return m ? '<i>' + richLine(m[1]) + '</i>' : richLine(line);
  }).join('<br>');
}

/* ---------- durum ve kayıt ---------- */
/* S kayıt, D açık deste, T süren tur; pageKey kanıt sayfasının (tur dışındaki) klavye işleyicisi. */
let S, D = null, T = null, pageKey = null, fadeSeed = String(Math.random()).slice(2, 8);
function load(){
  let o = null;
  try { o = JSON.parse(localStorage.getItem(KEY)); } catch(e){ o = null; }
  if(!o || typeof o !== 'object') o = {};
  if(!o.decks || typeof o.decks !== 'object') o.decks = {};
  if(!o.prog || typeof o.prog !== 'object') o.prog = {};
  if(!Array.isArray(o.order)) o.order = Object.keys(o.decks);
  o.order = o.order.filter(id => o.decks[id]);
  Object.keys(o.decks).forEach(id => { if(!o.order.includes(id)) o.order.push(id); });
  o.set = Object.assign({ len: 20, pick: 'studied', kind: 'mixed', fade: 0, theme: '', q: true, veil: true }, o.set || {});
  if(!o.sel || typeof o.sel !== 'object') o.sel = {};
  if(!o.ord || typeof o.ord !== 'object') o.ord = {};
  if(!o.it || typeof o.it !== 'object') o.it = {};
  if(!o.tm || typeof o.tm !== 'object') o.tm = {};
  if(!o.day || typeof o.day !== 'object') o.day = {};
  return o;
}
let saveFailed = false;
function save(){
  try { localStorage.setItem(KEY, JSON.stringify(S)); saveFailed = false; }
  catch(e){ if(!saveFailed) toast('İlerleme kaydedilemedi: tarayıcı bu sayfaya kayıt izni vermiyor ya da yer dolu.'); saveFailed = true; }
}

/* ---------- deste okuma ---------- */
function parseSent(txt, id){
  const toks = [], blanks = []; let split = -1, i = 0, m;
  const re = /\[\[([\s\S]*?)\]\]|\s*\/\/\s*/g;
  while((m = re.exec(txt))){
    if(m.index > i) toks.push(txt.slice(i, m.index));
    if(m[1] != null){
      let body = m[1], note = '';
      const h = body.indexOf('##');
      if(h >= 0){ note = body.slice(h + 2).trim(); body = body.slice(0, h); }
      const opts = body.split(';;').map(x => x.trim()).filter(Boolean);
      if(opts.length){
        const b = { bi: blanks.length, ans: opts[0], d: opts.slice(1), note, id: id + '.b' + blanks.length };
        blanks.push(b); toks.push(b);
      }
    } else if(split < 0){ split = toks.length; toks.push({ split: true }); }
    else toks.push(' ');
    i = re.lastIndex;
  }
  if(i < txt.length) toks.push(txt.slice(i));
  // Yalnızca tek seçenekli ya da hiç yanlış seçeneği olmayan boşluk soru olamaz: düz metin kalır.
  blanks.forEach(b => { b.ok = b.d.length > 0; });
  return { id, toks, blanks: blanks.filter(b => b.ok), split };
}
function parseDeck(j){
  if(!j || typeof j !== 'object' || j.format !== 'kanit-destesi' || !Array.isArray(j.proofs)) return null;
  const d = { id: String(j.id || 'deste'), name: String(j.name || 'Kanıtlar'), how: String(j.how || ''),
    exam: j.exam && j.exam.at && Date.parse(j.exam.at) ? j.exam : null, proofs: [], skipped: 0 };
  const ids = new Set();
  j.proofs.forEach((p, k) => {
    if(!p || typeof p !== 'object'){ d.skipped++; return; }
    let id = String(p.id || ('K' + (k + 1))).trim();
    while(ids.has(id)) id += '-2';
    ids.add(id);
    const parts = [];
    (Array.isArray(p.parts) ? p.parts : []).forEach((pt, pi) => {
      if(!pt || !Array.isArray(pt.s)) return;
      const s = [];
      pt.s.forEach((t, si) => { if(typeof t === 'string' && t.trim()) s.push(parseSent(t, id + '.' + pi + '.' + si)); });
      if(s.length) parts.push({ pi, id: id + '.' + pi, label: String(pt.label || ''), sk: String(pt.sk || ''), s });
    });
    if(!parts.length){ d.skipped++; return; }
    const proof = { id, title: String(p.title || id), stars: +p.stars || 0, extra: !!p.extra, group: String(p.group || ''), why: String(p.why || ''),
      src: String(p.src || ''), q: String(p.q || ''), sk: String(p.sk || ''), parts, sents: [], blanks: [],
      rank: Number.isFinite(+p.rank) && p.rank !== '' && p.rank != null ? +p.rank : 1000 + k };
    parts.forEach(pt => pt.s.forEach(x => {
      x.part = pt; x.p = proof; proof.sents.push(x);
      x.blanks.forEach(b => { b.x = x; proof.blanks.push(b); });
    }));
    proof.items = itemsOf(proof);
    d.proofs.push(proof);
  });
  d.proofs.sort((a, b) => a.rank - b.rank);
  let n = 0;
  d.proofs.forEach((p, i) => { p.idx = i; p.no = p.extra ? 0 : ++n; p.sents.forEach((x, k) => { x.k = k; }); });
  d.main = n;
  return d.proofs.length ? d : null;
}
/* Maddeler: başlığı "(a)", "(b) (⇐)", "(c)(i)" … ile başlayan bölüm yeni bir madde açar; ardından
   gelen başlıksız ya da başka başlıklı bölümler ("Lemma.", "(ii)") o maddeye katılır. (a)'dan önceki
   bölümler ilk maddeye katılır. En az iki madde yoksa kanıt maddelere ayrılmaz. Soru ve iskelet de
   "(a) … (b) …" işaretlerinden bölünür; bölünemezse madde bütün soruyu ve iskeleti gösterir. */
function itemsOf(p){
  const its = []; let head = [];
  p.parts.forEach(pt => {
    const m = /^\(([a-h])\)/.exec(pt.label.trim()), cur = its[its.length - 1];
    if(m && (!cur || cur.key !== m[1])) its.push({ key: m[1], label: '(' + m[1] + ')', parts: head.concat(pt) });
    else if(cur) cur.parts.push(pt);
    else head.push(pt);
    if(its.length) head = [];
  });
  if(its.length < 2) return [];
  const keys = its.map(it => it.key), q = splitMarks(p.q, keys), sk = splitMarks(p.sk, keys);
  its.forEach((it, i) => {
    it.q = q ? (q.pre ? q.pre + '\n' : '') + q.seg[i] : p.q;
    it.sk = sk ? sk.seg[i] : p.sk;
  });
  return its;
}
/* Metni sırasıyla "(a)", "(b)" … işaretlerinden böler. İşaret boşluktan ya da metin başından sonra
   gelmeli, ardından boşluk ya da "(" gelmeli: "S1.4(b):" ve "(a)'nın" gibi göndermeler işaret sayılmaz. */
function splitMarks(txt, keys){
  const at = []; let from = 0;
  for(const k of keys){
    const re = new RegExp('(^|\\s)\\(' + k + '\\)(?=[\\s(])', 'g');
    re.lastIndex = from;
    const m = re.exec(txt);
    if(!m) return null;
    at.push(m.index + m[1].length); from = at[at.length - 1] + 3;
  }
  return { pre: txt.slice(0, at[0]).trim(), seg: keys.map((k, i) => txt.slice(at[i], at[i + 1]).trim()) };
}
/* Maddenin kendi kanıtı gibi davranan görünümü: kimlik, sıra, başlık kanıttan gelir; bölümler,
   cümleler, boşluklar, soru ve iskelet yalnızca o maddenin. Öğe kimlikleri aynı kaldığı için
   maddede çalışmak kanıtın ilerlemesine de sayılır. */
function subProof(p, it){
  const s = Object.create(p), has = pt => it.parts.includes(pt);
  return Object.assign(s, { base: p, item: it, parts: it.parts, q: it.q, sk: it.sk,
    sents: p.sents.filter(x => has(x.part)), blanks: p.blanks.filter(b => has(b.x.part)) });
}
function baseOf(p){ return p.base || p; }
function pname(p){ return p.id + (p.item ? ' ' + p.item.label : ''); }
/* Ana ekranda verilen sıra (deste başına S.ord'da). Kayıtta olmayan kanıtlar, örneğin desteye
   sonradan eklenenler, deste sırasındaki yerlerinde kalır. Numaralar yeni sıraya göre verilir. */
function arrange(d){
  const ord = Array.isArray(S.ord[d.id]) ? S.ord[d.id] : [];
  if(ord.length){
    const pos = new Map(ord.map((id, i) => [id, i]));
    const mine = d.proofs.filter(p => pos.has(p.id)).sort((a, b) => pos.get(a.id) - pos.get(b.id));
    let k = 0;
    d.proofs = d.proofs.map(p => pos.has(p.id) ? mine[k++] : p);
  }
  let n = 0;
  d.proofs.forEach((p, i) => { p.idx = i; p.no = p.extra ? 0 : ++n; });
  d.main = n;
  return d;
}
function useDeck(j){ const d = parseDeck(j); return d ? arrange(d) : null; }

/* Cümlenin HTML'i. o.gap: o boşluk soru olarak boş; o.fill: o boşluk işaretli; from/to: yarım cümle. */
function sentHTML(x, o){
  o = o || {};
  const a = o.from || 0, z = o.to == null ? x.toks.length : o.to;
  let h = '';
  for(let k = a; k < z; k++){
    const t = x.toks[k];
    if(typeof t === 'string') h += richLine(t);
    else if(t.split) h += ' ';
    else if(o.gap === t.bi) h += '<span class="gap">' + (o.gapHTML || '&nbsp;?&nbsp;') + '</span>';
    else if(o.fill === t.bi) h += '<span class="fill">' + richLine(t.ans) + '</span>';
    else h += richLine(t.ans);
  }
  return h.trim();
}
function plain(x){ return x.toks.map(t => typeof t === 'string' ? t : t.split ? ' ' : t.ans).join(''); }
function partHTML(pt, body){
  return '<p>' + (pt.label ? '<span class="pl">' + richLine(pt.label) + '</span> ' : '') + (body || pt.s.map(x => sentHTML(x)).join(' ')) + '</p>';
}
function proofHTML(p, level){
  return p.parts.map(pt => partHTML(pt, pt.s.map(x => level ? fadeHTML(x, level) : sentHTML(x)).join(' '))).join('');
}
/* Kaybolan kelimeler: aynı tohumla seviye arttıkça gizlenenler büyür (öncekiler gizli kalır). */
function fadeHTML(x, level){
  const s = plain(x); let h = '', i = 0, m, n = 0;
  const hid = () => level >= 100 || hash(fadeSeed + '|' + x.id + '|' + (n++)) % 100 < level;
  const words = t => t.split(/(\s+)/).map(w => {
    if(!w || /^\s+$/.test(w)) return w;
    const mm = /^([^\p{L}\p{N}]*)([\p{L}\p{N}][\s\S]*?)?([^\p{L}\p{N}]*)$/u.exec(w);
    if(!mm || !mm[2] || !hid()) return esc(w);
    const core = mm[2];
    return esc(mm[1]) + '<span class="fw h"><span>' + esc(core[0]) + '</span><span class="r">' + esc(core.slice(1)) + '</span></span>' + esc(mm[3]);
  }).join('');
  const re = new RegExp(MATH.source, 'g');
  while((m = re.exec(s))){
    h += words(s.slice(i, m.index));
    const disp = m[1] != null, mh = tex(disp ? m[1] : m[2], disp);
    h += hid() ? '<span class="fm h' + (disp ? ' d' : '') + '">' + mh + '</span>' : mh;
    i = re.lastIndex;
  }
  return h + words(s.slice(i));
}
/* İlk harflerle yazmada cümlenin parçaları: w kelime (k: basılacak harf), m formül, p boşluk ve
   noktalama (hep görünür). Formüle boşluksuz bitişen noktalama ya da ek ("$x$," "$n$-th") formülün
   post alanına girer; kısa formülde ikisi aynı satırda kalır (nb). */
function typeToks(x){
  const s = plain(x), out = []; let i = 0, m;
  const text = t => {
    const last = out[out.length - 1], glue = last && last.t === 'm';
    t.split(/(\s+)/).forEach((w, n) => {
      if(!w) return;
      if(glue && !n){ last.post = esc(w); return; }
      const mm = /^\s+$/.test(w) ? null : /^([^\p{L}\p{N}]*)([\p{L}\p{N}][\s\S]*?)?([^\p{L}\p{N}]*)$/u.exec(w);
      if(!mm || !mm[2]) out.push({ t: 'p', h: esc(w) });
      else out.push({ t: 'w', k: keyOf(mm[2][0]), h: esc(mm[1]) + '<span class="r">' + esc(mm[2]) + '</span>' + esc(mm[3]) });
    });
  };
  const re = new RegExp(MATH.source, 'g');
  while((m = re.exec(s))){
    text(s.slice(i, m.index));
    const disp = m[1] != null;
    out.push({ t: 'm', d: disp, nb: !disp && m[2].length <= 24, post: '', h: tex(disp ? m[1] : m[2], disp) });
    i = re.lastIndex;
  }
  text(s.slice(i));
  return out;
}

/* ---------- ilerleme ve aralıklı tekrar ---------- */
/* Her öğenin kaydı: c doğru, w yanlış, s art arda doğru, t son cevap zamanı.
   Öğe kimlikleri: cümle "S7.1.0" + ".o" (sıralama) / ".h" (yarılar) / ".b0" (boşluk) /
   ".f" (ilk harflerle yaz) / ".n" (sıradaki cümle); bölüm "S7.1" + ".k" (iskelet) / ".r" (kâğıda yaz). */
function prog(){ return S.prog[D.id] || (S.prog[D.id] = {}); }
function rec(id, ok){
  const P = prog(), r = P[id] || (P[id] = { c: 0, w: 0, s: 0 });
  if(ok){ r.c++; r.s++; } else { r.w++; r.s = 0; }
  r.t = Date.now();
  const k = today(), dd = S.day[k] || (S.day[k] = { n: 0, ok: 0 });
  dd.n++; if(ok) dd.ok++;
  save();
}
function lv(id){ const r = prog()[id]; return !r ? 0 : r.s >= 2 ? 1 : r.s === 1 ? .5 : 0; }
/* Aralıklı tekrar: öğe, art arda doğru sayısına göre GAP gün sonra yeniden sorulmalıdır; son cevabı
   yanlışsa hemen. Sınav yakınsa aralık kısalır: sınava kalan günün yarısını geçmez (en az 1 gün). */
const GAP = [0, 1, 3, 7, 14];
function dueDay(r){
  const d0 = dayNo(r.t || 0); let g = GAP[Math.min(r.s, GAP.length - 1)];
  if(g && D.exam){ const left = dayNo(Date.parse(D.exam.at)) - d0; if(left > 0) g = Math.min(g, Math.max(1, Math.floor(left / 2))); }
  return d0 + g;
}
function isDue(r){ return dueDay(r) <= dayNo(Date.now()); }
/* Sıralamada önce: son cevabı yanlış (0) < hiç sorulmamış (1) < bir kez doğru ya da tekrar zamanı
   gelmiş (2) < sağlam ve taze (3). */
function weak(id){ const r = prog()[id]; if(!r) return 1; if(r.s < 1) return 0; return r.s >= 2 && !isDue(r) ? 3 : 2; }
/* Kanıtın kâğıda yazma tekrarı: yazılmış adımların tekrar günlerinin en erkeni; hiç yazılmadıysa null.
   reviewIn: tekrara kalan gün (0: zamanı geldi). */
function reviewDay(p){
  const P = prog(); let d = null;
  p.parts.forEach(pt => { const r = P[pt.id + '.r']; if(r){ const x = dueDay(r); if(d == null || x < d) d = x; } });
  return d;
}
function reviewIn(p){ const d = reviewDay(p); return d == null ? null : Math.max(0, d - dayNo(Date.now())); }
function reviewDue(p){ return reviewIn(p) === 0; }
function reviewText(p){ const n = reviewIn(p); return n == null ? '' : !n ? 'Tekrar zamanı geldi' : n === 1 ? 'Tekrar: yarın' : 'Tekrar: ' + n + ' gün sonra'; }
const skParts = p => p.parts.filter(pt => pt.sk);
const KINDS = {
  order: p => p.sents.map(x => x.id + '.o'),
  cloze: p => p.blanks.map(b => b.id),
  half: p => { const xs = p.sents.filter(x => x.split >= 0); return xs.length >= 2 ? xs.map(x => x.id + '.h') : []; },
  sk: p => { const pts = skParts(p); return pts.length >= 3 ? pts.map(pt => pt.id + '.k') : []; },
  type: p => p.sents.map(x => x.id + '.f'),
  next: p => p.sents.map(x => x.id + '.n'),
  recall: p => p.parts.map(pt => pt.id + '.r'),
};
/* Çalışma yolu: tanıma (sırala, boşluk, eşleştirme) → ipuçlu hatırlama (ilk harfler, sıradaki cümle)
   → serbest hatırlama (kâğıda yaz). */
const PATH = ['order', 'cloze', 'half', 'sk', 'type', 'next', 'recall'];
const KN = { order: 'Sırala', cloze: 'Boşluk doldur', half: 'Yarıları eşleştir', sk: 'İskeletle eşleştir', type: 'İlk harflerle yaz',
  next: 'Sıradaki cümle', recall: 'Kâğıda yaz', mixed: 'Karışık tekrar' };
const KD = { order: 'Cümleleri doğru sıraya diz', cloze: 'Kritik ifadeyi seçeneklerden bul', half: 'Cümlenin başını sonuyla birleştir',
  sk: 'Türkçe iskeleti İngilizce adımlarla eşle', type: 'Her kelimenin ilk harfine basarak kanıtı yaz',
  next: 'Önceki cümleye bakıp sıradakini hatırla', recall: 'Soruyu görüp kâğıda yaz, adım adım karşılaştır' };
/* Cümle sırasıyla ilerleyen birimlerde öğe kimliğinin eki. */
const SUF = { order: '.o', type: '.f', next: '.n' };
function kindScore(p, kind){ const ids = KINDS[kind](p); return ids.length ? ids.reduce((s, id) => s + lv(id), 0) / ids.length : null; }
function proofScore(p){ let n = 0, s = 0; PATH.forEach(k => KINDS[k](p).forEach(id => { n++; s += lv(id); })); return n ? s / n : 0; }
function touched(p){ const P = prog(); return PATH.some(k => KINDS[k](p).some(id => P[id])); }

/* ---------- çalışma birimleri ---------- */
/* Sıralama tahtası en çok 9 cümle; bölüm sınırında kesilir. Sondaki küçük parça öncekine katılır. */
function orderBoards(p){
  const out = []; let cur = [];
  p.parts.forEach(pt => {
    if(cur.length && cur.length + pt.s.length > 9){ out.push(cur); cur = []; }
    if(pt.s.length > 9){ for(let k = 0; k < pt.s.length; k += 7) out.push(pt.s.slice(k, k + 7)); return; }
    cur = cur.concat(pt.s);
  });
  if(cur.length) out.push(cur);
  if(out.length > 1 && out[out.length - 1].length < 3 && out[out.length - 2].length + out[out.length - 1].length <= 11){
    const last = out.pop(); out[out.length - 1] = out[out.length - 1].concat(last);
  }
  return out;
}
/* Eşit boylu gruplar (en çok size+1). */
function chunkEven(a, size){
  if(a.length <= size + 1) return a.length ? [a] : [];
  const n = Math.round(a.length / size), out = []; let k = 0;
  for(let i = 0; i < n; i++){ const m = Math.round((a.length - k) / (n - i)); out.push(a.slice(k, k + m)); k += m; }
  return out;
}
/* Yazma tahtası en çok 4 cümle; bölüm sınırında kesilir, uzun bölüm eşit parçalara ayrılır. */
function typeBoards(p){
  const out = []; let cur = [];
  p.parts.forEach(pt => {
    if(cur.length && cur.length + pt.s.length > 4){ out.push(cur); cur = []; }
    if(pt.s.length > 4){ chunkEven(pt.s, 3).forEach(c => out.push(c)); return; }
    cur = cur.concat(pt.s);
  });
  if(cur.length) out.push(cur);
  return out;
}
/* Kanıtın yalnızca verilen bölümlerini taşıyan görünümü (eksik adımları çalıştırmak için). */
function sliceProof(p, parts){
  const has = pt => parts.includes(pt);
  return Object.assign(Object.create(p), { parts, sents: p.sents.filter(x => has(x.part)), blanks: p.blanks.filter(b => has(b.x.part)) });
}
function partLead(pt){ return sentHTML(pt.s[0]) + (pt.s.length > 1 ? ' …' : ''); }
function unitsFor(p, kind){
  if(kind === 'order') return orderBoards(p).map((xs, i, all) => ({ type: 'order', p, xs, n: i + 1, of: all.length }));
  if(kind === 'type') return typeBoards(p).map((xs, i, all) => ({ type: 'type', p, xs, n: i + 1, of: all.length }));
  if(kind === 'next') return orderBoards(p).map((xs, i, all) => ({ type: 'next', p, xs, n: i + 1, of: all.length }));
  if(kind === 'cloze') return p.blanks.map(b => ({ type: 'cloze', p, b }));
  if(kind === 'half'){
    if(!KINDS.half(p).length) return [];
    return chunkEven(p.sents.filter(x => x.split >= 0), 4).map((xs, i, all) => ({ type: 'match', kind: 'half', p, n: i + 1, of: all.length,
      pairs: xs.map(x => ({ id: x.id + '.h', l: sentHTML(x, { to: x.split }), r: sentHTML(x, { from: x.split + 1 }), x })) }));
  }
  if(kind === 'sk'){
    if(!KINDS.sk(p).length) return [];
    return [{ type: 'match', kind: 'sk', p, n: 1, of: 1, pairs: skParts(p).map(pt => ({ id: pt.id + '.k', l: rich(pt.sk), r: partLead(pt), pt })) }];
  }
  if(kind === 'recall') return [{ type: 'recall', p }];
  return [];
}
function ukind(u){ return u.type === 'match' ? u.kind : u.type; }
function unitIds(u){
  if(u.type === 'cloze') return [u.b.id];
  if(SUF[u.type]) return u.xs.map(x => x.id + SUF[u.type]);
  if(u.type === 'match') return u.pairs.map(q => q.id);
  return u.p.parts.map(pt => pt.id + '.r');
}
function unitWeak(u){ const w = unitIds(u).map(weak); return Math.min.apply(null, w) + w.reduce((s, v) => s + v, 0) / w.length / 10; }
/* Karışık tekrar: boşluk soruları ile tahtalar (sıralama, yarılar) ayrı havuzdan; tahtalar turun
   yaklaşık üçte birini geçmez. Yanıldıkların, sonra hiç çözmediklerin önce gelir. */
function mixedUnits(ps, len){
  const pick = (us, n) => us.map(u => ({ u, w: unitWeak(u), r: Math.random() })).sort((a, b) => a.w - b.w || a.r - b.r).slice(0, n).map(o => o.u);
  let cl = [], bd = [];
  ps.forEach(p => { cl = cl.concat(unitsFor(p, 'cloze')); bd = bd.concat(unitsFor(p, 'half'), unitsFor(p, 'order')); });
  if(!len) return shuffle(cl.concat(bd));
  let nb = Math.min(bd.length, Math.round(len / 3)), nc = Math.min(cl.length, len - nb);
  nb = Math.min(bd.length, len - nc);
  return shuffle(pick(cl, nc).concat(pick(bd, nb)));
}
/* Seçilen kanıtlardan tur. Karışıkta zayıflar önce, sıra karışık. Tek bir şekilde kanıt sırasıyla
   gider; tur kısaysa en zayıf birimler alınır, yine kanıt sırasıyla. Kâğıda yaz sınav gibi karışık sırada. */
function buildUnits(ps, kind, len){
  if(kind === 'mixed') return mixedUnits(ps, len);
  let us = [];
  ps.forEach(p => { us = us.concat(unitsFor(p, kind)); });
  if(len && us.length > len){
    const keep = new Set(us.map((u, i) => ({ i, w: unitWeak(u), r: Math.random() })).sort((a, b) => a.w - b.w || a.r - b.r).slice(0, len).map(o => o.i));
    us = us.filter((u, i) => keep.has(i));
  }
  return kind === 'recall' ? shuffle(us) : us;
}
/* Çalışma seçimi: ana ekranda işaretlenen kanıtlar; her deste için ayrı saklanır. */
function selIds(){ const a = S.sel[D.id]; return Array.isArray(a) ? a.filter(id => D.proofs.some(p => p.id === id)) : []; }
function setSel(id, on){
  const s = new Set(selIds());
  if(on) s.add(id); else s.delete(id);
  S.sel[D.id] = D.proofs.filter(p => s.has(p.id)).map(p => p.id);
  if(on) S.set.pick = 'sel';
  save();
}
function pickProofs(k){
  const main = D.proofs.filter(p => !p.extra);
  if(k === 'sel'){ const s = selIds(); return D.proofs.filter(p => s.includes(p.id)); }
  if(k === 'due') return dueProofs();
  if(k === 'top4') return main.slice(0, 4);
  if(k === 'top8') return main.slice(0, 8);
  if(k === 'all') return D.proofs.slice();
  return D.proofs.filter(touched);
}
/* Kâğıda yazma tekrarı gelen kanıtlar; en çok geciken önce. */
function dueProofs(){ return D.proofs.filter(reviewDue).sort((a, b) => reviewDay(a) - reviewDay(b)); }
/* Kâğıda yazda eksik çıkan adımlar için ilk harflerle yazma birimleri. Birimler asıl kanıta bağlanır
   ki önceki cümle ve "kanıta dön" doğru çalışsın. */
function drillUnits(bad){
  const by = new Map(); let us = [];
  bad.forEach(r => { if(r.pt){ if(!by.has(r.p)) by.set(r.p, []); by.get(r.p).push(r.pt); } });
  by.forEach((pts, p) => { us = us.concat(unitsFor(sliceProof(p, p.parts.filter(pt => pts.includes(pt))), 'type').map(u => Object.assign(u, { p }))); });
  return us;
}

/* ---------- ana ekran ---------- */
let clockT = null;
function examHTML(){
  if(!D.exam) return '';
  const ms = Date.parse(D.exam.at) - Date.now(), txt = esc(D.exam.text || D.exam.at);
  if(ms <= 0) return '<p class="exam"><span>Sınav: ' + txt + '</span></p>';
  const h = Math.floor(ms / 3600000), m = Math.floor(ms % 3600000 / 60000);
  const left = h >= 48 ? Math.floor(h / 24) + ' gün' : (h ? h + ' sa ' : '') + m + ' dk';
  return '<p class="exam"><b>Sınava ' + left + '</b><span>' + txt + '</span></p>';
}
/* Önce ana kanıtlar, sonra ekler kendi gruplarıyla (sırada ilk göründükleri yerde). */
function groupsOf(ps){
  const gs = [];
  ps.forEach(p => {
    const name = p.extra ? (p.group || 'Ekler') : '';
    let g = gs.find(x => x.name === name);
    if(!g) gs.push(g = { name, items: [] });
    g.items.push(p);
  });
  return gs;
}
/* Sıra düzenleme: kanıtlar kendi grupları içinde taşınır; her taşıma hemen kaydedilir. */
let ordering = false;
function setOrder(ids){
  if(ids) S.ord[D.id] = ids; else delete S.ord[D.id];
  save(); D = useDeck(S.decks[D.id]);
}
/* Taşımadan sonra listeyi yeniden çizer; kaydırma yerinde kalır, taşınan satır kısa süre vurgulanır,
   ↑ ↓ ile taşındıysa odak aynı düğmede kalır (art arda basılabilsin). */
function afterMove(id, dir){
  const ids = $$('.plist .prow', view).map(r => r.dataset.p);
  if(ids.join('\n') !== D.proofs.map(p => p.id).join('\n')) setOrder(ids);
  renderHome(true);
  const r = $('.prow[data-p="' + CSS.escape(id) + '"]', view);
  if(!r) return;
  r.classList.add('moved');
  if(dir){ const b = $('.mvb[data-d="' + dir + '"]', r), o = $('.mvb[data-d="' + -dir + '"]', r); (b.disabled ? o : b).focus({ preventScroll: true }); }
}
/* Tutamaçtan sürükleme (fare ve dokunmatik). Satır, imleç komşu satırın ortasını geçince yer
   değiştirir; imleç ekranın kenarına yaklaşınca sayfa kayar. Bırakınca sıra kaydedilir. */
function dragOrder(list){
  list.addEventListener('pointerdown', e => {
    const g = e.target.closest('.grip');
    if(!g || e.button > 0) return;
    e.preventDefault();
    const row = g.closest('.prow'), pid = e.pointerId;
    let y = e.clientY, raf = 0;
    try { g.setPointerCapture(pid); } catch(err){}
    row.classList.add('drag');
    // Sürüklenen satır DOM'da yerinden oynamaz (oynarsa işaretçi yakalaması düşer); komşular yer değiştirir.
    const place = () => {
      let s;
      while((s = row.previousElementSibling) && y < s.getBoundingClientRect().top + s.offsetHeight / 2) list.insertBefore(s, row.nextElementSibling);
      while((s = row.nextElementSibling) && y > s.getBoundingClientRect().top + s.offsetHeight / 2) list.insertBefore(s, row);
    };
    const tick = () => {
      const edge = 70, v = y < edge ? y - edge : y > innerHeight - edge ? y - innerHeight + edge : 0;
      if(v){ window.scrollBy(0, Math.max(-18, Math.min(18, v / 4))); place(); }
      raf = requestAnimationFrame(tick);
    };
    const move = ev => { if(ev.pointerId === pid){ y = ev.clientY; place(); } };
    const end = ev => {
      if(ev.pointerId !== pid) return;
      cancelAnimationFrame(raf);
      window.removeEventListener('pointermove', move); window.removeEventListener('pointerup', end); window.removeEventListener('pointercancel', end);
      row.classList.remove('drag');
      afterMove(row.dataset.p, 0);
    };
    window.addEventListener('pointermove', move); window.addEventListener('pointerup', end); window.addEventListener('pointercancel', end);
    raf = requestAnimationFrame(tick);
  });
}
/* keep: kaydırma yerinde kalsın (sıra düzenlerken). Tıklama işleyicisinden gelen olay nesnesi sayılmaz. */
function renderHome(keep){
  T = null; pageKey = null; clearInterval(clockT);
  if(!D) return renderEmpty();
  const ps = D.proofs, nS = ps.reduce((s, p) => s + p.sents.length, 0), nB = ps.reduce((s, p) => s + p.blanks.length, 0);
  const nextP = ps.find(p => proofScore(p) < .75), sel = new Set(selIds());
  // Satır: solda seçim kutusu, sağda kanıtı açan düğme (kutu düğmenin içinde olamaz).
  const row = p => {
    const sc = proofScore(p), on = sel.has(p.id);
    return '<div class="prow' + (on ? ' on' : '') + '"><label class="psel" title="Çalışma seçimine ekle"><input type="checkbox" data-p="' + esc(p.id) + '"' +
      (on ? ' checked' : '') + ' aria-label="' + esc(p.id) + ' seç"></label><button class="popen" type="button" data-p="' + esc(p.id) + '">' +
      '<span class="pn">' + (p.extra ? 'Ek' : p.no) + '</span>' +
      '<span class="pm"><span class="pt"><span class="id">' + esc(p.id) + '</span> ' + richLine(p.title) +
      (p === nextP ? '<span class="nextchip">sıradaki</span>' : '') + (reviewDue(p) ? '<span class="duechip">tekrar zamanı</span>' : '') + '</span>' +
      (p.why ? '<span class="pw">' + richLine(p.why) + '</span>' : '') + '</span>' +
      '<span class="pp"><span>%' + pct(sc) + '</span><span class="mbar' + (sc >= .999 ? ' full' : '') + '"><i style="width:' + pct(sc) + '%"></i></span></span></button></div>';
  };
  // Sıra düzenlerken: solda tutamaç, sağda ↑ ↓; satır kanıtı açmaz.
  const erow = (p, i, n) => '<div class="prow edit" data-p="' + esc(p.id) + '"><span class="grip" title="Sürükle" aria-hidden="true">⠿</span>' +
    '<div class="popen"><span class="pn">' + (p.extra ? 'Ek' : p.no) + '</span><span class="pm"><span class="pt"><span class="id">' + esc(p.id) + '</span> ' + richLine(p.title) + '</span></span></div>' +
    '<span class="mv"><button class="mvb" type="button" data-d="-1" aria-label="' + esc(p.id) + ' yukarı"' + (i ? '' : ' disabled') + '>↑</button>' +
    '<button class="mvb" type="button" data-d="1" aria-label="' + esc(p.id) + ' aşağı"' + (i < n - 1 ? '' : ' disabled') + '>↓</button></span></div>';
  view.innerHTML = '<section class="wrap">' +
    '<div class="deck"><h1>' + esc(D.name) + '</h1><p class="sum">' + ps.length + ' kanıt · ' + nS + ' cümle · ' + nB + ' boşluk sorusu</p>' +
    '<div id="exam">' + examHTML() + '</div></div>' +
    (D.how ? '<p class="how">' + rich(D.how) + '</p>' : '') +
    '<div class="homegrid"><div><div class="plisth"><h2>Kanıtlar</h2><span class="selbar" id="selbar"></span></div>' +
    groupsOf(ps).map(g => (g.name ? '<p class="psep">' + esc(g.name) + '</p>' : '') + '<div class="plist' + (ordering ? ' ordering' : '') + '">' +
      g.items.map((p, i) => ordering ? erow(p, i, g.items.length) : row(p)).join('') + '</div>').join('') +
    '</div><aside class="setup" id="setup"></aside></div></section>';
  if(ordering){
    $$('.mvb', view).forEach(b => b.onclick = () => {
      const r = b.closest('.prow'), d = +b.dataset.d, s = d < 0 ? r.previousElementSibling : r.nextElementSibling;
      if(!s) return;
      if(d < 0) r.parentNode.insertBefore(r, s); else r.parentNode.insertBefore(s, r);
      afterMove(r.dataset.p, d);
    });
    $$('.plist', view).forEach(dragOrder);
  } else {
    $$('.popen', view).forEach(b => b.onclick = () => renderProof(D.proofs.find(p => p.id === b.dataset.p)));
    $$('.prow input[type=checkbox]', view).forEach(c => c.onchange = () => {
      setSel(c.dataset.p, c.checked);
      c.closest('.prow').classList.toggle('on', c.checked);
      drawSelbar(); drawSetup();
    });
  }
  drawSelbar(); drawSetup();
  if(D.exam) clockT = setInterval(() => { const e = $('#exam'); if(e) e.innerHTML = examHTML(); else clearInterval(clockT); }, 30000);
  if(keep !== true) window.scrollTo(0, 0);
}
function syncChecks(){
  const s = new Set(selIds());
  $$('.prow input[type=checkbox]', view).forEach(c => { c.checked = s.has(c.dataset.p); c.closest('.prow').classList.toggle('on', c.checked); });
  drawSelbar(); drawSetup();
}
function drawSelbar(){
  const el = $('#selbar'); if(!el) return;
  if(ordering){
    // Numara sırası: kimliklere göre (S1.1, S1.2 … S6.2), her grup kendi içinde.
    el.innerHTML = '<span>Tutamaçtan sürükle ya da ↑ ↓ ile taşı</span>' +
      '<button class="link" type="button" id="orddef"' + (S.ord[D.id] ? '' : ' disabled') + '>Deste sırası</button>' +
      '<button class="link" type="button" id="ordnum">Numara sırası</button>' +
      '<button class="btn small" type="button" id="orddone">Bitti</button>';
    $('#orddef').onclick = () => { setOrder(null); renderHome(true); toast('Deste sırasına dönüldü.'); };
    $('#ordnum').onclick = () => {
      const c = new Intl.Collator('tr', { numeric: true });
      setOrder([].concat.apply([], groupsOf(D.proofs).map(g => g.items.map(p => p.id).sort(c.compare))));
      renderHome(true); toast('Kanıtlar numara sırasına dizildi.');
    };
    $('#orddone').onclick = () => { ordering = false; renderHome(true); };
    return;
  }
  const n = selIds().length;
  el.innerHTML = '<span>' + (n ? n + ' seçili' : 'Kutularla seç') + '</span><button class="link" type="button" id="selall">Hepsini seç</button>' +
    (n ? '<button class="link" type="button" id="selnone">Seçimi temizle</button>' : '') +
    '<button class="link" type="button" id="ordedit">Sırayı düzenle</button>';
  $('#selall').onclick = () => { S.sel[D.id] = D.proofs.map(p => p.id); S.set.pick = 'sel'; save(); syncChecks(); };
  if(n) $('#selnone').onclick = () => { S.sel[D.id] = []; save(); syncChecks(); };
  $('#ordedit').onclick = () => { ordering = true; renderHome(true); };
}
/* Seçerek çalış paneli: hangi kanıtlar, hangi çalışma şekli, tur uzunluğu. */
const PICKS = [['sel', 'Seçtiklerim'], ['studied', 'Çalıştıklarım'], ['due', 'Tekrarı gelenler'], ['top4', 'İlk 4'], ['top8', 'İlk 8'], ['all', 'Hepsi']];
const MODES = ['mixed'].concat(PATH);
function curPick(){
  let k = S.set.pick;
  if(k === 'sel' && !selIds().length) k = 'studied';
  if(k === 'due' && !D.proofs.some(reviewDue)) k = 'studied';
  if(k === 'studied' && !D.proofs.some(touched)) k = 'top4';
  return k;
}
function drawSetup(){
  const box = $('#setup'); if(!box) return;
  const due = dueProofs(), cnt = { sel: selIds().length, studied: D.proofs.filter(touched).length, due: due.length };
  const pick = curPick(), ps = pickProofs(pick);
  const avail = k => k === 'mixed' || ps.some(p => KINDS[k](p).length);
  const kind = avail(S.set.kind) && MODES.includes(S.set.kind) ? S.set.kind : 'mixed';
  const dd = S.day[today()];
  // Bugünün tekrarı: kâğıda yazma tekrarı gelen kanıtlar tek basışla, en çok geciken önce.
  box.innerHTML = (due.length ? '<div class="duebox"><h2>Bugünün tekrarı</h2><p><b>' + due.length + '</b> kanıtı yeniden kâğıda yazma zamanı geldi: ' +
      due.map(p => esc(p.id)).join(' · ') + '</p><button class="btn primary" type="button" id="duego">Kâğıda yazarak tekrar et</button></div>' : '') +
    '<h2>Seçerek çalış</h2><p>Soldaki kutularla istediğin kanıtları işaretle ya da hazır bir grup seç; sonra çalışma şeklini seçip başla.</p>' +
    '<h3>Hangi kanıtlar?</h3><div class="chips" id="pick">' + PICKS.map(([k, t]) => {
      const n = cnt[k] || 0, off = k in cnt && !n;
      return '<button class="chip' + (k === pick ? ' on' : '') + '" type="button" data-k="' + k + '"' + (off ? ' disabled' : '') + '>' + t + (n ? ' (' + n + ')' : '') + '</button>';
    }).join('') + '</div>' +
    '<p class="picknote">' + (ps.length ? ps.map(p => esc(p.id)).join(' · ') : 'Bu grupta kanıt yok.') + '</p>' +
    '<h3>Çalışma şekli</h3><div class="chips" id="kind">' + MODES.map(k => '<button class="chip' + (k === kind ? ' on' : '') + '" type="button" data-k="' + k + '"' +
      (avail(k) ? '' : ' disabled') + '>' + (k === 'mixed' ? 'Karışık' : KN[k]) + '</button>').join('') + '</div>' +
    '<p class="picknote">' + (kind === 'mixed' ? 'Boşluk, sıralama ve yarılardan karışık; yanıldıkların, henüz çözmediklerin ve tekrar zamanı gelenler önce gelir.' : KD[kind] + (kind === 'recall' ? '. Kanıtlar karışık sırayla gelir.' : '. Kanıtlar sırayla gelir.')) + '</p>' +
    '<h3>Tur uzunluğu</h3><div class="seg" id="len">' + [[10, '10'], [20, '20'], [40, '40'], [0, 'Hepsi']].map(([k, t]) =>
      '<button type="button" data-k="' + k + '"' + (k === S.set.len ? ' class="on"' : '') + '>' + t + '</button>').join('') + '</div>' +
    '<button class="btn primary big" type="button" id="mix"' + (ps.length ? '' : ' disabled') + '>Başla</button>' +
    '<p class="today">' + (dd ? 'Bugün <b>' + dd.n + '</b> cevap · <b>%' + pct(dd.ok / dd.n) + '</b> doğru' : 'Bugün henüz çalışmadın.') + '</p>';
  $$('#pick .chip', box).forEach(b => b.onclick = () => { S.set.pick = b.dataset.k; save(); drawSetup(); });
  $$('#kind .chip', box).forEach(b => b.onclick = () => { S.set.kind = b.dataset.k; save(); drawSetup(); });
  $$('#len button', box).forEach(b => b.onclick = () => { S.set.len = +b.dataset.k; save(); drawSetup(); });
  if(due.length) $('#duego', box).onclick = () => startSession(due.map(p => unitsFor(p, 'recall')[0]), { kind: 'recall', p: due.length === 1 ? due[0] : null });
  $('#mix', box).onclick = () => {
    const us = buildUnits(ps, kind, S.set.len);
    if(!us.length) return toast('Seçtiğin kanıtlarda bu çalışma şekli için yeterli cümle yok.');
    startSession(us, { kind, p: ps.length === 1 ? ps[0] : null });
  };
}

/* ---------- kanıt sayfası ---------- */
/* Seçili madde her kanıt için saklanır (S.it[deste][kanıt]); '' bütün kanıttır.
   p bir madde görünümüyse o madde açılır. keep: kaydırma yerinde kalsın (madde değiştirirken). */
function itemKey(p){ const m = S.it[D.id]; return m && typeof m[p.id] === 'string' ? m[p.id] : ''; }
function setItemKey(p, key){ const m = S.it[D.id] || (S.it[D.id] = {}); if(key) m[p.id] = key; else delete m[p.id]; save(); }
function renderProof(p, keep){
  T = null; clearInterval(clockT); ordering = false;
  const base = baseOf(p);
  if(p.item) setItemKey(base, p.item.key);
  const it = base.items.find(x => x.key === itemKey(base));
  const whole = base;
  p = it ? subProof(base, it) : base;
  const level = S.set.fade || 0;
  const itb = base.items.length ? '<div class="items"><span>Madde</span><div class="chips" id="items">' +
    [{ key: '', label: 'Bütün kanıt' }].concat(base.items).map(x => {
      const sc = proofScore(x.key ? subProof(base, x) : base);
      return '<button class="chip' + ((it ? it.key : '') === x.key ? ' on' : '') + '" type="button" data-k="' + x.key + '">' + esc(x.label) +
        ' <span class="ipc">%' + pct(sc) + '</span></button>';
    }).join('') + '</div></div>' : '';
  const exb = PATH.filter(k => KINDS[k](p).length).map(k => {
    const sc = kindScore(p, k), rv = k === 'recall' ? reviewText(p) : '';
    return '<button class="exb" type="button" data-k="' + k + '"><b>' + KN[k] + '</b><span>' + KD[k] + '</span>' +
      '<span class="mbar' + (sc >= .999 ? ' full' : '') + '"><i style="width:' + pct(sc) + '%"></i></span><span class="pc">%' + pct(sc) +
      (rv ? ' · <span class="rv' + (reviewDue(p) ? ' due' : '') + '">' + rv + '</span>' : '') + '</span></button>';
  }).join('');
  const prev = D.proofs[p.idx - 1], next = D.proofs[p.idx + 1];
  const y = window.scrollY;
  view.innerHTML = '<section class="wrap">' +
    '<nav class="crumbs"><button class="link" type="button" id="home">← Bütün kanıtlar</button><span>' + (p.extra ? 'Ek' : p.no + ' / ' + D.main) + '</span></nav>' +
    '<header class="phead"><p class="eyebrow"><b>' + esc(p.id) + '</b>' + (p.stars ? '<span class="stars">' + '★'.repeat(p.stars) + '</span>' : '') +
    (p.extra && p.group ? '<span>' + esc(p.group) + '</span>' : '') +
    '<label class="pselp"><input type="checkbox" id="psel"' + (selIds().includes(p.id) ? ' checked' : '') + '> Çalışma seçiminde</label></p>' +
    '<h1>' + richLine(p.title) + '</h1>' + (p.why ? '<p class="why">' + richLine(p.why) + '</p>' : '') +
    (p.src ? '<p class="src">Kaynak: ' + richLine(p.src) + '</p>' : '') + '</header>' +
    itb + '<div class="ex">' + exb + '</div>' +
    '<div class="pbody">' +
    (p.q ? '<div class="qbox en">' + rich(p.q) + '</div>' : '') +
    (p.sk ? '<div class="skbox"><h3>İskelet (ezberle)</h3><div>' + rich(p.sk) + '</div></div>' : '') +
    '<div class="ansbox"><div class="ansh"><h3>Sınavda yaz (English)</h3><div class="fade"><span>Kelimeleri gizle</span><div class="seg" id="fade">' +
    [0, 25, 50, 75, 100].map(v => '<button type="button" data-v="' + v + '"' + (v === level ? ' class="on"' : '') + '>%' + v + '</button>').join('') +
    '</div><button class="link" type="button" id="reseed"' + (level && level < 100 ? '' : ' hidden') + '>Başka kelimeler</button></div></div>' +
    '<div class="ansbody en" id="ansbody">' + proofHTML(p, level) + '</div></div>' +
    '<p class="fadehint" id="fadehint"' + (level ? '' : ' hidden') + '>Gizli kelimeyi ya da formülü önce aklından söyle, sonra üstüne basıp aç. Klavyede → sıradaki gizli yeri açar, ← son açtığını yeniden gizler.</p>' +
    '</div><nav class="pnav">' +
    (prev ? '<button class="btn" type="button" id="prevp">← ' + esc(prev.id) + '</button>' : '<span></span>') +
    (next ? '<button class="btn" type="button" id="nextp">' + esc(next.id) + ' →</button>' : '<span></span>') +
    '</nav></section>';
  $('#home').onclick = renderHome;
  $('#psel').onchange = e => { setSel(p.id, e.target.checked); toast(e.target.checked ? p.id + ' çalışma seçimine eklendi.' : p.id + ' çalışma seçiminden çıkarıldı.'); };
  $$('#items .chip', view).forEach(b => b.onclick = () => { setItemKey(whole, b.dataset.k); renderProof(whole, true); });
  if(prev) $('#prevp').onclick = () => renderProof(prev);
  if(next) $('#nextp').onclick = () => renderProof(next);
  $$('.exb', view).forEach(b => b.onclick = () => startKind(p, b.dataset.k));
  const body = $('#ansbody');
  const refade = () => {
    const v = S.set.fade;
    body.innerHTML = proofHTML(p, v);
    $('#reseed').hidden = !(v && v < 100); $('#fadehint').hidden = !v;
  };
  $$('#fade button', view).forEach(b => b.onclick = () => {
    S.set.fade = +b.dataset.v; save();
    $$('#fade button', view).forEach(x => x.classList.toggle('on', x === b)); refade();
  });
  $('#reseed').onclick = () => { fadeSeed = String(Math.random()).slice(2, 8); refade(); };
  body.addEventListener('click', e => {
    const w = e.target.closest('.fw, .fm');
    if(!w) return;
    if(w.classList.contains('h')){ w.classList.remove('h'); w.classList.add('seen'); }
    else if(w.classList.contains('seen')){ w.classList.add('h'); w.classList.remove('seen'); }
  });
  // Sesli tekrar için: → sıradaki gizli kelimeyi ya da formülü açar, ← son açılanı yeniden gizler.
  pageKey = e => {
    if(e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
    const fwd = e.key === 'ArrowRight', all = $$(fwd ? '.fw.h, .fm.h' : '.seen', body), w = fwd ? all[0] : all[all.length - 1];
    if(!w) return;
    e.preventDefault();
    w.classList.toggle('h', !fwd); w.classList.toggle('seen', fwd);
    w.scrollIntoView({ block: 'nearest' });
  };
  window.scrollTo(0, keep === true ? y : 0);
}
function startKind(p, kind){
  const us = unitsFor(p, kind);
  if(!us.length) return toast((p.item ? 'Bu maddede' : 'Bu kanıtta') + ' bu çalışma için yeterli cümle yok.');
  startSession(us, { kind, p });
}

/* ---------- tur ---------- */
/* T.key: açık birimin klavye işleyicisi. T.pend: birim bitti ama sonucu henüz işlenmedi (ilk harflerle
   yazda formül işaretleri "Devam"a kadar değişebilir); birimden çıkarken çağrılır. */
function startSession(units, meta){
  clearInterval(clockT); ordering = false; pageKey = null;
  T = { units: units.slice(), orig: units.slice(), i: 0, meta, log: [], key: null, pend: null };
  renderUnit();
}
/* Turda kanıtın sorusu üstte durur; "Soru" satırına basınca kapanır. Açık/kapalı tercihi saklanır.
   Kâğıda yaz soruyu zaten kendi gösterir. */
function questionHTML(u){
  if(u.type === 'recall' || !u.p.q) return '';
  return '<details class="squ" id="squ"' + (S.set.q === false ? '' : ' open') + '><summary><b>Soru</b><span class="squt">' + (u.p.item ? esc(u.p.item.label) + ' · ' : '') + richLine(u.p.title) + '</span></summary>' +
    '<div class="qbox en">' + rich(u.p.q) + '</div></details>';
}
function renderUnit(){
  if(T.i >= T.units.length) return renderResult();
  const u = T.units[T.i];
  T.key = null;
  const title = '<b>' + esc(pname(u.p)) + '</b> · ' + (T.meta.kind === 'mixed' ? KN.mixed + ' · ' : '') + KN[ukind(u)] + (u.of > 1 ? ' · ' + u.n + '/' + u.of : '');
  view.innerHTML = '<section class="session"><div class="shead"><span>' + title + '</span><span class="shr"><span>' + (T.i + 1) + ' / ' + T.units.length + '</span>' +
    '<button class="link" type="button" id="quit">Bitir</button></span></div><div class="bar"><i style="width:' + (T.i / T.units.length * 100).toFixed(1) + '%"></i></div>' +
    questionHTML(u) + '<div class="unit" id="unit"></div></section>';
  $('#quit').onclick = () => { if(T.pend) T.pend(); renderResult(); };
  const squ = $('#squ');
  if(squ) squ.addEventListener('toggle', () => { if(S.set.q !== squ.open){ S.set.q = squ.open; save(); } });
  const box = $('#unit');
  ({ cloze: renderCloze, order: renderOrder, match: renderMatch, type: renderType, next: renderNext, recall: renderRecall })[u.type](u, box);
  window.scrollTo(0, 0);
}
/* Birim bitti: sonucu işler, altına "Devam" koyar. */
function finish(u, res, box, html){ commit(u, res); after(box, html, next); }
/* İlk denemelerin sonucunu kaydeder (tekrar sorusu kaydedilmez); yanılınan boşluğu birkaç soru sonraya yeniden koyar. */
function commit(u, res){
  if(!u.again) res.forEach(r => { rec(r.id, r.ok); T.log.push(Object.assign({ kind: ukind(u), p: u.p }, r)); });
  if(u.type === 'cloze' && res.some(r => !r.ok) && (u.again || 0) < 2)
    T.units.splice(Math.min(T.i + 4, T.units.length), 0, Object.assign({}, u, { again: (u.again || 0) + 1 }));
}
/* Geri bildirimi ve "Devam" düğmesini gösterir. go: düğmeye ya da Enter'a basınca; key: öbür tuşlar. */
function after(box, html, go, key){
  const fb = $('#fb', box);
  fb.innerHTML = (html || '') + '<div class="acts"><button class="btn primary" type="button" id="next">' + (T.i + 1 < T.units.length ? 'Devam' : 'Turu bitir') + '</button><span class="keys">Enter</span></div>';
  fb.hidden = false;
  $('#next', box).onclick = go;
  $('#next', box).focus({ preventScroll: true });
  T.key = e => { if(e.key === 'Enter'){ e.preventDefault(); go(); } else if(key) key(e); };
}
function next(){ if(!T) return; if(T.pend) T.pend(); T.i++; renderUnit(); }
function partTag(x){ return x.part.label ? '<span class="ptag">' + richLine(x.part.label) + '</span>' : ''; }

/* ---------- boşluk doldurma ---------- */
function renderCloze(u, box){
  const b = u.b, x = b.x, prev = u.p.sents[u.p.sents.indexOf(x) - 1];
  const opts = shuffle([b.ans].concat(b.d));
  // Son cevabı doğru olan boşlukta seçenekler kapalı gelir: önce hatırlamayı dene, sonra seçenekleri aç.
  let veil = S.set.veil !== false && !u.again && weak(b.id) >= 2;
  box.innerHTML = '<p class="ask">' + (u.again ? '<span class="again">Tekrar</span>' : '') + partTag(x) + 'Boşluğa ne gelir?' +
    (veil ? ' Bunu daha önce bildin: önce cevabı aklından söyle, sonra seçenekleri aç.' : '') + '</p>' +
    (prev ? '<p class="ctx en">' + sentHTML(prev) + '</p>' : '<p class="ctx">' + (u.p.item ? 'Maddenin' : 'Kanıtın') + ' ilk cümlesi.</p>') +
    '<p class="sentence en" id="sent">' + sentHTML(x, { gap: b.bi }) + '</p>' +
    (veil ? '<div class="acts" id="unveil"><button class="btn primary" type="button">Seçenekleri göster</button><span class="keys">Enter</span></div>' : '') +
    '<div class="opts"' + (veil ? ' hidden' : '') + '>' + opts.map((o, i) => '<div class="opt en" role="button" tabindex="0" data-i="' + i + '"><span class="k">' + (i + 1) + '</span><span class="ov">' + richLine(o) + '</span></div>').join('') + '</div>' +
    '<p class="keys" id="ckeys"' + (veil ? ' hidden' : '') + '>1–' + opts.length + ' tuşları seçer.</p><div class="fb" id="fb" hidden></div>';
  let done = false;
  const unveil = () => { veil = false; $('#unveil', box).remove(); $('.opts', box).hidden = false; $('#ckeys', box).hidden = false; };
  if(veil) $('#unveil .btn', box).onclick = unveil;
  const pick = i => {
    if(done || veil) return; done = true;
    const ok = opts[i] === b.ans;
    $$('.opt', box).forEach((el, k) => {
      el.setAttribute('aria-disabled', 'true');
      el.classList.add(opts[k] === b.ans ? 'ok' : k === i ? 'no' : 'dim');
    });
    $('#sent', box).innerHTML = sentHTML(x, { fill: b.bi });
    $('#ckeys', box).remove();
    finish(u, [{ id: b.id, ok, b }], box, '<p class="verdict ' + (ok ? 'ok' : 'no') + '">' + (ok ? 'Doğru.' : 'Doğrusu: ' + richLine(b.ans)) + '</p>' +
      (b.note ? '<p class="note">' + richLine(b.note) + '</p>' : ''));
  };
  $$('.opt', box).forEach(el => {
    el.onclick = () => pick(+el.dataset.i);
    el.onkeydown = e => { if(e.key === 'Enter' || e.key === ' '){ e.preventDefault(); e.stopPropagation(); pick(+el.dataset.i); } };
  });
  T.key = e => {
    const n = +e.key;
    if(veil){ if(e.key === 'Enter'){ e.preventDefault(); unveil(); } }
    else if(n >= 1 && n <= opts.length){ e.preventDefault(); pick(n - 1); }
  };
}

/* ---------- sıralama ---------- */
function renderOrder(u, box){
  const xs = u.xs, before = u.p.sents[u.p.sents.indexOf(xs[0]) - 1];
  let pos = 0;
  const miss = new Map(), res = [];
  box.innerHTML = '<p class="ask">Kanıtın cümlelerine doğru sırayla bas.' + (before ? ' Önceki cümle:' : '') + '</p>' +
    (before ? '<p class="ctx en">' + sentHTML(before) + '</p>' : '') +
    '<div class="built en" id="built"><p class="bempty">' + (before ? 'Buradan devam et.' : (u.p.item ? 'Maddenin' : 'Kanıtın') + ' ilk cümlesiyle başla.') + '</p></div>' +
    '<div class="pool" id="pool">' + shuffle(xs.map((x, k) => k)).map(k => '<div class="tile en" role="button" tabindex="0" data-k="' + k + '"><span class="tn"></span>' + sentHTML(xs[k]) + '</div>').join('') + '</div>' +
    '<p class="keys">Rakam tuşları da seçer. Aynı yerde iki kez yanılırsan doğrusu yeşille gösterilir.</p><div class="fb" id="fb" hidden></div>';
  const pool = $('#pool', box), built = $('#built', box);
  const number = () => $$('.tile', pool).forEach((t, j) => { t.querySelector('.tn').textContent = j + 1; });
  const drawBuilt = () => {
    let h = '', cur = null, buf = [];
    const flush = () => { if(cur) h += partHTML(cur, buf.join(' ')); };
    xs.slice(0, pos).forEach((x, k) => {
      if(x.part !== cur){ flush(); cur = x.part; buf = []; }
      buf.push(k === pos - 1 ? '<span class="new">' + sentHTML(x) + '</span>' : sentHTML(x));
    });
    flush();
    built.innerHTML = h;
  };
  number();
  const tap = tile => {
    if(pos >= xs.length) return;
    const k = +tile.dataset.k;
    if(k === pos){
      res.push({ id: xs[pos].id + '.o', ok: !miss.get(pos), x: xs[pos] });
      pos++; tile.remove(); drawBuilt(); number();
      if(pos === xs.length){
        $('.keys', box).remove();
        const bad = res.filter(r => !r.ok).length;
        finish(u, res, box, '<p class="verdict ' + (bad ? 'no' : 'ok') + '">' + (bad ? bad + ' cümlenin yerinde yanıldın.' : 'Hepsi ilk denemede doğru.') + '</p>');
      }
    } else {
      const n = (miss.get(pos) || 0) + 1; miss.set(pos, n);
      tile.classList.remove('bad'); void tile.offsetWidth; tile.classList.add('bad');
      setTimeout(() => tile.classList.remove('bad'), 700);
      if(n >= 2){ const right = pool.querySelector('.tile[data-k="' + pos + '"]'); if(right) right.classList.add('hint'); }
    }
  };
  pool.addEventListener('click', e => { const t = e.target.closest('.tile'); if(t) tap(t); });
  pool.addEventListener('keydown', e => { if(e.key === 'Enter' || e.key === ' '){ const t = e.target.closest('.tile'); if(t){ e.preventDefault(); e.stopPropagation(); tap(t); } } });
  T.key = e => { const n = +e.key; if(n >= 1 && n <= 9){ const t = $$('.tile', pool)[n - 1]; if(t){ e.preventDefault(); tap(t); } } };
}

/* ---------- eşleştirme ---------- */
function renderMatch(u, box){
  const pairs = u.pairs, right = shuffle(pairs.map((q, i) => i));
  const wrong = new Set(); let sel = null, left = pairs.length;
  box.innerHTML = '<p class="ask">' + (u.kind === 'half' ? 'Cümlenin başını sonuyla eşleştir: önce bir taşa, sonra karşısındakine bas.' : 'İskeletin her parçasını kanıttaki adımıyla eşleştir.') + '</p>' +
    '<div class="board ' + u.kind + '"><div class="col">' +
    pairs.map((q, i) => '<div class="tile' + (u.kind === 'half' ? ' en' : '') + '" role="button" tabindex="0" data-s="l" data-i="' + i + '">' + q.l + '</div>').join('') +
    '</div><div class="col">' + right.map(i => '<div class="tile en" role="button" tabindex="0" data-s="r" data-i="' + i + '">' + pairs[i].r + '</div>').join('') +
    '</div></div><div class="fb" id="fb" hidden></div>';
  const tap = t => {
    if(t.classList.contains('done')) return;
    if(!sel || sel.dataset.s === t.dataset.s){ if(sel) sel.classList.remove('sel'); sel = t === sel ? null : t; if(sel) sel.classList.add('sel'); return; }
    const a = sel, i = +a.dataset.i, j = +t.dataset.i;
    a.classList.remove('sel'); sel = null;
    if(i === j){
      a.classList.add('done'); t.classList.add('done'); a.setAttribute('aria-disabled', 'true'); t.setAttribute('aria-disabled', 'true');
      if(--left === 0){
        const res = pairs.map((q, k) => Object.assign({ id: q.id, ok: !wrong.has(k) }, q.x ? { x: q.x } : { pt: q.pt }));
        const bad = res.filter(r => !r.ok).length;
        finish(u, res, box, '<p class="verdict ' + (bad ? 'no' : 'ok') + '">' + (bad ? bad + ' eşleşmede yanıldın.' : 'Hepsi ilk denemede doğru.') + '</p>');
      }
    } else {
      wrong.add(i); wrong.add(j);
      [a, t].forEach(el => { el.classList.remove('bad'); void el.offsetWidth; el.classList.add('bad'); setTimeout(() => el.classList.remove('bad'), 700); });
    }
  };
  const board = $('.board', box);
  board.addEventListener('click', e => { const t = e.target.closest('.tile'); if(t) tap(t); });
  board.addEventListener('keydown', e => { if(e.key === 'Enter' || e.key === ' '){ const t = e.target.closest('.tile'); if(t){ e.preventDefault(); e.stopPropagation(); tap(t); } } });
}

/* ---------- ilk harflerle yaz ---------- */
/* Metin gizli gelir; her kelimenin ilk harfine basılır, doğruysa kelime açılır. Aynı kelimede iki
   yanlış harften sonra ya da Enter ile kelime kırmızı açılır ve cümle yanlış sayılır. Formül harfle
   yazılamaz: akıldan söylenir, Boşluk ya da Enter ile açılır; bilinemediyse Backspace ile ya da
   üstüne basarak işaretlenir. İşaretler "Devam"a kadar değişebildiği için sonuç o zaman işlenir. */
function renderType(u, box){
  const xs = u.xs, before = u.p.sents[u.p.sents.indexOf(xs[0]) - 1], toks = [];
  let h = '', part = null, buf = [];
  const flush = () => { if(part) h += partHTML(part, buf.join(' ')); };
  xs.forEach((x, si) => {
    if(x.part !== part){ flush(); part = x.part; buf = []; }
    buf.push(typeToks(x).map(t => {
      if(t.t === 'p') return t.h;
      t.si = si; t.miss = 0; toks.push(t);
      const el = '<span class="' + (t.t === 'w' ? 'tw' : 'fm' + (t.d ? ' d' : '')) + ' h" data-j="' + (toks.length - 1) + '">' + t.h + '</span>';
      return !t.post ? el : t.nb ? '<span class="nb">' + el + t.post + '</span>' : el + t.post;
    }).join(''));
  });
  flush();
  box.innerHTML = '<p class="ask">Her kelimenin <b>ilk harfine</b> bas; doğruysa kelime açılır. Formüle gelince aklından söyle, Boşluk tuşuyla aç.' + (before ? ' Önceki cümle:' : '') + '</p>' +
    (before ? '<p class="ctx en">' + sentHTML(before) + '</p>' : '') +
    '<div class="built typed en" id="typed">' + h + '</div>' +
    '<div class="typebar" id="typebar"><input class="tin" id="tin" type="text" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" placeholder="Buraya yaz" aria-label="Kelimelerin ilk harflerini buraya yaz">' +
    '<button class="btn" type="button" id="tshow">Kelimeyi göster</button></div>' +
    '<p class="keys">Enter takıldığın kelimeyi gösterir (yanlış sayılır); aynı kelimede iki yanlış harften sonra kelime kendiliğinden açılır. Bilemediğin formülü açtıktan sonra Backspace ile ya da üstüne basarak işaretle.</p>' +
    '<div class="fb" id="fb" hidden></div>';
  const els = $$('[data-j]', box), tin = $('#tin', box), showB = $('#tshow', box);
  let pos = 0, ended = false;
  const point = () => {
    els[pos].classList.add('cur'); els[pos].scrollIntoView({ block: 'nearest' });
    showB.textContent = toks[pos].t === 'm' ? 'Formülü aç' : 'Kelimeyi göster';
  };
  const nudge = el => { el.classList.remove('bad'); void el.offsetWidth; el.classList.add('bad'); setTimeout(() => el.classList.remove('bad'), 500); };
  const results = () => xs.map((x, si) => ({ id: x.id + '.f', ok: !toks.some(t => t.si === si && t.bad), x }));
  const verdict = () => {
    const n = toks.filter(t => t.bad).length;
    return '<p class="verdict ' + (n ? 'no' : 'ok') + '" id="tver">' + (n ? n + ' yerde takıldın; kırmızıyla işaretli.' : 'Hepsini doğru yazdın.') + '</p>';
  };
  // Açılmış formülü "bilemedim" diye işaretler ya da işareti kaldırır.
  const flag = j => {
    const t = toks[j];
    if(!t || t.t !== 'm' || j >= pos) return;
    t.bad = !t.bad; els[j].classList.toggle('miss', t.bad);
    if(ended) $('#tver', box).outerHTML = verdict();
  };
  const flagLast = () => { for(let j = pos - 1; j >= 0; j--) if(toks[j].t === 'm') return flag(j); };
  const open = bad => {
    const t = toks[pos], el = els[pos];
    el.classList.remove('h', 'cur', 'bad');
    if(bad){ t.bad = true; el.classList.add('miss'); }
    if(++pos < toks.length) return point();
    ended = true; $('#typebar', box).hidden = true;
    T.pend = () => { T.pend = null; commit(u, results()); };
    after(box, verdict(), next, e => { if(e.key === 'Backspace'){ e.preventDefault(); flagLast(); } });
  };
  const press = ch => {
    if(ended) return;
    const t = toks[pos], el = els[pos];
    if(t.t === 'm'){ if(ch === ' ') open(false); else nudge(el); return; }
    const k = keyOf(ch);
    if(!/[\p{L}\p{N}]/u.test(k)) return;
    if(k === t.k) return open(false);
    t.miss++; nudge(el);
    if(t.miss >= 2) open(true);
  };
  // Harf dışındaki tuşlar. Enter sıradaki yeri açar: kelimede "bilemedim" demektir, formülde yalnızca açar.
  const special = e => {
    if(e.ctrlKey || e.metaKey || e.altKey) return false;
    if(e.key === 'Enter'){ if(!ended) open(toks[pos].t === 'w'); }
    else if(e.key === ' ') press(' ');
    else if(e.key === 'Backspace') flagLast();
    else return false;
    e.preventDefault();
    return true;
  };
  // Harfler iki yoldan gelir: yazı kutusu odaktayken "input" olayıyla (telefon klavyesi tuş adını vermez),
  // odak başka yerdeyken T.key ile. Telefon klavyesi kelimeyi biriktiriyorsa yalnızca yeni eklenen harf işlenir.
  let seen = '';
  tin.addEventListener('keydown', special);
  tin.addEventListener('input', e => {
    const v = tin.value, add = v.length > seen.length ? (v.startsWith(seen) ? v.slice(seen.length) : v.slice(-1)) : '';
    seen = v;
    for(const ch of add) press(ch);
    if(!e.isComposing){ tin.value = ''; seen = ''; }
  });
  tin.addEventListener('compositionend', () => { tin.value = ''; seen = ''; });
  T.key = e => { if(!special(e) && e.key.length === 1){ e.preventDefault(); press(e.key); } };
  showB.onclick = () => { if(!ended) open(toks[pos].t === 'w'); if(!ended) tin.focus({ preventScroll: true }); };
  $('#typed', box).addEventListener('click', e => {
    const el = e.target.closest('[data-j]');
    if(el){ const j = +el.dataset.j; if(j === pos && !ended && toks[j].t === 'm') open(false); else flag(j); }
    if(!ended) tin.focus({ preventScroll: true });
  });
  point(); tin.focus({ preventScroll: true });
}

/* ---------- sıradaki cümle ---------- */
/* Kanıt cümle cümle kurulur: önceki cümleler görünür, sıradaki akıldan söylenir ya da yazılır, sonra
   açılıp karşılaştırılır. "İlk harfler" ipucudur; ipucuyla açılan cümle bilinmemiş sayılır. */
function renderNext(u, box){
  const xs = u.xs, before = u.p.sents[u.p.sents.indexOf(xs[0]) - 1], res = [];
  let k = 0, hint = false, shown = false;
  box.innerHTML = '<p class="ask">Sıradaki cümleyi aklından söyle ya da kâğıda yaz; sonra açıp karşılaştır.' + (before ? ' Önceki cümle:' : '') + '</p>' +
    (before ? '<p class="ctx en">' + sentHTML(before) + '</p>' : '') +
    '<div class="built en" id="built"></div><div class="acts" id="nacts"></div><div class="fb" id="fb" hidden></div>';
  const built = $('#built', box), acts = $('#nacts', box);
  const draw = () => {
    let h = '', cur = null, buf = [];
    const flush = () => { if(cur) h += partHTML(cur, buf.join(' ')); };
    const add = (x, html) => { if(x.part !== cur){ flush(); cur = x.part; buf = []; } buf.push(html); };
    xs.slice(0, k).forEach((x, j) => add(x, '<span class="sx' + (res[j].ok ? '' : ' no') + '">' + sentHTML(x) + '</span>'));
    if(k < xs.length) add(xs[k], shown ? '<span class="sx new">' + sentHTML(xs[k]) + '</span>'
      : hint ? '<span class="hintline">' + fadeHTML(xs[k], 100) + '</span>' : '<span class="gap">&nbsp;?&nbsp;</span>');
    flush();
    built.innerHTML = h;
  };
  const grade = ok => {
    res.push({ id: xs[k].id + '.n', ok, x: xs[k] });
    k++; hint = false; shown = false;
    if(k < xs.length) return ask();
    draw(); acts.hidden = true;
    const bad = res.filter(r => !r.ok).length;
    finish(u, res, box, '<p class="verdict ' + (bad ? 'no' : 'ok') + '">' + (bad ? (xs.length - bad) + ' / ' + xs.length + ' cümleyi bildin.' : 'Bütün cümleleri bildin.') + '</p>');
  };
  const show = () => {
    if(hint) return grade(false);
    shown = true; draw();
    acts.innerHTML = '<button class="btn" type="button" data-ok="1">✓ Bildim</button><button class="btn" type="button" data-ok="0">✗ Bilemedim</button><span class="keys">1 / 2</span>';
    $$('.btn', acts).forEach(b => b.onclick = () => grade(b.dataset.ok === '1'));
    T.key = e => { if(e.key === '1' || e.key === '2'){ e.preventDefault(); grade(e.key === '1'); } };
    acts.scrollIntoView({ block: 'nearest' });
  };
  const ask = () => {
    draw();
    acts.innerHTML = '<button class="btn primary" type="button" id="nshow">Cümleyi göster</button>' +
      (hint ? '<span class="keys">Enter · İpucu kullandın: bu cümle bilinmemiş sayılır ve yeniden sorulur.</span>'
        : '<button class="btn" type="button" id="nhint">İlk harfler (ipucu)</button><span class="keys">Enter · İ</span>');
    $('#nshow', acts).onclick = show;
    if(!hint) $('#nhint', acts).onclick = () => { hint = true; ask(); };
    T.key = e => {
      if(e.key === 'Enter'){ e.preventDefault(); show(); }
      else if(!hint && e.key.length === 1 && keyOf(e.key) === 'i'){ e.preventDefault(); hint = true; ask(); }
    };
    acts.scrollIntoView({ block: 'nearest' });
  };
  ask();
}

/* ---------- kâğıda yaz ---------- */
/* Yazma süresi ilk adım açılana kadar sayılır; kanıt (ya da madde) başına son süre saklanır. */
function renderRecall(u, box){
  const p = u.p, res = [], t0 = Date.now(); let k = 0, secs = null;
  box.innerHTML = '<p class="ask">Soruyu oku, önce iskeleti aklından geçir, sonra kanıtı kâğıda yaz. Bitince adımları tek tek aç ve yazdığınla karşılaştır.</p>' +
    '<div class="pbody" style="margin-top:0">' + (p.q ? '<div class="qbox en">' + rich(p.q) + '</div>' : '') +
    (p.sk ? '<details class="skbox"><summary>İskeleti göster (ipucu)</summary><div>' + rich(p.sk) + '</div></details>' : '') +
    '<details class="fhbox"><summary>İlk harfleri göster (daha güçlü ipucu)</summary><div class="hintline en">' + proofHTML(p, 100) + '</div></details>' +
    '<div class="ansbox"><div class="ansh"><h3>Sınavda yaz (English)</h3><span class="rmeta">Süre <span id="rtime">0:00</span> · <span id="rcount">0 / ' + p.parts.length + '</span></span></div><div class="rbody en"><div class="rparts" id="rparts"></div></div></div></div>' +
    '<div class="acts" id="racts"><button class="btn primary" type="button" id="reveal">İlk adımı göster</button><span class="keys">Enter</span></div><div class="fb" id="fb" hidden></div>';
  const parts = $('#rparts', box), acts = $('#racts', box), clock = $('#rtime', box);
  const tick = setInterval(() => { if(secs == null && box.isConnected) clock.textContent = mmss(Math.floor((Date.now() - t0) / 1000)); else clearInterval(tick); }, 1000);
  const reveal = () => {
    if(secs == null){ secs = Math.floor((Date.now() - t0) / 1000); clock.textContent = mmss(secs); }
    const pt = p.parts[k], el = document.createElement('div');
    el.className = 'rpart';
    el.innerHTML = partHTML(pt) + '<div class="grade"><button class="btn" type="button" data-ok="1">✓ Yazmıştım</button><button class="btn" type="button" data-ok="0">✗ Eksik ya da yanlış</button><span class="keys">1 / 2</span></div>';
    parts.appendChild(el); acts.hidden = true;
    const grade = ok => {
      res.push({ id: pt.id + '.r', ok, pt });
      el.classList.add(ok ? 'ok' : 'no');
      el.querySelector('.grade').outerHTML = '<span class="gres">' + (ok ? '✓ Yazmıştın' : '✗ Bu adımı tekrar et') + '</span>';
      k++; $('#rcount', box).textContent = k + ' / ' + p.parts.length;
      if(k < p.parts.length){
        acts.hidden = false; $('#reveal', box).textContent = 'Sonraki adımı göster'; $('#reveal', box).focus({ preventScroll: true });
        T.key = e => { if(e.key === 'Enter'){ e.preventDefault(); reveal(); } };
      } else {
        const bad = res.filter(r => !r.ok).length, tm = S.tm[D.id] || (S.tm[D.id] = {}), old = tm[pname(p)];
        tm[pname(p)] = secs;
        commit(u, res);
        const n = reviewIn(p);
        after(box, '<p class="verdict ' + (bad ? 'no' : 'ok') + '">' + (bad ? (p.parts.length - bad) + ' / ' + p.parts.length + ' adımı doğru yazdın.' : 'Bütün adımları yazdın.') + '</p>' +
          '<p class="note">Yazma süren ' + mmss(secs) + (old != null ? ' (önceki ' + mmss(old) + ')' : '') + '. ' +
          (n ? 'Yeniden yazma zamanı: ' + (n === 1 ? 'yarın' : n + ' gün sonra') + '.' : 'Eksik adım olduğu için bu kanıt bugünün tekrarında kalır.') + '</p>', next);
      }
    };
    el.querySelectorAll('.grade .btn').forEach(b => b.onclick = () => grade(b.dataset.ok === '1'));
    T.key = e => { if(e.key === '1' || e.key === '2'){ e.preventDefault(); grade(e.key === '1'); } };
    el.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  };
  $('#reveal', box).onclick = reveal;
  T.key = e => { if(e.key === 'Enter'){ e.preventDefault(); reveal(); } };
}

/* ---------- sonuç ---------- */
function missedHTML(r){
  const tag = '<span class="mk">' + esc(pname(r.p)) + ' · ' + KN[r.kind] + '</span>';
  if(r.b) return '<div class="mrow en">' + tag + sentHTML(r.b.x, { fill: r.b.bi }) + (r.b.note ? '<span class="note" style="display:block;font-family:var(--tr)">' + richLine(r.b.note) + '</span>' : '') + '</div>';
  if(r.x) return '<div class="mrow en">' + tag + (r.x.part.label ? '<span class="pl">' + richLine(r.x.part.label) + '</span> ' : '') + sentHTML(r.x) + '</div>';
  return '<div class="mrow en">' + tag + partHTML(r.pt) + '</div>';
}
function renderResult(){
  const t = T; if(!t) return renderHome();
  T = null;
  const n = t.log.length, ok = t.log.filter(r => r.ok).length, bad = t.log.filter(r => !r.ok);
  const p = t.meta.p, kind = t.meta.kind;
  const retry = t.orig.filter(u => unitIds(u).some(id => bad.some(r => r.id === id)));
  // Kâğıda yazda eksik çıkan adımlar ilk harflerle çalıştırılır; o tur bitince aynı kanıtları yeniden
  // kâğıda yazmak önerilir (meta.redo: eksiği çıkan kâğıda yaz birimleri).
  const drill = kind === 'recall' ? drillUnits(bad) : [];
  // Sıradaki: aynı kanıtta (ya da maddede) sıradaki çalışma şekli; o bittiyse sıradaki madde, sonra sıradaki kanıt.
  let nextBtn = '', ni = null, nk = null;
  if(t.meta.redo) nextBtn = '<button class="btn" type="button" id="redo">Yeniden kâğıda yaz</button>';
  else if(p && kind !== 'mixed'){
    const path = PATH.filter(k => KINDS[k](p).length);
    const np = D.proofs[p.idx + 1], its = baseOf(p).items;
    nk = path[path.indexOf(kind) + 1];
    ni = p.item ? its[its.indexOf(p.item) + 1] : null;
    if(nk) nextBtn = '<button class="btn" type="button" id="nextk">Sıradaki: ' + KN[nk] + '</button>';
    else if(ni) nextBtn = '<button class="btn" type="button" id="nexti">Sıradaki madde: ' + esc(ni.label) + '</button>';
    else if(np) nextBtn = '<button class="btn" type="button" id="nextp">Sıradaki kanıt: ' + esc(np.id) + '</button>';
  }
  view.innerHTML = '<section class="session result"><h1>' + (p ? esc(pname(p)) + ' · ' : '') + KN[kind] + (t.i >= t.units.length ? ' bitti' : ': yarıda bıraktın') + '</h1>' +
    '<p class="score">' + (n ? '<b>' + ok + '</b> doğru · <b>' + (n - ok) + '</b> yanlış · %' + pct(ok / n) : 'Hiç cevap vermedin.') + '</p>' +
    '<div class="acts">' + (drill.length ? '<button class="btn" type="button" id="drill">Eksik adımları ilk harflerle çalış</button>' : '') + nextBtn +
    (retry.length ? '<button class="btn" type="button" id="retry">' + (kind === 'recall' ? 'Yeniden kâğıda yaz' : 'Yanlışları tekrar çalış') + '</button>' : '') +
    (p ? '<button class="btn" type="button" id="back">' + (p.item ? 'Maddeye dön' : 'Kanıta dön') + '</button>' : '') + '<button class="link" type="button" id="home">Ana ekran</button></div>' +
    (bad.length ? '<div class="missed"><h2>Tekrar etmen gerekenler</h2>' + bad.map(missedHTML).join('') + '</div>' : '') + '</section>';
  // Önerilen adım (ilk düğme) koyu görünür: eksik adım çalışması, yoksa sıradaki adım, yoksa yanlışların tekrarı.
  const lead = $('#drill') || $('#redo') || $('#nextk') || $('#nexti') || $('#nextp') || $('#retry');
  if(lead) lead.classList.add('primary');
  if(drill.length) $('#drill').onclick = () => startSession(drill, { kind: 'type', p, redo: retry });
  if($('#redo')) $('#redo').onclick = () => startSession(t.meta.redo, { kind: 'recall', p });
  if(retry.length) $('#retry').onclick = () => startSession(retry, t.meta);
  if($('#nextk')) $('#nextk').onclick = () => startKind(p, nk);
  if($('#nexti')) $('#nexti').onclick = () => renderProof(subProof(baseOf(p), ni));
  if($('#nextp')) $('#nextp').onclick = () => renderProof(D.proofs[p.idx + 1]);
  if(p) $('#back').onclick = () => renderProof(p);
  $('#home').onclick = renderHome;
  window.scrollTo(0, 0);
}

/* ---------- deste yükleme ---------- */
function renderEmpty(){
  T = null;
  view.innerHTML = '<section class="empty"><h1>Kanıt Çalışma</h1>' +
    '<p>Teoremlerin İngilizce kanıtlarını sınavda kâğıda yazacak kadar ezberlemek için: cümleleri sıraya diz, boşlukları doldur, cümle yarılarını eşleştir, kanıtı ilk harflerine basarak yaz, sonra kâğıda yazıp adım adım karşılaştır. Yazdığın kanıtı yeniden yazma zamanı gelince uygulama hatırlatır.</p>' +
    '<div class="drop"><strong>Deste dosyasını buraya bırak</strong><span>ya da</span><button class="btn primary big" type="button" id="pick">Dosya seç</button></div>' +
    '<p>Bu klasördeki <code>math421-vize.json</code> dosyasını seç. Bir kez yüklemen yeter: deste ve ilerlemen bu tarayıcıda saklanır.</p></section>';
  $('#pick').onclick = () => fileIn.click();
}
function addDeck(j, quiet){
  const d = useDeck(j);
  if(!d) return false;
  const had = !!S.decks[d.id];
  S.decks[d.id] = j;
  if(!S.order.includes(d.id)) S.order.push(d.id);
  S.active = d.id; save();
  D = d; renderTools(); renderHome();
  if(!quiet) toast(had ? '“' + d.name + '” güncellendi; ilerlemen yerinde.' : '“' + d.name + '” yüklendi: ' + d.proofs.length + ' kanıt.' + (d.skipped ? ' ' + d.skipped + ' kayıt atlandı.' : ''));
  return true;
}
function readFiles(files){
  Array.from(files || []).forEach(f => {
    const r = new FileReader();
    r.onload = () => {
      let j; try { j = JSON.parse(String(r.result).replace(/^﻿/, '')); } catch(e){ return toast('“' + f.name + '” okunamadı: geçerli bir JSON değil.'); }
      if(!addDeck(j)) toast('“' + f.name + '” bir kanıt destesi değil (format: "kanit-destesi" olmalı).');
    };
    r.readAsText(f, 'utf-8');
  });
}
fileIn.addEventListener('change', () => { readFiles(fileIn.files); fileIn.value = ''; });
let dragN = 0;
window.addEventListener('dragenter', e => { if(e.dataTransfer && Array.from(e.dataTransfer.types || []).includes('Files')){ dragN++; document.body.classList.add('drag'); } });
window.addEventListener('dragover', e => { if(document.body.classList.contains('drag')) e.preventDefault(); });
window.addEventListener('dragleave', () => { if(--dragN <= 0){ dragN = 0; document.body.classList.remove('drag'); } });
window.addEventListener('drop', e => { e.preventDefault(); dragN = 0; document.body.classList.remove('drag'); if(e.dataTransfer) readFiles(e.dataTransfer.files); });

/* ---------- menü ---------- */
const THEMES = { '': 'Sistem', light: 'Açık', dark: 'Koyu' };
/* "Sistem" seçiliyken sayfanın açılıştaki tema özniteliğine dokunulmaz (sayfayı gömen ortam koymuş olabilir). */
const startTheme = document.documentElement.dataset.theme;
function applyTheme(){
  const t = S.set.theme || startTheme, root = document.documentElement;
  if(t) root.dataset.theme = t; else delete root.dataset.theme;
}
/* Boşluk doldurmada, son cevabı doğru olan boşluğun seçenekleri kapalı mı gelsin? */
function veilText(){ return 'Bildiğim boşlukta seçenekler: ' + (S.set.veil === false ? 'hep açık' : 'önce kapalı'); }
function renderTools(){
  const ids = S.order.filter(id => S.decks[id]);
  tools.innerHTML = (ids.length > 1 ? '<select id="decksel" aria-label="Deste">' + ids.map(id => '<option value="' + esc(id) + '"' + (D && id === D.id ? ' selected' : '') + '>' + esc(S.decks[id].name || id) + '</option>').join('') + '</select>' : '') +
    '<details class="menu" id="menu"><summary>Diğer</summary><div class="pop">' +
    '<button type="button" id="m-load">Deste yükle…</button>' +
    '<button type="button" id="m-theme">Tema: ' + THEMES[S.set.theme || ''] + '</button>' +
    '<button type="button" id="m-veil">' + veilText() + '</button>' +
    (D ? '<hr><button type="button" id="m-reset" class="danger">Bu destenin ilerlemesini sıfırla</button><button type="button" id="m-del" class="danger">Desteyi kaldır</button>' : '') +
    '</div></details>';
  const sel = $('#decksel');
  if(sel) sel.onchange = () => { S.active = sel.value; save(); D = useDeck(S.decks[sel.value]); renderTools(); renderHome(); };
  const menu = $('#menu');
  $('#m-load').onclick = () => { menu.open = false; fileIn.click(); };
  $('#m-theme').onclick = e => { const ks = Object.keys(THEMES); S.set.theme = ks[(ks.indexOf(S.set.theme || '') + 1) % ks.length]; save(); applyTheme(); e.target.textContent = 'Tema: ' + THEMES[S.set.theme]; };
  $('#m-veil').onclick = e => { S.set.veil = S.set.veil === false; save(); e.target.textContent = veilText(); };
  if(D){
    $('#m-reset').onclick = e => twoStep(e.target, 'Emin misin? Sıfırlamak için bir daha bas', () => { delete S.prog[D.id]; delete S.tm[D.id]; save(); menu.open = false; toast('İlerleme sıfırlandı.'); renderHome(); });
    $('#m-del').onclick = e => twoStep(e.target, 'Emin misin? Kaldırmak için bir daha bas', () => {
      const id = D.id; delete S.decks[id]; delete S.prog[id]; delete S.ord[id]; delete S.it[id]; delete S.tm[id]; S.order = S.order.filter(x => x !== id);
      S.active = S.order[0] || null; save(); D = S.active ? useDeck(S.decks[S.active]) : null; renderTools(); renderHome(); toast('Deste kaldırıldı.');
    });
  }
}
document.addEventListener('click', e => { const m = $('#menu'); if(m && m.open && !m.contains(e.target)) m.open = false; });
document.addEventListener('keydown', e => {
  if(e.key === 'Escape'){ const m = $('#menu'); if(m && m.open){ m.open = false; return; } }
  if(e.ctrlKey || e.metaKey || e.altKey) return;
  if(e.target.matches && e.target.matches('input, textarea, select')) return;
  if(T && T.key) T.key(e);
  else if(!T && pageKey) pageKey(e);
});
$('#brand').onclick = () => { if(T && T.pend) T.pend(); if(D) renderHome(); };

/* ---------- başlangıç ---------- */
S = load();
applyTheme();
D = S.active && S.decks[S.active] ? useDeck(S.decks[S.active]) : null;
if(!D && S.order.length){ S.active = S.order[0]; D = useDeck(S.decks[S.active]); }
renderTools();
renderHome();
/* Uygulama bir web adresinden açıldıysa ve kayıtlı deste yoksa yanındaki desteyi kendisi yükler.
   Dosyadan (file://) açıldığında tarayıcı buna izin vermez; o zaman "Dosya seç" kullanılır. */
if(!D && location.protocol !== 'file:' && window.fetch){
  fetch('math421-vize.json').then(r => r.ok ? r.json() : null).then(j => { if(j && !D) addDeck(j, true); }).catch(() => {});
}
})();

(() => {
const g = id => document.getElementById(id);
const LS = k => { try { return JSON.parse(localStorage.getItem('bx_' + k)); } catch (e) { return null; } };
const SV = (k, v) => localStorage.setItem('bx_' + k, JSON.stringify(v));
const pick = a => a[Math.floor(Math.random() * a.length)];
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const BUILTIN = ['a/edit.mp4', 'a/levy_edit.mp4', 'a/magnus_edit.mp4'];

// ---------- настройки ----------
const EVS = [['brilliant', '💎 Бриллиантовый ход'], ['great_find', '❗ Отличный ход'], ['best', '✔ Лучший ход'], ['good', '👍 Хороший ход'], ['book', '📖 Теория'], ['inaccuracy', '?! Неточность'], ['mistake', '? Ошибка'], ['missed_win', 'Упущенная победа'], ['blunder', '?? Зевок'], ['check', 'Шах'], ['capture', 'Взятие'], ['castle', 'Рокировка'], ['promo', 'Превращение пешки'], ['any', 'Каждый ход']];
const CK = { excellent: 'best' };
const DEF = { board: 'classic', piece: 'normal', fx: true, secret: 0.03, own: false, ev: {}, cz: { on: false, p: 50, scream: 50, cut: 25, cutN: 5, fx: { shake: 1, spin: 1, hue: 1, rain: 1, meme: 1 } } };
const sv0 = LS('cfg') || {};
const cfg = Object.assign({}, DEF, sv0);
cfg.cz = Object.assign({}, DEF.cz, sv0.cz || {}, { fx: Object.assign({}, DEF.cz.fx, (sv0.cz && sv0.cz.fx) || {}) });
if (sv0.crazy) cfg.cz.on = true;
cfg.ev = {};
EVS.forEach(([k]) => { cfg.ev[k] = Object.assign({ s: 0, c: 0, e: (k === 'brilliant' || k === 'blunder') ? 1 : 0 }, (sv0.ev || {})[k] || {}); });
const ach = LS('ach') || {};
let hist = LS('hist') || [];
const mateOn = () => { const m = g('mate'); return !!m && getComputedStyle(m).display !== 'none'; };
const over = () => { try { return game.game_over(); } catch (e) { return false; } };

// ---------- файлы ----------
const dbp = new Promise(r => { try { const q = indexedDB.open('bx', 1); q.onupgradeneeded = () => q.result.createObjectStore('f', { keyPath: 'id', autoIncrement: true }); q.onsuccess = () => r(q.result); q.onerror = () => r(null); } catch (e) { r(null); } });
const tx = async (m, f) => { const d = await dbp; if (!d) return []; return new Promise(r => { const q = f(d.transaction('f', m).objectStore('f')); q.onsuccess = () => r(q.result); q.onerror = () => r([]); }); };
let files = [], site = {};
const reload = async () => { files = (await tx('readonly', s => s.getAll())) || []; };
const loadSite = async () => {
  site = { blunder: BUILTIN.slice(), brilliant: BUILTIN.slice(), secret: BUILTIN.slice(), clip: BUILTIN.slice(), voice: [] };
  try { const r = await fetch('a/edits.json?' + Date.now()); if (r.ok) { const j = await r.json(); Object.keys(j).forEach(k => { if (Array.isArray(j[k])) site[k] = j[k].map(n => n.includes('/') ? n : 'a/' + n); }); } } catch (e) {}
};
const urlOf = f => f.url || f._u || (f._u = URL.createObjectURL(f.blob));
const pool = c => [...(site[c] || []).map(u => ({ name: u.split('/').pop(), url: u, site: true })), ...files.filter(f => f.cat === c)];
const CATS = { blunder: ['💀 Эдиты на зевки', 'video/*'], brilliant: ['💎 Эдиты на бриллианты', 'video/*'], secret: ['🎁 Секретные эдиты', 'video/*'], clip: ['🎞 Видео для нарезок', 'video/*'], voice: ['🎤 Голоса стримеров (аудио)', 'audio/*'] };

// ---------- стили (как на сайте: chess.com + бирюзовое свечение) ----------
const st = document.createElement('style');
st.textContent = `
#bxb{position:fixed;right:12px;bottom:12px;z-index:250;width:52px;height:52px;border-radius:50%;padding:0;background:#262421;border:2px solid #26c2a3;box-shadow:0 0 14px rgba(38,194,163,.7);display:flex;align-items:center;justify-content:center}
#bxb img{width:28px}
#bxp{position:fixed;inset:0;z-index:260;background:rgba(0,0,0,.6);display:none;align-items:flex-end;justify-content:center}
#bxp .sh{background:#262421;width:100%;max-width:480px;max-height:86vh;overflow-y:auto;border-radius:14px 14px 0 0;padding:12px;display:flex;flex-direction:column;gap:8px;box-shadow:0 -4px 30px rgba(38,194,163,.28)}
#bxp button{background:#3c3a37;color:#fff;border:0;border-radius:6px;padding:9px 11px;font-size:13px;font-weight:600;cursor:pointer;font-family:inherit}
#bxp button.on{background:#26c2a3;color:#04241e;box-shadow:0 0 10px rgba(38,194,163,.65)}
#bxp button.g{background:#81b64c;color:#fff;box-shadow:0 4px 0 #45753c}
#bxp button.x{background:#5a5754}
#bxp .tabs{display:flex;gap:6px;overflow-x:auto;padding-bottom:4px}#bxp .tabs button{white-space:nowrap}
#bxp .pn{background:#302e2b;border-radius:8px;padding:10px;display:flex;flex-direction:column;gap:8px}
#bxp h3{font-size:14px;color:#bababa;font-weight:600}
#bxp .hint{font-size:12px;color:#8b8987}
#bxp .row{display:flex;justify-content:space-between;align-items:center;gap:6px;background:#3c3a37;border-radius:6px;padding:6px 8px;font-size:13px}
#bxp .chips{display:flex;flex-wrap:wrap;gap:6px;align-items:center}
#bxp .row .chips button{padding:6px 9px;background:#4a4744}
#bxp .row .chips button.on{background:#26c2a3}
#bxv{position:fixed;inset:0;z-index:90;background:#000;display:none;align-items:center;justify-content:center;overflow:hidden;opacity:0;transition:opacity .22s ease}
#bxv.bxv-on{opacity:1}
#bxv:after{content:"";position:absolute;inset:0;pointer-events:none;background:linear-gradient(180deg,rgba(0,0,0,.32),transparent 25%,transparent 72%,rgba(0,0,0,.48));opacity:.85}
#bxv video{max-width:100%;max-height:100%;opacity:0;transform:scale(1.035);transition:opacity .18s ease,transform .28s cubic-bezier(.2,.8,.2,1);will-change:opacity,transform}
#bxv video.bxv-frame{opacity:1;transform:scale(1)}
#bxv .cap{position:absolute;top:10px;left:0;right:0;z-index:2;text-align:center;font-weight:900;font-size:clamp(20px,6vw,44px);color:#fff;-webkit-text-stroke:1px rgba(0,0,0,.65);text-shadow:0 2px 0 #111,0 5px 18px rgba(0,0,0,.9);opacity:0;transform:translateY(-10px) scale(.96);transition:opacity .18s ease,transform .18s ease}
#bxv .cap.bxv-cap-on{opacity:1;transform:translateY(0) scale(1)}
@media(prefers-reduced-motion:reduce){#bxv,#bxv video,#bxv .cap{transition:none!important}}
#bxt{position:fixed;left:50%;top:14px;transform:translateX(-50%);z-index:400;background:#262421;color:#fff;padding:10px 16px;border-radius:10px;font-weight:800;display:none;border:1px solid #26c2a3;box-shadow:0 0 20px rgba(38,194,163,.6)}
.bxe{position:fixed;top:-40px;z-index:350;pointer-events:none;font-size:28px;animation:bxf 2.2s linear forwards}
@keyframes bxf{to{transform:translateY(110vh) rotate(540deg)}}
@keyframes bxs{0%,100%{transform:translate(0)}20%{transform:translate(-12px,6px)}40%{transform:translate(10px,-8px)}60%{transform:translate(-8px,-6px)}80%{transform:translate(8px,8px)}}
@keyframes bxr{to{transform:rotate(360deg)}}@keyframes bxh{to{filter:hue-rotate(360deg)}}
.bxshake{animation:bxs .5s}.bxspin{animation:bxr .8s}.bxhue{animation:bxh 1.2s linear}
#bxg{width:100%;height:110px;background:#1c1b19;border-radius:6px}
#bxrb{display:grid;grid-template-columns:repeat(8,1fr);width:100%;max-width:320px;aspect-ratio:1;margin:6px auto}
#bxrb div{display:flex;align-items:center;justify-content:center;font-size:28px;aspect-ratio:1}
`;
document.head.appendChild(st);
const bs = document.createElement('style'); document.head.appendChild(bs);
const BT = { classic: null, green: ['#779556', '#ebecd0'], blue: ['#4b7399', '#eae9d2'], purple: ['#7b61a6', '#e8dff5'], pink: ['#d36a8e', '#fde8ef'], wood: ['#a0703c', '#f0d9b5'], neon: ['#0b1f3a', '#14406e'], dark: ['#2b2b2b', '#4a4a4a'] };
const PT = { normal: '', neon: 'filter:drop-shadow(0 0 4px #0ff) drop-shadow(0 0 8px #0ff)', gold: 'filter:sepia(1) saturate(4) hue-rotate(-10deg)', ice: 'filter:hue-rotate(160deg) saturate(1.6)', ghost: 'opacity:.75;filter:drop-shadow(0 0 6px #fff)', shadow: 'filter:drop-shadow(3px 4px 2px rgba(0,0,0,.6))' };
function applyBoard() {
  let c = ''; const b = BT[cfg.board];
  if (b) c += `#board{background:repeating-conic-gradient(${b[0]} 0 25%,${b[1]} 0 50%) 0 0/25% 25%!important}`;
  if (PT[cfg.piece]) c += `.pc{${PT[cfg.piece]}}`;
  bs.textContent = c;
}

// ---------- эффекты ----------
let tt; function toast(s) { const t = g('bxt'); t.textContent = s; t.style.display = 'block'; clearTimeout(tt); tt = setTimeout(() => t.style.display = 'none', 3000); }
function rain(chars, n = 30) { for (let i = 0; i < n; i++) { const e = document.createElement('div'); e.className = 'bxe'; e.textContent = pick(chars); e.style.left = Math.random() * 100 + 'vw'; e.style.animationDelay = Math.random() * .8 + 's'; document.body.appendChild(e); setTimeout(() => e.remove(), 3500); } }
function anim(el, c, ms = 1300) { if (!el) return; el.classList.remove(c); void el.offsetWidth; el.classList.add(c); setTimeout(() => el.classList.remove(c), ms); }
function award(id, name) { if (ach[id]) return; ach[id] = Date.now(); SV('ach', ach); toast('🏆 Достижение: ' + name); if (cfg.fx) rain(['🏆', '⭐'], 14); }
const ACH = { first_br: 'Первый бриллиант', br3: 'Ювелир: 3 бриллианта за партию', blunder_win: 'Победа после собственного зевка', fast: 'Мат быстрее 20 ходов', knight_mate: 'Мат конём', pawn_mate: 'Мат пешкой', underpromo: 'Превращение пешки в коня', giant: 'Победа над ботом 2400+', stale: 'Пат', games10: '10 партий сыграно', blunder5: 'Фестиваль зевков: 5 за партию', crazy_win: 'Победа в режиме безумия', secret_seen: 'Увидел секретный эдит' };

// ---------- видео и звук ----------
const ov = document.createElement('div'); ov.id = 'bxv'; ov.innerHTML = '<video playsinline></video><div class="cap"></div>'; document.body.appendChild(ov);
const mv = ov.querySelector('video'), cap = ov.querySelector('.cap');
let mOn = false, mt, va = null;
function stopM() { mOn = false; clearTimeout(mt); mv.pause(); mv.onended = null; mv.onloadedmetadata = null; mv.onloadeddata = null; mv.onerror = null; mv.style.cssText = ''; mv.playbackRate = 1; mv.classList.remove('bxv-frame'); cap.classList.remove('bxv-cap-on'); ov.classList.remove('bxv-on'); setTimeout(() => { if (!mOn) ov.style.display = 'none'; }, 240); cap.textContent = ''; }
ov.onclick = stopM;
function quiet() { try { stopScreams(); } catch (e) {} if (va) { try { va.pause(); } catch (e) {} va = null; } }
function playEdit(cat) {
  if (mOn || mateOn() || over()) return false;
  const f = pick(pool(cat)); if (!f) return false;
  quiet();
  mOn = true; cap.textContent = ''; cap.classList.remove('bxv-cap-on'); mv.classList.remove('bxv-frame'); mv.style.cssText = ''; mv.src = urlOf(f); mv.muted = !!muted; mv.currentTime = 0;
  ov.style.display = 'flex'; requestAnimationFrame(() => ov.classList.add('bxv-on'));
  mv.onloadeddata = () => requestAnimationFrame(() => mv.classList.add('bxv-frame'));
  mv.onended = stopM; mv.onerror = stopM; mv.play().catch(stopM); return true;
}
function montage(n, keep) {
  const srcs = [...new Set(Object.keys(CATS).filter(c => c !== 'voice').flatMap(c => pool(c)).map(urlOf))];
  stopM(); if (!srcs.length) return; if (!keep) quiet(); mOn = true; ov.style.display = 'flex'; let k = 0;
  const MEM = ['WOW', 'БРУУУ', 'НЕЕЕТ', 'СИГМА', 'GG', '!!', 'ЗЕВОК', 'BRILLIANT', 'АХАХА'];
  requestAnimationFrame(() => ov.classList.add('bxv-on'));
  const cut = () => {
    if (!mOn) return; if (n && k >= n) return stopM(); k++;
    mv.classList.remove('bxv-frame'); cap.classList.remove('bxv-cap-on');
    clearTimeout(mt);
    mv.muted = !!muted; mv.src = pick(srcs);
    mv.onloadedmetadata = () => {
      const d = Number.isFinite(mv.duration) ? mv.duration : 2;
      const maxStart = Math.max(0, d - 1.4);
      mv.currentTime = Math.min(maxStart, Math.max(0, d * (0.12 + Math.random() * 0.55)));
      // Чистая картинка: лёгкий zoom, без вращения, зеркалирования и hue-rotate.
      mv.style.transform = `scale(${1.02 + Math.random() * .1})`;
      mv.style.filter = 'none';
      cap.textContent = k + (n ? '/' + n : '') + ' ' + pick(MEM);
      mv.play().then(() => {
        requestAnimationFrame(() => { mv.classList.add('bxv-frame'); cap.classList.add('bxv-cap-on'); });
      }).catch(() => {});
      // Динамика TikTok: спокойный старт, затем небольшое ускорение и punch-in перед склейкой.
      mv.playbackRate = 0.92;
      const clipMs = 1350 + Math.random() * 700;
      mt = setTimeout(() => {
        if (!mOn) return;
        mv.playbackRate = 1.18;
        mv.style.transform = 'scale(1.13)';
        mt = setTimeout(cut, 260);
      }, clipMs - 260);
    };
    mv.onerror = () => { mt = setTimeout(cut, 100); };
  };
  cut();
}
function scream(br) {
  if (muted || mOn || mateOn() || over()) return;
  quiet();
  const v = pick(pool('voice'));
  if (v) { va = new Audio(urlOf(v)); va.play().catch(() => {}); return; }
  let k = g('streamer') ? g('streamer').value : 'witty';
  if (k === 'all' || !STREAMERS[k]) k = pick(['witty', 'levy']);
  const S0 = STREAMERS[k]; if (!S0.screams.length) return;
  const nm = (br && S0.br) ? S0.br : pick(S0.screams);
  if (SND[nm]) play(SND[nm]);
}
// включает свои крики вместо встроенных
let prevScr = null;
function applyOwn() {
  const s = g('scrMode'); if (!s) return;
  if (cfg.own) { if (prevScr === null && s.value !== 'off') prevScr = s.value; if (s.value !== 'off') { s.value = 'off'; s.dispatchEvent(new Event('change')); if (s._upd) s._upd(); } }
  else if (prevScr !== null || s.value === 'off') { s.value = prevScr || 'all'; prevScr = null; s.dispatchEvent(new Event('change')); if (s._upd) s._upd(); }
}

// ---------- безумие ----------
function crazyMove() {
  if (over() || mateOn() || mOn) return;
  const f = cfg.cz.fx, o = [];
  if (f.shake) o.push(() => anim(g('board'), 'bxshake'));
  if (f.spin) o.push(() => anim(g('board'), 'bxspin', 900));
  if (f.hue) o.push(() => anim(document.body, 'bxhue'));
  if (f.rain) o.push(() => rain(['🤡', '💀', '🔥', '😂', '🗿', '🍌', '👽'], 40));
  if (f.meme) o.push(() => toast(pick(['БРУУУ', 'СИГМА 🗿', 'НЕЕЕТ!!', 'ЭТО ЗЕВОК?', 'WOW!!', 'ОООО ДА'])));
  if (o.length) pick(o)();
  if (Math.random() * 100 < cfg.cz.scream) scream(false);
  if (Math.random() * 100 < cfg.cz.cut) setTimeout(() => { if (!over() && !mateOn() && !mOn) montage(cfg.cz.cutN, true); }, 700);
}

// ---------- события: крик / нарезка / эдит ----------
function act(q, c) {
  if (over() || mateOn() || mOn) return;
  let s = 0, n = 0, e = 0;
  q.ev.forEach(k => { const v = cfg.ev[k]; if (v) { s |= v.s; n = Math.max(n, v.c); e |= v.e; } });
  const cat = (c === 'blunder' || c === 'mistake' || c === 'missed_win') ? 'blunder' : (c === 'brilliant' || c === 'great_find') ? 'brilliant' : 'clip';
  if (e && playEdit(cat)) return;
  if (s) scream(c === 'brilliant');
  if (n) setTimeout(() => { if (!over() && !mateOn() && !mOn) montage(n, true); }, s ? 1000 : 0);
}
const hc = () => typeof humanColor === 'function' ? humanColor() : 'w';
let last = 0, queue = [], saved = false, snap = [], sBr = 0, sBl = 0, sHumanBl = false;
function stat(c, i) {
  const mover = i % 2 === 0 ? 'w' : 'b', mine = mover === hc() || opt().opp === 'pvp';
  if (c === 'brilliant') { if (mine) { sBr++; award('first_br', ACH.first_br); if (sBr >= 3) award('br3', ACH.br3); } if (cfg.fx && !over()) rain(['💎', '✨', '🎉'], 30); }
  else if (c === 'blunder') { if (mine) { sBl++; sHumanBl = true; if (sBl >= 5) award('blunder5', ACH.blunder5); } if (cfg.fx && !over()) anim(g('board'), 'bxshake'); }
}
function moveEv(i) {
  const ev = ['any'];
  try { const m = game.history({ verbose: true })[i]; if (m) { if (/[ce]/.test(m.flags)) ev.push('capture'); if (/[kq]/.test(m.flags)) ev.push('castle'); if (m.promotion) ev.push('promo'); if (m.san.includes('+')) ev.push('check'); } } catch (e) {}
  return ev;
}
function series() {
  const c = new Chess(), out = []; const v0 = cache[c.fen()]; out.push(v0 ? v0.cp : 0);
  snap.forEach(m => { c.move(m); const v = cache[c.fen()]; out.push(v ? v.cp : null); });
  let p = 0; return out.map(v => (v === null ? p : (p = v)));
}
function finish() {
  const o = opt(), moves = game.history(), vh = game.history({ verbose: true }), lm = vh[vh.length - 1];
  let res = 'Ничья', win = false;
  if (game.in_checkmate()) { const w = game.turn() === 'w' ? 'b' : 'w'; res = (w === 'w' ? 'Белые' : 'Чёрные') + ' победили матом'; win = o.opp !== 'pvp' && w === hc(); }
  else if (game.in_stalemate()) { res = 'Пат'; award('stale', ACH.stale); }
  const bot = BOTS[o.bot];
  hist.unshift({ t: Date.now(), moves, res, bot: o.opp === 'pvp' ? 'Вдвоём' : (bot ? bot.name : '?'), ev: series() }); hist = hist.slice(0, 50); SV('hist', hist);
  if (hist.length >= 10) award('games10', ACH.games10);
  if (game.in_checkmate() && win) {
    if (moves.length <= 39) award('fast', ACH.fast);
    if (lm.piece === 'n') award('knight_mate', ACH.knight_mate);
    if (lm.piece === 'p') award('pawn_mate', ACH.pawn_mate);
    if (bot && bot.elo >= 2400) award('giant', ACH.giant);
    if (sHumanBl) award('blunder_win', ACH.blunder_win);
    if (cfg.cz.on) award('crazy_win', ACH.crazy_win);
  }
  if (vh.some((m, i) => m.promotion === 'n' && (i % 2 === 0 ? 'w' : 'b') === hc())) award('underpromo', ACH.underpromo);
}
setInterval(() => {
  try {
    if (typeof game === 'undefined') return;
    if (cfg.own) applyOwn();
    if (mOn && mateOn()) stopM();
    const n = game.history().length;
    if (n < last) { if (n === 0 && last >= 2 && !saved) { hist.unshift({ t: Date.now(), moves: snap, res: 'Прервана', bot: BOTS[opt().bot] ? BOTS[opt().bot].name : '?', ev: [] }); hist = hist.slice(0, 50); SV('hist', hist); } if (n === 0) { saved = false; sBr = sBl = 0; sHumanBl = false; } queue = queue.filter(x => x.i < n); last = n; }
    if (n > last) {
      if (last === 0) { saved = false; sBr = sBl = 0; sHumanBl = false; }
      for (let i = last; i < n; i++) queue.push({ i, t: Date.now(), ev: moveEv(i) });
      last = n; if (cfg.cz.on && Math.random() * 100 < cfg.cz.p) crazyMove();
      if (Math.random() < cfg.secret && playEdit('secret')) award('secret_seen', ACH.secret_seen);
    }
    queue = queue.filter(q => {
      const c = cls[q.i];
      if (c || Date.now() - q.t > 8000) { if (c) { stat(c, q.i); const k = CK[c] || c; if (cfg.ev[k]) q.ev.push(k); } act(q, c); return false; }
      return true;
    });
    if (game.game_over() && !saved && n > 0) { saved = true; snap = game.history(); if (mOn) stopM(); finish(); }
    snap = game.history(); drawGraph();
  } catch (e) {}
}, 400);

// ---------- график ----------
const gp = document.createElement('div'); gp.className = 'panel'; gp.innerHTML = '<h3>График Stockfish</h3><canvas id="bxg" width="320" height="110"></canvas>';
function drawGraph(data) {
  const cv = g('bxg'); if (!cv) return; const x = cv.getContext('2d'), W = cv.width, H = cv.height, d = data || series();
  x.clearRect(0, 0, W, H); x.fillStyle = '#1c1b19'; x.fillRect(0, 0, W, H);
  const Y = v => H * (0.5 - Math.max(-1, Math.min(1, v / 800)) / 2), X = i => d.length < 2 ? 0 : i * W / (d.length - 1);
  x.beginPath(); x.moveTo(0, H / 2); d.forEach((v, i) => x.lineTo(X(i), Y(v))); x.lineTo(W, H / 2); x.closePath(); x.fillStyle = 'rgba(255,255,255,.85)'; x.fill();
  x.strokeStyle = '#26c2a3'; x.lineWidth = 2; x.shadowColor = '#26c2a3'; x.shadowBlur = 6; x.beginPath(); d.forEach((v, i) => i ? x.lineTo(X(i), Y(v)) : x.moveTo(X(i), Y(v))); x.stroke(); x.shadowBlur = 0;
  x.strokeStyle = '#888'; x.setLineDash([4, 4]); x.beginPath(); x.moveTo(0, H / 2); x.lineTo(W, H / 2); x.stroke(); x.setLineDash([]);
}

// ---------- боты ----------
[['vasya', 'Вася (новичок)', 600], ['dasha', 'Даша', 900], ['prof', 'Профессор', 1400], ['tigran', 'Тигран', 1900], ['ivan', 'Мастер Иван', 2200], ['fischer', 'Фишер-бот', 2500], ['gm', 'Гроссмейстер', 2900], ['robot', 'Робот-убийца', 3000]].forEach(([id, name, elo], i) => {
  if (BOTS[id]) return;
  BOTS[id] = { name, elo, show: String(elo), av: 'data:image/svg+xml,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" rx="10" fill="hsl(${i * 45},60%,40%)"/><text x="32" y="43" font-size="32" font-family="Arial" font-weight="bold" text-anchor="middle" fill="#fff">${name[0]}</text></svg>`), style: 'engine', group: 'новые' };
  if (typeof BOT_ORDER !== 'undefined' && !BOT_ORDER.includes(id)) BOT_ORDER.push(id);
});

// ---------- интерфейс ----------
const btn = document.createElement('button'); btn.id = 'bxb'; btn.innerHTML = '<img src="a/ic/brilliant.png" alt="">'; document.body.appendChild(btn);
const panel = document.createElement('div'); panel.id = 'bxp'; document.body.appendChild(panel);
const tEl = document.createElement('div'); tEl.id = 'bxt'; document.body.appendChild(tEl);
const fin = document.createElement('input'); fin.type = 'file'; fin.multiple = true; fin.style.display = 'none'; document.body.appendChild(fin);
let tab = 'v', rep = null;
const TABS = { e: '🎬 Эдиты', v: '🎯 События', z: '🤪 Безумие', b: '🎨 Доска', a: '🏆 Ачивки', h: '📜 История' };
const chip = (t, on, a, v) => `<button class="${on ? 'on' : ''}" data-a="${a}" data-v="${v}">${t}</button>`;
const CUTS = [0, 3, 8, 20, 40];
function tabHTML() {
  if (tab === 'e') {
    return Object.entries(CATS).map(([c, [t]]) => `<div class="pn"><h3>${t}</h3>` + pool(c).map(f => `<div class="row"><span>${f.site ? '🌐 ' : ''}${esc(f.name)}</span>${f.site ? '' : `<button class="x" data-a="del" data-v="${f.id}">Удалить</button>`}</div>`).join('') + `<button data-a="add" data-v="${c}">+ Добавить своё</button></div>`).join('') +
      `<div class="pn"><h3>🎁 Шанс секретного эдита на ход</h3><div class="chips">${[0, 0.03, 0.1, 0.2].map(v => chip(v * 100 + '%', cfg.secret === v, 'sec', v)).join('')}</div></div>` +
      `<div class="pn"><h3>🎞 Режим нарезок (нажми на экран, чтобы остановить)</h3><div class="chips">${[30, 100, 300, 0].map(n => `<button class="g" data-a="mont" data-v="${n}">${n || '∞'}</button>`).join('')}</div></div>`;
  }
  if (tab === 'v') {
    return `<div class="pn"><h3>Свои крики вместо встроенных</h3><div class="chips">${chip(cfg.own ? 'ВКЛ' : 'выкл', cfg.own, 'own', 1)}</div><div class="hint">Если включить, встроенные крики стримера на каждый ход выключаются, и стример орёт только там, где ты включил 🎤.</div></div>` +
      `<div class="pn"><h3>Когда что срабатывает</h3><div class="hint">🎤 крик стримера · ✂ нарезка (число клипов) · 🎬 эдит</div>` +
      EVS.map(([k, t]) => { const v = cfg.ev[k]; return `<div class="row"><span>${t}</span><span class="chips">${chip('🎤', v.s, 'evs', k)}${chip('✂ ' + v.c, v.c > 0, 'evc', k)}${chip('🎬', v.e, 'eve', k)}</span></div>`; }).join('') + '</div>';
  }
  if (tab === 'z') {
    const z = cfg.cz, FX = { shake: 'Тряска', spin: 'Поворот', hue: 'Радуга', rain: 'Дождь эмодзи', meme: 'Мем-надписи' };
    return `<div class="pn"><h3>Режим безумия</h3><div class="chips">${chip(z.on ? 'ВКЛ' : 'выкл', z.on, 'czon', 1)}</div></div>` +
      `<div class="pn"><h3>Шанс безумия на ход</h3><div class="chips">${[10, 25, 50, 75, 100].map(v => chip(v + '%', z.p === v, 'czp', v)).join('')}</div></div>` +
      `<div class="pn"><h3>Эффекты</h3><div class="chips">${Object.entries(FX).map(([k, t]) => chip(t, z.fx[k], 'czfx', k)).join('')}</div></div>` +
      `<div class="pn"><h3>🎤 Шанс крика в безумии</h3><div class="chips">${[0, 25, 50, 100].map(v => chip(v + '%', z.scream === v, 'czs', v)).join('')}</div></div>` +
      `<div class="pn"><h3>✂ Шанс нарезки в безумии</h3><div class="chips">${[0, 25, 50, 100].map(v => chip(v + '%', z.cut === v, 'czc', v)).join('')}</div><h3>Размер нарезки (клипов)</h3><div class="chips">${[3, 5, 10, 20].map(v => chip(v, z.cutN === v, 'czn', v)).join('')}</div></div>` +
      `<button class="g" data-a="test">▶ Тест безумия</button>`;
  }
  if (tab === 'b') {
    const o = (m, cur, a) => Object.keys(m).map(k => chip(k, k === cur, a, k)).join('');
    return `<div class="pn"><h3>Цвет доски</h3><div class="chips">${o(BT, cfg.board, 'bt')}</div></div><div class="pn"><h3>Стиль фигур</h3><div class="chips">${o(PT, cfg.piece, 'pt')}</div></div><div class="pn"><h3>Эффекты (конфетти, тряска)</h3><div class="chips">${chip(cfg.fx ? 'ВКЛ' : 'выкл', cfg.fx, 'fx', 1)}</div></div>`;
  }
  if (tab === 'a') return `<div class="pn"><h3>Достижения ${Object.keys(ach).length}/${Object.keys(ACH).length}</h3>` + Object.entries(ACH).map(([k, v]) => `<div class="row"><span>${ach[k] ? '🏆' : '🔒'} ${v}</span></div>`).join('') + '</div>';
  return `<div class="pn"><h3>История партий (${hist.length})</h3>` + (rep ? replayHTML() : hist.map((x, i) => `<div class="row"><span>${new Date(x.t).toLocaleString()} · ${esc(x.bot)} · ${esc(x.res)} · ${x.moves.length} п.</span><button data-a="rep" data-v="${i}">▶</button></div>`).join('') || '<div class="row">Пока пусто</div>') + '</div>';
}
function R() {
  panel.innerHTML = '<div class="sh"><div class="tabs">' + Object.entries(TABS).map(([k, t]) => chip(t, tab === k, 'tab', k)).join('') + '</div>' + tabHTML() + '<button class="x" data-a="close">✕ Закрыть</button></div>';
  if (tab === 'h' && rep) drawGraph(rep.g.ev.length ? rep.g.ev.slice(0, rep.i + 1) : undefined);
}
function replayHTML() {
  const c = new Chess(); for (let i = 0; i < rep.i; i++) c.move(rep.g.moves[i]);
  const U = { p: '♟', n: '♞', b: '♝', r: '♜', q: '♛', k: '♚', P: '♙', N: '♘', B: '♗', R: '♖', Q: '♕', K: '♔' }; let cells = '';
  for (let r = 0; r < 8; r++) for (let f = 0; f < 8; f++) { const p = c.get('abcdefgh'[f] + (8 - r)); cells += `<div style="background:${(r + f) % 2 ? '#779556' : '#ebecd0'};color:${p && p.color === 'w' ? '#fff' : '#000'};text-shadow:${p && p.color === 'w' ? '0 0 2px #000,0 0 2px #000' : 'none'}">${p ? U[p.type] : ''}</div>`; }
  return `<div class="row"><span>${esc(rep.g.bot)} — ${esc(rep.g.res)}</span><button data-a="repx">К списку</button></div><div id="bxrb">${cells}</div><div class="chips" style="justify-content:center"><button data-a="rp" data-v="-1">◀</button><span>${rep.i}/${rep.g.moves.length} ${rep.i ? esc(rep.g.moves[rep.i - 1]) : ''}</span><button data-a="rp" data-v="1">▶</button></div>`;
}
panel.addEventListener('click', async e => {
  if (e.target === panel) { panel.style.display = 'none'; return; }
  const b = e.target.closest('button'); if (!b) return; const a = b.dataset.a, v = b.dataset.v;
  if (a === 'close') { panel.style.display = 'none'; return; }
  if (a === 'tab') tab = v;
  if (a === 'add') { fin.dataset.cat = v; fin.accept = CATS[v][1]; fin.click(); return; }
  if (a === 'del') { await tx('readwrite', s => s.delete(+v)); await reload(); }
  if (a === 'sec') cfg.secret = +v;
  if (a === 'mont') { panel.style.display = 'none'; montage(+v); return; }
  if (a === 'own') { cfg.own = !cfg.own; applyOwn(); }
  if (a === 'evs') cfg.ev[v].s = cfg.ev[v].s ? 0 : 1;
  if (a === 'eve') cfg.ev[v].e = cfg.ev[v].e ? 0 : 1;
  if (a === 'evc') cfg.ev[v].c = CUTS[(CUTS.indexOf(cfg.ev[v].c) + 1) % CUTS.length];
  if (a === 'czon') cfg.cz.on = !cfg.cz.on;
  if (a === 'czp') cfg.cz.p = +v; if (a === 'czs') cfg.cz.scream = +v; if (a === 'czc') cfg.cz.cut = +v; if (a === 'czn') cfg.cz.cutN = +v;
  if (a === 'czfx') cfg.cz.fx[v] = cfg.cz.fx[v] ? 0 : 1;
  if (a === 'test') { panel.style.display = 'none'; setTimeout(crazyMove, 200); return; }
  if (a === 'bt') cfg.board = v; if (a === 'pt') cfg.piece = v; if (a === 'fx') cfg.fx = !cfg.fx;
  if (a === 'rep') rep = { g: hist[+v], i: 0 }; if (a === 'repx') rep = null;
  if (a === 'rp') rep.i = Math.max(0, Math.min(rep.g.moves.length, rep.i + +v));
  SV('cfg', cfg); applyBoard(); R();
});
fin.onchange = async () => { for (const f of fin.files) await tx('readwrite', s => s.add({ cat: fin.dataset.cat, name: f.name, blob: f })); fin.value = ''; await reload(); tab = 'e'; R(); toast('Добавлено'); };
btn.onclick = () => { panel.style.display = 'flex'; R(); };
const side = document.querySelector('.side'), stats = g('stats');
if (side) { const after = stats && stats.closest('.panel'); after ? after.after(gp) : side.appendChild(gp); }
Promise.all([loadSite(), reload()]).then(() => { applyBoard(); drawGraph(); if (cfg.own) applyOwn(); });
})();

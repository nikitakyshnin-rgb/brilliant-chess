(() => {
const g = id => document.getElementById(id);
const LS = k => { try { return JSON.parse(localStorage.getItem('bx_' + k)); } catch (e) { return null; } };
const SV = (k, v) => localStorage.setItem('bx_' + k, JSON.stringify(v));
const pick = a => a[Math.floor(Math.random() * a.length)];
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const cfg = Object.assign({ board: 'classic', piece: 'normal', crazy: false, secret: 0.03, fx: true }, LS('cfg') || {});
const ach = LS('ach') || {};
let hist = LS('hist') || [];
const BUILTIN = ['a/edit.mp4', 'a/levy_edit.mp4', 'a/magnus_edit.mp4'];
const mateOn = () => { const m = g('mate'); return !!m && getComputedStyle(m).display !== 'none'; };
const over = () => { try { return game.game_over(); } catch (e) { return false; } };
const sndBusy = () => { try { return Object.values(SND).some(a => !a.paused); } catch (e) { return false; } };

// ---------- хранилище файлов (IndexedDB) ----------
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

// ---------- стили ----------
const st = document.createElement('style');
st.textContent = `
#bxb{position:fixed;right:12px;bottom:12px;z-index:250;width:48px;height:48px;border-radius:50%;font-size:22px;padding:0;background:#81b64c;box-shadow:0 4px 0 #45753c}
#bxp{position:fixed;inset:0;z-index:260;background:rgba(0,0,0,.8);display:none;justify-content:center;align-items:flex-start;overflow-y:auto;padding:10px}
#bxp .in{background:#262421;border-radius:10px;padding:12px;width:100%;max-width:520px;display:flex;flex-direction:column;gap:8px}
#bxp details{background:#302e2b;border-radius:8px;padding:8px}#bxp summary{font-weight:700;cursor:pointer;padding:4px}
#bxp .r{display:flex;justify-content:space-between;align-items:center;gap:6px;background:#3c3a37;border-radius:6px;padding:6px 8px;margin-top:4px;font-size:13px}
#bxp button{padding:7px 10px;font-size:13px}#bxp .gr{display:flex;flex-wrap:wrap;gap:6px;margin-top:6px}
#bxp button.on{background:#81b64c}
#bxv{position:fixed;inset:0;z-index:90;background:#000;display:none;align-items:center;justify-content:center}
#bxv video{max-width:100%;max-height:100%}
#bxv .cap{position:absolute;top:10px;left:0;right:0;text-align:center;font-weight:900;font-size:clamp(20px,6vw,44px);color:#fff;text-shadow:0 0 8px #000,2px 2px #f0f}
#bxt{position:fixed;left:50%;top:14px;transform:translateX(-50%);z-index:400;background:#fff;color:#222;padding:10px 16px;border-radius:10px;font-weight:700;display:none;box-shadow:0 4px 16px rgba(0,0,0,.5)}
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

// ---------- уведомления, эффекты ----------
let tt; function toast(s) { const t = g('bxt'); t.textContent = s; t.style.display = 'block'; clearTimeout(tt); tt = setTimeout(() => t.style.display = 'none', 3000); }
function rain(chars, n = 30) { for (let i = 0; i < n; i++) { const e = document.createElement('div'); e.className = 'bxe'; e.textContent = pick(chars); e.style.left = Math.random() * 100 + 'vw'; e.style.animationDelay = Math.random() * .8 + 's'; document.body.appendChild(e); setTimeout(() => e.remove(), 3500); } }
function anim(el, c, ms = 1300) { if (!el) return; el.classList.remove(c); void el.offsetWidth; el.classList.add(c); setTimeout(() => el.classList.remove(c), ms); }
function award(id, name) { if (ach[id]) return; ach[id] = Date.now(); SV('ach', ach); toast('🏆 Достижение: ' + name); if (cfg.fx) rain(['🏆', '⭐'], 14); }
const ACH = { first_br: 'Первый бриллиант', br3: 'Ювелир: 3 бриллианта за партию', blunder_win: 'Победа после собственного зевка', fast: 'Мат быстрее 20 ходов', knight_mate: 'Мат конём', pawn_mate: 'Мат пешкой', underpromo: 'Превращение пешки в коня', giant: 'Победа над ботом 2400+', stale: 'Пат', games10: '10 партий сыграно', blunder5: 'Фестиваль зевков: 5 за партию', crazy_win: 'Победа в режиме безумия', secret_seen: 'Увидел секретный эдит' };

// ---------- воспроизведение эдитов ----------
const ov = document.createElement('div'); ov.id = 'bxv'; ov.innerHTML = '<video playsinline></video><div class="cap"></div>'; document.body.appendChild(ov);
const mv = ov.querySelector('video'), cap = ov.querySelector('.cap');
let mOn = false, mt, va = null;
function stopM() { mOn = false; clearTimeout(mt); mv.pause(); mv.onended = null; mv.onloadedmetadata = null; mv.onerror = null; mv.style.cssText = ''; ov.style.display = 'none'; cap.textContent = ''; }
ov.onclick = stopM;
function quiet() { try { stopScreams(); } catch (e) {} if (va) { try { va.pause(); } catch (e) {} va = null; } }
function playEdit(cat) {
  if (mOn || mateOn() || over()) return false;
  const f = pick(pool(cat)); if (!f) return false;
  quiet();
  mOn = true; cap.textContent = ''; mv.style.cssText = ''; mv.src = urlOf(f); mv.muted = !!muted; mv.currentTime = 0;
  ov.style.display = 'flex'; mv.onended = stopM; mv.onerror = stopM; mv.play().catch(stopM); return true;
}
function montage(n) {
  const srcs = [...new Set(Object.keys(CATS).filter(c => c !== 'voice').flatMap(c => pool(c)).map(urlOf))];
  stopM(); quiet(); mOn = true; ov.style.display = 'flex'; let k = 0;
  const MEM = ['WOW', 'БРУУУ', 'НЕЕЕТ', 'СИГМА', 'GG', '!!', 'ЗЕВОК', 'BRILLIANT', 'АХАХА'];
  const cut = () => {
    if (!mOn) return; if (n && k >= n) return stopM(); k++;
    mv.muted = !!muted; mv.src = pick(srcs);
    mv.onloadedmetadata = () => {
      const d = mv.duration || 1; mv.currentTime = Math.random() * Math.max(0, d - 1);
      mv.style.transform = `scale(${1 + Math.random() * .6}) scaleX(${Math.random() < .3 ? -1 : 1}) rotate(${Math.random() < .2 ? 180 : 0}deg)`;
      mv.style.filter = `hue-rotate(${Math.floor(Math.random() * 360)}deg) saturate(${1 + Math.random() * 2})`;
      cap.textContent = k + (n ? '/' + n : '') + ' ' + pick(MEM); mv.play().catch(() => {});
      clearTimeout(mt); mt = setTimeout(cut, 300 + Math.random() * 600);
    };
    mv.onerror = () => { clearTimeout(mt); mt = setTimeout(cut, 60); };
  };
  cut();
}
function voice() {
  if (muted || mOn || mateOn() || over() || sndBusy()) return;
  const f = pick(pool('voice')); if (!f) return;
  if (va) { try { va.pause(); } catch (e) {} }
  va = new Audio(urlOf(f)); va.play().catch(() => {});
}

// ---------- безумие ----------
function crazyMove() {
  if (over() || mateOn() || mOn) return;
  const b = g('board'), r = Math.floor(Math.random() * 7);
  if (r === 0) anim(b, 'bxshake'); else if (r === 1) anim(b, 'bxspin', 900); else if (r === 2) anim(document.body, 'bxhue');
  else if (r === 3) rain(['🤡', '💀', '🔥', '😂', '🗿', '🍌', '👽'], 40); else if (r === 4) { toast(pick(['БРУУУ', 'СИГМА 🗿', 'НЕЕЕТ!!', 'ЭТО ЗЕВОК?', 'WOW!!', 'ОООО ДА'])); }
  else if (r === 5) voice(); else if (Math.random() < .5) montage(5);
}

// ---------- отслеживание партии ----------
const hc = () => typeof humanColor === 'function' ? humanColor() : 'w';
let last = 0, queue = [], saved = false, snap = [], sBr = 0, sBl = 0, sPromo = false, sHumanBl = false;
function handle(c, i) {
  const mover = i % 2 === 0 ? 'w' : 'b', mine = mover === hc() || opt().opp === 'pvp';
  if (c === 'brilliant') { if (mine) { sBr++; award('first_br', ACH.first_br); if (sBr >= 3) award('br3', ACH.br3); } if (cfg.fx && !over()) rain(['💎', '✨', '🎉'], 30); playEdit('brilliant'); }
  else if (c === 'blunder') { if (mine) { sBl++; sHumanBl = true; if (sBl >= 5) award('blunder5', ACH.blunder5); } if (cfg.fx && !over()) anim(g('board'), 'bxshake'); playEdit('blunder'); }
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
    if (cfg.crazy) award('crazy_win', ACH.crazy_win);
  }
  if (vh.some((m, i) => m.promotion === 'n' && (i % 2 === 0 ? 'w' : 'b') === hc())) award('underpromo', ACH.underpromo);
}
setInterval(() => {
  try {
    if (typeof game === 'undefined') return;
    if (mOn && mateOn()) stopM();
    const n = game.history().length;
    if (n < last) { if (n === 0 && last >= 2 && !saved) { hist.unshift({ t: Date.now(), moves: snap, res: 'Прервана', bot: BOTS[opt().bot] ? BOTS[opt().bot].name : '?', ev: [] }); hist = hist.slice(0, 50); SV('hist', hist); } if (n === 0) { saved = false; sBr = sBl = 0; sHumanBl = false; } queue = queue.filter(x => x.i < n); last = n; }
    if (n > last) {
      if (last === 0) { saved = false; sBr = sBl = 0; sHumanBl = false; }
      for (let i = last; i < n; i++) queue.push({ i, t: Date.now() });
      last = n; if (cfg.crazy) crazyMove();
      if (Math.random() < cfg.secret && playEdit('secret')) award('secret_seen', ACH.secret_seen);
    }
    queue = queue.filter(q => { const c = cls[q.i]; if (c) { handle(c, q.i); return false; } return Date.now() - q.t < 8000; });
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
  x.strokeStyle = '#81b64c'; x.lineWidth = 2; x.beginPath(); d.forEach((v, i) => i ? x.lineTo(X(i), Y(v)) : x.moveTo(X(i), Y(v))); x.stroke();
  x.strokeStyle = '#888'; x.setLineDash([4, 4]); x.beginPath(); x.moveTo(0, H / 2); x.lineTo(W, H / 2); x.stroke(); x.setLineDash([]);
}

// ---------- боты ----------
[['vasya', 'Вася (новичок)', 600], ['dasha', 'Даша', 900], ['prof', 'Профессор', 1400], ['tigran', 'Тигран', 1900], ['ivan', 'Мастер Иван', 2200], ['fischer', 'Фишер-бот', 2500], ['gm', 'Гроссмейстер', 2900], ['robot', 'Робот-убийца', 3000]].forEach(([id, name, elo], i) => {
  if (BOTS[id]) return;
  BOTS[id] = { name, elo, show: String(elo), av: 'data:image/svg+xml,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" rx="10" fill="hsl(${i * 45},60%,40%)"/><text x="32" y="43" font-size="32" font-family="Arial" font-weight="bold" text-anchor="middle" fill="#fff">${name[0]}</text></svg>`), style: 'engine', group: 'новые' };
  if (typeof BOT_ORDER !== 'undefined' && !BOT_ORDER.includes(id)) BOT_ORDER.push(id);
});

// ---------- интерфейс ----------
const btn = document.createElement('button'); btn.id = 'bxb'; btn.textContent = '🎛'; document.body.appendChild(btn);
const panel = document.createElement('div'); panel.id = 'bxp'; document.body.appendChild(panel);
const tEl = document.createElement('div'); tEl.id = 'bxt'; document.body.appendChild(tEl);
const fin = document.createElement('input'); fin.type = 'file'; fin.multiple = true; fin.style.display = 'none'; document.body.appendChild(fin);
let openD = {}, rep = null;
function R() {
  const opts = (o, cur, a) => Object.keys(o).map(k => `<button class="${k === cur ? 'on' : ''}" data-a="${a}" data-v="${k}">${k}</button>`).join('');
  let h = '<div class="in"><button data-a="close">✕ Закрыть</button>';
  h += `<details data-k="e" ${openD.e ? 'open' : ''}><summary>🎬 Эдиты, голоса, секреты</summary>` + Object.entries(CATS).map(([c, [t]]) =>
    `<div style="margin-top:6px"><b>${t}</b>` + pool(c).map(f => `<div class="r"><span>${f.site ? '🌐 ' : ''}${esc(f.name)}</span>${f.site ? '' : `<button data-a="del" data-v="${f.id}">Удалить</button>`}</div>`).join('') + `<button data-a="add" data-v="${c}" style="margin-top:4px">+ Добавить своё</button></div>`).join('') +
    `<div style="margin-top:6px">Шанс секретного эдита: <b>${Math.round(cfg.secret * 100)}%</b><div class="gr">${[0, 0.03, 0.1, 0.2].map(v => `<button class="${cfg.secret === v ? 'on' : ''}" data-a="sec" data-v="${v}">${v * 100}%</button>`).join('')}</div></div></details>`;
  h += `<details data-k="m" ${openD.m ? 'open' : ''}><summary>🤪 Режимы</summary><div class="gr"><button class="${cfg.crazy ? 'on' : ''}" data-a="crazy">Режим безумия: ${cfg.crazy ? 'ВКЛ' : 'выкл'}</button><button class="${cfg.fx ? 'on' : ''}" data-a="fx">Эффекты: ${cfg.fx ? 'вкл' : 'выкл'}</button></div><div style="margin-top:6px">Режим нарезок (нажми на экран, чтобы остановить):</div><div class="gr">${[30, 100, 300, 0].map(n => `<button data-a="mont" data-v="${n}">${n || '∞'}</button>`).join('')}</div></details>`;
  h += `<details data-k="a" ${openD.a ? 'open' : ''}><summary>🏆 Достижения (${Object.keys(ach).length}/${Object.keys(ACH).length})</summary>` + Object.entries(ACH).map(([k, v]) => `<div class="r"><span>${ach[k] ? '🏆' : '🔒'} ${v}</span></div>`).join('') + '</details>';
  h += `<details data-k="h" ${openD.h ? 'open' : ''}><summary>📜 История партий (${hist.length})</summary>` + (rep ? replayHTML() : hist.map((x, i) => `<div class="r"><span>${new Date(x.t).toLocaleString()} · ${esc(x.bot)} · ${esc(x.res)} · ${x.moves.length} п.</span><button data-a="rep" data-v="${i}">▶</button></div>`).join('') || '<div class="r">Пока пусто</div>') + '</details>';
  h += `<details data-k="b" ${openD.b ? 'open' : ''}><summary>🎨 Доска и фигуры</summary>Доска:<div class="gr">${opts(BT, cfg.board, 'bt')}</div>Фигуры:<div class="gr">${opts(PT, cfg.piece, 'pt')}</div></details></div>`;
  panel.innerHTML = h;
  if (rep) drawGraph(rep.g.ev.length ? rep.g.ev.slice(0, rep.i + 1) : undefined);
}
function replayHTML() {
  const c = new Chess(); for (let i = 0; i < rep.i; i++) c.move(rep.g.moves[rep.i > 0 ? i : 0]);
  const U = { p: '♟', n: '♞', b: '♝', r: '♜', q: '♛', k: '♚', P: '♙', N: '♘', B: '♗', R: '♖', Q: '♕', K: '♔' }; let cells = '';
  for (let r = 0; r < 8; r++) for (let f = 0; f < 8; f++) { const p = c.get('abcdefgh'[f] + (8 - r)); cells += `<div style="background:${(r + f) % 2 ? '#779556' : '#ebecd0'};color:${p && p.color === 'w' ? '#fff' : '#000'};text-shadow:${p && p.color === 'w' ? '0 0 2px #000,0 0 2px #000' : 'none'}">${p ? U[p.type] : ''}</div>`; }
  return `<div class="r"><span>${esc(rep.g.bot)} — ${esc(rep.g.res)}</span><button data-a="repx">К списку</button></div><div id="bxrb">${cells}</div><div class="gr" style="justify-content:center"><button data-a="rp" data-v="-1">◀</button><span>${rep.i}/${rep.g.moves.length} ${rep.i ? esc(rep.g.moves[rep.i - 1]) : ''}</span><button data-a="rp" data-v="1">▶</button></div>`;
}
panel.addEventListener('toggle', e => { const k = e.target.dataset && e.target.dataset.k; if (k) openD[k] = e.target.open; }, true);
panel.addEventListener('click', async e => {
  const b = e.target.closest('button'); if (!b) return; const a = b.dataset.a, v = b.dataset.v;
  if (a === 'close') { panel.style.display = 'none'; return; }
  if (a === 'add') { fin.dataset.cat = v; fin.accept = CATS[v][1]; fin.click(); return; }
  if (a === 'del') { await tx('readwrite', s => s.delete(+v)); await reload(); }
  if (a === 'sec') { cfg.secret = +v; }
  if (a === 'crazy') cfg.crazy = !cfg.crazy; if (a === 'fx') cfg.fx = !cfg.fx;
  if (a === 'mont') { panel.style.display = 'none'; montage(+v); return; }
  if (a === 'bt') cfg.board = v; if (a === 'pt') cfg.piece = v;
  if (a === 'rep') rep = { g: hist[+v], i: 0 }; if (a === 'repx') rep = null;
  if (a === 'rp') rep.i = Math.max(0, Math.min(rep.g.moves.length, rep.i + +v));
  SV('cfg', cfg); applyBoard(); R();
});
fin.onchange = async () => { for (const f of fin.files) await tx('readwrite', s => s.add({ cat: fin.dataset.cat, name: f.name, blob: f })); fin.value = ''; await reload(); openD.e = true; R(); toast('Добавлено'); };
btn.onclick = () => { panel.style.display = 'flex'; R(); };
const side = document.querySelector('.side'), stats = g('stats');
if (side) { const after = stats && stats.closest('.panel'); after ? after.after(gp) : side.appendChild(gp); }
Promise.all([loadSite(), reload()]).then(() => { applyBoard(); drawGraph(); });
})();

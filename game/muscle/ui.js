/* 근육 키우기 시뮬레이터: DOM, input, main loop. */
(function (G) {
'use strict';
var doc = G.document, MU = G.MU3, V = G.MUV, m = MU.math;
if (!doc || !doc.getElementById('cv')) return;
var KEY = 'muscleUp3d.v1', HINT_KEY = 'muscleUp3d.hints';
function $(id) { return doc.getElementById(id); }
function el(tag, cls, html) { var e = doc.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; }
function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }

/* ---------------- state ---------------- */
var W, U = { hover: null, active: null, coarse: false, reduced: false, sound: false, undo: [], drag: null, pinch: null,
  rec: null, rep: null, replay: null, auto: false, pop: null, panelT: 0, saveT: 0, hintI: 0, hintT: 0, hintOn: true, modal: null, tt: null, ttDrag: null };
try { U.reduced = !!(G.matchMedia && G.matchMedia('(prefers-reduced-motion: reduce)').matches); } catch (err) { }
try { U.coarse = !!(G.matchMedia && G.matchMedia('(pointer: coarse)').matches); } catch (err) { }

function resetFlag() {
  try { return /(^|[?&])reset=1(&|$)/.test(String(G.location && G.location.search || '').replace(/^\?/, '')); } catch (err) { return false; }
}
function load() {
  var ok = false;
  if (resetFlag()) {
    try { G.localStorage.removeItem(KEY); G.localStorage.removeItem(HINT_KEY); } catch (err) { }
    try { if (G.history && G.history.replaceState) G.history.replaceState(null, '', String(G.location.pathname || '') + String(G.location.hash || '')); } catch (err) { }
  } else {
    try { var raw = G.localStorage.getItem(KEY); if (raw) ok = MU.importState(JSON.parse(raw)); } catch (err) { ok = false; }
  }
  if (!ok) MU.newWorld();
  W = MU.world(); W.reduced = U.reduced; W.ev = [];
}
// once this tab has saved, a missing key means storage was cleared from outside: stop writing until reload
function save() {
  try {
    if (U.stopSave) return;
    if (U.savedOnce && G.localStorage.getItem(KEY) === null) { U.stopSave = true; return; }
    G.localStorage.setItem(KEY, JSON.stringify(MU.exportState())); U.savedOnce = true;
  } catch (err) { }
  W.dirty = false;
}

/* ---------------- sound (off by default) ---------------- */
var AC = null;
function beep(f, d, type, vol) {
  if (!U.sound) return;
  try {
    AC = AC || new (G.AudioContext || G.webkitAudioContext)();
    var o = AC.createOscillator(), g = AC.createGain(), t = AC.currentTime;
    o.type = type || 'square'; o.frequency.setValueAtTime(f, t);
    g.gain.setValueAtTime(vol || 0.06, t); g.gain.exponentialRampToValueAtTime(0.0001, t + d);
    o.connect(g); g.connect(AC.destination); o.start(t); o.stop(t + d + 0.02);
  } catch (err) { }
}

/* ---------------- toasts, hints, popups ---------------- */
function toast(html, cls, ms) {
  var box = $('toasts'), t = el('div', 'toast card ' + (cls || ''), html);
  box.appendChild(t); while (box.children.length > 3) box.removeChild(box.firstChild);
  setTimeout(function () { if (t.parentNode) t.parentNode.removeChild(t); }, ms || 2200);
}
var HINTS = ['손·발·골반·가슴·머리의 동그라미를 끌어 보세요', U.coarse ? '왼쪽 아래 조이스틱으로 걷고, 끝까지 밀면 달려요' : 'W A S D로 걷기, Shift는 달리기, 스페이스는 점프, E는 앞의 기구 쓰기', '빈 곳을 끌면 카메라가 돌아요. 두 손가락이나 휠로 확대', '기구를 탭하면 메뉴가 떠요. 꾹 누른 채 끌면 자리를 옮겨요', '아래 기구함에서 새 기구를 꺼내요', '손을 무게 위에 놓고 떼면 잡혀요. 손을 탭하면 놓아요'];
function hints(dt) {
  if (!U.hintOn) return;
  U.hintT -= dt;
  if (U.hintT <= 0) {
    if (U.hintI >= HINTS.length) { U.hintOn = false; $('hint').classList.add('hide'); try { G.localStorage.setItem(HINT_KEY, '1'); } catch (err) { } return; }
    $('hint').textContent = HINTS[U.hintI++]; $('hint').classList.remove('hide'); U.hintT = 5.5;
  }
}
function gainPop(k, pct) {
  var P = V.project(V.musclePoint(W, k)), fx = $('fx');
  var x = Math.max(40, Math.min(V.w - 40, P.x)), y = Math.max(30, Math.min(V.h - 30, P.y));
  var g = el('div', 'gain', esc(MU.MUS.filter(function (q) { return q.k === k; })[0].n) + ' +' + (pct < 10 ? pct.toFixed(1) : Math.round(pct)) + '%');
  g.style.left = x + 'px'; g.style.top = y + 'px'; fx.appendChild(g);
  setTimeout(function () { if (g.parentNode) g.parentNode.removeChild(g); }, U.reduced ? 1600 : 2300);
}
function events() {
  var evs = W.ev; W.ev = [];
  evs.forEach(function (e) {
    switch (e.type) {
      case 'rep': $('repN').textContent = W.reps; if (e.name) $('now').textContent = e.name + ' ' + e.count + '회'; beep(660, 0.06); break;
      case 'discover': toast('발견! ' + esc(e.name) + '<small>' + esc(e.mus) + '</small>', 'big', 3200); $('now').textContent = e.name; beep(880, 0.12); setTimeout(function () { beep(1175, 0.16); }, 120); updateDexN(); break;
      case 'invent': toast('이름 없는 운동 발견!<small>' + esc(e.name) + '</small>', 'blue', 3200); $('now').textContent = e.name; beep(520, 0.12); setTimeout(function () { beep(780, 0.14); }, 120); updateDexN(); break;
      case 'gain': gainPop(e.k, e.pct); break;
      case 'wince': toast('허리 조심!! 끄응', 'big'); beep(180, 0.2, 'sawtooth'); break;
      case 'tip': toast(e.back ? '벌러덩!' : '앞으로 쿵!'); beep(120, 0.25, 'triangle', 0.1); break;
      case 'break': toast('손발이 떨어졌다!'); break;
      case 'need': toast(esc(e.what) + '가 없어요. 기구함에서 꺼내 주세요'); break;
      case 'grab': case 'grip': case 'back': beep(440, 0.05); $('now').textContent = ''; break;
      case 'unlock': toast('날개뼈 고정을 풀었어요'); lockBtns(); break;
      case 'trunkHold': if (now() - (U.trunkT || -1e9) < 2500) break; U.trunkT = now(); toast('누워서 들고 있을 땐 몸통이 그대로예요. 놓거나 서기를 눌러요'); break;
      case 'drop': beep(300, 0.05); $('now').textContent = ''; break;
      case 'posture': case 'reset': $('now').textContent = ''; break;
      case 'getup': if (!U.getupTold) { U.getupTold = true; toast('일어나서 움직여요'); } break;
      case 'pant': toast('헉헉... 숨 좀 돌리고요', 'blue'); beep(200, 0.2, 'triangle'); break;
    }
  });
}

/* ---------------- muscle panel ---------------- */
U.open = {};
var INNER_NOTE = '안쪽 가슴만 따로 키울 수는 없어요. "끝까지 모은 수축"은 가슴이 가장 짧게 조여진 순간을 보여 줄 뿐이에요.';
function panel() {
  var byP = {}, over = false;
  MU.MUS.forEach(function (q) {
    var M = W.mus[q.k], a = Math.max(M.act[0], M.act[1]), f = Math.max(M.fat[0], M.fat[1]);
    if (a > 1) over = true;
    var g = byP[q.p] || (byP[q.p] = { p: q.p, n: MU.PNAME[q.p], a: 0, f: 0, kids: [] });
    g.kids.push({ k: q.k, n: q.n, a: a, f: f });
    if (a > g.a) { g.a = a; g.top = q.n; } g.f = Math.max(g.f, f);
  });
  var list = Object.keys(byP).map(function (k) { return byP[k]; }).filter(function (g) { return g.a > 0.05; }).sort(function (x, y) { return y.a - x.a; }).slice(0, U.coarse ? 4 : 6);
  var tired = MU.MUS.map(function (q) { var M = W.mus[q.k]; return { n: q.n, f: Math.max(M.fat[0], M.fat[1]) }; }).filter(function (q) { return q.f > 0.35; }).sort(function (a, b) { return b.f - a.f; });
  function row(cls, label, a, f, pk) {
    var w = Math.min(100, a / 1.2 * 100), mx = a > 1, ft = f > 0.5;
    return '<div class="mrow ' + cls + (mx ? ' max' : '') + (ft ? ' tired' : '') + '"' + (pk ? ' data-p="' + pk + '"' : '') + '><span>' + label + '</span><span class="mbar"><i style="width:' + w.toFixed(0) + '%"></i><em style="width:' + Math.round(f * 100) + '%"></em></span><span class="pc">' + (mx ? '한계' : Math.round(a * 100) + '%') + '</span></div>';
  }
  var box = $('mlist'), h = '';
  if (!list.length) h = '<div class="idle">쉬는 중</div>';
  else h = list.map(function (g) {
    var multi = g.kids.length > 1, open = multi && U.open[g.p];
    var label = esc(g.n) + (multi ? ' <small>' + (open ? '▾' : '›') + ' ' + esc(g.top) + '</small>' : '');
    if (g.p === 'chest' && W.squeeze > 0.3) label += ' <b class="tag">끝까지 모은 수축</b>';
    var out = row('grp' + (multi ? ' multi' : ''), label, g.a, g.f, multi ? g.p : null);
    if (open) g.kids.slice().sort(function (x, y) { return y.a - x.a; }).forEach(function (c) { out += row('sub', esc(c.n), c.a, c.f); });
    return out;
  }).join('');
  if (over || (W.overT != null && W.t - W.overT < 1.5 && list.length)) h += '<div class="weakline">아직 힘이 모자라요</div>';
  var armLoaded = MU.heldEqFor(0) != null || MU.heldEqFor(1) != null;
  var armMoving = (U.drag && U.drag.kind === 'body' && U.drag.part === 'hand') || !!U.replay || now() - (U.armEndT || -1e9) < 1200;
  if (list.length && (W.strain > 0.15 || (armLoaded && armMoving))) {
    var sv = W.strain, lv = sv > 0.7 ? '높음' : (sv > 0.4 ? '보통' : '낮음');
    h += '<div class="strain' + (sv > 0.7 ? ' hi' : '') + '"><span>어깨 부담</span><span class="mbar"><i style="width:' + Math.min(100, sv * 100).toFixed(0) + '%"></i></span><span class="pc">' + lv + '</span></div>';
  }
  var L = W.loco;
  if (L && L.st < 0.97) h += '<div class="stamina' + (L.tired ? ' out' : '') + '"><span>' + (L.tired ? '숨참!' : '숨') + '</span><span class="mbar"><i style="width:' + Math.round(L.st * 100) + '%"></i></span></div>';
  if (tired.length && list.length) h += '<div class="tiredline">지침: ' + tired.slice(0, 2).map(function (q) { return esc(q.n) + ' ' + Math.round(q.f * 100) + '%'; }).join(', ') + '</div>';
  if (box.innerHTML !== h) box.innerHTML = h;
}
$('mlist').addEventListener('click', function (ev) {
  var r = ev.target && ev.target.closest ? ev.target.closest('[data-p]') : null; if (!r || !r.dataset || !r.dataset.p) return;
  U.open[r.dataset.p] = !U.open[r.dataset.p]; panel();
});
function updateDexN() { $('dexN').textContent = Object.keys(W.dex.found).length + W.dex.inv.length; }

/* ---------------- undo ---------------- */
function pushUndo() { U.undo.push(MU.snapshot()); if (U.undo.length > 25) U.undo.shift(); }
function undo() { dismissRep(); var s = U.undo.pop(); if (s && MU.restore(s)) toast('되돌렸어요'); else toast('되돌릴 게 없어요'); if (typeof lockBtns === 'function') lockBtns(); }

/* ---------------- popover for equipment ---------------- */
function openPop(id) {
  var e = MU.eqById(id); if (!e) return closePop();
  var keep = U.pop === id && $('pop').classList.contains('show');
  U.pop = id; U.popPinned = keep;
  var d = MU.EQ[e.type], pop = $('pop'), h = '';
  h += '<h4>' + esc(d.n) + (d.kg ? ' <span>' + e.kg + 'kg</span>' : '') + (e.type === 'legmach' ? ' <span>' + (e.mode === 'ext' ? '익스텐션' : '컬') + '</span>' : '') + '</h4>';
  var acts = MU.actionsFor(e);
  if (acts.length) h += '<div class="acts">' + acts.map(function (a, i) { return '<button data-a="' + a[0] + '" class="' + (i === 0 ? 'red' : '') + '">' + esc(a[1]) + '</button>'; }).join('') + '</div>';
  function row(label, key, val) { return '<div class="row"><span>' + label + ' <b>' + val + '</b></span><span><button data-k="' + key + '" data-d="-1">-</button> <button data-k="' + key + '" data-d="1">+</button></span></div>'; }
  if (d.kg) h += row('무게', 'kg', e.kg + 'kg');
  if (d.ang) h += row('각도', 'ang', (e.ang > 0 ? '+' : '') + e.ang + '°');
  if (d.h) h += row('높이', 'h', Math.round(e.h * 100) + 'cm');
  if (d.h2) { h += row('왼쪽 도르래', 'hL', Math.round(e.hL * 100) + 'cm'); h += row('오른쪽 도르래', 'hR', Math.round(e.hR * 100) + 'cm'); }
  var GWD = { barbell: 0.28, pullbar: 0.27, latpull: 0.40 };
  if (GWD[e.type]) h += row('손 간격', 'gw', Math.round((e.gw || GWD[e.type]) * 200) + 'cm');
  h += '<div class="foot"><button data-k="rot" data-d="1">돌리기</button><button data-x="del">치우기</button><button data-x="close">닫기</button></div>';
  pop.innerHTML = h; pop.classList.add('show');
  if (!keep) placePop();
}
function placePop() {
  if (U.pop == null || U.popPinned) return;
  var e = MU.eqById(U.pop); if (!e) return closePop();
  var pop = $('pop'), P = V.project([e.pos ? e.pos[0] : e.x, (e.pos ? e.pos[1] : 0) + 0.4, e.pos ? e.pos[2] : e.z]);
  var w = pop.offsetWidth || 200, h = pop.offsetHeight || 160;
  var x = Math.max(6, Math.min(V.w - w - 6, P.x + 18)), y = Math.max(6, Math.min(V.h - h - 6, P.y - h / 2));
  pop.style.left = x + 'px'; pop.style.top = y + 'px';
}
function closePop() { U.pop = null; U.popPinned = false; $('pop').classList.remove('show'); }
$('pop').addEventListener('click', function (ev) {
  var b = ev.target.closest('button'); if (!b) return;
  var e = MU.eqById(U.pop); if (!e) return closePop();
  if (b.dataset.a) { stopReplay(true); pushUndo(); MU.doAction(e, b.dataset.a); closePop(); return; }
  if (b.dataset.k) { MU.setParam(e, b.dataset.k, +b.dataset.d); openPop(e.id); return; }
  if (b.dataset.x === 'del') { pushUndo(); MU.removeEq(e); closePop(); toast(MU.EQ[e.type].n + ' 치웠어요'); return; }
  if (b.dataset.x === 'close') closePop();
});

/* ---------------- palette ---------------- */
var PAL_SUB = { barbell: '긴 봉', dumbbell: '한 쌍', kettlebell: '손잡이 공', bench: '각도 조절', mat: '바닥', pullbar: '매달리기', rack: '바 거치', cable: '도르래 둘', pecdeck: '머신', latpull: '머신', legmach: '머신', legpress: '머신' };
function buildPalette() {
  var pal = $('pal');
  MU.EQ_ORDER.forEach(function (t) {
    var b = el('button', '', esc(MU.EQ[t].n) + '<small>' + PAL_SUB[t] + '</small>');
    b.dataset.t = t;
    var st = null;
    b.addEventListener('pointerdown', function (ev) { st = { x: ev.clientX, y: ev.clientY, id: ev.pointerId, moved: false }; try { b.setPointerCapture(ev.pointerId); } catch (err) { } });
    b.addEventListener('pointermove', function (ev) { if (st && Math.hypot(ev.clientX - st.x, ev.clientY - st.y) > 14) st.moved = true; });
    b.addEventListener('pointerup', function (ev) {
      if (!st) return; var s = st; st = null;
      var r = $('cv').getBoundingClientRect(), x = ev.clientX - r.left, y = ev.clientY - r.top;
      if (s.moved && x >= 0 && y >= 0 && x <= r.width && y <= r.height) { var P = V.floorHit(x, y); if (P) return placeEq(t, P[0], P[2]); }
      if (!s.moved) placeEq(t);
    });
    b.addEventListener('pointercancel', function () { st = null; });
    pal.appendChild(b);
  });
}
function placeEq(t, x, z) {
  if (W.eq.length >= 24) { toast('기구가 너무 많아요. 몇 개 치워 주세요'); return; }
  if (x == null) {
    var P = MU.skel(W.body.pose).P, yaw = MU.bodyYaw(), best = null, bs = -1;
    for (var i = 0; i < 16; i++) {
      var a = yaw + i * Math.PI / 8 + 0.4, r = 1.3 + (i % 3) * 0.45, cx = P[0] + Math.sin(a) * r, cz = P[2] + Math.cos(a) * r;
      if (Math.abs(cx) > MU.GYM - 0.5 || Math.abs(cz) > MU.GYM - 0.5) continue;
      var dmin = 9; W.eq.forEach(function (e) { dmin = Math.min(dmin, Math.hypot(e.x - cx, e.z - cz)); });
      if (dmin > bs) { bs = dmin; best = [cx, cz]; }
    }
    best = best || [0, 0]; x = best[0]; z = best[1];
  }
  var fs = MU.freeSpot(t, x, z); x = fs[0]; z = fs[1];
  pushUndo();
  var e = MU.addEq(t, x, z);
  if (e) { toast(MU.EQ[t].n + ' 놓았어요'); openPop(e.id); }
}

/* ---------------- pointer input on the scene ---------------- */
var cv = $('cv'), pts = {};
function local(ev) { var r = cv.getBoundingClientRect(); return { x: ev.clientX - r.left, y: ev.clientY - r.top }; }
function handlePart(k) { return { part: k.replace(/[01]$/, ''), side: /1$/.test(k) ? 1 : 0 }; }
function now() { return performance.now(); }
cv.addEventListener('pointerdown', function (ev) {
  ev.preventDefault();
  if (ev.isPrimary !== false) { pts = {}; U.pinch = null; if (U.drag && U.drag.kind === 'body') endBody(false); U.drag = null; }
  try { cv.setPointerCapture(ev.pointerId); } catch (err) { }
  var p = local(ev); pts[ev.pointerId] = { x: p.x, y: p.y, x0: p.x, y0: p.y, t0: now() };
  if (ev.pointerType === 'touch') { U.coarse = true; touchUI(); }
  var ae = doc.activeElement; if (ae && ae !== doc.body && ae.blur) ae.blur();
  var ids = Object.keys(pts);
  if (U.replay) stopReplay(true);
  if (ids.length === 2) {
    if (U.drag && U.drag.kind === 'body') endBody(false);
    U.drag = null;
    var a = pts[ids[0]], b = pts[ids[1]];
    U.pinch = { d: Math.hypot(a.x - b.x, a.y - b.y), cx: (a.x + b.x) / 2, cy: (a.y + b.y) / 2 };
    return;
  }
  if (ids.length > 2) return;
  closeHintEarly();
  var hk = V.pickHandle(p.x, p.y, U.coarse || ev.pointerType === 'touch' ? 58 : 42);
  if (hk) {
    var hp = handlePart(hk), P0 = V.handleWorld(hk);
    pushUndo();
    MU.dragStart(hp.part, hp.side, P0);
    U.drag = { kind: 'body', key: hk, part: hp.part, side: hp.side, plane: P0.slice(), x0: p.x, y0: p.y, t0: now(), moved: false };
    U.active = hk;
    if (hp.part !== 'gw') beginRecord(hp.part, hp.side); else U.rec = null;
    closePop();
    return;
  }
  var eid = V.pickEq(p.x, p.y);
  // a quick drag over equipment still turns the camera; press and hold first to move the equipment
  U.drag = { kind: 'orbit', x0: p.x, y0: p.y, lx: p.x, ly: p.y, moved: false, pan: ev.button === 2 || ev.shiftKey, eq: eid, t0: now() };
});
cv.addEventListener('contextmenu', function (ev) { ev.preventDefault(); });
cv.addEventListener('lostpointercapture', function (ev) { if (pts[ev.pointerId]) endPointer(ev); });
cv.addEventListener('pointermove', function (ev) {
  var p = local(ev), q = pts[ev.pointerId];
  if (!q) {
    if (ev.pointerType === 'mouse') {
      U.hover = V.pickHandle(p.x, p.y, 30);
      cv.style.cursor = U.hover ? 'grab' : (V.pickEq(p.x, p.y) != null ? 'pointer' : 'default');
    }
    return;
  }
  q.x = p.x; q.y = p.y;
  var ids = Object.keys(pts);
  if (U.pinch && ids.length === 2) {
    var a = pts[ids[0]], b = pts[ids[1]], d = Math.hypot(a.x - b.x, a.y - b.y), cx = (a.x + b.x) / 2, cy = (a.y + b.y) / 2;
    if (d > 10 && U.pinch.d > 10) V.zoom(U.pinch.d / d);
    V.pan(cx - U.pinch.cx, cy - U.pinch.cy);
    U.pinch.d = d; U.pinch.cx = cx; U.pinch.cy = cy;
    return;
  }
  var D = U.drag; if (!D) return;
  var far = Math.hypot(p.x - D.x0, p.y - D.y0) > 6;
  if (D.kind === 'orbit' && D.eq != null && !D.moved && far && now() - D.t0 > 380) {
    var e0 = MU.eqById(D.eq), F0 = V.floorHit(D.x0, D.y0);
    if (e0) { D.kind = 'eq'; D.id = D.eq; D.off = F0 ? [e0.x - F0[0], e0.z - F0[2]] : [0, 0]; }
  }
  if (far) D.moved = true;
  if (D.kind === 'body') {
    cv.style.cursor = 'grabbing';
    var P = V.camPlaneHit(p.x, p.y, D.plane) || D.plane;
    MU.dragMove(P, V.rayAt(p.x, p.y));
    record();
  } else if (D.kind === 'eq' && D.moved) {
    var F = V.floorHit(p.x, p.y), e = MU.eqById(D.id);
    if (F && e) { if (!D.undone) { pushUndo(); D.undone = true; } MU.moveEq(e, F[0] + D.off[0], F[2] + D.off[1]); closePop(); }
  } else if (D.kind === 'orbit') {
    var dx = p.x - D.lx, dy = p.y - D.ly; D.lx = p.x; D.ly = p.y;
    if (D.pan) V.pan(dx, dy); else V.orbit(dx, dy);
  }
});
function endPointer(ev) {
  if (!pts[ev.pointerId]) return;
  delete pts[ev.pointerId];
  if (U.pinch) { if (Object.keys(pts).length < 2) U.pinch = null; U.drag = null; return; }
  var D = U.drag; U.drag = null;
  if (!D) return;
  if (D.kind === 'body') endBody(!D.moved && now() - D.t0 < 350);
  else if (!D.moved && D.eq != null) openPop(D.eq);
  else if (D.kind === 'orbit' && !D.moved) closePop();
}
cv.addEventListener('pointerup', endPointer);
cv.addEventListener('pointercancel', endPointer);
cv.addEventListener('pointerleave', function (ev) { if (ev.pointerType === 'mouse' && !pts[ev.pointerId]) U.hover = null; });
cv.addEventListener('wheel', function (ev) { ev.preventDefault(); V.zoom(Math.exp(ev.deltaY * 0.0012)); }, { passive: false });
function endBody(isTap) {
  var dr = W.body.drag, held = isTap && dr && dr.part === 'hand' ? MU.heldEqFor(dr.side) : null;
  if (dr && dr.part === 'hand') U.armEndT = now();
  if (held != null) { MU.dragEnd('menu'); U.undo.pop(); U.active = null; cv.style.cursor = 'default'; openPop(held); return; }
  MU.dragEnd(isTap); U.active = null; cv.style.cursor = 'default';
  if (isTap) U.undo.pop();
  if (U.rec) U.rec.endT = now() / 1000;
}
function handleTag() {
  var k = U.active || U.hover, el = U.tagEl;
  if (!el) { if (!cv.parentNode || !doc.createElement) return; el = U.tagEl = doc.createElement('div'); el.className = 'htag'; el.setAttribute('aria-hidden', 'true'); cv.parentNode.appendChild(el); }
  if (!k || !/^sc/.test(k) || U.replay) { el.style.display = 'none'; return; }
  var P = V.handleWorld(k); if (!P) { el.style.display = 'none'; return; }
  var q = V.project(P); el.textContent = '어깨 (날개뼈)';
  el.style.display = 'block'; el.style.left = Math.round(cv.offsetLeft + q.x) + 'px'; el.style.top = Math.round(cv.offsetTop + q.y - 30) + 'px';
}
function closeHintEarly() { if (U.hintOn && U.hintI > 2) { U.hintT = Math.min(U.hintT, 1.5); } }

/* ---------------- rep assist: record across drags, detect out-and-back, replay ---------------- */
function beginRecord(part, side) {
  var R = U.rec, t = now() / 1000;
  // keep recording when the same handle is grabbed again soon after (out in one drag, back in the next)
  if (R && R.part === part && R.side === side && R.endT && t - R.endT < 6 && !R.found && R.pts.length) {
    R.t0 += (t - R.endT) - 0.15; R.endT = null; return;
  }
  U.rec = { part: part, side: side, pts: [], t0: t, maxD: 0, maxAct: 0 };
}
function record() {
  var R = U.rec; if (!R) return;
  var P = MU.handlePos(R.part, R.side), t = now() / 1000 - R.t0;
  var a = 0; MU.MUS.forEach(function (q) { a = Math.max(a, W.mus[q.k].act[0], W.mus[q.k].act[1]); });
  R.pts.push({ P: P.slice(), t: t, a: a });
  if (R.pts.length > 900) R.pts.shift();
  R.maxAct = Math.max(R.maxAct, a);
  var d = m.dist(P, R.pts[0].P);
  if (d > R.maxD) { R.maxD = d; R.iMax = R.pts.length - 1; }
  if (R.found) { if (d > 0.25 * R.maxD) return; R.found = false; R.pts = R.pts.slice(-1); R.pts[0].t = 0; R.t0 = now() / 1000; R.maxD = 0; R.maxAct = 0; return; }
  if (R.maxD > 0.08 && d < R.maxD * 0.55 && R.maxAct > 0.1) {
    R.found = true;
    var seg = R.pts.slice(0), t0 = seg[0].t;
    U.rep = { part: R.part, side: R.side, pts: seg.map(function (s) { return { P: s.P, t: s.t - t0, a: s.a || 0 }; }) };
    U.rep.dur = Math.max(0.9, Math.min(4, U.rep.pts[U.rep.pts.length - 1].t));
    var nm = { hand: '손', foot: '발', pelvis: '골반', chest: '가슴', head: '머리', sc: '날개뼈' }[R.part] || '';
    $('repLab').textContent = nm + ' 동작 기억함';
    $('repbar').classList.add('show');
  }
}
function startReplay(auto) {
  if (!U.rep) return;
  if (U.drag && U.drag.kind === 'body') return;
  if (U.ease) { MU.dragEnd(false); U.ease = null; }
  if (!U.replay) {
    pushUndo();
    MU.dragStart(U.rep.part, U.rep.side, MU.handlePos(U.rep.part, U.rep.side));
    U.replay = { t: 0, from: MU.handlePos(U.rep.part, U.rep.side), lead: 0.35 };
    U.active = U.rep.part + (U.rep.part === 'hand' || U.rep.part === 'foot' ? U.rep.side : '');
  }
  if (auto) { U.auto = true; $('bAuto').classList.add('on'); $('bAuto').textContent = '자동 끄기'; }
}
function restPoint(rep) {
  var best = rep.pts[0];
  rep.pts.forEach(function (q) { if (q.a < best.a - 0.02) best = q; });
  return best.P;
}
// stop the replay; unless told otherwise, ease the limb back to where the recorded movement started
function stopReplay(instant, relax) {
  if (U.replay) {
    if (!instant && U.rep) U.ease = { from: MU.handlePos(U.rep.part, U.rep.side), to: restPoint(U.rep), t: 0, dur: U.reduced ? 0.05 : 0.6, relax: !!relax };
    else MU.dragEnd(false);
    U.replay = null; U.active = null;
  } else if (instant && U.ease) { MU.dragEnd(false); U.ease = null; }
  U.auto = false; $('bAuto').classList.remove('on'); $('bAuto').textContent = '자동';
}
function dismissRep() { stopReplay(true); U.rep = null; U.rec = null; $('repbar').classList.remove('show'); }
function repFatigue() {
  var fat = 0; MU.MUS.forEach(function (q) { var M = W.mus[q.k]; if (Math.max(M.act[0], M.act[1]) > 0.1) fat = Math.max(fat, M.fat[0], M.fat[1]); });
  return fat;
}
function replayStep(dt) {
  if (U.ease) {
    var E = U.ease; E.t += dt; var k0 = Math.min(1, E.t / E.dur), sm = k0 * k0 * (3 - 2 * k0);
    MU.dragMove(m.lerpV(E.from, E.to, sm));
    if (k0 >= 1) { MU.dragEnd(false); if (E.relax) MU.relaxHold(); U.ease = null; }
    return;
  }
  if (!U.replay || !U.rep) return;
  var R = U.rep, pts2 = R.pts, dur = R.dur;
  var fat = repFatigue(), slow = 1 + fat * fat * 2.2;
  if (U.replay.lead > 0) {
    U.replay.lead -= dt; var kk = 1 - Math.max(0, U.replay.lead) / 0.35;
    MU.dragMove(m.lerpV(U.replay.from, pts2[0].P, kk * kk * (3 - 2 * kk))); return;
  }
  U.replay.t = (U.replay.t + dt / slow) % dur;
  var t = U.replay.t * (pts2[pts2.length - 1].t / dur), i = 0;
  while (i < pts2.length - 2 && pts2[i + 1].t < t) i++;
  var a = pts2[i], b = pts2[Math.min(i + 1, pts2.length - 1)], k = b.t > a.t ? (t - a.t) / (b.t - a.t) : 0;
  MU.dragMove(m.lerpV(a.P, b.P, Math.max(0, Math.min(1, k))));
  if (fat > 0.9) { stopReplay(false, true); toast('힘이 다 빠졌다! 잠깐 쉬어요', 'big'); beep(150, 0.3, 'triangle', 0.1); }
}
var bRep = $('bRep');
bRep.addEventListener('pointerdown', function (ev) { ev.preventDefault(); try { bRep.setPointerCapture(ev.pointerId); } catch (err) { } if (!U.auto) startReplay(false); });
function repUp() { if (!U.auto) stopReplay(); }
bRep.addEventListener('pointerup', repUp); bRep.addEventListener('pointercancel', repUp);
bRep.addEventListener('keydown', function (ev) { if ((ev.key === ' ' || ev.key === 'Enter') && !U.replay) startReplay(false); });
bRep.addEventListener('keyup', function (ev) { if (ev.key === ' ' || ev.key === 'Enter') repUp(); });
$('bAuto').addEventListener('click', function () { if (U.auto) stopReplay(); else startReplay(true); });
$('bRepX').addEventListener('click', dismissRep);


/* ---------------- walking: keyboard, joystick, E prompt ---------------- */
var MOVE_KEYS = { KeyW: 'f', ArrowUp: 'f', KeyS: 'b', ArrowDown: 'b', KeyA: 'l', ArrowLeft: 'l', KeyD: 'r', ArrowRight: 'r' };
U.keys = {}; U.joy = null; U.near = null; U.nearT = 0;
function typing(ev) {
  var t = ev.target, tg = t && t.tagName ? String(t.tagName).toUpperCase() : '';
  return tg === 'INPUT' || tg === 'TEXTAREA' || tg === 'SELECT' || !!(t && t.isContentEditable);
}
function keyName(ev) { return ev.code || ({ w: 'KeyW', a: 'KeyA', s: 'KeyS', d: 'KeyD', W: 'KeyW', A: 'KeyA', S: 'KeyS', D: 'KeyD', ' ': 'Space', e: 'KeyE', E: 'KeyE' })[ev.key] || ev.key; }
function moveStarted() {
  if (U.moving) return;
  U.moving = true;
  if (U.replay || U.ease) stopReplay(true);
  if (U.rep || U.rec) dismissRep();
  if (U.drag && U.drag.kind === 'body') { endBody(false); U.drag = null; }
  closePop();
}
function moveInput() {
  var k = U.keys, fx = (k.f ? 1 : 0) - (k.b ? 1 : 0), rx = (k.r ? 1 : 0) - (k.l ? 1 : 0), run = !!k.shift;
  if (U.joy && U.joy.mag > 0.05) { fx = -U.joy.y; rx = U.joy.x; run = run || U.joy.mag > 0.92; }
  var yaw = V.orb.yaw, fwd = [-Math.sin(yaw), -Math.cos(yaw)], right = [Math.cos(yaw), -Math.sin(yaw)];
  var x = fwd[0] * fx + right[0] * rx, z = fwd[1] * fx + right[1] * rx, l = Math.hypot(x, z);
  if (l > 1) { x /= l; z /= l; }
  var I = W.input || (W.input = {});
  I.x = x; I.z = z; I.run = run;
  if (l > 0.05 || I.jump) moveStarted(); else if (!W.loco.active) U.moving = false;
}
function doJump() { if (U.modal) return; moveStarted(); (W.input || (W.input = {})).jump = true; }
function nearestUsable() {
  if (W.loco.active && W.loco.air) return null;
  var S = MU.skel(W.body.pose), P = S.P, best = null, bd = 1.35;
  W.eq.forEach(function (e) {
    if (W.body.hold && W.body.hold.eq === e.id) return;
    var q = e.pos && MU.EQ[e.type].free ? e.pos : [e.x, 0, e.z], d = Math.hypot(q[0] - P[0], q[2] - P[2]);
    if (d < bd && MU.actionsFor(e).length) { bd = d; best = e; }
  });
  return best;
}
function updatePrompt(dt) {
  U.nearT -= dt; if (U.nearT > 0 && !(U.near && !MU.eqById(U.near))) { placePrompt(); return; }
  U.nearT = 0.12;
  var bt = $('eprompt'), e = (U.kbd || U.coarse) && !U.modal && U.pop == null ? nearestUsable() : null;
  if (!e) { U.near = null; bt.classList.remove('show'); return; }
  var a = MU.actionsFor(e)[0], txt = (U.coarse && !U.kbd ? '' : 'E: ') + a[1] + ' (' + MU.EQ[e.type].n + ')';
  if (U.near !== e.id || bt.textContent !== txt) { bt.textContent = txt; }
  U.near = e.id; bt.classList.add('show'); placePrompt();
}
function placePrompt() {
  var e = U.near != null && MU.eqById(U.near); if (!e) return;
  var S = MU.skel(W.body.pose), P = V.project(m.add(S.head, [0, 0.32, 0])), bt = $('eprompt');
  bt.style.left = Math.max(60, Math.min(V.w - 60, P.x)) + 'px'; bt.style.top = Math.max(40, Math.min(V.h - 20, P.y)) + 'px';
}
function usePrompt() {
  var e = U.near != null && MU.eqById(U.near); if (!e) return;
  var a = MU.actionsFor(e)[0]; if (!a) return;
  stopReplay(true); closePop(); pushUndo(); MU.doAction(e, a[0]); U.nearT = 0;
}
$('eprompt').addEventListener('click', function () { usePrompt(); });
doc.addEventListener('keydown', function (ev) {
  if (typing(ev)) return;
  var k = keyName(ev);
  if (MOVE_KEYS[k] || k === 'Space' || k === 'KeyE' || k === 'ShiftLeft' || k === 'ShiftRight') {
    if (U.modal) return;
    if (k !== 'ShiftLeft' && k !== 'ShiftRight') { if (ev.preventDefault) ev.preventDefault(); }
    var ae = doc.activeElement; if (ae && ae !== doc.body && ae.blur && k === 'Space') ae.blur();
    U.kbd = true;
    if (MOVE_KEYS[k]) U.keys[MOVE_KEYS[k]] = true;
    if (ev.shiftKey || k === 'ShiftLeft' || k === 'ShiftRight') U.keys.shift = true;
    if (k === 'Space' && !ev.repeat) doJump();
    if (k === 'KeyE' && !ev.repeat) usePrompt();
  }
});
doc.addEventListener('keyup', function (ev) {
  var k = keyName(ev);
  if (MOVE_KEYS[k]) U.keys[MOVE_KEYS[k]] = false;
  if (k === 'ShiftLeft' || k === 'ShiftRight' || ev.shiftKey === false) U.keys.shift = !!ev.shiftKey;
  if (k === 'Space' && !typing(ev) && ev.preventDefault) ev.preventDefault();
});
if (G.addEventListener) G.addEventListener('blur', function () { U.keys = {}; U.joy = null; });
(function () {
  var joy = $('joy'), knob = joy.firstChild || joy.querySelector && joy.querySelector('i');
  function set(ev) {
    var r = joy.getBoundingClientRect(), R = r.width / 2 || 52, x = (ev.clientX - r.left - R) / R, y = (ev.clientY - r.top - R) / R, l = Math.hypot(x, y);
    if (l > 1) { x /= l; y /= l; l = 1; }
    U.joy = { x: x, y: y, mag: l };
    if (knob && knob.style) knob.style.transform = 'translate(' + (x * R * 0.6).toFixed(1) + 'px,' + (y * R * 0.6).toFixed(1) + 'px)';
  }
  function end() { U.joy = null; if (knob && knob.style) knob.style.transform = ''; }
  joy.addEventListener('pointerdown', function (ev) { if (ev.preventDefault) ev.preventDefault(); try { joy.setPointerCapture(ev.pointerId); } catch (err) { } set(ev); });
  joy.addEventListener('pointermove', function (ev) { if (U.joy) set(ev); });
  joy.addEventListener('pointerup', end); joy.addEventListener('pointercancel', end);
  $('bJump').addEventListener('pointerdown', function (ev) { if (ev.preventDefault) ev.preventDefault(); doJump(); });
})();

/* ---------------- toolbar ---------------- */
Array.prototype.forEach.call(doc.querySelectorAll('#views button'), function (b) {
  b.addEventListener('click', function () { V.orb.panOff = [0, 0, 0]; V.setView(b.dataset.v, MU.bodyYaw(), U.reduced); });
});
Array.prototype.forEach.call(doc.querySelectorAll('#postures button'), function (b) {
  b.addEventListener('click', function () { stopReplay(true); closePop(); pushUndo(); MU.postureAction(b.dataset.p); });
});
function symBtn() { var b = $('bSym'); b.classList.toggle('on', W.sym); b.setAttribute('aria-pressed', String(W.sym)); b.textContent = '좌우 대칭 ' + (W.sym ? 'ON' : 'OFF'); }
$('bSym').addEventListener('click', function () { W.sym = !W.sym; symBtn(); W.dirty = true; });
$('bUndo').addEventListener('click', undo);
function lockBtns() {
  Array.prototype.forEach.call(doc.querySelectorAll('#locks button'), function (b) { var on = !!(W.lock && W.lock[b.dataset.l]); b.classList.toggle('on', on); b.setAttribute('aria-pressed', String(on)); });
}
Array.prototype.forEach.call(doc.querySelectorAll('#locks button'), function (b) {
  b.addEventListener('click', function () { pushUndo(); MU.setLock(b.dataset.l, !(W.lock && W.lock[b.dataset.l])); lockBtns(); $('now').textContent = ''; });
});
$('bReset').addEventListener('click', function () { dismissRep(); pushUndo(); MU.resetPose(); toast('차렷!'); });
$('bSnd').addEventListener('click', function () { U.sound = !U.sound; var b = $('bSnd'); b.textContent = '소리 ' + (U.sound ? 'ON' : 'OFF'); b.classList.toggle('on', U.sound); b.setAttribute('aria-pressed', String(U.sound)); beep(660, 0.08); });
$('drawerTab').addEventListener('click', function () {
  var d = $('drawer'), c = d.classList.toggle('closed');
  $('drawerTab').textContent = c ? '기구함 열기' : '기구함 접기'; $('drawerTab').setAttribute('aria-expanded', String(!c));
  setTimeout(resize, 30);
});
doc.addEventListener('keydown', function (ev) {
  if (ev.key === 'Escape') { if (U.modal) closeModal(); else closePop(); }
  if ((ev.ctrlKey || ev.metaKey) && ev.key === 'z') { ev.preventDefault(); undo(); }
});

/* ---------------- 내 몸 보기 ---------------- */
function openModal(id) { closeModal(); U.modal = id; $(id).classList.add('show'); stopReplay(true); }
function closeModal() { if (U.modal) $(U.modal).classList.remove('show'); U.modal = null; U.wipeArm = false; $('bWipe').textContent = '처음부터'; }
function bodyCard() {
  var s = MU.bodySummary();
  $('bTitle').textContent = s.title; $('bLine').textContent = s.line;
  function pct(k) { return Math.round((MU.avgSize(k) - 1) * 100); }
  $('sTop').textContent = s.total < 0.02 ? '아직 없음' : s.top.map(function (q) { return q.n; }).join(' · ');
  $('sWeak').textContent = s.weak.n;
  var nd = Object.keys(W.dex.found).length + W.dex.inv.length;
  $('sDex').textContent = nd + '개'; $('sReps').textContent = W.reps + '회';
  var maxP = 1; MU.MUS.forEach(function (q) { maxP = Math.max(maxP, pct(q.k)); });
  function bar(cls, n, p) { return '<div class="mrow ' + cls + '"><span>' + esc(n) + '</span><span class="mbar"><i style="width:' + Math.max(0, p / maxP * 100).toFixed(0) + '%"></i></span><span class="pc">+' + p + '%</span></div>'; }
  $('bars').innerHTML = s.groups.map(function (g) {
    var kids = MU.CHILDREN[g.k], out = bar('grp', g.n, Math.round(g.v * 100));
    if (kids.length > 1) kids.forEach(function (k) { out += bar('sub', MU.MUS.filter(function (q) { return q.k === k; })[0].n, pct(k)); });
    return out;
  }).join('') + '<p class="note">' + esc(INNER_NOTE) + '</p>';
  var txt = '근육 키우기 시뮬레이터에서 [' + s.title + '] 달성! ' + (s.total < 0.02 ? '아직 근육은 준비 중.' : '제일 큰 근육: ' + s.top.map(function (q) { return q.n; }).join('·') + '.') + ' 발견한 운동 ' + nd + '개, 총 ' + W.reps + '회.';
  $('share').value = txt; $('copyMsg').textContent = '';
  $('mix').value = 100;
}
$('bBody').addEventListener('click', function () {
  openModal('mBody'); bodyCard(); try { if (G.gtag) G.gtag('event', 'muscle_body', { reps: W.reps }); } catch (err) { }
  if (!U.tt) { try { U.tt = V.Turntable($('tt')); } catch (err) { U.tt = null; $('ttWrap').innerHTML = '<p style="padding:20px;font-weight:800">3D 미리보기를 켜지 못했어요</p>'; } }
  if (U.tt) { U.tt.mix = 1; ttResize(); }
});
function ttResize() { if (!U.tt) return; var r = $('ttWrap').getBoundingClientRect(); U.tt.resize(Math.max(50, r.width), Math.max(50, r.height)); }
$('mix').addEventListener('input', function () { if (U.tt) U.tt.mix = $('mix').value / 100; });
$('tt').addEventListener('pointerdown', function (ev) { U.ttDrag = ev.clientX; try { $('tt').setPointerCapture(ev.pointerId); } catch (err) { } });
$('tt').addEventListener('pointermove', function (ev) { if (U.ttDrag != null && U.tt) { U.tt.ang -= (ev.clientX - U.ttDrag) * 0.012; U.ttDrag = ev.clientX; } });
$('tt').addEventListener('pointerup', function () { U.ttDrag = null; });
$('tt').addEventListener('pointercancel', function () { U.ttDrag = null; });
$('bCont').addEventListener('click', closeModal);
function track(n, p) { try { if (G.gtag) G.gtag('event', n, p || {}); } catch (err) { } }
$('bCopy').addEventListener('click', function () {
  var t = $('share').value, url = 'https://importants-app.com/game/muscle/';
  track('muscle_share');
  try {
    if (G.navigator && G.navigator.share && U.coarse) { G.navigator.share({ title: '근육 키우기 시뮬레이터', text: t, url: url }).catch(function () { }); return; }
  } catch (err) { }
  t = t + ' ' + url;
  function fallback() { var ta = $('share'); ta.focus(); ta.select(); try { ta.setSelectionRange(0, t.length); } catch (err) { } $('copyMsg').textContent = '자동 복사가 막혔어요. 위 글이 선택됐으니 직접 복사해 주세요.'; }
  try {
    if (G.navigator && G.navigator.clipboard && G.navigator.clipboard.writeText) {
      G.navigator.clipboard.writeText(t).then(function () { $('copyMsg').textContent = '링크를 복사했어요'; setTimeout(function () { if ($('copyMsg').textContent === '링크를 복사했어요') $('copyMsg').textContent = ''; }, 2500); }, fallback);
    } else fallback();
  } catch (err) { fallback(); }
});
$('bWipe').addEventListener('click', function () {
  if (!U.wipeArm) { U.wipeArm = true; $('bWipe').textContent = '정말요? 한 번 더'; return; }
  try { G.localStorage.removeItem(KEY); } catch (err) { }
  U.savedOnce = false; U.stopSave = false;
  dismissRep(); U.undo = [];
  MU.newWorld(); W = MU.world(); W.reduced = U.reduced; W.ev = [];
  closeModal(); symBtn(); lockBtns(); updateDexN(); $('repN').textContent = '0'; $('now').textContent = '';
  toast('다시 멸치부터!', 'big'); save();
});
$('mBody').addEventListener('click', function (ev) { if (ev.target === $('mBody')) closeModal(); });

/* ---------------- 도감 ---------------- */
$('bDex').addEventListener('click', function () {
  openModal('mDex');
  var f = W.dex.found, n = 0;
  $('dexGrid').innerHTML = MU.DEX.map(function (d) {
    if (f[d.id] != null) { n++; return '<div class="f">' + esc(d.n) + '<small>' + esc(d.m) + ' · ' + f[d.id] + '회</small></div>'; }
    return '<div class="x">???<small>아직 몰라요</small></div>';
  }).join('');
  $('dexCount').textContent = n + ' / ' + MU.DEX.length;
  $('invList').innerHTML = (W.dex.inv.length ? '<b>내가 만든 운동</b><br>' + W.dex.inv.map(function (q) { return esc(q.name) + ' (' + q.reps + '회)'; }).join('<br>') : '') + '<p class="note">' + esc(INNER_NOTE) + '</p>';
});
$('bDexClose').addEventListener('click', closeModal);
$('mDex').addEventListener('click', function (ev) { if (ev.target === $('mDex')) closeModal(); });

/* ---------------- loop ---------------- */
function resize() {
  var r = $('stage').getBoundingClientRect();
  V.resize(Math.max(50, r.width), Math.max(50, r.height));
  if (U.modal === 'mBody') ttResize();
}
var last = 0, acc = 0, running = true;
function frameUI() {
  var st = $('stage').getBoundingClientRect(), bt = $('bottom').getBoundingClientRect();
  V.frame.padB = Math.max(0, st.bottom - bt.top);
  V.frame.padT = 8;
  var jb = (V.frame.padB + 12) + 'px';
  if ($('joy').style.bottom !== jb) { $('joy').style.bottom = jb; $('bJump').style.bottom = (V.frame.padB + 20) + 'px'; }
}
function frame(ts) {
  if (!running) return;
  G.requestAnimationFrame(frame);
  var dt = last ? Math.min(0.1, (ts - last) / 1000) : 1 / 60; last = ts;
  try {
    acc += dt; var n = 0;
    moveInput();
    while (acc >= 1 / 60 && n < 4) { replayStep(1 / 60); MU.tick(1 / 60); acc -= 1 / 60; n++; }
    if (n === 4) acc = 0;
    events();
    var S = MU.skel(W.body.pose), att = {};
    for (var i = 0; i < 4; i++) if (W.body.att[i]) att[(i < 2 ? 'hand' : 'foot') + (i % 2)] = 1;
    if (W.body.hold) { if (W.body.hold.h[0]) att.hand0 = 1; if (W.body.hold.h[1]) att.hand1 = 1; }
    V.update(W, dt, { hover: U.hover, active: U.active, coarse: U.coarse, reduced: U.reduced, attached: att, handles: !U.replay });
    frameUI();
    handleTag();
    V.updateCamera(dt, m.lerpV(S.hipC, S.chestC, 0.45), U.reduced);
    V.render();
    if (U.modal === 'mBody' && U.tt) U.tt.draw(W, dt, U.ttDrag == null && !U.reduced);
    U.panelT -= dt; if (U.panelT <= 0) { panel(); U.panelT = 0.1; }
    if (U.pop != null) placePop();
    updatePrompt(dt);
    hints(dt);
    U.saveT -= dt; if (U.saveT <= 0) { if (W.dirty) save(); U.saveT = 4; }
  } catch (err) {
    if (G.console) G.console.error(err);
    try { MU.resetPose(); } catch (e2) { }
  }
}
function touchUI() { try { if (doc.body && doc.body.classList) doc.body.classList.add('touch'); } catch (err) { } }
function start() {
  load();
  if (U.coarse) touchUI();
  try { U.hintOn = !G.localStorage.getItem(HINT_KEY); } catch (err) { U.hintOn = true; }
  try { V.init(cv); } catch (err) {
    $('nogl').style.display = 'flex'; if (G.console) G.console.error(err); return;
  }
  buildPalette(); symBtn(); lockBtns(); updateDexN(); $('repN').textContent = W.reps;
  resize();
  V.setView('앞', MU.bodyYaw(), true); V.orbit(-62, 0);
  G.addEventListener('resize', resize);
  doc.addEventListener('visibilitychange', function () {
    if (doc.hidden) { running = false; stopReplay(true); save(); }
    else if (!running) { running = true; last = 0; G.requestAnimationFrame(frame); }
  });
  G.addEventListener('pagehide', save);
  G.requestAnimationFrame(frame);
}
start();
G.MUUI = { U: U, moveInput: moveInput, usePrompt: usePrompt, save: save, state: function () { return W; }, startReplay: startReplay, stopReplay: stopReplay, record: record, frame: frame, resize: resize, openPop: openPop, placeEq: placeEq };
})(typeof window !== 'undefined' ? window : this);

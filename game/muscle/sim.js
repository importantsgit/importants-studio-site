/* 근육 키우기 시뮬레이터: physics core (no DOM, no WebGL). Exposes MU3. */
(function (G) {
'use strict';

/* =====================================================================
   0. MATH
   World: y up. Body frame: X = figure's LEFT, Y = up, Z = forward.
   Vectors are [x,y,z]; matrices are row-major 3x3 arrays whose columns are
   the local axes expressed in world (world = M * local).
   ===================================================================== */
var D2R = Math.PI / 180, GRAV = 9.81;
function clamp(v, a, b) { return v < a ? a : (v > b ? b : v); }
function lerp(a, b, t) { return a + (b - a) * t; }
function sstep(x, a, b) { var t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); }
function fin(v) { return typeof v === 'number' && isFinite(v); }
function add(a, b) { return [a[0] + b[0], a[1] + b[1], a[2] + b[2]]; }
function sub(a, b) { return [a[0] - b[0], a[1] - b[1], a[2] - b[2]]; }
function mul(a, s) { return [a[0] * s, a[1] * s, a[2] * s]; }
function madd(a, b, s) { return [a[0] + b[0] * s, a[1] + b[1] * s, a[2] + b[2] * s]; }
function dot(a, b) { return a[0] * b[0] + a[1] * b[1] + a[2] * b[2]; }
function cross(a, b) { return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]; }
function len(a) { return Math.sqrt(dot(a, a)); }
function norm(a, fb) { var l = len(a); return l > 1e-9 ? [a[0] / l, a[1] / l, a[2] / l] : (fb ? fb.slice() : [0, 1, 0]); }
function dist(a, b) { return len(sub(a, b)); }
function lerpV(a, b, t) { return [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)]; }
function angB(a, b) { return Math.acos(clamp(dot(norm(a), norm(b)), -1, 1)); }
function perpTo(u) { return norm(cross(u, Math.abs(u[0]) < 0.8 ? [1, 0, 0] : [0, 0, 1])); }
function mm(A, B) { var C = new Array(9); for (var i = 0; i < 3; i++) for (var j = 0; j < 3; j++) C[i * 3 + j] = A[i * 3] * B[j] + A[i * 3 + 1] * B[3 + j] + A[i * 3 + 2] * B[6 + j]; return C; }
function mv(A, v) { return [A[0] * v[0] + A[1] * v[1] + A[2] * v[2], A[3] * v[0] + A[4] * v[1] + A[5] * v[2], A[6] * v[0] + A[7] * v[1] + A[8] * v[2]]; }
function mtv(A, v) { return [A[0] * v[0] + A[3] * v[1] + A[6] * v[2], A[1] * v[0] + A[4] * v[1] + A[7] * v[2], A[2] * v[0] + A[5] * v[1] + A[8] * v[2]]; }
function rotX(a) { var c = Math.cos(a), s = Math.sin(a); return [1, 0, 0, 0, c, -s, 0, s, c]; }
function rotY(a) { var c = Math.cos(a), s = Math.sin(a); return [c, 0, s, 0, 1, 0, -s, 0, c]; }
function rotZ(a) { var c = Math.cos(a), s = Math.sin(a); return [c, -s, 0, s, c, 0, 0, 0, 1]; }
function rotAxis(ax, a) {
  ax = norm(ax); var c = Math.cos(a), s = Math.sin(a), t = 1 - c, x = ax[0], y = ax[1], z = ax[2];
  return [t * x * x + c, t * x * y - s * z, t * x * z + s * y, t * x * y + s * z, t * y * y + c, t * y * z - s * x, t * x * z - s * y, t * y * z + s * x, t * z * z + c];
}
function col(M, i) { return [M[i], M[3 + i], M[6 + i]]; }
function fromCols(x, y, z) { return [x[0], y[0], z[0], x[1], y[1], z[1], x[2], y[2], z[2]]; }
function orthoM(M) { var y = norm(col(M, 1)), z = norm(cross(col(M, 0), y), [0, 0, 1]), x = cross(y, z); return fromCols(x, y, z); }
function rotBetween(a, b) { var ax = cross(a, b), s = len(ax), c = dot(a, b); if (s < 1e-7) return c > 0 ? [1, 0, 0, 0, 1, 0, 0, 0, 1] : rotAxis(perpTo(a), Math.PI); return rotAxis(ax, Math.atan2(s, c)); }
function copy(o) { return JSON.parse(JSON.stringify(o)); }

/* =====================================================================
   1. SKELETON + LIMITS + IK
   Separate left (index 0, lateral +X) and right (index 1, lateral -X) limbs.
   Arm/leg are stored as: d = upper segment direction, h = hinge axis (both in
   the parent frame), e/k = elbow/knee flexion, a = ankle dorsiflexion.
   ===================================================================== */
var BD = { hipW: 0.09, hipDn: 0.06, lumUp: 0.10, abd: 0.17, chest: 0.30, shX: 0.17, shY: 0.25, neck: 0.06, headR: 0.11,
  upper: 0.29, fore: 0.33, thigh: 0.43, shin: 0.42, foot: 0.14, ankH: 0.075, heel: 0.05 };
var STAND_Y = BD.ankH + BD.shin + BD.thigh + BD.hipDn;
var ARM = BD.upper + BD.fore, LEG = BD.thigh + BD.shin;
var SG = [1, -1];
var MASS = { pelvis: 9, abd: 9, chest: 14, head: 5, uarm: 1.8, farm: 1.5, thigh: 6.5, shin: 2.9, foot: 0.9 };
var LIMS = { lum: [[-25, 50], [-20, 20], [-15, 15]], tho: [[-15, 35], [-20, 20], [-30, 30]], neck: [[-40, 45], [-30, 30], [-60, 60]] };
var GYM = 3.4; // half size of the gym floor

function orthoH(l) { l.h = norm(sub(l.h, mul(l.d, dot(l.h, l.d))), perpTo(l.d)); }
function basePose(x, z, yaw) {
  var p = { p: [x, STAND_Y, z], R: rotY(yaw || 0), lum: [0, 0, 0], tho: [0, 0, 0], neck: [0, 0, 0], arm: [], leg: [], sc: [[0, 0], [0, 0]] };
  for (var s = 0; s < 2; s++) {
    var g = SG[s];
    p.arm.push({ d: norm([0.07 * g, -1, 0.02]), h: [-1, 0, 0], e: 10 * D2R });
    p.leg.push({ d: norm([0.025 * g, -1, 0]), h: [1, 0, 0], k: 0, a: 0 });
    orthoH(p.arm[s]); orthoH(p.leg[s]);
  }
  return p;
}
function eul(a) { return mm(rotX(a[0]), mm(rotZ(a[1]), rotY(a[2]))); }
function skel(p) {
  var S = {}, Rp = p.R, Rl = mm(Rp, eul(p.lum)), Rc = mm(Rl, eul(p.tho)), Rh = mm(Rc, eul(p.neck));
  S.Rp = Rp; S.Rl = Rl; S.Rc = Rc; S.Rh = Rh; S.P = p.p;
  S.lum = add(p.p, mv(Rp, [0, BD.lumUp, -0.01]));
  S.tho = add(S.lum, mv(Rl, [0, BD.abd, 0]));
  S.neckB = add(S.tho, mv(Rc, [0, BD.chest, 0.01]));
  S.head = add(S.neckB, mv(Rh, [0, BD.neck + BD.headR, 0.015]));
  S.chestC = add(S.tho, mv(Rc, [0, 0.15, 0.01]));
  ['hip', 'sh', 'el', 'gr', 'kn', 'an', 'ball', 'heel', 'toe', 'ua', 'fa', 'ah', 'th', 'sn', 'fd', 'fu', 'lh', 'shD'].forEach(function (k) { S[k] = []; });
  for (var s = 0; s < 2; s++) {
    var g = SG[s];
    // shoulder blade: sc = [retract(+)/protract(-), depress(+)/elevate(-)], upward rotation lifts the joint as the arm rises
    var sc = p.sc && p.sc[s] ? p.sc[s] : [0, 0], rr = fin(sc[0]) ? clamp(sc[0], -1, 1) : 0, dd = fin(sc[1]) ? clamp(sc[1], -1, 1) : 0;
    var upr = 0.025 * Math.max(0, (p.arm[s].d[1] || 0) + 0.2), shD = [-0.04 * rr, -0.04 * dd + upr, -0.06 * rr];
    var hip = add(p.p, mv(Rp, [g * BD.hipW, -BD.hipDn, 0])), sh = add(S.tho, mv(Rc, [g * (BD.shX + shD[0]), BD.shY + shD[1], -0.01 + shD[2]]));
    S.hip.push(hip); S.sh.push(sh); S.shD.push(shD);
    var A = p.arm[s], dW = norm(mv(Rc, A.d)), hW = norm(mv(Rc, A.h)), el = madd(sh, dW, BD.upper);
    var f = add(mul(dW, Math.cos(A.e)), mul(cross(hW, dW), Math.sin(A.e)));
    S.el.push(el); S.gr.push(madd(el, f, BD.fore)); S.ua.push(dW); S.fa.push(f); S.ah.push(hW);
    var Lg = p.leg[s], tW = norm(mv(Rp, Lg.d)), lh = norm(mv(Rp, Lg.h)), kn = madd(hip, tW, BD.thigh);
    var sw = add(mul(tW, Math.cos(Lg.k)), mul(cross(lh, tW), Math.sin(Lg.k))), an = madd(kn, sw, BD.shin);
    var af = -(Math.PI / 2 + Lg.a), fd = add(mul(sw, Math.cos(af)), mul(cross(lh, sw), Math.sin(af))), fu = norm(cross(fd, lh));
    S.kn.push(kn); S.an.push(an); S.th.push(tW); S.sn.push(sw); S.fd.push(fd); S.fu.push(fu); S.lh.push(lh);
    var ball = add(an, add(mul(fd, BD.foot), mul(fu, -BD.ankH)));
    S.ball.push(ball); S.heel.push(add(an, add(mul(fd, -BD.heel), mul(fu, -BD.ankH)))); S.toe.push(madd(ball, fd, 0.05));
  }
  S.hipC = lerpV(S.hip[0], S.hip[1], 0.5);
  return S;
}
function limitArmDir(d, g) {
  var l = d[0] * g, u = d[1], f = d[2];
  for (var i = 0; i < 2; i++) {
    if (f < -0.8) f = -0.8;
    if (u > 0.3 && f < -0.4) f = -0.4;
    var lmin = f > 0.3 ? -0.8 : (f > 0 ? -0.5 : -0.2);
    if (l < lmin) l = lmin;
    var n = Math.sqrt(l * l + u * u + f * f) || 1; l /= n; u /= n; f /= n;
  }
  return [l * g, u, f];
}
function limitLegDir(d, g) {
  var l = d[0] * g, u = d[1], f = d[2];
  for (var i = 0; i < 2; i++) {
    if (f < -0.45) f = -0.45;
    if (l > 0.75) l = 0.75;
    if (l < -0.4) l = -0.4;
    var um = f > 0.4 ? 0.7 : 0.25;
    if (u > um) u = um;
    var n = Math.sqrt(l * l + u * u + f * f) || 1; l /= n; u /= n; f /= n;
  }
  return [l * g, u, f];
}
function enforce(p, plantedFeet) {
  ['lum', 'tho', 'neck'].forEach(function (k) { for (var i = 0; i < 3; i++) p[k][i] = clamp(p[k][i], LIMS[k][i][0] * D2R, LIMS[k][i][1] * D2R); });
  for (var s = 0; s < 2; s++) {
    var A = p.arm[s]; A.d = limitArmDir(norm(A.d), SG[s]); orthoH(A); A.e = clamp(A.e, 0, 150 * D2R);
    var Lg = p.leg[s]; Lg.d = limitLegDir(norm(Lg.d), SG[s]); orthoH(Lg); Lg.k = clamp(Lg.k, 0, 150 * D2R);
    Lg.a = plantedFeet && plantedFeet[s] ? clamp(Lg.a, -80 * D2R, 50 * D2R) : clamp(Lg.a, -50 * D2R, 28 * D2R);
  }
  p.R = orthoM(p.R);
}
function ik2(R, T, L1, L2, pole) {
  var v = sub(T, R), d = len(v), u = norm(v, [0, -1, 0]);
  d = clamp(d, Math.abs(L1 - L2) + 1e-3, L1 + L2 - 1e-4);
  var ca = clamp((L1 * L1 + d * d - L2 * L2) / (2 * L1 * d), -1, 1), sa = Math.sqrt(Math.max(0, 1 - ca * ca));
  var w = sub(pole, mul(u, dot(pole, u))); w = len(w) > 1e-6 ? norm(w) : perpTo(u);
  var mid = add(R, add(mul(u, L1 * ca), mul(w, L1 * sa))), end = madd(R, u, d);
  return { mid: mid, d1: norm(sub(mid, R)), d2: norm(sub(end, mid)), end: end };
}
function setLimb(l, M, d1, d2, pole) {
  var a = angB(d1, d2), hW = a > 0.02 ? norm(cross(d1, d2)) : norm(cross(pole, d1), perpTo(d1));
  l.d = mtv(M, d1); l.h = mtv(M, hW); return a;
}
// elbows flare when the hand is at or above chest height, and tuck back along the ribs when it is low
function armPole(S, s, T) {
  var w = 0, b = W.body;
  if (T && b.hold && b.hold.h[s] && col(S.Rc, 1)[1] < 0.9 && col(S.Rc, 2)[1] > 0.3) return norm(add([0, -1, 0], mv(S.Rc, [SG[s] * 0.45, -0.15, 0])));
  if (T) {
    var l = mtv(S.Rc, sub(T, S.sh[s])); w = sstep(-l[1], 0.12, 0.32) * (1 - sstep(Math.abs(l[0]), 0.2, 0.4));
    var ce = [0, -BD.upper, 0.03], dc = len(sub(l, ce));
    var wc = l[2] > -0.03 && Math.abs(l[0]) < 0.16 ? 1 - sstep(dc, BD.fore + 0.03, BD.fore + 0.12) : 0;
    if (wc > w) w = wc;
  }
  return norm(mv(S.Rc, [SG[s] * (0.6 - 0.4 * w), -0.55 + 0.1 * w, -0.45 - 0.4 * w]));
}
function legPole(S, s, fwd) { var f = fwd || col(S.Rp, 2); return norm(add(f, mul(col(S.Rp, 0), SG[s] * 0.15))); }
function armIK(p, S, s, T) { var pole = armPole(S, s, T), r = ik2(S.sh[s], T, BD.upper, BD.fore, pole); p.arm[s].e = setLimb(p.arm[s], S.Rc, r.d1, r.d2, pole); return r; }
function legIK(p, S, s, Ank, pole) { var r = ik2(S.hip[s], Ank, BD.thigh, BD.shin, pole); p.leg[s].k = setLimb(p.leg[s], S.Rp, r.d1, r.d2, pole); return r; }
// ankle angle that makes the foot point along fdWant, given the solved shin
function alignFoot(p, s, fdWant) {
  var S = skel(p), sw = S.sn[s], lh = S.lh[s];
  var af = Math.atan2(dot(cross(sw, fdWant), lh), dot(sw, fdWant));
  var a = -af - Math.PI / 2; while (a > Math.PI) a -= 2 * Math.PI; while (a < -Math.PI) a += 2 * Math.PI;
  p.leg[s].a = a;
}
// planted foot: ball fixed on a surface; lift the heel when the hip is too far
function footAnkle(hip, pl) {
  var reach = LEG - 0.003;
  function at(b) {
    var c = Math.cos(b), s = Math.sin(b), fd = sub(mul(pl.fwd, c), mul(pl.up, s)), fu = add(mul(pl.fwd, s), mul(pl.up, c));
    return { A: add(pl.pos, add(mul(fd, -BD.foot), mul(fu, BD.ankH))), fd: fd, b: b };
  }
  var b0 = pl.lift || 0, r = at(b0); if (dist(hip, r.A) <= reach) return r;
  var hi = at(70 * D2R); if (dist(hip, hi.A) > reach) { hi.over = true; return hi; }
  var lo = b0, h = 70 * D2R;
  for (var i = 0; i < 16; i++) { var m = (lo + h) / 2; if (dist(hip, at(m).A) > reach) lo = m; else h = m; }
  return at(h);
}
function mirrorPt(S, pt) { var l = mtv(S.Rp, sub(pt, S.P)); l[0] = -l[0]; return add(S.P, mv(S.Rp, l)); }

/* =====================================================================
   2. MUSCLES, EQUIPMENT, DISCOVERY PATTERNS
   ===================================================================== */
var MUS = [
  { k: 'chestU', n: '윗가슴', p: 'chest' }, { k: 'chestM', n: '중간 가슴', p: 'chest' }, { k: 'chestL', n: '아랫가슴', p: 'chest' },
  { k: 'fdelt', n: '전면 삼각', p: 'delt' }, { k: 'sdelt', n: '측면 삼각', p: 'delt' }, { k: 'rdelt', n: '후면 삼각', p: 'delt' },
  { k: 'trapU', n: '상부 승모', p: 'traps' }, { k: 'trapM', n: '중부 승모', p: 'traps' }, { k: 'trapL', n: '하부 승모', p: 'traps' }, { k: 'rhomb', n: '능형근', p: 'traps' },
  { k: 'latU', n: '위쪽 광배', p: 'lats' }, { k: 'latL', n: '아래쪽 광배', p: 'lats' }, { k: 'serratus', n: '전거근', p: 'serratus' },
  { k: 'biceps', n: '이두', p: 'biceps' }, { k: 'triLong', n: '삼두 장두', p: 'triceps' }, { k: 'triLat', n: '삼두 외측·내측두', p: 'triceps' },
  { k: 'forearm', n: '전완', p: 'forearm' }, { k: 'abs', n: '복근', p: 'abs' }, { k: 'obliques', n: '복사근', p: 'obliques' }, { k: 'erector', n: '기립근', p: 'erector' },
  { k: 'gmax', n: '대둔근', p: 'gmax' }, { k: 'gmed', n: '중둔근', p: 'gmed' }, { k: 'adduct', n: '내전근', p: 'adduct' }, { k: 'hipflex', n: '장요근', p: 'hipflex' },
  { k: 'rectus', n: '대퇴직근', p: 'quads' }, { k: 'vasti', n: '광근', p: 'quads' }, { k: 'hams', n: '햄스트링', p: 'hams' },
  { k: 'gastroc', n: '비복근', p: 'calves' }, { k: 'soleus', n: '가자미근', p: 'calves' }
];
var PNAME = { chest: '가슴', delt: '삼각근', traps: '승모·능형', lats: '광배', serratus: '전거근', biceps: '이두', triceps: '삼두', forearm: '전완', abs: '복근', obliques: '복사근',
  erector: '기립근', gmax: '대둔근', gmed: '중둔근', adduct: '내전근', hipflex: '장요근', quads: '대퇴사두', hams: '햄스트링', calves: '종아리' };
var PARENT = {}, CHILDREN = {}, MNAME = {};
MUS.forEach(function (m) { PARENT[m.k] = m.p; (CHILDREN[m.p] = CHILDREN[m.p] || []).push(m.k); MNAME[m.k] = m.n; });
for (var pk in PNAME) if (!MNAME[pk]) MNAME[pk] = PNAME[pk];
// Shoulder muscles: origin relative to the shoulder joint in the chest frame [lateral, up, forward],
// insertion s metres down the upper arm, F = force capacity (N) of the starting body, one side.
// tr: origin fixed on the trunk, so it shifts relative to the joint when the shoulder blade moves.
var SH_MUS = [
  { g: 'chestU', hg: 1, o: [-0.10, 0.05, 0.10], s: 0.10, F: 470, ovh: 0.45, tr: 1 },
  { g: 'chestM', hg: 1, o: [-0.15, -0.06, 0.12], s: 0.095, F: 640, ovh: 0.75, ova: 0.08, tr: 1 },
  { g: 'chestL', hg: 1, o: [-0.12, -0.22, 0.09], s: 0.08, F: 520, ovh: 0.85, tr: 1 },
  { g: 'fdelt', o: [0.0, 0.05, 0.035], s: 0.13, F: 520 },
  { g: 'sdelt', o: [0.035, 0.045, 0.0], s: 0.13, F: 806, abd: 1 },
  { g: 'rdelt', o: [0.01, 0.025, -0.07], s: 0.13, F: 470 },
  { g: 'latL', o: [-0.09, -0.34, -0.12], s: 0.07, off: [0, 0, 0.045], F: 860, tr: 1 },
  { g: 'latU', o: [-0.05, -0.12, -0.08], s: 0.06, F: 420, via: 1, tr: 1 }
];
// Hip muscles: origin relative to the hip joint in the pelvis frame, insertion s down the thigh + offset.
var HIP_MUS = [
  { g: 'gmax', o: [-0.03, 0.0, -0.13], s: 0.10, off: [0.02, 0, -0.06], F: 2300 },
  { g: 'gmed', o: [0.05, 0.12, -0.01], s: 0.03, off: [0.06, 0, 0], F: 1100 },
  { g: 'adduct', o: [-0.08, -0.05, 0.03], s: 0.22, off: [-0.01, 0, 0], F: 900 },
  { g: 'hipflex', o: [-0.03, 0.15, 0.04], s: 0.07, off: [-0.01, 0, 0.03], F: 800 },
  { g: 'rectus', o: [0.0, 0.03, 0.07], s: 0.40, off: [0, 0, 0.04], F: 520 },
  { g: 'hams', o: [-0.02, -0.06, -0.07], s: 0.36, off: [0, 0, -0.03], F: 500 }
];
// hinge capacities in N*m, scapular ones in N (one side)
var CAP = { biceps: 45, brachiorad: 35, triLong: 26, triLat: 46, rectus: 45, vasti: 115, hams: 80, gastroc: 110, soleus: 90, grip: 450, abs: 90, erector: 200, obliques: 45,
  twist: 40, trapU: 600, trapM: 380, trapL: 420, rhomb: 340, serratus: 600 };

var EQ = {
  barbell: { n: '바벨', kg: [20, 200, 5, 40], free: 1 },
  dumbbell: { n: '덤벨', kg: [2, 40, 2, 8], free: 1 },
  kettlebell: { n: '케틀벨', kg: [4, 48, 4, 12], free: 1 },
  bench: { n: '벤치', ang: [-20, 80, 10, 0] },
  mat: { n: '매트' },
  pullbar: { n: '풀업 바', h: [1.8, 2.6, 0.05, 2.25] },
  rack: { n: '받침대', h: [0.7, 1.7, 0.05, 1.35] },
  cable: { n: '케이블', kg: [2.5, 60, 2.5, 10], h2: [0.15, 2.2, 0.1, 1.9] },
  pecdeck: { n: '펙덱', kg: [5, 100, 5, 20], machine: 1 },
  latpull: { n: '랫풀다운', kg: [5, 120, 5, 25], machine: 1 },
  legmach: { n: '레그 익스텐션/컬', kg: [5, 100, 5, 20], machine: 1, mode: 1 },
  legpress: { n: '레그프레스', kg: [20, 300, 10, 60], machine: 1 }
};
var EQ_ORDER = ['barbell', 'dumbbell', 'kettlebell', 'bench', 'mat', 'pullbar', 'rack', 'cable', 'pecdeck', 'latpull', 'legmach', 'legpress'];

var DEX = [
  { id: 'calfseat', n: '앉아서 까치발', m: '가자미근', f: function (c) { return c.seated && c.top[0] === 'calves' && c.lead('soleus', 'gastroc'); } },
  { id: 'decline', n: '머리 낮춰 밀기', m: '아랫가슴·삼두', f: function (c) { return c.trunk && c.hold && c.inTop(['chest'], 2) && c.lead('chestL', 'chestU') && c.decl; } },
  { id: 'overext', n: '머리 뒤로 팔 펴기', m: '삼두 장두', f: function (c) { return c.handsHigh && c.top[0] === 'triceps' && c.lead('triLong', 'triLat'); } },
  { id: 'pushdown', n: '줄 눌러 펴기', m: '삼두', f: function (c) { return c.cableHand && c.top[0] === 'triceps' && !c.handsHigh; } },
  { id: 'facepull', n: '날개뼈 모아 당기기', m: '능형근·중부 승모', f: function (c) { return (c.cableHand || c.post === 'lean' || c.machine) && c.childTop(['rhomb', 'trapM'], 1); } },
  { id: 'legpress', n: '다리로 밀어내기', m: '대퇴사두·대둔근', f: function (c) { return c.machine === 'legpress' && c.inTop(['quads', 'gmax', 'hams'], 1); } },
  { id: 'legext', n: '앉아서 다리 펴기', m: '대퇴사두', f: function (c) { return c.machine === 'legmach' && c.mode === 'ext' && c.inTop(['quads'], 1); } },
  { id: 'legcurl', n: '앉아서 다리 굽히기', m: '햄스트링', f: function (c) { return c.machine === 'legmach' && c.mode === 'curl' && c.inTop(['hams'], 1); } },
  { id: 'pecdeck', n: '앉아서 팔 모으기', m: '가슴', f: function (c) { return c.machine === 'pecdeck' && c.inTop(['chest'], 1); } },
  { id: 'revdeck', n: '앉아서 팔 벌리기', m: '후면 삼각·승모', f: function (c) { return c.machine === 'pecdeck' && (c.childTop(['rdelt'], 1) || c.inTop(['traps'], 1)); } },
  { id: 'jump', n: '제자리 뛰기', m: '종아리·대퇴사두', f: function () { return false; } },
  { id: 'loadjump', n: '짊어지고 뛰어오르기', m: '종아리·대퇴사두·대둔근', f: function () { return false; } },
  { id: 'run', n: '달리기', m: '종아리·허벅지', f: function () { return false; } },
  { id: 'latpull', n: '앉아서 당겨 내리기', m: '광배', f: function (c) { return c.machine === 'latpull' && c.inTop(['lats'], 2); } },
  { id: 'squatBack', n: '짊어지고 앉았다 일어나기', m: '대퇴사두·대둔근', f: function (c) { return c.back && c.stand && c.inTop(['quads', 'gmax'], 2); } },
  { id: 'swing', n: '케틀벨 휘두르기', m: '대둔근·햄스트링', f: function (c) { return c.hold === 'kettlebell' && c.stand && c.speed > 1.3 && c.inTop(['gmax', 'hams', 'erector'], 2); } },
  { id: 'squatFront', n: '안고 앉았다 일어나기', m: '대퇴사두·대둔근', f: function (c) { return c.hold && c.stand && c.inTop(['quads'], 2) && c.mv.knee > 0.6; } },
  { id: 'squat', n: '맨몸 앉았다 일어나기', m: '대퇴사두·대둔근', f: function (c) { return !c.hold && !c.back && c.stand && !c.hands && !c.bar && !c.cable && c.inTop(['quads'], 2); } },
  { id: 'calf', n: '까치발 들기', m: '종아리', f: function (c) { return c.top[0] === 'calves'; } },
  { id: 'bridge', n: '엉덩이 들기', m: '대둔근·햄스트링', f: function (c) { return c.trunk && c.feet && (c.post === 'supine' || c.post === 'incline') && c.inTop(['gmax', 'hams'], 1); } },
  { id: 'hinge', n: '숙였다 펴며 들기', m: '대둔근·햄스트링·기립근', f: function (c) { return c.stand && (c.hold || c.back) && c.inTop(['gmax', 'hams', 'erector'], 1); } },
  { id: 'dbfly', n: '누워서 팔 벌렸다 모으기', m: '가슴', f: function (c) { return c.trunk && c.post === 'supine' && c.hold && c.inTop(['chest'], 1) && c.mv.elbow < 0.35 * c.mv.shoulder; } },
  { id: 'bench', n: '누워서 밀기', m: '가슴·삼두', f: function (c) { return c.trunk && c.post === 'supine' && c.hold && c.inTop(['chest'], 2); } },
  { id: 'incline', n: '비스듬히 누워 밀기', m: '윗가슴·전면 삼각', f: function (c) { return c.trunk && c.post === 'incline' && c.hold && c.inTop(['chest', 'delt', 'triceps'], 1); } },
  { id: 'ohp', n: '머리 위로 밀기', m: '어깨·삼두', f: function (c) { return (c.post === 'upright') && c.hold && c.handsHigh && c.inTop(['delt', 'triceps'], 2); } },
  { id: 'pushup', n: '엎드려 밀기', m: '가슴·삼두', f: function (c) { return c.hands && (c.post === 'prone' || c.post === 'lean') && c.inTop(['chest', 'triceps', 'delt'], 1); } },
  { id: 'dip', n: '버티고 몸 내리기', m: '삼두·가슴', f: function (c) { return c.hands && !c.feet && !c.trunk && c.inTop(['triceps', 'chest'], 2); } },
  { id: 'pullup', n: '매달려 끌어올리기', m: '광배·이두', f: function (c) { return c.hang && c.inTop(['lats', 'biceps'], 2); } },
  { id: 'cablefly', n: '줄 모아 조이기', m: '가슴', f: function (c) { return c.cableHand && c.inTop(['chest'], 1); } },
  { id: 'abduct', n: '다리 옆으로 들기', m: '중둔근', f: function (c) { return c.top[0] === 'gmed'; } },
  { id: 'adduct', n: '다리 안으로 모으기', m: '내전근', f: function (c) { return c.top[0] === 'adduct'; } },
  { id: 'legraise', n: '다리 들어올리기', m: '장요근·복근', f: function (c) { return c.inTop(['hipflex'], 1); } },
  { id: 'situp', n: '윗몸 말기', m: '복근', f: function (c) { return c.top[0] === 'abs'; } },
  { id: 'sidebend', n: '옆구리 굽히기', m: '복사근', f: function (c) { return c.top[0] === 'obliques'; } },
  { id: 'shrug', n: '어깨 으쓱', m: '상부 승모', f: function (c) { return c.top[0] === 'traps' && c.childTop(['trapU'], 1); } },
  { id: 'lateral', n: '옆으로 들어올리기', m: '측면 삼각', f: function (c) { return c.topC[0] === 'sdelt'; } },
  { id: 'revfly', n: '뒤로 벌리기', m: '후면 삼각', f: function (c) { return c.childTop(['rdelt'], 1) || (c.top[0] === 'traps' && c.childTop(['rdelt'], 3)); } },
  { id: 'cablerow', n: '줄 당기기', m: '광배·등', f: function (c) { return c.cableHand && c.inTop(['lats', 'traps'], 2); } },
  { id: 'row', n: '숙여서 당기기', m: '광배·등', f: function (c) { return c.post === 'lean' && c.hold && c.inTop(['lats', 'traps'], 2); } },
  { id: 'curl', n: '팔 굽혀 들기', m: '이두·전완', f: function (c) { return !c.hang && c.inTop(['biceps'], 1); } },
  { id: 'ext', n: '팔 펴서 들기', m: '삼두', f: function (c) { return !c.hands && c.top[0] === 'triceps'; } },
  { id: 'raise', n: '앞으로 들어올리기', m: '전면 삼각', f: function (c) { return c.topC[0] === 'fdelt'; } },
  { id: 'backext', n: '몸통 젖히기', m: '기립근', f: function (c) { return c.top[0] === 'erector'; } }
];
var POSTW = { upright: '서서', lean: '숙여서', leanBack: '젖혀서', incline: '기대서', supine: '누워서', prone: '엎드려', inverted: '거꾸로', seated: '앉아서' };

/* =====================================================================
   3. WORLD + EQUIPMENT GEOMETRY
   Equipment frame: origin on the floor at (x, 0, z), yaw rot; a user faces local +Z.
   ===================================================================== */
var W = null;
function newWorld(opt) {
  opt = opt || {};
  W = { t: 0, eq: [], nextId: 1, mus: {}, ms: {}, reps: 0, dex: { found: {}, inv: [] }, ev: [], rt: {}, win: {}, winMeta: null,
    lastRepT: -9, streakKey: null, streak: 0, winceT: -9, winceUntil: -9, hands: [kin0(), kin0()], prev: null, live: null,
    reduced: false, dirty: true, sym: true, body: null, setOpen: {}, input: { x: 0, z: 0, run: false, jump: false }, loco: loco0(), lock: { scap: false, chest: false, arch: false }, scU: [[0, 0], [0, 0]], strain: 0, squeeze: 0 };
  resetWin();
  MUS.forEach(function (m) { W.mus[m.k] = { stim: [0, 0], size: [1, 1], fat: [0, 0], act: [0, 0], pump: [0, 0], s0: [1, 1], lastT: [-99, -99], start: [1, 1] }; });
  W.body = { pose: basePose(opt.x || 0, opt.z || 0.6, opt.yaw || 0), att: [null, null, null, null], hold: null, back: null, vy: 0, drag: null };
  if (!opt.empty) defaultGym();
  plantFeetHere();
  return W;
}
function kin0() { return { p: null, v: [0, 0, 0], a: [0, 0, 0], step: 0, speed: 0 }; }
function resetWin() { W.win = {}; W.winMeta = { speed: 0, handsHigh: false, mv: { shoulder: 0, elbow: 0, hip: 0, knee: 0, ankle: 0, spine: 0 } }; }
function defaultGym() {
  addEq('bench', -1.1, 0.0, { rot: 0 });
  addEq('barbell', -0.2, -0.6, { kg: 40 });
  addEq('dumbbell', 0.9, 0.3, { kg: 6 });
  addEq('pullbar', -1.9, -2.2);
  addEq('pecdeck', 1.5, -2.0);
  addEq('mat', -2.5, 1.3);
}
function eqById(id) { for (var i = 0; i < W.eq.length; i++) if (W.eq[i].id === id) return W.eq[i]; return null; }
function isFree(e) { return !!EQ[e.type].free; }
function eqR(e) { return rotY(e.rot || 0); }
function eqW(e, l) { return add([e.x, 0, e.z], mv(eqR(e), l)); }
function eqL(e, w) { return mtv(eqR(e), sub(w, [e.x, 0, e.z])); }
function addEq(type, x, z, ex) {
  var d = EQ[type]; if (!d) return null;
  var e = { id: W.nextId++, type: type, x: clamp(x, -GYM + 0.3, GYM - 0.3), z: clamp(z, -GYM + 0.3, GYM - 0.3), rot: 0,
    kg: d.kg ? d.kg[3] : 0, ang: d.ang ? d.ang[3] : 0, h: d.h ? d.h[3] : 0, hL: d.h2 ? d.h2[3] : 0, hR: d.h2 ? d.h2[3] : 0,
    mode: 'ext', state: 'rest', pos: [x, 0, z], axis: [1, 0, 0], mt: [0, 0], ver: 0 };
  if (ex) for (var k in ex) e[k] = ex[k];
  W.eq.push(e);
  if (d.free) { e.axis = mv(eqR(e), [1, 0, 0]); restObj(e, [e.x, 2, e.z]); }
  if (d.machine) machineReset(e);
  W.dirty = true;
  return e;
}
var FOOT = { bench: 0.75, mat: 0.6, pullbar: 0.65, rack: 0.7, cable: 0.7, pecdeck: 0.95, latpull: 0.95, legmach: 0.9, legpress: 1.1 };
function footR(t) { return FOOT[t] || 0.25; }
function spotFree(t, x, z, skip) {
  if (Math.abs(x) > GYM - 0.4 || Math.abs(z) > GYM - 0.4) return false;
  var tf = t === 'body' || (EQ[t] && EQ[t].free), tr = t === 'body' ? 0.32 : footR(t);
  for (var i = 0; i < W.eq.length; i++) {
    var o = W.eq[i]; if (o === skip) continue;
    if (t === 'body' && W.body.hold && W.body.hold.eq === o.id) continue;
    var need = (tf && EQ[o.type].free) ? 0 : tr + footR(o.type);
    if (Math.hypot(o.x - x, o.z - z) < need) return false;
  }
  return true;
}
function freeSpot(t, x, z, skip) {
  if (spotFree(t, x, z, skip)) return [x, z];
  for (var r = 0.25; r < 2 * GYM; r += 0.25) {
    var best = null, bd = 1e9, n = Math.max(8, Math.round(r * 16));
    for (var k = 0; k < n; k++) {
      var a = k / n * Math.PI * 2, cx = x + Math.cos(a) * r, cz = z + Math.sin(a) * r;
      if (spotFree(t, cx, cz, skip)) { var d = Math.hypot(cx, cz); if (d < bd) { bd = d; best = [cx, cz]; } }
    }
    if (best) return best;
  }
  return [x, z];
}
function objR(e) {
  if (e.type === 'barbell') return 0.06 + clamp((e.kg - 20) / 180, 0, 1) * 0.165;
  if (e.type === 'dumbbell') return 0.045 + clamp(e.kg / 40, 0, 1) * 0.06;
  if (e.type === 'kettlebell') return 0.075 + clamp(e.kg / 48, 0, 1) * 0.06;
  return 0.05;
}
function gripOff(e) { return e.type === 'kettlebell' ? 2 * objR(e) + 0.05 : objR(e); }
function benchTop() { return 0.47; }
function rectL(e, c, hx, hz, tilt, kind) {
  var R = mm(eqR(e), rotX(tilt || 0));
  return { c: eqW(e, c), n: col(R, 1), ax: col(R, 0), az: col(R, 2), hx: hx, hz: hz, eq: e.id, kind: kind || 'pad' };
}
function surfaces() {
  var out = [];
  W.eq.forEach(function (e) {
    var t = benchTop(), a;
    if (e.type === 'bench') {
      a = e.ang * D2R;
      out.push(rectL(e, [0, t, 0.25], 0.15, 0.25, 0));
      out.push(rectL(e, [0, t + Math.sin(a) * 0.425, -Math.cos(a) * 0.425], 0.15, 0.425, a, 'back'));
    } else if (e.type === 'mat') out.push(rectL(e, [0, 0.03, 0], 0.45, 0.95, 0));
    else if (e.type === 'pecdeck') { out.push(rectL(e, [0, 0.48, 0.05], 0.2, 0.2, 0)); out.push(rectL(e, [0, 0.95, -0.17], 0.2, 0.35, 90 * D2R)); }
    else if (e.type === 'latpull') out.push(rectL(e, [0, 0.5, 0], 0.2, 0.2, 0));
    else if (e.type === 'legmach') { out.push(rectL(e, [0, 0.5, 0.12], 0.2, 0.24, 0)); out.push(rectL(e, [0, 0.88, -0.14], 0.2, 0.3, 90 * D2R)); }
    else if (e.type === 'legpress') { out.push(rectL(e, [0, 0.45, 0.1], 0.22, 0.2, 0)); a = 45 * D2R; out.push(rectL(e, [0, 0.45 + Math.sin(a) * 0.4, -0.1 - Math.cos(a) * 0.4], 0.22, 0.4, a)); }
  });
  return out;
}
function surfQuery(s, P) {
  var q = sub(P, s.c);
  return { a: dot(q, s.ax), b: dot(q, s.az), d: dot(q, s.n) };
}
function inRect(s, r, m) { return Math.abs(r.a) <= s.hx + m && Math.abs(r.b) <= s.hz + m; }
// highest support under a point (floor, pads, rack hooks); returns y
function supportY(P, e) {
  var best = 0;
  surfaces().forEach(function (s) {
    if (s.n[1] < 0.6) return;
    var r = surfQuery(s, P); if (!inRect(s, r, 0)) return;
    var y = P[1] - r.d; if (y <= P[1] + 0.1 && y > best) best = y;
  });
  return best;
}
function restObj(e, from) {
  var P = [clamp(from[0], -GYM + 0.15, GYM - 0.15), from[1], clamp(from[2], -GYM + 0.15, GYM - 0.15)];
  e.state = 'rest';
  if (e.type === 'barbell') {
    var hook = null;
    W.eq.forEach(function (r) { if (r.type === 'rack' && dist([r.x, 0, r.z], [P[0], 0, P[2]]) < 0.35 && P[1] >= r.h - 0.2) hook = r; });
    if (hook) { e.pos = [hook.x, hook.h + 0.03, hook.z]; e.axis = mv(eqR(hook), [1, 0, 0]); return; }
  }
  e.axis = norm([e.axis[0], 0, e.axis[2]], [1, 0, 0]);
  e.pos = [P[0], supportY(P, e) + gripOff(e), P[2]];
}
function restAll() { W.eq.forEach(function (e) { if (isFree(e) && e.state === 'rest') restObj(e, e.pos); }); }
function cableHandle(e, side) { var g = side === 0 ? 1 : -1; return eqW(e, [g * 0.86, (side === 0 ? e.hL : e.hR), 0.05]); }
function cablePulley(e, side) { var g = side === 0 ? 1 : -1; return eqW(e, [g * 0.86, (side === 0 ? e.hL : e.hR), 0]); }

/* ----- machines: constrained handle paths with resistance ----- */
var MACH = {
  pecdeck: {
    range: [-10 * D2R, 100 * D2R], start: 0, limb: 'hand', shared: false, R: 0.285, cy: 1.17, cz: -0.06,
    elbow: function (e, s, t) { var g = SG[s], k = MACH.pecdeck; return eqW(e, [g * 0.17 + g * Math.cos(t) * k.R, k.cy, k.cz + Math.sin(t) * k.R]); },
    pos: function (e, s, t) { return add(MACH.pecdeck.elbow(e, s, t), mv(eqR(e), [0, 0.325, 0.05])); },
    pole: function (e, s, t) { return mv(eqR(e), [SG[s] * Math.cos(t), -0.15, Math.sin(t)]); },
    proj: function (e, s, P) { var l = eqL(e, P), g = SG[s], k = MACH.pecdeck; return Math.atan2(l[2] - 0.05 - k.cz, g * (l[0] - g * 0.17)); },
    force: function (e, s, t) { var g = SG[s], tan = norm([-Math.sin(t) * g, 0, Math.cos(t)]); return mul(mv(eqR(e), tan), -e.kg * GRAV * 0.26 / 0.285); }
  },
  latpull: {
    range: [1.30, 1.68], start: 1.66, limb: 'hand', shared: true,
    // the cable lets the bar swing in toward the upper chest as it comes down
    pos: function (e, s, t) { return eqW(e, [SG[s] * (e.gw || 0.40), t, 0.08 + 0.14 * clamp((t - 1.22) / 0.36, 0, 1)]); },
    proj: function (e, s, P) { return eqL(e, P)[1]; },
    force: function (e, s, t) { return [0, e.kg * GRAV / 2, 0]; },
    pole: function (e, s, t) { return norm(mv(eqR(e), [SG[s] * 0.5, -1, -0.35])); }
  },
  legmach: {
    range: [0, 85 * D2R], start: 0, limb: 'foot', shared: false,
    pos: function (e, s, t) { return eqW(e, [SG[s] * 0.09, 0.53 - Math.cos(t) * 0.42, 0.43 + Math.sin(t) * 0.42]); },
    proj: function (e, s, P) { var l = eqL(e, P); return Math.atan2(l[2] - 0.43, 0.53 - l[1]); },
    force: function (e, s, t) { var tan = mv(eqR(e), [0, Math.sin(t), Math.cos(t)]), F = e.kg * GRAV * 0.35 / 0.42 / 2; return mul(tan, e.mode === 'curl' ? F : -F); }
  },
  legpress: {
    range: [0, 0.26], start: 0.02, limb: 'foot', shared: true,
    dir: function (e) { return mv(eqR(e), norm([0, 0.45, 0.89])); },
    pos: function (e, s, t) { return add(eqW(e, [SG[s] * 0.13, 0.9, 0.47]), mul(MACH.legpress.dir(e), t)); },
    proj: function (e, s, P) { return dot(sub(P, eqW(e, [SG[s] * 0.13, 0.9, 0.47])), MACH.legpress.dir(e)); },
    force: function (e, s, t) { return mul(MACH.legpress.dir(e), -e.kg * GRAV * 0.7 / 2); }
  }
};
function relaxMachines(dt) {
  var b = W.body;
  W.eq.forEach(function (e) {
    var m = MACH[e.type]; if (!m || !e.mt) return;
    if (b.att.some(function (a) { return a && a.kind === 'machine' && a.eq === e.id; })) return;
    var r = e.rest == null ? m.start : e.rest, k = W.reduced ? 1 : Math.min(1, dt * 6);
    for (var s = 0; s < 2; s++) if (fin(e.mt[s]) && Math.abs(e.mt[s] - r) > 1e-4) e.mt[s] += (r - e.mt[s]) * k; else e.mt[s] = r;
  });
}
function machineReset(e) { var m = MACH[e.type]; var t = e.type === 'legmach' && e.mode === 'curl' ? 75 * D2R : m.start; e.mt = [t, t]; e.rest = t; }
function machineForce(e, s) {
  var m = MACH[e.type], span = m.range[1] - m.range[0], r = e.rest == null ? m.start : e.rest;
  var lift = sstep(Math.abs(e.mt[s] - r) / span, 0.0, 0.06);
  return mul(m.force(e, s, e.mt[s]), lift);
}

/* =====================================================================
   4. SUPPORTS + BODY SOLVING ("snap and stay", no rigid-body solver)
   att[0..3] = hand L, hand R, foot L, foot R:
     {kind:'plant', pos, fwd, up}  feet on a surface (ball fixed)
     {kind:'bar'|'surface', pos}   hands gripping a bar / palm on a surface (support)
     {kind:'machine', eq, s}       limb end on a machine handle/pad (resistance, no support)
     {kind:'cable', eq, side}      cable handle in hand / on ankle (tension toward pulley)
   ===================================================================== */
function limbEnd(S, i) { return i < 2 ? S.gr[i] : S.an[i - 2]; }
function bodyPts(S) {
  var pts = [{ P: S.P, r: 0.11, k: 'pelvis' }, { P: add(lerpV(S.hip[0], S.hip[1], 0.5), mv(S.Rp, [0, -0.095, -0.02])), r: 0, k: 'pelvis' }, { P: S.lum, r: 0.10, k: 'abd' }, { P: lerpV(S.lum, S.tho, 0.5), r: 0.11, k: 'abd' },
    { P: S.tho, r: 0.11, k: 'chest' }, { P: S.chestC, r: 0.12, k: 'chest' }, { P: S.neckB, r: 0.07, k: 'chest' }, { P: S.head, r: 0.11, k: 'head' }];
  for (var s = 0; s < 2; s++) {
    pts.push({ P: S.kn[s], r: 0.055, k: 'leg', s: s }, { P: lerpV(S.hip[s], S.kn[s], 0.5), r: 0.07, k: 'leg', s: s }, { P: lerpV(S.kn[s], S.an[s], 0.5), r: 0.05, k: 'leg', s: s },
      { P: S.an[s], r: 0.045, k: 'foot', s: s }, { P: S.heel[s], r: 0.0, k: 'foot', s: s }, { P: S.ball[s], r: 0.0, k: 'foot', s: s });
  }
  return pts;
}
function legLocked(s) { var b = W.body, a = b.att[2 + s]; return !!a || (b.drag && b.drag.part === 'foot' && (b.drag.side === s || (W.sym && b.drag.both))); }
function pushOut() {
  var b = W.body, p = b.pose, Ss = surfaces();
  for (var it = 0; it < 4; it++) {
    var S = skel(p), pts = bodyPts(S), bn = null, bp = 0.0005;
    for (var i = 0; i < pts.length; i++) {
      var q = pts[i];
      if (q.k === 'foot' && legLocked(q.s)) continue;
      if (q.k === 'leg' && b.att[2 + q.s] && b.att[2 + q.s].kind === 'machine') continue;
      var pen = q.r - q.P[1]; if (pen > bp) { bp = pen; bn = [0, 1, 0]; }
      for (var k = 0; k < Ss.length; k++) {
        var s = Ss[k], r = surfQuery(s, q.P);
        if (!inRect(s, r, 0.03) || r.d < -0.12) continue;
        pen = q.r - r.d; if (pen > bp) { bp = pen; bn = s.n; }
      }
    }
    if (!bn) break;
    p.p = madd(p.p, bn, bp);
  }
}
function trunkContacts(S) {
  var Ss = surfaces(), out = {};
  bodyPts(S).forEach(function (q) {
    if (q.k === 'leg' || q.k === 'foot') return;
    var gap = q.P[1] - q.r;
    if (gap < 0.03 && (!out[q.k] || gap < out[q.k].gap)) out[q.k] = { seg: q.k, pos: [q.P[0], 0, q.P[2]], gap: gap };
    Ss.forEach(function (s) {
      var r = surfQuery(s, q.P); if (!inRect(s, r, 0.03) || r.d < -0.12) return;
      gap = r.d - q.r;
      // sphere-approximated torso on a tilted backrest leaves a small gap; count it as resting
      if (gap < (s.kind === 'back' ? 0.11 : 0.03) && (!out[q.k] || gap < out[q.k].gap)) out[q.k] = { seg: q.k, pos: madd(q.P, s.n, -q.r), gap: gap };
    });
  });
  return Object.keys(out).map(function (k) { return out[k]; });
}
function limbContacts(S) {
  var out = [], Ss = surfaces();
  for (var s = 0; s < 2; s++) {
    if (W.body.att[2 + s]) continue;
    var pts = [[S.kn[s], 0.055, 'shin'], [lerpV(S.kn[s], S.an[s], .5), 0.05, 'shin'], [S.heel[s], 0, 'foot'], [S.ball[s], 0, 'foot'], [S.an[s], 0.045, 'foot']], hit = {};
    pts.forEach(function (q) {
      var touch = q[0][1] - q[1] < 0.02;
      Ss.forEach(function (sf) { var r = surfQuery(sf, q[0]); if (inRect(sf, r, 0.03) && r.d > -0.12 && r.d < q[1] + 0.02) touch = true; });
      if (touch && !hit[q[2]]) { hit[q[2]] = 1; out.push({ seg: q[2] + s, pos: q[0].slice(), prio: 2, kind: 'limb' }); }
    });
  }
  return out;
}
function computeSupports(S) {
  var b = W.body, out = [];
  S = S || skel(b.pose);
  for (var s = 0; s < 2; s++) {
    var af = b.att[2 + s];
    if (af && af.kind === 'plant') out.push({ seg: 'foot' + s, pos: S.heel[s][1] > S.ball[s][1] + 0.015 ? S.ball[s].slice() : lerpV(S.heel[s], S.ball[s], 0.55), prio: 2, kind: 'foot' });
    var ah = b.att[s];
    if (ah && (ah.kind === 'bar' || ah.kind === 'surface')) out.push({ seg: 'farm' + s, pos: S.gr[s], prio: 1, kind: ah.kind });
  }
  trunkContacts(S).forEach(function (c) { out.push({ seg: c.seg, pos: c.pos, prio: 3, kind: 'trunk' }); });
  limbContacts(S).forEach(function (c) { out.push(c); });
  return out;
}
function attTarget(i, S) {
  var a = W.body.att[i]; if (!a) return null;
  if (a.kind === 'machine') { var e = eqById(a.eq); if (!e) return null; return MACH[e.type].pos(e, i % 2, e.mt[i % 2]); }
  if (a.kind === 'bar' || a.kind === 'surface') return a.pos;
  return null;
}
function solveBody() {
  var b = W.body, p = b.pose, d = b.drag, S, i, s;
  for (var it = 0; it < 4; it++) {
    S = skel(p);
    for (s = 0; s < 2; s++) {
      var af = b.att[2 + s];
      if (af && af.kind === 'plant') {
        var fa = footAnkle(S.hip[s], af), r = LEG - 0.003, dd = dist(S.hip[s], fa.A);
        if (dd > r) { p.p = madd(p.p, sub(fa.A, S.hip[s]), (dd - r) / dd); S = skel(p); }
      }
    }
    for (s = 0; s < 2; s++) {
      var ah = b.att[s];
      if (ah && (ah.kind === 'bar' || ah.kind === 'surface')) {
        var r2 = ARM - 0.003, d2 = dist(S.sh[s], ah.pos);
        if (d2 > r2) { p.p = madd(p.p, sub(ah.pos, S.sh[s]), (d2 - r2) / d2); S = skel(p); }
      }
    }
    barBodyStop(p);
    pushOut();
  }
  p.p = [clamp(p.p[0], -GYM, GYM), clamp(p.p[1], -0.3, 4), clamp(p.p[2], -GYM, GYM)];
  limbIK();
  enforce(p, [!!(b.att[2] && b.att[2].kind === 'plant'), !!(b.att[3] && b.att[3].kind === 'plant')]);
  guard();
}
// a gripped pull-up bar is a solid rod: the chest and face pass behind it, not through it
function barBodyStop(p) {
  var b = W.body, a = b.att[0], e = a && a.kind === 'bar' && eqById(a.eq);
  if (!e || !b.att[1] || b.att[1].kind !== 'bar') return;
  var c = eqW(e, [0, e.h, 0]), ax = mv(eqR(e), [1, 0, 0]), S = skel(p), back = mul(col(S.Rc, 2), -1);
  [[S.chestC, 0.13], [S.neckB, 0.08], [S.head, 0.12]].forEach(function (q) {
    var v = sub(q[0], c); v = sub(v, mul(ax, dot(v, ax)));
    var dd = len(v); if (dd >= q[1] + 0.02) return;
    var hb = [back[0], 0, back[2]], hl = len(hb); if (hl < 1e-3) return; hb = mul(hb, 1 / hl);
    var push = q[1] + 0.02 - dd; p.p = madd(p.p, hb, push);
  });
}
// a barbell held in both hands cannot pass through the chest: stop the hand at the chest surface
function barChestStop(S, s, T) {
  var b = W.body, e = b.hold && b.hold.h[0] && b.hold.h[1] && eqById(b.hold.eq);
  if (!e || e.type !== 'barbell') return T;
  var l = mtv(S.Rc, sub(T, S.sh[s])), zmin = 0.15 + 0.05 * (W.mus.chestM.size[s] - 1) + objR(e) * 0.2;
  if (l[1] < -0.5 || l[1] > 0.1 || l[2] < -0.05 || l[2] >= zmin) return T;
  l[2] = zmin; return add(S.sh[s], mv(S.Rc, l));
}
function limbIK() {
  var b = W.body, p = b.pose, d = b.drag, S = skel(p), s, T;
  for (s = 0; s < 2; s++) {
    var af = b.att[2 + s], fdw = null;
    if (af && af.kind === 'plant') {
      var fa = footAnkle(S.hip[s], af);
      legIK(p, S, s, fa.A, legPole(S, s, af.fwd)); fdw = fa.fd;
    } else if (af && af.kind === 'machine') {
      var e = eqById(af.eq); T = attTarget(2 + s, S);
      if (T) { legIK(p, S, s, T, legPole(S, s)); fdw = e.type === 'legpress' ? mv(eqR(e), norm([0, 0.89, -0.45])) : null; }
    } else if (d && d.part === 'foot' && d.tg[s]) legIK(p, S, s, d.tg[s], legPole(S, s));
    if (fdw) alignFoot(p, s, fdw);
  }
  S = skel(p);
  for (s = 0; s < 2; s++) {
    T = attTarget(s, S);
    var am = b.att[s], me = am && am.kind === 'machine' && eqById(am.eq), mp = me && MACH[me.type].pole;
    if (mp) { var pl = mp(me, s, me.mt[s]), rr = ik2(S.sh[s], T, BD.upper, BD.fore, pl); p.arm[s].e = setLimb(p.arm[s], S.Rc, rr.d1, rr.d2, pl); continue; }
    if (!T && d && d.part === 'hand' && d.tg[s]) T = barChestStop(S, s, d.tg[s]);
    if (T && am && am.kind === 'bar') { var bw = Math.abs(dot(sub(T, S.chestC), col(S.Rc, 0))), bp = norm(mv(S.Rc, [SG[s] * clamp(1.6 - bw * 2.6, 0.15, 1), -0.25, 0.2])), rb = ik2(S.sh[s], T, BD.upper, BD.fore, bp); p.arm[s].e = setLimb(p.arm[s], S.Rc, rb.d1, rb.d2, bp); continue; }
    if (T) armIK(p, S, s, [T[0], Math.max(T[1], 0.03), T[2]]);
  }
}
function settle(dt) {
  var b = W.body, p = b.pose;
  if (computeSupports().length) { b.vy = 0; return; }
  if (autoPlantFeet(0.03)) { b.vy = 0; return; }
  b.vy = Math.min(b.vy + GRAV * dt, 7);
  var dy = W.reduced ? 0.6 : b.vy * dt, n = Math.max(1, Math.ceil(dy / 0.05));
  for (var i = 0; i < n; i++) {
    p.p[1] -= dy / n; pushOut();
    if (computeSupports().length || autoPlantFeet(0.03)) { b.vy = 0; break; }
  }
}
function surfaceUnder(P, tol) {
  if (P[1] > -0.08 && P[1] < tol) return { pos: [P[0], 0, P[2]], up: [0, 1, 0] };
  var best = null;
  surfaces().forEach(function (s) {
    if (s.n[1] < 0.5) return;
    var r = surfQuery(s, P); if (!inRect(s, r, 0) || r.d < -0.08 || r.d > tol) return;
    if (!best || r.d < best.d) best = { pos: madd(P, s.n, -r.d), up: s.n, d: r.d, eq: s.eq };
  });
  return best;
}
function plantFoot(s, tol) {
  var b = W.body, S = skel(b.pose), su = surfaceUnder(S.ball[s], tol);
  if (!su) return false;
  var f = S.fd[s], fwd = norm(sub(f, mul(su.up, dot(f, su.up))), col(S.Rp, 2));
  b.att[2 + s] = { kind: 'plant', pos: su.pos, fwd: fwd, up: su.up, eq: su.eq || null };
  return true;
}
function autoPlantFeet(tol) {
  var b = W.body, any = false;
  for (var s = 0; s < 2; s++) { if (b.att[2 + s]) { any = true; continue; } if (plantFoot(s, tol)) any = true; }
  return any;
}
function plantFeetHere() { var b = W.body; b.att[2] = null; b.att[3] = null; plantFoot(0, 0.05); plantFoot(1, 0.05); }
function poseOK(p) {
  var ok = true;
  JSON.stringify(p, function (k, v) { if (typeof v === 'number' && !isFinite(v)) ok = false; return v; });
  return ok && Math.abs(p.p[0]) < 50 && Math.abs(p.p[1]) < 50 && Math.abs(p.p[2]) < 50;
}
function guard() { if (!poseOK(W.body.pose)) resetPose(); }
function dropAll() {
  var b = W.body;
  if (b.hold) releaseHold();
  if (b.back) dropBack();
  for (var i = 0; i < 4; i++) detach(i);
}
function resetPose(x, z, yaw) {
  var b = W.body, p = b.pose;
  var px = fin(x) ? x : (p && poseOK(p) ? clamp(p.p[0], -GYM + 0.5, GYM - 0.5) : 0);
  var pz = fin(z) ? z : (p && poseOK(p) ? clamp(p.p[2], -GYM + 0.5, GYM - 0.5) : 0.6);
  var yw = fin(yaw) ? yaw : (p && poseOK(p) ? bodyYaw() : 0);
  try { dropAll(); } catch (err) { b.hold = null; b.back = null; b.att = [null, null, null, null]; }
  b.pose = basePose(px, pz, yw); b.att = [null, null, null, null]; b.drag = null; b.vy = 0;
  pushOut(); plantFeetHere();
  W.prev = null; W.rt = {}; W.hands = [kin0(), kin0()];
  if (W.loco) { W.loco.active = false; W.loco.air = null; W.loco.v = [0, 0]; W.loco.speed = 0; }
  W.ev.push({ type: 'reset' });
}
function bodyYaw() { var f = col(W.body.pose.R, 2); return Math.atan2(f[0], f[2]); }
function backPt(S) { return add(S.tho, mv(S.Rc, [0, BD.shY + 0.02, -0.12])); }

/* ----- holding, gripping, attaching ----- */
function detach(i) {
  var b = W.body, a = b.att[i]; if (!a) return;
  b.att[i] = null;
  if (a.kind === 'cable') { var e = eqById(a.eq); if (e) W.ev.push({ type: 'drop' }); }
}
function heldGrip(e, s) {
  if (e.type === 'barbell') return madd(e.pos, e.axis, (s === 0 ? 1 : -1) * (e.gw || 0.28));
  if (e.type === 'dumbbell') return madd(e.pos, e.axis, (s === 0 ? 1 : -1) * 0.16);
  return e.pos;
}
function holdObj(e, hands) {
  var b = W.body;
  if (b.hold && b.hold.eq !== e.id) releaseHold();
  if (b.back === e.id) b.back = null;
  if (b.knee === e.id) b.knee = null;
  hands = hands || [true, true];
  for (var s = 0; s < 2; s++) if (hands[s]) detach(s);
  b.hold = { eq: e.id, h: hands.slice() }; e.state = 'held';
  W.ev.push({ type: 'grab', eq: e.type }); W.dirty = true;
}
function releaseHold() {
  var b = W.body, h = b.hold; b.hold = null; if (!h) return;
  var e = eqById(h.eq); if (!e) return;
  restObj(e, e.pos); W.ev.push({ type: 'drop' }); W.dirty = true;
}
function putOnBack(e) {
  var b = W.body;
  if (b.hold && b.hold.eq === e.id) b.hold = null;
  if (b.back && b.back !== e.id) dropBack();
  b.back = e.id; e.state = 'back'; W.ev.push({ type: 'back' }); W.dirty = true;
}
function dropBack() {
  var b = W.body, e = eqById(b.back); b.back = null; if (!e) return;
  var S = skel(b.pose); restObj(e, madd(backPt(S), col(S.Rp, 2), -0.35)); W.dirty = true;
}
function gripBar(e, sides) {
  var b = W.body;
  sides = sides || [0, 1];
  if (b.hold) releaseHold();
  var S = skel(b.pose);
  sides.forEach(function (s) {
    var l = eqL(e, S.sh[s]), x = clamp(l[0], -0.55, 0.55);
    if (sides.length === 2) x = (s === 0 ? 1 : -1) * Math.max(0.24, Math.abs(l[0])) * Math.sign(l[0] || SG[s]);
    b.att[s] = { kind: 'bar', pos: eqW(e, [clamp(x, -0.55, 0.55), e.h, 0]), eq: e.id };
  });
  solveBody();
  if (b.att[2] || b.att[3]) {
    var S2 = skel(b.pose), bad = false;
    sides.forEach(function (s) { if (dist(S2.sh[s], b.att[s].pos) > ARM + 0.01) bad = true; });
    for (var f = 0; f < 2; f++) { var a = b.att[2 + f]; if (a && a.kind === 'plant' && dist(S2.hip[f], footAnkle(S2.hip[f], a).A) > LEG + 0.01) bad = true; }
    if (bad) { b.att[2] = null; b.att[3] = null; solveBody(); solveBody(); }
  }
  W.ev.push({ type: 'grip' });
}

/* ----- body dragging API (world coordinates; the UI projects the pointer) ----- */
var LIMB_I = { hand: 0, foot: 2 };
function snapshot() {
  var b = W.body;
  return JSON.stringify({ pose: b.pose, att: b.att, hold: b.hold, back: b.back, knee: b.knee || null, scU: W.scU, lock: W.lock, eq: W.eq.map(function (e) { return { id: e.id, pos: e.pos, axis: e.axis, state: e.state, mt: e.mt, gw: e.gw, uh: e.uh }; }) });
}
function restore(snap) {
  try {
    var o = JSON.parse(snap), b = W.body;
    if (!poseOK(o.pose)) return false;
    b.pose = o.pose; b.att = o.att; b.hold = o.hold; b.back = o.back; b.knee = o.knee || null; b.drag = null; b.vy = 0; W.loco.active = false; W.loco.air = null;
    if (o.scU) W.scU = o.scU; if (o.lock) W.lock = o.lock;
    o.eq.forEach(function (q) { var e = eqById(q.id); if (e) { e.pos = q.pos; e.axis = q.axis; e.state = q.state; e.mt = q.mt; e.gw = q.gw; e.uh = q.uh; } });
    W.eq.forEach(function (e) { if (e.state === 'held' && !(b.hold && b.hold.eq === e.id)) restObj(e, e.pos); if (e.state === 'back' && b.back !== e.id) restObj(e, e.pos); if (e.state === 'knee' && b.knee !== e.id) restObj(e, e.pos); });
    W.prev = null; W.rt = {};
    return true;
  } catch (err) { return false; }
}
var GWO = 0.14;  // grip-width marker sits this far inside the hand so it does not hide under the hand handle
function gripInfo(s) {
  var b = W.body, e, a = b.att[s];
  if (b.hold && b.hold.h[0] && b.hold.h[1] && (e = eqById(b.hold.eq)) && e.type === 'barbell')
    return { e: e, c: e.pos, ax: e.axis, w: e.gw || 0.28, lo: 0.14, hi: 0.5, set: function (w) { e.gw = w; var S = skel(b.pose); for (var k = 0; k < 2; k++) armIK(b.pose, S, k, heldGrip(e, k)); syncObjects(skel(b.pose)); } };
  if (a && a.kind === 'bar' && (e = eqById(a.eq)) && e.type === 'pullbar' && b.att[1 - s] && b.att[1 - s].kind === 'bar') {
    var c = eqW(e, [0, e.h, 0]), ax = mv(eqR(e), [1, 0, 0]);
    return { e: e, c: c, ax: ax, w: Math.abs(dot(sub(a.pos, c), ax)), lo: 0.12, hi: 0.62, set: function (w) { e.gw = w; for (var k = 0; k < 2; k++) if (b.att[k] && b.att[k].kind === 'bar') b.att[k].pos = madd(c, ax, SG[k] * w); solveBody(); } };
  }
  if (a && a.kind === 'machine' && (e = eqById(a.eq)) && e.type === 'latpull')
    return { e: e, c: eqW(e, [0, e.mt[0], 0.08 + 0.14 * clamp((e.mt[0] - 1.22) / 0.36, 0, 1)]), ax: mv(eqR(e), [1, 0, 0]), w: e.gw || 0.40, lo: 0.14, hi: 0.55, set: function (w) { e.gw = w; solveBody(); } };
  return null;
}
function handlePos(part, side) {
  var S = skel(W.body.pose);
  if (part === 'sc') return add(S.sh[side], mv(S.Rc, [SG[side] * 0.03, 0.075, -0.07]));
  if (part === 'gw') { var gi = gripInfo(side); return gi ? madd(gi.c, gi.ax, SG[side] * (gi.w - GWO)) : null; }
  if (part === 'hand') return S.gr[side];
  if (part === 'foot') return S.an[side];
  if (part === 'pelvis') return S.P;
  if (part === 'chest') return S.chestC;
  return S.head;
}
function dragStart(part, side, P) {
  var b = W.body, p = b.pose, S = skel(p);
  var d = { part: part, side: side, both: false, tg: [null, null], off: null, p0: copy(p), c0: null, path: [], att0: b.att.slice() };
  var seatedNow = col(S.Rc, 1)[1] > 0.8 && trunkContacts(S).some(function (c) { return c.seg === 'pelvis'; });
  if (part === 'foot' && seatedNow && b.att[2 + side] && b.att[2 + side].kind === 'plant') {
    d.heel = true; d.P0 = P.slice(); d.l0 = [b.att[2] ? b.att[2].lift || 0 : 0, b.att[3] ? b.att[3].lift || 0 : 0]; d.both = W.sym;
    b.drag = d; return;
  }
  if (part === 'hand' || part === 'foot') {
    var base = LIMB_I[part], partner = 1 - side, pa = b.att[base + partner], me = b.att[base + side];
    d.both = W.sym && !(pa && (pa.kind === 'plant') && !(me && me.kind === 'plant'));
    [side, partner].forEach(function (s) {
      if (s !== side && !d.both) return;
      var a = b.att[base + s];
      if (a && a.kind !== 'machine' && a.kind !== 'cable') b.att[base + s] = null;
    });
    d.tg[side] = limbEnd(S, base + side).slice();
    if (d.both) d.tg[partner] = limbEnd(S, base + partner).slice();
  } else if ((part === 'pelvis' || part === 'chest') && b.hold && col(S.Rc, 1)[1] < 0.7 && trunkContacts(S).length) { d.frozen = true; W.ev.push({ type: 'trunkHold' }); }
  else if (part === 'pelvis') d.off = sub(S.P, P);
  else if (part === 'sc') { if (W.lock && W.lock.scap) { W.lock.scap = false; W.scU = [[0.9, 0.75], [0.9, 0.75]]; W.ev.push({ type: 'unlock', k: 'scap' }); } d.P0 = P.slice(); d.u0 = copy(W.scU); }
  else if (part === 'gw') { d.gi = gripInfo(side); d.both = true; }
  else if (part === 'chest') { d.c0 = S.hipC; d.v0 = sub(P, S.hipC); }
  else if (part === 'head') d.l0 = [p.lum.slice(), p.tho.slice()];
  b.drag = d;
}
function rayT(e, m, s, ray, cur) {
  var lo = m.range[0], hi = m.range[1], span = hi - lo || 1, best = cur, bd = 1e9, N = 64, o = ray.o, dd = norm(ray.d);
  function cost(t) { var q = sub(m.pos(e, s, t), o), along = dot(q, dd); return len(sub(q, mul(dd, along))) + 0.02 * Math.abs(t - cur) / span; }
  for (var i = 0; i <= N; i++) { var t = lo + span * i / N, c = cost(t); if (c < bd) { bd = c; best = t; } }
  var step = span / N;
  for (var k = 0; k < 12; k++) { step *= 0.5; var a = clamp(best - step, lo, hi), c2 = clamp(best + step, lo, hi), ca = cost(a), cc = cost(c2); if (ca < bd) { bd = ca; best = a; } else if (cc < bd) { bd = cc; best = c2; } }
  return best;
}
function dragMove(P, ray) {
  var b = W.body, d = b.drag, p = b.pose; if (!d || !P || !fin(P[0]) || !fin(P[1]) || !fin(P[2])) return;
  if (ray && !(fin(ray.o[0]) && fin(ray.d[0]))) ray = null;
  if (d.frozen) return;
  var S = skel(p);
  d.path.push(P.slice());
  if (d.heel) {
    var lift = clamp((P[1] - d.P0[1]) / 0.1 * 40 * D2R, -40 * D2R, 45 * D2R);
    [d.side, 1 - d.side].forEach(function (s5) { if (s5 !== d.side && !d.both) return; var af5 = b.att[2 + s5]; if (af5 && af5.kind === 'plant') af5.lift = clamp(d.l0[s5] + lift, 0, 45 * D2R); });
    solveBody(); return;
  }
  if (d.part === 'sc') {
    var dl = mtv(S.Rc, sub(P, d.P0)), u = d.u0[d.side];
    var v = [clamp(u[0] - dl[2] / 0.05, -1, 1), clamp(u[1] - dl[1] / 0.05, -1, 1)];
    W.scU[d.side] = v; if (W.sym) W.scU[1 - d.side] = v.slice();
    applyGirdle(1); solveBody(); W.dirty = true; return;
  }
  if (d.part === 'gw') {
    if (d.gi) d.gi.set(clamp(Math.abs(dot(sub(P, d.gi.c), d.gi.ax)) + GWO, d.gi.lo, d.gi.hi));
    W.dirty = true; return;
  }
  if (d.part === 'hand' || d.part === 'foot') {
    var base = LIMB_I[d.part], sides = d.both ? [d.side, 1 - d.side] : [d.side], doneM = {};
    var Pm = base === 0 && ray ? curlDepth(S, d.side, ray, P) : P;
    sides.forEach(function (s) {
      var T = s === d.side ? Pm : mirrorPt(S, Pm), a = b.att[base + s];
      if (base === 0 && b.hold && b.hold.h[0] && b.hold.h[1]) T = gripWidth(S, s, T);
      if (a && a.kind === 'machine') {
        var e = eqById(a.eq), m = e && MACH[e.type];
        if (!m || doneM[e.id]) return;
        var t = s === d.side && ray ? rayT(e, m, s, ray, e.mt[s]) : clamp(m.proj(e, s, T), m.range[0], m.range[1]);
        e.mt[s] = t;
        var pa = b.att[base + 1 - s];
        if (pa && pa.kind === 'machine' && pa.eq === e.id && (m.shared || (W.sym && d.both))) { e.mt[1 - s] = t; doneM[e.id] = 1; }
      } else d.tg[s] = T.slice();
    });
    solveBody();
  } else if (d.part === 'pelvis') {
    var T2 = add(P, d.off);
    T2 = [clamp(T2[0], -GYM, GYM), clamp(T2[1], -0.2, 3.4), clamp(T2[2], -GYM, GYM)];
    p.p = T2.slice();
    var feetOnly = b.att[2] && b.att[2].kind === 'plant' && !b.att[0] && !b.att[1] && !trunkContacts(skel(p)).length;
    if (feetOnly) balanceAssist();
    solveBody();
    if (dist(p.p, T2) > 0.35 && b.att.some(function (a) { return a && (a.kind === 'plant' || a.kind === 'bar' || a.kind === 'surface'); })) {
      for (var i = 0; i < 4; i++) if (b.att[i] && b.att[i].kind !== 'machine' && b.att[i].kind !== 'cable') b.att[i] = null;
      p.p = T2.slice(); solveBody(); W.ev.push({ type: 'break' });
    }
  } else if (d.part === 'chest') {
    var p0 = d.p0, R = rotBetween(norm(d.v0), norm(sub(P, d.c0)));
    var tipped = false;
    p.R = mm(R, p0.R); p.p = add(d.c0, mv(R, sub(p0.p, d.c0)));
    var up = col(p.R, 1)[1];
    if ((b.att[2] && b.att[2].kind === 'plant') || (b.att[3] && b.att[3].kind === 'plant')) {
      var test = copy(p), S2 = skel(test), err = 0;
      for (var s2 = 0; s2 < 2; s2++) {
        var af = b.att[2 + s2]; if (!af || af.kind !== 'plant') continue;
        var fa = footAnkle(S2.hip[s2], af); legIK(test, S2, s2, fa.A, legPole(S2, s2, af.fwd));
        var raw = mtv(S2.Rp, skel(test).th[s2]), lim = limitLegDir(raw, SG[s2]);
        err = Math.max(err, angB(raw, lim));
      }
      if (err > 14 * D2R || up < -0.2) {
        tipped = true; b.att[2] = null; b.att[3] = null;
        for (var s3 = 0; s3 < 2; s3++) { p.leg[s3] = copy(basePose(0, 0, 0).leg[s3]); p.leg[s3].d = norm([0.03 * SG[s3], -1, 0.12]); orthoH(p.leg[s3]); }
        d.p0 = copy(p); d.p0.R = mm([R[0], R[3], R[6], R[1], R[4], R[7], R[2], R[5], R[8]], p.R); d.p0.p = add(d.c0, mv([R[0], R[3], R[6], R[1], R[4], R[7], R[2], R[5], R[8]], sub(p.p, d.c0)));
        W.ev.push({ type: 'tip', back: col(p.R, 2)[1] > 0 });
      }
    }
    solveBody();
  } else if (d.part === 'head') {
    var v = mtv(S.Rp, sub(P, S.lum));
    var flex = Math.atan2(v[2], v[1]), lat = Math.atan2(-v[0], v[1]);
    p.lum[0] = flex * 0.55; p.tho[0] = flex * 0.45; p.lum[1] = lat * 0.5; p.tho[1] = lat * 0.5;
    solveBody();
  }
}
function curlDepth(S, s, ray, T) {
  var b = W.body;
  if (!(b.hold && b.hold.h[s]) || col(S.Rc, 1)[1] < 0.8) return T;
  var e = eqById(b.hold.eq); if (!e || e.type === 'barbell') return T;
  var fwd = col(S.Rc, 2), dd = norm(ray.d);
  if (Math.abs(dot(dd, fwd)) < 0.6) return T;
  var lt = mtv(S.Rc, sub(T, S.sh[s]));
  if (Math.abs(lt[0]) > 0.16 || lt[1] > 0.12) return T;
  var C = add(S.sh[s], mv(S.Rc, [0, -BD.upper, 0.03])), r = BD.fore;
  var oc = sub(ray.o, C), bq = dot(oc, dd), cq = dot(oc, oc) - r * r, disc = bq * bq - cq, best = null;
  if (disc >= 0) {
    var sq = Math.sqrt(disc), bs = -1e9;
    [-bq - sq, -bq + sq].forEach(function (t) { var q = add(ray.o, mul(dd, t)), f = dot(sub(q, C), fwd); if (f > bs) { bs = f; best = q; } });
  } else {
    var tc = -bq, q = add(ray.o, mul(dd, tc)), miss = len(sub(q, C)) - r;
    if (miss < 0.18) best = add(C, mul(norm(sub(q, C)), r));
  }
  if (!best || !fin(best[0]) || !fin(best[1]) || !fin(best[2])) return T;
  if (dot(sub(best, C), fwd) < -0.02) return T;
  return best;
}
function gripWidth(S, s, T) {
  var e = eqById(W.body.hold.eq); if (!e || e.type === 'kettlebell') return T;
  var mid = lerpV(S.sh[0], S.sh[1], 0.5), l = mtv(S.Rc, sub(T, mid));
  l[0] = SG[s] * (e.type === 'barbell' ? (e.gw || 0.28) : clamp(Math.abs(l[0]), 0.1, 0.75));
  return add(mid, mv(S.Rc, l));
}
function balanceAssist() {
  var b = W.body, p = b.pose, S = skel(p);
  var base = lerpV(lerpV(S.heel[0], S.ball[0], 0.45), lerpV(S.heel[1], S.ball[1], 0.45), 0.5);
  var fwd = norm([col(p.R, 2)[0], 0, col(p.R, 2)[2]], [0, 0, 1]), side = cross([0, 1, 0], fwd);
  for (var i = 0; i < 4; i++) {
    limbIK();
    var c = comOf(p), err = dot(sub(c, base), fwd);
    var upv = col(p.R, 1), lean = Math.atan2(dot(upv, fwd), upv[1]);
    var nl = clamp(lean - err * 1.4, -0.15, 1.2), dl = nl - lean;
    if (Math.abs(dl) < 1e-4) break;
    var R = rotAxis(side, dl);
    var Hc = skel(p).hipC;
    p.R = mm(R, p.R); p.p = add(Hc, mv(R, sub(p.p, Hc)));
  }
}
function comOf(p) {
  var S = skel(p), m = 0, c = [0, 0, 0];
  function a(P, k) { c = madd(c, P, k); m += k; }
  a(S.P, MASS.pelvis); a(lerpV(S.lum, S.tho, .5), MASS.abd); a(S.chestC, MASS.chest); a(S.head, MASS.head);
  for (var s = 0; s < 2; s++) { a(lerpV(S.sh[s], S.el[s], .5), MASS.uarm); a(lerpV(S.el[s], S.gr[s], .45), MASS.farm); a(lerpV(S.hip[s], S.kn[s], .45), MASS.thigh); a(lerpV(S.kn[s], S.an[s], .45), MASS.shin); }
  var b = W.body, e;
  if (b.hold && (e = eqById(b.hold.eq))) a(e.pos, e.kg);
  if (b.back && (e = eqById(b.back))) a(backPt(S), e.kg);
  return mul(c, 1 / m);
}
function p0Restore(d) { if (d.p0 && (d.part === 'hand' || d.part === 'foot')) { var p = W.body.pose; p.arm = copy(d.p0.arm); p.leg = copy(d.p0.leg); } }
function heldEqFor(side) {
  var b = W.body, a = b.att[side];
  if (!a && b.drag && b.drag.att0) a = b.drag.att0[side];
  if (b.hold && b.hold.h[side]) return b.hold.eq;
  if (a && a.eq != null && (a.kind === 'bar' || a.kind === 'machine' || a.kind === 'cable')) return a.eq;
  return null;
}
function dragEnd(isTap) {
  var b = W.body, d = b.drag; if (!d) return;
  b.drag = null;
  if (isTap === 'menu') { if (d.att0) for (var ia = 0; ia < 4; ia++) if (!b.att[ia] && d.att0[ia]) b.att[ia] = d.att0[ia]; p0Restore(d); solveBody(); return; }
  if (d.heel || d.part === 'sc' || d.part === 'gw') { solveBody(); return; }
  if (d.part === 'hand') {
    var sides = d.both ? [d.side, 1 - d.side] : [d.side];
    if (isTap) { if (b.hold && b.hold.h[d.side]) releaseHold(); else if (b.att[d.side] && b.att[d.side].kind === 'cable') detach(d.side); }
    else { sides = sides.filter(function (s) { var a = b.att[s]; return !(a && (a.kind === 'machine' || a.kind === 'cable')); }); if (sides.length) handRelease(sides); }
  } else if (d.part === 'foot') {
    var fs = d.both ? [d.side, 1 - d.side] : [d.side];
    if (isTap) { if (b.att[2 + d.side] && b.att[2 + d.side].kind === 'cable') detach(2 + d.side); }
    else fs.forEach(function (s) { var a = b.att[2 + s]; if (!(a && (a.kind === 'machine' || a.kind === 'cable'))) footRelease(s); });
  }
  solveBody();
}
function handRelease(sides) {
  var b = W.body, S = skel(b.pose);
  if (b.hold && sides.some(function (s) { return b.hold.h[s]; })) return;
  var s0 = sides[0], G0 = S.gr[s0];
  // pull-up bar
  var bar = null, bd = 0.2;
  W.eq.forEach(function (e) {
    if (e.type !== 'pullbar') return;
    var l = eqL(e, G0), dd = Math.hypot(l[1] - e.h, l[2]);
    if (Math.abs(l[0]) < 0.65 && dd < bd) { bd = dd; bar = e; }
  });
  if (bar) { gripBar(bar, sides); return; }
  // free weight
  var o = null, od = 0.2;
  W.eq.forEach(function (e) {
    if (!isFree(e) || e.state !== 'rest') return;
    [e.pos, heldGrip(e, 0), heldGrip(e, 1)].forEach(function (q) { var dd = dist(q, G0); if (dd < od) { od = dd; o = e; } });
  });
  if (o) { var hs = [false, false]; sides.forEach(function (s) { hs[s] = true; }); if (o.type === 'barbell') hs = [true, true]; holdObj(o, hs); return; }
  // cable handle
  var cb = nearestCable(G0, 0.2);
  if (cb) { var S3 = skel(b.pose), n0 = dist(S3.sh[0], cablePulley(cb.e, 0)) <= dist(S3.sh[0], cablePulley(cb.e, 1)) ? 0 : 1; sides.forEach(function (s, i) { attachCable(s, cb.e, sides.length === 2 ? (s === 0 ? n0 : 1 - n0) : cb.side); }); return; }
  sides.forEach(function (s) {
    var su = surfaceUnder(S.gr[s], 0.1);
    if (su) { b.att[s] = { kind: 'surface', pos: madd(su.pos, su.up, 0.03), eq: su.eq || null }; W.ev.push({ type: 'plant' }); }
  });
}
function footRelease(s) {
  var b = W.body, S = skel(b.pose), cb = nearestCable(S.an[s], 0.2);
  if (cb) { attachCable(2 + s, cb.e, cb.side); return; }
  plantFoot(s, 0.12);
}
function nearestCable(P, r) {
  var best = null;
  W.eq.forEach(function (e) {
    if (e.type !== 'cable') return;
    for (var side = 0; side < 2; side++) {
      if (cableUser(e, side) >= 0) continue;
      var dd = dist(cableHandle(e, side), P); if (dd < r) { r = dd; best = { e: e, side: side }; }
    }
  });
  return best;
}
function cableUser(e, side) { for (var i = 0; i < 4; i++) { var a = W.body.att[i]; if (a && a.kind === 'cable' && a.eq === e.id && a.side === side) return i; } return -1; }
function attachCable(i, e, side) {
  var b = W.body;
  if (i < 2 && b.hold && b.hold.h[i]) releaseHold();
  var u = cableUser(e, side); if (u >= 0) b.att[u] = null;
  b.att[i] = { kind: 'cable', eq: e.id, side: side }; W.ev.push({ type: 'grab', eq: 'cable' });
}

/* =====================================================================
   5. STATICS -> JOINT TORQUE VECTORS -> MUSCLES
   ===================================================================== */
var SEGP = { pelvis: null, abd: 'pelvis', chest: 'abd', head: 'chest', uarm0: 'chest', farm0: 'uarm0', uarm1: 'chest', farm1: 'uarm1',
  thigh0: 'pelvis', shin0: 'thigh0', foot0: 'shin0', thigh1: 'pelvis', shin1: 'thigh1', foot1: 'shin1' };
var JOINTS = [['lum', 'abd'], ['tho', 'chest'], ['neck', 'head'], ['sh0', 'uarm0'], ['el0', 'farm0'], ['sh1', 'uarm1'], ['el1', 'farm1'],
  ['hip0', 'thigh0'], ['kn0', 'shin0'], ['an0', 'foot0'], ['hip1', 'thigh1'], ['kn1', 'shin1'], ['an1', 'foot1']];
function under(seg, top) { while (seg) { if (seg === top) return true; seg = SEGP[seg]; } return false; }
function jointPt(S, j) {
  var s = +j.charAt(j.length - 1);
  switch (j.slice(0, -1)) { case 'sh': return S.sh[s]; case 'el': return S.el[s]; case 'hip': return S.hip[s]; case 'kn': return S.kn[s]; case 'an': return S.an[s]; }
  return j === 'lum' ? S.lum : (j === 'tho' ? S.tho : S.neckB);
}
var SUPW = { trunk: 10, foot: 5, limb: 3, surface: 2, bar: 2 };
function solve3(A, b) {
  var det = A[0] * (A[4] * A[8] - A[5] * A[7]) - A[1] * (A[3] * A[8] - A[5] * A[6]) + A[2] * (A[3] * A[7] - A[4] * A[6]);
  if (Math.abs(det) < 1e-12) return null;
  var inv = [(A[4] * A[8] - A[5] * A[7]), -(A[1] * A[8] - A[2] * A[7]), (A[1] * A[5] - A[2] * A[4]),
    -(A[3] * A[8] - A[5] * A[6]), (A[0] * A[8] - A[2] * A[6]), -(A[0] * A[5] - A[2] * A[3]),
    (A[3] * A[7] - A[4] * A[6]), -(A[0] * A[7] - A[1] * A[6]), (A[0] * A[4] - A[1] * A[3])];
  return mul(mv(inv, b), 1 / det);
}
// vertical reactions: weighted minimum norm subject to force + two moment balances
function distribute(sup, Wt, xc, zc) {
  var n = sup.length, R = [], act = [], i;
  for (i = 0; i < n; i++) { R.push(0); act.push(true); }
  if (!n || Wt <= 0) return R;
  for (var pass = 0; pass < n; pass++) {
    var A = [0, 0, 0, 0, 0, 0, 0, 0, 0], sw = 0;
    for (i = 0; i < n; i++) {
      if (!act[i]) continue;
      var w = SUPW[sup[i].kind] || 1, x = sup[i].pos[0] - xc, z = sup[i].pos[2] - zc, v = [1, x, z];
      sw += w;
      for (var r = 0; r < 3; r++) for (var c = 0; c < 3; c++) A[r * 3 + c] += w * v[r] * v[c];
    }
    var reg = 1e-3 * sw; A[4] += reg; A[8] += reg;
    var abc = solve3(A, [Wt, 0, 0]) || [Wt / sw, 0, 0];
    var worst = -1, wv = 0;
    for (i = 0; i < n; i++) {
      if (!act[i]) continue;
      R[i] = (SUPW[sup[i].kind] || 1) * (abc[0] + abc[1] * (sup[i].pos[0] - xc) + abc[2] * (sup[i].pos[2] - zc));
      if (R[i] < wv) { wv = R[i]; worst = i; }
    }
    if (worst < 0) break;
    act[worst] = false; R[worst] = 0;
  }
  return R;
}
function computeLoads(S) {
  var b = W.body, out = [], e;
  S = S || skel(b.pose);
  if (b.hold && (e = eqById(b.hold.eq))) {
    var n = (b.hold.h[0] ? 1 : 0) + (b.hold.h[1] ? 1 : 0), m;
    for (var s = 0; s < 2; s++) {
      if (!b.hold.h[s]) continue;
      m = e.type === 'dumbbell' ? e.kg : e.kg / Math.max(1, n);
      var a = W.hands[s].a;
      out.push({ seg: 'farm' + s, pos: S.gr[s], f: [-m * a[0] * 0.35, -m * (GRAV + a[1] * 0.35), -m * a[2] * 0.35], k: 'load', m: m, s: s });
    }
  }
  if (b.back && (e = eqById(b.back))) out.push({ seg: 'chest', pos: backPt(S), f: [0, -e.kg * GRAV, 0], k: 'load', m: e.kg });
  if (b.knee && (e = eqById(b.knee))) for (var sk = 0; sk < 2; sk++) out.push({ seg: 'thigh' + sk, pos: lerpV(S.hip[sk], S.kn[sk], 0.88), f: [0, -e.kg * GRAV / 2, 0], k: 'load', m: e.kg / 2 });
  for (var i = 0; i < 4; i++) {
    var at = b.att[i]; if (!at) continue;
    var seg = i < 2 ? 'farm' + i : (at.kind === 'machine' && (eqById(at.eq) || {}).type === 'legmach' ? 'shin' + (i - 2) : 'foot' + (i - 2));
    var P = limbEnd(S, i);
    if (at.kind === 'cable' && (e = eqById(at.eq))) {
      out.push({ seg: seg, pos: P, f: mul(norm(sub(cablePulley(e, at.side), P)), e.kg * GRAV), k: 'cable', m: e.kg, s: i % 2 });
    } else if (at.kind === 'machine' && (e = eqById(at.eq))) {
      if (e.type === 'pecdeck') { seg = 'uarm' + i; P = S.el[i]; out.push({ seg: seg, pos: P, f: [0, (MASS.uarm + MASS.farm) * GRAV, 0], k: 'pad', m: 0, s: i }); }
      out.push({ seg: seg, pos: P, f: machineForce(e, i % 2), k: 'machine', m: e.kg / 2, s: i % 2 });
    }
  }
  return out;
}
function statics(S, loads, sups) {
  var F = [];
  function g(seg, P, m) { F.push({ seg: seg, pos: P, f: [0, -m * GRAV, 0], k: 'g' }); }
  g('pelvis', S.P, MASS.pelvis); g('abd', lerpV(S.lum, S.tho, .5), MASS.abd); g('chest', S.chestC, MASS.chest); g('head', S.head, MASS.head);
  for (var s = 0; s < 2; s++) {
    g('uarm' + s, lerpV(S.sh[s], S.el[s], .5), MASS.uarm); g('farm' + s, lerpV(S.el[s], S.gr[s], .45), MASS.farm);
    g('thigh' + s, lerpV(S.hip[s], S.kn[s], .45), MASS.thigh); g('shin' + s, lerpV(S.kn[s], S.an[s], .45), MASS.shin); g('foot' + s, lerpV(S.an[s], S.ball[s], .4), MASS.foot);
  }
  loads.forEach(function (l) { F.push(l); });
  var Wt = 0, mx = 0, mz = 0;
  F.forEach(function (f) { Wt -= f.f[1]; mx -= f.pos[0] * f.f[1]; mz -= f.pos[2] * f.f[1]; });
  var xc = Wt > 1e-6 ? mx / Wt : S.P[0], zc = Wt > 1e-6 ? mz / Wt : S.P[2];
  var R = distribute(sups, Wt, xc, zc), prim = null, pv = -1;
  sups.forEach(function (sp, i) {
    F.push({ seg: sp.seg, pos: sp.pos, f: [0, R[i], 0], k: 'r' });
    var v = R[i] * (1 + 0.6 * sp.prio) + sp.prio * 0.01;
    if (v > pv) { pv = v; prim = sp; }
  });
  barPair(S, F);
  var tau = {}, jf = {};
  JOINTS.forEach(function (jj) {
    var j = jj[0], c = jj[1], Q = jointPt(S, j), rootIn = false, M = [0, 0, 0], Fs = [0, 0, 0];
    F.forEach(function (f) {
      var ins = under(f.seg, c);
      if (rootIn ? !ins : ins) { M = add(M, cross(sub(f.pos, Q), f.f)); Fs = add(Fs, f.f); }
    });
    tau[j] = rootIn ? M : mul(M, -1);
    jf[j] = rootIn ? mul(Fs, -1) : Fs; // external force carried by the child side
  });
  var sp = {}; sups.forEach(function (q) { if (q.kind === 'trunk') sp[q.seg] = 1; });
  if (sp.pelvis && (sp.chest || sp.head)) { tau.lum = mul(tau.lum, 0.2); tau.tho = mul(tau.tho, 0.2); }
  if (sp.pelvis && (sp.chest || sp.abd)) for (var ls0 = 0; ls0 < 2; ls0++) {
    var la0 = W.body.att[2 + ls0]; if (la0 && la0.kind !== 'plant') continue;
    ['hip', 'kn', 'an'].forEach(function (j) { if (tau[j + ls0]) tau[j + ls0] = mul(tau[j + ls0], 0.1); });
  }
  for (var ls = 0; ls < 2; ls++) {
    var la = W.body.att[2 + ls], le = la && la.kind === 'machine' ? eqById(la.eq) : null;
    if (le && le.type === 'legmach' && sp.pelvis) tau['hip' + ls] = mul(tau['hip' + ls], 0.15);
  }
  var hand = [[0, 0, 0], [0, 0, 0]];
  F.forEach(function (f) { if (f.k !== 'g' && (f.seg === 'farm0' || f.seg === 'farm1')) { var s = +f.seg.charAt(4); hand[s] = add(hand[s], f.f); } });
  return { tau: tau, jf: jf, hand: hand, W: Wt, R: R, prim: prim, F: F };
}
// Two hands on one rigid bar can also squeeze or pull it apart. Pick that internal pair to minimise the
// capacity-weighted elbow + shoulder torque from the hand force (closed form, one unknown), capped.
var PAIR_CE = 80, PAIR_CS = 80;
function barPair(S, F) {
  var b = W.body, ax = null, h = [null, null];
  var a0 = b.att[0], a1 = b.att[1];
  if (a0 && a1 && a0.kind === 'bar' && a1.kind === 'bar' && a0.eq === a1.eq) { var e = eqById(a0.eq); if (e) ax = mv(eqR(e), [1, 0, 0]); }
  else if (a0 && a1 && a0.kind === 'machine' && a1.kind === 'machine' && a0.eq === a1.eq) { var em = eqById(a0.eq); if (em && em.type === 'latpull') ax = mv(eqR(em), [1, 0, 0]); }
  if (!ax) return;
  F.forEach(function (f) { if (f.k !== 'g' && (f.seg === 'farm0' || f.seg === 'farm1')) h[+f.seg.charAt(4)] = f; });
  if (!h[0] || !h[1]) return;
  var num = 0, den = 0, cap = Infinity;
  for (var s = 0; s < 2; s++) {
    var sg = s === 0 ? 1 : -1, fv = h[s].f, re = sub(S.gr[s], S.el[s]), rs = sub(S.gr[s], S.sh[s]);
    var te0 = cross(re, fv), te = cross(re, mul(ax, sg)), ts0 = cross(rs, fv), ts = cross(rs, mul(ax, sg));
    num += dot(te0, te) / (PAIR_CE * PAIR_CE) + dot(ts0, ts) / (PAIR_CS * PAIR_CS);
    den += dot(te, te) / (PAIR_CE * PAIR_CE) + dot(ts, ts) / (PAIR_CS * PAIR_CS);
    cap = Math.min(cap, 0.5 * len(fv));
  }
  if (den < 1e-9 || !fin(num)) return;
  var pair = clamp(-num / den, -cap, cap);
  h[0].f = madd(h[0].f, ax, pair); h[1].f = madd(h[1].f, ax, -pair);
}
function sf(k, s) { return 0.55 + 0.45 * Math.pow(W.mus[k].size[s], 1.6); }
// non-negative regularised least squares: min sum a^2 + lam*|sum a_i T_i - tau|^2
function solveMus(T, tau, warm) {
  var n = T.length, a = (warm && warm.length === n) ? warm.slice() : [], i, lam = 0.04;
  for (i = 0; i < n; i++) if (!fin(a[i])) a[i] = 0;
  var r = mul(tau, -1);
  for (i = 0; i < n; i++) r = madd(r, T[i], a[i]);
  for (var sw = 0; sw < 30; sw++) {
    for (i = 0; i < n; i++) {
      r = madd(r, T[i], -a[i]);
      var ai = Math.max(0, -lam * dot(T[i], r) / (1 + lam * dot(T[i], T[i])));
      a[i] = ai; r = madd(r, T[i], ai);
    }
  }
  return a;
}
function trunkBacked(S) { var f = col(S.Rc, 2); return f[1] > 0.5 && trunkContacts(S).length > 0; }
// underhand / neutral grip lets the biceps do more of the elbow flexion
function gripSup(s) {
  var b = W.body, a = b.att[s], e;
  if (a && (a.kind === 'bar' || a.kind === 'machine') && (e = eqById(a.eq))) return !!e.uh;
  if (b.hold && b.hold.h[s] && (e = eqById(b.hold.eq))) return e.type === 'barbell' ? !!e.uh : true;
  return true;
}
function musVectors(defs, frame, J, limbDir, s, shift) {
  var g = SG[s];
  return defs.map(function (m) {
    var sh = m.tr && shift ? shift : [0, 0, 0];
    var O = add(J, mv(frame, [(m.o[0] - sh[0]) * g, m.o[1] - sh[1], m.o[2] - sh[2]]));
    var I = madd(J, limbDir, m.s);
    if (m.off) {
      var fy = mul(limbDir, -1), fx0 = col(frame, 0), fx = norm(sub(fx0, mul(fy, dot(fx0, fy))), perpTo(fy)), fz = cross(fx, fy);
      I = add(I, mv(fromCols(fx, fy, fz), [m.off[0] * g, m.off[1], m.off[2]]));
    }
    if (m.via) {
      var el = Math.max(0, dot(limbDir, col(frame, 1)));
      O = add(J, mv(frame, [(0.03 + 0.08 * el) * g, -0.12, -0.06]));
    }
    var u = norm(sub(O, I)), arm = cross(sub(I, J), u), fk = 1;
    if (m.ovh) fk = 1 - m.ovh * sstep(dot(limbDir, col(frame, 1)), m.ova == null ? 0.3 : m.ova, 0.85);
    if (m.hg) fk *= 1 - 0.4 * sstep(-dot(limbDir, col(frame, 1)), 0.8, 0.97) * sstep(dot(limbDir, col(frame, 2)), -0.15, 0);
    if (m.abd) { var al = mtv(frame, arm), kb = 1 - 0.8 * sstep(-dot(limbDir, col(frame, 2)), -0.05, 0.3); arm = mv(frame, [al[0] * kb, al[1] * kb, al[2]]); }
    return mul(arm, m.F * fk * sf(m.g, s));
  });
}
// demand per muscle per side, plus which joint drives it (for work accounting)
function demands(S, st, tag) {
  tag = tag || '';
  var act = {}, con = [];  // con: {k, s, a, j}
  MUS.forEach(function (m) { act[m.k] = [0, 0]; });
  function put(k, s, a, j) { if (!(a > 0) || !fin(a)) return; if (a > act[k][s]) act[k][s] = a; con.push({ k: k, s: s, a: a, j: j }); }
  var b = W.body;
  for (var s = 0; s < 2; s++) {
    // shoulder: muscle-force sharing
    var T = musVectors(SH_MUS, S.Rc, S.sh[s], S.ua[s], s, S.shD[s]);
    T.push(mul(S.ua[s], 30)); T.push(mul(S.ua[s], -30));
    var key = 'sh' + s, tl = mtv(S.Rc, st.tau[key]), hang = sstep(-dot(S.ua[s], col(S.Rc, 1)), 0.8, 0.97);
    // passive capsule and rotator cuff take small side-to-side and front-back torques while the arm hangs
    tl[2] = Math.sign(tl[2]) * Math.max(0, Math.abs(tl[2]) - 4 * hang); tl[0] = Math.sign(tl[0]) * Math.max(0, Math.abs(tl[0]) - 3.5 * hang);
    if (tl[0] < 0) tl[0] *= 1 - 0.4 * hang;
    var a = solveMus(T, mv(S.Rc, tl), W.ms[key + tag]); W.ms[key + tag] = a;
    SH_MUS.forEach(function (m, i) { put(m.g, s, a[i], key); });
    // shoulder blade: the arm's pull on the girdle (chest frame) is held by the scapular muscles
    var Fl = mtv(S.Rc, st.jf[key]), g = SG[s], sc = (b.pose.sc && b.pose.sc[s]) || [0, 0], rr = sc[0], dd = sc[1];
    var down = -Fl[1], up = Fl[1], fwd = Fl[2], elev = Math.max(0, dot(S.ua[s], col(S.Rc, 1)));
    var backed = b.pose && trunkBacked(S) ? 0.3 : 1;
    if (down > 0) { put('trapU', s, down * (1 - 0.4 * elev) / (CAP.trapU * sf('trapU', s)), key); put('serratus', s, down * 0.5 * elev / (CAP.serratus * sf('serratus', s)), key); }
    if (up > 0) { put('trapL', s, up * 0.5 / (CAP.trapL * sf('trapL', s)), key); }
    var hold = 0.6 + 0.4 * sstep(rr, -0.5, 0.8);
    if (fwd > 0) { put('rhomb', s, fwd * 0.5 * hold / (CAP.rhomb * sf('rhomb', s)), key); put('trapM', s, fwd * 0.5 * hold / (CAP.trapM * sf('trapM', s)), key); }
    else put('serratus', s, -fwd * backed / (CAP.serratus * sf('serratus', s)), key);
    // holding the blade back / down / up against the arm's pull
    var load = Math.min(1, len(Fl) / 150);
    if (rr > 0) { put('rhomb', s, rr * (0.22 + 0.15 * load) / sf('rhomb', s), 'sc' + s); put('trapM', s, rr * (0.18 + 0.12 * load) / sf('trapM', s), 'sc' + s); }
    if (rr < 0) put('serratus', s, -0.12 * rr * load / sf('serratus', s), 'sc' + s);
    if (dd > 0) put('trapL', s, 0.12 * dd * load / sf('trapL', s), 'sc' + s);
    if (dd < 0) put('trapU', s, Math.max(0, down) * (1 - 1.2 * dd) / (CAP.trapU * sf('trapU', s)) + 0.05 * -dd * load, 'sc' + s);
    // elbow hinge: forearm rotation sets how much the biceps does versus the brachioradialis (forearm group)
    var te = dot(st.tau['el' + s], S.ah[s]), bs = gripSup(s) ? 0.88 : 0.66;
    if (te > 0) te *= sstep(Math.acos(clamp(dot(S.ua[s], S.fa[s]), -1, 1)), 4 * D2R, 15 * D2R);
    if (te > 0) { put('biceps', s, te * bs / (CAP.biceps * sf('biceps', s)), 'el' + s); put('forearm', s, te * (1 - bs) / (CAP.brachiorad * sf('forearm', s)), 'el' + s); }
    else {
      // long head crosses the shoulder: stretched overhead it carries more of the extension
      var ls = 0.28 + 0.38 * sstep(dot(S.ua[s], col(S.Rc, 1)), -0.1, 0.85);
      put('triLong', s, -te * ls / (CAP.triLong * sf('triLong', s)), 'el' + s); put('triLat', s, -te * (1 - ls) / (CAP.triLat * sf('triLat', s)), 'el' + s);
    }
    // grip
    var gripping = (b.hold && b.hold.h[s]) || (b.att[s] && (b.att[s].kind === 'bar' || b.att[s].kind === 'cable' || b.att[s].kind === 'machine'));
    if (gripping) { var hf = st.hand[s], ten = dot(hf, S.fa[s]), perp = len(sub(hf, mul(S.fa[s], ten))); put('forearm', s, (Math.max(0, ten) + 0.35 * perp) / (CAP.grip * sf('forearm', s)), 'grip' + s); }
    // hip: muscle-force sharing
    var Th = musVectors(HIP_MUS, S.Rp, S.hip[s], S.th[s], s);
    Th.push(mul(S.th[s], 40)); Th.push(mul(S.th[s], -40));
    var hk = 'hip' + s, ah = solveMus(Th, st.tau[hk], W.ms[hk + tag]); W.ms[hk + tag] = ah;
    var tk = dot(st.tau['kn' + s], S.lh[s]), hipExt = Math.max(ah[0] || 0, ah[5] || 0);
    HIP_MUS.forEach(function (m, i) {
      var v = ah[i];
      // two-joint hamstrings: their knee-flexing pull must be cancelled by the vasti when the knee is pushing
      if (m.g === 'hams' && tk < 0 && v > 0) put('vasti', s, v * 500 * 0.035 / (CAP.vasti * sf('vasti', s)), hk);
      put(m.g, s, v, hk);
    });
    // knee: the rectus femoris also flexes the hip, so it backs off while the hip is extending
    // a straight knee pushed toward hyperextension is held by the joint capsule, not the hamstrings
    if (tk > 0) put('hams', s, tk * (1 - 0.9 * (1 - sstep(b.pose.leg[s].k, 3 * D2R, 15 * D2R))) / (CAP.hams * sf('hams', s)), 'kn' + s);
    else {
      var rs = 0.3 * (1 - clamp(hipExt * 1.6, 0, 0.85));
      put('rectus', s, -tk * rs / (CAP.rectus * sf('rectus', s)), 'kn' + s); put('vasti', s, -tk * (1 - rs) / (CAP.vasti * sf('vasti', s)), 'kn' + s);
    }
    // ankle: the gastrocnemius crosses the knee and goes slack as the knee bends; the soleus takes over
    var ta = dot(st.tau['an' + s], S.lh[s]);
    if (ta > 0) {
      var gs = 0.6 * (1 - 0.85 * sstep(b.pose.leg[s].k, 15 * D2R, 80 * D2R));
      put('gastroc', s, ta * gs / (CAP.gastroc * sf('gastroc', s)), 'an' + s); put('soleus', s, ta * (1 - gs) / (CAP.soleus * sf('soleus', s)), 'an' + s);
    }
  }
  // trunk: torque in the parent frame. +x flexion, +z bend to the right, y rotation.
  var braced = W.body.att.some(function (a) { var e = a && a.kind === 'machine' && eqById(a.eq); return e && (e.type === 'pecdeck' || e.type === 'latpull'); }) ? 0.35 : 1;
  [['lum', S.Rp, 1], ['tho', S.Rl, 0.6]].forEach(function (q) {
    var t = mtv(q[1], st.tau[q[0]]), w = q[2];
    for (var s2 = 0; s2 < 2; s2++) {
      if (t[0] > 0) put('abs', s2, braced * w * t[0] / (CAP.abs * sf('abs', s2)), 'spine');
      else put('erector', s2, w * -t[0] / (CAP.erector * sf('erector', s2)), 'spine');
    }
    var side = t[2] > 0 ? 1 : 0, lt = Math.abs(t[2]) * w * braced;
    put('obliques', side, lt * 0.7 / (CAP.obliques * sf('obliques', side)), 'spine');
    put('erector', side, lt * 0.3 / (CAP.obliques * sf('erector', side)), 'spine');
    var rt = Math.abs(t[1]) * w;
    put('obliques', 0, rt * 0.5 / (CAP.twist * sf('obliques', 0)), 'spine'); put('obliques', 1, rt * 0.5 / (CAP.twist * sf('obliques', 1)), 'spine');
  });
  return { act: act, con: con };
}

/* =====================================================================
   6. ACTIVATION, GROWTH, FATIGUE, PUMP, REPS
   ===================================================================== */
var GROW_K = 220;
function sizeOf(stim) { return 1 + 1.6 * (1 - Math.exp(-stim / GROW_K)); }
function jointState(p) {
  var o = {};
  for (var s = 0; s < 2; s++) {
    o['sh' + s] = norm(p.arm[s].d); o['el' + s] = [p.arm[s].e]; o['hip' + s] = norm(p.leg[s].d); o['kn' + s] = [p.leg[s].k]; o['an' + s] = [p.leg[s].a];
    var sc = p.sc && p.sc[s] ? p.sc[s] : [0, 0]; o['sc' + s] = [sc[0] * 0.6, sc[1] * 0.6];
  }
  o.spine = p.lum.concat(p.tho);
  return o;
}
function jdist(a, b) {
  if (a.length === 3 && b.length === 3 && Math.abs(len(a) - 1) < 0.01) return angB(a, b);
  var s = 0; for (var i = 0; i < a.length; i++) s += (a[i] - b[i]) * (a[i] - b[i]); return Math.sqrt(s);
}
function syncObjects(S) {
  var b = W.body, e;
  if (b.knee && (e = eqById(b.knee))) { e.pos = add(lerpV(lerpV(S.hip[0], S.kn[0], 0.88), lerpV(S.hip[1], S.kn[1], 0.88), 0.5), [0, 0.07, 0]); e.axis = norm(sub(S.kn[0], S.kn[1]), e.axis); e.split = null; }
  if (b.hold && (e = eqById(b.hold.eq))) {
    var h = b.hold.h;
    if (h[0] && h[1]) {
      if (e.type === 'dumbbell') { e.pos = lerpV(S.gr[0], S.gr[1], 0.5); e.axis = norm(sub(S.gr[0], S.gr[1]), e.axis); e.split = [S.gr[0], S.gr[1]]; }
      else if (e.type === 'kettlebell') { e.pos = lerpV(S.gr[0], S.gr[1], 0.5); e.split = null; }
      else { e.pos = lerpV(S.gr[0], S.gr[1], 0.5); e.axis = norm(sub(S.gr[0], S.gr[1]), e.axis); e.split = null; }
    } else { var s = h[0] ? 0 : 1; e.split = null; if (e.type === 'barbell') { e.pos = madd(S.gr[s], e.axis, -(e.gw || 0.28) * SG[s]); } else e.pos = S.gr[s].slice(); e.one = s; }
  }
  if (b.back && (e = eqById(b.back))) { e.pos = backPt(S); e.axis = col(S.Rc, 0); }
}
function handKin(S, dt) {
  for (var s = 0; s < 2; s++) {
    var h = W.hands[s], P = S.gr[s];
    if (!h.p) h.p = P.slice();
    var dp = sub(P, h.p); h.step = Math.min(len(dp), 0.2); h.p = P.slice();
    var v = mul(dp, 1 / dt).map(function (x) { return clamp(x, -8, 8); }), k = 1 - Math.exp(-dt / 0.08);
    var nv = add(h.v, mul(sub(v, h.v), k)), acc = mul(sub(nv, h.v), 1 / dt).map(function (x) { return clamp(x, -6, 6); }), k2 = 1 - Math.exp(-dt / 0.12);
    h.a = add(h.a, mul(sub(acc, h.a), k2)); h.v = nv; h.speed = len(nv);
  }
}

/* =====================================================================
   6b. LOCOMOTION: walk / run / jump from W.input = {x, z (world direction, |v|<=1), run, jump}
   Procedural gait (no plants while moving), grounded by the lowest foot point; replants on stop.
   ===================================================================== */
var GAIT = { walk: 1.35, run: 3.3, tired: 0.85 };
// footprint half extents [hx, hz, cx, cz] in the equipment frame; the pelvis may not walk into these
var FOOTPRINT = { bench: [0.2, 0.62, 0, -0.05], rack: [0.62, 0.25, 0, 0], pullbar: [0.74, 0.24, 0, 0], cable: [1.0, 0.16, 0, -0.05], pecdeck: [0.45, 0.36, 0, -0.12],
  latpull: [0.4, 0.45, 0, 0], legmach: [0.36, 0.45, 0, 0.12], legpress: [0.36, 0.62, 0, 0.12] };
function loco0() { return { active: false, v: [0, 0], ph: 0, yaw: 0, speed: 0, mode: 'idle', air: null, st: 1, tired: false, strides: 0, runStr: 0, jumpKey: null, jumpStreak: 0, bst: {}, inc: {}, getups: 0, lean: 0 }; }
function carriedKg() {
  var b = W.body, kg = 0, e;
  if (b.hold && (e = eqById(b.hold.eq))) kg += e.type === 'dumbbell' ? e.kg * ((b.hold.h[0] ? 1 : 0) + (b.hold.h[1] ? 1 : 0)) : e.kg;
  if (b.back && (e = eqById(b.back))) kg += e.kg;
  return kg;
}
function freeToMove() {
  var b = W.body, S = skel(b.pose);
  return !b.att.some(function (a) { return a && a.kind !== 'plant'; }) && !trunkContacts(S).length && col(S.Rc, 1)[1] > 0.8;
}
function footPen(x, z, m) {
  var worst = 0;
  W.eq.forEach(function (e) {
    var f = FOOTPRINT[e.type]; if (!f) return;
    var l = eqL(e, [x, 0, z]), dx = f[0] + m - Math.abs(l[0] - f[2]), dz = f[1] + m - Math.abs(l[2] - f[3]);
    if (dx > 0 && dz > 0) worst = Math.max(worst, Math.min(dx, dz));
  });
  return worst;
}
function standAt(x, z, yaw) {
  var L = W.loco;
  startPose(clamp(x, -GYM + 0.35, GYM - 0.35), clamp(z, -GYM + 0.35, GYM - 0.35), yaw); pushOut(); plantFeetHere(); finishPose();
  L.active = false; L.air = null; L.speed = 0; L.v = [0, 0]; L.mode = 'idle'; W.prev = null; W.rt = {};
}
// leave whatever the body is on (machine, bench, bar, cable) and stand on a free spot nearby; free weights stay in hand
function getUp() {
  var b = W.body, S = skel(b.pose), P = S.P;
  for (var i = 0; i < 4; i++) if (b.att[i] && b.att[i].kind !== 'plant') detach(i);
  var f = col(S.Rc, 2), u = col(S.Rc, 1), h = Math.hypot(f[0], f[2]) > 0.3 ? f : u;
  var yaw = Math.atan2(h[0], h[2]); if (!fin(yaw)) yaw = 0;
  var best = null;
  for (var r = 0; r <= 1.6 && !best; r += 0.4) for (var k = 0; k < 8 && !best; k++) {
    var a = yaw + k * Math.PI / 4, x = clamp(P[0] + Math.sin(a) * r, -GYM + 0.4, GYM - 0.4), z = clamp(P[2] + Math.cos(a) * r, -GYM + 0.4, GYM - 0.4);
    if (footPen(x, z, 0.2) <= 0) best = [x, z];
  }
  best = best || [P[0], P[2]];
  standAt(best[0], best[1], yaw);
  W.loco.getups++; W.ev.push({ type: 'getup' });
}
function bst(L, k, a) { L.bst[k] = Math.max(L.bst[k] || 0, a); }
function binc(L, k, a) { L.inc[k] = (L.inc[k] || 0) + a; }
function stride(L, run) {
  var lf = 1 + carriedKg() / 15;
  if (run) {
    bst(L, 'gastroc', 0.45 * Math.sqrt(lf)); bst(L, 'soleus', 0.3 * Math.sqrt(lf)); bst(L, 'vasti', 0.35 * Math.sqrt(lf)); bst(L, 'rectus', 0.25); bst(L, 'hams', 0.25); bst(L, 'gmax', 0.3 * Math.sqrt(lf));
    binc(L, 'gastroc', 0.03 * lf); binc(L, 'soleus', 0.02 * lf); binc(L, 'vasti', 0.02 * lf); binc(L, 'rectus', 0.012 * lf); binc(L, 'hams', 0.015 * lf); binc(L, 'gmax', 0.02 * lf);
    L.runStr++;
    if (L.runStr % 20 === 0) dexCount('run', 1, true);
  } else { bst(L, 'gastroc', 0.07); bst(L, 'vasti', 0.05); }
  L.strides++;
}
function jumpBurst(L, land) {
  var lf = 1 + carriedKg() / 15, q = Math.min(2, Math.sqrt(lf)) * (land ? 0.85 : 1);
  bst(L, 'gastroc', 0.9 * q); bst(L, 'soleus', 0.6 * q); bst(L, 'vasti', 0.8 * q); bst(L, 'rectus', 0.5 * q); bst(L, 'gmax', 0.7 * q); bst(L, 'hams', 0.3 * q);
  binc(L, 'gastroc', 0.18 * lf); binc(L, 'soleus', 0.1 * lf); binc(L, 'vasti', 0.14 * lf); binc(L, 'rectus', 0.06 * lf); binc(L, 'gmax', 0.12 * lf); binc(L, 'hams', 0.04 * lf);
}
function dexCount(id, n, allowDiscover) {
  var d = null; DEX.forEach(function (q) { if (q.id === id) d = q; }); if (!d) return;
  if (W.dex.found[id] != null) { W.dex.found[id] += n; W.ev.push({ type: 'rep', name: d.n, count: W.dex.found[id] }); }
  else if (allowDiscover) { W.dex.found[id] = n; W.ev.push({ type: 'discover', id: id, name: d.n, mus: d.m }); }
  W.dirty = true;
}
function gaitPose(L, crouch, tuck) {
  var p = W.body.pose, r = clamp((L.speed - GAIT.walk) / (GAIT.run - GAIT.walk), 0, 1), b = W.body;
  var lean = (L.air ? L.lean : 0.04 + 0.2 * r) + 0.35 * crouch; L.lean = lean;
  p.R = mm(rotY(L.yaw), rotX(lean)); p.lum = [0, 0, 0]; p.tho = [0, 0, 0]; p.neck = [-lean * 0.6, 0, 0];
  var mv0 = Math.min(1, L.speed / 0.6), A = (0.42 + 0.33 * r) * mv0, K = (50 + 45 * r) * D2R * mv0;
  for (var s = 0; s < 2; s++) {
    var g = SG[s], ph = L.ph + s * Math.PI, th = A * Math.sin(ph) - lean + 0.75 * crouch + 0.35 * tuck;
    var lg = p.leg[s]; lg.d = norm([0.025 * g, -Math.cos(th), Math.sin(th)]); lg.h = [1, 0, 0]; orthoH(lg);
    lg.k = clamp(5 * D2R + K * Math.max(0, Math.cos(ph)) + 95 * D2R * crouch + 70 * D2R * tuck, 0, 140 * D2R); lg.a = 0;
    if (!b.hold && !b.back) {
      var al = -(0.3 + 0.5 * r) * mv0 * Math.sin(ph) - lean, ar = p.arm[s];
      ar.d = norm([0.07 * g, -Math.cos(al), Math.sin(al)]); ar.h = [-1, 0, 0]; orthoH(ar); ar.e = (12 + 75 * r) * D2R + 40 * D2R * crouch;
    }
  }
}
function groundPose(lift) {
  var p = W.body.pose, S = skel(p), low = Math.min(S.heel[0][1], S.heel[1][1], S.ball[0][1], S.ball[1][1]);
  p.p[1] += (lift || 0) - low;
}
function loco(dt) {
  var b = W.body, L = W.loco, I = W.input || {};
  var ix = fin(I.x) ? I.x : 0, iz = fin(I.z) ? I.z : 0, mag = Math.min(1, Math.hypot(ix, iz)), jump = !!I.jump; I.jump = false;
  if (b.drag) { mag = 0; jump = false; }
  var want = mag > 0.08;
  // stamina: running and jumping drain it, walking and standing refill it
  var run = want && I.run && !L.tired;
  L.st = clamp(L.st + dt * (L.active && L.speed > GAIT.walk + 0.3 ? -0.085 * (1 + carriedKg() / 60) : (L.active ? 0.05 : 0.14)), 0, 1);
  if (!L.tired && L.st < 0.08) { L.tired = true; W.ev.push({ type: 'pant' }); }
  if (L.tired && L.st > 0.45) L.tired = false;
  if (L.tired) W.winceUntil = Math.max(W.winceUntil, W.t + 0.2);
  if ((want || jump) && !L.active) {
    if (!freeToMove()) { getUp(); if (!jump && !want) return false; }
    var S0 = skel(b.pose); L.active = true; L.ph = 0; L.v = [0, 0]; L.speed = 0; L.yaw = bodyYaw();
    for (var i = 0; i < 4; i++) if (b.att[i] && b.att[i].kind === 'plant') b.att[i] = null;
    L.y0 = S0.P[1];
  }
  if (!L.active) return false;
  if (jump && !L.air) {
    if (L.st < 0.07) W.ev.push({ type: 'pant' });
    else { L.air = { ph: 'crouch', t: 0, y: 0, vy: 0 }; L.st = clamp(L.st - 0.07, 0, 1); }
  }
  var dir = want ? [ix / mag, iz / mag] : [0, 0];
  var target = want ? mag * (run ? GAIT.run : (L.tired ? GAIT.tired : GAIT.walk)) : 0;
  var A = L.air;
  if (!A || A.ph === 'crouch' || A.ph === 'land') {
    var kv = 1 - Math.exp(-dt * (A ? 4 : 8)), tv = A ? [L.v[0] * 0.5, L.v[1] * 0.5] : [dir[0] * target, dir[1] * target];
    L.v = [L.v[0] + (tv[0] - L.v[0]) * kv, L.v[1] + (tv[1] - L.v[1]) * kv];
  }
  L.speed = Math.hypot(L.v[0], L.v[1]);
  if (L.speed > 0.12) {
    var ty = Math.atan2(L.v[0], L.v[1]), dy = ty - L.yaw;
    while (dy > Math.PI) dy -= 2 * Math.PI; while (dy < -Math.PI) dy += 2 * Math.PI;
    L.yaw += clamp(dy, -10 * dt, 10 * dt);
  }
  // move, sliding along walls and equipment footprints
  var p = b.pose, x0 = p.p[0], z0 = p.p[2], nx = clamp(x0 + L.v[0] * dt, -GYM + 0.35, GYM - 0.35), nz = clamp(z0 + L.v[1] * dt, -GYM + 0.35, GYM - 0.35);
  var pen0 = footPen(x0, z0, 0.18);
  function okAt(x, z) { return footPen(x, z, 0.18) <= pen0 + 1e-4; }
  if (!okAt(nx, nz)) {
    if (okAt(nx, z0) && Math.abs(nx - x0) > 1e-6) { nz = z0; L.v[1] = 0; }
    else if (okAt(x0, nz) && Math.abs(nz - z0) > 1e-6) { nx = x0; L.v[0] = 0; }
    else {
      var sp = Math.hypot(nx - x0, nz - z0), ang0 = Math.atan2(nz - z0, nx - x0), moved = false;
      [0.5, -0.5, 1.0, -1.0, 1.4, -1.4].some(function (da) {
        var a2 = ang0 + da, k2 = Math.cos(da), tx = clamp(x0 + Math.cos(a2) * sp * k2, -GYM + 0.35, GYM - 0.35), tz = clamp(z0 + Math.sin(a2) * sp * k2, -GYM + 0.35, GYM - 0.35);
        if (okAt(tx, tz)) { nx = tx; nz = tz; moved = true; return true; }
        return false;
      });
      if (!moved) { nx = x0; nz = z0; L.v = [0, 0]; }
    }
  }
  if (pen0 > 1e-3) {
    var step = Math.min(pen0, 0.6 * dt), bestD = null, bestP = footPen(nx, nz, 0.18);
    [[1, 0], [-1, 0], [0, 1], [0, -1], [0.7, 0.7], [0.7, -0.7], [-0.7, 0.7], [-0.7, -0.7]].forEach(function (u) {
      var q = footPen(nx + u[0] * step, nz + u[1] * step, 0.18); if (q < bestP - 1e-5) { bestP = q; bestD = u; }
    });
    if (bestD) { nx = clamp(nx + bestD[0] * step, -GYM + 0.35, GYM - 0.35); nz = clamp(nz + bestD[1] * step, -GYM + 0.35, GYM - 0.35); }
  }
  p.p[0] = nx; p.p[2] = nz;
  // gait phase and footstrikes
  var r = clamp((L.speed - GAIT.walk) / (GAIT.run - GAIT.walk), 0, 1), freq = (0.75 + 0.45 * r) * Math.min(1, L.speed / 0.5 + 0.2);
  var prevHalf = Math.floor(L.ph / Math.PI);
  if (!A) L.ph += dt * 2 * Math.PI * freq;
  if (!A && L.speed > 0.2 && Math.floor(L.ph / Math.PI) !== prevHalf) stride(L, r > 0.6);
  L.mode = A ? 'jump' : (L.speed < 0.05 ? 'idle' : (r > 0.6 ? 'run' : 'walk'));
  var crouch = 0, tuck = 0, lift = 0;
  if (A) {
    A.t += dt;
    if (A.ph === 'crouch') {
      crouch = sstep(A.t, 0, 0.16) * 0.5;
      if (A.t >= 0.16) { var kgf = carriedKg(); A.ph = 'air'; A.t = 0; A.vy = 2.7 * (1 - Math.min(0.5, kgf / 120)); A.y = 0; jumpBurst(L, false); }
    } else if (A.ph === 'air') {
      A.vy -= GRAV * dt; A.y = Math.max(0, A.y + A.vy * dt); tuck = clamp(0.3 + A.vy * 0.05, 0, 0.45); lift = A.y;
      if (A.y <= 0 && A.vy < 0) { A.ph = 'land'; A.t = 0; jumpBurst(L, true); landed(L); }
    } else if (A.ph === 'land') {
      crouch = 0.45 * (1 - sstep(A.t, 0, 0.22));
      if (A.t >= 0.22) L.air = null;
    }
  }
  var hop = !A && r > 0.6 ? 0.05 * Math.max(0, Math.sin(2 * L.ph)) : 0;
  gaitPose(L, crouch, tuck);
  if (A && A.ph === 'air') p.p[1] = STAND_Y - 0.02 + A.y; else groundPose(hop);
  if (b.hold) placeHeld();
  if (!poseOK(p)) { resetPose(); W.loco = loco0(); return false; }
  if (!want && !L.air && L.speed < 0.05) { var yw = L.yaw; standAt(p.p[0], p.p[2], yw); }
  W.dirty = true;
  return true;
}
function landed(L) {
  var heavy = carriedKg() >= 10, key = heavy ? 'loadjump' : 'jump';
  if (key === L.jumpKey && W.t - (L.lastJumpT || -9) < 5) L.jumpStreak++; else { L.jumpKey = key; L.jumpStreak = 1; }
  L.lastJumpT = W.t;
  W.reps++; W.lastRepT = W.t;
  var d = null; DEX.forEach(function (q) { if (q.id === key) d = q; });
  if (W.dex.found[key] != null) { W.dex.found[key]++; W.ev.push({ type: 'rep', name: d.n, count: W.dex.found[key] }); }
  else if (L.jumpStreak >= 3) { W.dex.found[key] = L.jumpStreak; W.ev.push({ type: 'discover', id: key, name: d.n, mus: d.m }); }
  else W.ev.push({ type: 'rep' });
  W.dirty = true;
}

/* ----- shoulder blades, rib cage and lower back: user setting + locks + what the surroundings do to them ----- */
function applyGirdle(dt) {
  var b = W.body, p = b.pose, Lk = W.lock || {}, S = skel(p);
  if (!p.sc) p.sc = [[0, 0], [0, 0]];
  var hanging = b.att.some(function (a) { return a && a.kind === 'bar'; }) && !b.att.some(function (a) { return a && a.kind === 'plant'; });
  var pulled = hanging || b.att.some(function (a) { var e = a && a.kind === 'machine' && eqById(a.eq); return e && e.type === 'latpull'; });
  var benchBack = trunkBacked(S) ? 0.35 : 0;
  var dragging = b.drag && b.drag.part === 'sc';
  for (var s = 0; s < 2; s++) {
    var u = W.scU[s] || [0, 0], t;
    if (Lk.scap) t = [0.9, 0.75];
    else t = [clamp(u[0] + benchBack, -1, 1), clamp(u[1] - (pulled ? 0.45 : 0), -1, 1)];
    var k = dragging ? 1 : 1 - Math.exp(-(dt || 0.016) / 0.12);
    p.sc[s] = [p.sc[s][0] + (t[0] - p.sc[s][0]) * k, p.sc[s][1] + (t[1] - p.sc[s][1]) * k];
  }
  if (Lk.chest) p.tho[0] = Math.min(p.tho[0], -0.2);
  if (Lk.arch) p.lum[0] = Math.min(p.lum[0], -0.16);
}
function setLock(k, on) { if (!W.lock) W.lock = {}; W.lock[k] = !!on; W.dirty = true; applyGirdle(1); solveBody(); }
function tick(dt) {
  dt = clamp(fin(dt) ? dt : 0, 0, 0.05); if (dt <= 0) return;
  W.t += dt;
  var b = W.body, dr = b.drag;
  relaxMachines(dt);
  var holdingBody = dr && (dr.part === 'pelvis' || dr.part === 'chest' || dr.part === 'head');
  var moving = loco(dt), L = W.loco;
  applyGirdle(dt);
  if (!holdingBody && !moving) settle(dt);
  if (!moving) solveBody();
  var p = b.pose, S = skel(p);
  syncObjects(S);
  handKin(S, dt);
  var sups = computeSupports(S), loads = computeLoads(S), st = statics(S, loads, sups), dm = demands(S, st);
  var dm0 = demands(S, statics(S, [], sups), 'b');
  var js = jointState(p), prev = W.prev || js; W.prev = js;
  var dth = {};
  for (var j in js) dth[j] = Math.min(0.3, jdist(js[j], prev[j]));
  dth.grip0 = Math.min(0.3, W.hands[0].step / 1.1); dth.grip1 = Math.min(0.3, W.hands[1].step / 1.1);
  var mv0 = W.winMeta.mv;
  for (var s = 0; s < 2; s++) { mv0.shoulder += dth['sh' + s]; mv0.elbow += dth['el' + s]; mv0.hip += dth['hip' + s]; mv0.knee += dth['kn' + s]; mv0.ankle += dth['an' + s]; }
  mv0.spine += dth.spine;
  // posture holding vs work: subtract the unloaded, motionless demand of the same pose on joints that are not moving
  W.jspd = W.jspd || {};
  var kj = 1 - Math.exp(-dt / 0.3);
  for (var jk in dth) W.jspd[jk] = (W.jspd[jk] || 0) + (dth[jk] / dt - (W.jspd[jk] || 0)) * kj;
  var mvk = {}, ratio = {};
  MUS.forEach(function (m) { mvk[m.k] = [0, 0]; ratio[m.k] = [0, 0]; });
  if (moving) { for (var jz in dth) dth[jz] = 0; W.jspd = {}; W.prev = null; }
  dm.con.forEach(function (c) { mvk[c.k][c.s] = Math.max(mvk[c.k][c.s], clamp((W.jspd[c.j] || 0) / 0.7, 0, 1)); });
  MUS.forEach(function (m) {
    for (var s2 = 0; s2 < 2; s2++) {
      var M = W.mus[m.k], raw = dm.act[m.k][s2], base = dm0.act[m.k][s2] * (1 - mvk[m.k][s2]);
      var ex = Math.max(0, raw - base);
      ex *= (m.k === 'abs' || m.k === 'obliques') ? 0.4 + 0.6 * mvk[m.k][s2] : 0.6 + 0.4 * mvk[m.k][s2];
      ratio[m.k][s2] = raw > 1e-6 ? ex / raw : 0;
      M.act[s2] = (ex + (L.bst[m.k] || 0)) / (1 - 0.35 * M.fat[s2]);
      M.raw = M.raw || [0, 0]; M.raw[s2] = raw;
      if (raw / (1 - 0.35 * M.fat[s2]) > 1 && (mvk[m.k][s2] > 0.2 || M.act[s2] > 0.25)) W.overT = W.t;
    }
  });
  // shoulder load indicator (어깨 부담): front/side deltoid effort, worse with the blade protracted or shrugged, eased by retract + depress
  var strain = 0, sq = 0, loaded = loads.length > 0;
  for (var s4 = 0; s4 < 2; s4++) {
    var scv = (p.sc && p.sc[s4]) || [0, 0], ma = W.mus;
    var dl = ma.fdelt.act[s4] + 0.5 * ma.sdelt.act[s4];
    strain = Math.max(strain, dl * (1 + 0.7 * Math.max(0, -scv[0]) + 0.6 * Math.max(0, -scv[1]) - 0.45 * Math.max(0, scv[0]) - 0.35 * Math.max(0, scv[1])));
    // arms near full horizontal adduction under load: the chest at its shortest
    var hl = mtv(S.Rc, sub(S.gr[s4], S.chestC)), fw4 = dot(S.ua[s4], col(S.Rc, 2)), ch = Math.max(ma.chestM.act[s4], ma.chestL.act[s4], ma.chestU.act[s4]);
    var uaOut = dot(S.ua[s4], col(S.Rc, 0)) * SG[s4];
    if (loaded && fw4 > 0.45 && (Math.abs(hl[0]) < 0.11 || uaOut < 0.12) && ch > 0.25) sq = Math.max(sq, Math.min(1, ch));
  }
  W.strain = W.strain + ((loaded ? strain : 0) - W.strain) * (1 - Math.exp(-dt / 0.2));
  W.squeeze = W.squeeze + (sq - W.squeeze) * (1 - Math.exp(-dt / 0.15));
  // stimulus from work against load
  var inc = {}, jAct = {};
  MUS.forEach(function (m) { inc[m.k] = [0, 0]; });
  dm.con.forEach(function (c) {
    var dj = dth[c.j] || 0, ca = c.a * ratio[c.k][c.s], A = W.mus[c.k].act[c.s];
    jAct[c.j] = Math.max(jAct[c.j] || 0, ca);
    inc[c.k][c.s] += ca * sstep(A, 0.08, 0.5) * (dj + 0.04 * dt);
    W.win[c.k] = (W.win[c.k] || 0) + ca * dj;
  });
  for (var lk in L.inc) { inc[lk][0] += L.inc[lk] / 2; inc[lk][1] += L.inc[lk] / 2; }
  L.inc = {};
  for (var bk in L.bst) { L.bst[bk] *= Math.exp(-dt / 0.18); if (L.bst[bk] < 0.01) delete L.bst[bk]; }
  var decay = Math.exp(-dt / 8), now = W.t;
  MUS.forEach(function (m) {
    var M = W.mus[m.k];
    for (var s3 = 0; s3 < 2; s3++) {
      var g = inc[m.k][s3] * (1 - 0.6 * M.fat[s3]);
      if (g > 1e-5) {
        if (now - M.lastT[s3] > 3) M.start[s3] = M.size[s3];
        M.lastT[s3] = now; W.dirty = true;
      }
      M.stim[s3] += g; M.size[s3] = sizeOf(M.stim[s3]);
      var Af = M.act[s3] * (1 - 0.35 * M.fat[s3]);
      M.fat[s3] = clamp(M.fat[s3] + dt * (0.12 * Math.pow(Math.max(0, Af - 0.05), 1.5) - (Af < 0.08 ? 0.025 : 0.002)), 0, 1);
      M.pump[s3] = clamp(M.pump[s3] * Math.exp(-dt / 25) + inc[m.k][s3] * 0.05, 0, 0.16);
    }
    if (M.lastT[0] > -50 || M.lastT[1] > -50) {
      var last = Math.max(M.lastT[0], M.lastT[1]);
      if (now - last > 2.5 && !W.setOpen[m.k + 'x']) {
        var pct = ((M.size[0] - M.start[0]) / M.start[0] + (M.size[1] - M.start[1]) / M.start[1]) * 50;
        if (pct >= 0.5) W.ev.push({ type: 'gain', k: m.k, n: m.n, pct: pct });
        W.setOpen[m.k + 'x'] = true;
      } else if (now - last <= 2.5) W.setOpen[m.k + 'x'] = false;
    }
    W.win[m.k] = (W.win[m.k] || 0) * decay;
  });
  W.winMeta.speed = Math.max(W.winMeta.speed * Math.exp(-dt / 3), Math.max(W.hands[0].speed, W.hands[1].speed));
  if (S.gr[0][1] > S.head[1] || S.gr[1][1] > S.head[1]) W.winMeta.handsHigh = true;
  if (moving) W.rt = {}; else for (var jn in js) repTrack(jn, js[jn], jAct[jn] || 0, dt);
  var ext = 0; loads.forEach(function (l) { if (l.k === 'load') ext += l.m || 0; });
  if (p.lum[0] > 25 * D2R && Math.max(W.mus.erector.act[0], W.mus.erector.act[1]) > 0.55 && ext >= 25 && W.t - W.winceT > 5) { W.winceT = W.t; W.winceUntil = W.t + 1.4; W.ev.push({ type: 'wince' }); }
  W.live = { sups: sups, loads: loads, st: st, S: S };
  guard();
}
function repTrack(j, q, ja, dt) {
  var r = W.rt[j];
  if (!r) { W.rt[j] = { ref: q.slice(), cand: q.slice(), maxD: 0, halves: 0, load: 0, still: 0, last: q.slice(), work: 0 }; return; }
  var moved = jdist(q, r.last); r.last = q.slice();
  r.work = (r.work || 0) * Math.exp(-dt / 4) + ja * moved;
  r.still = moved < 0.3 * D2R ? r.still + dt : 0;
  if (r.halves === 1 && r.still > 0.25 && jdist(q, r.ref) > 0.6 * r.maxD) { r.halves = 0; if (r.load > 0.12) repDone(j, r.work); r.work = 0; r.load = 0; r.ref = q.slice(); r.cand = q.slice(); r.maxD = 0; }
  if (r.still > 6) { r.ref = q.slice(); r.cand = q.slice(); r.maxD = 0; r.halves = 0; r.load = 0; r.work = 0; return; }
  r.load = Math.max(r.load, ja);
  var dq = jdist(q, r.ref);
  if (dq > r.maxD) { r.maxD = dq; r.cand = q.slice(); }
  if (r.maxD > 25 * D2R && jdist(q, r.cand) > 12 * D2R) {
    r.halves++;
    r.ref = r.cand; r.cand = q.slice(); r.maxD = jdist(q, r.ref);
    if (r.halves >= 2) { r.halves = 0; if (r.load > 0.12) repDone(j, r.work); r.work = 0; r.load = ja; }
  }
}
function repDone(j, work) {
  for (var k in W.rt) if (k !== j && (W.rt[k].work || 0) > 1.25 * (work || 0) && W.rt[k].load > 0.12) return;
  if (W.repLead && W.repLead !== j && W.t - W.repLeadT < 4) return;
  if (W.t - W.lastRepT < 0.6) return;
  W.repLead = j; W.repLeadT = W.t;
  W.lastRepT = W.t; W.reps++; W.dirty = true;
  recognize(j);
  resetWin();
}

/* =====================================================================
   7. RECOGNITION (발견 도감)
   ===================================================================== */
function posture(S, sups) {
  var up = col(S.Rc, 1), fw = col(S.Rc, 2), trunk = sups.some(function (q) { return q.kind === 'trunk'; });
  var seated = sups.some(function (q) { return q.kind === 'trunk' && (q.seg === 'pelvis'); });
  if (up[1] > 0.82) return seated ? 'seated' : 'upright';
  if (up[1] > 0.3 && fw[1] < -0.3) return 'lean';
  if (up[1] > 0.3) return trunk ? 'incline' : 'leanBack';
  if (fw[1] > 0.5) return 'supine';
  if (fw[1] < -0.5) return 'prone';
  return up[1] < -0.3 ? 'inverted' : (fw[1] > 0 ? 'supine' : 'prone');
}
function recognize(j) {
  var b = W.body, S = skel(b.pose), sups = computeSupports(S);
  var arr = MUS.map(function (m) { return [m.k, W.win[m.k] || 0]; }).sort(function (a, c) { return c[1] - a[1]; });
  var mx = arr[0][1], topC = arr.filter(function (a) { return a[1] > 0.04 && a[1] >= mx * 0.2; }).map(function (a) { return a[0]; }), top = [];
  topC.forEach(function (k) { var pk = PARENT[k]; if (top.indexOf(pk) < 0) top.push(pk); });
  var he = b.hold ? eqById(b.hold.eq) : null, mach = null, mode = null, cableHand = false, cableFoot = false, bar = false, hands = false;
  b.att.forEach(function (a, i) {
    if (!a) return;
    if (a.kind === 'machine') { var e = eqById(a.eq); if (e) { mach = e.type; mode = e.mode; } }
    if (a.kind === 'cable') { if (i < 2) cableHand = true; else cableFoot = true; }
    if (a.kind === 'bar') bar = true;
    if (a.kind === 'surface' && i < 2) hands = true;
  });
  var feet = !!(b.att[2] && b.att[2].kind === 'plant') || !!(b.att[3] && b.att[3].kind === 'plant');
  var post = posture(S, sups);
  var c = { top: top, topC: topC, joint: j, post: post === 'seated' ? 'upright' : post, seated: post === 'seated', feet: feet, hands: hands, bar: bar,
    trunk: sups.some(function (q) { return q.kind === 'trunk'; }), hold: he ? he.type : null, back: !!b.back, machine: mach, mode: mode,
    cable: cableHand || cableFoot, cableHand: cableHand, cableFoot: cableFoot, speed: W.winMeta.speed, handsHigh: W.winMeta.handsHigh, mv: W.winMeta.mv };
  c.hang = bar && !feet; c.stand = feet && !c.trunk;
  c.decl = col(S.Rc, 1)[1] < -0.15 && col(S.Rc, 2)[1] > 0.3;
  c.inTop = function (list, n) { return top.slice(0, n).some(function (k) { return list.indexOf(k) >= 0; }); };
  c.childTop = function (list, n) { return topC.slice(0, n).some(function (k) { return list.indexOf(k) >= 0; }); };
  c.lead = function (a, b) { return topC.indexOf(a) >= 0 && (topC.indexOf(b) < 0 || topC.indexOf(a) < topC.indexOf(b)); };
  W.lastCtx = c;
  if (!top.length) { W.ev.push({ type: 'rep' }); return; }
  var match = null;
  for (var i = 0; i < DEX.length; i++) if (DEX[i].f(c)) { match = DEX[i]; break; }
  var key = match ? match.id : 'inv:' + (c.hang ? 'hang' : post) + ':' + topC.slice(0, 2).join('+');
  if (key === W.streakKey) W.streak++; else { W.streakKey = key; W.streak = 1; }
  if (match) {
    if (W.dex.found[match.id] != null) { W.dex.found[match.id]++; W.ev.push({ type: 'rep', name: match.n, count: W.dex.found[match.id] }); }
    else if (W.streak >= 3) { W.dex.found[match.id] = W.streak; W.ev.push({ type: 'discover', id: match.id, name: match.n, mus: match.m }); }
    else W.ev.push({ type: 'rep' });
  } else {
    var inv = null; W.dex.inv.forEach(function (q) { if (q.key === key) inv = q; });
    if (inv) { inv.reps++; W.ev.push({ type: 'rep', name: inv.name, count: inv.reps }); }
    else if (W.streak >= 3 && W.dex.inv.length < 30) {
      var nm = (c.hang ? '매달려서' : POSTW[post]) + ' ' + topC.slice(0, 2).map(function (k) { return MNAME[k]; }).join('·') + ' 쥐어짜기';
      W.dex.inv.push({ key: key, name: nm, reps: W.streak }); W.ev.push({ type: 'invent', name: nm });
    } else W.ev.push({ type: 'rep' });
  }
}
function avgSize(k) { var m = W.mus[k]; return (m.size[0] + m.size[1]) / 2; }
function bodySummary() {
  var g = {}; MUS.forEach(function (m) { g[m.k] = avgSize(m.k) - 1; });
  for (var pk2 in CHILDREN) { var cs = CHILDREN[pk2], sum = 0; cs.forEach(function (k2) { sum += g[k2]; }); g[pk2] = sum / cs.length; }
  function avg(ks) { var s = 0; ks.forEach(function (k) { s += g[k]; }); return s / ks.length; }
  var total = 0; MUS.forEach(function (m) { total += g[m.k]; });
  var upper = avg(['chest', 'fdelt', 'sdelt', 'rdelt', 'lats', 'biceps', 'triceps', 'traps', 'serratus']), lower = avg(['quads', 'hams', 'gmax', 'gmed', 'adduct', 'calves']);
  function mx(ks) { var v = -1; ks.forEach(function (k) { v = Math.max(v, g[k]); }); return v; }
  var groups = { arms: mx(['biceps', 'triceps']), chest: g.chest, sh: mx(['fdelt', 'sdelt', 'rdelt']), back: mx(['lats', 'traps']), core: mx(['abs', 'obliques']),
    glutes: mx(['gmax', 'gmed']), calves: g.calves, forearm: g.forearm, legs: mx(['quads', 'hams', 'adduct']), erector: g.erector };
  var gk = Object.keys(groups).sort(function (a, b) { return groups[b] - groups[a]; });
  var PK = Object.keys(CHILDREN), vals = PK.map(function (k3) { return g[k3]; }), mxv = Math.max.apply(null, vals), mnv = Math.min.apply(null, vals);
  var lr = 0; MUS.forEach(function (m) { lr = Math.max(lr, Math.abs(W.mus[m.k].size[0] - W.mus[m.k].size[1])); });
  var title, line;
  if (total < 0.3) { title = '아직은 멸치'; line = '뼈와 의지만 있는 상태. 가능성은 무한대.'; }
  else if (lr > 0.15 && lr > mxv * 0.5) { title = '한쪽만 키운 짝짝이'; line = '거울 앞에서 몸이 기운다.'; }
  else if (total > 4 && mnv > mxv * 0.55) { title = '균형 잡힌 육각형'; line = '어디 하나 빠지는 데가 없다.'; }
  else if (lower > upper * 1.7 && lower > 0.1) { title = '하체 전사'; line = '계단이 무섭지 않은 하체.'; }
  else if (upper > lower * 1.8 && upper > 0.1) { title = '상체만 키운 닭다리'; line = '거울은 위만 보는 편.'; }
  else {
    var TT = { arms: ['팔뚝 뽀빠이', '반팔이 터질 것 같다.'], chest: ['가슴 부심', '문을 가슴으로 연다.'], sh: ['어깨 깡패', '옷걸이가 필요 없는 어깨.'],
      back: ['등판 철문', '뒷모습이 벽이다.'], core: ['코어 장인', '배에 빨래판 공사 중.'], glutes: ['엉덩이 장인', '의자가 좁아졌다.'],
      calves: ['종아리 집착러', '까치발로 출근하는 사람.'], forearm: ['악력왕', '병뚜껑은 맡겨라.'], legs: ['허벅지 기둥', '청바지 허벅지가 위험하다.'], erector: ['허리 장사', '꼿꼿함이 자산이다.'] };
    title = TT[gk[0]][0]; line = TT[gk[0]][1];
  }
  var sorted = MUS.slice().sort(function (a, b) { return g[b.k] - g[a.k]; });
  var psorted = PK.slice().sort(function (a, b) { return g[b] - g[a]; }).map(function (k4) { return { k: k4, n: PNAME[k4], v: g[k4] }; });
  return { title: title, line: line, top: sorted.slice(0, 3), weak: psorted[psorted.length - 1], total: total, groups: psorted, g: g };
}

/* =====================================================================
   8. POSTURE SHORTCUTS + EQUIPMENT ACTIONS (body position only, never exercises)
   ===================================================================== */
function nearest(types, from) {
  var best = null, bd = 1e9;
  W.eq.forEach(function (e) { if (types.indexOf(e.type) < 0) return; var d = Math.hypot(e.x - from[0], e.z - from[2]); if (d < bd) { bd = d; best = e; } });
  return best;
}
function isSeated() { var S = skel(W.body.pose); return col(S.Rc, 1)[1] > 0.8 && trunkContacts(S).some(function (c) { return c.seg === 'pelvis'; }); }
function dropKnee() { var b = W.body, e = eqById(b.knee); b.knee = null; if (!e) return; var S = skel(b.pose); restObj(e, madd(e.pos, col(S.Rp, 2), 0.3)); W.dirty = true; }
function startPose(x, z, yaw) {
  var b = W.body;
  if (b.knee) dropKnee();
  for (var i = 0; i < 4; i++) if (b.att[i] && b.att[i].kind !== 'cable') b.att[i] = null;
  b.pose = basePose(x, z, yaw); b.drag = null; b.vy = 0; W.prev = null; W.rt = {};
  return b.pose;
}
function finishPose() {
  for (var i = 0; i < 4; i++) solveBody();
  placeHeld();
  W.ev.push({ type: 'posture' }); W.dirty = true;
}
function relaxHold() {
  var b = W.body; if (!b.hold || b.drag) return;
  var S = skel(b.pose); if (col(S.Rc, 1)[1] < 0.8 || trunkContacts(S).length) return;
  placeHeld(); solveBody(); W.dirty = true;
}
function placeHeld() {
  var b = W.body; if (!b.hold) return;
  var e = eqById(b.hold.eq), p = b.pose, S = skel(p); if (!e) return;
  for (var s = 0; s < 2; s++) {
    if (!b.hold.h[s] || b.att[s]) continue;
    var T;
    var supine = col(S.Rc, 2)[1] > 0.6;
    if (supine) T = add(S.sh[s], add([0, e.type === 'barbell' ? 0.56 : 0.52, 0], mv(S.Rc, [SG[s] * (e.type === 'barbell' ? (e.gw || 0.28) - BD.shX : 0.04), 0, 0])));
    else if (e.type === 'barbell') T = add(S.P, mv(S.Rc, [SG[s] * 0.25, -0.18, 0.14]));
    else if (e.type === 'kettlebell' && b.hold.h[0] && b.hold.h[1]) T = add(S.chestC, mv(S.Rc, [SG[s] * 0.05, -0.02, 0.26]));
    else T = add(S.sh[s], mv(S.Rc, [SG[s] * 0.01, -0.612, 0.03]));
    if (T[1] < 0.05) T[1] = 0.05;
    armIK(p, S, s, T);
  }
  syncObjects(skel(p));
}
function postureStand() {
  var b = W.body, S = skel(b.pose), P = S.P, x = clamp(P[0], -GYM + 0.4, GYM - 0.4), z = clamp(P[2], -GYM + 0.4, GYM - 0.4);
  var yaw = bodyYaw(); if (!fin(yaw)) yaw = 0;
  var fs = freeSpot('body', x, z); x = fs[0]; z = fs[1];
  startPose(x, z, yaw); pushOut(); plantFeetHere(); finishPose();
}
function sitOn(e) {
  var b = W.body;
  if (e && EQ[e.type].machine) return useMachine(e);
  if (e && e.type === 'bench') {
    var p = startPose(0, 0, 0); p.R = eqR(e); p.p = eqW(e, [0, benchTop() + 0.115, 0.2]);
    for (var s = 0; s < 2; s++) { p.leg[s].d = norm([0.08 * SG[s], -0.05, 1]); orthoH(p.leg[s]); p.leg[s].k = 80 * D2R; }
    pushOut();
    for (s = 0; s < 2; s++) b.att[2 + s] = { kind: 'plant', pos: eqW(e, [SG[s] * 0.17, 0, 0.66]), fwd: mv(eqR(e), [0, 0, 1]), up: [0, 1, 0] };
    return finishPose();
  }
  var S = skel(b.pose), yaw = bodyYaw(), p2 = startPose(S.P[0], S.P[2], yaw);
  p2.p[1] = 0.05;
  for (var t = 0; t < 2; t++) { p2.leg[t].d = norm([0.1 * SG[t], 0.02, 1]); orthoH(p2.leg[t]); p2.leg[t].k = 6 * D2R; p2.arm[t].d = norm([0.25 * SG[t], -0.95, -0.15]); orthoH(p2.arm[t]); }
  pushOut(); finishPose();
}
function lieOn(e) {
  var b = W.body, p, s;
  if (e && e.type === 'bench') {
    var a = e.ang * D2R;
    p = startPose(0, 0, 0); p.R = mm(eqR(e), rotX(a - Math.PI / 2)); p.p = eqW(e, [0, benchTop() + 0.12, 0.08]);
    for (s = 0; s < 2; s++) { p.leg[s].d = norm([0.1 * SG[s], -0.25, 1]); orthoH(p.leg[s]); p.leg[s].k = 80 * D2R; }
    pushOut();
    for (s = 0; s < 2; s++) b.att[2 + s] = { kind: 'plant', pos: eqW(e, [SG[s] * 0.22, 0, 0.55]), fwd: mv(eqR(e), [0, 0, 1]), up: [0, 1, 0] };
    return finishPose();
  }
  var c = e ? [e.x, 0, e.z] : skel(b.pose).P, yaw = e ? (e.rot || 0) : bodyYaw(), top = e && e.type === 'mat' ? 0.03 : 0;
  p = startPose(c[0], c[2], 0); p.R = mm(rotY(yaw), rotX(-Math.PI / 2)); p.p = [c[0], top + 0.12, c[2]];
  pushOut();
  var S = skel(p), toFeet = mul(col(p.R, 1), -1);
  for (s = 0; s < 2; s++) {
    var ball = add(S.hip[s], add(mul(toFeet, 0.6), mv(p.R, [SG[s] * 0.05, 0, 0]))); ball[1] = top;
    b.att[2 + s] = { kind: 'plant', pos: ball, fwd: norm([toFeet[0], 0, toFeet[2]]), up: [0, 1, 0] };
    p.arm[s].d = norm([0.2 * SG[s], -0.98, -0.05]); orthoH(p.arm[s]);
  }
  finishPose();
}
function proneOn(e) {
  var b = W.body, c = e ? [e.x, 0, e.z] : skel(b.pose).P, yaw = e ? (e.rot || 0) : bodyYaw(), top = e && e.type === 'mat' ? 0.03 : 0;
  if (e && e.type === 'bench') top = benchTop();
  var p = startPose(c[0], c[2], 0), s;
  if (e && e.type === 'bench') {
    p.R = mm(eqR(e), rotX(Math.PI / 2)); p.p = eqW(e, [0, top + 0.12, -0.3]);
    pushOut();
    var S0 = skel(p);
    for (s = 0; s < 2; s++) { var bl = eqW(e, [SG[s] * 0.18, 0, -1.25]); b.att[2 + s] = { kind: 'plant', pos: bl, fwd: mv(eqR(e), [0, 0, 1]), up: [0, 1, 0] }; p.arm[s].d = norm([0.1 * SG[s], -1, 0]); orthoH(p.arm[s]); }
    return finishPose();
  }
  p.R = mm(rotY(yaw), rotX(68 * D2R)); p.p = [c[0], top + 0.5, c[2]];
  var S = skel(p), fwd = norm([col(p.R, 1)[0], 0, col(p.R, 1)[2]]);
  for (s = 0; s < 2; s++) {
    var under = add(S.sh[s], mv(S.Rc, [SG[s] * 0.18, 0.06, 0]));
    b.att[s] = { kind: 'surface', pos: [under[0], top + 0.03, under[2]] };
    var balls = [S.ball[s][0], top, S.ball[s][2]];
    b.att[2 + s] = { kind: 'plant', pos: madd(balls, fwd, 0.05), fwd: fwd, up: [0, 1, 0] };
    p.leg[s].a = -40 * D2R;
  }
  finishPose();
}
function hangOn(e) {
  var b = W.body; if (!e) return false;
  var p = startPose(0, 0, 0);
  p.R = eqR(e); p.p = eqW(e, [0, e.h - 1.05, -0.02]);
  for (var s = 0; s < 2; s++) { p.arm[s].d = norm([0.3 * SG[s], 1, 0]); orthoH(p.arm[s]); b.att[s] = { kind: 'bar', pos: eqW(e, [SG[s] * (e.gw || 0.27), e.h, 0]), eq: e.id }; }
  if (b.hold) releaseHold();
  finishPose();
  return true;
}
function useMachine(e) {
  var b = W.body, p = startPose(0, 0, 0), s, fw = mv(eqR(e), [0, 0, 1]);
  if (b.hold) releaseHold();
  if (b.back) dropBack();
  p.R = eqR(e);
  if (e.type === 'legpress') p.R = mm(eqR(e), rotX(-45 * D2R));
  var seat = { pecdeck: [0, 0.6, -0.04], latpull: [0, 0.62, -0.02], legmach: [0, 0.62, -0.02], legpress: [0, 0.57, 0.02] }[e.type];
  p.p = eqW(e, seat);
  for (s = 0; s < 2; s++) { p.leg[s].d = norm([0.08 * SG[s], -0.05, 1]); orthoH(p.leg[s]); p.leg[s].k = 85 * D2R; }
  machineReset(e);
  pushOut();
  if (e.type === 'pecdeck' || e.type === 'latpull') {
    for (s = 0; s < 2; s++) {
      b.att[s] = { kind: 'machine', eq: e.id };
      var fz = e.type === 'latpull' ? 0.42 : 0.62;
      b.att[2 + s] = { kind: 'plant', pos: eqW(e, [SG[s] * 0.18, 0, fz]), fwd: fw, up: [0, 1, 0] };
    }
  } else for (s = 0; s < 2; s++) { b.att[2 + s] = { kind: 'machine', eq: e.id }; p.arm[s].d = norm([0.35 * SG[s], -0.9, -0.1]); orthoH(p.arm[s]); }
  finishPose();
  return true;
}
function grabFree(e, hands) {
  var b = W.body, S = skel(b.pose);
  hands = hands || [true, true];
  if (b.drag) b.drag = null;
  var near = Math.hypot(e.pos[0] - S.P[0], e.pos[2] - S.P[2]);
  var handsBusy = [0, 1].some(function (i) { var a = b.att[i]; return a && a.kind !== 'plant' && a.kind !== 'surface'; });
  var tcs = trunkContacts(S), backed = tcs.some(function (c) { return c.seg !== 'pelvis'; });
  var restingOn = tcs.length > 0 && (col(S.Rc, 1)[1] < 0.8 || backed) && near < 3 && !handsBusy;
  if (restingOn) { for (var s = 0; s < 2; s++) if (b.att[s] && b.att[s].kind === 'surface') b.att[s] = null; }
  if (!restingOn && (near > 0.7 || b.att.some(function (a) { return a && a.kind !== 'plant'; }) || col(S.Rc, 1)[1] < 0.8)) {
    var fw = norm([S.P[0] - e.pos[0], 0, S.P[2] - e.pos[2]], [0, 0, 1]);
    var yaw = Math.atan2(-fw[0], -fw[2]), x = e.pos[0] + fw[0] * 0.35, z = e.pos[2] + fw[2] * 0.35;
    startPose(clamp(x, -GYM + 0.4, GYM - 0.4), clamp(z, -GYM + 0.4, GYM - 0.4), yaw); pushOut(); plantFeetHere();
  }
  holdObj(e, hands);
  finishPose();
}
function actionsFor(e) {
  var out = [], b = W.body;
  var held = b.hold && b.hold.eq === e.id;
  switch (e.type) {
    case 'barbell':
      out.push(held ? ['release', '놓기'] : ['grab', '잡기']);
      if (b.back === e.id) out.push(['unback', '내려놓기']); else out.push(['back', '어깨에 얹기']);
      if (b.knee === e.id) out.push(['unknee', '무릎에서 내리기']);
      else if (isSeated()) out.push(['knee', '무릎에 얹기']);
      if (held) out.push(['uh', e.uh ? '손등 위로 잡기' : '손바닥 위로 잡기']);
      break;
    case 'dumbbell': case 'kettlebell':
      if (held) out.push(['release', '놓기']); else { out.push(['grab', '두 손 잡기']); out.push(['grabR', '오른손만']); }
      break;
    case 'bench': out.push(['sit', '앉기'], ['lie', '눕기'], ['prone', '엎드리기']); break;
    case 'mat': out.push(['lie', '눕기'], ['prone', '엎드리기'], ['sitf', '앉기']); break;
    case 'pullbar': out.push(['hang', '매달리기'], ['uh', e.uh ? '손등 앞으로 잡기' : '손바닥 앞으로 잡기']); break;
    case 'cable':
      out.push(['cableBoth', '양손 잡기'], ['cableR', '오른손'], ['cableFoot', '발목에 걸기']);
      if (cableUser(e, 0) >= 0 || cableUser(e, 1) >= 0) out.push(['cableOff', '놓기']);
      break;
    case 'pecdeck': case 'latpull': case 'legmach': case 'legpress':
      if (b.att.some(function (a) { return a && a.kind === 'machine' && a.eq === e.id; })) out.push(['leave', '놓기']); else out.push(['use', '앉기']);
      if (e.type === 'latpull') out.push(['uh', e.uh ? '손등 앞으로 잡기' : '손바닥 앞으로 잡기']);
      break;
  }
  if (e.type === 'legmach') out.push(['mode', e.mode === 'ext' ? '컬로 바꾸기' : '익스텐션으로']);
  return out;
}
function doAction(e, id) {
  var b = W.body;
  switch (id) {
    case 'grab': grabFree(e, [true, true]); break;
    case 'grabR': grabFree(e, [false, true]); break;
    case 'release': releaseHold(); break;
    case 'back':
      if (Math.hypot(e.pos[0] - b.pose.p[0], e.pos[2] - b.pose.p[2]) > 0.8) { var fw = norm([b.pose.p[0] - e.pos[0], 0, b.pose.p[2] - e.pos[2]], [0, 0, 1]); startPose(e.pos[0] + fw[0] * 0.3, e.pos[2] + fw[2] * 0.3, bodyYaw()); pushOut(); plantFeetHere(); finishPose(); }
      putOnBack(e); break;
    case 'unback': dropBack(); break;
    case 'knee': if (b.hold && b.hold.eq === e.id) b.hold = null; if (b.back === e.id) b.back = null; b.knee = e.id; e.state = 'knee'; syncObjects(skel(b.pose)); W.ev.push({ type: 'back' }); break;
    case 'unknee': dropKnee(); break;
    case 'uh': e.uh = !e.uh; e.ver++; W.ev.push({ type: 'grip' }); break;
    case 'sit': sitOn(e); break;
    case 'sitf': sitOn(null); break;
    case 'lie': lieOn(e); break;
    case 'prone': proneOn(e); break;
    case 'hang': hangOn(e); break;
    case 'use': useMachine(e); break;
    case 'leave':
      for (var li = 0; li < 4; li++) if (b.att[li] && b.att[li].kind === 'machine' && b.att[li].eq === e.id) b.att[li] = null;
      var fl = eqW(e, [0, 0, 0.8]), fs2 = freeSpot('body', fl[0], fl[2]); startPose(fs2[0], fs2[1], e.rot || 0); pushOut(); plantFeetHere(); finishPose();
      W.ev.push({ type: 'drop' }); break;
    case 'mode': e.mode = e.mode === 'ext' ? 'curl' : 'ext'; machineReset(e); e.ver++; solveBody(); break;
    case 'cableBoth': case 'cableR': case 'cableFoot':
      var S = skel(b.pose);
      if (Math.hypot(e.x - S.P[0], e.z - S.P[2]) > 1.6) { var fz = mv(eqR(e), [0, 0, 1]); startPose(e.x + fz[0] * 0.35, e.z + fz[2] * 0.35, e.rot || 0); pushOut(); plantFeetHere(); finishPose(); }
      if (b.hold) releaseHold();
      var S2 = skel(b.pose), nearSide = function (P) { return dist(P, cablePulley(e, 0)) <= dist(P, cablePulley(e, 1)) ? 0 : 1; };
      if (id === 'cableBoth') { var s0 = nearSide(S2.sh[0]); attachCable(0, e, s0); attachCable(1, e, 1 - s0); }
      else if (id === 'cableR') attachCable(1, e, nearSide(S2.sh[1]));
      else attachCable(3, e, nearSide(S2.an[1]));
      solveBody(); break;
    case 'cableOff': for (var i = 0; i < 4; i++) if (b.att[i] && b.att[i].kind === 'cable' && b.att[i].eq === e.id) b.att[i] = null; break;
  }
  W.dirty = true;
}
function postureAction(kind) {
  var S = skel(W.body.pose), e;
  if (kind === 'stand') return postureStand();
  if (kind === 'sit') { e = nearest(['bench', 'pecdeck', 'latpull', 'legmach', 'legpress'], S.P); if (e && Math.hypot(e.x - S.P[0], e.z - S.P[2]) > 3.5) e = null; return sitOn(e); }
  if (kind === 'lie') { e = nearest(['bench', 'mat'], S.P); if (e && Math.hypot(e.x - S.P[0], e.z - S.P[2]) > 3.5) e = null; return lieOn(e); }
  if (kind === 'prone') { e = nearest(['mat'], S.P); if (e && Math.hypot(e.x - S.P[0], e.z - S.P[2]) > 3) e = null; return proneOn(e); }
  if (kind === 'hang') { e = nearest(['pullbar'], S.P); if (!e) { W.ev.push({ type: 'need', what: '풀업 바' }); return false; } return hangOn(e); }
}
function removeEq(e) {
  var b = W.body;
  for (var i = 0; i < 4; i++) { var a = b.att[i]; if (a && a.eq === e.id) b.att[i] = null; }
  if (b.hold && b.hold.eq === e.id) b.hold = null;
  if (b.back === e.id) b.back = null;
  if (b.knee === e.id) b.knee = null;
  W.eq = W.eq.filter(function (q) { return q !== e; });
  restAll(); W.dirty = true;
}
function moveEq(e, x, z) {
  var b = W.body;
  e.x = clamp(x, -GYM + 0.3, GYM - 0.3); e.z = clamp(z, -GYM + 0.3, GYM - 0.3);
  if (isFree(e)) { if (b.hold && b.hold.eq === e.id) b.hold = null; if (b.back === e.id) b.back = null; e.pos = [e.x, e.pos[1], e.z]; restObj(e, [e.x, 2.5, e.z]); return; }
  for (var i = 0; i < 4; i++) {
    var a = b.att[i]; if (!a || a.eq !== e.id) continue;
    if (a.kind === 'bar') { var l = eqL(e, a.pos); a.pos = eqW(e, [clamp(l[0], -0.55, 0.55), e.h, 0]); }
    else if (a.kind !== 'machine' && a.kind !== 'cable') b.att[i] = null;
  }
  restAll(); e.ver++; W.dirty = true;
}
var GW_RANGE = { barbell: [0.14, 0.5, 0.28], pullbar: [0.12, 0.62, 0.27], latpull: [0.14, 0.55, 0.40] };
function setParam(e, key, dir) {
  var d = EQ[e.type];
  if (key === 'kg' && d.kg) e.kg = clamp(Math.round((e.kg + dir * d.kg[2]) * 10) / 10, d.kg[0], d.kg[1]);
  if (key === 'ang' && d.ang) e.ang = clamp(e.ang + dir * d.ang[2], d.ang[0], d.ang[1]);
  if (key === 'h' && d.h) e.h = Math.round(clamp(e.h + dir * d.h[2], d.h[0], d.h[1]) * 100) / 100;
  if ((key === 'hL' || key === 'hR') && d.h2) e[key] = Math.round(clamp(e[key] + dir * d.h2[2], d.h2[0], d.h2[1]) * 100) / 100;
  if (key === 'rot') e.rot = ((e.rot || 0) + Math.PI / 2) % (Math.PI * 2);
  if (key === 'gw' && GW_RANGE[e.type]) { var gr = GW_RANGE[e.type]; e.gw = Math.round(clamp((e.gw || gr[2]) + dir * 0.04, gr[0], gr[1]) * 100) / 100; var gi0 = gripInfo(0); if (gi0 && gi0.e === e) gi0.set(e.gw); }
  var inUse = W.body.hold && W.body.hold.eq === e.id || W.body.back === e.id || W.body.knee === e.id;
  if (isFree(e) && e.state === 'rest') restObj(e, add(e.pos, [0, 0.3, 0]));
  if (!inUse) moveEq(e, e.x, e.z); else syncObjects(skel(W.body.pose));
  e.ver++; W.dirty = true;
}

/* ----- persistence payload ----- */
function exportState() {
  var s = { v: 1, mus: {}, eq: W.eq.map(function (e) { return { type: e.type, x: +e.x.toFixed(3), z: +e.z.toFixed(3), rot: +(e.rot || 0).toFixed(4), kg: e.kg, ang: e.ang, h: e.h, hL: e.hL, hR: e.hR, mode: e.mode, gw: e.gw, uh: !!e.uh }; }),
    dex: W.dex, reps: W.reps, sym: W.sym, lock: W.lock, scU: W.scU, body: { x: +W.body.pose.p[0].toFixed(3), z: +W.body.pose.p[2].toFixed(3), yaw: +bodyYaw().toFixed(4) } };
  MUS.forEach(function (m) { s.mus[m.k] = [+W.mus[m.k].stim[0].toFixed(3), +W.mus[m.k].stim[1].toFixed(3)]; });
  return s;
}
function importState(s) {
  if (!s || s.v !== 1) return false;
  newWorld({ empty: true });
  if (Array.isArray(s.eq)) s.eq.slice(0, 24).forEach(function (q) {
    if (!q || !EQ[q.type] || !fin(q.x) || !fin(q.z)) return;
    var d = EQ[q.type], ex = { rot: fin(q.rot) ? q.rot : 0 };
    if (d.kg && fin(q.kg)) ex.kg = clamp(q.kg, d.kg[0], d.kg[1]);
    if (d.ang && fin(q.ang)) ex.ang = clamp(q.ang, d.ang[0], d.ang[1]);
    if (d.h && fin(q.h)) ex.h = clamp(q.h, d.h[0], d.h[1]);
    if (d.h2) { if (fin(q.hL)) ex.hL = clamp(q.hL, d.h2[0], d.h2[1]); if (fin(q.hR)) ex.hR = clamp(q.hR, d.h2[0], d.h2[1]); }
    if (q.mode === 'curl') ex.mode = 'curl';
    if (GW_RANGE[q.type] && fin(q.gw)) ex.gw = clamp(q.gw, GW_RANGE[q.type][0], GW_RANGE[q.type][1]);
    if (q.uh === true) ex.uh = true;
    addEq(q.type, q.x, q.z, ex);
  });
  // saves from before the muscle split carry one value per old muscle: every new child starts from the parent's value
  var OLD = { chest: ['chestU', 'chestM', 'chestL'], traps: ['trapU', 'trapM', 'trapL', 'rhomb'], lats: ['latU', 'latL'], triceps: ['triLong', 'triLat'], quads: ['rectus', 'vasti'], calves: ['gastroc', 'soleus'] };
  if (s.mus) for (var ok in OLD) if (Array.isArray(s.mus[ok])) OLD[ok].forEach(function (ck) { if (!Array.isArray(s.mus[ck])) s.mus[ck] = s.mus[ok]; });
  if (s.mus) MUS.forEach(function (m) {
    var v = s.mus[m.k]; if (!Array.isArray(v)) return;
    for (var i = 0; i < 2; i++) if (fin(v[i]) && v[i] >= 0) { W.mus[m.k].stim[i] = v[i]; W.mus[m.k].size[i] = sizeOf(v[i]); W.mus[m.k].start[i] = W.mus[m.k].size[i]; }
  });
  if (s.dex && typeof s.dex === 'object') {
    var f = s.dex.found || {};
    DEX.forEach(function (d) { if (fin(f[d.id])) W.dex.found[d.id] = f[d.id]; });
    if (Array.isArray(s.dex.inv)) W.dex.inv = s.dex.inv.filter(function (q) { return q && typeof q.name === 'string' && typeof q.key === 'string'; }).slice(0, 30);
  }
  if (fin(s.reps)) W.reps = s.reps;
  if (typeof s.sym === 'boolean') W.sym = s.sym;
  if (s.lock && typeof s.lock === 'object') W.lock = { scap: !!s.lock.scap, chest: !!s.lock.chest, arch: !!s.lock.arch };
  if (Array.isArray(s.scU) && s.scU.length === 2) W.scU = s.scU.map(function (q) { return Array.isArray(q) && fin(q[0]) && fin(q[1]) ? [clamp(q[0], -1, 1), clamp(q[1], -1, 1)] : [0, 0]; });
  var bx = 0, bz = 0.6, by = 0;
  if (s.body && fin(s.body.x) && fin(s.body.z) && fin(s.body.yaw)) { bx = clamp(s.body.x, -GYM + 0.35, GYM - 0.35); bz = clamp(s.body.z, -GYM + 0.35, GYM - 0.35); by = s.body.yaw; }
  if (footPen(bx, bz, 0.18) > 0) { bx = 0; bz = 0.6; }
  resetPose(bx, bz, by); W.ev = [];
  return true;
}

G.MU3 = {
  newWorld: newWorld, tick: tick, skel: skel, statics: statics, demands: demands, computeSupports: computeSupports, computeLoads: computeLoads,
  dragStart: dragStart, dragMove: dragMove, dragEnd: dragEnd, handlePos: handlePos, addEq: addEq, freeSpot: freeSpot, heldEqFor: heldEqFor, eqById: eqById, removeEq: removeEq, moveEq: moveEq,
  setParam: setParam, holdObj: holdObj, releaseHold: releaseHold, putOnBack: putOnBack, dropBack: dropBack, gripBar: gripBar, grabFree: grabFree,
  attachCable: attachCable, useMachine: useMachine, actionsFor: actionsFor, doAction: doAction, postureAction: postureAction, sitOn: sitOn, lieOn: lieOn,
  proneOn: proneOn, hangOn: hangOn, resetPose: resetPose, solveBody: solveBody, snapshot: snapshot, restore: restore, bodySummary: bodySummary,
  exportState: exportState, importState: importState, posture: posture, bodyYaw: bodyYaw, armIK: armIK, legIK: legIK, basePose: basePose,
  heldGrip: heldGrip, objR: objR, gripOff: gripOff, benchGeom: null, cableHandle: cableHandle, cablePulley: cablePulley, cableUser: cableUser,
  MACH: MACH, MUS: MUS, PARENT: PARENT, CHILDREN: CHILDREN, PNAME: PNAME, gripInfo: gripInfo, setLock: setLock, isSeated: isSeated, DEX: DEX, EQ: EQ, EQ_ORDER: EQ_ORDER, BD: BD, GYM: GYM, SG: SG, D2R: D2R, sizeOf: sizeOf, avgSize: avgSize,
  math: { add: add, sub: sub, mul: mul, madd: madd, dot: dot, cross: cross, len: len, norm: norm, dist: dist, lerpV: lerpV, mv: mv, mtv: mtv, mm: mm, rotX: rotX, rotY: rotY, rotZ: rotZ, col: col, eqR: eqR, eqW: eqW },
  relaxHold: relaxHold, getUp: getUp, freeToMove: freeToMove, carriedKg: carriedKg, footPen: footPen, GAIT: GAIT,
  world: function () { return W; }, _musVectors: musVectors, _SH_MUS: SH_MUS
};
})(typeof window !== 'undefined' ? window : this);

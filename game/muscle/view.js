/* 근육 키우기 시뮬레이터: three.js scene (figure, gym, equipment, camera). Exposes MUV. */
(function (G) {
'use strict';
var THREE = G.THREE, MU = G.MU3, m = MU.math, SG = MU.SG, D2R = MU.D2R;
var COL = { cream: 0xECEEF1, paper: 0xFFFFFF, ink: 0x15171A, red: 0xE4402B, blue: 0x2347C5, skin: 0xE9B48C, skinD: 0xD99B72, hot: 0xFF8A80, steel: 0x8C8C8C, dark: 0x3A352E };

/* ---------------- shared materials / geometry ---------------- */
var GR = null, SPH = new THREE.SphereGeometry(1, 20, 14), BOX = new THREE.BoxGeometry(1, 1, 1), CYL = new THREE.CylinderGeometry(1, 1, 1, 18);
var OUT_MAT = new THREE.MeshBasicMaterial({ color: COL.ink, side: THREE.BackSide });
function gradient(isGL2) {
  if (GR) return GR;
  var fmt = isGL2 === false ? THREE.LuminanceFormat : THREE.RedFormat;
  GR = new THREE.DataTexture(new Uint8Array([90, 175, 255]), 3, 1, fmt);
  GR.minFilter = GR.magFilter = THREE.NearestFilter; GR.generateMipmaps = false; GR.needsUpdate = true;
  return GR;
}
function toon(c) { return new THREE.MeshToonMaterial({ color: c, gradientMap: gradient() }); }
var MATS = {};
function mat(c) { return MATS[c] || (MATS[c] = toon(c)); }
function v3(a) { return new THREE.Vector3(a[0], a[1], a[2]); }
function outlined(geo, material, w) {
  var me = new THREE.Mesh(geo, material);
  var o = new THREE.Mesh(geo, OUT_MAT); o.userData.isOutline = true; o.userData.w = w == null ? 0.009 : w;
  me.add(o); me.userData.out = o;
  return me;
}
function fitOutline(me) { var o = me.userData.out; if (!o) return; var s = me.scale, w = o.userData.w; o.scale.set(1 + w / Math.max(s.x, 1e-3), 1 + w / Math.max(s.y, 1e-3), 1 + w / Math.max(s.z, 1e-3)); }
function boxAt(parent, c, pos, size, w) { var me = outlined(BOX, mat(c), w == null ? 0.012 : w); me.position.set(pos[0], pos[1], pos[2]); me.scale.set(size[0], size[1], size[2]); fitOutline(me); parent.add(me); return me; }
function cylAt(parent, c, a, b, r, w) {
  var me = outlined(CYL, mat(c), w == null ? 0.01 : w); placeCyl(me, a, b, r); parent.add(me); return me;
}
var _q = new THREE.Quaternion(), _up = new THREE.Vector3(0, 1, 0), _v = new THREE.Vector3();
function placeCyl(me, a, b, r) {
  var A = v3(a), B = v3(b), d = _v.copy(B).sub(A), L = Math.max(d.length(), 1e-4);
  me.position.copy(A).addScaledVector(d, 0.5);
  me.quaternion.setFromUnitVectors(_up, d.normalize());
  me.scale.set(r, L, r); fitOutline(me);
}
function sphAt(parent, c, pos, r, w) { var me = outlined(SPH, mat(c), w); me.position.set(pos[0], pos[1], pos[2]); me.scale.set(r, r, r); fitOutline(me); parent.add(me); return me; }

/* ---------------- figure ---------------- */
var _m4 = new THREE.Matrix4(), _bx = new THREE.Vector3(), _by = new THREE.Vector3(), _bz = new THREE.Vector3();
function frames(S) {
  var F = { pelvis: { o: S.P, R: S.Rp }, abd: { o: S.lum, R: S.Rl }, chest: { o: S.tho, R: S.Rc }, head: { o: S.neckB, R: S.Rh } };
  for (var s = 0; s < 2; s++) {
    F['ua' + s] = limbF(S.sh[s], S.ua[s], m.norm(m.cross(S.ah[s], S.ua[s])));
    F['fa' + s] = limbF(S.el[s], S.fa[s], m.norm(m.cross(S.ah[s], S.fa[s])));
    F['th' + s] = limbF(S.hip[s], S.th[s], m.norm(m.cross(S.th[s], S.lh[s])));
    F['sn' + s] = limbF(S.kn[s], S.sn[s], m.norm(m.cross(S.sn[s], S.lh[s])));
    var y = S.fu[s], z = S.fd[s];
    F['ft' + s] = { o: S.an[s], R: [m.cross(y, z)[0], y[0], z[0], m.cross(y, z)[1], y[1], z[1], m.cross(y, z)[2], y[2], z[2]] };
  }
  return F;
}
function limbF(o, dir, front) {
  var y = m.mul(dir, -1), z = m.norm(m.sub(front, m.mul(y, m.dot(front, y)))), x = m.cross(y, z);
  return { o: o, R: [x[0], y[0], z[0], x[1], y[1], z[1], x[2], y[2], z[2]] };
}
// [frame, local pos, radii, colour, muscle, side(-1 = per frame side), grow]
function figureParts() {
  var P = [];
  function add(f, p, r, c, mk, side, opt) { P.push({ f: f, p: p, r: r, c: c, mk: mk || null, side: side, opt: opt || {} }); }
  // trunk core
  add('pelvis', [0, -0.01, 0], [0.15, 0.11, 0.105], COL.blue);
  add('abd', [0, 0.09, 0], [0.125, 0.12, 0.085], COL.skin);
  add('chest', [0, 0.15, -0.01], [0.155, 0.17, 0.1], COL.skin);
  add('head', [0, 0.03, 0.005], [0.045, 0.07, 0.045], COL.skin);
  add('head', [0, 0.17, 0.015], [0.105, 0.115, 0.11], COL.skin, null, null, { head: 1 });
  for (var s = 0; s < 2; s++) {
    var g = SG[s];
    // trunk muscles
    add('chest', [g * 0.074, 0.243, 0.058], [0.066, 0.032, 0.03], COL.skin, 'chestU', s, { gz: 1.3 });
    add('chest', [g * 0.072, 0.198, 0.065], [0.072, 0.036, 0.034], COL.skin, 'chestM', s, { gz: 1.3 });
    add('chest', [g * 0.066, 0.152, 0.058], [0.064, 0.028, 0.03], COL.skin, 'chestL', s, { gz: 1.3 });
    add('chest', [g * 0.022, 0.196, 0.072], [0.026, 0.05, 0.022], COL.skin, 'chestM', s, { gz: 1.2, inner: 1 });
    add('chest', [g * 0.075, 0.29, -0.035], [0.07, 0.035, 0.045], COL.skin, 'trapU', s, { gy: 1.2 });
    add('chest', [g * 0.055, 0.215, -0.078], [0.058, 0.05, 0.024], COL.skin, 'trapM', s, { gz: 1.4 });
    add('chest', [g * 0.035, 0.12, -0.074], [0.038, 0.07, 0.02], COL.skin, 'trapL', s, { gz: 1.4 });
    add('chest', [g * 0.045, 0.185, -0.07], [0.03, 0.045, 0.018], COL.skin, 'rhomb', s, { gz: 1.2 });
    add('chest', [g * 0.125, 0.15, 0.025], [0.028, 0.06, 0.04], COL.skin, 'serratus', s, { gx: 1.4 });
    add('chest', [g * 0.112, 0.17, -0.05], [0.048, 0.07, 0.044], COL.skin, 'latU', s, { gx: 1.5 });
    add('chest', [g * 0.105, 0.07, -0.055], [0.045, 0.08, 0.04], COL.skin, 'latL', s, { gx: 1.5 });
    add('abd', [g * 0.034, 0.09, 0.07], [0.034, 0.09, 0.022], COL.skin, 'abs', s, { gz: 1.2 });
    add('abd', [g * 0.1, 0.08, 0.02], [0.032, 0.08, 0.05], COL.skin, 'obliques', s);
    add('abd', [g * 0.035, 0.08, -0.07], [0.03, 0.11, 0.025], COL.skin, 'erector', s, { gz: 1.3 });
    add('pelvis', [g * 0.065, -0.035, -0.08], [0.072, 0.075, 0.055], COL.blue, 'gmax', s, { gz: 1.4 });
    add('pelvis', [g * 0.12, 0.03, -0.015], [0.035, 0.05, 0.05], COL.blue, 'gmed', s, { gx: 1.4 });
    add('pelvis', [g * 0.06, 0.02, 0.075], [0.03, 0.04, 0.022], COL.blue, 'hipflex', s);
    // arm
    var ua = 'ua' + s, fa = 'fa' + s, th = 'th' + s, sn = 'sn' + s;
    add(ua, [0, -0.15, 0], [0.034, 0.15, 0.034], COL.skin);
    add(ua, [0, -0.045, 0.034], [0.045, 0.065, 0.034], COL.skin, 'fdelt', s);
    add(ua, [g * 0.036, -0.045, 0], [0.034, 0.07, 0.046], COL.skin, 'sdelt', s, { gx: 1.4 });
    add(ua, [0, -0.045, -0.034], [0.045, 0.065, 0.034], COL.skin, 'rdelt', s);
    add(ua, [0, -0.165, 0.03], [0.034, 0.088, 0.034], COL.skin, 'biceps', s, { gz: 1.4 });
    add(ua, [-g * 0.012, -0.14, -0.034], [0.03, 0.1, 0.03], COL.skin, 'triLong', s, { gz: 1.3 });
    add(ua, [g * 0.02, -0.12, -0.028], [0.028, 0.09, 0.03], COL.skin, 'triLat', s, { gz: 1.2, gx: 1.2 });
    add(fa, [0, 0, 0], [0.036, 0.036, 0.036], COL.skin);
    add(fa, [0, -0.17, 0], [0.03, 0.17, 0.03], COL.skin);
    add(fa, [0, -0.09, 0.006], [0.041, 0.1, 0.039], COL.skin, 'forearm', s, { gx: 1.2, gz: 1.2 });
    add(fa, [0, -0.355, 0.005], [0.04, 0.05, 0.03], COL.skin);
    // leg
    add(th, [0, -0.06, 0], [0.078, 0.085, 0.078], COL.blue);
    add(th, [0, -0.215, 0], [0.052, 0.22, 0.052], COL.skin);
    add(th, [0, -0.2, 0.042], [0.036, 0.17, 0.04], COL.skin, 'rectus', s, { gz: 1.3 });
    add(th, [g * 0.022, -0.25, 0.024], [0.056, 0.14, 0.05], COL.skin, 'vasti', s, { gz: 1.2, gx: 1.2 });
    add(th, [0, -0.21, -0.034], [0.053, 0.16, 0.048], COL.skin, 'hams', s, { gz: 1.2 });
    add(th, [-g * 0.034, -0.15, 0], [0.034, 0.12, 0.045], COL.skin, 'adduct', s, { gx: 1.3 });
    add(sn, [0, 0, 0], [0.05, 0.05, 0.05], COL.skin);
    add(sn, [0, -0.21, 0], [0.038, 0.22, 0.038], COL.skin);
    add(sn, [0, -0.1, -0.032], [0.04, 0.08, 0.038], COL.skin, 'gastroc', s, { gz: 1.5 });
    add(sn, [0, -0.2, -0.022], [0.034, 0.08, 0.03], COL.skin, 'soleus', s, { gz: 1.3 });
    add('ft' + s, [0, -0.025, 0.045], [0.05, 0.045, 0.12], COL.red, null, null, { box: [0.1, 0.075, 0.24] });
  }
  return P;
}
function Figure(root) {
  var F = { group: new THREE.Group(), parts: [], musMeshes: {}, face: null, shadow: null };
  root.add(F.group);
  figureParts().forEach(function (p) {
    var me = p.opt.box ? outlined(BOX, toon(p.c), 0.012) : outlined(SPH, toon(p.c), 0.009);
    me.userData.part = p; F.group.add(me); F.parts.push(me);
    if (p.mk) { (F.musMeshes[p.mk] = F.musMeshes[p.mk] || []).push(me); me.userData.base = new THREE.Color(p.c); }
    if (p.opt.head) {
      var face = new THREE.Group(); me.add(face); F.face = face;
      var eyeM = new THREE.MeshBasicMaterial({ color: COL.ink });
      F.eyes = [];
      [-1, 1].forEach(function (k) {
        var e = new THREE.Mesh(SPH, eyeM); e.position.set(k * 0.36, 0.12, 0.9); e.scale.set(0.11, 0.17, 0.08); face.add(e); F.eyes.push(e);
        var br = new THREE.Mesh(BOX, eyeM); br.position.set(k * 0.36, 0.42, 0.88); br.scale.set(0.34, 0.07, 0.06); br.rotation.z = k * 0.12; face.add(br);
      });
      var band = new THREE.Mesh(new THREE.TorusGeometry(1.0, 0.13, 8, 24), mat(COL.red)); band.rotation.x = Math.PI / 2; band.position.y = 0.42; band.scale.set(1.02, 1.02, 1); face.add(band);
      F.mouth = new THREE.Mesh(BOX, eyeM); F.mouth.position.set(0, -0.38, 0.93); F.mouth.scale.set(0.28, 0.05, 0.05); face.add(F.mouth);
    }
  });
  var sh = new THREE.Mesh(new THREE.CircleGeometry(0.36, 24), new THREE.MeshBasicMaterial({ color: COL.ink, transparent: true, opacity: 0.13, depthWrite: false }));
  sh.rotation.x = -Math.PI / 2; root.add(sh); F.shadow = sh;
  F.update = function (S, sizeFn, actFn, opts) {
    opts = opts || {};
    var FR = frames(S), hot = new THREE.Color(COL.hot), red = new THREE.Color(COL.red), tmp = new THREE.Color();
    F.parts.forEach(function (me) {
      var p = me.userData.part, fr = FR[p.f]; if (!fr) return;
      var R = fr.R, lp = p.p, k = 1, ky = 1;
      if (p.mk) {
        var sz = sizeFn(p.mk, p.side);
        k = 0.66 + (sz - 1) * 0.95; ky = 0.85 + (sz - 1) * 0.3;
      }
      var gx = p.opt.gx || 1, gz = p.opt.gz || 1, gy = p.opt.gy || 1;
      var rx = p.r[0] * (1 + (k - 1) * gx), ry = p.r[1] * (1 + (ky - 1) * gy), rz = p.r[2] * (1 + (k - 1) * gz);
      // grown muscles push outward from the bone a little
      var push = p.mk ? (k - 1) * 0.5 : 0;
      var l = [lp[0] * (1 + push * 0.6), lp[1], lp[2] * (1 + push)];
      var w = m.add(fr.o, m.mv(R, l));
      me.position.set(w[0], w[1], w[2]);
      _bx.set(R[0], R[3], R[6]); _by.set(R[1], R[4], R[7]); _bz.set(R[2], R[5], R[8]);
      _m4.makeBasis(_bx, _by, _bz); me.quaternion.setFromRotationMatrix(_m4);
      if (p.opt.box) me.scale.set(p.opt.box[0], p.opt.box[1], p.opt.box[2]); else me.scale.set(rx, ry, rz);
      fitOutline(me);
      if (p.mk) {
        var a = actFn ? actFn(p.mk, p.side) : 0, mt = me.material;
        if (p.opt.inner) a = a * (0.5 + 1.2 * (opts.squeeze || 0));
        if (a > 0.04) {
          tmp.copy(hot).lerp(red, Math.min(1, a));
          var inten = Math.min(1, a) * 0.85;
          if (a > 1 && opts.blink) inten = 0.7 + 0.3 * opts.blink;
          mt.emissive.copy(tmp).multiplyScalar(inten);
        } else mt.emissive.setRGB(0, 0, 0);
      }
    });
    if (F.eyes) {
      var wince = !!opts.wince;
      F.eyes.forEach(function (e) { e.scale.y = wince ? 0.03 : 0.17; });
      F.mouth.scale.set(wince ? 0.4 : 0.28, wince ? 0.1 : 0.05, 0.05);
    }
    var c = S.P; F.shadow.position.set(c[0], 0.004, c[2]); var hgt = Math.max(0, c[1] - 0.3); F.shadow.scale.setScalar(Math.max(0.4, 1 - hgt * 0.3));
  };
  F.dispose = function () { root.remove(F.group); root.remove(F.shadow); };
  return F;
}

/* ---------------- equipment ---------------- */
function textTexture(lines, bg, fg, w, h) {
  try {
    var doc = G.document; if (!doc) return null;
    var cv = doc.createElement('canvas'); cv.width = w || 512; cv.height = h || 640;
    var c = cv.getContext('2d'); if (!c || !c.fillRect) return null;
    c.fillStyle = bg; c.fillRect(0, 0, cv.width, cv.height);
    c.fillStyle = fg; c.textAlign = 'center'; c.textBaseline = 'middle';
    var fs = Math.floor(cv.height / (lines.length + 1.2));
    c.font = 'italic 900 ' + fs + 'px "Apple SD Gothic Neo","Malgun Gothic","Noto Sans KR",sans-serif';
    lines.forEach(function (t, i) { c.fillText(t, cv.width / 2, cv.height * (i + 1) / (lines.length + 1)); });
    c.strokeStyle = fg; c.lineWidth = 14; c.strokeRect(18, 18, cv.width - 36, cv.height - 36);
    var tx = new THREE.CanvasTexture(cv); return tx;
  } catch (err) { return null; }
}
function eqGroup(e) {
  var g = new THREE.Group(); g.userData.eqId = e.id; g.userData.dyn = {};
  var R = MU.math.eqR(e), D = g.userData.dyn, a, s;
  var st = new THREE.Group(); g.add(st); // static parts, placed in equipment frame
  st.position.set(e.x, 0, e.z); st.rotation.y = e.rot || 0;
  switch (e.type) {
    case 'bench':
      a = e.ang * D2R;
      boxAt(st, COL.red, [0, 0.43, 0.25], [0.3, 0.07, 0.5]);
      var bk = boxAt(st, COL.red, [0, 0.43 + Math.sin(a) * 0.425, -Math.cos(a) * 0.425], [0.3, 0.07, 0.85]); bk.rotation.x = -a;
      boxAt(st, COL.ink, [0, 0.2, 0.4], [0.06, 0.4, 0.06]); boxAt(st, COL.ink, [0, 0.2, -0.5], [0.06, 0.4, 0.06]);
      boxAt(st, COL.ink, [0, 0.02, -0.05], [0.4, 0.04, 1.2]);
      break;
    case 'mat': boxAt(st, COL.blue, [0, 0.015, 0], [0.9, 0.03, 1.9], 0.01); break;
    case 'pullbar':
      [-1, 1].forEach(function (k) { boxAt(st, COL.dark, [k * 0.7, e.h / 2, 0], [0.04, e.h, 0.04], 0.008); boxAt(st, COL.dark, [k * 0.7, 0.015, 0], [0.06, 0.03, 0.45], 0.008); });
      cylAt(st, COL.steel, [-0.75, e.h, 0], [0.75, e.h, 0], 0.017);
      break;
    case 'rack':
      [-1, 1].forEach(function (k) { boxAt(st, COL.dark, [k * 0.55, 0.9, 0], [0.045, 1.8, 0.045], 0.008); boxAt(st, COL.red, [k * 0.55, e.h, 0.06], [0.06, 0.04, 0.14]); boxAt(st, COL.dark, [k * 0.55, 0.015, 0], [0.07, 0.03, 0.45], 0.008); });
      break;
    case 'cable':
      [0, 1].forEach(function (side) {
        var x = side === 0 ? 0.86 : -0.86, h = side === 0 ? e.hL : e.hR;
        boxAt(st, COL.ink, [x + (side === 0 ? 0.08 : -0.08), 1.15, -0.05], [0.12, 2.3, 0.14]);
        boxAt(st, COL.blue, [x + (side === 0 ? 0.08 : -0.08), 0.35 + Math.min(0.8, e.kg / 60) * 0.4, -0.05], [0.13, 0.12 + Math.min(0.8, e.kg / 60) * 0.8, 0.15], 0.008);
        sphAt(st, COL.red, [x, h, 0], 0.045);
      });
      boxAt(st, COL.ink, [0, 2.3, -0.05], [1.9, 0.08, 0.12]);
      [0, 1].forEach(function (side) {
        D['line' + side] = cylAt(g, COL.ink, [0, 0, 0], [0, 1, 0], 0.006, 0.002);
        D['han' + side] = cylAt(g, COL.red, [0, 0, 0], [0.1, 0, 0], 0.018);
      });
      break;
    case 'pecdeck':
      boxAt(st, COL.ink, [0, 0.22, 0.05], [0.12, 0.44, 0.12]);
      boxAt(st, COL.red, [0, 0.48, 0.05], [0.4, 0.07, 0.4]);
      boxAt(st, COL.red, [0, 0.95, -0.2], [0.4, 0.7, 0.07]);
      boxAt(st, COL.ink, [0, 1.0, -0.32], [0.1, 2.0, 0.1]);
      boxAt(st, COL.ink, [0, 1.95, -0.1], [1.2, 0.07, 0.07]);
      boxAt(st, COL.ink, [0, 0.02, -0.1], [0.9, 0.04, 0.7]);
      boxAt(st, COL.blue, [0, 0.4 + Math.min(1, e.kg / 100) * 0.3, -0.45], [0.25, 0.25 + Math.min(1, e.kg / 100) * 0.6, 0.15], 0.008);
      [0, 1].forEach(function (s2) { D['arm' + s2] = cylAt(g, COL.ink, [0, 0, 0], [0, 1, 0], 0.022); D['pad' + s2] = cylAt(g, COL.red, [0, 0, 0], [0, 1, 0], 0.045); });
      break;
    case 'latpull':
      boxAt(st, COL.ink, [0, 1.15, -0.25], [0.12, 2.3, 0.12]);
      boxAt(st, COL.ink, [0, 2.28, 0.0], [0.12, 0.08, 0.56]);
      boxAt(st, COL.red, [0, 0.5, 0], [0.4, 0.07, 0.4]); boxAt(st, COL.ink, [0, 0.25, 0], [0.1, 0.5, 0.1]);
      boxAt(st, COL.red, [0, 0.72, 0.28], [0.42, 0.08, 0.1]);
      boxAt(st, COL.ink, [0, 0.02, 0], [0.8, 0.04, 0.9]);
      boxAt(st, COL.blue, [0, 0.4 + Math.min(1, e.kg / 120) * 0.3, -0.36], [0.25, 0.25 + Math.min(1, e.kg / 120) * 0.6, 0.15], 0.008);
      D.bar = cylAt(g, COL.steel, [0, 0, 0], [1, 0, 0], 0.016); D.line = cylAt(g, COL.ink, [0, 0, 0], [0, 1, 0], 0.006, 0.002);
      break;
    case 'legmach':
      boxAt(st, COL.red, [0, 0.5, 0.12], [0.42, 0.07, 0.48]); boxAt(st, COL.red, [0, 0.88, -0.15], [0.42, 0.62, 0.07]);
      boxAt(st, COL.ink, [0, 0.25, 0.1], [0.1, 0.5, 0.1]); boxAt(st, COL.ink, [0, 0.02, 0.15], [0.7, 0.04, 0.9]);
      boxAt(st, COL.ink, [0.26, 0.53, 0.43], [0.06, 0.12, 0.06]);
      boxAt(st, COL.blue, [0.32, 0.3 + Math.min(1, e.kg / 100) * 0.2, -0.2], [0.15, 0.25 + Math.min(1, e.kg / 100) * 0.4, 0.2], 0.008);
      D.arm = cylAt(g, COL.ink, [0, 0, 0], [0, 1, 0], 0.022); D.pad = cylAt(g, COL.red, [0, 0, 0], [1, 0, 0], 0.045);
      break;
    case 'legpress':
      boxAt(st, COL.red, [0, 0.45, 0.1], [0.44, 0.07, 0.42]);
      var bb = boxAt(st, COL.red, [0, 0.45 + Math.sin(45 * D2R) * 0.4, -0.1 - Math.cos(45 * D2R) * 0.4], [0.44, 0.07, 0.8]); bb.rotation.x = -45 * D2R;
      boxAt(st, COL.ink, [0, 0.22, 0], [0.12, 0.44, 0.5]); boxAt(st, COL.ink, [0, 0.02, 0.5], [0.8, 0.04, 1.8]);
      var rail = boxAt(st, COL.ink, [0, 0.88, 0.95], [0.06, 0.06, 1.0]); rail.rotation.x = -Math.atan2(0.45, 0.89);
      D.sled = boxAt(g, COL.blue, [0, 0, 0], [0.55, 0.5, 0.06]);
      break;
  }
  g.userData.st = st;
  // free weights: built at the origin, posed every frame
  if (e.type === 'barbell') {
    var bar = new THREE.Group(); g.add(bar); D.bar = bar;
    cylAt(bar, COL.steel, [-0.8, 0, 0], [0.8, 0, 0], 0.014);
    var r = MU.objR(e);
    [-1, 1].forEach(function (k) { cylAt(bar, COL.ink, [k * 0.55, 0, 0], [k * 0.62, 0, 0], r); cylAt(bar, COL.red, [k * 0.52, 0, 0], [k * 0.55, 0, 0], r * 0.8); });
  } else if (e.type === 'dumbbell') {
    [0, 1].forEach(function (k) {
      var db = new THREE.Group(); g.add(db); D['db' + k] = db; var r2 = MU.objR(e);
      cylAt(db, COL.steel, [-0.11, 0, 0], [0.11, 0, 0], 0.014);
      cylAt(db, COL.ink, [-0.1, 0, 0], [-0.05, 0, 0], r2); cylAt(db, COL.ink, [0.05, 0, 0], [0.1, 0, 0], r2);
    });
  } else if (e.type === 'kettlebell') {
    var kb = new THREE.Group(); g.add(kb); D.kb = kb; var r3 = MU.objR(e);
    sphAt(kb, COL.ink, [0, -r3 - 0.05, 0], r3, 0.01);
    var tor = outlined(new THREE.TorusGeometry(0.06, 0.013, 6, 16, Math.PI), mat(COL.red), 0.006); tor.position.set(0, -0.045, 0); kb.add(tor);
  }
  if (MU.EQ[e.type].free) { D.shadow = new THREE.Mesh(new THREE.CircleGeometry(0.2, 18), new THREE.MeshBasicMaterial({ color: COL.ink, transparent: true, opacity: 0.12, depthWrite: false })); D.shadow.rotation.x = -Math.PI / 2; D.shadow.userData.isShadow = true; g.add(D.shadow); }
  g.traverse(function (o) { o.userData.eqId = e.id; if (o.isMesh) o.material = o.material.clone(); });
  var occ = [], FADE = { pecdeck: 1, latpull: 1, cable: 1, rack: 1, legmach: 1, legpress: 1, pullbar: 1 };
  if (FADE[e.type]) st.children.forEach(function (o) {
    if (!o.isMesh || !o.material || !o.material.color) return;
    var c = o.material.color.getHex();
    if (c === COL.ink || c === COL.dark || c === COL.blue) { o.userData.op = 1; o.userData.faded = false; occ.push(o); }
  });
  g.userData.occ = occ;
  return g;
}
var _qa = new THREE.Quaternion();
function axisQuat(ax) { return _qa.setFromUnitVectors(new THREE.Vector3(1, 0, 0), v3(m.norm(ax, [1, 0, 0]))); }
function updateEq(g, e, W, S) {
  var D = g.userData.dyn, b = W.body;
  if (e.type === 'barbell') { D.bar.position.set(e.pos[0], e.pos[1], e.pos[2]); D.bar.quaternion.copy(axisQuat(e.axis)); }
  else if (e.type === 'dumbbell') {
    var held = b.hold && b.hold.eq === e.id;
    var p0, p1, ax = e.axis;
    if (held && e.split) { p0 = e.split[0]; p1 = e.split[1]; }
    else if (held) { p0 = e.pos; p1 = null; }
    else { p0 = MU.heldGrip(e, 0); p1 = MU.heldGrip(e, 1); }
    var dax = held && S ? m.col(S.Rc, 0) : m.norm(m.cross([0, 1, 0], ax), [0, 0, 1]);
    var qd = axisQuat(dax).clone();
    [p0, p1].forEach(function (p, k) {
      var db = D['db' + k]; db.visible = !!p; if (!p) return;
      db.position.set(p[0], p[1], p[2]); db.quaternion.copy(qd);
    });
  } else if (e.type === 'kettlebell') { D.kb.position.set(e.pos[0], e.pos[1], e.pos[2]); D.kb.quaternion.copy(axisQuat(e.axis)); }
  if (D.shadow) { D.shadow.position.set(e.pos[0], 0.003, e.pos[2]); D.shadow.visible = e.state === 'rest'; }
  if (e.type === 'cable') {
    for (var side = 0; side < 2; side++) {
      var pul = MU.cablePulley(e, side), u = MU.cableUser(e, side), H = u >= 0 && S ? (u < 2 ? S.gr[u] : S.an[u - 2]) : MU.cableHandle(e, side);
      if (u < 0) H = m.add(pul, [0, -0.12, 0.06]);
      placeCyl(D['line' + side], pul, H, 0.006);
      var dir = m.norm(m.sub(H, pul)), perp = m.norm(m.cross(dir, [0, 1, 0]), [1, 0, 0]);
      placeCyl(D['han' + side], m.madd(H, perp, -0.06), m.madd(H, perp, 0.06), 0.018);
    }
  } else if (e.type === 'pecdeck') {
    for (var s = 0; s < 2; s++) {
      var el = MU.MACH.pecdeck.elbow(e, s, e.mt[s]), hd = MU.MACH.pecdeck.pos(e, s, e.mt[s]);
      var piv = MU.math.eqW(e, [SG[s] * 0.17, 1.95, -0.1]), up = m.norm(m.sub(hd, el));
      placeCyl(D['arm' + s], piv, m.madd(hd, up, 0.04), 0.02);
      placeCyl(D['pad' + s], m.madd(el, up, -0.03), m.madd(hd, up, -0.02), 0.045);
    }
  } else if (e.type === 'latpull') {
    var y = e.mt[0], zz = 0.08 + 0.14 * Math.max(0, Math.min(1, (y - 1.22) / 0.36)), c = MU.math.eqW(e, [0, y, zz]), l = MU.math.eqW(e, [0.55, y + 0.05, zz]), r = MU.math.eqW(e, [-0.55, y + 0.05, zz]);
    placeCyl(D.bar, l, r, 0.016); placeCyl(D.line, c, MU.math.eqW(e, [0, 2.28, 0.22]), 0.006);
  } else if (e.type === 'legmach') {
    var t0 = e.mt[0], cy = 0.53 - Math.cos(t0) * 0.42, cz = 0.43 + Math.sin(t0) * 0.42;
    placeCyl(D.arm, MU.math.eqW(e, [0.26, 0.53, 0.43]), MU.math.eqW(e, [0.26, cy, cz]), 0.02);
    placeCyl(D.pad, MU.math.eqW(e, [0.26, cy, cz]), MU.math.eqW(e, [-0.22, cy, cz]), 0.045);
  } else if (e.type === 'legpress') {
    var t = e.mt[0], P = m.lerpV(MU.MACH.legpress.pos(e, 0, t), MU.MACH.legpress.pos(e, 1, t), 0.5), dirp = MU.MACH.legpress.dir(e);
    var plate = m.madd(P, dirp, 0.06);
    D.sled.position.set(plate[0], plate[1], plate[2]);
    var ex = m.col(MU.math.eqR(e), 0), ey = m.cross(dirp, ex);
    D.sled.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(v3(ex), v3(ey), v3(dirp)));
  }
}

/* ---------------- the view ---------------- */
var V = { ready: false };
V.init = function (canvas, opts) {
  opts = opts || {};
  var r = opts.renderer || new THREE.WebGLRenderer({ canvas: canvas, antialias: true });
  V.renderer = r; V.canvas = canvas;
  gradient(r.capabilities ? r.capabilities.isWebGL2 : true);
  r.setPixelRatio(Math.min(2, G.devicePixelRatio || 1));
  r.setClearColor(COL.cream, 1);
  var sc = V.scene = new THREE.Scene();
  sc.add(new THREE.HemisphereLight(0xffffff, 0xd8c9b0, 0.55));
  var dl = new THREE.DirectionalLight(0xffffff, 0.75); dl.position.set(2, 4, 3); sc.add(dl);
  V.cam = new THREE.PerspectiveCamera(38, 1, 0.05, 60);
  V.orb = { yaw: 0.55, pitch: 0.22, dist: 5.2, tgt: [0, 0.95, 0], gYaw: 0.55, gPitch: 0.22, gDist: 5.2, gTgt: null };
  buildRoom(sc);
  V.eqRoot = new THREE.Group(); sc.add(V.eqRoot); V.eqObjs = {};
  V.fig = Figure(sc);
  V.handles = buildHandles(sc);
  V.ray = new THREE.Raycaster();
  V.ready = true;
};
function buildRoom(sc) {
  var GY = MU.GYM + 0.4;
  var fl = new THREE.Mesh(new THREE.PlaneGeometry(GY * 2, GY * 2), new THREE.MeshToonMaterial({ color: COL.paper, gradientMap: gradient() }));
  fl.rotation.x = -Math.PI / 2; sc.add(fl);
  var grid = new THREE.GridHelper(GY * 2, 16, COL.ink, COL.ink); grid.material.transparent = true; grid.material.opacity = 0.1; grid.position.y = 0.002; sc.add(grid);
  var stripe = new THREE.Mesh(new THREE.PlaneGeometry(GY * 2, 0.16), new THREE.MeshBasicMaterial({ color: COL.red })); stripe.rotation.x = -Math.PI / 2; stripe.position.set(0, 0.003, GY - 0.3); sc.add(stripe);
  V.walls = [];
  function wall(pos, rotY, nrm, posters) {
    var w = new THREE.Group(); w.position.set(pos[0], 0, pos[2]); w.rotation.y = rotY; sc.add(w);
    var pl = new THREE.Mesh(new THREE.PlaneGeometry(GY * 2, 3.2), new THREE.MeshBasicMaterial({ color: COL.cream })); pl.position.y = 1.6; w.add(pl);
    var base = new THREE.Mesh(new THREE.PlaneGeometry(GY * 2, 0.35), new THREE.MeshBasicMaterial({ color: COL.ink })); base.position.set(0, 0.175, 0.002); w.add(base);
    var band = new THREE.Mesh(new THREE.PlaneGeometry(GY * 2, 0.12), new THREE.MeshBasicMaterial({ color: COL.blue })); band.position.set(0, 2.6, 0.002); w.add(band);
    posters.forEach(function (p) {
      var tx = textTexture(p.t, p.bg, p.fg);
      var pm = new THREE.Mesh(new THREE.PlaneGeometry(p.w, p.w * 1.25), new THREE.MeshBasicMaterial(tx ? { map: tx } : { color: p.bgHex }));
      pm.position.set(p.x, 1.55, 0.01); pm.rotation.z = p.rz || 0; w.add(pm);
    });
    V.walls.push({ g: w, n: nrm, p: pos });
  }
  wall([0, 0, -GY], 0, [0, 0, 1], [{ t: ['한 개', '더!'], bg: '#E4402B', fg: '#FFFFFF', bgHex: COL.red, w: 1.0, x: -1.2, rz: 0.04 }, { t: ['근육은', '정직하다'], bg: '#2347C5', fg: '#FFFFFF', bgHex: COL.blue, w: 1.0, x: 1.3, rz: -0.03 }]);
  wall([-GY, 0, 0], Math.PI / 2, [1, 0, 0], [{ t: ['오늘도', '출석'], bg: '#FFFFFF', fg: '#15171A', bgHex: COL.paper, w: 0.9, x: 0.6, rz: 0.03 }]);
  wall([GY, 0, 0], -Math.PI / 2, [-1, 0, 0], [{ t: ['자세가', '먼저'], bg: '#15171A', fg: '#FFFFFF', bgHex: COL.ink, w: 0.9, x: -0.4, rz: -0.03 }]);
  wall([0, 0, GY], Math.PI, [0, 0, -1], []);
}
V.handleKeys = ['hand0', 'hand1', 'foot0', 'foot1', 'pelvis', 'chest', 'head', 'sc0', 'sc1', 'gw0', 'gw1'];
function buildHandles(sc) {
  var H = {}, geo = new THREE.SphereGeometry(1, 16, 12);
  V.handleKeys.forEach(function (k) {
    var g = new THREE.Group();
    var fill = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: COL.paper, transparent: true, opacity: 0.55, depthTest: false }));
    var isSc = /^sc/.test(k);
    if (isSc) fill = new THREE.Mesh(new THREE.CircleGeometry(1.1, 4), new THREE.MeshBasicMaterial({ color: COL.ink, transparent: true, opacity: 0.85, depthTest: false, side: THREE.DoubleSide }));
    var ring = new THREE.Mesh(isSc ? new THREE.RingGeometry(1.15, 1.6, 4) : new THREE.RingGeometry(1.05, 1.35, 28), new THREE.MeshBasicMaterial({ color: isSc ? COL.blue : COL.ink, depthTest: false, transparent: true, opacity: 0.9, side: THREE.DoubleSide }));
    fill.renderOrder = 10; ring.renderOrder = 11;
    g.add(fill); g.add(ring); g.userData = { fill: fill, ring: ring, key: k }; sc.add(g); H[k] = g;
  });
  return H;
}
V.handleWorld = function (k) {
  var part = k.replace(/[01]$/, ''), side = /1$/.test(k) ? 1 : 0;
  return MU.handlePos(part, side);
};
V.resize = function (w, h) {
  if (!V.ready) return;
  V.w = w; V.h = h;
  V.renderer.setPixelRatio(Math.min(2, G.devicePixelRatio || 1));
  V.renderer.setSize(w, h, false);
  V.cam.aspect = w / Math.max(1, h);
  V.cam.fov = w / h < 0.8 ? 52 : 38;
  V.cam.updateProjectionMatrix();
};
V.syncEq = function (W) {
  var seen = {};
  W.eq.forEach(function (e) {
    seen[e.id] = 1;
    var o = V.eqObjs[e.id], key = e.type + '|' + e.x + '|' + e.z + '|' + e.rot + '|' + e.ver + '|' + e.kg + '|' + e.ang + '|' + e.h + '|' + e.hL + '|' + e.hR;
    if (!o || o.userData.key !== key) {
      if (o) V.eqRoot.remove(o);
      o = eqGroup(e); o.userData.key = key; V.eqRoot.add(o); V.eqObjs[e.id] = o;
    }
  });
  for (var id in V.eqObjs) if (!seen[id]) { V.eqRoot.remove(V.eqObjs[id]); delete V.eqObjs[id]; }
};
V.views = { '앞': [0, 0.12, 4.4], '옆': [Math.PI / 2, 0.12, 4.4], '뒤': [Math.PI, 0.12, 4.4], '위': [0.3, 1.35, 5.4] };
V.setView = function (name, bodyYaw, instant) {
  var v = V.views[name]; if (!v) return;
  var y = (bodyYaw || 0) + v[0], o = V.orb;
  while (y - o.yaw > Math.PI) y -= 2 * Math.PI; while (y - o.yaw < -Math.PI) y += 2 * Math.PI;
  o.gYaw = y; o.gPitch = v[1]; o.gDist = v[2];
  if (instant) { o.yaw = o.gYaw; o.pitch = o.gPitch; o.dist = o.gDist; }
};
V.orbit = function (dx, dy) { var o = V.orb; o.gYaw -= dx * 0.008; o.gPitch = Math.max(-0.15, Math.min(1.45, o.gPitch + dy * 0.006)); o.yaw = o.gYaw; o.pitch = o.gPitch; };
V.zoom = function (f) { var o = V.orb; o.gDist = Math.max(1.6, Math.min(11, o.gDist * f)); o.dist = o.gDist; };
V.pan = function (dx, dy) {
  var o = V.orb, s = o.dist * 0.0012, right = [Math.cos(o.yaw), 0, -Math.sin(o.yaw)];
  o.panOff = o.panOff || [0, 0, 0];
  o.panOff = m.add(o.panOff, m.add(m.mul(right, -dx * s), [0, dy * s, 0]));
  o.panOff = [Math.max(-3, Math.min(3, o.panOff[0])), Math.max(-0.8, Math.min(1.5, o.panOff[1])), Math.max(-3, Math.min(3, o.panOff[2]))];
};
var _box = new THREE.Box3(), _cv = new THREE.Vector3();
function setOpacity(me, op) {
  if (me.userData.out) me.userData.out.visible = op > 0.6;
  [me].forEach(function (x) {
    if (!x || !x.material) return;
    var tr = op < 0.99;
    if (x.material.transparent !== tr) { x.material.transparent = tr; x.material.depthWrite = !tr; x.material.needsUpdate = true; }
    x.material.opacity = op;
  });
}
function screenRect(box) {
  var r = { x0: 1e9, y0: 1e9, x1: -1e9, y1: -1e9, near: 1e9 }, cam = V.cam.position;
  for (var i = 0; i < 8; i++) {
    _cv.set(i & 1 ? box.max.x : box.min.x, i & 2 ? box.max.y : box.min.y, i & 4 ? box.max.z : box.min.z);
    r.near = Math.min(r.near, _cv.distanceTo(cam));
    _cv.project(V.cam);
    var x = (_cv.x + 1) / 2 * V.w, y = (1 - _cv.y) / 2 * V.h;
    r.x0 = Math.min(r.x0, x); r.x1 = Math.max(r.x1, x); r.y0 = Math.min(r.y0, y); r.y1 = Math.max(r.y1, y);
  }
  return r;
}
// fade static machine frames that sit between the camera and the figure (screen overlap + depth, with hysteresis)
V.fadeOccluders = function (dt, reduced) {
  var S = V.lastS; if (!S || !V.w) return;
  var pts = [S.head, S.chestC, S.hipC, S.kn[0], S.kn[1], S.an[0], S.an[1], S.gr[0], S.gr[1], S.el[0], S.el[1], S.sh[0], S.sh[1]];
  var fr = { x0: 1e9, y0: 1e9, x1: -1e9, y1: -1e9 }, cam = V.cam.position, fd = 0;
  pts.forEach(function (P) { var q = V.project(P); fr.x0 = Math.min(fr.x0, q.x); fr.x1 = Math.max(fr.x1, q.x); fr.y0 = Math.min(fr.y0, q.y); fr.y1 = Math.max(fr.y1, q.y); });
  fr.x0 -= 10; fr.x1 += 10; fr.y0 -= 16; fr.y1 += 10;
  fd = Math.hypot(S.chestC[0] - cam.x, S.chestC[1] - cam.y, S.chestC[2] - cam.z);
  var fA = Math.max(1, (fr.x1 - fr.x0) * (fr.y1 - fr.y0));
  var k = reduced ? 1 : 1 - Math.exp(-dt * 10);
  for (var id in V.eqObjs) {
    var list = V.eqObjs[id].userData.occ || [];
    for (var i = 0; i < list.length; i++) {
      var me = list[i]; if (!me.visible) continue;
      _box.setFromObject(me);
      var r = screenRect(_box);
      var ox = Math.max(0, Math.min(r.x1, fr.x1) - Math.max(r.x0, fr.x0)), oy = Math.max(0, Math.min(r.y1, fr.y1) - Math.max(r.y0, fr.y0));
      var ov = ox * oy, mA = Math.max(1, (r.x1 - r.x0) * (r.y1 - r.y0));
      var cover = Math.max(ov / fA, ov / mA * 0.5), inFront = r.near < fd - 0.12;
      if (!me.userData.faded && inFront && cover > 0.06) me.userData.faded = true;
      else if (me.userData.faded && (!inFront && r.near > fd + 0.05 || cover < 0.02)) me.userData.faded = false;
      var tgt = me.userData.faded ? 0.18 : 1, op = me.userData.op + (tgt - me.userData.op) * k;
      if (op > 0.995) op = 1; if (op < 0.185 && tgt < 1) op = tgt;
      if (op !== me.userData.op) { me.userData.op = op; setOpacity(me, op); }
    }
  }
};
V.frame = { padB: 0, padT: 0 };
V.updateCamera = function (dt, focus, reduced) {
  var o = V.orb, k = reduced ? 1 : 1 - Math.exp(-dt * 7);
  o.fy = o.fy || 0;
  focus = [focus[0], focus[1] + o.fy, focus[2]];
  o.yaw += (o.gYaw - o.yaw) * k; o.pitch += (o.gPitch - o.pitch) * k; o.dist += (o.gDist - o.dist) * k;
  var ft = m.add(focus, o.panOff || [0, 0, 0]), kt = reduced ? 1 : 1 - Math.exp(-dt * 3);
  var lim = MU.GYM - 0.9; ft = [Math.max(-lim, Math.min(lim, ft[0])), ft[1], Math.max(-lim, Math.min(lim, ft[2]))];
  o.tgt = m.lerpV(o.tgt, ft, kt);
  var cp = Math.cos(o.pitch), pos = m.add(o.tgt, [Math.sin(o.yaw) * cp * o.dist, Math.sin(o.pitch) * o.dist, Math.cos(o.yaw) * cp * o.dist]);
  pos[1] = Math.max(0.15, pos[1]);
  V.cam.position.set(pos[0], pos[1], pos[2]); V.cam.lookAt(o.tgt[0], o.tgt[1], o.tgt[2]);
  V.cam.updateMatrixWorld();
  V.walls.forEach(function (w) { var d = m.sub(pos, w.p); w.g.visible = m.dot(d, w.n) > 0.4; });
  // keep the feet clear of the bottom controls: shift the look target instead of letting the UI cover the body
  var S = V.lastS;
  if (S && V.h) {
    var low = [S.heel[0], S.heel[1], S.ball[0], S.ball[1], S.an[0], S.an[1]].reduce(function (a, b) { return b[1] < a[1] ? b : a; });
    var yl = V.project(low).y, yh = V.project(m.add(S.head, [0, 0.13, 0])).y;
    var limB = V.h - V.frame.padB - 14, limT = V.frame.padT + 8, avail = Math.max(60, limB - limT), span = yl - yh;
    var wpp = 2 * o.dist * Math.tan(V.cam.fov * Math.PI / 360) / V.h, g = reduced ? 1 : Math.min(1, dt * 6), corr = 0;
    // zoomed in too far: back the camera off so the whole figure fits between the top bar and the bottom controls
    if (span > avail * 0.96 && o.gDist < 11) { var need = Math.min(11, o.dist * span / (avail * 0.92)); o.gDist = Math.max(o.gDist, need); o.dist += (o.gDist - o.dist) * g; }
    if (yl > limB) corr = -(yl - limB) * wpp;
    else if (yh < limT) corr = (limT - yh) * wpp;
    else if (o.fy < 0) corr = Math.min(-o.fy, Math.max(0, Math.min(limB - yl, yh - limT) - 6) * wpp);
    else if (o.fy > 0) corr = -Math.min(o.fy, Math.max(0, Math.min(limB - yl, yh - limT) - 6) * wpp);
    o.fy = Math.max(-1.6, Math.min(0.8, o.fy + corr * g));
  }
  V.fadeOccluders(dt, reduced);
};
V.update = function (W, dt, ui) {
  ui = ui || {};
  V.syncEq(W);
  var S = MU.skel(W.body.pose); V.lastS = S;
  var blink = (Math.sin(W.t * 14) + 1) / 2;
  V.fig.update(S, function (k, s) { var M = W.mus[k]; return M.size[s] + M.pump[s] * (ui.reduced ? 0.6 : 1); }, function (k, s) { return W.mus[k].act[s]; }, { wince: W.t < W.winceUntil, blink: ui.reduced ? 1 : blink, squeeze: W.squeeze || 0 });
  W.eq.forEach(function (e) { var o = V.eqObjs[e.id]; if (o) updateEq(o, e, W, S); });
  // handles: constant screen size
  V.handleKeys.forEach(function (k) {
    var h = V.handles[k], P = V.handleWorld(k);
    if (!P) { h.visible = false; return; }
    h.position.set(P[0], P[1], P[2]);
    var small = /^(sc|gw)/.test(k), d = V.cam.position.distanceTo(h.position), r = d * (ui.coarse ? 0.024 : 0.017) * (k === 'pelvis' || k === 'chest' ? 1.15 : (small ? 0.7 : 1));
    h.scale.setScalar(r); h.quaternion.copy(V.cam.quaternion);
    var hot = ui.hover === k || ui.active === k;
    var isSc = /^sc/.test(k);
    h.userData.fill.material.color.setHex(hot ? COL.red : (isSc ? COL.ink : (small || (ui.attached && ui.attached[k]) ? COL.blue : COL.paper)));
    h.userData.fill.material.opacity = hot ? 0.9 : (isSc ? 0.8 : 0.5);
    h.visible = ui.handles !== false;
    if (h.visible && /^gw/.test(k) && gwHidden(k, V.project(P))) h.visible = false;
  });
};
V.render = function () { V.renderer.render(V.scene, V.cam); };
V.project = function (P) {
  var v = new THREE.Vector3(P[0], P[1], P[2]).project(V.cam);
  return { x: (v.x + 1) / 2 * V.w, y: (1 - v.y) / 2 * V.h, z: v.z };
};
V.rayAt = function (x, y) {
  V.ray.setFromCamera(new THREE.Vector2(x / V.w * 2 - 1, -(y / V.h) * 2 + 1), V.cam);
  var o = V.ray.ray.origin, d = V.ray.ray.direction;
  return { o: [o.x, o.y, o.z], d: [d.x, d.y, d.z] };
};
V.planeHit = function (x, y, P, n) {
  var r = V.rayAt(x, y), den = m.dot(r.d, n); if (Math.abs(den) < 1e-5) return null;
  var t = m.dot(m.sub(P, r.o), n) / den; if (t < 0) return null;
  return m.madd(r.o, r.d, t);
};
V.camPlaneHit = function (x, y, P) {
  var n = m.norm(m.sub([V.cam.position.x, V.cam.position.y, V.cam.position.z], P)), h = Math.hypot(n[0], n[2]);
  if (h > 0.45) n = [n[0] / h, 0, n[2] / h];
  return V.planeHit(x, y, P, n);
};
V.floorHit = function (x, y) { return V.planeHit(x, y, [0, 0, 0], [0, 1, 0]); };
// the grip-width marker sits on the bar next to the hand; seen along the bar it would hide under the hand handle
function gwHidden(k, p) {
  var hw = V.handleWorld('hand' + k.charAt(2)); if (!hw) return false;
  var q = V.project(hw); return Math.hypot(q.x - p.x, q.y - p.y) < 14;
}
V.pickHandle = function (x, y, rad) {
  var best = null, bd = rad, scBest = null;
  V.handleKeys.forEach(function (k) {
    var hw = V.handleWorld(k); if (!hw || (V.handles[k] && !V.handles[k].visible)) return;
    var p = V.project(hw); if (p.z > 1) return;
    if (/^gw/.test(k) && gwHidden(k, p)) return;
    var raw = Math.hypot(p.x - x, p.y - y), d = raw - (k === 'pelvis' || k === 'chest' ? 0 : 4) + (/^(sc|gw)/.test(k) ? 6 : 0);
    if (/^sc/.test(k) && raw < 16 && (!scBest || raw < scBest[1])) scBest = [k, raw];
    if (d < bd) { bd = d; best = k; }
  });
  if (scBest && (best === 'chest' || best === 'pelvis' || best === 'head')) best = scBest[0];
  return best;
};
V.pickEq = function (x, y) {
  V.ray.setFromCamera(new THREE.Vector2(x / V.w * 2 - 1, -(y / V.h) * 2 + 1), V.cam);
  var hits = V.ray.intersectObjects(V.eqRoot.children, true);
  for (var i = 0; i < hits.length; i++) { var o = hits[i].object; if (o.userData.isOutline || o.userData.isShadow) continue; if (o.userData.eqId != null) return o.userData.eqId; }
  return null;
};
V.musclePoint = function (W, k) {
  var S = MU.skel(W.body.pose), list = V.fig.musMeshes[k]; if (!list || !list.length) return S.chestC;
  var p = list[0].position; return [p.x, p.y, p.z];
};

/* ---------------- result turntable (second renderer) ---------------- */
V.Turntable = function (canvas, opts) {
  opts = opts || {};
  var T = {}, r = opts.renderer || new THREE.WebGLRenderer({ canvas: canvas, antialias: true, alpha: true });
  r.setPixelRatio(Math.min(2, G.devicePixelRatio || 1)); r.setClearColor(COL.paper, 0);
  var sc = new THREE.Scene(); sc.add(new THREE.HemisphereLight(0xffffff, 0xd8c9b0, 0.6)); var dl = new THREE.DirectionalLight(0xffffff, 0.7); dl.position.set(2, 3, 3); sc.add(dl);
  var cam = new THREE.PerspectiveCamera(30, 1, 0.05, 30);
  var fig = Figure(sc), disc = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, 0.04, 32), mat(COL.red)); disc.position.y = -0.02; sc.add(disc);
  var pose = MU.basePose(0, 0, 0), S;
  pose.arm.forEach(function (a, s) { a.d = m.norm([SG[s] * 0.35, -0.94, 0.0]); a.h = m.norm(m.sub([-1, 0, 0], m.mul(a.d, -a.d[0]))); a.e = 25 * D2R; });
  S = MU.skel(pose);
  T.ang = 0; T.mix = 1;
  T.resize = function (w, h) { r.setSize(w, h, false); cam.aspect = w / Math.max(1, h); cam.updateProjectionMatrix(); T.w = w; T.h = h; };
  T.draw = function (W, dt, spin) {
    if (spin) T.ang += dt * 0.6;
    var mix = T.mix;
    fig.update(S, function (k, s) { return 1 + (W.mus[k].size[s] - 1) * mix; }, null, {});
    var c = Math.cos(T.ang), s2 = Math.sin(T.ang);
    cam.position.set(s2 * 3.6, 1.15, c * 3.6); cam.lookAt(0, 0.92, 0);
    r.render(sc, cam);
  };
  T.dispose = function () { try { r.dispose(); } catch (err) { } };
  return T;
};

V.COL = COL;
G.MUV = V;
})(typeof window !== 'undefined' ? window : this);

/* 도파민 중독 테스트 — 결과 카드 그리기·공유·도전 링크 (overload.html, fast.html 공용) */
(function () {
  'use strict';
  var FONT = '-apple-system,BlinkMacSystemFont,"Apple SD Gothic Neo",Pretendard,"Noto Sans KR","Malgun Gothic",sans-serif';
  var W = 1080, H = 1920;
  function drawSvg(x, svg, ox, oy, size) {
    x.save(); x.translate(ox, oy); x.scale(size / 24, size / 24);
    x.strokeStyle = '#fff'; x.lineWidth = 2; x.lineCap = 'round'; x.lineJoin = 'round';
    (svg.match(/d="[^"]+"/g) || []).forEach(function (p) { x.stroke(new Path2D(p.slice(3, -1))); });
    (svg.match(/<(rect|circle)[^>]*>/g) || []).forEach(function (t) {
      function a(n) { var mm = t.match(new RegExp(' ' + n + '="([\\d.]+)"')); return mm ? +mm[1] : 0; }
      x.beginPath();
      if (t[1] === 'r') { if (x.roundRect) x.roundRect(a('x'), a('y'), a('width'), a('height'), a('rx')); else x.rect(a('x'), a('y'), a('width'), a('height')); }
      else x.arc(a('cx'), a('cy'), a('r'), 0, Math.PI * 2);
      x.stroke();
    });
    x.restore();
  }

  function f(w, s) { return w + ' ' + s + 'px ' + FONT; }
  function rr(x, c, y, w, h, r) { x.beginPath(); x.roundRect ? x.roundRect(c, y, w, h, r) : x.rect(c, y, w, h); }
  function fit(x, text, max, w, size, min) {
    var s = size; x.font = f(w, s);
    while (x.measureText(text).width > max && s > min) { s -= 2; x.font = f(w, s); }
    return s;
  }
  function clip(x, text, max) {
    if (x.measureText(text).width <= max) return text;
    var t = text;
    while (t.length > 1 && x.measureText(t + '…').width > max) t = t.slice(0, -1);
    return t + '…';
  }
  function wrap(x, text, max, lines) {
    var out = [], cur = '';
    for (var i = 0; i < text.length; i++) {
      var t = cur + text[i];
      if (x.measureText(t).width > max && cur) { out.push(cur); cur = text[i]; } else cur = t;
    }
    if (cur) out.push(cur);
    if (out.length > lines) { out = out.slice(0, lines); out[lines - 1] = clip(x, out[lines - 1] + '…', max); }
    return out;
  }
  function mins(m) { m = Math.max(0, Math.round(m)); var h = Math.floor(m / 60), r = m % 60; return h ? [h, r] : [0, r]; }
  function today() { var d = new Date(); return (d.getMonth() + 1) + '월 ' + d.getDate() + '일 ' + '일월화수목금토'[d.getDay()] + '요일'; }
  function canvas(h) { var c = document.createElement('canvas'); c.width = W; c.height = h || H; return c; }
  function foot(x, y, dark) {
    x.textAlign = 'center';
    x.font = f(600, 32); x.fillStyle = dark ? '#fff' : '#000';
    var a = '도파민 중독 테스트', b = '  importants-app.com/tools';
    var wa = x.measureText(a).width; x.font = f(400, 30); var wb = x.measureText(b).width;
    var sx = (W - wa - wb) / 2;
    x.textAlign = 'left'; x.font = f(600, 32); x.globalAlpha = dark ? .75 : 1; x.fillText(a, sx, y);
    x.font = f(400, 30); x.fillStyle = dark ? '#fff' : '#8E8E93'; x.globalAlpha = dark ? .6 : 1; x.fillText(b, sx + wa, y);
    x.globalAlpha = 1;
  }

  /* A. 하루 사용 리포트 (과부하 결과) */
  function report(d) {
    var c = canvas(), x = c.getContext('2d');
    x.fillStyle = '#F2F2F7'; x.fillRect(0, 0, W, H);
    x.textBaseline = 'alphabetic';
    x.fillStyle = '#000'; x.font = f(700, 52); x.textAlign = 'left'; x.fillText('하루 사용 리포트', 72, 170);
    x.fillStyle = '#8E8E93'; x.font = f(400, 34); x.textAlign = 'right'; x.fillText(today(), W - 72, 170);
    // 큰 상자
    x.fillStyle = '#fff'; rr(x, 64, 214, W - 128, 738, 40); x.fill();
    x.textAlign = 'left'; x.fillStyle = '#8E8E93'; x.font = f(400, 32); x.fillText('오늘 화면을 본 시간', 116, 290);
    var hm = mins(d.screenMin), px = 116, by = 432;
    x.fillStyle = '#000';
    function part(n, unit) { x.font = f(700, 132); x.fillText(String(n), px, by); px += x.measureText(String(n)).width + 4; x.font = f(600, 72); x.fillText(unit, px, by); px += x.measureText(unit).width + 22; }
    if (hm[0]) part(hm[0], '시간'); part(hm[1], '분');
    // 막대
    var cols = ['#007AFF', '#5AC8FA', '#AF52DE'];
    var seed = Math.max(1, Math.round(d.screenMin)) * 9301 + 49297;
    function rnd() { seed = (seed * 9301 + 49297) % 233280; return seed / 233280; }
    var shape = [2, 1, 0, 0, 0, 0, 1, 4, 6, 5, 3, 7, 9, 6, 4, 5, 8, 7, 9, 12, 14, 13, 11, 6];
    var vals = shape.map(function (v) { return v ? v * (0.7 + rnd() * 0.6) : 0; });
    var mx = Math.max.apply(null, vals), cx0 = 116, cw = W - 232, ch = 300, base = 494 + ch, gap = 10, bw = (cw - gap * 23) / 24;
    vals.forEach(function (v, i) {
      var h = v / mx * ch, y = base, parts = [0.45, 0.3, 0.25];
      parts.forEach(function (p, j) { var hh = h * p; y -= hh; x.fillStyle = cols[j]; x.fillRect(cx0 + i * (bw + gap), y, bw, hh); });
    });
    x.strokeStyle = '#E5E5EA'; x.lineWidth = 2; x.beginPath(); x.moveTo(cx0, base + 1); x.lineTo(cx0 + cw, base + 1); x.stroke();
    x.setLineDash([8, 8]); x.strokeStyle = '#34C759'; x.lineWidth = 3; var ay = base - ch * 0.42; x.beginPath(); x.moveTo(cx0, ay); x.lineTo(cx0 + cw, ay); x.stroke(); x.setLineDash([]);
    x.fillStyle = '#8E8E93'; x.font = f(400, 26);
    ['오전 12시', '6시', '오후 12시', '6시'].forEach(function (t, i) { x.textAlign = i === 3 ? 'right' : 'left'; x.fillText(t, i === 3 ? cx0 + cw : cx0 + cw * i / 3.3, base + 40); });
    x.textAlign = 'left'; var lx = 116;
    [['영상', cols[0]], ['소셜', cols[1]], ['돈', cols[2]]].forEach(function (l) { x.fillStyle = l[1]; rr(x, lx, 872, 22, 22, 6); x.fill(); x.fillStyle = '#3C3C43'; x.font = f(400, 28); x.fillText(l[0], lx + 32, 893); lx += 32 + x.measureText(l[0]).width + 36; });
    // 많이 쓴 것
    x.fillStyle = '#8E8E93'; x.font = f(400, 30); x.fillText('가장 많이 쓴 것', 72, 1024);
    var apps = (d.apps || []).slice(0, 3), rh = 130;
    if (apps.length) {
      x.fillStyle = '#fff'; rr(x, 64, 1050, W - 128, rh * apps.length + 16, 40); x.fill();
      apps.forEach(function (a, i) {
        var y = 1058 + i * rh;
        if (i) { x.fillStyle = '#EFEFF4'; x.fillRect(116, y, W - 232, 2); }
        x.fillStyle = a.color; rr(x, 116, y + 27, 76, 76, 18); x.fill();
        if (a.glyph && a.glyph.charAt(0) === '<') drawSvg(x, a.glyph, 130, y + 41, 48); else { x.fillStyle = '#fff'; x.font = f(700, 34); x.textAlign = 'center'; x.fillText(a.glyph, 154, y + 78); }
        x.textAlign = 'right'; x.fillStyle = '#8E8E93'; x.font = f(400, 36); var tm = a.minText; x.fillText(tm, W - 116, y + 80); var tw = x.measureText(tm).width;
        x.textAlign = 'left'; x.fillStyle = '#000'; x.font = f(400, 38); x.fillText(clip(x, a.name, W - 116 - tw - 40 - 220), 220, y + 64);
        x.fillStyle = cols[i]; rr(x, 220, y + 86, Math.max(20, (W - 116 - tw - 40 - 220) * a.w), 10, 5); x.fill();
      });
    }
    x.textAlign = 'center'; x.fillStyle = '#8E8E93'; x.font = f(400, 32); x.fillText('오늘의 판정', W / 2, 1530);
    x.fillStyle = '#000'; fit(x, d.title, W - 140, 800, 86, 52); x.fillText(d.title, W / 2, 1626);
    foot(x, 1838, false);
    return c;
  }

  /* B. 잠금화면 알림 (참기 결과) */
  function lock(d) {
    var c = canvas(), x = c.getContext('2d');
    x.fillStyle = '#20232B'; x.fillRect(0, 0, W, H);
    x.textAlign = 'center'; x.fillStyle = 'rgba(255,255,255,.9)'; x.font = f(600, 46); x.fillText(today(), W / 2, 216);
    var m = Math.floor(d.sec / 60), s = d.sec % 60;
    x.fillStyle = '#fff'; x.font = f(600, 300); x.fillText(m + ':' + (s < 10 ? '0' : '') + s, W / 2, 500);
    x.fillStyle = 'rgba(255,255,255,.75)'; x.font = f(400, 40); x.fillText(d.caption, W / 2, 590);
    // 알림
    var top = 800, nx = 36, nw = W - 72;
    x.textAlign = 'left'; x.fillStyle = 'rgba(255,255,255,.6)'; x.font = f(400, 34); x.fillText(d.label, 66, top - 22);
    x.font = f(400, 44); var lines = d.body ? wrap(x, d.body, nw - 88 - 112 - 32, 2) : [];
    var nh = 90 + 56 + lines.length * 58;
    x.fillStyle = 'rgba(255,255,255,.06)'; rr(x, nx + 80, top + nh - 40, nw - 160, 76, 50); x.fill();
    x.fillStyle = 'rgba(255,255,255,.10)'; rr(x, nx + 40, top + nh - 40, nw - 80, 84 - 40 + 40, 60); x.fill();
    x.fillStyle = '#41444D'; rr(x, nx, top, nw, nh, 72); x.fill();
    x.strokeStyle = 'rgba(255,255,255,.18)'; x.lineWidth = 1.5; x.stroke();
    x.fillStyle = d.iconBg || '#8e8e93'; rr(x, nx + 44, top + 40, 112, 112, 26); x.fill();
    if (d.iconSvg) {
      drawSvg(x, d.iconSvg, nx + 44 + 22, top + 40 + 22, 68);
    }
    var tx = nx + 44 + 112 + 32, tmax = nw - 44 - 112 - 32 - 44;
    x.fillStyle = 'rgba(255,255,255,.6)'; x.font = f(400, 40); x.textAlign = 'right'; x.fillText('지금', nx + nw - 44, top + 92);
    x.textAlign = 'left'; x.fillStyle = '#fff'; x.font = f(600, 44); x.fillText(clip(x, d.who, tmax - 100), tx, top + 92);
    x.font = f(400, 44); lines.forEach(function (l, i) { x.fillText(l, tx, top + 150 + i * 58); });
    // 판정
    var vy = top + nh + 260;
    x.textAlign = 'center'; x.fillStyle = 'rgba(255,255,255,.65)'; x.font = f(400, 38); x.fillText('판정', W / 2, vy);
    x.fillStyle = '#fff'; fit(x, d.title, W - 120, 800, 96, 56); x.fillText(d.title, W / 2, vy + 110);
    foot(x, 1820, true);
    x.fillStyle = 'rgba(255,255,255,.85)'; rr(x, W / 2 - 150, H - 42, 300, 12, 6); x.fill();
    return c;
  }


  /* C. 연말 결산 (시즌: 1월 첫 주까지) — 1부·2부 공용 */
  function season() { var d = new Date(); return d.getMonth() === 11 || (d.getMonth() === 0 && d.getDate() <= 7); }
  function seasonYear() { var d = new Date(); return d.getMonth() === 0 ? d.getFullYear() - 1 : d.getFullYear(); }
  function wrapped(d) {
    var c = canvas(), x = c.getContext('2d'), L = 88, R = W - 88, yr = String(seasonYear());
    var bg = d.mode === 'fast' ? '#7FD6C2' : '#FF2D55';
    x.fillStyle = bg; x.fillRect(0, 0, W, H);
    x.textAlign = 'left'; x.textBaseline = 'alphabetic';
    x.fillStyle = '#000'; x.font = f(700, 46); x.fillText('나의 도파민 결산', L, 160);
    x.font = f(900, 330); x.globalAlpha = .16; x.fillText(yr, L - 14, 460); x.globalAlpha = 1;
    x.font = f(600, 44); x.fillText(d.bigLabel, L, 590);
    fit(x, d.big, R - L, 800, 180, 90); x.fillText(d.big, L - 6, 770);
    var y = 850;
    x.fillStyle = 'rgba(0,0,0,.12)'; x.fillRect(L, y, R - L, 3); y += 80;
    x.fillStyle = '#000'; x.font = f(600, 40); x.fillText(d.appLabel, L, y); y += 40;
    x.fillStyle = d.appColor || '#000'; rr(x, L, y, 150, 150, 36); x.fill();
    x.strokeStyle = 'rgba(0,0,0,.18)'; x.lineWidth = 3; x.stroke();
    if (d.appSvg) drawSvg(x, d.appSvg, L + 30, y + 30, 90);
    x.fillStyle = '#000'; fit(x, d.appName, R - L - 190, 800, 76, 44); x.fillText(clip(x, d.appName, R - L - 190), L + 190, y + (d.appSub ? 70 : 100));
    if (d.appSub) { x.font = f(400, 40); x.globalAlpha = .75; wrap(x, d.appSub, R - L - 190, 2).forEach(function (t, i) { x.fillText(t, L + 190, y + 128 + i * 50); }); x.globalAlpha = 1; }
    y += 150 + 70;
    if (d.stats) {
      var cw = (R - L - 30) / 2;
      d.stats.forEach(function (st, i) {
        var sx = L + i * (cw + 30);
        x.fillStyle = 'rgba(0,0,0,.1)'; rr(x, sx, y, cw, 180, 36); x.fill();
        x.fillStyle = '#000'; x.font = f(600, 36); x.fillText(st[0], sx + 40, y + 66);
        fit(x, st[1], cw - 80, 800, 84, 48); x.fillText(st[1], sx + 40, y + 150);
      });
      y += 180 + 70;
    } else y += 110;
    x.fillStyle = '#000'; rr(x, L, y, R - L, 270, 44); x.fill();
    x.fillStyle = bg; x.font = f(600, 40); x.fillText('올해의 판정', L + 56, y + 92);
    x.fillStyle = '#fff'; fit(x, d.title, R - L - 112, 800, 92, 50); x.fillText(clip(x, d.title, R - L - 112), L + 56, y + 200);
    x.textAlign = 'center'; x.fillStyle = '#000';
    x.font = f(600, 32); x.fillText('도파민 중독 테스트  ·  importants-app.com/tools', W / 2, H - 90);
    return c;
  }

  /* 공유: 휴대폰은 공유 창, 컴퓨터는 그림 복사, 안 되면 저장 */
  function toolUrl(q) {
    var base = 'https://importants-app.com/tools/dopamine/';
    try { if (parent !== window && /\/tools\//.test(parent.location.pathname)) base = parent.location.origin + parent.location.pathname; } catch (e) {}
    return base + (q ? '?' + q : '');
  }
  function track(name, p) { try { (parent.track || window.track || function () {})(name, Object.assign({ tool: 'dopamine' }, p || {})); } catch (e) {} }
  function share(c, text, q, msg, mode) {
    var url = toolUrl(q), full = text + '\n' + url;
    track('share', { via: 'image', mode: mode });
    var touch = matchMedia('(pointer:coarse)').matches;
    c.toBlob(function (blob) {
      var file = new File([blob], '도파민-중독-테스트.png', { type: 'image/png' });
      if (touch && navigator.canShare && navigator.canShare({ files: [file] })) {
        navigator.share({ files: [file], text: full }).catch(function () {});
        return;
      }
      var done = function (t) { if (msg) msg.textContent = t; };
      if (navigator.clipboard && window.ClipboardItem) {
        navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })]).then(function () {
          done('결과 그림을 복사했어요. 붙여 넣어 보내세요.');
        }, function () { save(blob); done('결과 그림을 저장했어요.'); });
      } else { save(blob); done('결과 그림을 저장했어요.'); }
    }, 'image/png');
  }
  function save(blob) { var a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = '도파민-중독-테스트.png'; a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); }, 4000); }
  function param(n) { try { return new URLSearchParams(location.search).get(n); } catch (e) { return null; } }
  function ready() { return document.fonts && document.fonts.ready ? document.fonts.ready : Promise.resolve(); }

  window.DCard = { report: report, lock: lock, wrapped: wrapped, season: season, share: share, param: param, track: track, ready: ready, mins: mins };
})();

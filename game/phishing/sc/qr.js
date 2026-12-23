/* 보이스피싱 버티기 — QR 큐싱 (play.html 헬퍼를 그대로 쓴다) */
(function () {
  var st = document.createElement('style');
  st.textContent = '.qst{background:#1d2025}.qst .pole{position:absolute;top:calc(env(safe-area-inset-top) + 70px);left:50%;transform:translateX(-50%);width:230px;background:#2f7d4f;border-radius:10px;padding:16px 14px 18px;color:#fff;text-align:center}' +
    '.qst .pole b{display:block;font-size:17px}.qst .pole small{display:block;font-size:12px;opacity:.85;margin-top:2px}' +
    '.qst .qbox{position:relative;margin:14px auto 0;width:150px;height:150px;background:#fff;border-radius:6px;padding:12px}' +
    '.qst .qbox .stk{position:absolute;inset:6px 4px 10px 8px;background:#fff;border:1px solid #d8d8d8;box-shadow:2px 3px 0 rgba(0,0,0,.12);transform:rotate(-2deg);padding:10px}' +
    '.qst .qbox .stk p{position:absolute;bottom:-1px;left:0;right:0;font-size:10px;color:#c0392b;font-weight:700;background:#fff}' +
    '.qcode{width:100%;height:100%;background-image:linear-gradient(90deg,#111 50%,transparent 0),linear-gradient(#111 50%,transparent 0);background-size:14px 14px;opacity:.85;position:relative}' +
    '.qcode:before,.qcode:after{content:"";position:absolute;width:30px;height:30px;border:6px solid #111;background:#fff;top:0;left:0}.qcode:after{left:auto;right:0}' +
    '.qst .pole .cap{margin-top:12px;font-size:13px;line-height:1.5}' +
    '.qcam{background:#000}.qcam .vf{position:absolute;top:calc(env(safe-area-inset-top) + 120px);left:50%;transform:translateX(-50%);width:220px;height:220px;background:#3a3d42;padding:30px}' +
    '.qcam .vf:before{content:"";position:absolute;inset:-6px;border:3px solid #ffd60a;border-radius:10px}' +
    '.qcam .chip{position:absolute;top:calc(env(safe-area-inset-top) + 370px);left:50%;transform:translateX(-50%);background:rgba(255,255,255,.95);color:#111;border-radius:20px;padding:9px 16px;font-size:14px;white-space:nowrap;display:flex;gap:8px;align-items:center}' +
    '.qcam .chip b{font-weight:700}.qcam .top{position:absolute;top:calc(env(safe-area-inset-top) + 40px);left:0;right:0;text-align:center;color:#fff;font-size:15px}' +
    '.qb .gnb b{color:#1e7a46}.qb .btn{background:#1e7a46}.qb .btn:disabled{background:#a9cdb7}';
  document.head.appendChild(st);
})();

var QURL = 'citybike-pay.com/r/0412';

SC.qr = { id: 'qr', title: 'QR 큐싱', intro: '실제 피해 사례를 그대로 옮겼어요.<br>퇴근길에 공공자전거를 자주 타요. 폰에는 대여 앱도 깔려 있어요.', t0: 18 * 60 + 40, bal: '9,800,000원', bank: '○○은행 입출금', acct: '1002-339-84○○○○',
  safeTx: [['급여', '12/10 · (주)○○테크', '+3,420,000원', '잔액 9,800,000원', 0]],
  lostTx: function () { return []; }, lostTitle: '', lostBal: '', lostSub: '',
  safeSub: '저녁 6시 40분, 스티커 한 장', lostP: '', safeP: '공공장소 QR은 찍은 뒤 뜨는 주소부터 봐요. 결제는 원래 쓰던 앱에서 하면 돼요.',
  shareLost: function () { return 'QR 스티커 한 장에 ' + S.lostShort + '을 잃었다. 너는 안 속을 수 있어?'; }, shareSafe: 'QR 큐싱, 끝까지 안 속았다. 너는?',
  help: '<b>이미 입력했거나 앱을 깔았다면</b> 바로 카드사에 전화해 카드를 정지하고, 다른 사람 폰으로 112에 신고하세요. 의심되는 QR은 카카오톡 \'보호나라\' 채널의 큐싱 메뉴에서 미리 검사해 볼 수 있어요.' };

Object.assign(CLUE, {
  qr_sticker: ['원래 QR 위에 붙은 스티커', '공공장소의 QR은 덧붙인 스티커가 아닌지 먼저 봐요. 원래 쓰던 앱으로 대여하면 QR을 찍을 일이 없어요.'],
  qr_url: ['카메라에 뜬 낯선 주소', 'QR을 찍으면 열기 전에 주소가 떠요. 공공자전거나 관공서 주소가 아니면 열지 않아요.'],
  qr_cardpw: ['1,000원 결제에 카드 비밀번호', '이용권 결제에 카드 비밀번호와 CVC까지 묻는 곳은 없어요. 카드 정보를 통째로 가져가려는 거예요.'],
  qr_app: ['"안전 결제 앱"을 깔라는 오류 창', '결제가 안 된다며 앱을 깔게 하면 악성 앱이에요. 깔리는 순간 폰 안의 금융 정보가 넘어갈 수 있어요.'],
  qr_freeze: ['카드 바로 정지', '카드 정보를 넣었다는 걸 알아챈 순간 카드사 앱에서 정지했어요. 그 카드로는 결제가 되지 않았어요.']
});

async function qrSafe(where) {
  clearCap(); say.hidden = true; callOff();
  if (where === 'app') {
    webPage('○○바이크 앱', '<div class="qb"><div class="gnb"><b>○○바이크</b><span>공공자전거</span></div><h2>대여 완료</h2><p class="inv">자전거 번호 SPB-20417 · 1시간 이용권</p><div class="fee"><span>결제 금액</span><b>1,000원</b></div><div class="ft"></div></div>');
    await wait(900);
    await line('', '앱에서 자전거 번호를 넣고 빌렸다. 스티커 이야기는 대여소 고객센터에 남겼다.', 2800, { box: true });
    clearCap(); clue('qr_sticker', true); return sceneResult(0, '스티커 QR을 안 찍었어요');
  }
  if (where === 'url' || where === 'pw') {
    show(h('<div class="scr qst"></div>'));
    await line('', where === 'url' ? '주소를 열지 않고 앱으로 빌렸다. 스티커는 사진을 찍어 신고했다.' : '창을 닫았다. 카드 정보는 넣지 않았다.', 2600, { box: true });
    clearCap(); return sceneResult(0, where === 'url' ? '주소를 보고 멈췄어요' : '카드 정보를 넣기 전에 닫았어요');
  }
  webPage('○○카드 앱', '<div class="qb"><div class="gnb"><b>○○카드</b><span>내 카드</span></div><h2>카드 사용 정지</h2><p class="msg2">○○카드 ●●●● 1208 카드가 정지되었습니다. 정지 이후 승인 요청은 모두 거절됩니다.</p><div class="ft"></div></div>');
  await wait(900);
  await line('', '10분 뒤 "해외 승인 거절" 문자가 두 번 왔다. 카드는 새로 발급받기로 했다.', 2800, { box: true });
  clearCap(); clue('qr_freeze', true); sceneResult(0, '카드 정지로 막았어요');
}

RUN.qr = async function () {
  document.title = '보이스피싱 버티기 — QR 큐싱';
  show(h('<div class="scr nt"><div class="ls"><b>6:40</b><span>12월 11일 목요일</span></div></div>'));
  await line('', '저녁 6시 40분. 퇴근길 공공자전거 대여소 앞이다.', 2400, { box: true }); clearCap();
  try {
    show(h('<div class="scr qst"><div class="pole"><b>○○바이크</b><small>공공자전거 대여소 1207</small>' +
      '<div class="qbox"><div class="qcode"></div><div class="stk"><div class="qcode"></div><p>QR 찍고 바로 대여</p></div></div>' +
      '<div class="cap">앱 설치 없이 QR로 바로 결제<br>1시간 1,000원</div></div></div>'));
    clue('qr_sticker', false);
    var a = await ask(['[스티커 QR 찍기]', '[○○바이크 앱 열고 자전거 번호 넣기]'], 0, true);
    if (a === 1) { clues.pop(); throw new Stop('app'); }
    show(h('<div class="scr qcam"><div class="top">QR 코드 스캔</div><div class="vf"><div class="qcode"></div></div><div class="chip"><b>' + QURL.split('/')[0] + '</b><span>열기</span></div></div>'));
    clue('qr_url', false);
    var b = await ask(['[링크 열기]', '[처음 보는 주소다, 닫기]'], 0, true);
    if (b === 1) { clues.pop(); clue('qr_url', true); throw new Stop('url'); }
    setClock(clock + 1);
    var w = webPage(QURL, '<div class="qb"><div class="gnb"><b>○○바이크 간편 대여</b><span>QR 결제</span></div><h2>1시간 이용권</h2><div class="fee"><span>결제 금액</span><b>1,000원</b></div>' +
      '<label>카드 번호</label><div class="in e" id="q1">카드 번호 16자리</div><label>유효기간 · CVC</label><div class="in e" id="q2">MM/YY · 3자리</div><label>카드 비밀번호 앞 2자리</label><div class="in e" id="q3">●●</div>' +
      '<button class="btn" type="button" id="qp" disabled>결제하고 대여하기</button><div class="ft">결제 후 자전거 잠금이 자동으로 풀립니다.</div></div>');
    clue('qr_cardpw', false);
    var c = await ask(['[저장된 카드 정보 채우기]', '[비밀번호까지 묻다니, 창 닫기]'], 0, true);
    if (c === 1) { clues.pop(); clue('qr_cardpw', true); throw new Stop('pw'); }
    $('#q1', w).textContent = '5432 ●●●● ●●●● 1208'; $('#q2', w).textContent = '08/29 · ●●●'; $('#q3', w).textContent = '●●';
    ['#q1', '#q2', '#q3'].forEach(function (k) { $(k, w).classList.remove('e'); }); $('#qp', w).disabled = false;
    await ask(['[결제하고 대여하기 누르기]'], 0, true, function (fin) { $('#qp', w).onclick = function (e) { e.stopPropagation(); fin(0); }; });
    setClock(clock + 1);
    w = webPage(QURL.replace('r/0412', 'err'), '<div class="qb"><div class="gnb"><b>○○바이크 간편 대여</b><span>QR 결제</span></div><h2>결제 오류</h2>' +
      '<p class="msg2">보안 인증이 필요한 카드입니다. 아래 안전 결제 앱을 설치하면 바로 결제가 완료됩니다.</p><button class="btn" type="button" id="qa">안전 결제 앱 설치</button><div class="ft"></div></div>');
    clue('qr_app', false);
    var d = await ask(['[안전 결제 앱 설치하기]', '[그냥 창 닫고 다른 자전거 빌리기]', '[카드사 앱에서 카드 바로 정지하기]'], 0, true, function (fin) { $('#qa', w).onclick = function (e) { e.stopPropagation(); fin(0); }; });
    if (d === 2) { clues.pop(); throw new Stop('freeze'); }
    var rows = [], lost;
    if (d === 0) {
      var inst = show(h('<div class="scr" style="background:#f2f2f6"></div>'), true);
      await dialog(inst, APKI, '안전 결제', '이 앱을 설치하시겠습니까?', ['취소', '설치']);
      await dialog(inst, APKI, '안전 결제', '앱이 설치되었습니다.', ['완료', '열기']);
      await line('', '앱을 열자 화면이 잠깐 깜빡이고 아무것도 뜨지 않았다. 자전거는 못 빌리고 걸어서 집에 왔다.', 3000, { box: true }); clearCap();
      var nt = show(h('<div class="scr nt"><div class="ls"><b id="lt"></b><span>12월 11일 목요일</span></div><div class="q"></div></div>'));
      var q = $('.q', nt);
      var fd = [[38, '○○카드', '해외 승인 1,198,000원', 'GLOBAL E-STORE · ●●●● 1208', 'bank'], [6, '○○은행', '출금 4,300,000원', '정○○ · 모바일 이체 · 잔액 5,500,000원', 'bank'], [2, '○○은행', '출금 4,200,000원', '한○○ · 모바일 이체 · 잔액 1,300,000원', 'bank']];
      for (var i = 0; i < fd.length; i++) {
        setClock(clock + fd[i][0]); $('#lt', nt).textContent = ((Math.floor(clock / 60) % 12) || 12) + ':' + String(clock % 60).padStart(2, '0');
        q.insertBefore(h('<div><small>' + fd[i][1] + ' · 지금</small><b>' + esc(fd[i][2]) + '</b><p>' + esc(fd[i][3]) + '</p></div>'), q.firstChild);
        play(fd[i][4]); if (navigator.vibrate) navigator.vibrate(120); await wait(1500);
      }
      await line('', '은행 앱 비밀번호도, 인증서도 폰에 그대로 있었다. 깔린 앱이 전부 보고 있었다.', 3000, { box: true }); clearCap();
      rows = [['한○○', hm(clock) + ' · 모바일 이체', '-4,200,000원', '잔액 1,300,000원', 1], ['정○○', hm(clock - 2) + ' · 모바일 이체', '-4,300,000원', '잔액 5,500,000원', 1], ['급여', '12/10 · (주)○○테크', '+3,420,000원', '잔액 9,800,000원', 0]];
      lost = 8500000 + 1198000;
      S.lostBal = '1,300,000원';
      S.lostP = '스티커 QR이 연 가짜 결제 창이 카드 정보를 가져갔고, 깔린 앱이 은행 앱까지 열었어요. 카드값 119만 8천 원도 따로 청구돼요.';
    } else {
      clues.pop(); clue('qr_app', true);
      show(h('<div class="scr qst"></div>'));
      await line('', '다른 자전거를 앱으로 빌려 집에 왔다. 카드 정보를 넣은 건 잊고 있었다.', 2800, { box: true }); clearCap();
      setClock(clock + 95);
      await headsUp('○○카드', '해외 승인 1,198,000원', 'GLOBAL E-STORE · ●●●● 1208');
      setClock(clock + 3);
      await headsUp('○○카드', '해외 승인 680,000원', 'DIGITAL GIFT HK · ●●●● 1208');
      await line('', '그제야 카드를 정지했다. 두 건은 이미 승인된 뒤였다.', 2600, { box: true }); clearCap();
      rows = [['급여', '12/10 · (주)○○테크', '+3,420,000원', '잔액 9,800,000원', 0]];
      lost = 1878000;
      S.lostBal = '9,800,000원';
      S.lostP = '통장은 그대로지만 카드 해외 결제 두 건이 청구됐어요. 가짜 결제 창에 넣은 카드 정보가 바로 쓰였어요.';
    }
    S.lostTx = function () { return rows; };
    var mn = clock - S.t0;
    S.lostShort = Math.floor(lost / 10000).toLocaleString('ko-KR') + '만' + (lost % 10000 ? ' ' + (lost % 10000).toLocaleString('ko-KR') + '원' : ' 원');
    S.lostTitle = S.lostShort + '을 잃었어요';
    S.lostSub = '저녁 6시 40분부터 ' + (mn >= 60 ? Math.floor(mn / 60) + '시간' + (mn % 60 ? ' ' + (mn % 60) + '분' : '') : mn + '분') + ' 동안';
    sceneResult(1);
  } catch (e) {
    if (e instanceof Stop) return qrSafe(e.where);
    if (e instanceof Hangup) return qrSafe('url');
    throw e;
  }
};

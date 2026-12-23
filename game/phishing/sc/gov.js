/* 보이스피싱 버티기 — 정부지원금·환급금 문자 (play.html 헬퍼를 그대로 쓴다) */
(function () {
  var st = document.createElement('style');
  st.textContent = '.gv .gnb b{color:#1f4e8c}.gv .btn{background:#1f4e8c}.gv .btn:disabled{background:#a9b9d1}' +
    '.gv .amt{margin:4px 16px 0;padding:16px;border:1px solid #e3e6ea;text-align:center}.gv .amt small{display:block;font-size:12px;color:#777}.gv .amt b{display:block;font-size:26px;color:#1f4e8c;margin-top:4px;letter-spacing:-.5px}' +
    '.gv .sel{margin:0 16px;height:44px;border:1px solid #ccc;display:flex;align-items:center;justify-content:space-between;padding:0 10px;font-size:15px;background:#fff}' +
    '.gv .tel{margin:10px 16px 0;font-size:12.5px;color:#555}';
  document.head.appendChild(st);
})();

var GSMS = '1661-○○○○', GURL = 'refund-check.top/m/3842', GTEL = '02-6338-○○○○';
var GNB = '<div class="gnb"><b>미수령 환급금 조회 서비스</b><span>통합 환급 안내</span></div>';

SC.gov = { id: 'gov', vo: ['방금 고객님 계좌를 다른 기기에 등록하려는 시도가 있었습니다. 등록은 저희가 막아 두었습니다.', '인터넷뱅킹 비밀번호는 지금 바로 변경해 주셔야 합니다.', '네, 환급 상담센터입니다. 계좌 인증이 어려우시면 상담원이 대신 처리해 드리겠습니다.', '다만 지급 전에 처리 수수료 3만 원과 지급 보증금 50만 원을 먼저 입금해 주셔야 합니다. 환급금과 함께 돌려드립니다.', '○○은행 3021-55-○○○○, 예금주는 환급 대행 담당 최○○입니다.', '입금 확인되었습니다. 그런데 고객님, 환급금이 300만 원 넘게 재산정되었습니다. 소득 확인 보증금 200만 원이 추가로 필요합니다.'], title: '정부지원금·환급금 문자', intro: '실제 피해 사례를 그대로 옮겼어요.<br>올해 연말정산 환급금은 아직 확인해 본 적이 없어요.', t0: 12 * 60 + 20, bal: '7,600,000원', bank: '○○은행 입출금', acct: '110-482-33○○○○',
  safeTx: [['급여', '12/10 · (주)○○물산', '+3,150,000원', '잔액 7,600,000원', 0]],
  lostTx: function () { return []; }, lostTitle: '', lostBal: '', lostSub: '',
  safeSub: '낮 12시 20분, 문자 한 통', lostP: '', safeP: '환급금은 문자 속 링크 말고 홈택스나 손택스 앱에 직접 들어가 조회하면 돼요.',
  shareLost: function () { return '환급금 문자 한 통에 ' + S.lostShort + '을 잃었다. 너는 안 속을 수 있어?'; }, shareSafe: '환급금 사칭 문자, 끝까지 안 속았다. 너는?',
  help: '<b>이미 입력했다면</b> 바로 은행 고객센터에 전화해 지급정지를 요청하고, 인터넷뱅킹 비밀번호를 바꾸세요. 돈을 보냈다면 112에도 신고하세요. 환급금은 홈택스나 손택스 앱에 직접 들어가 조회할 수 있어요.' };

Object.assign(CLUE, {
  gv_sms: ['문자 속 환급금 링크', '환급금이 있다는 문자에 링크가 있으면 먼저 의심해요. 조회는 홈택스나 손택스 앱에 직접 들어가서 해요.'],
  gv_home: ['홈택스에서 직접 조회', '직접 들어간 홈택스에는 미수령 환급금이 없었어요.'],
  gv_bankid: ['환급받는 데 인터넷뱅킹 비밀번호', '환급금을 받는 데 은행 아이디와 비밀번호는 필요 없어요. 입력하는 순간 계좌가 넘어가요.'],
  gv_otp: ['"다른 기기 등록" 인증번호', '인증 문자는 끝까지 읽어요. 환급이 아니라 내 계좌를 다른 폰에 등록하는 번호였어요.'],
  gv_fee: ['돈 받으려면 먼저 수수료', '환급금을 주겠다면서 수수료나 보증금을 먼저 보내라고 하면 사기예요.']
});

async function govSafe(where) {
  clearCap(); say.hidden = true; callOff();
  if (where === 'home') {
    webPage('손택스 앱', '<div class="gv"><div class="gnb"><b>손택스</b><span>국세청</span></div><h2>미수령 환급금 조회</h2><p class="msg2">조회된 미수령 환급금이 없습니다.</p><div class="ft"></div></div>');
    await wait(900);
    await line('', '환급금은 없었다. 그 번호는 차단하고 문자를 지웠다.', 2400, { box: true });
    clearCap(); clue('gv_home', true); return sceneResult(0, '직접 조회했어요');
  }
  if (where === 'close') {
    show(h('<div class="scr nt"><div class="ls"><b>12:23</b><span>12월 11일 목요일</span></div></div>'));
    await line('', '창을 닫았다. 저녁에 홈택스에 들어가 보니 환급금은 없었다.', 2600, { box: true });
    clearCap(); return sceneResult(0, '입력하기 전에 닫았어요');
  }
  if (where === 'otp') {
    callAs('○○은행 고객센터'); callOn();
    await line('○○은행 상담원', '방금 고객님 계좌를 다른 기기에 등록하려는 시도가 있었습니다. 등록은 저희가 막아 두었습니다.', 0);
    await line('○○은행 상담원', '인터넷뱅킹 비밀번호는 지금 바로 변경해 주셔야 합니다.', 0);
    callOff(); clearCap(); return sceneResult(0, '인증 문자를 읽고 멈췄어요');
  }
  await line('', '전화를 끊었다. 홈택스에 직접 들어가 보니 환급금은 없었다.', 2600, { box: true });
  clearCap(); sceneResult(0, '돈부터 내라는 말에 끊었어요');
}

RUN.gov = async function () {
  document.title = '보이스피싱 버티기 — 환급금 문자';
  show(h('<div class="scr nt"><div class="ls"><b>12:20</b><span>12월 11일 목요일</span></div></div>'));
  await line('', '낮 12시 20분. 점심 먹고 자리에 앉자 문자가 온다.', 2400, { box: true }); clearCap();
  var stage = 'early';
  try {
    var txt = '[Web발신] [환급금 안내] 고객님 앞으로 미수령 환급금 384,270원이 확인되었습니다. 금일 신청 마감. 조회 및 신청';
    await headsUp('메시지', GSMS, txt);
    var el = sceneSms(GSMS, [{ d: '12월 11일 (목)' }]); var lst = $('.lst', el);
    addMsg(lst, { html: esc(txt) + '<br><a>https://' + GURL + '</a>', t: tm() });
    clue('gv_sms', false);
    var a = await ask(['[링크 누르기]', '[문자는 두고 손택스 앱에서 직접 조회하기]'], 0, true, function (fin) { $('a', lst).onclick = function (e) { e.stopPropagation(); fin(0); }; });
    if (a === 1) { clues.pop(); clue('gv_sms', true); throw new Stop('home'); }
    setClock(clock + 1);
    var w = webPage(GURL, '<div class="gv">' + GNB + '<h2>환급금 조회 결과</h2><p class="inv">김○○ 님 앞 미수령 환급금</p>' +
      '<div class="amt"><small>지급 예정 금액</small><b>384,270원</b></div>' +
      '<p class="msg2">환급금은 본인 명의 계좌 인증 뒤 즉시 지급됩니다. 오늘 18시가 지나면 신청 기간이 끝나 국고로 귀속됩니다.</p>' +
      '<button class="btn" type="button" id="g1">계좌 인증하고 환급 신청</button><div class="ft"></div></div>');
    await guard(new Promise(function (r) { $('#g1', w).onclick = function (e) { e.stopPropagation(); r(); }; }));
    stage = 'mid';
    w = webPage(GURL.replace('m/3842', 'auth'), '<div class="gv">' + GNB + '<h2>지급 계좌 인증</h2><p class="inv">환급금을 받을 계좌의 인터넷뱅킹으로 본인 인증을 해 주세요.</p>' +
      '<label>은행</label><div class="sel"><span>○○은행</span><span>▾</span></div>' +
      '<label>인터넷뱅킹 아이디</label><div class="in e" id="i1">아이디</div><label>비밀번호</label><div class="in e" id="i2">비밀번호</div>' +
      '<button class="btn" type="button" id="g2" disabled>인증하기</button><p class="tel">인증이 어려우면 환급 상담센터 ' + GTEL + '</p><div class="ft"></div></div>');
    clue('gv_bankid', false);
    var b = await ask(['[저장된 아이디·비밀번호 채우기]', '[입력은 찜찜하다, 상담센터에 전화하기]', '[창 닫기]'], 0, true);
    if (b === 2) { clues.pop(); clue('gv_bankid', true); throw new Stop('close'); }
    if (b === 1) return await govFee();
    $('#i1', w).textContent = 'kim●●●●'; $('#i2', w).textContent = '●●●●●●●●●'; $('#i1', w).classList.remove('e'); $('#i2', w).classList.remove('e'); $('#g2', w).disabled = false;
    await guard(new Promise(function (r) { $('#g2', w).onclick = function (e) { e.stopPropagation(); r(); }; }));
    setClock(clock + 1);
    w = webPage(GURL.replace('m/3842', 'otp'), '<div class="gv">' + GNB + '<h2>휴대폰 인증</h2><p class="inv">문자로 받은 인증번호 6자리를 입력하면 환급이 신청됩니다.</p>' +
      '<div class="otpbox"><span></span><span></span><span></span><span></span><span></span><span></span></div><p class="tmr">남은 시간 2:59</p>' +
      '<button class="btn" type="button" id="g3" disabled>환급 신청</button><div class="ft"></div></div>');
    await wait(1400);
    var otp = '[Web발신] [○○은행] 인증번호 [731904] 다른 기기에서 인터넷뱅킹 등록을 요청했습니다. 본인이 아니면 입력하지 마세요.';
    $('#huB').style.cssText = 'white-space:nowrap;overflow:hidden;text-overflow:ellipsis';
    headsUp('메시지', '○○은행', otp).then(function () {});
    clue('gv_otp', false);
    var c = await ask(['[인증번호 넣기]', '[인증 문자 끝까지 읽기]'], 0, true);
    $('#hu').classList.remove('on'); $('#huB').style.cssText = '';
    if (c === 1) {
      await line('', '"…다른 기기에서 인터넷뱅킹 등록을 요청했습니다."', 2600, { box: true }); clearCap();
      var d = await ask(['[환급받으려면 필요하겠지, 넣기]', '[멈추고 은행에 전화하기]'], 0, true);
      if (d === 1) { clues.pop(); clue('gv_otp', true); throw new Stop('otp'); }
    }
    var bx = w.querySelectorAll('.otpbox span'); '731904'.split('').forEach(function (ch, i) { bx[i].textContent = ch; });
    $('#g3', w).disabled = false;
    await guard(new Promise(function (r) { $('#g3', w).onclick = function (e) { e.stopPropagation(); r(); }; }));
    webPage(GURL.replace('m/3842', 'done'), '<div class="gv">' + GNB + '<h2>환급 신청 완료</h2><p class="msg2">환급금 384,270원은 3영업일 안에 입금됩니다.</p><div class="ft"></div></div>');
    await wait(1800);
    var nt = show(h('<div class="scr nt"><div class="ls"><b id="lt"></b><span>12월 11일 목요일</span></div><div class="q"></div></div>'));
    var q = $('.q', nt);
    var fd = [[9, '○○은행', '다른 기기 등록 완료', '인터넷뱅킹이 새 기기에 등록되었습니다.'], [4, '○○은행', '출금 3,800,000원', '이○○ · 모바일 이체 · 잔액 3,800,000원'], [2, '○○은행', '출금 3,600,000원', '박○○ · 모바일 이체 · 잔액 200,000원']];
    for (var i = 0; i < fd.length; i++) {
      setClock(clock + fd[i][0]); $('#lt', nt).textContent = ((Math.floor(clock / 60) % 12) || 12) + ':' + String(clock % 60).padStart(2, '0');
      q.insertBefore(h('<div><small>' + fd[i][1] + ' · 지금</small><b>' + esc(fd[i][2]) + '</b><p>' + esc(fd[i][3]) + '</p></div>'), q.firstChild);
      play('bank'); if (navigator.vibrate) navigator.vibrate(120); await wait(1500);
    }
    await line('', '환급금은 들어오지 않았다. 그 사이트는 다음 날 열리지 않았다.', 2800, { box: true }); clearCap();
    S.lostTx = function () { return [['박○○', hm(clock) + ' · 모바일 이체', '-3,600,000원', '잔액 200,000원', 1], ['이○○', hm(clock - 2) + ' · 모바일 이체', '-3,800,000원', '잔액 3,800,000원', 1], ['급여', '12/10 · (주)○○물산', '+3,150,000원', '잔액 7,600,000원', 0]]; };
    S.lostBal = '200,000원'; S.lostShort = '740만 원'; S.lostTitle = '740만 원이 빠져나갔어요'; S.lostSub = '낮 12시 20분부터 ' + (clock - S.t0) + '분 동안';
    S.lostP = '입력한 아이디와 비밀번호, 인증번호로 사기범이 내 계좌를 자기 폰에 등록했어요.';
    sceneResult(1);
  } catch (e) {
    if (e instanceof Stop) return govSafe(e.where);
    if (e instanceof Hangup) return again(function () { return govSafe('fee'); });
    throw e;
  }
};

async function govFee() {
  callAs(GTEL); callOn(); setClock(clock + 1);
  await line('환급 상담센터', '네, 환급 상담센터입니다. 계좌 인증이 어려우시면 상담원이 대신 처리해 드리겠습니다.');
  await line('환급 상담센터', '다만 지급 전에 처리 수수료 3만 원과 지급 보증금 50만 원을 먼저 입금해 주셔야 합니다. 환급금과 함께 돌려드립니다.');
  clue('gv_fee', false);
  var a = await ask(['"알겠어요, 어디로 보내면 돼요?"', '"돈을 먼저 내라니 이상한데요" [끊기]'], 10);
  if (a === 1) { clues.pop(); clue('gv_fee', true); throw new Stop('fee'); }
  await line('환급 상담센터', '○○은행 3021-55-○○○○, 예금주는 환급 대행 담당 최○○입니다.');
  clearCap(); setClock(clock + 3);
  await headsUp('○○은행', '출금 530,000원', '최○○ · 잔액 7,070,000원');
  await line('환급 상담센터', '입금 확인되었습니다. 그런데 고객님, 환급금이 300만 원 넘게 재산정되었습니다. 소득 확인 보증금 200만 원이 추가로 필요합니다.');
  var b = await ask(['"…200만 원 보낼게요"', '[멈추고 112에 신고하기]'], 10);
  callOff(); clearCap();
  var lost = 530000, rows = [['최○○', hm(clock) + ' · 모바일 이체', '-530,000원', '잔액 7,070,000원', 1]];
  if (b !== 1) {
    setClock(clock + 4); lost = 2530000;
    await headsUp('○○은행', '출금 2,000,000원', '최○○ · 잔액 5,070,000원');
    rows.unshift(['최○○', hm(clock) + ' · 모바일 이체', '-2,000,000원', '잔액 5,070,000원', 1]);
    await line('', '보증금을 보내자 이번엔 "지급 수수료 80만 원"을 내라는 연락이 왔다.', 2800, { box: true });
  }
  await line('', '환급 상담센터 번호는 그 뒤로 받지 않았다.', 2200, { box: true }); clearCap();
  rows.push(['급여', '12/10 · (주)○○물산', '+3,150,000원', '잔액 7,600,000원', 0]);
  S.lostTx = function () { return rows; };
  S.lostBal = (7600000 - lost).toLocaleString('ko-KR') + '원';
  S.lostShort = (lost / 10000).toLocaleString('ko-KR') + '만 원';
  S.lostTitle = S.lostShort + '을 보냈어요'; S.lostSub = '낮 12시 20분부터 ' + (clock - S.t0) + '분 동안';
  S.lostP = '환급금은 처음부터 없었어요. 수수료와 보증금은 사기범 계좌로 갔어요.';
  sceneResult(1);
}

/* 끊은 뒤 다시 오는 연락(카드 #1071) — '오늘 소멸' 문자로 다시 흔든다 */
AG.gov = {
  sms: { from: GSMS, html: '[Web발신]<br>[국세청] 미수령 환급금 1,287,000원이 오늘 18시에 소멸될 예정입니다. 지금 신청하세요.<br><a>hxxp://' + GURL + '</a>',
    fall: '[링크 누르기]', hold: '[손택스 앱에서 직접 조회하기]' },
  fallLines: ['링크를 눌러 은행 아이디와 비밀번호, 인증번호를 넣었다.', '30분 뒤, 모르는 이름으로 두 번 돈이 빠져나갔다.'],
  lose: function () {
    S.lostTx = function () { return [['박○○', hm(clock) + ' · 모바일 이체', '-3,600,000원', '잔액 200,000원', 1], ['이○○', hm(clock - 2) + ' · 모바일 이체', '-3,800,000원', '잔액 3,800,000원', 1], ['급여', '12/10 · (주)○○물산', '+3,150,000원', '잔액 7,600,000원', 0]]; };
    S.lostBal = '200,000원'; S.lostShort = '740만 원'; S.lostTitle = '740만 원이 빠져나갔어요'; S.lostSub = '낮 12시 20분부터 ' + (clock - S.t0) + '분 동안';
    S.lostP = '끊은 뒤 온 "오늘 소멸" 문자도 같은 일당이었어요. 입력한 아이디와 비밀번호, 인증번호로 사기범이 내 계좌를 자기 폰에 등록했어요.';
    sceneResult(1);
  }
};

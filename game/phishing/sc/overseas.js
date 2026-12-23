/* 보이스피싱 버티기 — 해외결제 승인 문자 (play.html 헬퍼를 그대로 쓴다) */
var OSMS = '070-4127-○○○○', OTEL = '02-3149-○○○○', OPOL = '02-6741-○○○○', OAPP = 'cyber-check.app/kr';

SC.overseas = { id: 'overseas', vo: ['고객님 카드로 승인된 해외 결제 내역은 없습니다. 받으신 문자는 사기 문자로 보입니다.', '경찰은 전화로 앱 설치를 요구하지 않습니다. 그 번호는 사기로 보입니다. 앱은 절대 설치하지 마세요.', '네, 소비자 피해센터입니다. 확인 도와드리겠습니다. 고객님 명의로 해외 쇼핑몰 결제가 승인된 내역이 있습니다.', '명의가 도용된 것으로 보입니다. 경찰 사이버수사팀으로 바로 연결해 드릴까요?', '결제를 취소하시려면 본인 확인이 필요합니다. 카드번호와 유효기간, 뒷면 세 자리를 불러 주셔야 합니다.', '네, 취소 접수되었습니다. 영업일 기준 3일 이내에 처리됩니다.', '사이버수사팀 한○○ 수사관입니다. 고객님 개인정보가 해외 범죄 조직에 넘어간 것으로 확인됩니다. 휴대폰 보안 점검부터 진행하겠습니다.', '문자로 보내 드리는 링크에서 보안 점검 앱을 설치하십시오.', '지금 이동하시는 사이에 계좌에서 돈이 빠져나갈 수 있습니다. 그리고 이 통화를 끊으시면 수사 비협조로 처리됩니다.', '점검 결과 예금이 위험한 상태입니다. 은행 앱을 열어 주시면 안전하게 보호 조치를 해 드리겠습니다.'], title: '해외결제 승인 문자', intro: '실제 피해 사례를 그대로 옮겼어요.<br>해외 사이트에서 결제한 적은 없어요. 전화는 언제든 끊을 수 있어요.', t0: 23 * 60, bal: '12,600,000원', bank: '○○은행 입출금', acct: '352-0917-44○○-○○',
  safeTx: [['적금 이체', '12/10 · 자동이체', '-500,000원', '잔액 12,600,000원', 1]],
  lostTx: function () { return []; }, lostTitle: '', lostBal: '', lostSub: '',
  safeSub: '밤 11시, 문자 한 통', lostP: '', safeP: '결제 문자가 의심되면 문자 속 번호 말고 카드사 앱이나 카드 뒷면 번호로 확인하면 돼요.',
  shareLost: function () { return '해외결제 문자 한 통에 ' + S.lostShort + '을 잃었다. 너는 안 속을 수 있어?'; }, shareSafe: '해외결제 승인 사칭 문자, 끝까지 안 속았다. 너는?',
  help: '<b>앱을 깔았다면</b> 그 폰은 비행기 모드로 바꾸고, 다른 폰으로 은행과 112에 연락하세요. 카드 정보를 불러 줬다면 카드사에 전화해 카드를 바로 정지하세요.' };

Object.assign(CLUE, {
  ov_sms: ['결제한 적 없는 해외결제 문자', '결제 문자가 의심되면 문자 속 번호로 걸지 말고, 카드사 앱이나 카드 뒷면 번호로 결제 내역부터 확인해요.'],
  ov_app: ['카드사 앱에서 결제 내역 확인', '내가 깔아 둔 카드사 앱에는 해외 결제 내역이 없었어요.'],
  ov_back: ['카드 뒷면 번호로 확인', '카드사는 그런 승인 건이 없다고 했어요.'],
  ov_cvc: ['취소하려면 카드 뒷면 세 자리', '결제를 취소하는 데 카드 뒷면 세 자리는 필요 없어요. 불러 주면 그 정보로 바로 결제돼요.'],
  ov_pass: ['"경찰에 연결해 드릴게요"', '카드사 상담원이 경찰로 전화를 돌려주는 건 사기범이 자주 쓰는 순서예요. 기관에는 내가 찾은 번호로 직접 걸어요.'],
  ov_apk: ['"보안 점검 앱"', '경찰은 수사한다며 앱을 깔게 하지 않아요. 원격제어 앱이었어요.'],
  ov_112: ['112에 직접 확인', '내 손으로 112에 걸자 그런 수사관은 없다고 했어요.'],
  ov_off: ['전원을 끄고 다른 폰으로', '원격제어 앱이 깔린 폰은 끄고, 가족 폰으로 은행과 112에 연락했어요.']
});

async function overseasSafe(where) {
  clearCap(); say.hidden = true; callOff();
  if (where === 'app') {
    webPage('○○카드 앱', '<div class="gnb"><b style="color:#173b7a">○○카드</b><span>이용 내역</span></div><h2>12월 이용 내역</h2><p class="msg2">해외 결제 내역이 없어요.</p><div class="ft"></div>');
    await wait(900);
    await line('', '해외 결제는 없었다. 문자 번호는 차단했다.', 2400, { box: true });
    clearCap(); clue('ov_app', true); return sceneResult(0, '카드사 앱으로 확인했어요');
  }
  if (where === 'back') {
    callAs('○○카드 고객센터'); callOn();
    await line('○○카드 상담원', '고객님 카드로 승인된 해외 결제 내역은 없습니다. 받으신 문자는 사기 문자로 보입니다.', 0);
    callOff(); clearCap(); clue('ov_back', true); return sceneResult(0, '카드 뒷면 번호로 확인했어요');
  }
  if (where === '112') {
    callAs('112'); callOn();
    await line('경찰', '경찰은 전화로 앱 설치를 요구하지 않습니다. 그 번호는 사기로 보입니다. 앱은 절대 설치하지 마세요.', 0);
    callOff(); clearCap(); clue('ov_112', true); return sceneResult(0, '112에 직접 물어봤어요');
  }
  show(h('<div class="scr" style="background:#000"></div>'));
  await line('', '폰 전원을 껐다. 가족 폰으로 은행에 전화해 계좌를 막고 112에 신고했다.', 2800, { box: true });
  await line('', '다음 날, 서비스센터에서 폰을 초기화했다.', 2200, { box: true });
  clearCap(); clue('ov_off', true); sceneResult(0, '전원을 끄고 막았어요');
}

RUN.overseas = async function () {
  document.title = '보이스피싱 버티기 — 해외결제 승인 문자';
  S.bank = '○○은행 입출금'; S.acct = '352-0917-44○○-○○'; S.who = '';
  show(h('<div class="scr nt"><div class="ls"><b>11:00</b><span>12월 11일 목요일</span></div></div>'));
  await line('', '밤 11시. 자려고 누웠는데 문자가 온다.', 2200, { box: true }); clearCap();
  var stage = 'early';
  try {
    var txt = '[Web발신] [해외결제] 978,000원 승인 완료. GLOBAL MALL. 본인 결제가 아닐 경우 소비자 피해센터 ' + OTEL + '로 즉시 신고 바랍니다.';
    await headsUp('메시지', OSMS, txt);
    var el = sceneSms(OSMS, [{ d: '12월 11일 (목)' }]);
    addMsg($('.lst', el), { html: esc(txt), t: tm() });
    clue('ov_sms', false);
    var a = await ask(['[문자 속 번호로 전화하기]', '[○○카드 앱에서 결제 내역 보기]'], 0, true);
    if (a === 1) { clues.pop(); clue('ov_sms', true); throw new Stop('app'); }
    callAs(OTEL); callOn(); setClock(clock + 1);
    await line('소비자 피해센터 상담원', '네, 소비자 피해센터입니다. 확인 도와드리겠습니다. 고객님 명의로 해외 쇼핑몰 결제가 승인된 내역이 있습니다.');
    await line('소비자 피해센터 상담원', '명의가 도용된 것으로 보입니다. 경찰 사이버수사팀으로 바로 연결해 드릴까요?');
    var b = await ask(['"네, 연결해 주세요"', '"결제 취소만 해 주세요"', '[끊고 카드 뒷면 번호로 카드사에 걸기]'], 10);
    if (b === 2) { throw new Stop('back'); }
    if (b === 1) {
      await line('소비자 피해센터 상담원', '결제를 취소하시려면 본인 확인이 필요합니다. 카드번호와 유효기간, 뒷면 세 자리를 불러 주셔야 합니다.');
      clue('ov_cvc', false);
      var c = await ask(['[카드번호와 뒷면 세 자리 불러 주기]', '[끊고 카드 뒷면 번호로 카드사에 걸기]'], 10);
      if (c === 1) { clues.pop(); clue('ov_cvc', true); throw new Stop('back'); }
      await line('소비자 피해센터 상담원', '네, 취소 접수되었습니다. 영업일 기준 3일 이내에 처리됩니다.');
      callOff(); clearCap();
      return await overseasCardLost();
    }
    clue('ov_pass', false);
    await line('', '연결음이 울리고, 다른 목소리가 받는다.', 1800, { box: true });
    callOff(); clearCap(); stage = 'mid';
    callAs(OPOL); callOn(); setClock(clock + 2);
    await line('사이버수사팀 한○○ 수사관', '사이버수사팀 한○○ 수사관입니다. 고객님 개인정보가 해외 범죄 조직에 넘어간 것으로 확인됩니다. 휴대폰 보안 점검부터 진행하겠습니다.');
    await line('사이버수사팀 한○○ 수사관', '문자로 보내 드리는 링크에서 보안 점검 앱을 설치하십시오.');
    clearCap();
    await guard(headsUp('메시지', OPOL, '[보안 점검] 사이버수사팀 점검 앱 설치 https://' + OAPP));
    var sm = sceneSms(OPOL, [{ d: '12월 11일 (목)' }, { html: '[보안 점검] 사이버수사팀 점검 앱 설치<br><a>https://' + OAPP + '</a>', t: tm() }]);
    clue('ov_apk', false);
    var d = await ask(['[링크 눌러 설치하기]', '"경찰서에 직접 가서 확인할게요"'], 0, true, function (fin) { $('a', sm).onclick = function (e) { e.stopPropagation(); fin(0); }; });
    if (d === 1) {
      await line('사이버수사팀 한○○ 수사관', '지금 이동하시는 사이에 계좌에서 돈이 빠져나갈 수 있습니다. 그리고 이 통화를 끊으시면 수사 비협조로 처리됩니다.', 0, { box: true });
      var d2 = await ask(['"…앱 설치할게요"', '[끊고 112에 직접 걸기]'], 9, true);
      if (d2 === 1) { clues.pop(); clue('ov_apk', true); throw new Stop('112'); }
    }
    clearCap();
    var inst = show(h('<div class="scr" style="background:#f2f2f6"></div>'), true);
    await guard(dialog(inst, APKI, '보안 점검', '이 앱을 설치하시겠습니까?', ['취소', '설치']));
    await guard(dialog(inst, APKI, '보안 점검', '앱이 설치되었습니다.', ['완료', '열기']));
    stage = 'late';
    callAs(OPOL); setClock(clock + 3);
    await line('사이버수사팀 한○○ 수사관', '점검 결과 예금이 위험한 상태입니다. 은행 앱을 열어 주시면 안전하게 보호 조치를 해 드리겠습니다.');
    var f = await ask(['[은행 앱 열기]', '[전원을 끄고 가족 폰으로 은행과 112에 연락하기]'], 10);
    if (f === 1) throw new Stop('off');
    clearCap();
    await overseasDrain();
  } catch (e) {
    if (e instanceof Stop) return afterStop(function () { return overseasSafe(e.where); }, e.where);
    if (e instanceof Hangup) return again(function () { return overseasSafe(stage === 'late' ? 'off' : stage === 'mid' ? '112' : 'back'); }, stage);
    throw e;
  }
};

async function overseasCardLost() {
  show(h('<div class="scr nt"><div class="ls"><b>11:06</b><span>12월 11일 목요일</span></div></div>'));
  await line('', '취소됐다니 다행이다. 폰을 내려놓고 잠이 들었다.', 2400, { box: true }); clearCap();
  setClock(3 * 60 + 12 + 24 * 60);
  var nt = show(h('<div class="scr nt"><div class="ls"><b id="lt"></b><span>12월 12일 금요일</span></div><div class="q"></div></div>'));
  var q = $('.q', nt);
  var fd = [[0, '해외 승인 1,450,000원', 'ELEC STORE · 일시불'], [3, '해외 승인 980,000원', 'ELEC STORE · 일시불'], [4, '해외 승인 470,000원', 'GAME CREDIT · 일시불']];
  for (var i = 0; i < fd.length; i++) {
    setClock(clock + fd[i][0]); $('#lt', nt).textContent = ((Math.floor(clock / 60) % 12) || 12) + ':' + String(clock % 60).padStart(2, '0');
    q.insertBefore(h('<div><small>○○카드 · 지금</small><b>' + fd[i][1] + '</b><p>' + fd[i][2] + '</p></div>'), q.firstChild);
    play('bank'); if (navigator.vibrate) navigator.vibrate(120); await wait(1500);
  }
  await line('', '새벽 3시. 이번엔 진짜 해외 결제였다. 불러 준 카드 정보로 결제됐다.', 3000, { box: true }); clearCap();
  S.bank = '○○카드 이용 내역'; S.acct = '○○카드 ●●●● 3307'; S.who = '내 카드';
  S.lostTx = function () { return [['GAME CREDIT', '03:19 · 해외 일시불', '-470,000원', '승인', 1], ['ELEC STORE', '03:15 · 해외 일시불', '-980,000원', '승인', 1], ['ELEC STORE', '03:12 · 해외 일시불', '-1,450,000원', '승인', 1]]; };
  S.lostBal = '이번 달 2,900,000원'; S.lostShort = '290만 원'; S.lostTitle = '290만 원이 결제됐어요';
  S.lostSub = '밤 11시부터 새벽 3시 19분까지';
  S.lostP = '처음 문자의 해외결제는 가짜였어요. 결제를 취소해 준다며 받아 간 카드 정보로 진짜 결제를 했어요.';
  sceneResult(1);
}

async function overseasDrain() {
  dev.classList.add('glitch'); await wait(700); dev.classList.remove('glitch');
  var el = show(h('<div class="scr bank"><div class="hd">○○은행</div><div class="bd"><small>입출금 통장</small><div class="bal" id="bal">12,600,000원</div>' +
    '<div class="f"><small>받는 분</small><div id="to"></div></div><div class="f"><small>보낼 금액</small><div id="amt"></div></div><div class="go" id="gob">보내기</div></div>' +
    '<span class="tap" style="left:180px;top:420px"></span><div class="rc"><b>손대지 않았는데 화면이 움직여요</b><span>방금 깐 앱이 화면을 넘겨받았어요</span></div></div>'), true);
  var tap = $('.tap', el);
  async function typeTo(id, s) { var e = $('#' + id, el); for (var i = 1; i <= s.length; i++) { e.textContent = s.slice(0, i); await wait(90); } }
  var t1 = clock;
  tap.style.top = '250px'; await wait(600); await typeTo('to', '정○○ ○○은행 1102-77');
  tap.style.top = '318px'; await wait(500); await typeTo('amt', '5,000,000원');
  tap.style.top = '388px'; await wait(600); $('#gob', el).classList.add('blink'); await wait(800);
  $('#bal', el).textContent = '7,600,000원'; setClock(clock + 2);
  $('#to', el).textContent = ''; $('#amt', el).textContent = '';
  await typeTo('to', '오○○ ○○은행 3310-08'); await typeTo('amt', '7,000,000원');
  $('#gob', el).classList.add('blink'); await wait(900);
  $('#bal', el).textContent = '600,000원'; setClock(clock + 3);
  await wait(800); callOff();
  await line('', '통화가 끊겼다. 다시 걸어도 받지 않는다.', 2400, { box: true }); clearCap();
  var c = clock;
  S.lostTx = function () { return [['오○○', hm(c) + ' · 모바일 이체', '-7,000,000원', '잔액 600,000원', 1], ['정○○', hm(c - 3) + ' · 모바일 이체', '-5,000,000원', '잔액 7,600,000원', 1], ['적금 이체', '12/10 · 자동이체', '-500,000원', '잔액 12,600,000원', 1]]; };
  S.lostBal = '600,000원'; S.lostShort = '1,200만 원'; S.lostTitle = '1,200만 원이 빠져나갔어요';
  S.lostSub = '밤 11시부터 ' + (clock - S.t0) + '분 동안';
  S.lostP = '"보안 점검 앱"은 원격제어 앱이었어요. 은행 앱을 열자 사기범이 대신 이체했어요.';
  sceneResult(1);
}

/* 끊은 뒤 다시 오는 연락(카드 #1071) — 같은 '해외결제' 문자가 번호를 바꿔 다시 온다 */
AG.overseas = {
  sms: { from: '070-4127-○○○○', html: '[국외발신]<br>해외결제 1,298,000원 승인 진행 중. 본인 결제가 아니면 소비자 피해센터 02-3149-○○○○로 신고 바랍니다.',
    fall: '[문자 속 번호로 전화하기]', hold: '[내 카드 뒷면 번호로 직접 걸기]' },
  fallLines: ['문자 속 번호로 걸자 "명의가 도용됐다"며 경찰을 연결해 줬다.', '"보안 점검 앱"을 깔고 은행 앱을 열었다.'],
  lose: async function () { await overseasDrain(); },
  late: { when: ['late', 'off', '112'],
    call: { num: OPOL, loc: '서울', who: '사이버수사팀 한○○ 수사관', lines: ['사이버수사팀 한○○ 수사관입니다. 통화가 끊겼네요.', '보안 점검을 끝내지 않으면 계좌가 범죄에 계속 쓰입니다. 앱 설치만 마치시면 됩니다.'],
      fall: '"…앱 설치할게요"', hold: '[끊고 112에 직접 걸기]' },
    fallLines: ['다시 시키는 대로 "보안 점검 앱"을 깔고 은행 앱을 열었다.'],
    lose: async function () { await overseasDrain(); } }
};

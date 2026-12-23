/* 등기 우편 사칭 — play.html 헬퍼를 그대로 쓴다 */
SC.mail = { id: 'mail', vo: ["경찰은 수사를 이유로 돈을 옮기라고 하지 않습니다. 그 전화는 보이스피싱입니다. 보낸 돈이 있으면 바로 은행에 지급정지를 요청하세요.", "고객님 앞으로 조회되는 등기나 카드는 없습니다. 우체국은 ARS 전화로 반송을 안내하지 않습니다.", "○○우체국입니다. 고객님 앞으로 온 등기 우편물이 두 차례 배달되지 못해 금일 반송될 예정입니다. 상담원 연결은 0번을 눌러 주십시오.", "네, 등기 안내 센터입니다. 본인 확인 도와드리겠습니다. 성함과 생년월일 말씀해 주시겠어요?", "확인되었습니다. ○○지방법원 특별송달 한 통과 ○○카드 한 장이 함께 와 있습니다. 카드는 직접 신청하신 게 맞으십니까?", "그러면 명의도용으로 보입니다. 법원 서류도 같은 건일 수 있습니다. 사이버수사대로 바로 연결해 드리겠습니다.", "사이버수사대 최○○ 경위입니다. 고객님 명의로 개설된 통장이 사기 조직의 대포통장으로 사용되었습니다. 공범인지 피해자인지 확인이 필요합니다.", "현재 계좌에 있는 돈이 범죄 자금과 섞였는지 대조해야 합니다. 확인이 끝날 때까지 국가 보호 계좌로 옮겨 두시면 바로 돌려드립니다.", "확인 결과 나머지 1,800만 원도 섞여 있습니다. 오늘 안에 옮기지 않으면 계좌가 동결됩니다. 수사 기밀이니 가족에게도 말씀하시면 안 됩니다."], title: '등기 우편 사칭 전화', intro: '실제 피해 사례를 그대로 옮겼어요.<br>요즘 받을 등기는 따로 없어요. 전화는 언제든 끊을 수 있어요.', t0: 11 * 60, bal: '28,000,000원', bank: '○○은행 입출금', acct: '352-0471-88○○○○',
  safeTx: [['정기예금 해지', '12/08 · ○○은행', '+20,000,000원', '잔액 28,000,000원', 0]],
  lostTx: function () { return []; }, lostTitle: '', lostBal: '', lostSub: '',
  safeSub: '오전 11시, 전화 한 통', lostP: '\'국가 보호 계좌\'는 사기범 계좌였어요. 등기도, 카드도 처음부터 없었어요.', safeP: '등기는 문 앞 안내문이나 우체국 앱에서 직접 조회하면 돼요.',
  shareLost: function () { return '등기 반송 전화 한 통에 ' + S.lostShort + '을 보냈다. 너는 버틸 수 있어?'; }, shareSafe: '등기 우편 사칭 전화, 끝까지 안 속았다. 너는?',
  help: '<b>이미 보냈다면</b> 바로 112나 돈을 보낸 은행에 전화해 지급정지를 요청하세요. 등기가 왔는지는 우편고객센터(1588-1300)나 우체국 앱에서 직접 확인할 수 있어요.' };
Object.assign(CLUE, {
  ars: ['ARS로 온 등기 반송 안내', '우체국은 ARS 전화로 등기 도착이나 반송을 알리지 않아요. 등기는 문 앞 안내문이나 우체국 앱으로 확인해요.'],
  mailcard: ['등기 속 "신청 안 한 카드"', '없는 카드와 법원 서류를 꺼내 겁부터 줘요. 상담원이 이어 주는 경찰도 같은 일당이에요.'],
  handoff: ['전화로 넘겨받은 "수사관"', '진짜 경찰은 다른 곳 상담원을 거쳐 전화를 넘겨받지 않아요. 끊고 112에 직접 걸면 돼요.'],
  protect: ['"국가 보호 계좌"', '경찰·검찰·금감원은 어떤 이유로도 돈을 옮기라고 하지 않아요. 옮기라는 말이 나오면 사기예요.'],
  postapp: ['우체국 앱에서 직접 조회', '우체국 앱 등기 조회에는 내 앞으로 온 등기가 없었어요.'],
  post1300: ['우편고객센터에 직접 확인', '1588-1300에 걸자 등기도 카드도 없다고 했어요.'],
  call112m: ['112에 직접 확인', '112에 직접 걸자 경찰은 돈을 옮기라고 하지 않는다고 했어요.']
});
async function mailSend(amt, before, after) {
  var bk = show(h('<div class="scr bank"><div class="hd">○○은행</div><div class="bd"><small>입출금 통장</small><div class="bal">' + before + '</div>' +
    '<div class="f"><small>받는 분</small><div>국가보호(최○○) ○○은행 1005-88-○○○○</div></div><div class="f"><small>보낼 금액</small><div>' + amt + '</div></div><div class="go" id="gob">보내기</div></div></div>'), true);
  await ask(['[보내기 누르기]'], 0, true, function (fin) { $('#gob', bk).onclick = function (e) { e.stopPropagation(); fin(0); }; });
  $('.bal', bk).textContent = after; setClock(clock + 1);
  await wait(700);
}
function mailLost(sent) {
  var rows = [];
  if (sent > 10000000) rows.push(['국가보호(최○○)', hm(clock - 1) + ' · 모바일 이체', '-18,000,000원', '잔액 0원', 1]);
  rows.push(['국가보호(최○○)', hm(clock - 4) + ' · 모바일 이체', '-10,000,000원', '잔액 18,000,000원', 1], ['정기예금 해지', '12/08 · ○○은행', '+20,000,000원', '잔액 28,000,000원', 0]);
  S.lostTx = function () { return rows; };
  S.lostBal = (28000000 - sent).toLocaleString('ko-KR') + '원';
  S.lostShort = (sent / 10000).toLocaleString('ko-KR') + '만 원';
  S.lostTitle = S.lostShort + '을 보냈어요';
  S.lostSub = '오전 11시부터 ' + (clock - S.t0) + '분 동안';
  sceneResult(1);
}
async function mailSafe(where) {
  clearCap(); say.hidden = true; callOff();
  if (where === 'app') {
    webPage('우체국 앱 · 등기 조회', '<div class="gnb"><b style="color:#d6262b">우체국</b><span>우편 조회</span></div><h2>등기 우편물 조회</h2><p class="msg2">조회되는 등기 우편물이 없습니다.</p><div class="ft"></div>');
    await wait(900);
    await line('', '받을 등기는 없었다. 그 번호는 차단했다.', 2200, { box: true });
    clearCap(); clue('postapp', true); return sceneResult(0, '우체국 앱에서 조회했어요');
  }
  if (where === 'police') {
    callAs('112'); callOn();
    await line('경찰', '경찰은 수사를 이유로 돈을 옮기라고 하지 않습니다. 그 전화는 보이스피싱입니다. 보낸 돈이 있으면 바로 은행에 지급정지를 요청하세요.', 0);
    callOff(); clearCap(); clue('call112m', true); return sceneResult(0, '112에 직접 걸었어요');
  }
  callAs('1588-1300'); callOn();
  await line('우편고객센터 상담원', '고객님 앞으로 조회되는 등기나 카드는 없습니다. 우체국은 ARS 전화로 반송을 안내하지 않습니다.', 0);
  callOff(); clearCap(); clue('post1300', true);
  sceneResult(0, '우편고객센터에 직접 확인했어요');
}
RUN.mail = async function () {
  document.title = '보이스피싱 버티기 — 등기 우편 사칭 전화';
  show(h('<div class="scr" style="background:#121417"></div>'));
  await line('', '오전 11시. 재택근무 중. 모르는 02 번호로 전화가 온다.', 2400, { box: true }); clearCap();
  var stage = 'early', sent = 0;
  try {
    var a = await sceneIncoming('02-3149-○○○○', '서울');
    if (a === 'decline') { await line('', '바로 다시 울린다.', 1600, { box: true }); clearCap(); await sceneIncoming('02-3149-○○○○', '서울'); }
    callAs('02-3149-○○○○'); callOn();
    await line('자동 안내', '○○우체국입니다. 고객님 앞으로 온 등기 우편물이 두 차례 배달되지 못해 금일 반송될 예정입니다. 상담원 연결은 0번을 눌러 주십시오.');
    clue('ars', false);
    var b = await ask(['[0번 누르기]', '[끊고 우체국 앱에서 등기 조회하기]'], 9);
    if (b === 1) { clues.pop(); clue('ars', true); throw new Stop('app'); }
    stage = 'mid'; setClock(clock + 1);
    await line('등기 안내 센터 상담원', '네, 등기 안내 센터입니다. 본인 확인 도와드리겠습니다. 성함과 생년월일 말씀해 주시겠어요?');
    await line('', '이름과 생년월일을 말했다.', 1600, { box: true }); clearCap();
    await line('등기 안내 센터 상담원', '확인되었습니다. ○○지방법원 특별송달 한 통과 ○○카드 한 장이 함께 와 있습니다. 카드는 직접 신청하신 게 맞으십니까?');
    clue('mailcard', false);
    var c = await ask(['"카드요? 신청한 적 없는데요"', '[끊고 우편고객센터 1588-1300에 직접 걸기]'], 9);
    if (c === 1) { clues.pop(); clue('mailcard', true); throw new Stop('mid'); }
    await line('등기 안내 센터 상담원', '그러면 명의도용으로 보입니다. 법원 서류도 같은 건일 수 있습니다. 사이버수사대로 바로 연결해 드리겠습니다.');
    setClock(clock + 2); callAs('02-3149-○○○○');
    await line('○○경찰청 사이버수사대 최○○ 경위', '사이버수사대 최○○ 경위입니다. 고객님 명의로 개설된 통장이 사기 조직의 대포통장으로 사용되었습니다. 공범인지 피해자인지 확인이 필요합니다.');
    await line('○○경찰청 사이버수사대 최○○ 경위', '현재 계좌에 있는 돈이 범죄 자금과 섞였는지 대조해야 합니다. 확인이 끝날 때까지 국가 보호 계좌로 옮겨 두시면 바로 돌려드립니다.');
    clue('handoff', false); clue('protect', false);
    var d = await ask(['"알겠어요, 우선 1,000만 원부터 옮길게요"', '[끊고 112에 직접 걸기]'], 10);
    if (d === 1) { clues.pop(); clues.pop(); clue('handoff', true); clue('protect', true); throw new Stop('police'); }
    stage = 'late';
    await mailSend('10,000,000원', '28,000,000원', '18,000,000원'); sent = 10000000;
    await line('○○경찰청 사이버수사대 최○○ 경위', '확인 결과 나머지 1,800만 원도 섞여 있습니다. 오늘 안에 옮기지 않으면 계좌가 동결됩니다. 수사 기밀이니 가족에게도 말씀하시면 안 됩니다.');
    var e = await ask(['"…네, 나머지도 옮길게요"', '[끊고 112에 걸기]'], 10);
    if (e === 0) { await mailSend('18,000,000원', '18,000,000원', '0원'); sent = 28000000; }
    callOff(); clearCap();
    await line('', e === 0 ? '"확인 끝나면 연락드릴게요." 연락은 오지 않았다.' : '112는 바로 은행에 지급정지를 요청하라고 했다. 이미 보낸 돈이 남아 있을지는 기다려 봐야 한다.', 3000, { box: true });
    clearCap();
    mailLost(sent);
  } catch (err) {
    if (err instanceof Stop) return afterStop(function () { return mailSafe(err.where); }, err.where);
    if (err instanceof Hangup && sent) { callOff(); return mailLost(sent); }
    if (err instanceof Hangup) return again(function () { return mailSafe(stage === 'early' ? 'app' : stage === 'mid' ? 'mid' : 'police'); }, stage);
    throw err;
  }
};

/* 끊은 뒤 다시 오는 연락(카드 #1071) — 같은 ARS 안내가 다른 번호로 다시 온다 */
AG.mail = {
  call: { num: '02-2179-○○○○', loc: '서울', who: '자동 안내', lines: ['○○우체국입니다. 고객님 앞으로 온 등기 우편물이 오늘 반송될 예정입니다. 상담원 연결은 0번을 눌러 주십시오.'],
    fall: '[0번 누르기]', hold: '[끊고 우체국 앱에서 등기 조회하기]' },
  fallLines: ['0번을 누르자 상담원이 "카드가 도용됐다"며 경찰을 연결해 줬다.', '"국가 보호 계좌"로 1,000만 원을 옮겼다.'],
  lostP: '번호만 바꿔 다시 온 반송 안내도 같은 일당이었어요. 우체국은 ARS 전화로 반송을 안내하지 않아요.',
  lose: async function () { await mailSend('10,000,000원', '28,000,000원', '18,000,000원'); mailLost(10000000); },
  late: { when: ['late', 'police'],
    call: { num: '02-3149-○○○○', loc: '서울', who: '○○경찰청 사이버수사대 최○○ 경위', lines: ['최○○ 경위입니다. 통화가 끊겨서 다시 드렸습니다.', '지금 돈을 옮기지 않으시면 계좌가 범죄에 그대로 쓰입니다. 국가 보호 계좌로 옮기는 것까지만 하시면 됩니다.'],
      fall: '"네… 옮길게요"', hold: '[끊고 112에 직접 걸기]' },
    fallLines: ['다시 시키는 대로 "국가 보호 계좌"로 1,000만 원을 옮겼다.'],
    lostP: '다시 걸려 온 "경찰"도 같은 일당이었어요. 경찰은 수사를 이유로 돈을 옮기라고 하지 않아요.',
    lose: async function () { await mailSend('10,000,000원', '28,000,000원', '18,000,000원'); mailLost(10000000); } }
};

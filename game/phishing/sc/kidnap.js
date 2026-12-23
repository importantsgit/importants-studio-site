/* 보이스피싱 버티기 — 가족 납치·사고 협박 전화 */
(function () {
var KNUM = '010-5528-○○○○';
SC.kidnap = { id: 'kidnap', vo: ["엄마? 나 도서관이야. 왜, 무슨 일 있어?", "서연이 엄마 맞지? 딸 지금 우리랑 같이 있어.", "딸이 사고 쳤어. 합의금 필요해. 경찰 부르면 딸 다시 못 본다. 전화 끊지 마.", "3,000만 원. 지금 당장 보내. 끊으면 끝이야.", "…좋아. 1,000만 원 지금 당장. 늦으면 알아서 해."], title: '가족 납치 협박 전화', intro: '실제 피해 사례를 그대로 옮겼어요.<br>대학생 딸 서연이는 오늘 학교에 갔어요. 전화는 언제든 끊을 수 있어요.', t0: 15 * 60 + 20, bal: '41,500,000원', bank: '○○은행 입출금', acct: '1002-204-51○○○○',
  safeTx: [['정기예금 해지', '12/08 · ○○은행', '+30,000,000원', '잔액 41,500,000원', 0]],
  lostTx: function () { return []; }, lostTitle: '', lostBal: '', lostSub: '',
  safeSub: '오후 3시 20분, 전화 한 통', lostP: '서연이는 처음부터 학교 도서관에 있었어요. 수화기 너머 목소리는 서연이가 아니었어요.', safeP: '전화를 끊지 못하게 하면 옆 사람에게 112 신고를 부탁하고, 가족이 무사한지 다른 사람을 통해 확인하면 돼요.',
  shareLost: function (m) { return '"딸을 데리고 있다"는 전화 한 통에 ' + m + '분 만에 ' + S.lostShort + '을 보냈다. 너는 버틸 수 있어?'; }, shareSafe: '가족 납치 협박 전화, 끝까지 안 속았다. 너는?',
  help: '<b>이런 전화를 받으면</b> 옆 사람에게 112 신고를 부탁하거나, 통화하면서 문자로 112에 신고하세요. 이미 보냈다면 112나 돈을 보낸 은행에 바로 지급정지를 요청하세요.' };

Object.assign(CLUE, {
  dontcut: ['"전화 끊지 마"', '끊지 못하게 붙잡아 두는 건 가족에게 확인할 틈을 주지 않으려는 거예요.'],
  voice: ['수화기 너머 울음소리', '울음소리만으로는 누구인지 알 수 없어요. SNS에 올린 사진과 목소리로 가족을 흉내 내는 수법도 있어요.'],
  transfer2: ['합의금을 모르는 사람 계좌로', '진짜 사고라도 합의금을 처음 보는 사람 계좌로 바로 보내라는 일은 없어요.'],
  help112: ['옆 사람에게 112 신고 부탁', '범인이 전화를 못 끊게 하면 주변 사람에게 112 신고를 부탁하라는 게 경찰 안내예요.'],
  calldtr: ['끊고 딸에게 직접 전화', '끊고 서연이에게 걸자 도서관이라며 바로 받았어요.'],
  textfr: ['통화하면서 문자로 확인', '통화를 이어 가면서 서연이 친구에게 문자를 보내 서연이가 무사한 걸 확인했어요.']
});

async function kdSafe(where) {
  clearCap(); say.hidden = true; callOff();
  if (where === 'police') {
    await line('', '옆자리 동료가 메모를 보고 바로 112에 걸었다. 그사이 상대는 계속 돈 이야기만 했다.', 3000, { box: true });
    await line('', '7분 뒤', 1300, { box: true }); setClock(clock + 7); clearCap();
    await headsUp('메시지', '112', '경찰입니다. 따님은 학교에서 무사히 확인했습니다. 그 전화는 끊으셔도 됩니다.');
    clue('help112', true); return sceneResult(0, '옆 사람에게 112를 부탁했어요');
  }
  if (where === 'text') {
    var sm = sceneSms('서연이 친구 유진', [{ d: '12월 11일 (목)' }, { me: 1, html: '유진아, 혹시 서연이 지금 같이 있니?', t: tm() }]);
    await them($('.lst', sm), '네! 저희 지금 도서관에서 같이 과제 하고 있어요', 1600);
    await wait(900);
    clue('textfr', true); return sceneResult(0, '문자로 딸이 무사한 걸 확인했어요');
  }
  callAs('서연'); callOn();
  await line('서연', '엄마? 나 도서관이야. 왜, 무슨 일 있어?', 0);
  callOff(); clearCap(); clue('calldtr', true);
  sceneResult(0, '끊고 딸에게 걸었어요');
}

RUN.kidnap = async function () {
  document.title = '보이스피싱 버티기 — 가족 납치 협박 전화';
  show(h('<div class="scr" style="background:#121417"></div>'));
  await line('', '오후 3시 20분. 회사에서 일하는 중에 모르는 번호로 전화가 온다.', 2400, { box: true }); clearCap();
  var stage = 'early';
  try {
    var a0 = await sceneIncoming(KNUM, '휴대전화');
    if (a0 === 'decline') {
      await line('', '바로 다시 울린다.', 1600, { box: true }); clearCap();
      await sceneIncoming(KNUM, '휴대전화');
    }
    callAs(KNUM); callOn();
    await line('모르는 남자', '서연이 엄마 맞지? 딸 지금 우리랑 같이 있어.');
    await line('', '수화기 너머로 누군가 "엄마…" 하고 우는 소리가 짧게 들린다.', 2600, { box: true });
    await line('모르는 남자', '딸이 사고 쳤어. 합의금 필요해. 경찰 부르면 딸 다시 못 본다. 전화 끊지 마.');
    clue('voice', false); clue('dontcut', false);
    var a = await ask(['"얼마면 돼요? 딸 좀 바꿔 주세요"', '[통화는 그대로 두고 옆자리 동료에게 "112 신고해 줘" 메모 보여 주기]', '[끊고 딸에게 전화 걸기]'], 10);
    if (a === 1) { clues.pop(); clue('dontcut', true); throw new Stop('police'); }
    if (a === 2) { clues.pop(); clue('dontcut', true); throw new Stop('daughter'); }
    stage = 'mid';
    await line('모르는 남자', '3,000만 원. 지금 당장 보내. 끊으면 끝이야.');
    clue('transfer2', false);
    var b = await ask(['[3,000만 원 보내기]', '"그렇게는 없어요, 1,000만 원은 돼요"', '[통화는 그대로 두고 서연이 친구에게 문자 보내기]'], 10);
    if (b === 2) { clues.pop(); clue('transfer2', true); throw new Stop('text'); }
    var amt = 30000000;
    if (b === 1) {
      await line('모르는 남자', '…좋아. 1,000만 원 지금 당장. 늦으면 알아서 해.');
      amt = 10000000;
    }
    clearCap(); setClock(clock + 4);
    var after = (41500000 - amt).toLocaleString('ko-KR') + '원';
    var bk = show(h('<div class="scr bank"><div class="hd">○○은행</div><div class="bd"><small>입출금 통장</small><div class="bal">41,500,000원</div>' +
      '<div class="f"><small>받는 분</small><div>이○○ ○○은행 3021-55-○○○○</div></div><div class="f"><small>보낼 금액</small><div>' + amt.toLocaleString('ko-KR') + '원</div></div><div class="go" id="gob">보내기</div></div></div>'), true);
    await ask(['[보내기 누르기]'], 0, true, function (fin) { $('#gob', bk).onclick = function (e) { e.stopPropagation(); fin(0); }; });
    $('.bal', bk).textContent = after; setClock(clock + 1);
    await wait(900); callOff();
    await line('', '돈이 나가자 전화가 끊겼다. 떨리는 손으로 서연이에게 걸었다. "엄마? 나 도서관인데?"', 3600, { box: true });
    clearCap();
    var tm0 = hm(clock - 1);
    S.lostTx = function () { return [['이○○', tm0 + ' · 모바일 이체', '-' + amt.toLocaleString('ko-KR') + '원', '잔액 ' + after, 1], ['정기예금 해지', '12/08 · ○○은행', '+30,000,000원', '잔액 41,500,000원', 0]]; };
    S.lostBal = after;
    S.lostShort = (amt / 10000).toLocaleString('ko-KR') + '만 원';
    S.lostTitle = S.lostShort + '을 보냈어요';
    S.lostSub = '오후 3시 20분부터 ' + (clock - S.t0) + '분 동안';
    sceneResult(1);
  } catch (e) {
    if (e instanceof Stop) return afterStop(function () { return kdSafe(e.where); });
    if (e instanceof Hangup) { while (clues.length && clues[clues.length - 1].id !== 'voice') clues.pop(); if (!clues.length) clue('voice', false); clue('dontcut', true); return again(function () { return kdSafe('daughter'); }); }
    throw e;
  }
};
/* 끊은 뒤 다시 오는 연락(카드 #1071) — 협박범은 끊으면 바로 다시 건다 */
AG.kidnap = {
  gap: '끊자마자', min: 0,
  call: { num: KNUM, who: '모르는 남자', lines: ['끊어? 한 번만 더 끊으면 딸 다시 못 본다.', '지금 바로 1,000만 원 보내. 계좌는 문자로 보냈다.'],
    fall: '"보낼게요, 애는 건드리지 마세요"', hold: '[끊고 서연이에게 전화하기]' },
  declined: '받지 않고 바로 서연이 번호를 눌렀다.',
  fallLines: ['시키는 대로 1,000만 원을 보냈다.', '돈이 나가자 전화가 끊겼다. 서연이에게 걸었다. "엄마? 나 도서관인데?"'],
  lose: function () {
    var amt = 10000000, after = (41500000 - amt).toLocaleString('ko-KR') + '원', tm0 = hm(clock - 1);
    S.lostTx = function () { return [['이○○', tm0 + ' · 모바일 이체', '-10,000,000원', '잔액 ' + after, 1], ['정기예금 해지', '12/08 · ○○은행', '+30,000,000원', '잔액 41,500,000원', 0]]; };
    S.lostBal = after; S.lostShort = '1,000만 원'; S.lostTitle = '1,000만 원을 보냈어요';
    S.lostSub = '오후 3시 20분부터 ' + (clock - S.t0) + '분 동안';
    sceneResult(1);
  }
};
})();

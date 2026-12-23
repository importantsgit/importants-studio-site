/* 보이스피싱 버티기 — 지인 사칭 급전 */
(function () {
SC.friend = { id: 'friend', vo: ['뭐? 나 지금 회사인데. 폰 멀쩡해. 그거 나 아니야!', '뭐? 나 폰 멀쩡한데? 나 그런 거 보낸 적 없어!'], title: '지인 사칭 급전', intro: '실제 피해 사례를 그대로 옮겼어요.<br>지수는 대학 동기예요. 지난달에 홍대에서 만났어요.', t0: 13 * 60 + 10, bal: '4,120,000원', bank: '○○은행 입출금', acct: '3333-12-447○○○○',
  safeTx: [['관리비', '12/10 · 자동이체', '-184,000원', '잔액 4,120,000원', 0]],
  lostTx: function () { return []; }, lostTitle: '', lostBal: '', lostSub: '',
  safeSub: '오후 1시 10분, 메시지 하나', lostP: '지수 계정은 해킹당한 거였어요. 지수는 그 시간에 회사에서 일하고 있었어요.', safeP: '메신저로 돈 이야기가 나오면 저장된 번호로 직접 전화해서 확인하면 돼요.',
  shareLost: function (m) { return '친구 메신저 한 줄에 ' + m + '분 만에 ' + S.lostShort + '을 보냈다. 너는 안 속을 수 있어?'; }, shareSafe: '친구 사칭 메신저, 끝까지 안 속았다. 너는?',
  help: '<b>이미 보냈다면</b> 돈을 보낸 은행이나 금융감독원 1332에 바로 전화해 지급정지를 요청하세요. 친구에게도 알려 계정 비밀번호를 바꾸게 하세요.' };

Object.assign(CLUE, {
  brokenph: ['"폰이 고장 나서 통화가 안 돼"', '휴대폰 고장이나 분실을 핑계로 통화를 피하면 메신저 피싱을 먼저 의심해요.'],
  otheracct: ['친구가 아닌 다른 사람 계좌', '친구 본인이 아닌 다른 사람 계좌로 보내 달라면 일단 멈춰요.'],
  callfr: ['저장된 번호로 전화', '지수에게 직접 전화하자 그런 부탁을 한 적이 없다고 했어요.'],
  quiz: ['둘만 아는 걸 물어보기', '지난달 만난 곳을 틀리게 말했어요. 말투만 보고는 누군지 알 수 없어요.'],
  more2: ['"조금만 더 되나"', '한 번 보내면 금액을 늘려서 다시 부탁해요. 이때라도 전화로 확인하면 멈출 수 있어요.']
});

async function frSafe(where) {
  clearCap(); say.hidden = true;
  if (where === 'quiz') {
    await line('', '지난달엔 홍대에서 만났다. 대화를 멈추고 지수에게 전화했다.', 2600, { box: true }); clearCap();
  }
  callAs('지수'); callOn();
  await line('지수', '뭐? 나 지금 회사인데. 폰 멀쩡해. 그거 나 아니야!', 0);
  callOff(); clearCap();
  if (where === 'quiz') { clue('quiz', true); return sceneResult(0, '둘만 아는 걸 물어봤어요'); }
  clue('callfr', true);
  sceneResult(0, '전화로 확인했어요');
}

function frSend(amt, before, after) {
  var bk = show(h('<div class="scr bank"><div class="hd">○○은행</div><div class="bd"><small>입출금 통장</small><div class="bal">' + before + '</div>' +
    '<div class="f"><small>받는 분</small><div>김○○ ○○은행 110-3382-○○○○</div></div><div class="f"><small>보낼 금액</small><div>' + amt + '</div></div><div class="go" id="gob">보내기</div></div></div>'), true);
  return ask(['[보내기 누르기]'], 0, true, function (fin) { $('#gob', bk).onclick = function (e) { e.stopPropagation(); fin(0); }; }).then(function () { $('.bal', bk).textContent = after; });
}

RUN.friend = async function () {
  document.title = '보이스피싱 버티기 — 지인 사칭 급전';
  show(h('<div class="scr nt"><div class="ls"><b>1:10</b><span>12월 11일 목요일</span></div></div>'));
  await line('', '오후 1시 10분. 점심 먹고 들어오는데 메신저 알림이 뜬다.', 2400, { box: true }); clearCap();
  try {
    await headsUp('메신저', '지수', '야 바빠? 부탁 하나만 하자 ㅠ');
    var el = sceneGroup('지수');
    gsay(el, '지수', '야 바빠? 부탁 하나만 하자 ㅠ');
    await feed(el, [
      ['지수', '나 폰 액정 나가서 PC로 들어왔어. 전화는 안 돼', 1400],
      ['지수', '거래처에 오늘 결제해야 하는데 인증서가 폰에 있어서 이체가 안 되네', 1600],
      ['지수', '200만 원만 먼저 보내 줄 수 있어? 내일 아침에 바로 갚을게', 1500]
    ]);
    clue('brokenph', false);
    var a = await ask(['"그래, 어디로 보내면 돼?"', '[저장된 지수 번호로 전화 걸기]', '"너 맞아? 우리 지난달에 어디서 만났지?"'], 0, true);
    if (a === 1) { clues.pop(); clue('brokenph', true); throw new Stop('call'); }
    if (a === 2) {
      gsay(el, '나', '너 맞아? 우리 지난달에 어디서 만났지?', 1);
      await feed(el, [['지수', '갑자기 왜 ㅋㅋ 강남에서 봤잖아', 1500]]);
      clues.pop(); clue('brokenph', true); throw new Stop('quiz');
    }
    gsay(el, '나', '그래, 어디로 보내면 돼?', 1);
    await feed(el, [['지수', '고마워 ㅠㅠ 거래처 담당자 계좌로 바로 보내 줘<br>○○은행 110-3382-○○○○ 김○○', 1500]]);
    clue('otheracct', false);
    var b = await ask(['[200만 원 보내기]', '"200은 좀 힘들고 100만 원은 돼"'], 0, true);
    var sent = b === 1 ? 1000000 : 2000000;
    if (b === 1) {
      gsay(el, '나', '200은 좀 힘들고 100만 원은 돼', 1);
      await feed(el, [['지수', '그럼 100이라도 ㅠㅠ 진짜 살았다', 1300]]);
    }
    setClock(clock + 2);
    await frSend(sent.toLocaleString('ko-KR') + '원', '4,120,000원', (4120000 - sent).toLocaleString('ko-KR') + '원');
    var t1 = clock;
    await headsUp('○○은행', '출금 ' + sent.toLocaleString('ko-KR') + '원', '김○○ · 잔액 ' + (4120000 - sent).toLocaleString('ko-KR') + '원');
    el = sceneGroup('지수');
    gsay(el, '지수', '받았대!! 고마워');
    await feed(el, [['지수', '근데 미안한데 150만 원만 더 되나? 수수료까지 맞춰야 한대 ㅠ', 1600]]);
    clue('more2', false);
    var c = await ask(['[150만 원 더 보내기]', '[이상해서 지수에게 전화 걸기]'], 0, true);
    var rows = [];
    if (c === 0) {
      setClock(clock + 1);
      await frSend('1,500,000원', (4120000 - sent).toLocaleString('ko-KR') + '원', (4120000 - sent - 1500000).toLocaleString('ko-KR') + '원');
      rows.push(['김○○', hm(clock) + ' · 모바일 이체', '-1,500,000원', '잔액 ' + (4120000 - sent - 1500000).toLocaleString('ko-KR') + '원', 1]);
      sent += 1500000;
      await line('', '그 뒤로 답이 없었다. 저녁에 지수가 동기 단톡방에 "제 메신저 계정 해킹당했어요, 돈 얘기 다 저 아니에요"라고 올렸다.', 3800, { box: true });
    } else {
      clues.pop(); clue('more2', true);
      callAs('지수'); callOn();
      try { await line('지수', '뭐? 나 폰 멀쩡한데? 나 그런 거 보낸 적 없어!', 0); } catch (x) { if (!(x instanceof Hangup)) throw x; }
      callOff();
    }
    clearCap();
    rows.push(['김○○', hm(t1) + ' · 모바일 이체', '-' + (c === 0 ? sent - 1500000 : sent).toLocaleString('ko-KR') + '원', '잔액 ' + (4120000 - (c === 0 ? sent - 1500000 : sent)).toLocaleString('ko-KR') + '원', 1]);
    rows.push(['관리비', '12/10 · 자동이체', '-184,000원', '잔액 4,120,000원', 0]);
    S.lostTx = function () { return rows; };
    S.lostBal = (4120000 - sent).toLocaleString('ko-KR') + '원';
    S.lostShort = (sent / 10000).toLocaleString('ko-KR') + '만 원';
    S.lostTitle = S.lostShort + '을 보냈어요';
    S.lostSub = '오후 1시 10분부터 ' + (clock - S.t0) + '분 동안';
    sceneResult(1);
  } catch (e) {
    if (e instanceof Stop) return frSafe(e.where);
    if (e instanceof Hangup) return frSafe('call');
    throw e;
  }
};
})();

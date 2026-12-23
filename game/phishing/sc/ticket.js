/* 티켓·상품권 양도 사기 — play.html 헬퍼를 그대로 쓴다 */
(function () { var st = document.createElement('style'); st.textContent =
  '.tkt{background:#fff;color:#111;width:210px;border:1px solid #ddd;border-radius:10px;overflow:hidden;font-size:11.5px;line-height:1.6}' +
  '.tkt .tp{background:#1d1f24;color:#fff;padding:8px 10px;font-size:12px;font-weight:700}.tkt .tp small{display:block;font-weight:400;color:#b8bac0;font-size:10.5px}' +
  '.tkt .bd{padding:8px 10px}.tkt .bd b{font-size:13px}.tkt .bd i{font-style:normal;color:#777;margin-right:6px}' +
  '.tkt .ok{margin-top:4px;color:#1a7f37;font-weight:700}';
  document.head.appendChild(st); })();
SC.ticket = { id: 'ticket', title: '티켓 양도 사기', intro: '실제 피해 사례를 그대로 옮겼어요.<br>꼭 가고 싶던 콘서트 예매에 실패했어요. 양도 글을 찾고 있어요.', t0: 21 * 60 + 10, bal: '1,240,000원', bank: '○○은행 입출금', acct: '3333-12-447○○○○',
  safeTx: [['알바 급여', '12/10 · ○○카페', '+980,000원', '잔액 1,240,000원', 0]],
  lostTx: function () { return []; }, lostTitle: '', lostBal: '', lostSub: '',
  safeSub: '밤 9시 10분, 양도 글 하나', lostP: '공연 날까지 티켓은 오지 않았어요. 판매자 계정은 지워져 있었어요.', safeP: '티켓은 예매처의 공식 양도·재판매 기능으로만 넘겨받으면 돼요.',
  shareLost: function () { return '콘서트 티켓 양도 글 하나에 ' + S.lostShort + '을 보냈다. 너는 안 속을 수 있어?'; }, shareSafe: '티켓 양도 사기, 끝까지 안 속았다. 너는?',
  help: '<b>이미 보냈다면</b> 바로 112에 신고하고 대화와 송금 내역을 캡처해 두세요. 보내기 전에는 경찰청 사이버범죄 신고시스템(ecrm.police.go.kr)에서 상대 계좌번호에 사기 신고가 있는지 조회할 수 있어요.' };
Object.assign(CLUE, {
  shot: ['좌석 캡처와 "정가 양도"', '좌석 캡처는 남의 것을 가져다 쓰면 그만이에요. 매진 공연을 정가에 넘긴다는 글부터 의심해요.'],
  offsite: ['"공식 양도는 안 돼요"', '예매처 양도 기능을 피하고 계좌로 먼저 보내라면 사기예요.'],
  tkid: ['"아이디째 넘겨 드릴게요"', '아이디째 넘겨받아도 판매자가 언제든 예매를 취소하거나 비밀번호를 바꿀 수 있어요.'],
  deposit: ['"양도 보증금"', '아이디 양도에 보증금이란 건 없어요. 돌려준다며 한 번 더 보내라는 말은 돈을 두 번 받으려는 거예요.'],
  officialtk: ['공식 양도로 하자고 하기', '예매처 양도 기능으로 하자고 하자 판매자는 답이 없어졌어요.'],
  tklookup: ['보내기 전 계좌 조회', '경찰청 사이버범죄 신고시스템에 계좌번호를 넣자 사기 신고가 여러 건 나왔어요.']
});
async function tkSend(amt, before, after) {
  var bk = show(h('<div class="scr bank"><div class="hd">○○은행</div><div class="bd"><small>입출금 통장</small><div class="bal">' + before + '</div>' +
    '<div class="f"><small>받는 분</small><div>윤○○ ○○은행 1002-63-○○○○</div></div><div class="f"><small>보낼 금액</small><div>' + amt + '</div></div><div class="go" id="gob">보내기</div></div></div>'), true);
  await ask(['[보내기 누르기]'], 0, true, function (fin) { $('#gob', bk).onclick = function (e) { e.stopPropagation(); fin(0); }; });
  $('.bal', bk).textContent = after; setClock(clock + 1);
  await wait(700);
}
async function tkSafe(where) {
  clearCap(); say.hidden = true;
  if (where === 'lookup') {
    webPage('ecrm.police.go.kr', '<div class="gnb"><b style="color:#173b7a">사이버범죄 신고시스템</b><span>경찰청</span></div><h2>인터넷 사기 의심 전화·계좌번호 조회</h2><p class="inv">○○은행 1002-63-○○○○</p><p class="msg2" style="color:#b42020">최근 3개월 사기 신고 5건이 있습니다.</p><div class="ft"></div>');
    await wait(900);
    await line('', '보내지 않았다. 판매자를 신고하고 차단했다.', 2400, { box: true });
    clearCap(); clue('tklookup', true); return sceneResult(0, '보내기 전에 조회했어요');
  }
  await wait(1600);
  await line('', '"그럼 다른 분께 넘길게요." 그 뒤로 판매자는 답이 없었다.', 2600, { box: true });
  clearCap(); clue('officialtk', true);
  sceneResult(0, '공식 양도로 하자고 했어요');
}
function tkLost(sent) {
  var rows = [];
  if (sent > 330000) rows.push(['윤○○', hm(clock - 1) + ' · 모바일 이체', '-330,000원', '잔액 580,000원', 1]);
  rows.push(['윤○○', hm(clock - 5) + ' · 모바일 이체', '-330,000원', '잔액 910,000원', 1], ['알바 급여', '12/10 · ○○카페', '+980,000원', '잔액 1,240,000원', 0]);
  S.lostTx = function () { return rows; };
  S.lostBal = (1240000 - sent).toLocaleString('ko-KR') + '원';
  S.lostShort = (sent / 10000).toLocaleString('ko-KR') + '만 원';
  S.lostTitle = S.lostShort + '을 보냈어요';
  S.lostSub = '밤 9시 10분부터 ' + (clock - S.t0) + '분 동안';
  sceneResult(1);
}
RUN.ticket = async function () {
  document.title = '보이스피싱 버티기 — 티켓 양도 사기';
  show(h('<div class="scr nt"><div class="ls"><b>9:10</b><span>12월 11일 목요일</span></div></div>'));
  await line('', '밤 9시 10분. 양도 글에 댓글을 남겼더니 판매자에게서 메시지가 왔다.', 2600, { box: true }); clearCap();
  var el = sceneGroup('콘서트양도_정가');
  var sent = 0;
  try {
    await feed(el, [
      ['콘서트양도_정가', '안녕하세요! 12월 20일 공연 2연석 아직 있어요. 같이 가기로 한 친구가 못 가게 돼서 정가에만 넘겨요', 1300, 1],
      ['콘서트양도_정가', '<div class="tkt"><div class="tp">○○ 콘서트<small>12.20(토) 18:00 · ○○아레나</small></div><div class="bd"><i>좌석</i><b>R석 1층 B구역 7열 14·15번</b><br><i>예매 번호</i>T2612-○○○○<div class="ok">예매 완료</div></div></div>', 1500],
      ['콘서트양도_정가', '2장 33만 원이에요. 문의가 많아서 먼저 입금하시는 분께 드릴게요', 1400]
    ]);
    clue('shot', false);
    var a = await ask(['"제가 할게요! 어떻게 하면 돼요?"', '"예매처 공식 양도 기능으로 넘겨 주실 수 있어요?"'], 0, true);
    if (a === 1) {
      gsay(el, '나', '예매처 공식 양도 기능으로 넘겨 주실 수 있어요?', 1);
      await feed(el, [['콘서트양도_정가', '그건 수수료도 나오고 날짜가 지나서 안 돼요 ㅠ 계좌로 하시면 바로 넘겨 드려요', 1400, 1]]);
      clue('offsite', false);
      var a2 = await ask(['"알겠어요, 계좌로 할게요"', '"공식 양도 아니면 안 할게요"'], 0, true);
      if (a2 === 1) { gsay(el, '나', '공식 양도 아니면 안 할게요', 1); clues.pop(); clues.pop(); clue('shot', true); clue('offsite', true); throw new Stop('official'); }
      gsay(el, '나', '알겠어요, 계좌로 할게요', 1);
    } else gsay(el, '나', '제가 할게요! 어떻게 하면 돼요?', 1);
    await feed(el, [
      ['콘서트양도_정가', '입금 확인되면 예매처 아이디째 넘겨 드릴게요. 그게 제일 빨라요', 1300, 1],
      ['콘서트양도_정가', '○○은행 1002-63-○○○○ 윤○○이에요', 1100]
    ]);
    clue('tkid', false);
    var b = await ask(['[33만 원 보내기]', '[보내기 전에 경찰청 사이트에서 계좌 조회하기]'], 0, true);
    if (b === 1) { clues.pop(); throw new Stop('lookup'); }
    await tkSend('330,000원', '1,240,000원', '910,000원'); sent = 330000;
    el = sceneGroup('콘서트양도_정가');
    await feed(el, [
      ['콘서트양도_정가', '입금 확인했어요! 그런데 아이디를 넘기려면 예매처에 양도 보증금을 걸어야 한대요 ㅠ', 1300, 3],
      ['콘서트양도_정가', '티켓값만큼 33만 원이에요. 공연 끝나면 예매처에서 그대로 돌려줘요. 저도 지난번에 받았어요', 1600]
    ]);
    clue('deposit', false);
    var c = await ask(['[보증금 33만 원 보내기]', '[더 보내지 않고 112에 신고하기]'], 0, true);
    if (c === 0) { await tkSend('330,000원', '910,000원', '580,000원'); sent = 660000; }
    else { clues.pop(); clue('deposit', true); }
    clearCap();
    await line('', c === 0 ? '아이디와 비밀번호가 왔다. 로그인해 보니 예매 내역은 이미 취소돼 있었다.' : '신고했다. 판매자에게 보낸 메시지는 읽히지 않았다.', 3000, { box: true });
    clearCap(); tkLost(sent);
  } catch (err) {
    if (err instanceof Stop) return tkSafe(err.where);
    throw err;
  }
};

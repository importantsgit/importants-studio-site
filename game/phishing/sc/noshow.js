/* 노쇼·대리구매 사기(가게 사장님) — play.html 헬퍼를 그대로 쓴다 */
(function () { var st = document.createElement('style'); st.textContent =
  '.gdoc{background:#fff;color:#111;width:200px;padding:12px 12px 14px;font-size:11px;line-height:1.55;border:1px solid #ddd;position:relative}' +
  '.gdoc b{display:block;text-align:center;font-size:13px;margin-bottom:6px;letter-spacing:2px}.gdoc i{font-style:normal;color:#555}' +
  '.gdoc .sl{position:absolute;right:12px;bottom:10px;width:34px;height:34px;border:2px solid #d33;color:#d33;font-size:9px;display:flex;align-items:center;justify-content:center;text-align:center;line-height:1.1;transform:rotate(-8deg)}' +
  '.gcard{background:#fff;color:#111;width:200px;padding:12px;border:1px solid #ddd;font-size:11px;line-height:1.6}.gcard b{font-size:14px;display:block;margin-bottom:2px}';
  document.head.appendChild(st); })();
SC.noshow = { id: 'noshow', vo: ['총무과에 이○○ 주무관이라는 직원은 없습니다. 구청은 가게에 물품 대리 구매를 부탁하지 않습니다. 요즘 이런 사칭 전화가 많으니 조심하세요.', '안녕하십니까, ○○구청 총무과 이○○ 주무관입니다. 다음 주 화요일 구청 행사에 쓸 도시락 80개를 주문드리려고 합니다. 개당 8,000원으로 가능하겠습니까?', '공문과 제 명함은 문자로 보내 드리겠습니다. 결제는 행사가 끝난 뒤 기관 카드로 일괄 처리하겠습니다.', '네, ○○구청 행사 건 말씀이시죠? 방역 물품 세트 60개, 총 480만 원입니다. 재고가 얼마 없어서 오늘 선입금해 주셔야 바로 출고됩니다.', '총무과에 이○○ 주무관이라는 직원은 없고, 그런 주문도 없습니다. 바로 112에 신고하십시오.'], title: '노쇼·대리구매 사기', intro: '실제 피해 사례를 그대로 옮겼어요.<br>동네에서 도시락 가게를 해요. 요즘 단체 주문이 드물어요.', t0: 14 * 60 + 30, bal: '9,500,000원', bank: '○○은행 사업자 통장', acct: '301-0882-11○○-○○', who: '○○도시락',
  safeTx: [['카드 매출 입금', '12/10 · ○○카드', '+1,860,000원', '잔액 9,500,000원', 0]],
  lostTx: function () { return []; }, lostTitle: '', lostBal: '', lostSub: '',
  safeSub: '오후 2시 반, 가게 전화 한 통', lostP: '화요일, 도시락 80개를 쌓아 두었지만 아무도 찾으러 오지 않았어요. 주무관 번호는 꺼져 있었어요.', safeP: '큰 단체 주문은 그 기관 대표번호로 걸어 담당자가 있는지 먼저 확인하면 돼요.',
  shareLost: function () { return '"구청인데요" 도시락 주문 전화 한 통에 ' + S.lostShort + '을 보냈다. 사장님들, 버틸 수 있어요?'; }, shareSafe: '공무원 사칭 노쇼 사기, 끝까지 안 속았다. 사장님들은요?',
  help: '<b>이미 보냈다면</b> 바로 112나 돈을 보낸 은행에 전화해 지급정지를 요청하세요. 공공기관은 가게에 물품 대리 구매나 선입금을 부탁하지 않아요.' };
Object.assign(CLUE, {
  official: ['공문과 명함 사진', '공문·명함 사진은 얼마든지 꾸밀 수 있어요. 큰 주문은 그 기관 대표번호로 걸어 담당자가 있는지 확인해요.'],
  proxy: ['"규정상 직접 결제를 못 해요"', '공공기관은 가게에 물품 대리 구매나 선입금을 부탁하지 않아요.'],
  vendor: ['선입금만 받는 거래 업체', '소개받은 업체도 같은 일당이에요. 홈택스 사업자 상태 조회로 진짜 사업자인지 먼저 봐요.'],
  more: ['"인원이 늘어서 더 필요해요"', '한 번 보내면 핑계를 바꿔 가며 계속 더 보내게 해요.'],
  callgov: ['기관 대표번호로 확인', '구청 대표번호로 걸자 총무과에 그런 주무관은 없다고 했어요.'],
  bizcheck: ['사업자 상태 조회', '업체가 알려 준 사업자등록번호를 넣자 등록되지 않은 번호로 나왔어요.'],
  refuse: ['대리 구매 거절', '대리 구매는 못 한다고 하자 주무관은 답이 없어졌어요.']
});
var NSPHONE = '010-5582-○○○○', NSVEN = '010-7319-○○○○';
async function nsSend(amt, before, after) {
  var bk = show(h('<div class="scr bank"><div class="hd">○○은행</div><div class="bd"><small>사업자 통장</small><div class="bal">' + before + '</div>' +
    '<div class="f"><small>받는 분</small><div>○○방역(정○○) ○○은행 3560-12-○○○○</div></div><div class="f"><small>보낼 금액</small><div>' + amt + '</div></div><div class="go" id="gob">보내기</div></div></div>'), true);
  await ask(['[보내기 누르기]'], 0, true, function (fin) { $('#gob', bk).onclick = function (e) { e.stopPropagation(); fin(0); }; });
  $('.bal', bk).textContent = after; setClock(clock + 1);
  await wait(700);
}
async function nsSafe(where) {
  clearCap(); say.hidden = true; callOff();
  if (where === 'biz') {
    webPage('홈택스 · 사업자 상태 조회', '<div class="gnb"><b style="color:#173b7a">사업자등록 상태 조회</b><span>국세청</span></div><h2>조회 결과</h2><p class="inv">사업자등록번호 214-○○-○○○○○</p><p class="msg2" style="color:#b42020">국세청에 등록되어 있지 않은 사업자등록번호입니다.</p><div class="ft"></div>');
    await wait(900);
    await line('', '등록되지 않은 번호였다. 돈은 보내지 않았다. 구청 대표번호로 걸어 보니 그런 주문은 없었다.', 3000, { box: true });
    clearCap(); clue('bizcheck', true); return sceneResult(0, '업체부터 조회했어요');
  }
  if (where === 'refuse') {
    await wait(600);
    await line('', '"그럼 다른 가게로 할게요." 그 뒤로 주무관은 답이 없었다. 도시락 재료는 아직 사지 않았다.', 3000, { box: true });
    clearCap(); clue('refuse', true); return sceneResult(0, '대리 구매를 거절했어요');
  }
  callAs('○○구청 대표번호'); callOn();
  await line('○○구청 총무과', '총무과에 이○○ 주무관이라는 직원은 없습니다. 구청은 가게에 물품 대리 구매를 부탁하지 않습니다. 요즘 이런 사칭 전화가 많으니 조심하세요.', 0);
  callOff(); clearCap(); clue('callgov', true);
  sceneResult(0, where === 'late' ? '돈을 더 보내기 전에 확인했어요' : '주문부터 확인했어요');
}
function nsLost(sent, early) {
  var rows = [];
  if (sent > 4800000) rows.push(['○○방역(정○○)', hm(clock - 1) + ' · 모바일 이체', '-3,200,000원', '잔액 1,500,000원', 1]);
  rows.push(['○○방역(정○○)', hm(clock - 6) + ' · 모바일 이체', '-4,800,000원', '잔액 4,700,000원', 1], ['카드 매출 입금', '12/10 · ○○카드', '+1,860,000원', '잔액 9,500,000원', 0]);
  S.lostTx = function () { return rows; };
  S.lostBal = (9500000 - sent).toLocaleString('ko-KR') + '원';
  S.lostShort = (sent / 10000).toLocaleString('ko-KR') + '만 원';
  S.lostTitle = S.lostShort + '을 보냈어요';
  S.lostSub = early ? '오후 2시 반부터 ' + (clock - S.t0) + '분 동안' : '12월 11일부터 닷새 동안';
  S.lostP = early ? '방역 물품도 구청 행사도 처음부터 없었어요. 정 대표 번호는 꺼져 있었어요.' : '화요일, 도시락 80개를 쌓아 두었지만 아무도 찾으러 오지 않았어요. 주무관 번호는 꺼져 있었어요.';
  sceneResult(1);
}
RUN.noshow = async function () {
  document.title = '보이스피싱 버티기 — 노쇼·대리구매 사기';
  show(h('<div class="scr" style="background:#121417"></div>'));
  await line('', '오후 2시 반. 점심 장사를 막 정리했다. 가게 전화가 울린다.', 2400, { box: true }); clearCap();
  var stage = 'early', sent = 0;
  try {
    var a = await sceneIncoming(NSPHONE, '휴대전화');
    if (a === 'decline') { await line('', '다시 울린다. 단골 번호는 아니다.', 1800, { box: true }); clearCap(); await sceneIncoming(NSPHONE, '휴대전화'); }
    callAs(NSPHONE); callOn();
    await line('○○구청 총무과 이○○ 주무관', '안녕하십니까, ○○구청 총무과 이○○ 주무관입니다. 다음 주 화요일 구청 행사에 쓸 도시락 80개를 주문드리려고 합니다. 개당 8,000원으로 가능하겠습니까?');
    await line('○○구청 총무과 이○○ 주무관', '공문과 제 명함은 문자로 보내 드리겠습니다. 결제는 행사가 끝난 뒤 기관 카드로 일괄 처리하겠습니다.');
    callOff(); clearCap();
    show(h('<div class="scr nt"><div class="ls"><b>2:32</b><span>12월 11일 목요일</span></div></div>'));
    setClock(clock + 2);
    await headsUp('메시지', NSPHONE, '사진 2장');
    var el = sceneSms(NSPHONE, [{ d: '12월 11일 (목)' }]);
    var lst = $('.lst', el);
    addMsg(lst, { html: '<div class="gdoc"><b>○ ○ 구 청</b><i>수신</i> ○○도시락 대표<br><i>제목</i> 행사 도시락 구매 요청<br>1. 일시: 12. 16.(화) 11:30<br>2. 수량: 도시락 80개<br>3. 대금: 행사 후 일괄 지급<br><i>담당</i> 총무과 주무관 이○○<div class="sl">○○구<br>청장인</div></div>', t: tm() });
    addMsg(lst, { html: '<div class="gcard"><b>이○○</b>○○구청 총무과 주무관<br>T. 02-2○○○-○○○○<br>M. ' + NSPHONE + '</div>', t: tm() });
    clue('official', false);
    var b = await ask(['"감사합니다, 준비할게요"', '[구청 대표번호를 찾아 주무관이 있는지 확인하기]'], 0, true);
    if (b === 1) { clues.pop(); clue('official', true); throw new Stop('early'); }
    addMsg(lst, { me: 1, html: '감사합니다, 준비할게요', t: tm() });
    await them(lst, '사장님 하나만 부탁드릴게요. 행사에 쓸 방역 물품을 저희 거래 업체에서 사야 하는데, 기관 규정상 저희가 직접 결제를 못 해서요.', 1600);
    await them(lst, '사장님이 대신 사 주시면 도시락값이랑 같이 정산해 드릴게요. 업체는 ○○방역 정 대표님(' + NSVEN + ')이에요.', 1600);
    clue('proxy', false);
    var c = await ask(['"큰 주문이니 해 드릴게요"', '"대리 구매는 못 해요. 도시락만 준비할게요"'], 0, true);
    if (c === 1) {
      addMsg(lst, { me: 1, html: '대리 구매는 못 해요. 도시락만 준비할게요', t: tm() });
      await them(lst, '사장님, 이거 안 해 주시면 도시락도 다른 가게로 넘겨야 해요. 80개면 매출 꽤 되실 텐데요. 다른 사장님들은 다 해 주세요.', 1500);
      var c2 = await ask(['"알겠어요, 해 드릴게요"', '"그럼 주문은 취소하셔도 돼요"'], 0, true);
      if (c2 === 1) { addMsg(lst, { me: 1, html: '그럼 주문은 취소하셔도 돼요', t: tm() }); clues.pop(); clue('proxy', true); throw new Stop('refuse'); }
    }
    stage = 'mid'; setClock(clock + 3);
    callAs(NSVEN); callOn();
    await line('○○방역 정 대표', '네, ○○구청 행사 건 말씀이시죠? 방역 물품 세트 60개, 총 480만 원입니다. 재고가 얼마 없어서 오늘 선입금해 주셔야 바로 출고됩니다.');
    clue('vendor', false);
    var d = await ask(['"네, 바로 보낼게요"', '[보내기 전에 업체 사업자 상태 조회하기]'], 10);
    if (d === 1) { clues.pop(); clue('vendor', true); throw new Stop('biz'); }
    callOff(); clearCap();
    await nsSend('4,800,000원', '9,500,000원', '4,700,000원'); sent = 4800000;
    stage = 'late'; setClock(clock + 40);
    var el2 = sceneSms(NSPHONE, [{ d: '12월 11일 (목)' }]);
    var lst2 = $('.lst', el2);
    await them(lst2, '사장님 감사해요! 입금 확인됐대요. 그런데 행사 인원이 늘어서 방역 물품이 40세트 더 필요하대요. 320만 원만 더 부탁드려요 ㅠ', 1200);
    clue('more', false);
    var e = await ask(['[320만 원 더 보내기]', '[더 보내지 않고 구청 대표번호로 확인하기]'], 0, true);
    if (e === 1) {
      clues.pop(); clue('more', true);
      callAs('○○구청 대표번호'); callOn();
      await line('○○구청 총무과', '총무과에 이○○ 주무관이라는 직원은 없고, 그런 주문도 없습니다. 바로 112에 신고하십시오.', 0);
      callOff(); clearCap();
    } else {
      await nsSend('3,200,000원', '4,700,000원', '1,500,000원'); sent = 8000000;
    }
    if (e === 0) await line('', '화요일 오전 11시 반. 도시락 80개를 다 싸 두었다. 아무도 오지 않았다.', 2800, { box: true });
    else await line('', '112에 신고하고 은행에 지급정지를 요청했다. 먼저 보낸 480만 원은 이미 빠져나간 뒤였다.', 3000, { box: true });
    clearCap(); nsLost(sent, e === 1);
  } catch (err) {
    if (err instanceof Stop) return afterStop(function () { return nsSafe(err.where); });
    if (err instanceof Hangup && sent) { callOff(); return nsLost(sent); }
    if (err instanceof Hangup) return again(function () { return nsSafe(stage === 'mid' ? 'biz' : 'early'); });
    throw err;
  }
};

/* 끊은 뒤 다시 오는 연락(카드 #1071) — '주무관'이 마감을 대며 다시 건다 */
AG.noshow = {
  call: { num: NSPHONE, who: '○○구청 총무과 이○○ 주무관', lines: ['사장님, 이○○ 주무관입니다. 통화가 끊겨서 다시 드렸어요.', '방역 물품 대금은 오늘 3시까지 넣으셔야 행사 날짜에 맞춰 납품돼요. 늦으면 주문을 다른 가게로 돌려야 해요.'],
    fall: '"네, 지금 보낼게요"', hold: '[끊고 구청 대표번호로 직접 걸기]' },
  fallLines: ['○○방역 계좌로 물품 대금 480만 원을 먼저 보냈다.'],
  lose: async function () { await nsSend('4,800,000원', '9,500,000원', '4,700,000원'); nsLost(4800000, true); }
};

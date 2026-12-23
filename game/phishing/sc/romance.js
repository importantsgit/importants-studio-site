/* 보이스피싱 버티기 — 로맨스 스캠 */
(function () {
var st = document.createElement('style');
st.textContent = '.isr .rs{margin:10px 16px 0}.isr .ri{display:flex;gap:10px;align-items:center;padding:10px 0;border-bottom:1px solid #eee}' +
  '.isr .ri i{width:54px;height:54px;border-radius:6px;background:#dfe3e8;display:grid;place-items:center;flex:none}.isr .ri i svg{width:34px;height:34px}' +
  '.isr .ri b{display:block;font-size:14px}.isr .ri span{font-size:12px;color:#888}.isr .q{margin:14px 16px 0;display:flex;gap:10px;align-items:center;font-size:13px;color:#666}' +
  '.isr .q i{width:44px;height:44px;border-radius:6px;background:#dfe3e8;display:grid;place-items:center}.isr .q i svg{width:28px;height:28px}';
document.head.appendChild(st);

var RSMS = '070-8812-○○○○';
SC.romance = { id: 'romance', vo: ['조회해 보니 그런 송장번호는 없습니다. 저희는 문자로 개인 계좌에 통관비를 받지 않습니다.'], title: '로맨스 스캠', intro: '실제 피해 사례를 그대로 옮겼어요.<br>3주 전 SNS에서 먼저 말을 걸어 온 사람이 있어요. 해외 의료 봉사단 외과의사라고 했어요.', t0: 21 * 60 + 40, bal: '18,400,000원', bank: '○○은행 입출금', acct: '1002-318-66○○○○',
  safeTx: [['급여', '12/10 · (주)○○물산', '+3,100,000원', '잔액 18,400,000원', 0]],
  lostTx: function () { return []; }, lostTitle: '', lostBal: '', lostSub: '',
  safeSub: '밤 9시 40분, 메시지 하나', lostP: '대니얼이라는 사람은 없었어요. 프로필 사진은 다른 사람 것이었어요.', safeP: '얼굴을 본 적 없는 사람이 돈 이야기를 꺼내면 거기서 멈추면 돼요.',
  shareLost: function () { return '3주 동안 매일 연락하던 사람에게 ' + S.lostShort + '을 보냈다. 너는 안 속을 수 있어?'; }, shareSafe: '로맨스 스캠, 끝까지 안 속았다. 너는?',
  help: '<b>이미 보냈다면</b> 더 보내지 말고 112나 금융감독원 1332, 돈을 보낸 은행에 바로 알려 지급정지를 요청하세요. 대화와 송금 내역은 지우지 말고 남겨 두세요.' };

Object.assign(CLUE, {
  noface: ['영상통화를 늘 피하는 사람', '사진 속 얼굴이 진짜라면 영상통화를 피할 이유가 없어요. 보안이나 고장 핑계는 로맨스 스캠에서 자주 나와요.'],
  imgsearch: ['프로필 사진 이미지 검색', '같은 사진이 다른 이름으로 여러 곳에 올라가 있었어요. 남의 사진을 훔쳐 쓴 계정이에요.'],
  customs: ['선물 통관비 문자', '해외 군인이나 의사라며 호감을 쌓은 뒤 통관비나 항공료를 요구하는 게 로맨스 스캠에서 흔한 순서예요.'],
  courier2: ['택배사 번호를 직접 찾아 확인', '문자 속 번호 말고 내가 찾은 대표번호로 걸자 그런 송장은 없다고 했어요.'],
  emergency: ['갑자기 생긴 사고와 수술비', '한 번 돈을 보내면 병원비, 출국 비용처럼 더 급한 이유가 계속 생겨요.'],
  tellsis: ['가까운 사람에게 대화 보여 주기', '언니는 대화를 보자마자 사기라고 했어요. 혼자 판단하지 않는 게 가장 빨랐어요.']
});

async function romSafe(where) {
  clearCap(); say.hidden = true;
  if (where === 'search') {
    var u = ICON.user;
    webPage('이미지 검색', '<div class="isr"><div class="q"><i>' + u + '</i><span>이 이미지로 검색한 결과</span></div><div class="rs">' +
      '<div class="ri"><i>' + u + '</i><div><b>Michael ○○ · 외과의</b><span>다른 SNS 계정 · 2년 전</span></div></div>' +
      '<div class="ri"><i>' + u + '</i><div><b>James ○○ · 미 육군 대령</b><span>데이트 앱 프로필 · 8개월 전</span></div></div>' +
      '<div class="ri"><i>' + u + '</i><div><b>○○ 피트니스 트레이너</b><span>헬스장 홈페이지 · 3년 전</span></div></div></div><div class="ft"></div></div>');
    await wait(1000);
    await line('', '같은 얼굴이 이름도 직업도 다른 곳에 올라가 있었다. 대화를 끝내고 차단했다.', 2800, { box: true });
    clearCap(); clue('imgsearch', true); return sceneResult(0, '사진부터 검색했어요');
  }
  callAs('○○국제특송 고객센터'); callOn();
  await line('○○국제특송 상담원', '조회해 보니 그런 송장번호는 없습니다. 저희는 문자로 개인 계좌에 통관비를 받지 않습니다.', 0);
  callOff(); clearCap(); clue('courier2', true);
  sceneResult(0, '택배사에 직접 확인했어요');
}

function romSend(to, amt, before, after) {
  var bk = show(h('<div class="scr bank"><div class="hd">○○은행</div><div class="bd"><small>입출금 통장</small><div class="bal">' + before + '</div>' +
    '<div class="f"><small>받는 분</small><div>' + to + '</div></div><div class="f"><small>보낼 금액</small><div>' + amt + '</div></div><div class="go" id="gob">보내기</div></div></div>'), true);
  return ask(['[보내기 누르기]'], 0, true, function (fin) { $('#gob', bk).onclick = function (e) { e.stopPropagation(); fin(0); }; }).then(function () { $('.bal', bk).textContent = after; return bk; });
}

RUN.romance = async function () {
  document.title = '보이스피싱 버티기 — 로맨스 스캠';
  show(h('<div class="scr nt"><div class="ls"><b>9:40</b><span>12월 11일 목요일</span></div></div>'));
  await line('', '밤 9시 40분. 오늘도 그 사람에게서 메시지가 왔다.', 2400, { box: true }); clearCap();
  var el = sceneGroup('대니얼');
  var rows = [], lost = 0;
  try {
    await feed(el, [
      ['대니얼', '오늘 수술이 길었어요. 끝나고 제일 먼저 당신 생각이 났어요', 900],
      ['대니얼', '봉사 계약이 끝나면 한국에 가서 꼭 당신을 만나고 싶어요', 1500]
    ]);
    clue('noface', false);
    var a = await ask(['"나도 보고 싶어요"', '"우리 영상통화 한번 해요"', '[프로필 사진 이미지 검색해 보기]'], 0, true);
    if (a === 2) { clues.pop(); throw new Stop('search'); }
    if (a === 1) {
      gsay(el, '나', '우리 영상통화 한번 해요', 1);
      await feed(el, [['대니얼', '여기 기지는 보안 때문에 카메라를 못 써요. 나도 얼마나 보고 싶은데요', 1500]]);
    } else gsay(el, '나', '나도 보고 싶어요', 1);
    await feed(el, [
      ['대니얼', '당신에게 작은 선물을 보냈어요. 목걸이랑 편지, 그리고 우리 미래를 위한 돈 조금이요', 1600],
      ['대니얼', '곧 택배 회사에서 연락이 갈 거예요', 1300]
    ]);
    await line('', '다음 날 점심', 1400, { box: true }); clearCap();
    setClock(12 * 60 + 20);
    await headsUp('메시지', RSMS, '[○○국제특송] 해외 소포 통관 보류 안내');
    var sm = sceneSms(RSMS, [{ d: '12월 12일 (금)' }, { html: '[○○국제특송] 고객님 앞 해외 소포(귀금속·현금 포함)가 통관 보류되었습니다. 통관비 2,800,000원을 오늘 안에 아래 계좌로 입금하셔야 발송됩니다.<br>○○은행 박○○ 352-0771-○○○○', t: tm() }]);
    clue('customs', false);
    var b = await ask(['[280만 원 보내기]', '[택배사 대표번호를 직접 찾아서 걸기]'], 0, true);
    if (b === 1) { clues.pop(); clue('customs', true); throw new Stop('courier'); }
    await romSend('박○○ ○○은행 352-0771-○○○○', '2,800,000원', '18,400,000원', '15,600,000원');
    setClock(clock + 1); lost = 2800000;
    rows.unshift(['박○○', '12/12 · 모바일 이체', '-2,800,000원', '잔액 15,600,000원', 1]);
    await headsUp('○○은행', '출금 2,800,000원', '박○○ · 잔액 15,600,000원');
    await line('', '사흘 뒤 새벽', 1400, { box: true }); clearCap();
    setClock(5 * 60 + 10);
    el = sceneGroup('대니얼');
    await feed(el, [
      ['대니얼', '나 사고가 났어요. 차가 뒤집혔어요', 900],
      ['대니얼', '여기는 해외라 보험이 안 돼서 수술비 1,500만 원을 먼저 내야 한대요. 당신밖에 없어요', 1600],
      ['대니얼', '회복하면 바로 한국으로 갈게요. 그때 다 갚을게요', 1400]
    ]);
    clue('emergency', false);
    var c = await ask(['[1,500만 원 보내기]', '[언니에게 대화를 보여 주고 상의하기]'], 0, true);
    if (c === 0) {
      await romSend('Hospital ○○ (최○○) ○○은행 110-4472-○○○○', '15,000,000원', '15,600,000원', '600,000원');
      lost += 15000000;
      rows.unshift(['최○○', '12/15 · 모바일 이체', '-15,000,000원', '잔액 600,000원', 1]);
      await headsUp('○○은행', '출금 15,000,000원', '최○○ · 잔액 600,000원');
      await line('', '일주일 뒤 대니얼은 "출국 수속비 900만 원"을 말했다. 더는 보낼 돈이 없다고 하자 계정이 사라졌다.', 3600, { box: true });
    } else {
      clues.pop(); clue('emergency', true); clue('tellsis', true);
      await line('', '언니는 대화를 보자마자 사기라고 했다. 112에 신고했지만 처음 보낸 돈은 이미 빠져나간 뒤였다.', 3400, { box: true });
    }
    clearCap();
    rows.push(['급여', '12/10 · (주)○○물산', '+3,100,000원', '잔액 18,400,000원', 0]);
    S.lostTx = function () { return rows; };
    S.lostBal = (18400000 - lost).toLocaleString('ko-KR') + '원';
    S.lostShort = (lost / 10000).toLocaleString('ko-KR') + '만 원';
    S.lostTitle = S.lostShort + '을 보냈어요';
    S.lostSub = '11월 20일부터 ' + (c === 0 ? '4주' : '3주') + ' 동안';
    sceneResult(1);
  } catch (e) {
    if (e instanceof Stop) return romSafe(e.where);
    if (e instanceof Hangup) return romSafe('courier');
    throw e;
  }
};
})();

/* ── 이야기: 부업·리뷰 알바 '팀 미션' ── */
(function () {
  var st = document.createElement('style');
  st.textContent = '.jpay{background:#fff;border:1px solid #e3e6ea;border-radius:12px;padding:10px 12px;min-width:190px;font-size:12px;color:#777}' +
    '.jpay b{display:block;font-size:17px;color:#1d6fe0;margin:2px 0}.jpay i{font-style:normal;color:#999}' +
    '.jacct{margin:6px 0 0;font-size:13px;line-height:1.7;color:#333}.jacct b{color:#111}' +
    '.jnote{background:#fff7e0;border:1px solid #f0dca0;border-radius:10px;padding:10px 12px;font-size:13.5px;line-height:1.55;color:#5a4a12}';
  document.head.appendChild(st);
})();

var JSMS = '010-5928-○○○○';
SC.job = { id: 'job', title: '부업 알바 팀 미션', intro: '실제 피해 사례를 그대로 옮겼어요.<br>요즘 퇴근 뒤에 할 부업을 찾고 있었어요.', t0: 19 * 60 + 20, bal: '6,840,000원', bank: '○○은행 입출금', acct: '3333-12-550○○○○',
  safeTx: [['급여', '12/10 · (주)○○물류', '+2,950,000원', '잔액 6,840,000원', 0]],
  lostTx: function () { return []; }, lostTitle: '', lostBal: '', lostSub: '',
  safeSub: '저녁 7시 20분, 문자 한 통', lostP: '"팀원"들은 모두 사기범 쪽 사람이었어요. 처음 받은 돈은 더 큰 돈을 넣게 하려는 미끼였어요.', safeP: '돈을 먼저 넣어야 하는 부업은 하지 않으면 돼요.',
  shareLost: function () { return '좋아요 누르는 부업 하나에 ' + S.lostShort + '을 잃었다. 너는 버틸 수 있어?'; }, shareSafe: '부업 알바 팀 미션, 끝까지 안 속았다. 너는?',
  help: '<b>이미 보냈다면</b> 바로 112에 신고하고 돈을 보낸 은행에도 알리세요. 은행이 돈이 들어간 계좌의 거래를 멈출 수 있어요. 대화와 입금 내역은 캡처해 두세요.' };

Object.assign(CLUE, {
  parttime: ['모르는 번호의 "재택 부업"', '좋아요만 누르면 돈을 준다는 문자는 대부분 팀 미션 사기의 첫 단계예요. 답장하지 않고 지우면 돼요.'],
  smallpay: ['진짜 들어온 9,000원', '처음엔 작은 돈을 실제로 보내서 믿게 만들어요. 이 돈이 다음 단계로 끌어들이는 미끼예요.'],
  prepay: ['"먼저 충전하면 30% 얹어서"', '일을 시키면서 내 돈을 먼저 넣게 하는 부업은 없어요. 충전하라는 말이 나오면 사기예요.'],
  team: ['"팀원 모두가 기다려요"', '"내가 빠지면 남이 손해 본다"는 미안함으로 붙잡아요. 팀원들도 모두 사기범 쪽 사람이에요.'],
  freeze: ['"순서 오류로 계정 동결"', '동결을 풀려면 돈을 더 넣으라는 건 돈을 더 받아 내려는 핑계예요. 넣은 돈은 이미 사라졌어요.'],
  tax2: ['정산하려면 세금부터', '진짜 일한 대가는 세금을 미리 입금받고 주지 않아요. 출금하려면 돈을 더 내라는 건 사기의 마지막 단계예요.']
});

async function jobSafe(where) {
  clearCap(); say.hidden = true;
  var got = 0;
  if (where === 'del') {
    await line('', '답장하지 않고 문자를 지웠다.', 2000, { box: true });
    clearCap(); return sceneResult(0, '문자를 지웠어요');
  }
  if (where === 'quit') { got = 9000; await line('', '9,000원만 받고 그만두었다. 그 돈은 미끼였다.', 2400, { box: true }); }
  if (where === 'prepay') { got = 9000; await line('', '방을 나오자 "팀원"들의 계정이 한꺼번에 사라졌다.', 2600, { box: true }); }
  if (where === 'team') { got = 39000; await line('', '방을 나와 차단하고 신고했다. "팀원"들의 계정은 다음 날 사라졌다.', 2800, { box: true }); }
  clearCap();
  var bal = 6840000 + got;
  S.safeTx = [];
  if (where === 'team') S.safeTx.push(['○○마케팅', '19:58 · 입금', '+130,000원', '잔액 ' + (bal).toLocaleString('ko-KR') + '원', 0], ['김○○', '19:27 · 모바일 이체', '-100,000원', '잔액 ' + (bal - 130000).toLocaleString('ko-KR') + '원', 1]);
  S.safeTx.push(['○○마케팅', '19:24 · 입금', '+9,000원', '잔액 6,849,000원', 0], ['급여', '12/10 · (주)○○물류', '+2,950,000원', '잔액 6,840,000원', 0]);
  S.bal = bal.toLocaleString('ko-KR') + '원';
  var t = { quit: '9,000원만 받고 나왔어요', prepay: '충전하기 전에 나왔어요', team: '팀 미션 앞에서 나왔어요' }[where];
  sceneResult(0, t);
}

RUN.job = async function () {
  document.title = '보이스피싱 버티기 — 부업 알바 팀 미션';
  S.bal = '6,840,000원';
  S.safeTx = [['급여', '12/10 · (주)○○물류', '+2,950,000원', '잔액 6,840,000원', 0]];
  show(h('<div class="scr nt"><div class="ls"><b>7:20</b><span>12월 11일 목요일</span></div></div>'));
  await line('', '저녁 7시 20분. 퇴근길 지하철에서 문자가 온다.', 2400, { box: true }); clearCap();
  try {
    var first = '안녕하세요! 재택 부업 안내드려요^^ 쇼핑몰 상품에 좋아요 누르고 캡처만 보내 주시면 건당 3,000원 드려요. 하루 10분이면 충분해요';
    await headsUp('메시지', JSMS, first);
    var el = sceneSms(JSMS, [{ d: '12월 11일 (목)' }]); var lst = $('.lst', el);
    addMsg(lst, { html: esc(first), t: tm() });
    await them(lst, '관심 있으시면 "네" 한마디만 주세요', 1300);
    clue('parttime', false);
    var a = await ask(['"네, 해 볼게요"', '[답장하지 않고 지우기]'], 0, true);
    if (a === 1) { clues.pop(); clue('parttime', true); throw new Stop('del'); }
    addMsg(lst, { me: 1, html: '네, 해 볼게요', t: tm() });
    await them(lst, '감사합니다! 첫 미션이에요. 아래 상품 세 개에 좋아요 누르고 캡처 보내 주세요<br><a>https://shop-○○.kr/like/2841</a>');
    await ask(['[좋아요 세 번 누르고 캡처 보내기]'], 0, true);
    addMsg(lst, { me: 1, html: '[사진 3장]', t: tm() });
    await them(lst, '확인했어요! 미션비 바로 보내 드릴게요', 1300);
    setClock(clock + 2);
    await headsUp('○○은행', '입금 9,000원', '○○마케팅 · 잔액 6,849,000원');
    clue('smallpay', false);
    await them(lst, '성실하셔서 정식 팀원으로 추천드렸어요^^ 팀 미션방에 초대할게요. 하루 수익이 훨씬 커요', 1500);
    var b = await ask(['[팀 미션방 들어가기]', '[9,000원 받았으니 여기까지만 하기]'], 0, true);
    if (b === 1) { clues.pop(); clue('smallpay', true); throw new Stop('quit'); }

    var room = sceneGroup('팀 미션 37기', 7);
    await feed(room, [
      ['팀장 ○○', '새 팀원 환영합니다. 오늘 미션 안내 곧 올릴게요.', 500],
      ['○○맘', '환영해요~ 저 오늘 미션으로 32만 원 벌었어요 ㅎㅎ', 1200],
      ['직장인 ○○', '저도 처음엔 반신반의했는데 지난주에 120 출금했어요. 인증합니다', 1300],
      ['직장인 ○○', '<div class="jpay">입금<b>+1,200,000원</b><i>○○마케팅 · 12/04</i></div>', 900],
      ['팀장 ○○', '오늘은 "충전형 미션"입니다. 10만 원 충전하고 상품을 대리 구매하시면 30분 뒤 원금에 수익 30% 붙여 돌려드려요.<div class="jacct">은행 <b>○○은행</b><br>계좌 <b>110-582-○○○○○</b><br>예금주 <b>김○○</b></div>', 1700]
    ]);
    clue('prepay', false);
    var c = await ask(['[10만 원 충전하기]', '[돈을 먼저 넣는 일은 안 한다, 방 나가기]'], 0, true);
    if (c === 1) { clues.pop(); clue('prepay', true); throw new Stop('prepay'); }
    setClock(clock + 1);
    await headsUp('○○은행', '출금 100,000원', '김○○ · 잔액 6,749,000원');
    await line('', '30분 뒤', 1400, { box: true }); clearCap();
    setClock(clock + 30);
    await headsUp('○○은행', '입금 130,000원', '○○마케팅 · 잔액 6,879,000원');
    await feed(room, [
      ['팀장 ○○', '첫 충전 미션 성공 축하드려요^^', 600],
      ['팀장 ○○', '다음은 "팀 미션"이에요. 다섯 명이 한 조로 각자 50만 원씩 충전하고 순서대로 구매하면 전원 원금에 수익 40% 정산입니다.', 1600],
      ['○○맘', '저 들어가요! 같이 해요~', 1000]
    ]);
    clue('team', false);
    var d = await ask(['[50만 원 충전하기]', '"큰돈은 안 넣을게요. 여기서 그만할게요"'], 0, true);
    if (d === 1) {
      gsay(room, '나', '큰돈은 안 넣을게요. 여기서 그만할게요', 1);
      await feed(room, [
        ['팀장 ○○', '지금 빠지시면 팀 전체 정산이 막혀요. 다른 분들 돈은 어떡하라고요?', 1300],
        ['○○맘', '저 이거 생활비로 넣은 건데ㅠㅠ 제발 같이 해 주세요', 1300]
      ]);
      var d2 = await ask(['[미안해서 50만 원 넣기]', '[방을 나가 차단하고 신고하기]'], 0, true);
      if (d2 === 1) { clues.pop(); clue('team', true); throw new Stop('team'); }
    }
    var paid = [['김○○', hm(clock + 1) + ' · 모바일 이체', -500000]];
    setClock(clock + 1);
    await headsUp('○○은행', '출금 500,000원', '김○○ · 잔액 6,379,000원');
    await feed(room, [
      ['팀장 ○○', '[공지] "직장인 ○○"님 구매 순서 오류로 팀 전체 계정이 동결되었습니다.', 1300],
      ['직장인 ○○', '헐 죄송해요ㅠㅠ 제가 순서를 잘못 눌렀어요', 1100],
      ['팀장 ○○', '동결을 풀려면 팀원 전원이 각자 충전한 만큼 추가 충전해야 해요. 오늘 안에 안 하면 전원 원금 소멸입니다.', 1600]
    ]);
    clue('freeze', false);
    var e1 = await ask(['[원금 살리려고 50만 원 더 넣기]', '[더는 안 넣고 112에 신고하기]'], 0, true);
    var stopAt = '';
    if (e1 === 1) { clues.pop(); clue('freeze', true); stopAt = 'freeze'; }
    else {
      setClock(clock + 3); paid.push(['김○○', hm(clock) + ' · 모바일 이체', -500000]);
      await headsUp('○○은행', '출금 500,000원', '김○○ · 잔액 5,879,000원');
      await feed(room, [
        ['대학생 ○○', '저 대출 받아서 넣었어요. 다 같이 살아요!!', 1100],
        ['팀장 ○○', '해제 직전인데 시스템이 "고액 미션"으로 올렸대요. 1인당 300만 원만 더 넣으면 이번 회차 전부 정산됩니다.', 1600],
        ['○○맘', '여기까지 왔는데 지금 멈추면 우리 다 날아가요ㅠ', 1100]
      ]);
      var f = await ask(['[300만 원 더 넣기]', '[이미 넣은 돈은 아깝지만 여기서 멈추기]'], 0, true);
      if (f === 1) stopAt = 'big';
      else {
        setClock(clock + 4); paid.push(['김○○', hm(clock) + ' · 모바일 이체', -3000000]);
        await headsUp('○○은행', '출금 3,000,000원', '김○○ · 잔액 2,879,000원');
        await feed(room, [['팀장 ○○', '해제됐어요! 정산 예정 금액 780만 원입니다. 다만 고액 정산이라 출금 전에 소득세 22%를 먼저 내셔야 해요. 172만 원 입금하시면 바로 출금돼요.', 1600]]);
        clue('tax2', false);
        var g = await ask(['[172만 원 내고 출금하기]', '[세금을 먼저 내라는 건 이상하다, 멈추기]'], 0, true);
        if (g === 1) { clues.pop(); clue('tax2', true); stopAt = 'tax'; }
        else {
          setClock(clock + 2); paid.push(['김○○', hm(clock) + ' · 모바일 이체', -1720000]);
          await headsUp('○○은행', '출금 1,720,000원', '김○○ · 잔액 1,159,000원');
          await line('', '세금을 보내자 이번엔 "출금 보증금 300만 원"을 내라는 공지가 떴다.', 2800, { box: true });
        }
      }
    }
    await line('', '다음 날, 팀 미션방이 통째로 사라졌다.', 2400, { box: true });
    clearCap();
    var out = paid.reduce(function (s, p) { return s - p[2]; }, 0) + 100000;
    var lost = out - 139000;
    var bal = 6840000 - lost;
    var rows = [], run = bal;
    paid.slice().reverse().forEach(function (p) { rows.push([p[0], p[1], p[2].toLocaleString('ko-KR') + '원', '잔액 ' + run.toLocaleString('ko-KR') + '원', 1]); run -= p[2]; });
    rows.push(['○○마케팅', '19:58 · 입금', '+130,000원', '잔액 6,879,000원', 0], ['김○○', '19:27 · 모바일 이체', '-100,000원', '잔액 6,749,000원', 1], ['○○마케팅', '19:24 · 입금', '+9,000원', '잔액 6,849,000원', 0]);
    S.lostTx = function () { return rows; };
    S.lostBal = bal.toLocaleString('ko-KR') + '원';
    var m = Math.floor(lost / 10000), r = lost % 10000;
    S.lostShort = m.toLocaleString('ko-KR') + '만' + (r ? ' ' + r.toLocaleString('ko-KR') + '원' : ' 원');
    S.lostTitle = S.lostShort + '을 잃었어요';
    S.lostSub = '저녁 7시 20분부터 ' + (clock - S.t0) + '분 동안';
    sceneResult(1);
  } catch (e) {
    if (e instanceof Stop) return jobSafe(e.where);
    throw e;
  }
};

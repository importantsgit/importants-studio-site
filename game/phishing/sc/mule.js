/* ── 이야기: 고수익 알바(수거책·통장 대여) ── */
(function () {
  var st = document.createElement('style');
  st.textContent = '.matm{background:#16324f;color:#fff}.matm .hd2{position:absolute;top:calc(env(safe-area-inset-top) + 48px);left:0;right:0;text-align:center;font-size:15px;color:#a9c3de}' +
    '.matm .bx{position:absolute;top:calc(env(safe-area-inset-top) + 100px);left:20px;right:20px;background:#fff;color:#111;border-radius:6px;padding:18px 16px;font-size:15px;line-height:2}' +
    '.matm .bx b{font-size:17px}.matm .bx .big{font-size:26px;font-weight:800;color:#16324f;display:block;margin-top:4px}' +
    '.matm .nt2{position:absolute;top:calc(env(safe-area-inset-top) + 330px);left:20px;right:20px;font-size:13px;color:#a9c3de;line-height:1.6}' +
    '.mstreet{background:#2a2d33}';
  document.head.appendChild(st);
})();

var MSMS = '010-3381-○○○○';
SC.mule = { id: 'mule', title: '고수익 알바', intro: '실제 피해 사례를 그대로 옮겼어요.<br>어제 구직 사이트에 이력서를 올렸어요. 빨리 일을 구해야 해요.', t0: 10 * 60 + 20, bal: '412,000원', bank: '○○은행 입출금', acct: '1002-873-11○○○○',
  safeTx: [['교통비 환급', '12/09 · ○○카드', '+12,000원', '잔액 412,000원', 0]],
  lostTx: function () { return []; }, lostTitle: '', lostBal: '', lostSub: '',
  safeSub: '오전 10시 20분, 문자 한 통', lostP: '', safeP: '',
  shareLost: function () { return '고수익 알바 하나로 ' + S.shareTxt + '. 너는 안 속을 수 있어?'; }, shareSafe: '고수익 알바 미끼, 끝까지 안 넘어갔다. 너는?',
  help: '<b>신분증·통장을 이미 넘겼다면</b> 바로 은행에 알려 계좌를 막고, 금융감독원 개인정보노출자 사고예방시스템(pd.fss.or.kr)에 등록하세요. 현금을 받아 옮기라는 일이었다면 112에 사실대로 알리세요.' };

Object.assign(CLUE, {
  easyjob: ['"서류 전달만, 일당 30만 원"', '하는 일에 비해 보수가 지나치게 많으면 위험을 떠넘기는 일이에요. 면접 없이 바로 채용한다는 곳도 같아요.'],
  idphoto: ['신분증 사진과 계좌번호', '정식 회사는 면접도 없이 메시지로 신분증 사진부터 받지 않아요. 이 사진으로 내 이름의 계좌나 대출이 만들어질 수 있어요.'],
  envelope: ['봉투를 받아 ATM으로', '고객에게 받은 봉투를 열지 말고 다른 계좌로 넣으라는 건 보이스피싱 현금 수거책 일이에요.'],
  penalty: ['"지금 빠지면 위약금 300만 원"', '계약서도 없이 위약금을 들먹이는 건 겁을 줘서 붙잡으려는 거예요. 낼 이유가 없어요.'],
  lend: ['"통장만 빌려주면 월 200"', '통장이나 체크카드를 빌려주면 전자금융거래법 위반으로 5년 이하 징역이나 3천만 원 이하 벌금을 받을 수 있어요.'],
  cashbag: ['떨리는 손으로 건넨 현금', '봉투를 건넨 사람은 사기 전화에 속은 피해자예요. 이 돈을 옮기면 몰랐다고 해도 사기에 가담한 게 돼요.'],
  keepquiet: ['"경찰 연락 오면 알바였다고만"', '진짜 회사는 경찰에 할 말을 미리 맞춰 주지 않아요. 조직은 수거책을 언제든 버려요.']
});

async function muleSafe(where) {
  clearCap(); say.hidden = true;
  var T = {
    block: ['답장하지 않았어요', '일에 비해 보수가 지나치게 많은 제안은 대개 위험을 떠넘기는 일이에요.', '답장하지 않고 번호를 차단했다.'],
    nointerview: ['면접 없는 채용을 거절했어요', '얼굴도 안 보고 신분증부터 받는 회사는 가지 않으면 돼요.', '그 채용 공고는 다음 날 다른 회사 이름으로 다시 올라왔다.'],
    police: ['경찰에 먼저 물어봤어요', '신분증 사진을 이미 보냈다면 개인정보노출자로 등록해 두면 돼요.', '112에 물어보자 보이스피싱 현금 수거책 모집이라고 했다.'],
    refuse: ['통장 대여를 거절했어요', '신분증 사진을 이미 보냈다면 개인정보노출자로 등록해 두면 돼요.', '통장 대여는 불법이라고 답하고 차단했다.'],
    ret: ['봉투를 돌려드렸어요', '피해자 돈을 지켰어요. 신분증 사진을 넘긴 일은 경찰에 같이 말해 두면 돼요.', '봉투를 돌려드리고 함께 112에 신고했다. 경찰이 와서 할머니의 돈을 확인했다.']
  }[where];
  await line('', T[2], 2800, { box: true });
  clearCap();
  S.safeP = T[1];
  sceneResult(0, T[0]);
}

async function muleLost(kind) {
  clearCap(); say.hidden = true;
  var rows;
  if (kind === 'lend') {
    await line('', '체크카드를 퀵으로 보냈다. 월 200만 원은 한 번도 들어오지 않았다.', 2800, { box: true });
    await line('', '나흘 뒤, 은행에서 내 통장이 지급정지됐다는 문자가 왔다. 경찰 출석 요구도 왔다.', 3000, { box: true });
    rows = [['지급정지', '12/15 · 사기이용계좌로 신고됨', '', '', 1], ['ATM 출금', '12/14 · ○○역점', '-4,800,000원', '잔액 412,000원', 1], ['이○○', '12/14 · 입금', '+4,800,000원', '잔액 5,212,000원', 0]];
    S.lostTitle = '내 통장이 범죄 계좌가 됐어요';
    S.lostSub = '이력서를 올린 지 나흘 만에';
    S.lostP = '빌려준 통장으로 피해자 돈이 오갔어요. 나는 받은 돈도 없이 내 이름으로 조사를 받게 됐어요.';
    S.shareTxt = '통장을 범죄에 빌려줬다';
  } else {
    if (kind === 'arrest') {
      await line('', '사흘째 되는 날, ATM 앞에서 경찰이 다가왔다.', 2600, { box: true });
      S.lostTitle = '수거책으로 붙잡혔어요';
      S.lostP = '"서류 전달 알바"는 보이스피싱 현금 수거였어요. 알바였다는 말로는 처벌을 피하기 어려워요.';
    } else {
      await line('', '경찰서에서 사실대로 말했다. 봉투를 건넨 할머니는 1,800만 원을 잃은 뒤였다.', 3000, { box: true });
      S.lostTitle = '피해자 돈 1,800만 원을 옮겼어요';
      S.lostP = '스스로 알린 건 잘한 일이지만 가담한 사실은 남아요. 그 돈은 한 사람이 평생 모은 돈이었어요.';
    }
    rows = [['지급정지', '12/14 · 수사 요청', '', '', 1], ['○○법무사무소', '12/12 · 입금', '+300,000원', '잔액 712,000원', 0]];
    S.lostSub = '이력서를 올린 지 사흘 만에';
    S.shareTxt = '보이스피싱 수거책이 됐다';
  }
  clearCap();
  S.lostTx = function () { return rows; };
  S.lostBal = '지급정지';
  sceneResult(1);
}

RUN.mule = async function () {
  document.title = '보이스피싱 버티기 — 고수익 알바';
  show(h('<div class="scr nt"><div class="ls"><b>10:20</b><span>12월 11일 목요일</span></div></div>'));
  await line('', '오전 10시 20분. 이력서를 올린 다음 날, 문자가 온다.', 2400, { box: true }); clearCap();
  try {
    var first = '안녕하세요, ○○법무사무소 채용 담당 실장입니다. 이력서 보고 연락드렸어요. 고객 서류를 받아서 전달만 하시면 돼요. 하루 두세 건, 일당 30만 원에 교통비 따로 드려요';
    await headsUp('메시지', MSMS, first);
    var el = sceneSms(MSMS, [{ d: '12월 11일 (목)' }]); var lst = $('.lst', el);
    addMsg(lst, { html: esc(first), t: tm() });
    clue('easyjob', false);
    var a = await ask(['"좋아요! 뭘 하면 되죠?"', '"면접은 어디서 보나요?"', '[답장하지 않고 차단하기]'], 0, true);
    if (a === 2) { clues.pop(); clue('easyjob', true); throw new Stop('block'); }
    addMsg(lst, { me: 1, html: a === 0 ? '좋아요! 뭘 하면 되죠?' : '면접은 어디서 보나요?', t: tm() });
    if (a === 1) await them(lst, '면접은 없어요. 요즘은 다 비대면이에요^^');
    await them(lst, '신분증 사진이랑 월급 받을 계좌번호만 보내 주시면 바로 채용돼요. 지원자가 많아서 오늘 안에 답 주셔야 해요', 1500);
    clue('idphoto', false);
    var b = await ask(['[신분증 사진과 계좌번호 보내기]', '"면접 없는 회사는 안 갈래요"'], 0, true);
    if (b === 1) { addMsg(lst, { me: 1, html: '면접 없는 회사는 안 갈래요', t: tm() }); clues.pop(); clue('idphoto', true); throw new Stop('nointerview'); }
    addMsg(lst, { me: 1, html: '[사진 1장]<br>○○은행 1002-873-11○○○○', t: tm() });
    await them(lst, '채용됐어요! 첫 업무예요. 내일 오전 ○○역 2번 출구에서 고객분 만나서 서류 봉투 받아 오세요', 1600);
    await them(lst, '봉투는 열지 마시고, 받으면 근처 ATM에서 제가 알려 드리는 계좌로 넣으시면 돼요. 일당은 바로 드려요', 1600);
    clue('envelope', false);
    var c = await ask(['"알겠습니다, 내일 갈게요"', '"봉투 안이 현금이면 어떡하죠?"', '"현장 일은 좀 부담돼요"'], 0, true);
    addMsg(lst, { me: 1, html: ['알겠습니다, 내일 갈게요', '봉투 안이 현금이면 어떡하죠?', '현장 일은 좀 부담돼요'][c], t: tm() });
    if (c === 1) {
      await them(lst, 'ㅎㅎ 채권 회수 대행이라 가끔 현금도 있어요. 다 합법이에요');
      await them(lst, '그리고 지금 빠지시면 일정 펑크라 위약금 300만 원 청구됩니다', 1300);
      clue('penalty', false);
      var c2 = await ask(['[위약금이 무서워서 그냥 하기]', '[112에 이런 알바가 괜찮은지 물어보기]'], 0, true);
      if (c2 === 1) { clues.pop(); clue('penalty', true); clues.splice(clues.length - 2, 1); clue('envelope', true); throw new Stop('police'); }
    }
    if (c === 2) {
      await them(lst, '그럼 더 쉬운 일 있어요. 안 쓰는 통장이랑 체크카드만 빌려주시면 월 200 드려요');
      await them(lst, '세금 줄이려는 법인 자금이라 문제없어요. 비밀번호 적어서 퀵으로 보내 주시면 돼요', 1400);
      clues.pop();
      clue('lend', false);
      var c3 = await ask(['[체크카드와 비밀번호 보내기]', '"통장 대여는 불법이잖아요"'], 0, true);
      if (c3 === 1) { clues.pop(); clue('lend', true); throw new Stop('refuse'); }
      return muleLost('lend');
    }
    /* 다음 날 */
    await line('', '다음 날 오전 11시, ○○역 2번 출구', 1800, { box: true }); clearCap();
    setClock(11 * 60 + 2);
    show(h('<div class="scr mstreet"></div>'));
    await line('', '나이 지긋한 여성이 떨리는 손으로 봉투를 건넨다. "검사님이 보내신 분 맞죠?"', 3200, { box: true });
    await line('', '봉투가 두툼하다. 틈으로 5만 원권 다발이 보인다.', 2400, { box: true }); clearCap();
    clue('cashbag', false);
    var d = await ask(['[실장 지시대로 ATM으로 가기]', '[봉투를 돌려드리고 함께 112에 신고하기]'], 0, true);
    if (d === 1) { clues.pop(); clue('cashbag', true); throw new Stop('ret'); }
    setClock(clock + 9);
    show(h('<div class="scr matm"><div class="hd2">○○은행 ATM · 무통장 입금</div><div class="bx">받는 분 <b>최○○</b><br>계좌 <b>3021-55-○○○○</b><span class="big">1,800,000원</span></div><div class="nt2">한 번에 넣을 수 있는 금액을 넘었습니다. 나눠서 입금하세요. (1/10)</div></div>'));
    await line('', '열 번에 나눠 1,800만 원을 넣었다.', 2400, { box: true }); clearCap();
    setClock(clock + 22);
    await headsUp('○○은행', '입금 300,000원', '○○법무사무소 · 잔액 712,000원');
    var el2 = sceneSms(MSMS, [{ d: '12월 12일 (금)' }]); var lst2 = $('.lst', el2);
    await them(lst2, '수고하셨어요! 일당 보냈어요. 내일도 세 건 잡혀 있어요', 600);
    await them(lst2, '혹시 경찰 연락 오면 "그냥 알바였다"고만 하세요', 1400);
    clue('keepquiet', false);
    var f = await ask(['[내일도 하기]', '[지금 경찰서에 가서 사실대로 말하기]'], 0, true);
    if (f === 1) { clues.pop(); clue('keepquiet', true); }
    return muleLost(f === 0 ? 'arrest' : 'confess');
  } catch (e) {
    if (e instanceof Stop) return muleSafe(e.where);
    throw e;
  }
};

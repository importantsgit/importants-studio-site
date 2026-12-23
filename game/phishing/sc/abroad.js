/* 보이스피싱 버티기 — 해외 고수익 취업 유인 (play.html 헬퍼를 그대로 쓴다) */
(function () {
  var st = document.createElement('style');
  st.textContent = '.abf{background:#fff}.abf .hd{position:absolute;top:calc(env(safe-area-inset-top) + 34px);left:0;right:0;padding:10px 16px;font-size:19px;font-weight:800;border-bottom:1px solid #eee}' +
    '.abf .post{position:absolute;top:calc(env(safe-area-inset-top) + 86px);left:0;right:0;padding:12px 16px}' +
    '.abf .who{display:flex;align-items:center;gap:8px;font-size:14px;font-weight:700}.abf .who i{width:32px;height:32px;border-radius:50%;background:#d9dde3}.abf .who small{font-weight:400;color:#888;font-size:12px;margin-left:auto}' +
    '.abf .img{margin-top:10px;background:#0f3b5f;color:#fff;padding:22px 18px;line-height:1.5}.abf .img b{display:block;font-size:22px;letter-spacing:-.5px}.abf .img p{font-size:15px;margin-top:10px}.abf .img span{display:inline-block;margin-top:14px;background:#ffd60a;color:#111;font-weight:800;padding:6px 10px;font-size:14px}' +
    '.abf .tx2{font-size:14px;margin-top:10px;line-height:1.5}.abf .tx2 em{color:#888;font-style:normal}' +
    '.abt{background:#fff;border:1px solid #dfe3e8;padding:10px 12px;min-width:190px;color:#111}.abt small{display:block;font-size:11px;color:#777}.abt b{display:block;font-size:18px;margin:2px 0}.abt span{font-size:12px;color:#555}' +
    '.abr{background:#1b1c1f}.abr .pp{position:absolute;top:calc(env(safe-area-inset-top) + 90px);left:24px;right:24px;background:#f4f1ea;color:#222;padding:18px 16px;font-size:14px;line-height:1.7;transform:rotate(-1deg)}.abr .pp b{display:block;font-size:13px;color:#777;margin-bottom:6px}';
  document.head.appendChild(st);
})();

SC.abroad = { id: 'abroad', noTaunt: true, title: '해외 고수익 취업', intro: '실제 피해 사례를 그대로 옮겼어요.<br>석 달째 일을 구하고 있어요. 빨리 돈을 모아야 해요.', t0: 21 * 60 + 10,
  bal: '출국 안 함', bank: '출국 기록', acct: 'M●●●●4471', who: '내 여권',
  safeTx: [['해외 채용 광고', '12/11 · SNS', '', '', 0]],
  lostTx: function () { return []; }, lostTitle: '', lostBal: '', lostSub: '',
  safeSub: '밤 9시 10분, 광고 하나', lostP: '', safeP: '해외 취업은 코트라 해외취업 헬프데스크의 기업정보 확인 서비스로 회사부터 확인하면 돼요.',
  shareLost: function () { return '해외 고수익 취업 광고 하나로 ' + S.shareTxt + '. 너는 안 넘어갈 수 있어?'; }, shareSafe: '해외 고수익 취업 미끼, 끝까지 안 넘어갔다. 너는?',
  help: '<b>해외에서 위험에 처했다면</b> 외교부 영사콜센터(+82-2-3210-0404, 24시간)에 연락하세요. 가족과 연락이 끊겼다면 112와 영사콜센터에 함께 알리세요. 해외 취업 공고는 정부 해외취업 사이트 월드잡플러스에서 찾고, 회사가 진짜인지는 코트라 해외취업 헬프데스크의 기업정보 확인 서비스로 물어볼 수 있어요.' };

Object.assign(CLUE, {
  ab_ad: ['"경력·어학 무관, 월 650만 원"', '경력도 말도 필요 없는데 보수가 높고 항공권까지 준다면 먼저 의심해요. 감금 피해 상당수가 이런 SNS 광고에서 시작해요.'],
  ab_noname: ['회사 이름은 "도착하면"', '정식 회사는 이름과 주소를 숨기지 않아요. 알려 주지 않으면 확인할 수 없는 곳이에요.'],
  ab_check: ['기업정보 확인 서비스로 조회', '코트라 기업정보 확인 서비스로 물어보니 그 회사는 확인되지 않았어요.'],
  ab_oneway: ['편도 항공권', '돌아오는 표 없이 편도만 끊어 주는 건 돌아올 길을 막으려는 거예요.'],
  ab_family: ['가족에게 회사 정보 보내기', '가족에게 회사 이름과 주소를 보내 같이 찾아봤더니 아무 데서도 나오지 않았어요. 혼자 결정하지 않은 게 컸어요.'],
  ab_passport: ['"비자 처리"라며 걷어 간 여권', '여권과 휴대폰을 맡기라는 건 붙잡아 두려는 거예요. 여권은 누구에게도 넘기지 않아요.']
});

function abRes(lost, ending) {
  sceneResult(lost, ending);
  var r = $('.res'); if (!r) return;
  var tb = $('.tabs', r); if (tb) tb.remove();
  var dd = $('.dd', r); if (dd) dd.textContent = '지난 기록';
}

async function abroadSafe(where) {
  clearCap(); say.hidden = true;
  if (where === 'check') {
    webPage('해외취업 헬프데스크', '<div><div class="gnb"><b style="color:#173b7a">해외취업 기업정보 확인</b><span>구인 기업 조회</span></div><h2>조회 결과</h2><p class="msg2" style="color:#b42020">입력하신 회사로 등록된 구인 정보가 없습니다.</p><div class="ft"></div></div>');
    await wait(900);
    await line('', '나오는 회사가 없었다. 매니저에게 답하지 않고 차단했다.', 2600, { box: true });
    clearCap(); clue('ab_check', true); return abRes(0, '회사부터 찾아봤어요');
  }
  if (where === 'family') {
    await line('', '엄마와 아빠가 회사 이름을 찾아봤지만 아무 데서도 나오지 않았다. 출국은 하지 않았다.', 3000, { box: true });
    clearCap(); clue('ab_family', true); return abRes(0, '가족과 같이 확인했어요');
  }
  show(h('<div class="scr nt"><div class="ls"><b>9:11</b><span>12월 11일 목요일</span></div></div>'));
  await line('', '광고를 넘겼다. 그런 돈을 그냥 주는 곳은 없다.', 2400, { box: true });
  clearCap(); clue('ab_ad', true); abRes(0, '광고를 넘겼어요');
}

RUN.abroad = async function () {
  document.title = '보이스피싱 버티기 — 해외 고수익 취업';
  show(h('<div class="scr nt"><div class="ls"><b>9:10</b><span>12월 11일 목요일</span></div></div>'));
  await line('', '밤 9시 10분. 오늘도 불합격 메일을 받았다. SNS를 넘기다 광고 하나가 눈에 걸린다.', 2800, { box: true }); clearCap();
  try {
    show(h('<div class="scr abf"><div class="hd">피드</div><div class="post"><div class="who"><i></i>글로벌잡 매칭<small>광고</small></div>' +
      '<div class="img"><b>해외 IT 고객상담 모집</b><p>월 650만 원 + 성과급<br>경력·어학 무관 · 한국어만 가능하면 OK<br>항공권·숙소·식사 회사 제공</p><span>2주 안 출국 · DM 문의</span></div>' +
      '<p class="tx2">지금 바로 DM 주세요. 이번 달 3명만 뽑습니다 <em>#해외취업 #고수익</em></p></div></div>'), true);
    clue('ab_ad', false);
    var a = await ask(['[DM으로 문의하기]', '[조건이 너무 좋다, 넘기기]'], 0, true);
    if (a === 1) { clues.pop(); throw new Stop('skip'); }
    var el = sceneGroup('해외 채용 매니저 제이');
    gsay(el, '나', '광고 보고 연락드려요. 경력이 없어도 되나요?', 1);
    await feed(el, [
      ['해외 채용 매니저 제이', '네! 동남아 지사 한국 고객 상담 자리예요. 한국어만 하시면 돼요', 1500, 1],
      ['해외 채용 매니저 제이', '면접은 여기서 간단히 끝나요. 합격하면 항공권은 회사가 끊어 드려요', 1500],
      ['해외 채용 매니저 제이', '여권 사진이랑 연락처만 보내 주세요. 회사 이름은 보안상 도착하시면 알려 드려요', 1600]
    ]);
    clue('ab_noname', false);
    var b = await ask(['[여권 사진 보내기]', '[회사 이름과 주소부터 알려 달라고 하기]'], 0, true);
    if (b === 1) {
      gsay(el, '나', '회사 이름이랑 주소부터 알려 주실 수 있어요?', 1);
      await feed(el, [['해외 채용 매니저 제이', '현지 법인이라 한국에선 검색 안 돼요 ㅎㅎ 지원자가 많아서 오늘까지 결정해 주셔야 해요', 1600, 1]]);
      var b2 = await ask(['[놓치기 싫다, 여권 사진 보내기]', '[코트라 기업정보 확인 서비스로 회사 조회하기]'], 0, true);
      if (b2 === 1) { clues.pop(); clue('ab_noname', true); throw new Stop('check'); }
    }
    gsay(el, '나', '<span style="display:grid;place-items:center;width:150px;height:96px;background:#d9dde3;border-radius:6px;color:#667;font-size:12px">여권 사진</span>', 1);
    await feed(el, [
      ['해외 채용 매니저 제이', '합격이에요! 축하드려요 👏 항공권 보내 드릴게요', 1800, 2],
      ['해외 채용 매니저 제이', '<div class="abt"><small>전자 항공권</small><b>ICN → ○○</b><span>12/18 (목) 23:40 · 편도</span></div>', 1400]
    ]);
    clue('ab_oneway', false);
    setClock(clock + 20);
    await headsUp('메시지', '엄마', '어디 회사라고? 회사 이름이랑 주소 보내 봐. 아빠가 찾아본대');
    clue('ab_family', false);
    var c = await ask(['"보안상 안 알려 준대. 괜찮아, 걱정 마"', '[받은 내용을 엄마한테 다 보내고 같이 확인하기]'], 0, true);
    if (c === 1) { clues.pop(); clues.pop(); clue('ab_oneway', true); throw new Stop('family'); }
    show(h('<div class="scr nt"><div class="ls"><b>11:40</b><span>12월 18일 목요일</span></div></div>'));
    await line('', '12월 18일 밤. 편도 항공권으로 출국했다.', 2400, { box: true });
    show(h('<div class="scr abr"></div>'));
    await line('', '공항에 마중 나온 남자가 "비자 처리에 필요하다"며 여권과 휴대폰을 걷어 갔다.', 3000, { box: true });
    clue('ab_passport', false);
    await line('', '차로 다섯 시간을 달려 담장 높은 건물에 도착했다. 문 앞에 경비가 서 있다.', 3000, { box: true });
    clearCap();
    show(h('<div class="scr abr"><div class="pp"><b>오늘 외울 대본</b>"안녕하세요, ○○지방검찰청 수사관입니다. 본인 명의 통장이 사기 사건 증거물로 압수됐어요…"</div></div>'));
    await line('관리자', '항공권, 숙소, 소개비 합쳐서 2,800만 원. 네 빚이야. 다 갚을 때까지 여기서 전화 돌린다.', 0, { box: true });
    var d = await ask(['[시키는 대로 전화 걸기]', '[몰래 챙겨 온 예전 폰으로 영사콜센터에 연락하기]'], 0, true);
    clearCap();
    var rows = [['빚 2,800만 원', '12/19 · 항공권·숙소·소개비', '', '', 1], ['여권·휴대폰 빼앗김', '12/19 · 현지 공항', '', '', 1], ['편도 항공권', '12/18 · 회사가 끊어 줌', '', '', 0]];
    if (d === 0) {
      await line('', '하루 열네 시간, 한국에 전화를 걸었다. 빚은 줄지 않고 "벌금"으로 늘기만 했다.', 3000, { box: true });
      S.lostTitle = '사기 조직에 묶였어요'; S.lostBal = '귀국 못 함'; S.lostSub = '광고를 본 지 3주 만에';
      S.lostP = '빚을 갚으라며 보이스피싱 전화를 걸게 했어요. 그 전화에 누군가 돈을 잃었고, 나도 처벌받을 수 있어요.';
      S.shareTxt = '사기 조직에 묶였다';
    } else {
      await line('', '영사콜센터에 위치를 보냈다. 열하루 뒤, 현지 경찰과 함께 그 건물을 나올 수 있었다.', 3200, { box: true });
      rows.unshift(['귀국', '1/1 · 현지 경찰 동행', '', '', 0], ['영사콜센터 연락', '12/21 · 위치 전달', '', '', 0]);
      S.lostTitle = '열하루 만에 빠져나왔어요'; S.lostBal = '귀국'; S.lostSub = '광고를 본 지 3주 만에';
      S.lostP = '연락이 닿아 돌아왔지만 여권과 짐은 잃었어요. 해외에서 위험하면 영사콜센터에 바로 연락하면 돼요.';
      S.shareTxt = '해외에 갇혔다가 겨우 돌아왔다';
    }
    clearCap();
    S.lostTx = function () { return rows; };
    abRes(1);
  } catch (e) {
    if (e instanceof Stop) return abroadSafe(e.where);
    throw e;
  }
};

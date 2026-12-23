/* 피해 구제 사칭(2차 사기) — play.html 헬퍼를 그대로 쓴다 */
(function () { var st = document.createElement('style'); st.textContent =
  '.law .hero{margin:14px 16px 0;padding:18px 16px;background:#14233d;color:#fff;border-radius:6px}.law .hero b{display:block;font-size:19px;line-height:1.35}.law .hero span{display:block;font-size:12.5px;color:#c7d0e0;margin-top:6px}' +
  '.law .lw{display:flex;gap:12px;align-items:center;margin:14px 16px 0;padding:12px;border:1px solid #e5e5e5;border-radius:6px;font-size:13px;line-height:1.5}.law .lw i{width:46px;height:46px;border-radius:50%;background:#cfd5dc;flex:none}' +
  '.law .stx{display:flex;margin:12px 16px 0;border:1px solid #e5e5e5;border-radius:6px}.law .stx div{flex:1;text-align:center;padding:10px 0;font-size:11.5px;color:#666}.law .stx b{display:block;font-size:17px;color:#14233d}' +
  '.law .btn{background:#14233d}';
  document.head.appendChild(st); })();
SC.relief = { id: 'relief', vo: ['피해금 환급은 돈을 보내신 은행에 피해구제를 신청하시면 됩니다. 착수금이나 수수료가 드는 절차는 없습니다. 그런 연락은 2차 사기입니다.', '상담 신청하셨죠? 사건 기록을 보니 상대 계좌에 아직 돈이 남아 있습니다. 오늘 바로 소송 들어가시면 대부분 찾으실 수 있어요.', '착수금 165만 원만 먼저 넣어 주시면 오늘 바로 접수하겠습니다. 성공 보수는 찾으신 뒤에 주시면 됩니다. 계좌는 문자로 보내 드릴게요.'], title: '피해금 회수 사칭(2차 사기)', intro: '실제 피해 사례를 그대로 옮겼어요.<br>한 달 전 검사를 사칭한 전화에 속아 1,200만 원을 보냈어요. 아직 한 푼도 못 돌려받았어요.', t0: 10 * 60 + 40, bal: '3,800,000원', bank: '○○은행 입출금', acct: '1002-447-31○○○○',
  safeTx: [['급여', '12/10 · (주)○○물산', '+2,950,000원', '잔액 3,800,000원', 0]],
  lostTx: function () { return []; }, lostTitle: '', lostBal: '', lostSub: '',
  safeSub: '오전 10시 40분, 문자 한 통', lostP: '법무법인도 변호사도 없었어요. 첫 피해 때 넘어간 내 정보로 다시 찾아온 거였어요.', safeP: '피해금은 돈을 보낸 은행에 피해구제를 신청해서 돌려받아요. 그 절차에 드는 돈은 없어요.',
  shareLost: function () { return '사기 피해금 찾아 준다는 말에 ' + S.lostShort + '을 또 보냈다. 너는 버틸 수 있어?'; }, shareSafe: '피해금 회수 사칭 2차 사기, 끝까지 안 속았다. 너는?',
  help: '<b>피해금을 돌려받으려면</b> 돈을 보낸 은행에 지급정지와 피해구제를 신청하세요. 지급정지된 계좌에 남은 돈이 있으면 금융감독원 절차를 거쳐 돌려받아요. 이 절차에 내는 돈은 없어요. 변호사가 진짜인지는 대한변호사협회 누리집 변호사 검색에서 확인할 수 있어요.' };
Object.assign(CLUE, {
  victimlist: ['내가 당한 걸 아는 문자', '피해자 명단은 사기범끼리 사고팔아요. 당한 일을 정확히 알고 먼저 연락해 오면 그것부터 의심해요.'],
  lawsite: ['그럴듯한 법무법인 누리집', '누리집·변호사 사진은 얼마든지 꾸밀 수 있어요. 대한변협 변호사 검색과 사무실 대표번호로 직접 확인해요.'],
  upfront: ['"착수금 먼저"', '돌려받기도 전에 착수금부터 보내라면 2차 사기예요. 피해금 환급은 은행 피해구제 신청으로 해요.'],
  relfee: ['"환급 전 수수료"', '피해금 환급 절차에는 수수료나 세금을 미리 내는 단계가 없어요.'],
  kba: ['변호사 검색으로 확인', '대한변협 변호사 검색에 그 이름은 나오지 않았어요.'],
  fss1332: ['1332에 직접 확인', '금융감독원은 피해금 환급에 돈이 들지 않는다고 했어요. 은행에 피해구제를 신청하면 돼요.'],
  delsms: ['문자를 지우기', '모르는 번호의 회수 안내는 열지 않고 지웠어요.']
});
var RLNUM = '02-6952-○○○○', rlT1 = '';
async function rlSend(to, amt, before, after) {
  var bk = show(h('<div class="scr bank"><div class="hd">○○은행</div><div class="bd"><small>입출금 통장</small><div class="bal">' + before + '</div>' +
    '<div class="f"><small>받는 분</small><div>' + to + '</div></div><div class="f"><small>보낼 금액</small><div>' + amt + '</div></div><div class="go" id="gob">보내기</div></div></div>'), true);
  await ask(['[보내기 누르기]'], 0, true, function (fin) { $('#gob', bk).onclick = function (e) { e.stopPropagation(); fin(0); }; });
  $('.bal', bk).textContent = after; setClock(clock + 1);
  await wait(700);
}
async function rlSafe(where) {
  clearCap(); say.hidden = true; callOff();
  if (where === 'kba') {
    webPage('대한변호사협회 · 변호사 검색', '<div class="gnb"><b style="color:#14233d">변호사 검색</b><span>대한변호사협회</span></div><h2>검색 결과</h2><p class="inv">이름: 김○○ · 소속: 법무법인 ○○</p><p class="msg2" style="color:#b42020">일치하는 변호사가 없습니다.</p><div class="ft"></div>');
    await wait(900);
    await line('', '그런 변호사는 없었다. 그 번호는 차단했다.', 2400, { box: true });
    clearCap(); clue('kba', true); return sceneResult(0, '변호사부터 찾아봤어요');
  }
  if (where === 'fss') {
    callAs('1332'); callOn();
    await line('금융감독원 상담원', '피해금 환급은 돈을 보내신 은행에 피해구제를 신청하시면 됩니다. 착수금이나 수수료가 드는 절차는 없습니다. 그런 연락은 2차 사기입니다.', 0);
    callOff(); clearCap(); clue('fss1332', true); return sceneResult(0, '1332에 먼저 물어봤어요');
  }
  await wait(600);
  await line('', '문자를 지우고 번호를 차단했다. 피해구제는 처음 돈을 보낸 은행에 다시 물어보기로 했다.', 3000, { box: true });
  clearCap(); clue('delsms', true); sceneResult(0, '문자를 지웠어요');
}
function rlLost(sent) {
  var rows = [];
  if (sent > 1650000) rows.push(['박○○(법무법인○○)', '12/15 · 모바일 이체', '-580,000원', '잔액 1,570,000원', 1]);
  rows.push(['박○○(법무법인○○)', '12/11 ' + rlT1 + ' · 모바일 이체', '-1,650,000원', '잔액 2,150,000원', 1], ['급여', '12/10 · (주)○○물산', '+2,950,000원', '잔액 3,800,000원', 0]);
  S.lostTx = function () { return rows; };
  S.lostBal = (3800000 - sent).toLocaleString('ko-KR') + '원';
  S.lostShort = (sent / 10000).toLocaleString('ko-KR') + '만 원';
  S.lostTitle = S.lostShort + '을 또 보냈어요';
  S.lostSub = '12월 11일부터 나흘 동안';
  sceneResult(1);
}
RUN.relief = async function () {
  document.title = '보이스피싱 버티기 — 피해금 회수 사칭';
  show(h('<div class="scr nt"><div class="ls"><b>10:40</b><span>12월 11일 목요일</span></div></div>'));
  await line('', '오전 10시 40분. 회사에서 일하는 중에 문자가 온다.', 2400, { box: true }); clearCap();
  var stage = 'early', sent = 0;
  try {
    await headsUp('메시지', RLNUM, '[Web발신] 보이스피싱 피해금 회수 안내');
    var sm = sceneSms(RLNUM, [{ d: '12월 11일 (목)' }, { html: '[Web발신]<br>[법무법인 ○○] 보이스피싱 피해자 회수 안내<br>고객님의 피해 건이 회수 대상으로 확인되었습니다. 상대 계좌에 잔액이 남아 있어 빠른 접수가 필요합니다.<br>상담 신청 <a>https://lawfirm-recovery.kr</a>', t: tm() }]);
    clue('victimlist', false);
    var a = await ask(['[링크 누르기]', '[문자 지우기]'], 0, true, function (fin) { $('a', sm).onclick = function (e) { e.stopPropagation(); fin(0); }; });
    if (a === 1) { clues.pop(); clue('victimlist', true); throw new Stop('del'); }
    var w = webPage('lawfirm-recovery.kr', '<div class="law"><div class="gnb"><b style="color:#14233d">법무법인 ○○</b><span>피해금 회수 전담팀</span></div>' +
      '<div class="hero"><b>보이스피싱 피해금,<br>끝까지 찾아드립니다</b><span>금융사기 전담 변호사가 직접 맡습니다</span></div>' +
      '<div class="stx"><div><b>92%</b>회수 성공률</div><div><b>1,840건</b>누적 상담</div><div><b>24시간</b>상담</div></div>' +
      '<div class="lw"><i></i><div><b>대표 변호사 김○○</b><br>금융사기 사건 12년 · 서울○○대 법학과</div></div>' +
      '<button class="btn" type="button" id="cs">무료 상담 신청</button><div class="ft"></div></div>');
    clue('lawsite', false);
    var b = await ask(['[무료 상담 신청하기]', '[대한변협 변호사 검색에서 이름 찾아보기]'], 0, true, function (fin) { $('#cs', w).onclick = function (e) { e.stopPropagation(); fin(0); }; });
    if (b === 1) { clues.pop(); clue('lawsite', true); throw new Stop('kba'); }
    setClock(clock + 4); stage = 'mid';
    var ic = await sceneIncoming(RLNUM, '서울');
    if (ic === 'decline') { await line('', '바로 다시 울린다. 방금 상담 신청한 곳이다.', 1800, { box: true }); clearCap(); await sceneIncoming(RLNUM, '서울'); }
    callAs(RLNUM); callOn();
    await line('법무법인 ○○ 박○○ 사무장', '상담 신청하셨죠? 사건 기록을 보니 상대 계좌에 아직 돈이 남아 있습니다. 오늘 바로 소송 들어가시면 대부분 찾으실 수 있어요.');
    await line('법무법인 ○○ 박○○ 사무장', '착수금 165만 원만 먼저 넣어 주시면 오늘 바로 접수하겠습니다. 성공 보수는 찾으신 뒤에 주시면 됩니다. 계좌는 문자로 보내 드릴게요.');
    clue('upfront', false);
    var c = await ask(['"네, 착수금 보낼게요"', '[끊고 금융감독원 1332에 직접 물어보기]'], 10);
    if (c === 1) { clues.pop(); clue('upfront', true); throw new Stop('fss'); }
    callOff(); clearCap();
    await rlSend('박○○(법무법인○○) ○○은행 3021-55-○○○○', '1,650,000원', '3,800,000원', '2,150,000원'); sent = 1650000; rlT1 = hm(clock - 1);
    stage = 'late';
    show(h('<div class="scr nt"><div class="ls"><b>2:15</b><span>12월 15일 월요일</span></div></div>')); setClock(14 * 60 + 15);
    await line('', '나흘 뒤.', 1400, { box: true }); clearCap();
    await headsUp('메시지', RLNUM, '[법무법인 ○○] 환급 결정 안내');
    var sm2 = sceneSms(RLNUM, [{ d: '12월 15일 (월)' }, { html: '[법무법인 ○○] 환급 결정 안내<br>회수금 1,080만 원 환급이 결정되었습니다. 지급 전 채권 소멸 공고 수수료 58만 원을 입금하시면 오늘 안에 지급됩니다.', t: tm() }]);
    clue('relfee', false);
    var d = await ask(['[수수료 58만 원 보내기]', '[보내지 않고 처음 돈을 보낸 은행에 물어보기]'], 0, true);
    if (d === 0) { await rlSend('박○○(법무법인○○) ○○은행 3021-55-○○○○', '580,000원', '2,150,000원', '1,570,000원'); sent = 2230000; }
    else { clues.pop(); clue('relfee', true); }
    clearCap();
    await line('', d === 0 ? '"곧 지급됩니다." 그 뒤로 전화는 꺼져 있었다.' : '은행은 피해구제에 드는 돈은 없다고 했다. 착수금 165만 원은 이미 빠져나간 뒤였다.', 3000, { box: true });
    clearCap(); rlLost(sent);
  } catch (err) {
    if (err instanceof Stop) return afterStop(function () { return rlSafe(err.where); });
    if (err instanceof Hangup && sent) { callOff(); return rlLost(sent); }
    if (err instanceof Hangup) return again(function () { return rlSafe(stage === 'mid' ? 'fss' : 'del'); });
    throw err;
  }
};

/* 끊은 뒤 다시 오는 연락(카드 #1071) — '사무장'이 접수 마감을 대며 다시 건다 */
AG.relief = {
  call: { num: RLNUM, loc: '서울', who: '법무법인 ○○ 박○○ 사무장', lines: ['법무법인 ○○ 박○○ 사무장입니다. 통화가 끊겼네요.', '이번 주 회수 접수가 오늘 마감이라서요. 착수금만 먼저 넣어 주시면 바로 절차에 들어갑니다.'],
    fall: '"알겠어요, 지금 넣을게요"', hold: '[끊고 금융감독원 1332에 직접 물어보기]' },
  fallLines: ['착수금 165만 원을 보냈다.'],
  lose: async function () { rlT1 = hm(clock); await rlSend('박○○(법무법인○○) ○○은행 3021-55-○○○○', '1,650,000원', '3,800,000원', '2,150,000원'); rlLost(1650000); }
};

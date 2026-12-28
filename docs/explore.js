/* 나뭇잎 섬 탐험 수행 - 규칙과 표 (웹 버전)
 *
 * 1. 네 곳(설산 동굴 · 사막 유적 · 깊은 숲 · 난파선)으로 떠나는 선택형 탐험. 하루의 채비 3개 가운데 1개를 쓴다.
 * 2. 한 번에 다섯 걸음: 사건 → 사건 → 야영 → 사건 → 지킴이, 그다음 보물상자.
 * 3. 사건마다 능력치 접근 두 가지와 물러서기가 있다. 성공 확률을 그대로 보여 주고 그대로 굴린다.
 *    굴림은 떠날 때 정한 씨앗으로 정해져서, 같은 걸음의 같은 선택은 언제 불러와도 같은 결과다.
 * 4. 실패하면 기력만 줄고, 기력이 다하면 마을로 돌아온다. 그때까지 얻은 재료는 모두 남는다.
 * 5. 능력치·스트레스·육성 날짜·트로피는 바꾸지 않는다.
 *
 * 여기에는 계산과 문구만 있고 화면·입력·저장은 game.js 가 맡는다.
 * 데스크톱 버전의 src/explore.rs 와 반드시 같은 값을 내야 한다.
 * (tools/balance_check.mjs 가 데스크톱의 --explore-dump 출력과 parityDump() 를 비교한다.)
 */
(function (root) {
  'use strict';
  /** 벨 액수는 어디서나 세 자리마다 쉼표를 찍는다 (윗줄의 벨 표시와 같은 모양) */
  function fmtBell(n) { return String(Math.trunc(Number(n) || 0)).replace(/\B(?=(\d{3})+(?!\d))/g, ','); }

  const node = typeof module !== 'undefined' && module.exports && typeof require === 'function';
  const B = node ? require('./balance.js') : root.LeafBalance;
  const LK = node ? require('./craft.js') : root.LeafCraft;

  const PLACE_COUNT = 4;
  const TREASURE_COUNT = 12;
  /** 하루의 채비 */
  const PREP_PER_DAY = 3;
  const ENERGY_MAX = 3;
  /** 걸음: 0·1 사건, 2 야영, 3 사건, 4 지킴이, 5 보물상자 */
  const STEP_CAMP = 2;
  const STEP_GUARD = 4;
  const STEP_CHEST = 5;
  /** 발자국(성공한 걸음)의 최대 */
  const MARK_MAX = 4;
  const CHANCE_MIN = 0.10;
  const CHANCE_MAX = 0.95;
  /** 능력치가 확률에 더하는 최대값 (eff 에 곱한다) */
  const STAT_WEIGHT = 0.55;
  /** 지킴이 걸음의 확률 감소 */
  const GUARD_PENALTY = 0.08;
  /** 상자: [재료 개수, 보물 확률] (작은 · 보통 · 큰) */
  const CHEST_MATS = [1, 2, 3];
  const CHEST_TREASURE = [0.15, 0.35, 0.60];
  const CHEST_NAMES = ['작은 상자', '보통 상자', '큰 상자'];
  /** 큰 상자에서 별조각이 나올 확률 */
  const CHEST_STAR = 0.25;
  /** 보물을 다 찾은 곳의 상자가 보물 대신 주는 벨 */
  const DUP_BELLS = 40;
  /** 보물 보상: 처음 찾을 때의 스탬프 · 한 곳 3가지의 벨 · 12가지의 벨과 스탬프 */
  const FIND_STAMPS = 1;
  const SET_BELLS = 300;
  const ALL_BELLS = 1000;
  const ALL_STAMPS = 5;
  const COUNT_MAX = 999999;
  const DAY_NO_MAX = 9999999;
  const STAT_NAMES = ['체력', '지성', '감성', '매력', '사교', '기품'];
  /** 다섯 걸음의 이름 */
  const STEP_NAMES = ['길', '길', '야영', '길', '지킴이'];
  /** 실패했을 때 돌아오는 곳 (마을 광장, 타일) */
  const HOME_SPOT = [31.0, 27.6];

  // 사건: t 제목, d 글, o 접근 두 가지 [버튼 글, 능력치, 성공 글, 실패 글]
  const PLACES = [
    {
      name: '설산 동굴', region: 'north', stars: 3, base: 0.34, stats: [5, 1, 0], spot: [44.5, 7.5], stand: [43.5, 8.2],
      loot: [[2, 0.8], [0, 0.2]], chest: [80, 160, 260], color: [126, 176, 226],
      intro: '눈보라 너머로 푸르게 빛나는 동굴이 입을 벌리고 있어요.',
      events: [
        { t: '미끄러운 얼음 바닥', d: '바닥이 거울처럼 꽁꽁 얼어 있어요. 한 발만 잘못 디뎌도 쭉 미끄러질 것 같아요.', o: [
          ['살금살금 건너기', 5, '발끝으로 사뿐사뿐, 얼음 위를 춤추듯 건넜어요.', '쿵! 엉덩방아를 찧었어요. 조금 아프지만 괜찮아요.'],
          ['힘으로 버티며 걷기', 0, '다리에 힘을 꽉 주고 한 걸음씩 건넜어요.', '다리가 후들거려 벽을 붙잡고 겨우 건넜어요.']] },
        { t: '잠자는 눈곰', d: '커다란 눈곰이 길 한가운데에서 드르렁 코를 골아요. 깨우면 미안할 것 같아요.', o: [
          ['숨죽여 지나가기', 5, '숨을 꾹 참고 지나갔어요. 눈곰은 좋은 꿈을 꾸는 듯 웃었어요.', '재채기가 나와 버렸어요! 눈곰이 뒤척이는 바람에 한참 기다렸어요.'],
          ['돌아가는 길 찾기', 1, '벽의 바람 자국을 읽어 옆 굴을 찾아냈어요.', '옆 굴은 막다른 길이었어요. 헛걸음에 힘이 빠졌어요.']] },
        { t: '얼음 거울의 방', d: '사방의 얼음에 내 모습이 비쳐서 어느 쪽이 진짜 길인지 모르겠어요.', o: [
          ['진짜 길 가려내기', 1, '입김이 흘러가는 쪽이 진짜 길! 단번에 찾았어요.', '거울에 이마를 콩 부딪혔어요. 길은 반대쪽이었어요.'],
          ['우아하게 미끄러져 가기', 5, '빙글 한 바퀴 돌며 미끄러지니 길이 저절로 보였어요.', '빙글빙글 돌다 어지러워져서 잠깐 주저앉았어요.']] },
        { t: '눈 무더기에 막힌 길', d: '천장에서 떨어진 눈이 길을 꽉 막고 있어요.', o: [
          ['눈 치우기', 0, '영차영차! 눈을 퍼내 사람 하나 지나갈 길을 냈어요.', '퍼내도 퍼내도 끝이 없어요. 손이 꽁꽁 얼었어요.'],
          ['바람구멍 찾기', 1, '바람이 새는 틈을 찾아 살짝 미니 눈이 스르르 무너졌어요.', '틈을 잘못 짚어 눈을 뒤집어썼어요. 앗, 차가워!']] },
        { t: '고드름 숲', d: '머리 위에 고드름이 주렁주렁 매달려 있어요. 큰 소리를 내면 떨어질지도 몰라요.', o: [
          ['조용히 지나가기', 5, '발소리 하나 없이 지나갔어요. 고드름이 반짝 인사했어요.', '발밑의 얼음이 뽀득! 작은 고드름이 톡 떨어져 깜짝 놀랐어요.'],
          ['재빨리 달려 지나가기', 0, '한달음에 통과! 뒤에서 고드름이 짤랑 소리를 냈어요.', '달리다 미끄러져 눈 더미에 폭 빠졌어요.']] },
      ],
      guard: { t: '지킴이: 눈보라 정령', d: '보물방 앞에서 작은 눈보라 정령이 뱅글뱅글 돌며 길을 막아요. "여긴 추운 걸 잘 참는 친구만 지나갈 수 있어!"', o: [
        ['맞서 버티기', 0, '눈보라 속에서 꿋꿋이 버티자 정령이 "제법인걸!" 하며 길을 열어 줬어요.', '눈보라에 밀려 뒤로 데굴 굴렀어요. 정령이 미안한 듯 눈을 털어 줬어요.'],
        ['공손히 길을 청하기', 5, '정중하게 인사하자 정령이 수줍게 눈꽃 한 송이를 건네고 비켜 줬어요.', '인사하다 이가 딱딱 떨려 말이 꼬였어요. 정령이 고개를 갸웃했어요.']] },
      treasures: ['얼어붙은 종', '눈사람의 단추', '겨울잠 곰의 담요'],
    },
    {
      name: '사막 유적', region: 'west', stars: 2, base: 0.40, stats: [0, 1, 3], spot: [10.5, 33.2], stand: [10.5, 34.3],
      loot: [[3, 0.8], [0, 0.2]], chest: [70, 140, 230], color: [226, 176, 106],
      intro: '모래 언덕 사이로 오래된 돌기둥과 아치가 고개를 내밀고 있어요.',
      events: [
        { t: '무거운 돌문', d: '문양이 새겨진 커다란 돌문이 굳게 닫혀 있어요.', o: [
          ['힘껏 밀기', 0, '으랏차! 돌문이 드르륵 소리를 내며 열렸어요.', '온 힘을 다했지만 꿈쩍도 안 해요. 어깨가 뻐근해요.'],
          ['문양 맞추기', 1, '해와 달의 문양을 차례로 누르자 문이 스르르 열렸어요.', '순서가 틀렸나 봐요. 문에서 모래가 푸스스 쏟아졌어요.']] },
        { t: '모래에 묻힌 통로', d: '통로가 모래로 반쯤 차 있어요. 저 너머에서 바람 소리가 들려요.', o: [
          ['모래 퍼내기', 0, '두 손으로 부지런히 퍼내 기어갈 틈을 만들었어요.', '퍼낸 만큼 다시 흘러내려요. 땀이 뻘뻘 나요.'],
          ['바람길 찾기', 1, '깃털을 띄워 바람이 통하는 샛길을 찾아냈어요.', '깃털이 제자리에서만 뱅뱅 돌아요. 한참을 헤맸어요.']] },
        { t: '장난꾸러기 사막여우', d: '사막여우가 열쇠처럼 생긴 돌조각을 물고 깡충깡충 달아나요.', o: [
          ['재주로 눈길 끌기', 3, '빙그르 재주를 넘자 여우가 넋을 놓고 보다가 돌조각을 내려놓았어요.', '여우가 하품을 하더니 더 멀리 가 버렸어요. 한참 쫓아다녔어요.'],
          ['달리기 시합', 0, '모래 언덕 끝까지 달리기 시합! 이기자 여우가 깨끗이 돌조각을 내줬어요.', '여우가 훨씬 빨라요. 숨이 턱까지 찼어요.']] },
        { t: '해시계의 방', d: '천장의 구멍으로 햇빛이 들어와 바닥의 눈금을 비춰요. 도마뱀 문지기가 꾸벅꾸벅 졸고 있어요.', o: [
          ['그림자 셈하기', 1, '그림자가 가리키는 눈금을 밟자 숨은 문이 열렸어요.', '눈금을 하나 잘못 셌어요. 바닥이 덜컹해서 깜짝 놀랐어요.'],
          ['도마뱀 문지기에게 인사하기', 3, '환하게 인사하자 도마뱀이 꼬리로 숨은 문을 톡톡 가리켜 줬어요.', '도마뱀이 "지금은 낮잠 시간이야" 하고 돌아누웠어요.']] },
        { t: '흔들리는 돌다리', d: '깊은 틈 위에 돌다리가 놓여 있어요. 몇몇 돌은 흔들흔들해요.', o: [
          ['단숨에 건너뛰기', 0, '도움닫기를 해서 훌쩍! 반대편에 가볍게 내려섰어요.', '발이 조금 모자랐어요. 가장자리를 붙잡고 겨우 올라왔어요.'],
          ['튼튼한 돌 골라 밟기', 1, '이끼가 낀 오래된 돌만 골라 밟아 무사히 건넜어요.', '고른 돌이 기우뚱! 식은땀을 흘리며 되돌아왔어요.']] },
      ],
      guard: { t: '지킴이: 모래 골렘', d: '보물방 앞에 모래 골렘이 팔짱을 끼고 서 있어요. "지나가려면 나를 넘어야 한다!"', o: [
        ['밀어내기 시합', 0, '영차! 골렘이 한 발 물러나더니 껄껄 웃으며 길을 비켜 줬어요.', '꿈쩍도 안 해요. 골렘이 모래를 털어 주며 다시 해 보래요.'],
        ['수수께끼 맞히기', 1, '정답! 골렘이 박수를 치자 모래가 폴폴 날렸어요.', '아깝게 틀렸어요. 골렘이 힌트를 주려다 말았어요.']] },
      treasures: ['해시계 조각', '모래 속 피리', '낙타 방울'],
    },
    {
      name: '깊은 숲', region: 'east', stars: 1, base: 0.46, stats: [2, 4, 5], spot: [58.5, 36.0], stand: [57.5, 36.4],
      loot: [[4, 0.55], [0, 0.45]], chest: [60, 120, 200], color: [106, 176, 116],
      intro: '속이 빈 큰 나무 너머로 햇빛이 드문드문 내리는 오솔길이 이어져요.',
      events: [
        { t: '길 잃은 아기 여우', d: '아기 여우가 덤불 아래에서 훌쩍이고 있어요. 엄마를 잃어버렸나 봐요.', o: [
          ['달래 주기', 2, '나직이 콧노래를 불러 주자 아기 여우가 눈물을 뚝 그쳤어요. 곧 엄마 여우가 찾아왔어요.', '노래가 낯설었는지 더 크게 울어요. 진땀을 뺐어요.'],
          ['말 걸기', 4, '"같이 찾아보자!" 이야기를 나누며 걷다 보니 엄마 여우를 만났어요.', '아기 여우가 낯을 가려 덤불 속으로 쏙 숨었어요.']] },
        { t: '잠든 올빼미의 나무', d: '길을 덮은 나뭇가지 위에서 올빼미가 낮잠을 자요. 가지 밑으로 지나가야 해요.', o: [
          ['살금살금 지나가기', 5, '깃털 하나 흔들리지 않게 지나갔어요.', '나뭇가지를 밟아 딱! 올빼미가 눈을 번쩍 떠서 한참 사과했어요.'],
          ['자장가 흥얼거리기', 2, '자장가에 올빼미가 더 깊이 잠들었어요. 편하게 지나갔어요.', '음이 삑 올라가 올빼미가 깼어요. "부엉?" 하고 노려봐요.']] },
        { t: '버섯 요정들의 원', d: '동그랗게 돋은 버섯 위에서 작은 요정들이 춤을 추고 있어요. 길은 그 한가운데를 지나가요.', o: [
          ['인사 건네기', 4, '"안녕! 춤이 참 멋지다!" 요정들이 깔깔 웃으며 길을 내줬어요.', '요정들이 수줍어서 버섯 뒤로 숨어 버렸어요. 한참 기다렸어요.'],
          ['예의 바르게 돌아가기', 5, '버섯 하나 건드리지 않고 원 바깥으로 조심조심 돌아갔어요.', '옷자락이 버섯을 스쳤어요. 요정들이 "어머!" 하고 놀라서 사과했어요.']] },
        { t: '덩굴에 걸린 다람쥐 우체부', d: '편지 가방을 멘 다람쥐가 덩굴에 걸려 버둥거려요.', o: [
          ['안심시키기', 4, '"괜찮아, 천천히 해 보자." 다람쥐가 차분해지더니 스스로 빠져나왔어요.', '다람쥐가 놀라서 더 버둥거려요. 덩굴이 더 엉켰어요.'],
          ['조심조심 풀어 주기', 5, '덩굴을 한 가닥씩 차분히 풀어 줬어요. 다람쥐가 꾸벅 인사했어요.', '급하게 당기다 덩굴이 손에 감겼어요. 같이 한참 씨름했어요.']] },
        { t: '안개 낀 갈림길', d: '안개가 자욱해서 세 갈래 길이 모두 똑같아 보여요.', o: [
          ['새소리 따라가기', 2, '맑은 새소리가 들리는 쪽으로 걸으니 안개가 걷혔어요.', '메아리를 새소리로 잘못 들었어요. 제자리를 한 바퀴 돌았어요.'],
          ['숲 친구에게 길 묻기', 4, '지나가던 고슴도치가 친절하게 길을 알려 줬어요.', '고슴도치도 길을 몰라 둘이서 한참 헤맸어요.']] },
      ],
      guard: { t: '지킴이: 숲의 큰 사슴', d: '이끼 낀 뿔을 가진 큰 사슴이 숲의 가장 깊은 곳을 지키고 있어요. 조용한 눈으로 이쪽을 바라봐요.', o: [
        ['노래 들려주기', 2, '숲의 노래를 들려주자 사슴이 눈을 감고 듣더니 길을 비켜 줬어요.', '긴장해서 목소리가 떨렸어요. 사슴이 고개를 가만히 저었어요.'],
        ['정중히 인사하기', 5, '깊이 고개 숙여 인사하자 사슴도 뿔을 숙여 답해 줬어요.', '인사하다 발이 미끄러졌어요. 사슴이 조용히 한숨을 쉬었어요.']] },
      treasures: ['반딧불 등잔', '도토리 왕관', '이끼 낀 나침반'],
    },
    {
      name: '난파선', region: 'south', stars: 2, base: 0.40, stats: [3, 4, 2], spot: [33.5, 45.9], stand: [33.5, 45.3],
      loot: [[5, 0.6], [0, 0.4]], chest: [70, 140, 230], color: [96, 176, 206],
      intro: '모래톱에 기울어진 낡은 배 한 척. 돛대 끝에서 깃발 조각이 펄럭여요.',
      events: [
        { t: '갑판의 갈매기 떼', d: '갑판을 갈매기들이 꽉 채우고 있어요. 비켜 줄 생각이 없어 보여요.', o: [
          ['눈길 끌기', 3, '멋지게 모자를 돌리자 갈매기들이 구경하느라 한쪽으로 몰려갔어요.', '갈매기들이 시큰둥해요. 한 마리가 모자를 쪼았어요.'],
          ['과자를 나누며 말 걸기', 4, '과자를 나눠 주며 사정을 말하자 대장 갈매기가 길을 터 줬어요.', '과자만 받아먹고 모른 척해요. 얄미운 갈매기들!']] },
        { t: '문을 막은 소라게', d: '커다란 소라게가 선실 문 앞에 집을 내려놓고 꼼짝도 안 해요.', o: [
          ['집을 칭찬해 주기', 3, '"집이 정말 멋지네요!" 소라게가 으쓱해서 집을 자랑하러 옆으로 나왔어요.', '소라게가 부끄러워 집 속으로 쏙 들어가 버렸어요.'],
          ['사정 이야기하기', 4, '차근차근 이야기하자 소라게가 "그럼 잠깐만이야" 하고 비켜 줬어요.', '소라게가 이야기를 듣다 잠들어 버렸어요. 깨우느라 애먹었어요.']] },
        { t: '삐걱이는 선실', d: '어두운 선실에서 삐걱삐걱 소리가 나요. 커튼 뒤에서 무언가 꼼지락거려요.', o: [
          ['휘파람 불며 들어가기', 2, '밝은 휘파람에 커튼 뒤의 아기 물개가 박자를 맞추며 나왔어요.', '휘파람이 떨려서 더 으스스해졌어요. 아기 물개도 놀랐어요.'],
          ['큰 소리로 인사하기', 4, '"안녕, 누구 있니?" 아기 물개가 반갑게 지느러미를 흔들었어요.', '목소리가 메아리쳐 내가 더 놀랐어요. 한참 문밖에 서 있었어요.']] },
        { t: '물에 잠긴 계단', d: '아래층으로 가는 계단이 발목까지 물에 잠겨 출렁여요.', o: [
          ['뱃노래 박자로 건너기', 2, '뱃노래에 맞춰 물결이 잦아들 때마다 한 칸씩 내려갔어요.', '박자를 놓쳐 물을 첨벙! 신발이 흠뻑 젖었어요.'],
          ['물고기 떼의 눈길 끌기', 3, '반짝이는 단추를 흔들자 물고기 떼가 모여 디딜 곳을 알려 줬어요.', '물고기들이 단추만 구경하고 가 버렸어요.']] },
        { t: '낡은 항해 일지', d: '선반에 물에 번진 항해 일지가 놓여 있어요. 보물방 가는 길이 그려져 있는 것 같아요.', o: [
          ['그림 읽어 내기', 2, '번진 그림의 빛깔을 따라가니 숨은 통로가 보였어요.', '번진 얼룩을 길로 잘못 봤어요. 창고만 한 바퀴 돌았어요.'],
          ['앵무새에게 물어보기', 3, '돛대의 앵무새에게 다정하게 묻자 "왼쪽! 왼쪽!" 하고 알려 줬어요.', '앵무새가 내 말만 따라 해요. "어디야? 어디야?"']] },
      ],
      guard: { t: '지킴이: 선장실의 문어', d: '선장 모자를 쓴 문어가 보물 상자 위에 앉아 있어요. 여덟 다리를 꼬고 이쪽을 살펴봐요.', o: [
        ['멋진 춤 보여 주기', 3, '신나게 춤을 추자 문어가 여덟 다리로 박수를 치며 자리를 내줬어요.', '스텝이 꼬였어요. 문어가 다리 하나로 얼굴을 가렸어요.'],
        ['친구가 되자고 하기', 4, '"같이 놀자!" 문어가 기뻐하며 다리 하나를 내밀어 악수했어요.', '문어가 수줍어 먹물을 살짝 뿜었어요. 닦느라 혼났어요.']] },
      treasures: ['선장의 망원경', '조개 오르골', '병 속의 편지'],
    },
  ];
  const REGION_NAMES = { north: '북쪽 설산', west: '서쪽 사막', east: '동쪽 농장', south: '남쪽 다도해' };

  const UI = {
    tab: '모험 (X)', tabShort: '모험', view: '탐험',
    prepHead: '오늘의 채비',
    prepNote: '채비는 매일 새벽 5시에 3개로 다시 채워져요. 탐험은 벨도 능력치도 날짜도 쓰지 않아요.',
    mealHead: '챙길 도시락', mealNone: '없음',
    goBtn: '떠나기', leaveBtn: '돌아가기', leaveSure: '정말 돌아가기', okBtn: '확인', chestBtn: '상자 열기',
    fleeBtn: '물러서기', fleeNote: '항상 통과 · 얻는 것 없음',
    campTitle: '야영지', campDesc: '아늑한 빈터에 모닥불 자리가 있어요. 잠깐 쉬어 갈까요?',
    campRest: '모닥불 곁에서 쉬기', campRestNote: '기력 +1',
    campEat: '도시락 먹기', campEatNote: '기력 +1 · 도시락 효과',
    campPass: '그냥 지나가기',
    chestTitle: '보물방', chestDesc: '드디어 보물방이에요! 상자가 기다리고 있어요.',
    energy: '기력', marks: '발자국',
    treasureHead: '탐험 보물',
    treasureNote: '보물은 처음 찾을 때 스탬프 1개, 한 곳의 세 가지를 다 찾으면 300벨, 열두 가지를 다 찾으면 1,000벨과 스탬프 5개를 받아요.',
    rule: '실패해도 잃는 것은 기력뿐이에요. 기력이 다해 돌아와도 그때까지 얻은 재료는 모두 남아요.',
    clock: '기기의 날짜가 지난번보다 앞이에요. 날짜가 따라오면 채비가 다시 채워져요.',
    busy: '지금은 떠날 수 없어요. 하던 일을 먼저 마쳐 주세요.',
    hint: '탐험 입구예요. Space/E 로 탐험 수첩을 열어요.',
    lootHead: '얻는 재료', oddsHead: '지금 능력치로 본 확률', guardNote: '마지막 지킴이 앞에서는 8%p 낮아져요.',
    unknown: '???', learnedHead: '새로 배운 조리법', noDish: '가진 도시락이 없어요. 제작·요리에서 만들 수 있어요.', eatBtn: '먹기',
    hereNote: '입구 앞에 있어요', tripNote: '탐험 중이에요. 이어서 해 보세요!',
    keyNote: '단축키: X 탐험 · N 별똥별 밤 · K 제작·요리',
  };

  // ---- 굴림 ----
  function isNum(v) { return typeof v === 'number' && Number.isFinite(v); }
  function int(v, def, lo, hi) { return isNum(v) ? Math.max(lo, Math.min(hi, Math.floor(v))) : def; }
  function mix32(x) {
    x = Math.imul(x ^ (x >>> 16), 0x45d9f3b);
    x = Math.imul(x ^ (x >>> 16), 0x45d9f3b);
    return (x ^ (x >>> 16)) >>> 0;
  }
  /** 씨앗 · 걸음 · 칸으로 정해지는 32비트 값 */
  function mix(seed, a, b) {
    return mix32((seed ^ Math.imul((a + 1) | 0, 0x9E3779B1) ^ Math.imul((b + 1) | 0, 0x85EBCA6B)) | 0);
  }
  /** 0 이상 1 미만의 굴림 */
  function roll(seed, a, b) { return mix(seed, a, b) / 4294967296; }
  /** 이 탐험에 나올 보통 사건 세 가지 (곳의 다섯 가지 가운데) */
  function pickEvents(seed) {
    return [0, 1, 2, 3, 4].sort((p, q) => (mix(seed, 100, p) - mix(seed, 100, q)) || (p - q)).slice(0, 3);
  }
  /** 가중치 표 [[번호, 확률]] 에서 굴림 r 로 하나를 뽑는다 */
  function pickLoot(table, r) {
    let acc = 0;
    for (const [m, w] of table) { acc += w; if (r < acc) return m; }
    return table[table.length - 1][0];
  }

  // ---- 확률 ----
  /** 도시락이 그 능력치의 선택에 더하는 값 (meal: 도시락 번호, 없으면 -1) */
  function mealBonus(meal, stat) {
    if (!(meal >= 0 && meal < LK.DISH_COUNT)) return 0;
    const d = LK.DISHES[meal];
    return d.stat === 6 || d.stat === stat ? d.bonus : 0;
  }
  /** 성공 확률. statValue = 그 능력치의 값, guard = 지킴이 걸음인가 */
  function chance(place, stat, statValue, guard, meal) {
    const c = PLACES[place].base + STAT_WEIGHT * B.eff(statValue) + mealBonus(meal, stat) - (guard ? GUARD_PENALTY : 0);
    return Math.max(CHANCE_MIN, Math.min(CHANCE_MAX, c));
  }
  /** 화면에 보여 주는 % (정수) */
  function chancePct(c) { return Math.floor(c * 100 + 0.5); }
  /** 상자 단계: 발자국 0~1 작은(0) · 2~3 보통(1) · 4 큰(2) */
  function chestTier(marks) { return marks >= 4 ? 2 : marks >= 2 ? 1 : 0; }

  // ---- 상태 ----
  function emptyState() {
    return {
      ver: 1, day: 0, used: 0, trips: 0, camps: 0, clears: [0, 0, 0, 0],
      found: new Array(TREASURE_COUNT).fill(false), sets: [false, false, false, false], allSet: false, trip: null,
    };
  }
  function normalizeTrip(raw) {
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
    if (!isNum(raw.place) || Math.floor(raw.place) !== raw.place || raw.place < 0 || raw.place >= PLACE_COUNT) return null;
    const ev = Array.isArray(raw.events) ? raw.events : [];
    if (ev.length !== 3 || ev.some(e => !isNum(e) || Math.floor(e) !== e || e < 0 || e > 4) || new Set(ev).size !== 3) return null;
    const t = {
      place: raw.place, seed: int(raw.seed, 0, 0, 4294967295), step: int(raw.step, 0, 0, STEP_CHEST),
      energy: int(raw.energy, ENERGY_MAX, 0, ENERGY_MAX), marks: int(raw.marks, 0, 0, MARK_MAX),
      events: ev.slice(), meal: int(raw.meal, -1, -1, LK.DISH_COUNT - 1),
      loot: [0, 1, 2, 3, 4, 5].map(i => int((Array.isArray(raw.loot) ? raw.loot : [])[i], 0, 0, 99)),
      bells: int(raw.bells, 0, 0, 9999), last: null, done: int(raw.done, 0, 0, 3), chest: null,
    };
    const l = raw.last;
    if (l && typeof l === 'object' && !Array.isArray(l)) {
      t.last = { kind: int(l.kind, 0, 0, 1), ok: l.ok === true, opt: int(l.opt, 0, 0, 2), mat: int(l.mat, -1, -1, LK.MAT_COUNT - 1) };
    }
    const c = raw.chest;
    if (c && typeof c === 'object' && !Array.isArray(c)) {
      t.chest = {
        tier: int(c.tier, 0, 0, 2), bells: int(c.bells, 0, 0, 9999),
        mats: [0, 1, 2, 3, 4, 5].map(i => int((Array.isArray(c.mats) ? c.mats : [])[i], 0, 0, 9)),
        treasure: int(c.treasure, -1, -1, TREASURE_COUNT - 1), dup: c.dup === true, star: c.star === true,
      };
    }
    // 앞뒤가 맞지 않는 탐험은 버린다 (채비는 이미 쓴 것으로 남는다).
    if (t.done === 1 && !t.chest) return null;
    if (t.done !== 1 && t.chest) return null;
    if (t.done === 0 && t.energy <= 0) return null;
    return t;
  }
  /** 저장된 탐험 기록을 다듬는다 (날짜가 바뀐 것은 여기서 다루지 않는다 — rollDay). */
  function normalize(raw) {
    const out = emptyState();
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return out;
    const arr = (v) => (Array.isArray(v) ? v : []);
    out.day = int(raw.day, 0, 0, DAY_NO_MAX);
    out.used = int(raw.used, 0, 0, PREP_PER_DAY);
    out.trips = int(raw.trips, 0, 0, COUNT_MAX);
    out.camps = int(raw.camps, 0, 0, COUNT_MAX);
    out.clears = out.clears.map((_, i) => int(arr(raw.clears)[i], 0, 0, COUNT_MAX));
    out.found = out.found.map((_, i) => arr(raw.found)[i] === true);
    // 받은 보상은 찾은 보물 안에서만 남는다.
    out.sets = out.sets.map((_, p) => arr(raw.sets)[p] === true && placeFound(out, p) === 3);
    out.allSet = raw.allSet === true && foundCount(out) === TREASURE_COUNT;
    out.trip = normalizeTrip(raw.trip);
    return out;
  }
  function placeFound(state, place) { return [0, 1, 2].filter(k => state.found[place * 3 + k]).length; }
  function foundCount(state) { return state.found.filter(Boolean).length; }
  /** 날짜가 넘어갔으면 채비를 다시 채운다 (시계가 뒤로 가면 그대로 둔다). 채웠으면 true */
  function rollDay(state, today) {
    if (today > state.day) { state.day = today; state.used = 0; return true; }
    return false;
  }
  /** 오늘 남은 채비 (날짜가 저장된 날보다 앞이면 그대로) */
  function prepLeft(state, today) { return today > state.day ? PREP_PER_DAY : PREP_PER_DAY - state.used; }
  /** 조리법을 배우는 데 쓰는 기록 */
  function progress(state, stars) {
    return { trips: state.trips, camps: state.camps, clears: state.clears.slice(), wishTotal: stars.wishTotal, pickTotal: stars.pickTotal };
  }

  // ---- 탐험 한 번 ----
  /**
   * 떠날 수 있는가: 0 가능 · 1 이미 탐험 중 · 2 채비가 없음 · 3 없는 곳 · 4 시계가 뒤로 감
   */
  function startCode(state, place, today) {
    if (!(place >= 0 && place < PLACE_COUNT)) return 3;
    if (state.trip) return 1;
    if (today < state.day) return 4;
    if (prepLeft(state, today) <= 0) return 2;
    return 0;
  }
  /** 떠난다. meal = 챙긴 도시락(-1 없음. 도시락 통에서 꺼내는 것은 game.js 가 한다). 떠났으면 true */
  function start(state, place, today, seed, meal) {
    if (startCode(state, place, today) !== 0) return false;
    rollDay(state, today);
    state.used++;
    state.trips = Math.min(COUNT_MAX, state.trips + 1);
    const s = seed >>> 0;
    state.trip = {
      place, seed: s, step: 0, energy: ENERGY_MAX, marks: 0, events: pickEvents(s),
      meal: meal >= 0 && meal < LK.DISH_COUNT ? meal : -1, loot: [0, 0, 0, 0, 0, 0], bells: 0, last: null, done: 0, chest: null,
    };
    return true;
  }
  /** 지금 걸음의 갈래: 'event' · 'camp' · 'chest' · 'done' · 'none' */
  function stepKind(state) {
    const t = state.trip;
    if (!t) return 'none';
    if (t.done !== 0) return 'done';
    return t.step === STEP_CAMP ? 'camp' : t.step >= STEP_CHEST ? 'chest' : 'event';
  }
  /** 지금 걸음의 사건 (사건 걸음이 아니면 null) */
  function currentEvent(state) {
    if (stepKind(state) !== 'event') return null;
    const t = state.trip, p = PLACES[t.place];
    if (t.step === STEP_GUARD) return p.guard;
    return p.events[t.events[t.step < STEP_CAMP ? t.step : 2]];
  }
  /** 지금 걸음의 선택 opt(0·1)의 성공 확률. stats = 여섯 능력치 */
  function optionChance(state, opt, stats) {
    const ev = currentEvent(state);
    if (!ev) return 0;
    const t = state.trip, stat = ev.o[opt][1];
    return chance(t.place, stat, stats[stat], t.step === STEP_GUARD, t.meal);
  }
  /**
   * 사건 걸음에서 고른다. opt 0·1 = 접근, 2 = 물러서기.
   * 돌려주는 값: { ok, flee, chance, roll, mat, ended } (고를 수 없으면 null). mat = 얻은 재료(-1 없음), ended = 기력이 다함
   */
  function choose(state, opt, stats) {
    const ev = currentEvent(state);
    if (!ev || !(opt === 0 || opt === 1 || opt === 2)) return null;
    const t = state.trip, p = PLACES[t.place];
    const out = { ok: true, flee: opt === 2, chance: 1, roll: 0, mat: -1, ended: false };
    if (opt !== 2) {
      out.chance = optionChance(state, opt, stats);
      out.roll = roll(t.seed, t.step, opt);
      out.ok = out.roll < out.chance;
      if (out.ok) {
        t.marks = Math.min(MARK_MAX, t.marks + 1);
        out.mat = pickLoot(p.loot, roll(t.seed, t.step, 2));
        t.loot[out.mat] = Math.min(99, t.loot[out.mat] + 1);
      } else {
        t.energy--;
      }
    }
    t.last = { kind: 0, ok: out.ok, opt, mat: out.mat };
    if (t.energy <= 0) { t.done = 2; out.ended = true; t.meal = -1; } else t.step++;
    return out;
  }
  /**
   * 야영에서 고른다. act 0 쉬기 · 1 도시락 먹기(dish) · 2 지나가기. 했으면 true.
   * (도시락을 통에서 꺼내는 것은 game.js 가 먼저 한다.)
   */
  function camp(state, act, dish) {
    if (stepKind(state) !== 'camp' || !(act === 0 || act === 1 || act === 2)) return false;
    const t = state.trip;
    if (act === 1 && !(dish >= 0 && dish < LK.DISH_COUNT)) return false;
    if (act !== 2) t.energy = Math.min(ENERGY_MAX, t.energy + 1);
    if (act === 1) t.meal = dish;
    t.last = { kind: 1, ok: true, opt: act, mat: -1 };
    t.step++;
    state.camps = Math.min(COUNT_MAX, state.camps + 1);
    return true;
  }
  /**
   * 보물상자를 연다. 돌려주는 값: 상자 { tier, bells, mats[6], treasure, dup, star } (열 수 없으면 null).
   * 찾은 보물을 기록에 적고, 탐험을 완주로 마친다.
   */
  function openChest(state) {
    if (stepKind(state) !== 'chest') return null;
    const t = state.trip, p = PLACES[t.place];
    const tier = chestTier(t.marks);
    const c = { tier, bells: p.chest[tier], mats: [0, 0, 0, 0, 0, 0], treasure: -1, dup: false, star: false };
    for (let k = 0; k < CHEST_MATS[tier]; k++) c.mats[pickLoot(p.loot, roll(t.seed, STEP_CHEST, 10 + k))]++;
    if (roll(t.seed, STEP_CHEST, 3) < CHEST_TREASURE[tier]) {
      const missing = [0, 1, 2].filter(k => !state.found[t.place * 3 + k]);
      if (missing.length) {
        c.treasure = t.place * 3 + missing[mix(t.seed, STEP_CHEST, 4) % missing.length];
        state.found[c.treasure] = true;
      } else {
        c.dup = true;
        c.bells += DUP_BELLS;
      }
    }
    if (tier === 2 && roll(t.seed, STEP_CHEST, 5) < CHEST_STAR) c.star = true;
    t.chest = c;
    t.bells = c.bells;
    t.done = 1;
    t.meal = -1;
    state.clears[t.place] = Math.min(COUNT_MAX, state.clears[t.place] + 1);
    return c;
  }
  /** 돌아간다 (언제든). 했으면 true */
  function leave(state) {
    const t = state.trip;
    if (!t || t.done !== 0) return false;
    t.done = 3;
    t.meal = -1;
    return true;
  }
  /** 결과를 확인하고 탐험을 닫는다. 했으면 true */
  function close(state) {
    if (!state.trip || state.trip.done === 0) return false;
    state.trip = null;
    return true;
  }
  /**
   * 아직 받지 않은 보물 보상을 챙긴다. 돌려주는 값: { places: [곳 번호], all } (받을 것이 없으면 비어 있다)
   */
  function settleSets(state) {
    const out = { places: [], all: false };
    for (let p = 0; p < PLACE_COUNT; p++) {
      if (!state.sets[p] && placeFound(state, p) === 3) { state.sets[p] = true; out.places.push(p); }
    }
    if (!state.allSet && foundCount(state) === TREASURE_COUNT) { state.allSet = true; out.all = true; }
    return out;
  }
  /** 수첩 버튼의 알림: 탐험을 한 번도 떠나지 않았고 채비가 남아 있을 때 */
  function alert(state, today) { return state.trips === 0 && !state.trip && prepLeft(state, today) > 0 && today >= state.day; }

  // ---- 벌이 계산 (밸런스 문서와 점검에 쓴다) ----
  /** 탐험 한 번에 얻을 수 있는 가장 큰 값 (벨 + 재료의 기준가) */
  function maxValue(place) {
    const p = PLACES[place];
    const top = Math.max(...p.loot.map(([m]) => LK.MATS[m].price));
    return p.chest[2] + DUP_BELLS + (MARK_MAX + CHEST_MATS[2]) * top + LK.MATS[LK.MAT.STAR].price;
  }
  /** 걸음마다 확률이 높은 접근을 고를 때의 기대값 { clear, value } (clear = 완주 확률). 사건은 곳의 세 능력치의 평균 확률로 본다 */
  function expectedValue(place, stats, meal) {
    const p = PLACES[place];
    const lootAvg = p.loot.reduce((s, [m, w]) => s + w * LK.MATS[m].price, 0);
    const best = (guard) => {
      const cs = p.stats.map(st => chance(place, st, stats[st], guard, meal)).sort((a, b) => b - a);
      // 사건마다 세 능력치 가운데 둘이 나온다: 가장 높은 것이 들어 있을 확률 2/3, 아니면 둘째
      return guard ? cs[0] : (2 * cs[0] + cs[1]) / 3;
    };
    // 상태: [기력][발자국] 의 확률
    let dist = new Map([[`${ENERGY_MAX},0`, 1]]);
    let value = 0;
    for (let step = 0; step < STEP_CHEST; step++) {
      const next = new Map();
      const add = (e, m, pr) => { const k = `${e},${m}`; next.set(k, (next.get(k) || 0) + pr); };
      for (const [k, pr] of dist) {
        const [e, m] = k.split(',').map(Number);
        if (step === STEP_CAMP) { add(Math.min(ENERGY_MAX, e + 1), m, pr); continue; }
        const c = best(step === STEP_GUARD);
        value += pr * c * lootAvg;
        add(e, m + 1, pr * c);
        if (e - 1 > 0) add(e - 1, m, pr * (1 - c));
      }
      dist = next;
    }
    let clear = 0;
    for (const [k, pr] of dist) {
      const m = Number(k.split(',')[1]);
      const tier = chestTier(m);
      clear += pr;
      value += pr * (p.chest[tier] + CHEST_MATS[tier] * lootAvg + (tier === 2 ? CHEST_STAR * LK.MATS[LK.MAT.STAR].price : 0));
    }
    return { clear, value };
  }

  // ---- 문구 ----
  function starText(n) { return '★'.repeat(n) + '☆'.repeat(3 - n); }
  function prepLine(left) { return `${UI.prepHead} ${'●'.repeat(left)}${'○'.repeat(PREP_PER_DAY - left)} (${left}/${PREP_PER_DAY})`; }
  function placeStatsLine(place) { return PLACES[place].stats.map(s => STAT_NAMES[s]).join(' · '); }
  /** 곳 카드의 확률 줄: 지금 능력치(와 챙긴 도시락)로 본 세 접근의 성공 확률 */
  function oddsLine(place, stats, meal) {
    return PLACES[place].stats.map(s => `${STAT_NAMES[s]} ${chancePct(chance(place, s, stats[s], false, meal))}%`).join(' · ');
  }
  /** 곳 카드의 재료 줄 */
  function lootLine(place) { return PLACES[place].loot.map(([m]) => LK.MATS[m].name).join(' · '); }
  /** 선택 버튼의 글: "살금살금 건너기 (기품 22) · 36%" */
  function optionLabel(state, opt, stats) {
    const ev = currentEvent(state);
    if (!ev) return '';
    const o = ev.o[opt];
    return `${o[0]} (${STAT_NAMES[o[1]]} ${stats[o[1]]}) · ${chancePct(optionChance(state, opt, stats))}%`;
  }
  /** 걸음의 결과 글 (바로 앞 걸음). 없으면 '' */
  function lastLine(state) {
    const t = state.trip;
    if (!t || !t.last) return '';
    const l = t.last;
    if (l.kind === 1) return l.opt === 0 ? '모닥불 곁에서 푹 쉬었어요. 기력이 돌아왔어요.' : l.opt === 1 ? '도시락을 맛있게 먹었어요. 기력이 돌아오고 힘이 나요!' : '야영지를 그냥 지나쳤어요.';
    const prevStep = t.done === 2 ? t.step : t.step - 1;
    const p = PLACES[t.place];
    const ev = prevStep === STEP_GUARD ? p.guard : p.events[t.events[prevStep < STEP_CAMP ? prevStep : 2]];
    if (l.opt === 2) return '조용히 물러나 다른 길로 돌아갔어요.';
    const o = ev.o[l.opt];
    return l.ok ? `${o[2]} (발자국 +1 · ${LK.MATS[l.mat].name} 1개)` : `${o[3]} (기력 −1)`;
  }
  function startToast(place) { return `${PLACES[place].name} 탐험을 떠났어요! ${PLACES[place].intro}`; }
  function startFail(code) {
    return code === 1 ? '이미 탐험 중이에요. 모험 탭에서 이어서 해 보세요.' : code === 2 ? '오늘의 채비를 다 썼어요. 새벽 5시에 다시 채워져요.' : code === 4 ? UI.clock : '그런 곳은 없어요.';
  }
  function needRegion(place) { return `${PLACES[place].name}은(는) ${REGION_NAMES[PLACES[place].region]}에 있어요. 먼저 그곳으로 가 주세요.`; }
  /** 낱말 뒤에 붙는 '로/으로': 받침이 없거나 ㄹ 받침이면 '로' (다도해로 · 바다로), 그 밖에는 '으로' (설산으로 · 농장으로) */
  function euro(word) {
    const c = String(word).charCodeAt(String(word).length - 1);
    if (!(c >= 0xAC00 && c <= 0xD7A3)) return '으로';
    const tail = (c - 0xAC00) % 28;
    return tail === 0 || tail === 8 ? '로' : '으로';
  }
  function visitBtn(place) { const name = REGION_NAMES[PLACES[place].region]; return `${name}${euro(name)} 이동`; }
  function visitToast(place) { return `${PLACES[place].name} 입구에 도착했어요!`; }
  /** 결과 화면의 제목 */
  function doneTitle(state) {
    const t = state.trip;
    if (!t) return '';
    const name = PLACES[t.place].name;
    return t.done === 1 ? `${name} 탐험 완주! ${CHEST_NAMES[t.chest.tier]}를 열었어요` : t.done === 2 ? `기력이 다해 마을로 돌아왔어요` : `${name}에서 돌아왔어요`;
  }
  /** 결과 화면의 줄들 */
  function doneLines(state) {
    const t = state.trip;
    if (!t) return [];
    const lines = [];
    const mats = t.loot.map((n, m) => n + (t.chest ? t.chest.mats[m] : 0));
    const got = mats.map((n, m) => (n > 0 ? `${LK.MATS[m].name} ${n}` : '')).filter(Boolean);
    if (t.chest && t.chest.star) got.push(`${LK.MATS[LK.MAT.STAR].name} 1`);
    lines.push(got.length ? `얻은 재료: ${got.join(' · ')}` : '얻은 재료가 없어요.');
    if (t.chest) {
      lines.push(`상자의 벨: ${fmtBell(t.chest.bells)}벨` + (t.chest.dup ? ` (이곳의 보물은 다 찾아서 +${fmtBell(DUP_BELLS)}벨)` : ''));
      if (t.chest.treasure >= 0) lines.push(`보물 발견: ${treasureName(t.chest.treasure)}!`);
    } else {
      lines.push(t.done === 2 ? '얻은 재료는 모두 그대로예요. 푹 쉬고 다시 도전해 보세요!' : '얻은 재료는 모두 그대로예요.');
    }
    return lines;
  }
  function treasureName(i) { return PLACES[Math.floor(i / 3)].treasures[i % 3]; }
  function treasureHint(i) { return `${PLACES[Math.floor(i / 3)].name}의 보물상자에서`; }
  function findToast(i) { return `보물 '${treasureName(i)}'을(를) 찾았어요! 스탬프 +${FIND_STAMPS}`; }
  function setToast(place) { return `${PLACES[place].name}의 보물 세 가지를 모두 찾았어요! +${fmtBell(SET_BELLS)}벨`; }
  function allToast() { return `탐험 보물 열두 가지를 모두 찾았어요! +${fmtBell(ALL_BELLS)}벨 · 스탬프 +${ALL_STAMPS}`; }
  function clearLine(n) { return n > 0 ? `끝까지 다녀온 횟수 ${n}` : '아직 끝까지 가 보지 못했어요'; }
  function stepLine(state) {
    const t = state.trip;
    return t ? `${Math.min(t.step + 1, STEP_CHEST)}/${STEP_CHEST} 걸음` : '';
  }
  function mealLine(meal) { return meal >= 0 ? `도시락 효과: ${LK.DISHES[meal].name} (${LK.effectLine(meal)})` : ''; }
  function teaser(place) { return `${PLACES[place].name} 입구 · ${starText(PLACES[place].stars)} · ${placeStatsLine(place)}`; }

  // ---- 두 버전 비교용 표 ----
  function parityDump() {
    const statSets = [
      [0, 0, 0, 0, 0, 0], [25, 22, 26, 24, 28, 22], [110, 110, 110, 110, 110, 110], [250, 60, 400, 20, 999, 170], [999, 999, 999, 999, 999, 999],
    ];
    const clone = (s) => JSON.parse(JSON.stringify(s));
    const chances = [];
    for (let p = 0; p < PLACE_COUNT; p++) for (const v of [0, 20, 25, 110, 250, 999]) for (const g of [false, true]) for (const meal of [-1, 0, 5, 6]) {
      const c = PLACES[p].stats.map(st => chance(p, st, v, g, meal));
      chances.push({ c, pct: c.map(chancePct) });
    }
    const rolls = [];
    for (const seed of [0, 1, 7, 12345, 987654321, 4294967295]) for (let a = 0; a < 6; a++) for (let b = 0; b < 6; b++) rolls.push(roll(seed, a, b));
    // 탐험 한 번을 정해진 선택으로 끝까지 가 보는 흐름
    const runs = [];
    const plans = [[0, 0, 0, 0], [1, 1, 1, 1], [2, 2, 2, 2], [0, 1, 2, 0], [1, 0, 0, 1]];
    for (let p = 0; p < PLACE_COUNT; p++) for (const seed of [3, 77, 2024, 555555, 31337]) for (let si = 0; si < statSets.length; si++) {
      const st = emptyState();
      const opts = plans[(seed + si) % plans.length];
      const meal = (seed + si) % 3 === 0 ? (si % 7) : -1;
      const steps = [];
      const okStart = start(st, p, 100, seed, meal);
      let oi = 0;
      for (let guard = 0; guard < 10 && st.trip && st.trip.done === 0; guard++) {
        const kind = stepKind(st);
        if (kind === 'event') {
          const labels = [optionLabel(st, 0, statSets[si]), optionLabel(st, 1, statSets[si])];
          const r = choose(st, opts[oi++ % 4], statSets[si]);
          steps.push({ kind, title: currentTitle(st), labels, r, last: lastLine(st), line: stepLine(st) });
        } else if (kind === 'camp') {
          const act = (seed + si) % 3;
          steps.push({ kind, ok: camp(st, act, act === 1 ? (si + 2) % 7 : -1), last: lastLine(st), meal: mealLine(st.trip.meal) });
        } else {
          steps.push({ kind, chest: openChest(st) });
        }
      }
      runs.push({ okStart, steps, title: doneTitle(st), lines: doneLines(st), sets: settleSets(st), state: clone(st), closed: close(st), after: clone(st) });
    }
    // 같은 기록으로 여러 번 다녀오며 보물을 모으는 흐름 (보물 보상이 한 번씩만 나오는지)
    const long = emptyState();
    const longLog = [];
    for (let i = 0; i < 60; i++) {
      const p = i % PLACE_COUNT;
      start(long, p, 200 + i, 1000 + i * 7919, -1);
      while (long.trip && long.trip.done === 0) {
        const kind = stepKind(long);
        if (kind === 'event') choose(long, i % 2, statSets[4]);
        else if (kind === 'camp') camp(long, 0, -1);
        else openChest(long);
      }
      const c = long.trip.chest;
      longLog.push({ done: long.trip.done, tier: c ? c.tier : -1, treasure: c ? c.treasure : -1, dup: c ? c.dup : false, sets: settleSets(long), found: foundCount(long) });
      close(long);
    }
    const leaveState = emptyState();
    start(leaveState, 2, 50, 42, 3);
    const leaves = [leave(leaveState), clone(leaveState), doneTitle(leaveState), doneLines(leaveState), leave(leaveState), close(leaveState), close(leaveState)];
    const dayState = emptyState();
    const dayLog = [[10, 0], [10, 1], [10, 2], [10, 3], [9, 0], [11, 1], [11, 1], [11, 1], [11, 1], [10, 0], [12, 9]].map(([today, place]) => {
      const code = startCode(dayState, place, today);
      const left = prepLeft(dayState, today);
      const ok = start(dayState, place, today, today * 31 + place, -1);
      if (ok) { leave(dayState); close(dayState); }
      return { code, left, ok, day: dayState.day, used: dayState.used, fail: code ? startFail(code) : '', alert: alert(dayState, today) };
    });
    const raws = [
      null, 4, 'x', [], {},
      { day: 5, used: 2, trips: 7, camps: 6, clears: [1, 0, 2, 0], found: [true, true, true, false, false, true], sets: [true, true, false, false], allSet: true },
      { day: -3, used: 9, trips: 1e9, camps: 'a', clears: [1.5, -2], found: 'no', sets: [true], allSet: false, trip: { place: 9 } },
      { trip: { place: 1, seed: 77, step: 3, energy: 2, marks: 2, events: [4, 0, 2], meal: 6, loot: [1, 0, 0, 1, 0, 0], bells: 0, last: { kind: 0, ok: true, opt: 1, mat: 3 }, done: 0, chest: null } },
      { trip: { place: 0, seed: -5, step: 9, energy: 7, marks: 9, events: [1, 1, 2], meal: 0, done: 0 } },
      { trip: { place: 3, seed: 5, step: 5, energy: 1, marks: 4, events: [0, 1, 2], meal: -1, loot: [0, 0, 0, 0, 0, 2], bells: 230, last: null, done: 1, chest: { tier: 2, bells: 230, mats: [1, 0, 0, 0, 0, 2], treasure: 10, dup: false, star: true } } },
      { trip: { place: 2, seed: 5, step: 5, energy: 1, marks: 4, events: [0, 1, 2], done: 1 } },
      { trip: { place: 2, seed: 5, step: 1, energy: 0, marks: 0, events: [3, 1, 2], done: 0 } },
      { trip: { place: 2, seed: 5.7, step: 1, energy: 0, marks: 0, events: [3, 1, 2], done: 2, last: { kind: 5, ok: 1, opt: 7, mat: 9 } } },
    ];
    return {
      rules: {
        placeCount: PLACE_COUNT, treasureCount: TREASURE_COUNT, prepPerDay: PREP_PER_DAY, energyMax: ENERGY_MAX, stepCamp: STEP_CAMP, stepGuard: STEP_GUARD,
        stepChest: STEP_CHEST, markMax: MARK_MAX, chanceMin: CHANCE_MIN, chanceMax: CHANCE_MAX, statWeight: STAT_WEIGHT, guardPenalty: GUARD_PENALTY,
        chestMats: CHEST_MATS, chestTreasure: CHEST_TREASURE, chestNames: CHEST_NAMES, chestStar: CHEST_STAR, dupBells: DUP_BELLS, findStamps: FIND_STAMPS,
        setBells: SET_BELLS, allBells: ALL_BELLS, allStamps: ALL_STAMPS, statNames: STAT_NAMES, stepNames: STEP_NAMES, homeSpot: HOME_SPOT, ui: UI,
        tiers: [0, 1, 2, 3, 4].map(chestTier), prep: [0, 1, 2, 3].map(prepLine), stars: [1, 2, 3].map(starText),
      },
      places: PLACES.map((p, i) => ({
        name: p.name, region: p.region, stars: p.stars, base: p.base, stats: p.stats, spot: p.spot, stand: p.stand, loot: p.loot, chest: p.chest, color: p.color,
        intro: p.intro, events: p.events, guard: p.guard, treasures: p.treasures,
        statsLine: placeStatsLine(i), lootLine: lootLine(i), odds: statSets.map((st, k) => oddsLine(i, st, k === 1 ? 6 : k === 3 ? 0 : -1)), teaser: teaser(i), startToast: startToast(i), needRegion: needRegion(i), visitBtn: visitBtn(i), visitToast: visitToast(i),
        setToast: setToast(i), max: maxValue(i), clearLines: [0, 3].map(clearLine),
      })),
      treasures: Array.from({ length: TREASURE_COUNT }, (_, i) => ({ name: treasureName(i), hint: treasureHint(i), toast: findToast(i) })),
      allToast: allToast(),
      meals: [-1, 0, 1, 2, 3, 4, 5, 6, 7].map(m => [0, 1, 2, 3, 4, 5].map(s => mealBonus(m, s))),
      mealLines: [-1, 0, 6].map(mealLine),
      chances, rolls,
      events: [0, 1, 5, 99, 12345, 4294967295].map(pickEvents),
      loots: PLACES.map(p => [0, 0.2, 0.5, 0.79, 0.8, 0.999].map(r => pickLoot(p.loot, r))),
      runs, longLog, longState: clone(long), leaves, dayLog,
      normalized: raws.map(normalize),
      fails: [1, 2, 3, 4].map(startFail),
    };
  }
  /** 지금(또는 방금 지난) 걸음의 제목 — 비교용 표에만 쓴다 */
  function currentTitle(state) {
    const ev = currentEvent(state);
    return ev ? ev.t : stepKind(state);
  }

  const api = {
    PLACE_COUNT, TREASURE_COUNT, PREP_PER_DAY, ENERGY_MAX, STEP_CAMP, STEP_GUARD, STEP_CHEST, MARK_MAX, CHANCE_MIN, CHANCE_MAX, STAT_WEIGHT, GUARD_PENALTY,
    CHEST_MATS, CHEST_TREASURE, CHEST_NAMES, CHEST_STAR, DUP_BELLS, FIND_STAMPS, SET_BELLS, ALL_BELLS, ALL_STAMPS, STAT_NAMES, STEP_NAMES, HOME_SPOT, PLACES, REGION_NAMES, UI,
    mix, roll, pickEvents, pickLoot, mealBonus, chance, chancePct, chestTier,
    emptyState, normalize, placeFound, foundCount, rollDay, prepLeft, progress,
    startCode, start, stepKind, currentEvent, optionChance, choose, camp, openChest, leave, close, settleSets, alert,
    maxValue, expectedValue,
    starText, prepLine, placeStatsLine, oddsLine, lootLine, optionLabel, lastLine, startToast, startFail, needRegion, euro, visitBtn, visitToast, doneTitle, doneLines,
    treasureName, treasureHint, findToast, setToast, allToast, clearLine, stepLine, mealLine, teaser,
    parityDump,
  };
  root.LeafExplore = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);

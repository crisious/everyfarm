/* 나뭇잎 섬 주민 이야기 - 규칙과 표 (웹 버전)
 *
 * 1. 첫 안내: 처음 온 플레이어에게 일곱 걸음을 차례로 알려 준다 (걷기 → 말 걸기 → 첫 수확 → 팔기 → 사서 놓기 → 3일 스케줄 → 수첩).
 * 2. 동물 주민 넷의 말: 우정 단계 · 계절 · 시간 · 별똥별 밤 · 축제 · 최근에 있었던 일에 맞춰 고른다 (같은 말을 잇달아 하지 않는다).
 * 3. 부탁: 하루에 주민마다 하나인 작은 부탁과, 우정으로 열리는 세 걸음짜리 이야기 (주민마다 둘). 한 번에 둘까지, 기한 없음, 그만둬도 벌 없음.
 * 4. 취향 선물(주민마다 하루 한 번) · 생일(실제 달력, 사흘 전부터 알리고 닷새 뒤까지 늦은 축하) · 집 방문 · 요일마다 오는 떠돌이 방문객 넷.
 *
 * 능력치 · 스트레스 · 육성 날짜 · 트로피는 하나도 바꾸지 않는다. 주는 것은 우정 · 벨 조금 · 스탬프 · 가구뿐이다.
 * 여기에는 계산과 문구만 있고 화면·입력·저장은 game.js 가 맡는다. 고친 것은 fx(할 일 목록)로 돌려주고 game.js 가 실제로 벨·가방·우정에 반영한다.
 * 데스크톱 버전의 src/story.rs 와 반드시 같은 값을 내야 한다. 표와 문구(DATA)와 비교용 사례(CASES)는
 * tools/story_gen.mjs 가 src/story_data.json 으로 옮겨 적고, 데스크톱은 그 파일을 읽는다.
 * (tools/balance_check.mjs 가 데스크톱의 --story-dump 출력과 parityDump() 를 비교한다.)
 */
(function (root) {
  'use strict';
  /** 벨 액수는 어디서나 세 자리마다 쉼표를 찍는다 (윗줄의 벨 표시와 같은 모양) */
  function fmtBell(n) { return String(Math.trunc(Number(n) || 0)).replace(/\B(?=(\d{3})+(?!\d))/g, ','); }

  const node = typeof module !== 'undefined' && module.exports && typeof require === 'function';
  const B = node ? require('./balance.js') : root.LeafBalance;
  const LK = node ? require('./craft.js') : root.LeafCraft;

  const V_COUNT = 4;
  const KIND = { BRING: 0, DISH: 1, MAT: 2, CARRY: 3, LOOK: 4, PLACE: 5, SONG: 6 };
  /** 한 번에 맡을 수 있는 부탁 수 */
  const OPEN_MAX = 2;
  /** 이야기가 열리는 우정 하트 수 (첫째 · 둘째 이야기) */
  const TALE_HEARTS = [2, 4];
  /** 받는 우정: 작은 부탁 · 재료나 도시락을 건네는 작은 부탁 · 이야기의 한 걸음 */
  const PTS_SIMPLE = 8;
  const PTS_SIMPLE_MADE = 10;
  const PTS_STEP = 6;
  /** 이야기를 끝냈을 때: [벨, 스탬프] (첫째 · 둘째 이야기) */
  const TALE_REWARD = [[300, 1], [500, 2]];
  /** 선물: 좋아하는 것 · 그 밖의 것 */
  const PTS_GIFT_FAV = 6;
  const PTS_GIFT = 2;
  /** 생일: 당일 · 늦은 축하. 알리기 시작하는 날 수 · 늦은 축하를 받아 주는 날 수 */
  const PTS_BDAY = 10;
  const PTS_BDAY_LATE = 6;
  const BDAY_AHEAD = 3;
  const BDAY_LATE = 5;
  /** 최근 일을 '최근'으로 치는 날 수 (그날 포함) */
  const EV_DAYS = 3;
  const EV = { LEGEND: 0, TRIP: 1, CONTEST: 2, ENDING: 3 };
  /** 첫 안내를 모두 마쳤을 때 한 번 받는 벨 */
  const GUIDE_BELLS = 300;
  const GUIDE_STEPS = 7;
  /** 걷기 걸음을 마친 것으로 치는 거리 (px) */
  const GUIDE_WALK_PX = 200;
  /** 보따리 상인에게서 하루에 종류마다 살 수 있는 수 · 요리사가 하루에 만들어 주는 수 */
  const SHOP_PER_KIND = 3;
  const COOK_PER_DAY = 2;
  /** 찾는 물건을 줍는 거리 · 집 근처로 치는 거리 (px) */
  const LOOK_DIST = 40;
  const PLACE_DIST = 168;
  const DAY_NO_MAX = 9999999;
  const COUNT_MAX = 999999;

  // ---- 표와 문구 (이 묶음이 그대로 데스크톱으로 간다) ----
  const DATA = {
    stageNames: ['아는 사이', '친한 이웃', '단짝'],
    kindNames: ['가져다주기', '도시락 건네기', '재료 건네기', '전해 주기', '찾아 주기', '가구 놓기', '한 곡 연주'],
    // 건네는 물건: [0, 이름] = 그 이름의 물건, [1, 작물 번호] = 그 작물 (품질을 가리지 않고 값싼 것부터)
    goods: [[0, '사과'], [0, '복숭아'], [0, '오렌지'], [0, '붕어'], [0, '은어'], [1, 0], [1, 1], [1, 2], [1, 3]],
    // 전해 줄 상대: 0~3 동물 주민, 4 박물관지기, 5 농장지기, 6 악사, 7 축제지기
    targets: ['밤토리', '복실이', '모찌', '두부', '박물관지기 솔', '농장지기 보리', '악사 소라', '축제지기 라온'],
    // 찾을 물건이 놓이는 자리 (타일): [x, y, 말로 한 자리]
    spots: [
      [29.6, 26.6, '마을 광장'], [36.4, 30.4, '마을 남동쪽 풀밭'], [31.5, 33.2, '마을 해변'], [31.5, 20.5, '북쪽 다리 앞'],
      [25.2, 26.6, '서쪽 다리 앞'], [31.6, 34.4, '남쪽 부두 길목'], [43.5, 27.4, '동쪽 다리 앞'],
    ],
    villagers: [
      {
        name: '밤토리', bday: [3, 14],
        hello: '무슨 일이야, 도토리?',
        homeHello: '우리 집에 어서 와! 책은 마음껏 봐도 돼, 도토리.',
        got: '나한테 온 거야? 잘 받았어, 고마워!',
        love: '이, 이건 내가 제일 좋아하는 거잖아! 고마워, 도토리!',
        thanks: '선물이구나. 고마워, 잘 간직할게.',
        bdayToday: '내 생일을 기억해 줬구나! 올해 일기 첫 줄은 네 이름으로 시작해야겠어, 도토리!',
        bdayLate: '늦어도 괜찮아. 축하는 책처럼 언제 펼쳐도 좋은 거야, 도토리!',
        // 좋아하는 것: [0, 이름] 물건 · [1, 작물 번호] · [2, 도시락 번호] · [3, 재료 번호]
        likes: [[0, '사과'], [1, 0], [3, 1]],
        lines: [
          ['a', '동쪽 다리를 건너면 넓은 평원과 숲 농장이 있대, 도토리!'],
          ['a', '서쪽 사막 투기장에서 무술 대련도 할 수 있대!'],
          ['a', '서쪽 사막 투기장에 가서 위쪽 "투기장 관전" 버튼을 누르면 경기를 구경할 수 있대!'],
          ['a', '미니맵이나 위쪽의 지역 이름을 누르면 5개 지역으로 바로 이동할 수 있어!'],
          ['f0', '처음엔 누구나 낯설지. 천천히 친해지자, 도토리!'],
          ['f0', '난 밤토리야. 책이랑 별 보는 걸 좋아해.'],
          ['f1', '네가 오면 책장 넘기던 손이 멈춰. 반가워서 그래, 도토리!'],
          ['f1', '요즘 네 이야기를 일기에 자주 적어.'],
          ['f2', '단짝한테만 말해 주는 건데, 내 보물 1호는 별자리 책이야.'],
          ['f2', '네가 섬에 와서 매일이 한 쪽씩 재밌어졌어, 도토리!'],
          ['s0', '벚꽃잎을 책갈피로 쓰려고 줍는 중이야.'],
          ['s1', '여름밤엔 불꽃 사이로 별 찾기가 어려워. 그래도 좋아!'],
          ['s2', '가을엔 도토리가 풍년이라 창고 정리가 바빠, 도토리!'],
          ['s3', '눈 오는 날엔 난롯가에서 책 읽는 게 최고야.'],
          ['t0', '아침 공기가 맑아서 글자가 쏙쏙 들어와.'],
          ['t1', '낮에는 광장 벤치에서 책 읽기 딱 좋아.'],
          ['t2', '노을이 지면 첫 별이 어디서 뜨는지 맞혀 봐!'],
          ['t3', '밤이다! 별자리 책을 들고 나올 시간이야, 도토리!'],
          ['m', '오늘 밤은 별똥별 밤이야. 저녁 7시부터니까 소원을 미리 정해 둬, 도토리!'],
          ['F', '축제 도장을 모으고 있구나! 세 개만 모아도 무대에 설 수 있대.'],
          ['e0', '전설의 물고기를 낚았다며! 도감에 적을 수 있게 얘기 좀 해 줘, 도토리!'],
          ['e1', '탐험에서 돌아왔구나! 보물 이야기는 책 한 권감이야.'],
          ['e2', '콘테스트 우승 축하해! 우승컵에 이름이 새겨졌겠네, 도토리!'],
          ['e3', '발표회 봤어. 네가 걸어온 길이 한 권의 책 같았어.'],
          ['k0', '네 덕분에 완성한 별자리 지도, 침대 머리맡에 붙여 놨어.'],
          ['k1', '비밀 도서관의 밤에 네가 들려준 노래가 아직도 생각나, 도토리!'],
          ['l0', '사과는 아삭한 소리부터 맛있어. 몇 개든 좋아, 도토리!'],
          ['l1', '황금 밀 한 줌이면 겨울 창고가 든든해져.'],
          ['l2', '별조각을 가까이서 본 적 있어? 한 번만 만져 보면 소원이 없겠어.'],
          ['b', '{when} {name} 생일이래. 잊지 말고 축하해 주자, 도토리!'],
          ['v', '화요일마다 보따리 상인 달구가 광장 옆에 온대. 재료를 판다더라.'],
        ],
        simple: [
          { k: 0, g: 0, n: 2, bells: 120,
            ask: '겨울 창고에 넣을 간식이 모자라, 도토리. 사과 2개만 구해다 줄래? 책 읽을 때 하나씩 꺼내 먹으려고.',
            done: '사과 2개, 딱 좋아! 책장 옆 바구니에 넣어 둘게. 고마워, 도토리!' },
          { k: 3, to: 4, thing: '쪽지', bells: 100,
            ask: '박물관에서 빌린 별자리 책을 하루만 더 보고 싶어. 솔에게 이 쪽지를 전해 줄래? 직접 가기엔 마지막 장이 너무 궁금해서, 도토리.',
            done: '솔에게 쪽지를 전해 줬구나! 덕분에 마지막 장까지 읽을 수 있겠어. 고마워!' },
          { k: 4, spot: 0, thing: '벚꽃 책갈피', bells: 90,
            ask: '광장에서 책을 읽다가 책갈피를 떨어뜨린 것 같아. 벚꽃잎을 눌러 만든 건데… 마을 광장을 한번 봐 줄래?',
            done: '내 벚꽃 책갈피! 광장에서 찾아 준 거지? 읽던 쪽을 잃어버릴 뻔했어. 고마워, 도토리!' },
          { k: 2, m: 0, n: 2, bells: 0,
            ask: '책꽂이 다리가 삐걱거려, 도토리. 나무토막 2개만 있으면 고칠 수 있는데, 재료함에 남는 게 있을까?',
            done: '나무토막 2개로 책꽂이가 튼튼해졌어! 이제 두꺼운 책도 꽂을 수 있겠다. 고마워!' },
        ],
        tales: [
          {
            name: '별자리 지도',
            intro: '별자리 지도를 직접 그리고 있어, 도토리. 그런데 혼자서는 마무리가 안 돼. 도와줄래?',
            steps: [
              { k: 4, spot: 3, thing: '지도 조각',
                ask: '그리던 지도 한 조각이 바람에 날아갔어. 북쪽 다리로 날아가는 걸 봤는데… 다리 앞을 찾아봐 줄래?',
                done: '지도 조각이다! 북쪽 다리까지 가서 찾아 준 거구나. 이제 하늘 절반이 이어졌어, 도토리!' },
              { k: 3, to: 4, thing: '별 이름 질문지',
                ask: '지도에 이름을 모르는 별이 하나 있어. 박물관지기 솔이라면 알 거야. 이 질문지를 전해 줄래?',
                done: '솔이 별 이름을 알려 줬구나! "겨울잠 곰의 코"라니, 귀여운 이름이야. 바로 적어 넣을게!' },
              { k: 5,
                ask: '마지막으로, 밤에 별을 올려다볼 자리가 필요해. 우리 집 근처에 가구를 하나 놓아 줄래? 거기 앉아서 지도를 맞춰 볼 거야.',
                done: '우리 집 앞에 별 보는 자리까지 생겼어!' },
            ],
            end: '별자리 지도 완성이야, 도토리! 네가 찾아 준 조각, 솔에게 물어봐 준 별 이름, 놓아 준 자리까지 전부 지도 귀퉁이에 적어 뒀어. 이 지도는 우리 둘의 거야.',
          },
          {
            name: '비밀 도서관의 밤',
            intro: '단짝한테만 말하는 건데, 우리 집 다락에 비밀 도서관을 열 거야. 첫 손님 맞을 준비를 도와줘, 도토리!',
            steps: [
              { k: 0, g: 5, n: 3,
                ask: '손님에게 낼 밀 과자를 구워야 해. 황금 밀 3개를 구해다 줄래?',
                done: '황금 밀 3개! 고소한 과자가 한 접시 나오겠어.' },
              { k: 3, to: 1, thing: '초대장',
                ask: '첫 손님은 복실이로 정했어. 이 초대장을 전해 줄래? 내가 주면 쑥스러워서, 도토리.',
                done: '복실이가 초대장을 받고 꼬리를 흔들었다고? 전해 줘서 고마워!' },
              { k: 6,
                ask: '책 읽는 밤에 어울리는 노래가 있으면 좋겠어. 음악당에서 한 곡 연주해 줄래? 그 가락을 기억해 뒀다가 흥얼거릴게.',
                done: '네 연주, 잘 들었어. 도서관에 딱 어울리는 가락이야!' },
            ],
            end: '비밀 도서관의 첫 밤이 열렸어, 도토리! 네가 구해 준 밀로 구운 과자, 전해 준 초대장, 들려준 노래… 책보다 더 좋은 이야기가 생겼어. 고마워, 단짝!',
          },
        ],
        home: {
          label: '밤토리의 집', tile: [41, 22], wall: ['#e6eefa', '#d2deee'], floor: ['#c8a878', '#bc9c6c'],
          items: [[1, 1, 'bookshelf'], [2, 1, 'bookshelf'], [8, 1, 'bed'], [4, 4, 'rug'], [3, 4, 'table'], [8, 5, 'plant']],
          adds: [['h2', 1, 5, 'musicbox'], ['h4', 2, 5, 'sofa'], ['k0', 5, 1, 'starmobile'], ['k1', 3, 1, 'bookshelf']],
        },
      },
      {
        name: '복실이', bday: [6, 2],
        hello: '왔구나! 무슨 일이야, 멍?',
        homeHello: '우리 집이야! 편하게 있어, 멍!',
        got: '내 거야? 고마워, 멍!',
        love: '우와아! 내가 제일 좋아하는 거야! 꼬리가 멈추질 않아, 멍!',
        thanks: '고마워! 마음이 따뜻해졌어, 멍!',
        bdayToday: '와아, 내 생일이야! 네가 와 줘서 꼬리가 떨어질 것 같아, 멍!',
        bdayLate: '늦은 축하도 축하야! 생일이 하루 더 생긴 기분이야, 멍!',
        likes: [[0, '향기로운 꽃다발'], [1, 2], [2, 0]],
        lines: [
          ['a', '꽃에 물을 주니까 향기가 솔솔~'],
          ['a', '북쪽 설산 산맥엔 일 년 내내 하얀 눈이 내린대, 멍!'],
          ['a', '남쪽 다도해 섬들 사이로 나무 다리가 쭉 이어져 있어!'],
          ['a', '광장 옆 축제 무대에서 축제지기 라온이 도장판을 나눠 준대, 멍!'],
          ['f0', '안녕! 난 복실이야. 꼬리가 먼저 인사했지, 멍!'],
          ['f0', '새 친구 냄새가 나! 반가워, 멍!'],
          ['f1', '너만 보면 꼬리가 프로펠러가 돼, 멍!'],
          ['f1', '같이 산책하면 길이 반으로 줄어드는 것 같아.'],
          ['f2', '단짝이랑 먹으면 쿠키가 두 배로 맛있어, 멍!'],
          ['f2', '네 발소리는 멀리서도 알아. 제일 좋아하는 소리거든!'],
          ['s0', '봄 냄새! 꽃밭에서 뒹굴고 싶어, 멍!'],
          ['s1', '여름엔 강가가 시원해. 발만 담가도 좋아!'],
          ['s2', '낙엽 밟는 소리 들어 봐. 바삭바삭 쿠키 같아, 멍!'],
          ['s3', '눈이다! 코로 눈 굴리기 해 봤어? 멍!'],
          ['t0', '아침 산책 다녀왔어? 이슬 냄새가 좋더라, 멍!'],
          ['t1', '점심 먹고 나면 해가 제일 따뜻해. 낮잠 자기 좋은 때야.'],
          ['t2', '노을 보면서 걷는 저녁 산책이 제일 좋아, 멍!'],
          ['t3', '밤엔 별을 세다가 금방 잠들어 버려.'],
          ['m', '오늘 밤 별똥별이 온대! 나는 쿠키 소원을 빌 거야, 멍!'],
          ['F', '축제 도장 찍는 소리 좋지! 무대에 서면 내가 제일 크게 박수 칠게, 멍!'],
          ['e0', '전설의 물고기?! 얼마나 컸어? 내 꼬리만큼? 멍!'],
          ['e1', '탐험 다녀왔구나! 옷에서 모험 냄새가 나, 멍!'],
          ['e2', '우승이라니! 온 마을에 자랑하고 다녔어, 멍!'],
          ['e3', '발표회에서 눈물 날 뻔했어. 아니, 났어, 멍!'],
          ['k0', '네가 놓아 준 쉼터에서 매일 쉬어 가. 산책길이 더 좋아졌어!'],
          ['k1', '그때 같이 준비한 쿠키 장터는 평생 못 잊어, 멍!'],
          ['l0', '향기로운 꽃다발 냄새를 맡으면 꼬리가 멈추질 않아, 멍!'],
          ['l1', '달콤 딸기는 쿠키에 넣어도, 그냥 먹어도 최고야!'],
          ['l2', '든든 호박 스튜 한 그릇이면 산책을 세 바퀴는 더 돌 수 있어, 멍!'],
          ['b', '{when} {name} 생일이래! 같이 축하하러 가자, 멍!'],
          ['v', '목요일엔 떠돌이 목수 나루가 온대. 뚝딱뚝딱 소리가 기대돼, 멍!'],
        ],
        simple: [
          { k: 0, g: 7, n: 2, bells: 150,
            ask: '쿠키에 넣을 딸기가 똑 떨어졌어, 멍! 달콤 딸기 2개만 가져다줄래? 다 구우면 제일 먼저 맛보여 줄게!',
            done: '딸기 2개! 냄새부터 달콤해. 이걸로 구운 쿠키는 네 덕분이야, 멍!' },
          { k: 5, bells: 100,
            ask: '산책하다 보면 우리 집 앞에서 꼭 다리가 아파, 멍. 우리 집 근처에 쉴 만한 가구를 하나 놓아 줄래? 벤치든 돗자리든 좋아!',
            done: '우리 집 근처에 쉴 자리가 생겼어! 놓아 준 가구에 벌써 한 번 앉아 봤어. 고마워, 멍!' },
          { k: 3, to: 5, thing: '쿠키 꾸러미', bells: 110,
            ask: '농장지기 보리가 요즘 바빠서 끼니를 거른대. 이 쿠키 꾸러미를 보리에게 전해 줄래? 난 가는 길에 다 먹어 버릴 것 같아서, 멍…',
            done: '보리에게 쿠키를 전해 줬구나! 맛있게 먹었대? 다행이다. 고마워, 멍!' },
          { k: 1, d: 0, bells: 0,
            ask: '오늘은 산책을 너무 많이 해서 배가 꼬르륵거려, 멍. 든든 호박 스튜 한 그릇만 만들어다 줄 수 있어?',
            done: '든든 호박 스튜다! 한 그릇 뚝딱했어. 힘이 나서 한 바퀴 더 돌 수 있겠어, 멍!' },
        ],
        tales: [
          {
            name: '산책길 쉼터',
            intro: '매일 걷는 산책길을 모두가 쉬어 가는 길로 만들고 싶어, 멍! 같이 해 줄래?',
            steps: [
              { k: 5,
                ask: '먼저 우리 집 근처에 쉼터를 만들자! 가구를 하나 놓아 줄래?',
                done: '쉼터 첫 자리가 생겼어! 벌써 누가 앉았다 간 것 같아, 멍!' },
              { k: 4, spot: 4, thing: '방울',
                ask: '산책하다가 목에 달던 방울을 잃어버렸어, 멍. 서쪽 다리 쪽에서 딸랑 소리가 났던 것 같아. 다리 앞을 찾아봐 줄래?',
                done: '내 방울이다! 서쪽 다리까지 가 줬구나. 딸랑딸랑, 이 소리야, 멍!' },
              { k: 3, to: 5, thing: '꽃씨 부탁 쪽지',
                ask: '쉼터 옆에 꽃을 심고 싶어. 농장지기 보리에게 꽃씨를 부탁하는 쪽지를 전해 줄래?',
                done: '보리가 꽃씨를 보내 주겠대? 야호, 멍!' },
            ],
            end: '산책길 쉼터 완성이야, 멍! 네가 놓아 준 자리에 앉아서, 네가 찾아 준 방울을 울리면서, 보리가 보내 줄 꽃을 기다릴 거야. 걸을 때마다 네 생각이 날 거야!',
          },
          {
            name: '도토리 쿠키 장터',
            intro: '내 쿠키를 축제 장터에 내 보고 싶어, 멍! 단짝이 도와주면 용기가 날 것 같아.',
            steps: [
              { k: 0, g: 5, n: 2,
                ask: '반죽에 쓸 황금 밀 2개가 필요해!',
                done: '황금 밀 2개! 반죽이 벌써 고소해, 멍!' },
              { k: 3, to: 7, thing: '장터 신청서',
                ask: '축제지기 라온에게 이 장터 신청서를 전해 줄래? 떨려서 글씨가 삐뚤빼뚤하지만, 멍…',
                done: '라온이 신청서를 받아 줬다고? 자리를 내주겠대? 멍멍!' },
              { k: 1, d: 0,
                ask: '장터 날엔 쿠키만 먹으면 목이 메잖아. 곁들일 든든 호박 스튜 한 그릇을 만들어 줄래?',
                done: '든든 호박 스튜까지! 쿠키랑 찰떡이야, 멍!' },
            ],
            end: '쿠키 장터 준비 끝이야, 멍! 네가 구해 준 밀, 라온에게 전해 준 신청서, 만들어 준 스튜까지… 첫 손님은 당연히 너야. 제일 큰 쿠키를 남겨 둘게!',
          },
        ],
        home: {
          label: '복실이의 집', tile: [24, 29], wall: ['#fdeed8', '#f4dcc0'], floor: ['#e2b888', '#d8ac7c'],
          items: [[4, 1, 'fireplace'], [1, 1, 'bed'], [8, 1, 'plant'], [4, 4, 'rug'], [3, 4, 'table'], [1, 4, 'sofa']],
          adds: [['h2', 7, 5, 'plant'], ['h4', 8, 4, 'musicbox'], ['k0', 2, 6, 'plant'], ['k1', 7, 2, 'table']],
        },
      },
      {
        name: '모찌', bday: [9, 22],
        hello: '…무슨 일이냥.',
        homeHello: '등대 다락방이다냥. 조용히 쉬다 가라냥.',
        got: '받았다냥. 수고했다냥.',
        love: '…이걸 어떻게 알았냥. 최고의 선물이다냥.',
        thanks: '고맙다냥. 잘 쓰겠다냥.',
        bdayToday: '…생일 축하라니. 고맙다냥. 오늘은 낚싯대를 내려놓고 논다냥.',
        bdayLate: '늦었다고 미안해할 것 없다냥. 기억해 준 게 선물이다냥.',
        likes: [[0, '붕어'], [0, '은어'], [2, 2]],
        lines: [
          ['a', '강가에서 낚시하기 딱 좋은 날이다냥~'],
          ['a', '남쪽 다도해 바다엔 희귀한 황금 참치가 산다냥!'],
          ['a', '북쪽 설산 온천 호수도 구경 가보자냥~'],
          ['f0', '…누구냥. 아, 새로 온 주민이구나. 모찌다냥.'],
          ['f0', '낚시할 땐 조용히 해 주면 고맙겠다냥.'],
          ['f1', '네가 옆에 있으면 입질이 잘 오는 것 같다냥.'],
          ['f1', '오늘은 옆자리를 비워 뒀다냥. 앉아라냥.'],
          ['f2', '단짝이니까 알려 준다냥. 제일 좋은 낮잠 자리는 등대 다락방이다냥.'],
          ['f2', '너랑은 말없이 앉아 있어도 편하다냥.'],
          ['s0', '봄볕에 졸음이 쏟아진다냥… 찌 좀 봐 달라냥.'],
          ['s1', '여름 바다는 물고기도 기운이 넘친다냥.'],
          ['s2', '가을 물고기는 살이 올라서 맛있다냥.'],
          ['s3', '겨울엔 온천 호수의 김 구경이 좋다냥.'],
          ['t0', '아침 낚시는 조용해서 좋다냥.'],
          ['t1', '한낮엔 물고기도 낮잠을 잔다냥. 나도 잔다냥.'],
          ['t2', '해 질 녘이 입질이 제일 좋은 시간이다냥.'],
          ['t3', '밤바다는 별이 비쳐서 찌가 두 개로 보인다냥.'],
          ['m', '오늘 밤 별똥별이 지나간다냥. 물에 비친 별도 소원을 들어줄까냥.'],
          ['F', '축제 도장이라… 낚시 미션이 있으면 불러라냥.'],
          ['e0', '전설의 물고기를 낚았다고 들었다냥. …솔직히 부럽다냥.'],
          ['e1', '탐험 다녀왔냥. 난파선엔 물고기가 많더냥?'],
          ['e2', '우승했다며. 축하한다냥. 생선 한 마리 값은 하겠다냥.'],
          ['e3', '발표회 잘 봤다냥. 졸지 않았다냥. 진짜다냥.'],
          ['k0', '네가 찾아 준 낚시 수첩, 요즘 매일 적는다냥.'],
          ['k1', '다락방 선반 덕분에 낮잠이 두 배로 달다냥.'],
          ['l0', '붕어는 흔하지만 질리지 않는 맛이다냥.'],
          ['l1', '은어 향은 맡아 본 고양이만 안다냥. 최고다냥.'],
          ['l2', '노릇노릇 생선 구이… 이름만 들어도 수염이 떨린다냥.'],
          ['b', '{when} {name} 생일이라더냥. 생선은 내가 낚아 간다냥.'],
          ['v', '토요일엔 길잡이 여울이 온다냥. 못 찾은 것들의 자리를 알려 준다더냥.'],
        ],
        simple: [
          { k: 0, g: 3, n: 2, bells: 70,
            ask: '오늘은 낚싯대 드는 것도 귀찮다냥. 붕어 2마리만 낚아다 주면 저녁이 해결된다냥.',
            done: '붕어 2마리, 잘 받았다냥. 덕분에 오늘은 누워서 저녁을 먹는다냥.' },
          { k: 4, spot: 1, thing: '빨간 줄무늬 낚시찌', bells: 90,
            ask: '풀밭에서 졸다가 아끼는 낚시찌를 흘린 것 같다냥. 빨간 줄무늬다냥. 마을 남동쪽 풀밭을 봐 주면 고맙겠다냥.',
            done: '내 빨간 줄무늬 찌다냥! 풀밭에서 찾아 준 거냥. 이게 없으면 입질을 못 본다냥. 고맙다냥.' },
          { k: 3, to: 3, thing: '생선 꾸러미', bells: 80,
            ask: '두부가 음악회 간식을 찾는다더냥. 이 생선 꾸러미를 두부에게 전해 달라냥. 난 지금 찌에서 눈을 뗄 수 없다냥.',
            done: '두부에게 전해 줬냥. …당근이 더 좋다고 했다고? 그래도 받았으면 됐다냥. 고맙다냥.' },
          { k: 0, g: 4, n: 1, bells: 90,
            ask: '은어 향이 그립다냥. 한 마리만 구해다 줄 수 있냥? 강에서 가끔 올라온다냥.',
            done: '은어 한 마리… 이 향이다냥. 오늘은 기분 좋게 잠들겠다냥. 고맙다냥.' },
        ],
        tales: [
          {
            name: '낚시 명당 수첩',
            intro: '낚시 명당을 적어 둔 수첩이 있다냥. 그걸 다시 채우려는데… 귀찮으니 좀 도와라냥.',
            steps: [
              { k: 4, spot: 5, thing: '낚시 수첩',
                ask: '수첩부터 찾아야 한다냥. 남쪽 부두로 가는 길목에서 졸다가 두고 온 것 같다냥.',
                done: '내 수첩이다냥. 부두 길목까지 가 줬냥. 침 자국은 못 본 걸로 해라냥.' },
              { k: 0, g: 3, n: 2,
                ask: '강 명당이 아직 맞는지 봐야 한다냥. 붕어 2마리를 낚아 와 보라냥.',
                done: '붕어 2마리. 명당이 아직 살아 있다냥. 수첩에 동그라미를 쳤다냥.' },
              { k: 3, to: 3, thing: '낚시 초대 쪽지',
                ask: '두부가 낚시를 배우고 싶다더냥. 이 쪽지를 전해 달라냥. 내가 말하면 무뚝뚝하게 들린다냥.',
                done: '두부가 온다고 했냥. …시끄러워지겠다냥. 그래도 고맙다냥.' },
            ],
            end: '수첩이 다시 찼다냥. 네가 찾아 준 수첩에, 네가 낚아 온 붕어 자리와 두부와의 약속까지 적었다냥. 마지막 장엔 네 이름을 적어 뒀다냥. 명당은 같이 쓰는 거다냥.',
          },
          {
            name: '등대 다락방',
            intro: '등대 다락방을 제대로 된 낮잠 자리로 만들 거다냥. 단짝 손을 빌리겠다냥.',
            steps: [
              { k: 2, m: 0, n: 3,
                ask: '선반이 기울어서 생선 통조림이 굴러떨어진다냥. 나무토막 3개가 필요하다냥.',
                done: '나무토막 3개. 선반이 반듯해졌다냥.' },
              { k: 5,
                ask: '등대 앞에 볕 쬘 자리가 있으면 좋겠다냥. 남쪽 등대 근처에 가구를 하나 놓아 달라냥.',
                done: '등대 앞에 볕 자리가 생겼다냥. 벌써 한숨 잤다냥.' },
              { k: 6,
                ask: '마지막은 자장가다냥. 음악당에서 한 곡 연주해 주면, 그 가락으로 잠들겠다냥.',
                done: '좋은 가락이었다냥. 하품이 절로 났다냥.' },
            ],
            end: '다락방이 완성됐다냥. 네가 고쳐 준 선반, 놓아 준 볕 자리, 들려준 자장가… 낮잠이 이렇게 달 수 있는 줄 몰랐다냥. 가끔 와서 같이 자고 가라냥.',
          },
        ],
        home: {
          label: '남쪽 군도 등대', tile: [30, 48], wall: ['#dceef6', '#c6dcea'], floor: ['#b8c4cc', '#aab8c2'],
          items: [[1, 1, 'bed'], [8, 1, 'plant'], [4, 4, 'rug'], [7, 4, 'table']],
          adds: [['h2', 2, 5, 'sofa'], ['h4', 4, 1, 'fireplace'], ['k0', 7, 1, 'bookshelf'], ['k1', 5, 1, 'seachime']],
        },
      },
      {
        name: '두부', bday: [12, 30],
        hello: '안녕! 무슨 일이야, 깡총?',
        homeHello: '여기가 내 연습실이야! 북은 살살 쳐 줘, 깡총!',
        got: '와, 나한테 온 거구나! 고마워, 깡총!',
        love: '꺄아, 내가 제일 좋아하는 거야! 고마워, 깡총!',
        thanks: '고마워! 마음만으로도 기뻐, 깡총!',
        bdayToday: '내 생일 노래를 불러 주는 거야? 오늘은 내가 관객이네, 깡총!',
        bdayLate: '늦게 온 박수도 박수야. 고마워, 깡총!',
        likes: [[1, 1], [0, '복숭아'], [2, 1]],
        lines: [
          ['a', '피크닉 돗자리에서 과일 나눠 먹을래, 깡총!'],
          ['a', '동쪽 숲 농장에서 당근과 딸기를 수확할 수 있대!'],
          ['a', '동쪽 농장의 농장지기 보리가 일손을 찾고 있대, 깡총!'],
          ['a', '서쪽 사막 투기장은 모래와 오아시스가 진짜 멋져!'],
          ['a', '남쪽 섬마을 음악당에서 악사 소라가 악기 연주를 가르쳐 준대, 깡총!'],
          ['f0', '안녕! 난 두부야. 귀가 길어서 좋은 소리를 잘 들어, 깡총!'],
          ['f0', '새 이웃이다! 발소리 박자가 경쾌한걸?'],
          ['f1', '네가 오면 콧노래가 절로 나와, 깡총!'],
          ['f1', '우리 다음엔 같이 박자 맞춰 걸어 볼래?'],
          ['f2', '단짝이랑은 눈빛만 봐도 박자가 맞아, 깡총!'],
          ['f2', '네 웃음소리가 내가 제일 좋아하는 멜로디야.'],
          ['s0', '봄바람은 왈츠 박자야. 하나 둘 셋, 깡총!'],
          ['s1', '여름 불꽃은 북소리 같아서 가슴이 쿵쿵 뛰어!'],
          ['s2', '낙엽 떨어지는 소리로 노래를 만들고 있어.'],
          ['s3', '눈 오는 날은 세상이 조용해서 작은 소리도 잘 들려, 깡총!'],
          ['t0', '아침엔 새들이랑 발성 연습을 해, 깡총!'],
          ['t1', '낮에는 광장에서 춤 연습하기 딱 좋아!'],
          ['t2', '노을 질 때 부르는 노래는 조금 느리게.'],
          ['t3', '밤엔 자장가만 살살 부르는 거야. 쉿, 깡총.'],
          ['m', '오늘 밤은 별똥별 밤이야! 별이 떨어질 때마다 실로폰 소리가 나는 것 같지 않아?'],
          ['F', '축제 도장 모으는 중이지? 무대에 오르면 내가 박자 넣어 줄게, 깡총!'],
          ['e0', '전설의 물고기라니! 축하 노래를 지어야겠어, 깡총!'],
          ['e1', '탐험 다녀왔구나! 동굴에선 메아리가 어땠어?'],
          ['e2', '우승 축하해! 앙코르! 앙코르! 깡총!'],
          ['e3', '발표회는 최고의 무대였어. 기립 박수야, 깡총!'],
          ['k0', '네가 고쳐 준 큰북, 요즘 투기장 응원에서 제일 큰 소리를 내!'],
          ['k1', '달빛 피크닉 음악회, 또 열자. 이번엔 앙코르 곡도 준비할게, 깡총!'],
          ['l0', '신선 당근은 아삭아삭 소리까지 맛있어, 깡총!'],
          ['l1', '복숭아 향을 맡으면 달콤한 노래가 떠올라.'],
          ['l2', '알록달록 과일 화채는 눈으로 먼저 먹는 거야, 깡총!'],
          ['b', '{when} {name} 생일이래! 축하 노래 같이 부르자, 깡총!'],
          ['v', '일요일엔 떠돌이 요리사 소담이 온대. 재료만 주면 도시락을 만들어 준다더라!'],
        ],
        simple: [
          { k: 6, bells: 100,
            ask: '새 응원가를 짓는데 영감이 안 떠올라, 깡총. 음악당에서 아무 곡이나 한 번 연주해 줄래? 네 연주를 들으면 떠오를 것 같아!',
            done: '네가 연주한 곡, 바람을 타고 여기까지 들렸어! 덕분에 응원가 첫 소절이 나왔어. 고마워, 깡총!' },
          { k: 0, g: 6, n: 2, bells: 110,
            ask: '춤 연습을 했더니 배가 고파, 깡총. 신선 당근 2개만 가져다줄래? 아삭아삭 박자 맞춰 먹을 거야!',
            done: '당근 2개! 아삭, 아삭, 박자가 딱 맞아. 덕분에 다시 춤출 힘이 났어, 깡총!' },
          { k: 3, to: 6, thing: '악보', bells: 110,
            ask: '악사 소라한테 내가 쓴 악보를 보여 주고 싶어. 이 악보를 소라에게 전해 줄래? 직접 가면 떨려서 말을 못 할 것 같아, 깡총…',
            done: '소라가 악보를 받아 줬구나! 고칠 데를 봐 준대? 꿈만 같아. 고마워, 깡총!' },
          { k: 4, spot: 2, thing: '리본', bells: 90,
            ask: '해변에서 춤추다가 귀에 묶은 리본이 바람에 날아갔어, 깡총. 마을 해변을 한번 봐 줄래?',
            done: '내 리본! 해변에서 찾아 준 거지? 이게 있어야 회전이 예쁘게 돼. 고마워, 깡총!' },
        ],
        tales: [
          {
            name: '응원단의 큰북',
            intro: '투기장 응원단 큰북이 찢어졌어, 깡총! 다음 경기 전에 고치고 싶은데 도와줄래?',
            steps: [
              { k: 2, m: 0, n: 2,
                ask: '북통을 받칠 나무토막 2개가 필요해!',
                done: '나무토막 2개! 북통이 다시 단단해졌어, 깡총!' },
              { k: 3, to: 6, thing: '조율 부탁 쪽지',
                ask: '북소리는 악사 소라가 제일 잘 알아. 조율을 부탁하는 이 쪽지를 전해 줄래?',
                done: '소라가 조율하는 법을 적어 보내 줬구나! 역시 소라야!' },
              { k: 6,
                ask: '고친 북이랑 맞춰 볼 가락이 필요해. 음악당에서 한 곡 연주해 줄래? 여기서 박자를 따라 칠게!',
                done: '네 연주에 맞춰 쳐 봤어. 둥, 둥, 완벽해, 깡총!' },
            ],
            end: '큰북이 돌아왔어, 깡총! 네가 구해 준 나무토막, 소라에게 받아 온 조율법, 같이 맞춘 가락까지. 다음 경기 응원엔 네 이름을 박자로 넣을 거야!',
          },
          {
            name: '달빛 피크닉 음악회',
            intro: '단짝이랑 꼭 해 보고 싶던 게 있어. 달빛 아래 피크닉 음악회야, 깡총! 준비를 도와줄래?',
            steps: [
              { k: 4, spot: 6, thing: '악보',
                ask: '연주할 악보가 바람에 날아갔어! 동쪽 다리 쪽으로 팔랑팔랑 날아갔는데, 다리 앞을 찾아봐 줄래?',
                done: '악보다! 동쪽 다리까지 가서 찾아 줬구나. 한 장도 안 젖었어, 깡총!' },
              { k: 0, g: 1, n: 2,
                ask: '음악회엔 달콤한 간식이 있어야지. 복숭아 2개를 구해다 줄래?',
                done: '복숭아 2개! 향기만으로 벌써 음악회 같아.' },
              { k: 3, to: 2, thing: '초대장',
                ask: '마지막으로 모찌를 초대하고 싶어. 이 초대장을 전해 줄래? 모찌는 내가 가면 자는 척을 하거든, 깡총…',
                done: '모찌가 온다고 했어? 자는 척 안 하고? 우와!' },
            ],
            end: '달빛 피크닉 음악회, 대성공이야, 깡총! 네가 찾아 준 악보로 연주하고, 구해 준 복숭아를 나눠 먹고, 초대해 준 모찌까지 박수를 쳤어. 내 평생 제일 좋은 무대였어!',
          },
        ],
        home: {
          label: '투기장 대기소', tile: [8, 17], wall: ['#fbe8d0', '#f2d8b6'], floor: ['#d8b88c', '#ccac80'],
          items: [[1, 1, 'musicbox'], [8, 1, 'plant'], [4, 4, 'rug'], [7, 4, 'sofa'], [8, 5, 'bed']],
          adds: [['h2', 2, 1, 'musicbox'], ['h4', 2, 4, 'table'], ['k0', 5, 1, 'musicbox'], ['k1', 1, 5, 'icelamp']],
        },
      },
    ],
    // 떠돌이 방문객: 요일(0 일 ~ 6 토)마다 한 명. look = [몸, 머리, 얼굴, 등, 목도리], 빛깔 = 피부 · 머리카락 · 옷
    visitors: [
      { name: '달구', title: '보따리 상인', wd: 2, look: [1, 0, 0, 3, 4], skin: '#f6d4b0', hair: '#6a4630', shirt: '#c98a4a',
        hello: '어서 와! 섬 구석구석에서 모은 재료를 제값에 팔고 있어. 종류마다 하루 세 개까지야.',
        does: '재료를 벨로 팔아요 (종류마다 하루 3개)' },
      { name: '나루', title: '떠돌이 목수', wd: 4, look: [2, 0, 1, 0, 1], skin: '#ffe0c4', hair: '#4a5a3a', shirt: '#7a9a5a',
        hello: '뚝딱! 주문만 하면 그 자리에서 만들어 줄게. 다른 데서는 못 구하는 가구야.',
        does: '여기서만 구하는 가구를 벨로 만들어 줘요' },
      { name: '여울', title: '길잡이', wd: 6, look: [0, 4, 0, 1, 3], skin: '#ffe4cc', hair: '#3a5a7a', shirt: '#6ab0c8',
        hello: '길을 잃었니? 아직 못 찾은 것들이 어디 숨었는지 내가 좀 알지. 값은 안 받아.',
        does: '아직 못 찾은 도감 칸 · 보물 · 다음 별똥별 밤을 알려 줘요 (무료)' },
      { name: '소담', title: '떠돌이 요리사', wd: 0, look: [2, 4, 3, 0, 2], skin: '#ffe0c4', hair: '#7a4a5a', shirt: '#e89a8a',
        hello: '재료만 가져오면 뭐든 만들어 줄게. 조리법을 몰라도 괜찮아! 하루에 두 개까지야.',
        does: '내 재료로 도시락을 만들어 줘요 (모르는 조리법도, 하루 2개)' },
    ],
    visitSpot: [35.5, 27.5],
    // 보따리 상인이 파는 재료 번호와 값 (기준가의 1.5배를 10벨 단위로 올림. 팔 때 받는 가장 높은 값보다 비싸다)
    shopMats: [[0, 30], [2, 90], [3, 90], [4, 60], [5, 80]],
    // 새 가구: 목수 나루의 주문 가구 둘 + 생일 선물 하나
    furn: [
      { id: 'windmill', name: '바람개비 풍차', indoor: false, price: 900, from: '목수 나루 (목요일)' },
      { id: 'rockchair', name: '흔들의자', indoor: true, price: 1200, from: '목수 나루 (목요일)' },
      { id: 'bdaycake', name: '생일 케이크', indoor: true, price: 0, from: '주민의 생일을 처음 축하했을 때' },
    ],
    weekdays: ['일', '월', '화', '수', '목', '금', '토'],
    guide: [
      { title: '걸어 보기', keyShort: '방향키 · W A S D 로 걸어 보기', tapShort: '땅을 톡 눌러 걸어 보기', key: '방향키나 W A S D 로 걸어 보세요. 땅을 클릭해도 그쪽으로 걸어가요.', tap: '가고 싶은 땅을 톡 눌러 걸어 보세요.' },
      { title: '말 걸기', keyShort: '주민 곁에서 Space/E로 말 걸기', tapShort: '주민 곁에서 내 캐릭터를 톡', key: '주민 가까이에서 Space/E로 말을 걸어 보세요.', tap: '주민 가까이 가서 내 캐릭터를 톡 눌러 말을 걸어 보세요.' },
      { title: '첫 수확', keyShort: '낚시 · 채집 · 나무 흔들기로 첫 수확', tapShort: '낚시 · 채집 · 나무 흔들기로 첫 수확', key: '2번 낚싯대나 3번 잠자리채를 쓰거나, 나무 곁에서 Space/E로 흔들어 첫 수확을 해 보세요.', tap: '아래 도구 줄에서 낚싯대나 잠자리채를 고르거나, 나무 곁에서 내 캐릭터를 톡 눌러 첫 수확을 해 보세요.' },
      { title: '팔기', keyShort: '상점에서 수확한 것 팔기', tapShort: '상점에서 수확한 것 팔기', key: '위쪽 상점 버튼을 눌러 수확한 것을 팔아 보세요.', tap: '메뉴의 상점에서 수확한 것을 팔아 보세요.' },
      { title: '사서 놓기', keyShort: '상점에서 가구를 사서 놓기', tapShort: '상점에서 가구를 사서 놓기', key: '상점에서 가구를 하나 사서, 6번 도구로 섬에 놓거나 내 집에 놓아 보세요.', tap: '상점에서 가구를 하나 사서, 도구 줄의 가구로 섬에 놓거나 내 집에 놓아 보세요.' },
      { title: '3일 스케줄', keyShort: '육성에서 3일 스케줄 실행하기', tapShort: '육성에서 3일 스케줄 실행하기', key: '위쪽 육성 버튼을 눌러 3일 스케줄을 한 번 실행해 보세요.', tap: '육성을 눌러 3일 스케줄을 한 번 실행해 보세요.' },
      { title: '수첩 열기', keyShort: '수첩(T 키) 열어 보기', tapShort: '수첩 열어 보기', key: '위쪽 수첩 버튼(T 키)을 눌러 오늘의 할 일을 확인해 보세요.', tap: '수첩을 눌러 오늘의 할 일을 확인해 보세요.' },
    ],
    ui: {
      tab: '주민', tabHead: '주민 이야기',
      guideHead: '첫 안내', guideSkip: '그만 보기', guideAgain: '첫 안내 다시 보기', guideOff: '첫 안내를 껐어요. 수첩의 주민 탭에서 다시 켤 수 있어요.',
      guideOn: '첫 안내를 다시 켰어요.', guideAllDone: '첫 안내를 모두 마쳤어요!',
      guideNote: '일곱 걸음을 차례로 알려 줘요. 하지 않아도 되고, 언제든 끌 수 있어요.',
      openHead: '맡은 부탁', openNone: '맡은 부탁이 없어요. 주민에게 말을 걸어 보세요.',
      openNote: '부탁은 한 번에 둘까지 맡을 수 있어요. 기한이 없고, 그만둬도 아무 일도 없어요.',
      drop: '그만두기', dropped: '부탁을 그만뒀어요. 나중에 다시 맡을 수 있어요.',
      villHead: '주민', likeHead: '좋아하는 것', likeUnknown: '???', likeNote: '좋아하는 것은 주민의 말에서 알 수 있고, 알게 되면 여기에 적혀요.',
      bdayHead: '생일', giftDone: '오늘 선물함', giftOpen: '오늘 선물 가능',
      visitHead: '떠돌이 방문객', visitNote: '요일마다 한 명이 마을 광장 동쪽에 와요. 놓쳐도 다음 주에 다시 와요.',
      visitNone: '오늘은 방문객이 없어요.', visitGo: '방문객 자리로 이동',
      talk: '이야기하기', gift: '선물하기', ask: '부탁 들어 보기', accept: '맡을게', decline: '다음에 할게',
      finish: '부탁 마무리하기', deliver: '전해 주기', give: '건네기', back: '돌아가기', close: '닫기', next: '이어서 듣기',
      bday: '생일 축하해!', bdayLate: '늦었지만 생일 축하해!',
      full: '지금은 부탁을 둘까지만 맡을 수 있어요. 맡은 부탁을 끝내거나 그만두면 새로 맡을 수 있어요.',
      giftPick: '무엇을 선물할까요? 하루에 한 번, 무엇을 줘도 고마워해요.',
      giftNone: '선물할 것이 없어요. 가방의 수집품 · 도시락 · 재료를 선물할 수 있어요.',
      giftToday: '오늘은 이미 선물했어요. 내일 또 줄 수 있어요.',
      keepNote: '기증용 1개는 남겨 둬요', oldNote: '예전 값 그대로인 줄',
      clock: '기기의 날짜가 지난번보다 앞이에요. 날짜가 따라올 때까지 부탁 · 선물 · 생일 · 방문객은 쉬어요.',
      notHere: '오늘은 이 방문객이 오지 않는 날이에요.',
      shopFull: '재료함이 가득해요 (99개).', shopOut: '오늘 살 수 있는 만큼 샀어요.', noBells: '벨이 모자라요.',
      cookOut: '오늘은 여기까지! 다음 주에 또 만들어 줄게.', cookLack: '재료가 모자라요.', cookFull: '도시락 통이 가득해요 (종류마다 5개까지).',
      enter: '집에 들어가기', leave: '나가기', homeHint: '주민의 집이에요. 주민을 누르거나 Space/E로 말을 걸 수 있어요.',
      party: '생일잔치',
    },
  };

  // ---- 셈 도우미 ----
  function isNum(v) { return typeof v === 'number' && Number.isFinite(v); }
  function int(v, def, lo, hi) { return isNum(v) ? Math.max(lo, Math.min(hi, Math.floor(v))) : def; }
  function isObj(v) { return !!v && typeof v === 'object' && !Array.isArray(v); }
  function arr(v) { return Array.isArray(v) ? v : []; }
  function mix32(x) {
    x = Math.imul(x ^ (x >>> 16), 0x45d9f3b);
    x = Math.imul(x ^ (x >>> 16), 0x45d9f3b);
    return (x ^ (x >>> 16)) >>> 0;
  }
  function mix(a, b) { return mix32((Math.imul(a | 0, 0x9E3779B1) ^ Math.imul((b + 1) | 0, 0x85EBCA6B)) | 0); }
  function clampDay(n) { return isNum(n) ? Math.max(1, Math.min(DAY_NO_MAX, Math.floor(n))) : 1; }

  // ---- 달력 (날짜 번호 = 1970-01-01 부터 센 현지 날짜. 하루는 새벽 5시에 넘어간다: daily.js 의 dayNo 와 같은 번호) ----
  /** 날짜 번호 → [해, 달, 날] */
  function civil(day) {
    const z = day + 719468;
    const era = Math.floor(z / 146097);
    const doe = z - era * 146097;
    const yoe = Math.floor((doe - Math.floor(doe / 1460) + Math.floor(doe / 36524) - Math.floor(doe / 146096)) / 365);
    const doy = doe - (365 * yoe + Math.floor(yoe / 4) - Math.floor(yoe / 100));
    const mp = Math.floor((5 * doy + 2) / 153);
    const d = doy - Math.floor((153 * mp + 2) / 5) + 1;
    const m = mp < 10 ? mp + 3 : mp - 9;
    return [yoe + era * 400 + (m <= 2 ? 1 : 0), m, d];
  }
  /** [해, 달, 날] → 날짜 번호 */
  function dayOf(y, m, d) {
    const yy = y - (m <= 2 ? 1 : 0);
    const era = Math.floor(yy / 400);
    const yoe = yy - era * 400;
    const doy = Math.floor((153 * (m + (m > 2 ? -3 : 9)) + 2) / 5) + d - 1;
    const doe = yoe * 365 + Math.floor(yoe / 4) - Math.floor(yoe / 100) + doy;
    return era * 146097 + doe - 719468;
  }
  /** 요일 (0 일 ~ 6 토) */
  function weekday(day) { return ((day + 4) % 7 + 7) % 7; }
  /**
   * 그 주민의 생일이 오늘과 어떤 사이인가.
   * 돌려주는 값: { kind: 0 멀다 | 1 곧(사흘 안) | 2 오늘 | 3 지났지만 축하할 수 있다(닷새 안), diff: 오늘 − 생일, year: 그 생일의 해, next: 다음 생일까지 남은 날 }
   */
  function bdayInfo(v, day) {
    const [m, d] = DATA.villagers[v].bday;
    const y = civil(day)[0];
    let next = 0;
    const out = { kind: 0, diff: 0, year: 0, next: 0 };
    for (const yy of [y - 1, y, y + 1]) {
      const b = dayOf(yy, m, d);
      const diff = day - b;
      if (diff >= -BDAY_AHEAD && diff <= BDAY_LATE) { out.kind = diff < 0 ? 1 : diff === 0 ? 2 : 3; out.diff = diff; out.year = yy; }
      if (b >= day && next === 0) next = b - day + 1;
    }
    out.next = Math.max(0, next - 1);
    return out;
  }
  /** "오늘" · "내일" · "모레" · "사흘 뒤" */
  function whenWord(daysAhead) { return daysAhead <= 0 ? '오늘' : daysAhead === 1 ? '내일' : daysAhead === 2 ? '모레' : '사흘 뒤'; }
  /** 그날 오는 방문객 번호 (없으면 -1) */
  function visitorOn(day) {
    const wd = weekday(day);
    return DATA.visitors.findIndex(x => x.wd === wd);
  }
  /** 그 방문객이 다음에 오는 날까지 남은 날 (오늘이면 0) */
  function visitorIn(day, idx) { return ((DATA.visitors[idx].wd - weekday(day)) % 7 + 7) % 7; }

  // ---- 상태 ----
  /** fresh = 저장이 아예 없는 새 섬인가 (그때만 첫 안내가 저절로 시작된다) */
  function emptyState(fresh) {
    return {
      ver: 1,
      // 첫 안내: st 0 시작한 적 없음(예전 저장) · 1 안내 중 · 2 마침 · 3 끔. bits = 마친 걸음(비트 0~6) + 가구를 샀는가(비트 7). paid = 벨을 받았는가
      guide: { st: fresh ? 1 : 0, bits: 0, paid: false, walked: 0 },
      seenDay: 0,
      gift: [0, 0, 0, 0],       // 주민별 마지막으로 선물한 날
      likes: [0, 0, 0, 0],      // 주민별 알게 된 좋아하는 것 (비트 0~2)
      sday: [0, 0, 0, 0],       // 주민별 작은 부탁을 마지막으로 끝낸 날
      nudge: [0, 0, 0, 0],      // 주민별 부탁을 마지막으로 들어 본 날 (그날은 저절로 다시 묻지 않는다)
      tdone: [0, 0, 0, 0],      // 주민별 끝낸 이야기 수 (0~2)
      tstep: [0, 0, 0, 0],      // 주민별 지금 이야기의 걸음 (0~2)
      open: [],                 // 맡은 부탁: { v, t: 0 작은 부탁 | 1 이야기, id, got: 0 | 1 }
      scount: 0,                // 끝낸 작은 부탁 수
      ev: [0, 0, 0, 0],         // 최근 일이 있었던 날: 전설의 물고기 · 탐험 완주 · 콘테스트 우승 · 발표회
      told: [0, 0, 0, 0],       // 주민별 그 일을 이미 말했는가 (비트 0~3)
      legend: false,            // 전설의 물고기를 낚은 적이 있는가
      bday: [0, 0, 0, 0],       // 주민별 마지막으로 축하한 생일의 해
      cake: false,              // 생일 케이크를 받았는가 (한 번뿐)
      toldDay: 0,               // 생일 · 방문객을 채팅 칸에 알린 날
      vis: { day: 0, bought: [0, 0, 0, 0, 0, 0], cooked: 0 },
      last: [-1, -1, -1, -1],   // 주민별 바로 전에 한 말의 번호
    };
  }
  function normOpen(r, seen) {
    if (!isObj(r)) return null;
    const v = int(r.v, -1, -1, V_COUNT - 1), t = int(r.t, -1, -1, 1);
    if (v < 0 || t < 0 || seen.has(v)) return null;
    const id = int(r.id, -1, -1, t === 0 ? 3 : 1);
    if (id < 0) return null;
    seen.add(v);
    return { v, t, id, got: int(r.got, 0, 0, 1) };
  }
  /** 저장된 주민 이야기를 다듬는다. 모양이 틀린 칸은 기본값. raw 가 없으면(예전 저장) 첫 안내는 시작하지 않은 상태다. */
  function normalize(raw) {
    const out = emptyState(false);
    if (!isObj(raw)) return out;
    const four = (a, def, lo, hi) => [0, 1, 2, 3].map(i => int(arr(a)[i], def, lo, hi));
    const g = isObj(raw.guide) ? raw.guide : {};
    out.guide = { st: int(g.st, 0, 0, 3), bits: int(g.bits, 0, 0, 255), paid: g.paid === true, walked: int(g.walked, 0, 0, GUIDE_WALK_PX) };
    out.seenDay = int(raw.seenDay, 0, 0, DAY_NO_MAX);
    out.gift = four(raw.gift, 0, 0, DAY_NO_MAX);
    out.likes = four(raw.likes, 0, 0, 7);
    out.sday = four(raw.sday, 0, 0, DAY_NO_MAX);
    out.nudge = four(raw.nudge, 0, 0, DAY_NO_MAX);
    out.tdone = four(raw.tdone, 0, 0, 2);
    out.tstep = four(raw.tstep, 0, 0, 2);
    const seen = new Set();
    out.open = arr(raw.open).map(r => normOpen(r, seen)).filter(Boolean)
      // 이미 끝낸 이야기를 다시 들고 있을 수는 없다
      .filter(r => r.t === 0 || r.id === out.tdone[r.v]).slice(0, OPEN_MAX);
    out.scount = int(raw.scount, 0, 0, COUNT_MAX);
    out.ev = four(raw.ev, 0, 0, DAY_NO_MAX);
    out.told = four(raw.told, 0, 0, 15);
    out.legend = raw.legend === true;
    out.bday = four(raw.bday, 0, 0, 9999);
    out.cake = raw.cake === true;
    out.toldDay = int(raw.toldDay, 0, 0, DAY_NO_MAX);
    const vs = isObj(raw.vis) ? raw.vis : {};
    out.vis = { day: int(vs.day, 0, 0, DAY_NO_MAX), bought: [0, 1, 2, 3, 4, 5].map(i => int(arr(vs.bought)[i], 0, 0, SHOP_PER_KIND)), cooked: int(vs.cooked, 0, 0, COOK_PER_DAY) };
    out.last = four(raw.last, -1, -1, 63);
    return out;
  }
  /** 시계가 지난번보다 뒤로 갔는가 (그동안에는 날짜로 세는 것들이 쉰다) */
  function clockOk(state, day) { return day >= state.seenDay; }
  /** 오늘 날짜를 적어 둔다 (본 적 있는 가장 큰 날짜는 내려가지 않는다). 방문객의 하루치 셈도 새 날이면 비운다. */
  function touchDay(state, day) {
    if (day > state.seenDay) state.seenDay = day;
    if (clockOk(state, day) && state.vis.day !== day) state.vis = { day, bought: [0, 0, 0, 0, 0, 0], cooked: 0 };
  }

  // ---- 첫 안내 ----
  function guideStepDone(g, i) { return i === 4 ? (g.bits & 16) !== 0 && (g.bits & 128) !== 0 : (g.bits & (1 << i)) !== 0; }
  function guideCount(g) { let n = 0; for (let i = 0; i < GUIDE_STEPS; i++) if (guideStepDone(g, i)) n++; return n; }
  /** 지금 보여 줄 걸음 번호 (안내 중이 아니면 -1) */
  function guideStep(g) {
    if (g.st !== 1) return -1;
    for (let i = 0; i < GUIDE_STEPS; i++) if (!guideStepDone(g, i)) return i;
    return -1;
  }
  /**
   * 플레이어가 실제로 한 일을 적는다. what: 0 걷기(px) · 1 말 걸기 · 2 수확 · 3 팔기 · 4 가구 놓기 · 5 스케줄 · 6 수첩 · 7 가구 사기
   * 돌려주는 값: { step: 이번에 마친 걸음(-1 이면 없음), finished: 이번에 일곱 걸음이 모두 끝났는가, pay: 이번에 받을 벨 }
   */
  function guideMark(state, what, amount) {
    const g = state.guide;
    const out = { step: -1, finished: false, pay: 0 };
    if (g.st !== 1) return out;
    const before = guideCount(g);
    const was = [0, 1, 2, 3, 4, 5, 6].map(i => guideStepDone(g, i));
    if (what === 0) {
      g.walked = Math.min(GUIDE_WALK_PX, g.walked + Math.max(0, Math.floor(amount || 0)));
      if (g.walked >= GUIDE_WALK_PX) g.bits |= 1;
    } else if (what >= 1 && what <= 7) g.bits |= (1 << what);
    const after = guideCount(g);
    if (after > before) out.step = [0, 1, 2, 3, 4, 5, 6].find(i => !was[i] && guideStepDone(g, i));
    if (after >= GUIDE_STEPS) {
      g.st = 2;
      out.finished = true;
      if (!g.paid) { g.paid = true; out.pay = GUIDE_BELLS; }
    }
    return out;
  }
  function guideSkip(state) { if (state.guide.st === 1) state.guide.st = 3; }
  /** 다시 켠다. 이미 다 마쳤으면 마친 상태로 남는다 (벨은 다시 주지 않는다). */
  function guideReopen(state) {
    const g = state.guide;
    if (g.st === 1) return;
    g.st = guideCount(g) >= GUIDE_STEPS ? 2 : 1;
  }
  /** 안내 줄에 쓸 글 (안내 중이 아니면 null). touch = 손가락 화면인가 */
  function guideCard(state, touch) {
    const i = guideStep(state.guide);
    if (i < 0) return null;
    const s = DATA.guide[i];
    return { step: i, head: `${DATA.ui.guideHead} ${i + 1}/${GUIDE_STEPS} · ${s.title}`, text: touch ? s.tap : s.key, line: `안내 ${i + 1}/${GUIDE_STEPS} · ${touch ? s.tapShort : s.keyShort}` };
  }
  function guideDoneToast(step) { return `${DATA.ui.guideHead}: '${DATA.guide[step].title}' 완료!`; }
  function guideFinishToast(pay) { return pay > 0 ? `${DATA.ui.guideAllDone} 축하 선물로 ${fmtBell(pay)}벨을 받았어요.` : DATA.ui.guideAllDone; }

  // ---- 주민의 말 ----
  /** 우정 하트 수 → 단계 (0 아는 사이 · 1 친한 이웃 · 2 단짝) */
  function stageOf(hearts) { return hearts >= 4 ? 2 : hearts >= 2 ? 1 : 0; }
  /** 최근에 있었고 그 주민이 아직 말하지 않은 일의 번호들 */
  function freshEvents(state, v, day) {
    const out = [];
    for (let e = 0; e < 4; e++) {
      const at = state.ev[e];
      if (at > 0 && day >= at && day - at < EV_DAYS && (state.told[v] & (1 << e)) === 0) out.push(e);
    }
    return out;
  }
  /** 곧 생일인(오늘 포함) 다른 주민: [주민 번호, 남은 날] (없으면 null) */
  function bdaySoonOther(v, day) {
    for (let o = 0; o < V_COUNT; o++) {
      if (o === v) continue;
      const b = bdayInfo(o, day);
      if (b.kind === 1 || b.kind === 2) return [o, -b.diff];
    }
    return null;
  }
  /**
   * 그 주민이 지금 할 말을 고른다. c = { day, hearts[4], season, time, meteor, fest }, u = 0 이상 1 미만의 수.
   * 돌려주는 값: { idx, text, like: 이 말로 알게 되는 좋아하는 것(-1 이면 없음), event: 이 말이 다룬 최근 일(-1 이면 없음) }
   */
  function pickLine(state, v, c, u) {
    const V = DATA.villagers[v];
    const fresh = freshEvents(state, v, c.day);
    if (fresh.length) {
      const idx = V.lines.findIndex(l => l[0] === 'e' + fresh[0]);
      return { idx, text: V.lines[idx][1], like: -1, event: fresh[0] };
    }
    const stage = stageOf(c.hearts[v]);
    const soon = bdaySoonOther(v, c.day);
    const ok = (code) => {
      const k = code[0], n = code.length > 1 ? Number(code.slice(1)) : 0;
      if (k === 'a' || k === 'l' || k === 'v') return true;
      if (k === 'f') return n === stage;
      if (k === 's') return n === c.season;
      if (k === 't') return n === c.time;
      if (k === 'm') return !!c.meteor;
      if (k === 'F') return !!c.fest;
      if (k === 'k') return state.tdone[v] > n;
      if (k === 'b') return !!soon;
      return false; // 'e' 는 위에서만 고른다
    };
    let pool = [];
    V.lines.forEach((l, i) => { if (ok(l[0])) pool.push(i); });
    if (pool.length > 1) pool = pool.filter(i => i !== state.last[v]);
    const idx = pool[Math.min(pool.length - 1, Math.floor(Math.max(0, u) * pool.length))];
    const code = V.lines[idx][0];
    let text = V.lines[idx][1];
    if (code === 'b') text = text.replace('{when}', whenWord(soon[1])).replace('{name}', DATA.villagers[soon[0]].name);
    return { idx, text, like: code[0] === 'l' ? Number(code.slice(1)) : -1, event: -1 };
  }
  /** 고른 말을 했다고 적는다 (같은 말을 잇달아 하지 않게, 최근 일은 한 번만 말하게, 좋아하는 것은 수첩에 적히게). */
  function saidLine(state, v, pick) {
    state.last[v] = pick.idx;
    if (pick.event >= 0) state.told[v] |= (1 << pick.event);
    let learned = false;
    if (pick.like >= 0 && (state.likes[v] & (1 << pick.like)) === 0) { state.likes[v] |= (1 << pick.like); learned = true; }
    return learned;
  }
  /** 최근 일을 적는다 (주민들이 다시 한 번씩 그 이야기를 한다). 전설의 물고기는 처음 낚았을 때만. */
  function noteEvent(state, e, day) {
    if (e === EV.LEGEND) { if (state.legend) return false; state.legend = true; }
    state.ev[e] = clampDay(day);
    for (let v = 0; v < V_COUNT; v++) state.told[v] &= ~(1 << e);
    return true;
  }

  // ---- 좋아하는 것 · 선물 ----
  function cropNames(c) { return [0, 1, 2].map(q => B.cropItemName(c, q)); }
  function likeName(like) {
    return like[0] === 0 ? like[1] : like[0] === 1 ? B.cropItemName(like[1], 0) : like[0] === 2 ? LK.DISHES[like[1]].name : LK.MATS[like[1]].name;
  }
  /** 선물 g = { k: 0 가방의 물건 | 1 도시락 | 2 재료, id: 도시락·재료 번호, name } 가 그 주민이 좋아하는 것이면 그 번호 (아니면 -1) */
  function giftFav(v, g) {
    return DATA.villagers[v].likes.findIndex(like =>
      like[0] === 0 ? g.k === 0 && g.name === like[1]
        : like[0] === 1 ? g.k === 0 && cropNames(like[1]).includes(g.name)
          : like[0] === 2 ? g.k === 1 && g.id === like[1]
            : g.k === 2 && g.id === like[1]);
  }
  function canGift(state, v, day) { return clockOk(state, day) && state.gift[v] !== day; }

  // ---- 부탁 ----
  function goodNames(g) { const x = DATA.goods[g]; return x[0] === 1 ? cropNames(x[1]) : [x[1]]; }
  function goodName(g) { return goodNames(g)[0]; }
  /** 맡은 부탁 r 의 지금 걸음에 해당하는 표 한 줄 */
  function reqDef(state, r) {
    const V = DATA.villagers[r.v];
    return r.t === 0 ? V.simple[r.id] : V.tales[r.id].steps[state.tstep[r.v]];
  }
  function reqTitle(state, r) {
    const V = DATA.villagers[r.v];
    return r.t === 0 ? `${V.name}의 부탁` : `${V.name}의 이야기 '${V.tales[r.id].name}' ${state.tstep[r.v] + 1}/3`;
  }
  /** 무엇을 하면 되는지 한 줄로 */
  function needLine(v, def) {
    const V = DATA.villagers[v];
    if (def.k === KIND.BRING) return `${goodName(def.g)} ${def.n}개를 ${V.name}에게 가져다주기`;
    if (def.k === KIND.DISH) return `${LK.DISHES[def.d].name} 1개를 ${V.name}에게 건네기`;
    if (def.k === KIND.MAT) return `${LK.MATS[def.m].name} ${def.n}개를 ${V.name}에게 건네기`;
    if (def.k === KIND.CARRY) return `${DATA.targets[def.to]}에게 말을 걸어 '${def.thing}' 전하기`;
    if (def.k === KIND.LOOK) return `${DATA.spots[def.spot][2]}에서 반짝이는 '${def.thing}' 찾기`;
    if (def.k === KIND.PLACE) return `${V.home.label} 근처에 야외 가구 하나 놓기`;
    return '남쪽 음악당에서 아무 곡이나 한 번 끝까지 연주하기';
  }
  /** 받는 것을 한 줄로 */
  function rewardLine(r, def, lastStep) {
    const pts = r.t === 1 ? PTS_STEP : (def.k === KIND.DISH || def.k === KIND.MAT) ? PTS_SIMPLE_MADE : PTS_SIMPLE;
    let s = `우정 +${pts}`;
    if (r.t === 0 && def.bells > 0) s += ` · ${fmtBell(def.bells)}벨`;
    if (r.t === 1 && lastStep) s += ` · 이야기를 마치면 ${fmtBell(TALE_REWARD[r.id][0])}벨과 스탬프 ${TALE_REWARD[r.id][1]}개`;
    return s;
  }
  function rowsCount(rows) { return arr(rows).reduce((s, x) => s + x[2], 0); }
  /** 값싼 줄부터 n개를 고른다: [[이름, 값, 개수]] (모자라면 null) */
  function takePlan(rows, n) {
    const out = [];
    let need = n;
    for (const [name, price, cnt] of arr(rows)) {
      const k = Math.min(need, cnt);
      if (k > 0) { out.push([name, price, k]); need -= k; }
      if (need <= 0) break;
    }
    return need > 0 ? null : out;
  }
  /**
   * 맡은 부탁의 지금 상태. c = { goods[9]: [[이름, 값, 개수]] (값싼 줄부터, 기증용으로 남길 것은 뺀 수), dishes[7], mats[6], placed[4] }
   * 돌려주는 값: { ready, have, need }
   */
  function reqStatus(state, r, c) {
    const def = reqDef(state, r);
    if (def.k === KIND.BRING) { const have = rowsCount(c.goods[def.g]); return { ready: have >= def.n, have, need: def.n }; }
    if (def.k === KIND.DISH) { const have = c.dishes[def.d] || 0; return { ready: have >= 1, have, need: 1 }; }
    if (def.k === KIND.MAT) { const have = c.mats[def.m] || 0; return { ready: have >= def.n, have, need: def.n }; }
    if (def.k === KIND.PLACE) return { ready: !!c.placed[r.v], have: c.placed[r.v] ? 1 : 0, need: 1 };
    return { ready: r.got === 1, have: r.got, need: 1 };
  }
  /** 지금 상태를 한 줄로 */
  function statusLine(state, r, c) {
    const def = reqDef(state, r), st = reqStatus(state, r, c), V = DATA.villagers[r.v];
    if (st.ready) return `준비됐어요! ${V.name}에게 말을 걸어 마무리하세요.`;
    if (def.k === KIND.BRING || def.k === KIND.DISH || def.k === KIND.MAT) return `${needLine(r.v, def)} (지금 ${st.have}/${st.need})`;
    return needLine(r.v, def);
  }
  /** 그 주민이 오늘 낼 작은 부탁의 번호: 날짜로 정해지고, 지금 할 수 없는 것(모르는 도시락)은 건너뛴다. */
  function simpleFor(v, day, c) {
    const start = mix(day, v) % 4;
    for (let j = 0; j < 4; j++) {
      const id = (start + j) % 4;
      const def = DATA.villagers[v].simple[id];
      if (def.k === KIND.DISH && !(c.dishKnown && c.dishKnown[def.d])) continue;
      return id;
    }
    return start;
  }
  /** 그 주민이 지금 새로 낼 수 있는 부탁: { t, id } (없으면 null). 이미 그 주민의 부탁을 맡고 있으면 없다. */
  function offerFor(state, v, c) {
    if (!clockOk(state, c.day) || state.open.some(r => r.v === v)) return null;
    const td = state.tdone[v];
    if (td < 2 && c.hearts[v] >= TALE_HEARTS[td]) {
      const def = DATA.villagers[v].tales[td].steps[state.tstep[v]];
      if (!(def.k === KIND.DISH && !(c.dishKnown && c.dishKnown[def.d]))) return { t: 1, id: td };
    }
    if (state.sday[v] === c.day) return null;
    return { t: 0, id: simpleFor(v, c.day, c) };
  }
  /** 다른 이의 부탁으로 그 상대(전해 줄 상대 번호)에게 전할 것이 있는 맡은 부탁의 번호들 */
  function carryFor(state, target) {
    const out = [];
    state.open.forEach((r, i) => { const def = reqDef(state, r); if (def.k === KIND.CARRY && def.to === target && r.got === 0) out.push(i); });
    return out;
  }
  /** 그 상대에게 말을 걸었다: 전할 것이 있으면 전하고 알릴 글들을 돌려준다. */
  function carryDeliver(state, target) {
    const notes = [];
    for (const i of carryFor(state, target)) {
      const r = state.open[i], def = reqDef(state, r);
      r.got = 1;
      notes.push(`${DATA.targets[def.to]}에게 ${DATA.villagers[r.v].name}의 '${def.thing}' 전하기 완료! ${DATA.villagers[r.v].name}에게 돌아가 알려 주세요.`);
    }
    return notes;
  }
  /** 찾을 물건이 지금 놓여 있는 자리들: [{ open: 맡은 부탁 번호, spot, x, y, thing }] */
  function lookSpots(state) {
    const out = [];
    state.open.forEach((r, i) => {
      const def = reqDef(state, r);
      if (def.k === KIND.LOOK && r.got === 0) out.push({ open: i, spot: def.spot, x: DATA.spots[def.spot][0], y: DATA.spots[def.spot][1], thing: def.thing });
    });
    return out;
  }
  /** 찾을 물건을 주웠다. */
  function lookFound(state, openIdx) {
    const r = state.open[openIdx];
    if (!r) return '';
    const def = reqDef(state, r);
    if (def.k !== KIND.LOOK || r.got === 1) return '';
    r.got = 1;
    return `찾았어요: '${def.thing}'. ${DATA.villagers[r.v].name}에게 가져다주세요.`;
  }
  /** 곡 하나를 끝까지 연주했다: 연주를 기다리던 부탁들이 채워진다. 알릴 글들을 돌려준다. */
  function songPlayed(state) {
    const notes = [];
    for (const r of state.open) {
      const def = reqDef(state, r);
      if (def.k === KIND.SONG && r.got === 0) { r.got = 1; notes.push(`${DATA.villagers[r.v].name}에게 들려줄 연주를 마쳤어요! 돌아가 알려 주세요.`); }
    }
    return notes;
  }
  /** 맡은 부탁을 그만둔다 (벌 없음. 이야기는 그 걸음에서 다시 맡을 수 있다). */
  function dropOpen(state, openIdx) {
    if (!state.open[openIdx]) return false;
    state.open.splice(openIdx, 1);
    return true;
  }
  /** 머리 위에 표시를 띄울 일이 있는가: 0 없음 · 1 들어 볼 부탁 · 2 마무리할 부탁이나 받을 것 · 3 생일 */
  function markOf(state, v, c) {
    const b = bdayInfo(v, c.day);
    if (clockOk(state, c.day) && (b.kind === 2 || b.kind === 3) && state.bday[v] < b.year) return 3;
    if (carryFor(state, v).length) return 2;
    if (state.open.some(r => r.v === v && reqStatus(state, r, c).ready)) return 2;
    if (offerFor(state, v, c) && state.open.length < OPEN_MAX && state.nudge[v] !== c.day) return 1;
    return 0;
  }

  // ---- 창 (주민 · 방문객): 무엇을 보여 줄지와 눌렀을 때 할 일 ----
  // who = { t: 0 주민 | 1 방문객, i }, view = { id, arg, said }
  // 돌려주는 창: { title, sub, lines: [글], rows: [{ id, label, note, on }], scene: '' | 'party' }
  function row(id, label, note, on) { return { id, label, note: note || '', on: on !== false }; }
  function heartBar(n) { const k = Math.max(0, Math.min(5, n)); return '♥'.repeat(k) + '♡'.repeat(5 - k); }
  function bdayText(v) { const [m, d] = DATA.villagers[v].bday; return `${m}월 ${d}일`; }
  function takeLines(plan) { return plan.map(([name, price, n]) => `${name} ${n}개 (상점 값 ${fmtBell(price)}벨)`); }

  function villagerWindow(state, v, view, c) {
    const V = DATA.villagers[v], U = DATA.ui;
    const hearts = c.hearts[v];
    const out = { title: V.name, sub: `${heartBar(hearts)} · ${DATA.stageNames[stageOf(hearts)]}`, lines: [], rows: [], scene: '' };
    const ok = clockOk(state, c.day);
    const mine = state.open.findIndex(r => r.v === v);
    const id = view.id;
    if (id === 'offer') {
      const o = offerFor(state, v, c);
      if (o) {
        const r = { v, t: o.t, id: o.id, got: 0 };
        const def = reqDef(state, r);
        if (o.t === 1) { out.lines.push(`이야기 '${V.tales[o.id].name}' ${state.tstep[v] + 1}/3`); if (state.tstep[v] === 0) out.lines.push(V.tales[o.id].intro); }
        out.lines.push(def.ask, `할 일: ${needLine(v, def)}`, `받는 것: ${rewardLine(r, def, true)}`);
        if (state.open.length >= OPEN_MAX) out.lines.push(U.full);
        out.rows.push(row('accept', U.accept, '', state.open.length < OPEN_MAX), row('decline', U.decline));
        return out;
      }
    } else if (id === 'turn' && mine >= 0) {
      const r = state.open[mine], def = reqDef(state, r), st = reqStatus(state, r, c);
      if (st.ready && (def.k === KIND.BRING || def.k === KIND.DISH || def.k === KIND.MAT)) {
        out.lines.push(`${reqTitle(state, r)}: 아래의 것을 건넬까요?`);
        if (def.k === KIND.BRING) out.lines.push(...takeLines(takePlan(c.goods[def.g], def.n)));
        else if (def.k === KIND.DISH) out.lines.push(`${LK.DISHES[def.d].name} 1개 (도시락 통 ${st.have}개 가운데)`);
        else out.lines.push(`${LK.MATS[def.m].name} ${def.n}개 (재료함 ${st.have}개 가운데)`);
        out.rows.push(row('turnGo', U.give), row('main', U.back));
        return out;
      }
    } else if (id === 'thanks' || id === 'end' || id === 'party' || id === 'gifted') {
      out.lines.push(...arr(view.arg));
      if (id === 'party') out.scene = 'party';
      // 이야기의 다음 걸음이 이어지면 바로 들을 수 있다
      if (id === 'thanks' && mine >= 0 && state.open[mine].t === 1) out.rows.push(row('nextStep', U.next));
      out.rows.push(row('main', U.back), row('close', U.close));
      return out;
    } else if (id === 'next' && mine >= 0 && state.open[mine].t === 1) {
      const r = state.open[mine], def = reqDef(state, r);
      out.lines.push(reqTitle(state, r), def.ask, `할 일: ${needLine(v, def)}`, `받는 것: ${rewardLine(r, def, true)}`);
      out.rows.push(row('main', U.back), row('close', U.close));
      return out;
    } else if (id === 'gift') {
      if (!canGift(state, v, c.day)) out.lines.push(ok ? U.giftToday : U.clock);
      else if (!arr(c.gifts).length) out.lines.push(U.giftNone);
      else {
        out.lines.push(U.giftPick);
        c.gifts.forEach((g, i) => {
          const fav = giftFav(v, g);
          const known = fav >= 0 && (state.likes[v] & (1 << fav)) !== 0;
          const kind = g.k === 0 ? `상점 값 ${fmtBell(g.price)}벨` : g.k === 1 ? '도시락' : '재료';
          out.rows.push(row('giftPick:' + i, `${g.name} (가진 수 ${g.n})`, kind + (known ? ` · ${V.name}의 취향` : '') + (g.old ? ` · ${U.oldNote}` : '')));
        });
      }
      out.rows.push(row('main', U.back));
      return out;
    } else if (id === 'giftOk') {
      const g = arr(c.gifts)[view.arg];
      if (g && canGift(state, v, c.day)) {
        out.lines.push(`${V.name}에게 ${g.name} 1개를 선물할까요?`, g.k === 0 ? `상점에 팔면 ${fmtBell(g.price)}벨이에요.${g.old ? ' (' + U.oldNote + ')' : ''}` : g.k === 1 ? '도시락은 다시 만들 수 있어요.' : '재료는 다시 모을 수 있어요.');
        out.rows.push(row('giftGo:' + view.arg, U.give), row('gift', U.back));
        return out;
      }
    }
    // 처음 화면
    out.lines.push(view.said || V.hello);
    if (!ok) out.lines.push(U.clock);
    const b = bdayInfo(v, c.day);
    const bdayOpen = ok && (b.kind === 2 || b.kind === 3) && state.bday[v] < b.year;
    if (b.kind === 2) out.lines.push(`오늘은 ${V.name}의 생일이에요!`);
    else if (b.kind === 3 && bdayOpen) out.lines.push(`${V.name}의 생일이 ${b.diff}일 지났지만, 아직 축하할 수 있어요.`);
    else if (b.kind === 1) out.lines.push(`${whenWord(-b.diff)} (${bdayText(v)})은 ${V.name}의 생일이에요.`);
    if (mine >= 0) out.lines.push(`${reqTitle(state, state.open[mine])} · ${statusLine(state, state.open[mine], c)}`);
    out.rows.push(row('talk', U.talk));
    if (bdayOpen) out.rows.push(row('bday', b.kind === 2 ? U.bday : U.bdayLate));
    for (const i of carryFor(state, v)) {
      const r = state.open[i], def = reqDef(state, r);
      out.rows.push(row('deliver:' + i, `${DATA.villagers[r.v].name}의 '${def.thing}' ${U.deliver}`));
    }
    if (mine >= 0) {
      const r = state.open[mine], def = reqDef(state, r), st = reqStatus(state, r, c);
      out.rows.push(row('turn', U.finish, st.ready ? '' : needLine(v, def), st.ready));
      out.rows.push(row('drop', U.drop, '벌은 없어요'));
    } else if (offerFor(state, v, c)) {
      out.rows.push(row('ask', U.ask));
    }
    out.rows.push(row('gift', U.gift, canGift(state, v, c.day) ? '' : (ok ? U.giftToday : ''), canGift(state, v, c.day)));
    out.rows.push(row('close', U.close));
    return out;
  }

  function visitorWindow(state, x, view, c) {
    const X = DATA.visitors[x], U = DATA.ui;
    const out = { title: `${X.title} ${X.name}`, sub: `${DATA.weekdays[X.wd]}요일의 방문객`, lines: [], rows: [], scene: '' };
    const here = clockOk(state, c.day) && visitorOn(c.day) === x;
    if (!here) {
      out.lines.push(clockOk(state, c.day) ? U.notHere : U.clock);
      out.rows.push(row('close', U.close));
      return out;
    }
    out.lines.push(view.said || X.hello);
    const vis = state.vis.day === c.day ? state.vis : { bought: [0, 0, 0, 0, 0, 0], cooked: 0 };
    if (x === 0) {
      for (const [m, price] of DATA.shopMats) {
        const left = SHOP_PER_KIND - vis.bought[m], have = c.mats[m] || 0;
        const why = left <= 0 ? U.shopOut : have >= LK.MAT_MAX ? U.shopFull : c.bells < price ? U.noBells : '';
        out.rows.push(row('buy:' + m, `${LK.MATS[m].name} 1개 · ${fmtBell(price)}벨`, why || `오늘 ${left}개 남음 · 재료함 ${have}개`, !why));
      }
    } else if (x === 1) {
      DATA.furn.forEach((f, i) => {
        if (f.price <= 0) return;
        out.rows.push(row('order:' + i, `${f.name} 주문 · ${fmtBell(f.price)}벨`, c.bells < f.price ? U.noBells : `${f.indoor ? '실내' : '야외'} 가구 · 가진 수 ${arr(c.furnOwn)[i] || 0}`, c.bells >= f.price));
      });
    } else if (x === 2) {
      out.lines.push(...arr(c.tips));
    } else {
      const left = COOK_PER_DAY - vis.cooked;
      out.lines.push(`오늘 ${left}개 더 만들어 줄 수 있어요.`);
      LK.DISHES.forEach((d, i) => {
        const code = arr(c.cook)[i]; // 0 만들 수 있음 · 2 재료 부족 · 3 통이 가득
        const why = left <= 0 ? U.cookOut : code === 3 ? U.cookFull : code === 2 ? U.cookLack : '';
        out.rows.push(row('cook:' + i, d.name, `${d.ing.map(LK.ingLabel).join(' · ')} · 도시락 통 ${c.dishes[i] || 0}/${LK.DISH_MAX}` + (why ? ` · ${why}` : ''), !why));
      });
    }
    out.rows.push(row('close', U.close));
    return out;
  }
  function windowOf(state, who, view, c) {
    return who.t === 0 ? villagerWindow(state, who.i, view, c) : visitorWindow(state, who.i, view, c);
  }

  /**
   * 창에서 무엇을 눌렀다. 상태를 고치고, 화면이 할 일(fx)과 다음 화면(view)을 돌려준다.
   * fx 한 칸: ['talk', v] · ['friend', v, n] · ['bells', n] · ['stamps', n] · ['take', 이름, 값, n] · ['dish', d, n] · ['mat', m, n]
   *          · ['furn', id] · ['cook', d] · ['say', v, 글] · ['toast', 글] · ['chat', 누가, 글] · ['sfx', 이름] · ['close']
   */
  function act(state, who, id, c) {
    const fx = [];
    const U = DATA.ui;
    let view = { id: 'main' };
    const [name, argS] = String(id).split(':');
    const arg = argS === undefined ? -1 : Number(argS);
    touchDay(state, c.day);
    if (name === 'close') { fx.push(['close']); return { fx, view }; }
    if (who.t === 1) {
      const x = who.i;
      if (!(clockOk(state, c.day) && visitorOn(c.day) === x)) return { fx, view };
      const X = DATA.visitors[x];
      if (name === 'buy' && x === 0) {
        const it = DATA.shopMats.find(s => s[0] === arg);
        if (it && state.vis.bought[arg] < SHOP_PER_KIND && (c.mats[arg] || 0) < LK.MAT_MAX && c.bells >= it[1]) {
          state.vis.bought[arg]++;
          fx.push(['bells', -it[1]], ['mat', arg, 1], ['sfx', 'coin'], ['toast', `${LK.MATS[arg].name} 1개를 ${fmtBell(it[1])}벨에 샀어요.`]);
          view.said = '고마워! 좋은 데 써 줘.';
        }
      } else if (name === 'order' && x === 1) {
        const f = DATA.furn[arg];
        if (f && f.price > 0 && c.bells >= f.price) {
          fx.push(['bells', -f.price], ['furn', f.id], ['sfx', 'fanfare'], ['toast', `주문한 ${f.name}, 다 됐어요! (${fmtBell(f.price)}벨) 가방의 가구 줄에 들어갔어요.`]);
          view.said = '뚝딱, 다 됐어! 오래오래 아껴 줘.';
        }
      } else if (name === 'cook' && x === 3) {
        if (state.vis.cooked < COOK_PER_DAY && arr(c.cook)[arg] === 0) {
          state.vis.cooked++;
          fx.push(['cook', arg], ['sfx', 'fanfare'], ['toast', `${LK.DISHES[arg].name} 완성! ${X.name}의 솜씨예요. (${LK.effectLine(arg)} · 탐험 한 번)`]);
          view.said = '자, 따끈할 때 챙겨 가!';
        }
      }
      return { fx, view };
    }
    const v = who.i, V = DATA.villagers[v];
    const ok = clockOk(state, c.day);
    const mine = state.open.findIndex(r => r.v === v);
    if (name === 'main' || name === 'gift') { view = { id: name }; }
    else if (name === 'talk') { fx.push(['talk', v]); }
    else if (name === 'ask') {
      if (offerFor(state, v, c)) { state.nudge[v] = c.day; view = { id: 'offer' }; }
    } else if (name === 'decline') {
      state.nudge[v] = c.day;
      view.said = '괜찮아, 언제든 다시 말해 줘!';
    } else if (name === 'accept') {
      const o = offerFor(state, v, c);
      if (o && state.open.length < OPEN_MAX) {
        const r = { v, t: o.t, id: o.id, got: 0 };
        state.open.push(r);
        state.nudge[v] = c.day;
        fx.push(['sfx', 'pop'], ['toast', `맡았어요 — ${reqTitle(state, r)}: ${needLine(v, reqDef(state, r))}`]);
        fx.push(['close']);
      }
    } else if (name === 'drop') {
      if (mine >= 0) { dropOpen(state, mine); fx.push(['toast', U.dropped]); view.said = '괜찮아, 마음 써 준 것만으로도 고마워.'; }
    } else if (name === 'nextStep') {
      view = { id: 'next' };
    } else if (name === 'deliver') {
      const r = state.open[arg];
      if (r && carryFor(state, v).includes(arg)) {
        r.got = 1;
        const def = reqDef(state, r);
        fx.push(['say', v, V.got], ['sfx', 'pickup'], ['toast', `${V.name}에게 ${DATA.villagers[r.v].name}의 '${def.thing}' 전하기 완료! ${DATA.villagers[r.v].name}에게 돌아가 알려 주세요.`]);
        view.said = V.got;
      }
    } else if (name === 'turn' || name === 'turnGo') {
      if (mine >= 0) {
        const r = state.open[mine], def = reqDef(state, r), st = reqStatus(state, r, c);
        const hands = def.k === KIND.BRING || def.k === KIND.DISH || def.k === KIND.MAT;
        if (!st.ready) { /* 아직 준비되지 않았다: 처음 화면 그대로 */ }
        else if (hands && name === 'turn') view = { id: 'turn' };
        else {
          // 건넬 것을 먼저 뺀다
          if (def.k === KIND.BRING) for (const [nm, price, n] of takePlan(c.goods[def.g], def.n)) fx.push(['take', nm, price, n]);
          else if (def.k === KIND.DISH) fx.push(['dish', def.d, -1]);
          else if (def.k === KIND.MAT) fx.push(['mat', def.m, -def.n]);
          const lines = [def.done];
          if (r.t === 0) {
            const pts = (def.k === KIND.DISH || def.k === KIND.MAT) ? PTS_SIMPLE_MADE : PTS_SIMPLE;
            state.sday[v] = c.day;
            state.scount = Math.min(COUNT_MAX, state.scount + 1);
            state.open.splice(mine, 1);
            fx.push(['friend', v, pts]);
            if (def.bells > 0) fx.push(['bells', def.bells]);
            lines.push(`받은 것: 우정 +${pts}` + (def.bells > 0 ? ` · ${fmtBell(def.bells)}벨` : ''));
            fx.push(['say', v, def.done], ['sfx', 'coin']);
            view = { id: 'thanks', arg: lines };
          } else if (state.tstep[v] < 2) {
            state.tstep[v]++;
            r.got = 0;
            fx.push(['friend', v, PTS_STEP], ['say', v, def.done], ['sfx', 'pickup']);
            lines.push(`받은 것: 우정 +${PTS_STEP} · 이야기가 이어져요 (${state.tstep[v] + 1}/3)`);
            view = { id: 'thanks', arg: lines };
          } else {
            const T = V.tales[r.id], [bells, stamps] = TALE_REWARD[r.id];
            state.tstep[v] = 0;
            state.tdone[v] = Math.min(2, state.tdone[v] + 1);
            state.open.splice(mine, 1);
            fx.push(['friend', v, PTS_STEP], ['bells', bells], ['stamps', stamps], ['say', v, def.done], ['sfx', 'fanfare']);
            fx.push(['chat', V.name, T.end]);
            lines.push(T.end, `이야기 '${T.name}' 완결! 받은 것: 우정 +${PTS_STEP} · ${fmtBell(bells)}벨 · 스탬프 ${stamps}개`, `${V.home.label} 안이 조금 달라졌어요.`);
            view = { id: 'end', arg: lines };
          }
        }
      }
    } else if (name === 'giftPick') {
      if (canGift(state, v, c.day) && arr(c.gifts)[arg]) view = { id: 'giftOk', arg };
      else view = { id: 'gift' };
    } else if (name === 'giftGo') {
      const g = arr(c.gifts)[arg];
      if (g && canGift(state, v, c.day)) {
        const fav = giftFav(v, g);
        const pts = fav >= 0 ? PTS_GIFT_FAV : PTS_GIFT;
        state.gift[v] = c.day;
        if (g.k === 0) fx.push(['take', g.name, g.price, 1]); else if (g.k === 1) fx.push(['dish', g.id, -1]); else fx.push(['mat', g.id, -1]);
        const lines = [fav >= 0 ? V.love : V.thanks, `받은 것: 우정 +${pts}`];
        if (fav >= 0 && (state.likes[v] & (1 << fav)) === 0) { state.likes[v] |= (1 << fav); lines.push(`수첩에 적었어요: ${V.name}의 취향 — ${likeName(V.likes[fav])}`); }
        fx.push(['friend', v, pts], ['say', v, lines[0]], ['sfx', fav >= 0 ? 'fanfare' : 'pickup']);
        view = { id: 'gifted', arg: lines };
      }
    } else if (name === 'bday') {
      const b = bdayInfo(v, c.day);
      if (ok && (b.kind === 2 || b.kind === 3) && state.bday[v] < b.year) {
        const pts = b.kind === 2 ? PTS_BDAY : PTS_BDAY_LATE;
        state.bday[v] = b.year;
        const line = b.kind === 2 ? V.bdayToday : V.bdayLate;
        const lines = [line];
        if (b.kind === 2) lines.push(`${V.name}의 생일잔치! 주민들이 모여 케이크의 촛불을 함께 불었어요.`);
        lines.push(`받은 것: 우정 +${pts}`);
        fx.push(['friend', v, pts], ['say', v, line], ['sfx', 'fanfare']);
        if (!state.cake) { state.cake = true; fx.push(['furn', 'bdaycake']); lines.push('기념으로 실내 가구 \'생일 케이크\'를 받았어요! (한 번뿐인 선물)'); }
        fx.push(['chat', '주민', `${V.name}의 생일을 축하했어요!`]);
        view = { id: b.kind === 2 ? 'party' : 'thanks', arg: lines };
      }
    }
    return { fx, view };
  }

  // ---- 수첩의 주민 탭 ----
  /**
   * 돌려주는 값: { guide: { st, n, text, btn }, open: [{ title, line, idx }], villagers: [{ name, hearts, stage, likes: [글 3], bday, gift, mark }],
   *              week: [{ wd, name, today }], visit: 글 }
   */
  function tabModel(state, c, touch) {
    const U = DATA.ui, g = state.guide;
    const card = guideCard(state, touch);
    const guide = {
      st: g.st, n: guideCount(g),
      text: g.st === 1 && card ? `${card.head} — ${card.text}` : g.st === 2 ? U.guideAllDone : U.guideNote,
      btn: g.st === 1 ? U.guideSkip : g.st === 2 ? '' : U.guideAgain,
    };
    const open = state.open.map((r, idx) => ({ title: reqTitle(state, r), line: statusLine(state, r, c), idx }));
    const villagers = DATA.villagers.map((V, v) => {
      const b = bdayInfo(v, c.day);
      const bd = b.kind === 2 ? `${bdayText(v)} · 오늘!` : b.kind === 1 ? `${bdayText(v)} · ${whenWord(-b.diff)}` : b.kind === 3 && state.bday[v] < b.year ? `${bdayText(v)} · ${b.diff}일 지남 (아직 축하할 수 있어요)` : `${bdayText(v)} · ${b.next}일 뒤`;
      return {
        name: V.name, hearts: heartBar(c.hearts[v]), stage: DATA.stageNames[stageOf(c.hearts[v])],
        likes: V.likes.map((like, j) => ((state.likes[v] & (1 << j)) !== 0 ? likeName(like) : U.likeUnknown)),
        bday: bd, gift: canGift(state, v, c.day) ? U.giftOpen : U.giftDone,
        tales: `이야기 ${state.tdone[v]}/2`, mark: markOf(state, v, c),
      };
    });
    const today = clockOk(state, c.day) ? visitorOn(c.day) : -1;
    const week = DATA.weekdays.map((w, wd) => {
      const x = DATA.visitors.findIndex(q => q.wd === wd);
      return { wd: w, name: x >= 0 ? DATA.visitors[x].name : '', today: wd === weekday(c.day) };
    });
    const visit = today >= 0 ? `오늘의 방문객: ${DATA.visitors[today].title} ${DATA.visitors[today].name} — ${DATA.visitors[today].does}` : U.visitNone;
    return { guide, open, villagers, week, visit, clock: clockOk(state, c.day) ? '' : U.clock };
  }
  /** 켰을 때 채팅 칸에 한 번 알릴 글들 (오늘 이미 알렸으면 빈 목록) */
  function dayNotes(state, day) {
    const out = [];
    if (!clockOk(state, day) || state.toldDay === day) return out;
    state.toldDay = day;
    for (let v = 0; v < V_COUNT; v++) {
      const b = bdayInfo(v, day), name = DATA.villagers[v].name;
      if (b.kind === 2) out.push(`오늘은 ${name}의 생일이에요! 말을 걸어 축하해 주세요.`);
      else if (b.kind === 1) out.push(`${whenWord(-b.diff)} (${bdayText(v)})은 ${name}의 생일이에요.`);
      else if (b.kind === 3 && state.bday[v] < b.year) out.push(`${name}의 생일이 ${b.diff}일 지났어요. 아직 늦지 않았으니 축하해 주세요!`);
    }
    const x = visitorOn(day);
    if (x >= 0) out.push(`오늘의 방문객: ${DATA.visitors[x].title} ${DATA.visitors[x].name} (마을 광장 동쪽)`);
    return out;
  }
  /** 그 주민의 집 안에 놓인 것들: [[x, y, 가구 이름표]] (우정과 끝낸 이야기에 따라 늘어난다) */
  function homeItems(state, v, hearts) {
    const H = DATA.villagers[v].home;
    const out = H.items.map(it => it.slice());
    for (const [cond, x, y, kind] of H.adds) {
      const on = cond === 'h2' ? hearts >= 2 : cond === 'h4' ? hearts >= 4 : cond === 'k0' ? state.tdone[v] >= 1 : state.tdone[v] >= 2;
      if (on) out.push([x, y, kind]);
    }
    return out;
  }

  // ---- 벌이 계산 (BALANCE 와 자동 점검이 쓴다) ----
  /** 하루에 부탁으로 받을 수 있는 벨의 상한: 주민마다 가장 후한 작은 부탁 하나 */
  function dailyBellsMax() { return DATA.villagers.reduce((s, V) => s + Math.max(...V.simple.map(d => d.bells)), 0); }
  /** 한 번뿐인 벨: 이야기 여덟 개 + 첫 안내 */
  function onceBells() { return V_COUNT * (TALE_REWARD[0][0] + TALE_REWARD[1][0]) + GUIDE_BELLS; }
  function onceStamps() { return V_COUNT * (TALE_REWARD[0][1] + TALE_REWARD[1][1]); }
  /**
   * 사고팔기 점검표: 벨로 살 수 있는 것마다 [이름, 사는 값, 되팔 때 받는 가장 큰 값].
   * 재료는 지성이 가장 높을 때의 판매가, 가구와 도시락은 팔 곳이 없어 0.
   */
  function tradeTable() {
    const out = DATA.shopMats.map(([m, price]) => [LK.MATS[m].name, price, LK.matSellPrice(m, 999)]);
    for (const f of DATA.furn) if (f.price > 0) out.push([f.name, f.price, 0]);
    return out;
  }
  /** 부탁에 건네는 것의 상점 값(지성이 가장 높을 때)과 받는 벨: [부탁, 건네는 것의 판매가, 받는 벨, 그것을 벨로 살 수 있는가] */
  function handInTable() {
    const out = [];
    DATA.villagers.forEach((V) => {
      V.simple.forEach((d) => {
        if (d.k === KIND.BRING) {
          const x = DATA.goods[d.g];
          const base = x[0] === 1 ? B.cropPrice(x[1], 0) : itemPrice(x[1]);
          out.push([`${V.name}: ${goodName(d.g)} ${d.n}`, B.sellPrice(base, 999) * d.n, d.bells, false]);
        } else if (d.k === KIND.MAT) out.push([`${V.name}: ${LK.MATS[d.m].name} ${d.n}`, LK.matSellPrice(d.m, 999) * d.n, d.bells, true]);
        else if (d.k === KIND.DISH) out.push([`${V.name}: ${LK.DISHES[d.d].name} 1`, 0, d.bells, false]);
      });
    });
    return out;
  }
  function itemPrice(name) {
    const fruit = ['사과', '복숭아', '오렌지'].indexOf(name);
    if (fruit >= 0) return B.FRUIT_PRICES[fruit];
    for (const pool of B.FISH) for (const f of pool) if (f.name === name) return f.price;
    return 0;
  }

  // ---- 두 버전 비교용 표 ----
  const CASES = (() => {
    const D = (y, m, d) => dayOf(y, m, d);
    const rowsA = [
      [['사과', 40, 3]], [['복숭아', 50, 2]], [], [['붕어', 20, 1], ['붕어', 26, 4]], [['은어', 55, 1]],
      [['황금 밀', 45, 1], ['상급 황금 밀', 72, 1], ['특상 황금 밀', 117, 2]], [['신선 당근', 40, 2]], [['달콤 딸기', 55, 1], ['상급 달콤 딸기', 88, 3]], [],
    ];
    const gifts = [
      { k: 0, id: 0, name: '사과', n: 3, price: 40, old: false }, { k: 0, id: 0, name: '붕어', n: 4, price: 26, old: true },
      { k: 0, id: 0, name: '상급 황금 밀', n: 1, price: 72, old: false }, { k: 0, id: 0, name: '향기로운 꽃다발', n: 1, price: 70, old: false },
      { k: 1, id: 0, name: '든든 호박 스튜', n: 2, price: 0, old: false }, { k: 1, id: 2, name: '노릇노릇 생선 구이', n: 1, price: 0, old: false },
      { k: 2, id: 1, name: '별조각', n: 2, price: 0, old: false }, { k: 0, id: 0, name: '신선 당근', n: 2, price: 40, old: false },
      { k: 0, id: 0, name: '복숭아', n: 2, price: 50, old: false }, { k: 1, id: 1, name: '알록달록 과일 화채', n: 1, price: 0, old: false },
    ];
    const ctx = (over) => ({
      day: D(2026, 12, 29), hearts: [0, 0, 0, 0], season: 0, time: 1, meteor: false, fest: false, bells: 5000,
      goods: rowsA, dishes: [1, 1, 1, 0, 0, 0, 0], mats: [5, 2, 0, 0, 0, 0], dishKnown: [true, true, false, false, false, false, false],
      placed: [false, false, false, false], gifts, furnOwn: [0, 1, 0], cook: [0, 0, 2, 2, 2, 3, 2],
      tips: ['아직 못 찾은 도감 칸: 황금송어 — 강·호수에서', '다음 별똥별 밤: 2일 뒤 (토)'], ...over,
    });
    const poor = { goods: [[], [], [], [], [], [], [], [], []], dishes: [0, 0, 0, 0, 0, 0, 0], mats: [0, 0, 0, 0, 0, 0], gifts: [], bells: 20 };
    return {
      ctxs: [
        ctx({}), ctx({ hearts: [2, 2, 2, 2] }), ctx({ hearts: [4, 5, 4, 5], placed: [true, true, true, true] }), ctx({ ...poor }),
        ctx({ hearts: [3, 3, 3, 3], ...poor, day: D(2026, 12, 30) }), ctx({ hearts: [5, 5, 5, 5], day: D(2027, 1, 2), season: 3, time: 3, meteor: true, fest: true }),
        ctx({ day: D(2027, 1, 5), hearts: [1, 2, 3, 4] }), ctx({ day: D(2027, 3, 14), hearts: [2, 0, 0, 0], season: 1, time: 0 }),
        ctx({ day: D(2027, 6, 1), season: 2, time: 2 }), ctx({ day: D(2026, 12, 31), dishKnown: [false, false, false, false, false, false, false] }),
        ctx({ day: D(2027, 1, 3), cook: [0, 0, 0, 0, 0, 0, 0] }), ctx({ day: D(2026, 12, 20), hearts: [5, 5, 5, 5] }),
      ],
      states: [
        null, {},
        { guide: { st: 1, bits: 3, paid: false, walked: 200 }, seenDay: D(2026, 12, 29) },
        { guide: { st: 2, bits: 255, paid: true, walked: 200 }, open: [{ v: 0, t: 0, id: 0, got: 0 }, { v: 2, t: 0, id: 2, got: 0 }], nudge: [D(2026, 12, 29), 0, 0, 0] },
        { open: [{ v: 1, t: 1, id: 0, got: 0 }, { v: 3, t: 0, id: 0, got: 1 }], tstep: [0, 1, 0, 0], likes: [1, 2, 4, 7], gift: [D(2026, 12, 29), 0, 0, 0] },
        { tdone: [2, 1, 1, 0], open: [{ v: 1, t: 1, id: 1, got: 0 }, { v: 2, t: 1, id: 1, got: 1 }], tstep: [0, 1, 2, 0], ev: [D(2026, 12, 29), D(2026, 12, 27), D(2026, 12, 20), 0], told: [1, 0, 0, 0], legend: true },
        { seenDay: D(2027, 6, 1), bday: [2026, 2026, 2026, 2025], cake: true, vis: { day: D(2026, 12, 29), bought: [3, 0, 1, 0, 0, 0], cooked: 2 } },
        { tdone: [2, 2, 2, 2], sday: [D(2026, 12, 29), D(2026, 12, 29), 0, 0], scount: 12, last: [3, 0, 2, 31], bday: [2026, 2026, 2026, 2026], cake: true },
        { open: [{ v: 3, t: 1, id: 0, got: 0 }, { v: 0, t: 1, id: 0, got: 1 }], tstep: [0, 0, 0, 2] },
        // 틀린 모양들
        { guide: 7, gift: 'x', likes: [9, -1, 2.5, null], open: [{ v: 0, t: 0, id: 9 }, { v: 0, t: 0, id: 1 }, { v: 1, t: 1, id: 1 }, 5, { v: 2, t: 0, id: 3, got: 7 }, { v: 3, t: 0, id: 0 }], tdone: [3, 0, 0, 0], vis: [], last: [99, -5, 1, 2] },
        { ver: 5, guide: { st: 9, bits: 999, paid: 'yes', walked: -3 }, seenDay: 1e12, ev: [1, 2], told: [16, 15, 3, 0], legend: 1, cake: 0, toldDay: -1, scount: 1e9 },
        [], 3, 'x',
      ],
      // 날짜들: 생일 앞뒤 · 해넘이 · 윤년
      days: [
        D(2026, 12, 26), D(2026, 12, 27), D(2026, 12, 28), D(2026, 12, 29), D(2026, 12, 30), D(2026, 12, 31), D(2027, 1, 1), D(2027, 1, 4), D(2027, 1, 5),
        D(2027, 3, 10), D(2027, 3, 11), D(2027, 3, 14), D(2027, 3, 19), D(2027, 3, 20), D(2028, 2, 28), D(2028, 2, 29), D(2028, 3, 1), D(2028, 3, 14),
        D(2027, 5, 30), D(2027, 6, 2), D(2027, 6, 7), D(2027, 9, 19), D(2027, 9, 22), D(2027, 9, 27), D(2027, 9, 28), D(2000, 2, 29), D(2100, 3, 1), 1, 0, -1,
      ],
      us: [0, 0.07, 0.21, 0.35, 0.5, 0.63, 0.78, 0.93, 0.999],
      // 창을 차례로 눌러 보는 흐름: [상태 번호, 상황 번호, [[누구 갈래, 누구, 누른 것], …]]
      flows: [
        [1, 0, [[0, 0, 'ask'], [0, 0, 'accept'], [0, 0, 'turn'], [0, 0, 'turnGo'], [0, 0, 'ask'], [0, 0, 'gift'], [0, 0, 'giftPick:0'], [0, 0, 'giftGo:0'], [0, 0, 'giftGo:1']]],
        [1, 0, [[0, 1, 'ask'], [0, 1, 'decline'], [0, 1, 'ask'], [0, 1, 'accept'], [0, 2, 'ask'], [0, 2, 'accept'], [0, 3, 'ask'], [0, 3, 'accept'], [0, 1, 'drop'], [0, 3, 'ask'], [0, 3, 'accept']]],
        [1, 1, [[0, 0, 'ask'], [0, 0, 'accept'], [0, 0, 'turn'], [0, 0, 'drop'], [0, 0, 'ask'], [0, 0, 'accept']]],
        [4, 2, [[0, 1, 'turn'], [0, 1, 'nextStep'], [0, 3, 'turn'], [0, 3, 'gift'], [0, 3, 'giftPick:7'], [0, 3, 'giftGo:7'], [0, 0, 'gift'], [0, 2, 'giftPick:5'], [0, 2, 'giftGo:5']]],
        [5, 2, [[0, 2, 'turn'], [0, 1, 'deliver:0'], [0, 1, 'turn'], [0, 1, 'turnGo'], [0, 0, 'talk'], [0, 0, 'close']]],
        [8, 2, [[0, 3, 'turn'], [0, 0, 'turn'], [0, 0, 'nextStep'], [0, 0, 'drop']]],
        [1, 4, [[0, 3, 'bday'], [0, 3, 'bday'], [0, 0, 'bday'], [0, 2, 'gift'], [0, 2, 'giftPick:0']]],
        [1, 5, [[0, 3, 'bday'], [0, 3, 'bday'], [0, 3, 'main']]],
        [1, 6, [[0, 3, 'bday'], [1, 0, 'buy:0'], [1, 0, 'buy:0'], [1, 0, 'buy:0'], [1, 0, 'buy:0'], [1, 0, 'buy:1'], [1, 0, 'buy:2'], [1, 1, 'order:0']]],
        [1, 7, [[0, 0, 'bday'], [0, 0, 'ask'], [0, 0, 'accept']]],
        [1, 9, [[1, 1, 'order:0'], [1, 1, 'order:1'], [1, 1, 'order:2'], [1, 1, 'order:9'], [1, 0, 'buy:0'], [0, 1, 'ask']]],
        [1, 10, [[1, 3, 'cook:0'], [1, 3, 'cook:1'], [1, 3, 'cook:2'], [1, 2, 'close']]],
        [6, 0, [[0, 0, 'ask'], [0, 0, 'gift'], [1, 0, 'buy:0'], [0, 3, 'bday']]],
        [6, 8, [[0, 1, 'bday'], [0, 1, 'bday'], [1, 0, 'buy:0'], [1, 0, 'buy:2'], [0, 0, 'ask'], [0, 0, 'accept']]],
        [1, 3, [[0, 2, 'ask'], [0, 2, 'accept'], [0, 2, 'turn'], [0, 2, 'gift'], [1, 0, 'buy:0']]],
        [7, 11, [[0, 0, 'ask'], [0, 1, 'ask'], [0, 2, 'ask'], [0, 2, 'accept'], [0, 3, 'ask']]],
      ],
      views: [{ id: 'main' }, { id: 'offer' }, { id: 'turn' }, { id: 'gift' }, { id: 'giftOk', arg: 0 }, { id: 'giftOk', arg: 99 }, { id: 'next' }, { id: 'thanks', arg: ['고마워!', '받은 것: 우정 +8'] }, { id: 'party', arg: ['축하해!'] }, { id: 'main', said: '방금 한 말' }],
      // 첫 안내: [상태 번호, [[한 일, 양], …]]
      guides: [
        [2, [[0, 50], [1, 0], [2, 0], [3, 0], [7, 0], [4, 0], [5, 0], [6, 0], [6, 0]]],
        [2, [[6, 0], [5, 0], [4, 0], [3, 0], [2, 0], [7, 0]]],
        [1, [[0, 300], [1, 0]]],
        [3, [[1, 0], [2, 0]]],
        [10, [[0, 10], [0, 500]]],
      ],
    };
  })();

  function clone(x) { return JSON.parse(JSON.stringify(x)); }
  function parityDump() {
    const states = CASES.states.map(normalize);
    const out = {
      rules: {
        vCount: V_COUNT, openMax: OPEN_MAX, taleHearts: TALE_HEARTS, ptsSimple: PTS_SIMPLE, ptsSimpleMade: PTS_SIMPLE_MADE, ptsStep: PTS_STEP,
        taleReward: TALE_REWARD, ptsGiftFav: PTS_GIFT_FAV, ptsGift: PTS_GIFT, ptsBday: PTS_BDAY, ptsBdayLate: PTS_BDAY_LATE, bdayAhead: BDAY_AHEAD, bdayLate: BDAY_LATE,
        evDays: EV_DAYS, guideBells: GUIDE_BELLS, guideSteps: GUIDE_STEPS, guideWalk: GUIDE_WALK_PX, shopPerKind: SHOP_PER_KIND, cookPerDay: COOK_PER_DAY,
        lookDist: LOOK_DIST, placeDist: PLACE_DIST,
      },
      data: DATA,
      lineCounts: DATA.villagers.map(V => V.lines.length),
      needs: DATA.villagers.map((V, v) => [V.simple.map(d => needLine(v, d)), V.tales.map(T => T.steps.map(d => needLine(v, d)))]),
      rewards: DATA.villagers.map((V, v) => [
        V.simple.map((d, id) => rewardLine({ v, t: 0, id, got: 0 }, d, true)),
        V.tales.map((T, id) => T.steps.map(d => rewardLine({ v, t: 1, id, got: 0 }, d, true))),
      ]),
      likeNames: DATA.villagers.map(V => V.likes.map(likeName)),
      goodNames: DATA.goods.map((_, g) => goodNames(g)),
      civil: CASES.days.map(civil),
      roundTrip: CASES.days.map(d => { const [y, m, dd] = civil(d); return dayOf(y, m, dd) === d; }),
      weekdays: CASES.days.map(weekday),
      bdays: CASES.days.map(d => [0, 1, 2, 3].map(v => bdayInfo(v, d))),
      visitors: CASES.days.map(d => [visitorOn(d), [0, 1, 2, 3].map(x => visitorIn(d, x))]),
      whens: [-1, 0, 1, 2, 3, 4].map(whenWord),
      normalized: states,
      empty: [emptyState(true), emptyState(false)],
      simples: CASES.days.slice(0, 12).map(d => [0, 1, 2, 3].map(v => [simpleFor(v, d, CASES.ctxs[0]), simpleFor(v, d, CASES.ctxs[9])])),
      offers: states.map(s => CASES.ctxs.map(c => [0, 1, 2, 3].map(v => offerFor(s, v, c)))),
      marks: states.map(s => CASES.ctxs.map(c => [0, 1, 2, 3].map(v => markOf(s, v, c)))),
      lines: states.slice(0, 9).map(s => CASES.ctxs.map(c => [0, 1, 2, 3].map(v => CASES.us.map(u => pickLine(s, v, c, u))))),
      said: [0, 1, 2, 3].map(v => {
        const s = clone(states[5]);
        return CASES.us.map(u => { const p = pickLine(s, v, CASES.ctxs[5], u); const learned = saidLine(s, v, p); return [p.idx, learned, s.last[v], s.told[v], s.likes[v]]; });
      }),
      events: [[0, 5], [0, 6], [1, 7], [2, 8], [3, 9]].map(([e, d]) => { const s = clone(states[5]); const r = noteEvent(s, e, CASES.days[d]); return [r, s.ev, s.told, s.legend]; }),
      status: states.map(s => CASES.ctxs.slice(0, 4).map(c => s.open.map(r => [reqTitle(s, r), reqStatus(s, r, c), statusLine(s, r, c)]))),
      looks: states.map(lookSpots),
      carries: states.map(s => [0, 1, 2, 3, 4, 5, 6, 7].map(t => { const k = clone(s); return [carryFor(k, t), carryDeliver(k, t), k.open]; })),
      found: states.map(s => [0, 1, 2].map(i => { const k = clone(s); return [lookFound(k, i), k.open]; })),
      songs: states.map(s => { const k = clone(s); return [songPlayed(k), k.open]; }),
      drops: states.map(s => [0, 1, 2].map(i => { const k = clone(s); return [dropOpen(k, i), k.open]; })),
      windows: states.slice(0, 9).map(s => [0, 1, 2, 5, 6, 10].map(ci => {
        const c = CASES.ctxs[ci];
        return [[0, 0], [0, 1], [0, 2], [0, 3], [1, 0], [1, 1], [1, 2], [1, 3]].map(([t, i]) => CASES.views.map(view => windowOf(s, { t, i }, view, c)));
      })),
      flows: CASES.flows.map(([si, ci, steps]) => {
        const s = clone(states[si]), c = CASES.ctxs[ci];
        return steps.map(([t, i, id]) => {
          const r = act(s, { t, i }, id, c);
          return { fx: r.fx, view: r.view, win: windowOf(s, { t, i }, r.view, c), state: clone(s) };
        });
      }),
      tabs: states.map(s => [0, 2, 5, 7, 8].map(ci => [tabModel(s, CASES.ctxs[ci], false), tabModel(s, CASES.ctxs[ci], true)])),
      notes: states.map(s => CASES.days.slice(0, 27).map(d => { const k = clone(s); return [dayNotes(k, d), dayNotes(k, d), k.toldDay]; })),
      touch: states.map(s => CASES.days.slice(0, 6).map(d => { const k = clone(s); touchDay(k, d); return [k.seenDay, k.vis, clockOk(k, d - 1), clockOk(s, d)]; })),
      guides: CASES.guides.map(([si, steps]) => {
        const s = clone(states[si]);
        return steps.map(([what, amount]) => { const r = guideMark(s, what, amount); return [r, clone(s.guide), guideCard(s, false), guideCard(s, true)]; });
      }),
      guideSwitch: states.map(s => { const a = clone(s); guideSkip(a); const st1 = a.guide.st; guideReopen(a); const b = clone(s); guideReopen(b); return [st1, a.guide.st, b.guide.st, guideStep(s.guide), guideCount(s.guide)]; }),
      guideTexts: [0, 1, 2, 3, 4, 5, 6].map(guideDoneToast).concat([guideFinishToast(GUIDE_BELLS), guideFinishToast(0)]),
      homes: states.map(s => [0, 1, 2, 3].map(v => [0, 2, 4, 5].map(h => homeItems(s, v, h)))),
      gifts: [0, 1, 2, 3].map(v => CASES.ctxs[0].gifts.map(g => giftFav(v, g))),
      money: { daily: dailyBellsMax(), once: onceBells(), stamps: onceStamps(), trade: tradeTable(), hand: handInTable() },
    };
    return out;
  }

  const api = {
    V_COUNT, KIND, OPEN_MAX, TALE_HEARTS, PTS_SIMPLE, PTS_SIMPLE_MADE, PTS_STEP, TALE_REWARD, PTS_GIFT_FAV, PTS_GIFT, PTS_BDAY, PTS_BDAY_LATE,
    BDAY_AHEAD, BDAY_LATE, EV_DAYS, EV, GUIDE_BELLS, GUIDE_STEPS, GUIDE_WALK_PX, SHOP_PER_KIND, COOK_PER_DAY, LOOK_DIST, PLACE_DIST, DAY_NO_MAX,
    DATA, CASES, UI: DATA.ui,
    mix, clampDay, civil, dayOf, weekday, bdayInfo, whenWord, visitorOn, visitorIn,
    emptyState, normalize, clockOk, touchDay,
    guideStepDone, guideCount, guideStep, guideMark, guideSkip, guideReopen, guideCard, guideDoneToast, guideFinishToast,
    stageOf, freshEvents, bdaySoonOther, pickLine, saidLine, noteEvent,
    cropNames, likeName, giftFav, canGift,
    goodNames, goodName, reqDef, reqTitle, needLine, rewardLine, takePlan, reqStatus, statusLine, simpleFor, offerFor,
    carryFor, carryDeliver, lookSpots, lookFound, songPlayed, dropOpen, markOf,
    windowOf, act, tabModel, dayNotes, homeItems,
    dailyBellsMax, onceBells, onceStamps, tradeTable, handInTable,
    parityDump,
  };
  root.LeafStory = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);

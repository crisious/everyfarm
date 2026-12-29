// 계절이 흐르는 섬 (7차 묶음) - 규칙과 글 (웹 버전)
//
// 1. 달력을 따르는 계절: 기기의 현지 날짜(하루는 새벽 5시에 넘어간다)로 계절이 정해지고, 손으로 고를 수도 있다.
// 2. 계절마다 다른 물고기와 채집 친구 14가지: 기존 도감 36칸과 따로인 '계절 도감'.
// 3. 비와 눈: 날짜로만 정해진다 (두 버전이 같고, 새로고침으로 다시 굴릴 수 없다). 벌칙이 없다.
// 4. 명절과 기념일 여섯 날: 꾸밈 · 주민의 한마디 · 한 해에 한 번의 기념품.
// 5. 편의 설정: 소리 크기 · 글자 크기 · 움직임 줄이기 · 계절 고르기 (기기에 따로 저장한다. 섬의 저장과 섞이지 않는다).
//
// 여기에는 계산과 글만 있고 화면 · 입력 · 저장 · 통신은 game.js 가 맡는다.
// 데스크톱의 src/seasons.rs 와 반드시 같은 값을 내야 한다 (tools/balance_check.mjs 가 `--seasons-dump` 와 parityDump() 를 비교한다).
// 표와 글(DATA)과 비교용 사례(CASES)는 tools/seasons_gen.mjs 가 src/seasons_data.json 으로 옮겨 적는다. 고쳤으면 다시 돌린다.
(function (root) {
  'use strict';

  const SEASON_COUNT = 4, SPECIES = 14, HOLIDAYS = 6, V_COUNT = 4, BUG_SLOTS = 8, FISH_SPOTS = 3;
  /** 계절 고르기: 0 = 달력대로, 1~4 = 손으로 고른 봄 · 여름 · 가을 · 겨울 */
  const MODE_CALENDAR = 0, MODE_MAX = 4;
  /** 계절 물고기가 낚일 확률(%): 평소 / 비나 눈이 오는 날 */
  const FISH_PCT = 8, FISH_PCT_WET = 10;
  /** 달력의 계절마다 비 · 눈이 오는 날의 몫(%) — 봄 · 여름 · 가을 · 겨울 */
  const WET_PCT = [20, 24, 16, 24];
  /** 기념품을 맡아 두는 날 수 (그날을 놓쳐도 엿새 뒤까지 받는다) */
  const GIFT_LATE = 6;
  /** 기념품과 함께 받는 벨 (한 해 · 한 기기에 한 번) */
  const GIFT_BELLS = 100;
  /** 계절 도감 보상: 한 계절을 다 채웠을 때 / 네 계절을 모두 채웠을 때 */
  const SET_BELLS = 150, SET_STAMPS = 1, ALL_BELLS = 300, ALL_STAMPS = 2;
  const COUNT_MAX = 999999, KEEP_MAX = 999, DAY_NO_MAX = 9999999, YEAR_MAX = 9999;
  /** 설정: 소리 크기 0~10 · 글자 크기 3단계 · 움직임 줄이기 3가지 (0 기기 설정대로 · 1 줄이기 · 2 그대로) */
  const VOL_MAX = 10, TEXT_SIZES = 3, MOTION_MODES = 3;
  /** 글자 크기 배율(%) */
  const TEXT_SCALE = [100, 115, 130];
  /** 비 · 눈: 0 맑음 · 1 비 · 2 눈 */
  const WX_CLEAR = 0, WX_RAIN = 1, WX_SNOW = 2;
  /** 같은 사람의 계절 소식은 이 틈(ms)보다 잦으면 받지 않는다 */
  const ROOM_GAP_MS = 2000;

  const DATA = {
    seasons: [
      { name: '봄', months: '3~5월' },
      { name: '여름', months: '6~8월' },
      { name: '가을', months: '9~11월' },
      { name: '겨울', months: '12~2월' },
    ],
    // 계절 도감 14칸 (번호는 저장에 쓰는 고정 번호). kind 0 물고기 · 1 잠자리채로 잡는 친구.
    // 물고기: spots = 낚이는 낚시터 번호들 (0 강·호수 · 1 마을 앞바다 · 2 남쪽 다도해).
    // 채집: at = [타일 x, 타일 y, 날갯짓 어긋남] 한 곳에만 나오거나, slots = 겨울에 나비 대신 나오는 자리 번호들.
    species: [
      { name: '벚꽃 피라미', kind: 0, season: 0, rarity: 1, price: 70, place: '강·호수', hint: '봄의 강이나 호수', color: '#f7a8c4', spots: [0] },
      { name: '꽃잎 도다리', kind: 0, season: 0, rarity: 1, price: 80, place: '바다', hint: '봄의 마을 앞바다와 다도해', color: '#e9c58f', spots: [1, 2] },
      { name: '여울 메기', kind: 0, season: 1, rarity: 1, price: 75, place: '강·호수', hint: '여름의 강이나 호수', color: '#7f8f6a', spots: [0] },
      { name: '파도 날치', kind: 0, season: 1, rarity: 1, price: 90, place: '바다', hint: '여름의 마을 앞바다와 다도해', color: '#6fb7e8', spots: [1, 2] },
      { name: '단풍 연어', kind: 0, season: 2, rarity: 1, price: 85, place: '강·호수', hint: '가을의 강이나 호수', color: '#e8774a', spots: [0] },
      { name: '노을 전어', kind: 0, season: 2, rarity: 1, price: 80, place: '바다', hint: '가을의 마을 앞바다와 다도해', color: '#c9a25e', spots: [1, 2] },
      { name: '얼음 빙어', kind: 0, season: 3, rarity: 1, price: 65, place: '강·호수', hint: '겨울의 강이나 호수', color: '#bfe3f2', spots: [0] },
      { name: '눈꽃 대구', kind: 0, season: 3, rarity: 1, price: 95, place: '바다', hint: '겨울의 마을 앞바다와 다도해', color: '#dfe7ee', spots: [1, 2] },
      { name: '아지랑이 실잠자리', kind: 1, season: 0, rarity: 1, price: 140, place: '서쪽 오아시스', hint: '봄의 서쪽 사막 오아시스 곁', color: '#8fe0c8', at: [12.5, 21.5, 0.9] },
      { name: '달빛 반딧불이', kind: 1, season: 1, rarity: 1, price: 150, place: '북쪽 온천 호숫가', hint: '여름의 북쪽 설산 온천 곁', color: '#f4f08a', at: [28.5, 8.5, 2.4] },
      { name: '단풍 고추잠자리', kind: 1, season: 2, rarity: 1, price: 140, place: '서쪽 오아시스', hint: '가을의 서쪽 사막 오아시스 곁', color: '#ee6a4e', at: [12.5, 21.5, 4.3] },
      { name: '눈송이나방', kind: 1, season: 3, rarity: 0, price: 80, place: '중앙 마을', hint: '겨울의 중앙 마을 꽃밭', color: '#f4f8ff', slots: [0, 3] },
      { name: '서리꽃나비', kind: 1, season: 3, rarity: 1, price: 200, place: '마을 · 농장', hint: '겨울의 중앙 마을과 동쪽 농장', color: '#a9d8f6', slots: [2, 4, 5] },
      { name: '얼음별나비', kind: 1, season: 3, rarity: 2, price: 270, place: '마을 · 다도해', hint: '겨울의 중앙 마을과 남쪽 다도해', color: '#c9b8ff', slots: [1, 6, 7] },
    ],
    // 명절과 기념일. lunar: 0 양력 [달, 날] · 1 설날 표 · 2 추석 표. before · after = 그날 앞뒤로 꾸밈이 걸리는 날 수.
    holidays: [
      { name: '새해 첫날', lunar: 0, md: [1, 1], before: 1, after: 0, keep: '해돋이 엽서', greet: '새해 복 많이 받으세요', color: '#f2a65a', shape: 0,
        lines: ['새해 첫 해가 떴어! 올해도 책 많이 읽자, 도토리!', '새해 복 많이 받아, 멍! 올해도 같이 산책하자!', '새해 첫 낚시는 느긋하게 하는 거다냥. 올해도 잘 부탁한다냥.', '새해 소원은 뭐야? 난 당근 농사가 잘되길 빌었어, 깡총!'] },
      { name: '설날', lunar: 1, md: [0, 0], before: 1, after: 1, keep: '복주머니', greet: '설날이에요 · 새해 복 많이 받으세요', color: '#e0564f', shape: 1,
        lines: ['설날엔 떡국 한 그릇이지! 한 살 더 먹어도 도토리는 맛있어, 도토리!', '세배할게, 멍! 올해도 건강하고 즐겁게 지내자!', '윷놀이 한 판 하자냥. 지는 쪽이 생선 사는 거다냥.', '복주머니에 복이 가득 담겼으면 좋겠어, 깡총!'] },
      { name: '어린이날', lunar: 0, md: [5, 5], before: 0, after: 0, keep: '무지개 바람개비', greet: '어린이날 · 오늘은 모두가 주인공', color: '#5cc2e6', shape: 2,
        lines: ['오늘은 어린이날! 마음껏 뛰어놀아도 되는 날이야, 도토리!', '어린이날이다, 멍! 바람개비 들고 광장을 한 바퀴 돌자!', '오늘만큼은 낮잠 대신 같이 놀아 준다냥.', '풍선이 하늘까지 날아가겠어! 오늘은 모두가 주인공이야, 깡총!'] },
      { name: '추석', lunar: 2, md: [0, 0], before: 1, after: 1, keep: '달맞이 송편 접시', greet: '추석이에요 · 보름달처럼 넉넉한 하루', color: '#f0c44c', shape: 3,
        lines: ['추석 보름달이 도토리처럼 동그랗네, 도토리!', '송편 빚었어, 멍! 예쁘게 빚으면 좋은 일이 생긴대!', '달이 밝아서 밤낚시하기 좋은 날이다냥.', '달 속에 토끼가 보여? 내 친척일지도 몰라, 깡총!'] },
      { name: '한글날', lunar: 0, md: [10, 9], before: 0, after: 0, keep: '가나다 책갈피', greet: '한글날 · 좋아하는 낱말을 적어 봐요', color: '#6fbf8a', shape: 4,
        lines: ['오늘은 한글날이야. 좋아하는 낱말을 하나씩 적어 보자, 도토리!', '가나다라마바사, 멍! 내 이름도 또박또박 쓸 수 있어!', '고양이는 "야옹"이라고 쓴다냥. 소리 나는 대로 적으면 된다냥.', '예쁜 낱말 하나 알려 줄게. "윤슬" — 물결에 비친 반짝임이래, 깡총!'] },
      { name: '크리스마스', lunar: 0, md: [12, 25], before: 1, after: 0, keep: '겨울밤 유리 방울', greet: '메리 크리스마스 · 포근한 겨울밤', color: '#3f9d6b', shape: 5,
        lines: ['광장 나무에 꼬마전구가 켜졌어! 반짝반짝해, 도토리!', '선물 상자 리본 푸는 게 제일 신나, 멍!', '따뜻한 난로 옆이 최고의 선물이다냥.', '눈 오는 밤에 다 같이 케이크 먹자, 깡총!'] },
    ],
    // 음력 1월 1일(설날)과 8월 15일(추석)의 양력 날짜. first 해부터 한 해에 한 줄.
    // 출처: ICU 의 한국 음력 달력(dangi) 계산값. 2026~2036 추석과 2026~2027 설날은 위키백과의 날짜 표와 대조했다 (PLAN_SEASONS.md 7).
    lunar: {
      first: 2026,
      seol: [[2, 17], [2, 7], [1, 27], [2, 13], [2, 3], [1, 23], [2, 11], [1, 31], [2, 19], [2, 8], [1, 28], [2, 15], [2, 4], [1, 24], [2, 12]],
      chu: [[9, 25], [9, 15], [10, 3], [9, 22], [9, 12], [10, 1], [9, 19], [9, 8], [9, 27], [9, 16], [10, 4], [9, 24], [9, 13], [10, 2], [9, 21]],
    },
    weather: {
      names: ['맑음', '비', '눈'],
      // 날마다 한 번 채팅에 적는 소식
      notice: ['', '오늘은 비가 내려요. 빗소리를 들으며 천천히 지내요 — 계절 물고기가 조금 더 잘 물어요.', '오늘은 눈이 내려요. 포근하게 입고 나가요 — 계절 물고기가 조금 더 잘 물어요.'],
      // lines[비 0 · 눈 1][주민] = 그 주민이 할 수 있는 말 둘
      lines: [
        [
          ['비 오는 날엔 책 읽기 딱 좋아, 도토리!', '빗방울 소리가 도토리 구르는 소리 같아, 도토리!'],
          ['비 냄새가 나, 멍! 웅덩이 밟으러 가자!', '비가 와도 산책은 가야지, 멍!'],
          ['비 오는 날엔 물고기가 잘 문다냥.', '털이 젖는 건 싫지만 빗소리는 좋다냥.'],
          ['비 덕분에 당근이 쑥쑥 자라겠어, 깡총!', '우산 대신 큰 잎사귀를 썼어, 깡총!'],
        ],
        [
          ['눈이 펑펑 와! 눈 위에 발자국 책갈피를 찍자, 도토리!', '눈 오는 날엔 따뜻한 코코아랑 책이지, 도토리!'],
          ['눈이다, 멍! 눈밭을 뒹굴 거야!', '눈사람 코는 당근이 좋겠어, 멍!'],
          ['눈 오는 날엔 얼음 밑 물고기도 궁금해한다냥.', '발이 시려서 오늘은 살살 걷는다냥.'],
          ['눈송이가 내 귀에 앉았어, 깡총!', '하얀 눈밭에선 내가 잘 안 보이지, 깡총!'],
        ],
      ],
    },
    ui: {
      who: '계절',
      // 계절 고르기
      modeCalendar: '달력대로', modeHead: '계절',
      modeNote: '달력대로 두면 섬의 계절이 오늘 날짜를 따라가요 (봄 3~5월 · 여름 6~8월 · 가을 9~11월 · 겨울 12~2월). 손으로 골라도 모아 둔 것은 그대로예요.',
      modeNow: '지금 섬은', modeByCalendar: '달력을 따르는 중', modeByHand: '손으로 고른 계절', modeByRoom: '함께 있는 방의 계절',
      pickCalendar: '달력대로 돌아가요. 오늘의 계절은 ', pickHand: '계절을 직접 골랐어요: ',
      intro: '이제 섬의 계절이 달력을 따라가요. 계절은 축제 창이나 설정에서 언제든 직접 고를 수 있고, 모아 둔 것은 모두 그대로예요.',
      introNow: '오늘의 섬은 ',
      turned: '달력이 넘어가 섬의 계절이 바뀌었어요: ',
      roomLeft: '내 섬의 계절로 돌아왔어요: ',
      roomSeason: '함께 있는 방의 계절이에요: ',
      // 계절 도감
      dexHead: '계절 도감', dexNote: '계절마다 다른 물고기와 채집 친구예요. 위의 도감 36칸 · 박물관과는 따로 세요. 계절을 손으로 골라도 만날 수 있어요.',
      dexFound: '만남', dexUnknown: '???', dexTimes: '번', dexFishTag: '낚시', dexNetTag: '잠자리채',
      dexSetDone: '다 만났어요', dexSetReward: '다 만나면', dexAllReward: '네 계절을 모두 채우면', dexAllDone: '사계절 도감을 모두 채웠어요!',
      dexNew: ' · 계절 도감에 새로 적었어요!',
      dexSetToast: ' 계절 도감을 다 채웠어요!', dexAllToast: '사계절 도감을 모두 채웠어요!',
      fishRule: `계절 물고기는 그 계절의 낚시에서 ${FISH_PCT}% (비 · 눈 오는 날 ${FISH_PCT_WET}%)로 낚여요.`,
      winterNet: '겨울에는 나비 대신 겨울 나방과 나비가 날아요.',
      bell: '벨', stamp: '스탬프',
      // 날씨
      wxHead: '오늘의 날씨', wxClearNight: '별똥별 밤에는 하늘이 맑게 개요.',
      // 명절
      holHead: '명절과 기념일', holNote: '그날 섬에 들러 「기념품 받기」를 누르면 받아요. 놓쳐도 엿새 동안 맡아 두고, 해마다 다시 돌아와요.',
      holGot: '받은 해', holNone: '아직 받지 못했어요', holNext: '다음', holToday: '오늘', holTomorrow: '내일', holDaysLeft: '일 뒤', holKeeping: '맡아 두는 중 ·', holKeepLeft: '일 남음', holKeepLast: '오늘까지 맡아 둬요', holLater: '다음 날짜는 새 버전에서 알려 드려요',
      holClaim: '기념품 받기', holWaiting: ' 기념품이 기다려요. 수첩(B) 도감 탭의 「명절과 기념일」에서 받아 가세요.',
      holKept: '맡아 두었던 ', holGift: ' 기념품을 받았어요: ', holAgain: ' (올해의 벨은 이 기기에서 이미 받았어요)',
      holPaused: '기기의 날짜가 전에 본 날보다 앞이라 기념품은 쉬어요. 그 날짜가 되면 다시 받을 수 있어요.',
      holTimes: '번 받음',
      // 설정 창
      setHead: '설정', setOpen: '설정 열기', setRow: '소리 · 글자 크기 · 계절',
      setMusic: '배경음악', setSfx: '효과음', setMute: '모두 끄기', setMuteOn: '소리 꺼짐', setMuteOff: '소리 켜짐',
      setText: '글자 크기', setTextNames: ['보통', '크게', '아주 크게'],
      setTextNote: '창 · 알림 · 채팅 · 말풍선의 글자가 커져요. 위쪽 버튼 줄과 도구 줄은 자리를 지키려고 그대로예요.',
      setMotion: '움직임 줄이기', setMotionNames: ['기기 설정대로', '줄이기', '그대로'],
      setMotionNote: '줄이면 흔들림 · 번쩍임과 흩날리는 꽃잎 · 비 · 눈이 잔잔해져요.',
      setSeason: '섬의 계절', setDemo: '데모 방문객 보이기',
      setSaved: '설정은 이 기기에 따로 저장돼요. 새 세대 · 저장 가져오기 · 새 섬에서도 그대로예요.',
      setKey: '(O)',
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
  /** 벨 액수는 어디서나 세 자리마다 쉼표를 찍는다. */
  function fmtBell(n) { return String(Math.trunc(Number(n) || 0)).replace(/\B(?=(\d{3})+(?!\d))/g, ','); }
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

  // ---- 1. 계절 ----
  /** 달로 정하는 계절: 3~5월 봄(0) · 6~8월 여름(1) · 9~11월 가을(2) · 12~2월 겨울(3) */
  function seasonOfMonth(m) { return m >= 3 && m <= 5 ? 0 : m >= 6 && m <= 8 ? 1 : m >= 9 && m <= 11 ? 2 : 3; }
  function calendarSeason(day) { return seasonOfMonth(civil(day)[1]); }
  /** 고른 방식(0 달력대로 · 1~4 손으로 고른 계절)과 날짜로 섬의 계절을 정한다. */
  function seasonFor(mode, day) { return mode >= 1 && mode <= MODE_MAX ? mode - 1 : calendarSeason(day); }
  /** 달력의 계절이 바뀌기까지 남은 날 (내일 바뀌면 1) */
  function daysToTurn(day) {
    const now = calendarSeason(day);
    for (let k = 1; k <= 93; k++) if (calendarSeason(day + k) !== now) return k;
    return 93;
  }
  function modeLabel(mode) { return mode >= 1 && mode <= MODE_MAX ? DATA.seasons[mode - 1].name : DATA.ui.modeCalendar; }
  /** 설정 창과 축제 창에 적는 지금의 계절 한 줄. room = 방의 계절을 따르는 중인가 */
  function modeLine(mode, day, shown, room) {
    const U = DATA.ui;
    const why = room ? U.modeByRoom : mode >= 1 && mode <= MODE_MAX ? U.modeByHand : `${U.modeByCalendar} · ${daysToTurn(day)}일 뒤 ${DATA.seasons[(calendarSeason(day) + 1) % SEASON_COUNT].name}`;
    return `${U.modeNow} ${DATA.seasons[shown].name} (${why})`;
  }

  // ---- 2. 계절 도감 ----
  function speciesIndex(name) { return DATA.species.findIndex(s => s.name === name); }
  /** 그 계절 · 그 낚시터의 계절 물고기 번호 (없으면 -1) */
  function fishOf(season, spot) { return DATA.species.findIndex(s => s.kind === 0 && s.season === season && s.spots.includes(spot)); }
  function fishPct(wet) { return wet ? FISH_PCT_WET : FISH_PCT; }
  /** 낚아 올릴 때 한 번 굴린다. u = 0 이상 1 미만의 수. 위쪽 끝의 fishPct% 에 들면 계절 물고기의 번호, 아니면 -1 (늘 낚이던 물고기가 낚인다). */
  function fishRoll(season, spot, wet, u) { return u * 100 >= 100 - fishPct(wet) ? fishOf(season, spot) : -1; }
  /** 나비 자리 여덟 곳에 그 계절에 대신 나오는 채집 친구 번호 (겨울만 있다. 없으면 -1 = 원래의 나비) */
  function netSlots(season) {
    const out = new Array(BUG_SLOTS).fill(-1);
    DATA.species.forEach((s, i) => { if (s.kind === 1 && s.season === season && s.slots) s.slots.forEach(k => { out[k] = i; }); });
    return out;
  }
  /** 그 계절에 한 곳에만 따로 나오는 채집 친구 번호들 */
  function netExtras(season) {
    const out = [];
    DATA.species.forEach((s, i) => { if (s.kind === 1 && s.season === season && s.at) out.push(i); });
    return out;
  }
  function seasonSpecies(season) {
    const out = [];
    DATA.species.forEach((s, i) => { if (s.season === season) out.push(i); });
    return out;
  }
  function setDone(state, season) { return seasonSpecies(season).every(i => state.found[i] > 0); }
  function foundCount(state) { return state.found.filter(n => n > 0).length; }
  /**
   * 계절 도감에 적는다. 돌려주는 값: { first: 처음 만났는가, sets: [방금 다 채운 계절], all: 방금 네 계절을 모두 채웠는가, bells, stamps }
   * 보상은 계절마다 · 전체에 한 번뿐이다 (state.sets · state.all 에 적어 둔다).
   */
  function discover(state, idx) {
    const out = { first: false, sets: [], all: false, bells: 0, stamps: 0 };
    if (!(idx >= 0 && idx < SPECIES)) return out;
    out.first = state.found[idx] === 0;
    state.found[idx] = Math.min(COUNT_MAX, state.found[idx] + 1);
    for (let s = 0; s < SEASON_COUNT; s++) {
      if (!state.sets[s] && setDone(state, s)) { state.sets[s] = true; out.sets.push(s); out.bells += SET_BELLS; out.stamps += SET_STAMPS; }
    }
    if (!state.all && state.sets.every(Boolean)) { state.all = true; out.all = true; out.bells += ALL_BELLS; out.stamps += ALL_STAMPS; }
    return out;
  }
  function rewardText(bells, stamps) { return `+${fmtBell(bells)}${DATA.ui.bell} · ${DATA.ui.stamp} +${stamps}`; }
  /** 낚거나 잡았을 때 알림 끝에 붙이는 글 */
  function discoverNote(res) {
    const U = DATA.ui;
    let s = res.first ? U.dexNew : '';
    for (const k of res.sets) s += ` · ${DATA.seasons[k].name}${U.dexSetToast} ${rewardText(SET_BELLS, SET_STAMPS)}`;
    if (res.all) s += ` · ${U.dexAllToast} ${rewardText(ALL_BELLS, ALL_STAMPS)}`;
    return s;
  }
  /** 수첩의 계절 도감 구역: [{ season, name, done, reward, rows: [{ idx, name, found, n, tag, where, price }] }] */
  function dexView(state) {
    const U = DATA.ui;
    return DATA.seasons.map((S, s) => ({
      season: s, name: S.name, months: S.months, done: state.sets[s],
      reward: state.sets[s] ? U.dexSetDone : `${U.dexSetReward} ${rewardText(SET_BELLS, SET_STAMPS)}`,
      rows: seasonSpecies(s).map(i => {
        const sp = DATA.species[i], got = state.found[i] > 0;
        return {
          idx: i, name: got ? sp.name : U.dexUnknown, found: got, n: state.found[i], tag: sp.kind === 0 ? U.dexFishTag : U.dexNetTag,
          where: got ? sp.place : sp.hint, price: got ? `${fmtBell(sp.price)}${U.bell}` : '', color: sp.color,
        };
      }),
    }));
  }
  function dexHeadLine(state) {
    const U = DATA.ui;
    return `${U.dexHead} ${foundCount(state)} / ${SPECIES}` + (state.all ? ` · ${U.dexAllDone}` : ` · ${U.dexAllReward} ${rewardText(ALL_BELLS, ALL_STAMPS)}`);
  }
  /** 한 번뿐인 보상의 합 (점검과 엔딩 계산이 쓴다) */
  function onceBells() { return SEASON_COUNT * SET_BELLS + ALL_BELLS; }
  function onceStamps() { return SEASON_COUNT * SET_STAMPS + ALL_STAMPS; }

  // ---- 3. 명절과 기념일 ----
  /** 그 해의 그 명절 날짜 번호. 음력 표에 없는 해면 0. */
  function holidayDay(h, year) {
    const H = DATA.holidays[h];
    if (!H || !(year >= 1970 && year <= YEAR_MAX)) return 0;
    if (H.lunar === 0) return dayOf(year, H.md[0], H.md[1]);
    const table = H.lunar === 1 ? DATA.lunar.seol : DATA.lunar.chu;
    const md = table[year - DATA.lunar.first];
    return md ? dayOf(year, md[0], md[1]) : 0;
  }
  /**
   * 오늘과 닿아 있는 그 명절: { year, main, on(꾸밈이 걸리는 날인가), gift(기념품을 받을 수 있는 날인가) } 또는 null.
   * 꾸밈은 main - before ~ main + after, 기념품은 main ~ main + GIFT_LATE.
   */
  function occurrence(h, day) {
    const H = DATA.holidays[h];
    if (!H) return null;
    const y = civil(day)[0];
    for (const yy of [y - 1, y, y + 1]) {
      const main = holidayDay(h, yy);
      if (main === 0) continue;
      if (day >= main - H.before && day <= main + Math.max(H.after, GIFT_LATE)) {
        return { year: yy, main, on: day <= main + H.after, gift: day >= main };
      }
    }
    return null;
  }
  /** 오늘 꾸밈이 걸리는 명절 번호 (없으면 -1) */
  function holidayOn(day) {
    for (let h = 0; h < HOLIDAYS; h++) { const o = occurrence(h, day); if (o && o.on) return h; }
    return -1;
  }
  /** 그 명절의 다음 날짜까지 남은 날 (오늘이면 0, 표가 끝났으면 -1) */
  function holidayIn(h, day) {
    const y = civil(day)[0];
    for (const yy of [y, y + 1]) { const main = holidayDay(h, yy); if (main >= day) return main - day; }
    return -1;
  }
  /** 시계를 뒤로 돌린 날에는 기념품이 쉰다 (전에 본 가장 늦은 날짜가 될 때까지). */
  function clockOk(state, day) { return day >= state.seenDay; }
  function touchDay(state, day) { if (clockOk(state, day)) state.seenDay = day; }
  /** 지금 받을 수 있는 기념품: [[명절 번호, 해, 맡아 둔 것인가]] */
  function giftsDue(state, day) {
    const out = [];
    if (!clockOk(state, day)) return out;
    for (let h = 0; h < HOLIDAYS; h++) {
      const o = occurrence(h, day);
      if (o && o.gift && state.gift[h] < o.year) out.push([h, o.year, !o.on || day > o.main ? 1 : 0]);
    }
    return out;
  }
  /**
   * 기념품을 받는다. deviceYear = 이 기기가 그 명절의 벨을 마지막으로 받은 해 (기기에 따로 적어 둔 값. 없으면 0).
   * 기념품(해마다 한 번)은 저장에, 벨은 저장과 기기 양쪽에 없을 때만 준다: 저장을 가져오거나 새 섬을 만들어도 같은 해의 벨을 다시 받지 못한다.
   * 돌려주는 값: { ok, year, bells, first(처음 받는 기념품인가), late } — 받을 것이 없으면 ok 거짓.
   */
  function claimGift(state, day, h, deviceYear) {
    const due = giftsDue(state, day).find(g => g[0] === h);
    if (!due) return { ok: false, year: 0, bells: 0, first: false, late: false };
    const first = state.keeps[h] === 0;
    state.gift[h] = due[1];
    state.keeps[h] = Math.min(KEEP_MAX, state.keeps[h] + 1);
    return { ok: true, year: due[1], bells: int(deviceYear, 0, 0, YEAR_MAX) >= due[1] ? 0 : GIFT_BELLS, first, late: due[2] === 1 };
  }
  function giftText(h, res) {
    const U = DATA.ui, H = DATA.holidays[h];
    return `${res.late ? U.holKept : ''}${H.name}${U.holGift}${H.keep}` + (res.bells > 0 ? ` · +${fmtBell(res.bells)}${U.bell}` : U.holAgain);
  }
  /** 그날 켰을 때 채팅에 한 번 적는 명절 인사 (명절이 아니면 빈 글). 저장에는 아무것도 적지 않는다. */
  function holidayNotice(day) {
    const h = holidayOn(day);
    return h < 0 ? '' : DATA.holidays[h].greet;
  }
  /** 받을 기념품이 기다리고 있다는 안내 (없으면 빈 글) */
  function giftNotice(state, day) {
    const due = giftsDue(state, day);
    return due.length ? `${due.map(g => DATA.holidays[g[0]].name).join(' · ')}${DATA.ui.holWaiting}` : '';
  }
  function holidayLine(h, v) { const H = DATA.holidays[h]; return H && H.lines[v] ? H.lines[v] : ''; }
  /** 수첩의 명절 구역: [{ name, keep, got, when }] */
  function holidayView(state, day) {
    const U = DATA.ui;
    return DATA.holidays.map((H, h) => {
      const left = holidayIn(h, day);
      const due = giftsDue(state, day).find(g => g[0] === h);
      // 당일은 "오늘", 하루 전은 "내일", 지난 뒤 기념품을 맡아 두는 동안에는 남은 날, 그 밖에는 "다음 N일 뒤"
      let when;
      if (left === 0) when = U.holToday;
      else if (due) { const keep = occurrence(h, day).main + GIFT_LATE - day; when = keep > 0 ? `${U.holKeeping} ${keep}${U.holKeepLeft}` : U.holKeepLast; }
      else if (left === 1) when = U.holTomorrow;
      else if (left < 0) when = U.holLater;
      else when = `${U.holNext} ${left}${U.holDaysLeft}`;
      return {
        name: H.name, keep: H.keep, color: H.color, shape: H.shape, got: state.keeps[h] > 0,
        due: !!due,
        note: state.keeps[h] > 0 ? `${U.holGot} ${state.gift[h]} · ${state.keeps[h]}${U.holTimes}` : U.holNone,
        when,
      };
    });
  }
  /** 명절 하나에서 받는 벨 (맡아 둔 것이 겹치는 날에는 하루에 두 명절까지 받을 수 있다: 추석과 한글날이 가까운 해) */
  function giftDayMax() { return GIFT_BELLS; }

  // ---- 4. 비와 눈 ----
  /** 그날 비나 눈이 오는가: 날짜로만 정해진다. 명절 꾸밈이 걸리는 날은 늘 맑다. */
  function wetDay(day) {
    if (holidayOn(day) >= 0) return false;
    return mix(day, 4217) % 100 < WET_PCT[calendarSeason(day)];
  }
  /** 지금의 날씨. season = 지금 섬에 보이는 계절(겨울이면 눈), clearNight = 별똥별 밤의 밤 시간인가 (그때는 늘 맑다) */
  function weather(day, season, clearNight) {
    if (clearNight || !wetDay(day)) return WX_CLEAR;
    return season === 3 ? WX_SNOW : WX_RAIN;
  }
  /** 비 · 눈이 오기 시작할 때 채팅에 한 번 적는 날씨 소식 (맑으면 빈 글). 저장에는 아무것도 적지 않는다. */
  function weatherNotice(wx) { return wx === WX_RAIN || wx === WX_SNOW ? DATA.weather.notice[wx] : ''; }
  /** 비 · 눈 오는 날 그 주민이 할 수 있는 말 (n 은 아무 정수) */
  function weatherLine(wx, v, n) {
    const L = DATA.weather.lines[wx - 1];
    if (!L || !L[v]) return '';
    return L[v][((n % L[v].length) + L[v].length) % L[v].length];
  }
  /** 주민에게 말을 걸었을 때 명절 · 날씨의 한마디를 할 차례인가. u = 0 이상 1 미만의 수. 명절은 둘에 한 번, 날씨는 셋에 한 번. */
  function specialLine(day, wx, v, u) {
    const h = holidayOn(day);
    if (h >= 0 && u < 0.5) return holidayLine(h, v);
    if (wx !== WX_CLEAR && u >= 0.5 && u < 0.5 + 1 / 3) return weatherLine(wx, v, Math.floor(u * 1000));
    return '';
  }

  // ---- 5. 섬의 저장 (계절 도감 · 기념품) ----
  function emptyState() {
    return {
      ver: 1, seenDay: 0,
      found: new Array(SPECIES).fill(0), sets: new Array(SEASON_COUNT).fill(false), all: false,
      gift: new Array(HOLIDAYS).fill(0), keeps: new Array(HOLIDAYS).fill(0),
    };
  }
  function normalize(raw) {
    const s = emptyState();
    if (!isObj(raw)) return s;
    s.seenDay = int(raw.seenDay, 0, 0, DAY_NO_MAX);
    arr(raw.found).slice(0, SPECIES).forEach((v, i) => { s.found[i] = int(v, 0, 0, COUNT_MAX); });
    arr(raw.sets).slice(0, SEASON_COUNT).forEach((v, i) => { s.sets[i] = v === true; });
    s.all = raw.all === true;
    arr(raw.gift).slice(0, HOLIDAYS).forEach((v, i) => { s.gift[i] = int(v, 0, 0, YEAR_MAX); });
    arr(raw.keeps).slice(0, HOLIDAYS).forEach((v, i) => { s.keeps[i] = int(v, 0, 0, KEEP_MAX); });
    return s;
  }
  /** 같은 저장을 쓰는 다른 탭이 적은 것을 내 쪽에 옮겨 적는다 (받은 기념품 · 보상이 지워지지 않게, 두 번 받지 못하게). */
  function merge(state, other) {
    state.seenDay = Math.max(state.seenDay, other.seenDay);
    for (let i = 0; i < SPECIES; i++) state.found[i] = Math.max(state.found[i], other.found[i]);
    for (let i = 0; i < SEASON_COUNT; i++) state.sets[i] = state.sets[i] || other.sets[i];
    state.all = state.all || other.all;
    for (let i = 0; i < HOLIDAYS; i++) { state.gift[i] = Math.max(state.gift[i], other.gift[i]); state.keeps[i] = Math.max(state.keeps[i], other.keeps[i]); }
  }

  // ---- 6. 설정 (기기에 따로 저장한다) ----
  function defaultSettings() {
    return { ver: 1, music: VOL_MAX, sfx: VOL_MAX, mute: false, text: 0, motion: 0, season: MODE_CALENDAR, demo: true };
  }
  /** 없거나 망가졌거나 범위를 벗어난 값은 말없이 기본값으로 읽는다. */
  function normalizeSettings(raw) {
    const s = defaultSettings();
    if (!isObj(raw)) return s;
    // 범위를 벗어난 값은 가까운 끝으로 당기지 않고 기본값으로 돌린다 (망가진 설정 때문에 소리가 꺼진 채로 남지 않게).
    const vol = (v, d) => (isNum(v) && v >= 0 && v <= VOL_MAX ? Math.floor(v) : d);
    s.music = vol(raw.music, s.music);
    s.sfx = vol(raw.sfx, s.sfx);
    s.mute = raw.mute === true;
    s.text = isNum(raw.text) && raw.text >= 0 && raw.text < TEXT_SIZES ? Math.floor(raw.text) : 0;
    s.motion = isNum(raw.motion) && raw.motion >= 0 && raw.motion < MOTION_MODES ? Math.floor(raw.motion) : 0;
    s.season = isNum(raw.season) && raw.season >= 0 && raw.season <= MODE_MAX ? Math.floor(raw.season) : MODE_CALENDAR;
    s.demo = raw.demo !== false;
    return s;
  }
  /** 글로 적힌 설정을 읽는다 (JSON 이 아니면 기본값). */
  function parseSettings(text) {
    let raw = null;
    try { raw = typeof text === 'string' ? JSON.parse(text) : null; } catch (_) { raw = null; }
    return normalizeSettings(raw);
  }
  function textScale(i) { return TEXT_SCALE[isNum(i) && i >= 0 && i < TEXT_SIZES ? Math.floor(i) : 0]; }
  /** 움직임을 줄일 것인가. device = 기기가 줄이기를 바라는가 */
  function motionReduced(mode, device) { return mode === 1 ? true : mode === 2 ? false : !!device; }
  /** 소리 크기 배율 (0 ~ 1). 모두 끄기면 0. */
  function volume(level, mute) { return mute ? 0 : int(level, VOL_MAX, 0, VOL_MAX) / VOL_MAX; }
  /** 기기에 적어 둔 '그 명절의 벨을 마지막으로 받은 해' 목록을 고쳐 읽는다. */
  function normalizeDeviceGifts(raw) {
    const out = new Array(HOLIDAYS).fill(0);
    arr(raw).slice(0, HOLIDAYS).forEach((v, i) => { out[i] = int(v, 0, 0, YEAR_MAX); });
    return out;
  }
  /** 방에서 받은 계절 소식을 쓸 것인가: 0~3 의 정수이고, 같은 사람의 바로 앞 소식에서 ROOM_GAP_MS 가 지났을 때만. */
  function roomSeasonOk(raw, lastAt, now) {
    if (!isNum(raw) || Math.floor(raw) !== raw || raw < 0 || raw >= SEASON_COUNT) return false;
    return !(lastAt > 0) || now - lastAt >= ROOM_GAP_MS;
  }

  // ---- 두 버전의 값을 견주는 사례 ----
  const CASES = (() => {
    const D = dayOf;
    return {
      days: [
        1, 365, D(2026, 2, 28), D(2026, 3, 1), D(2026, 5, 31), D(2026, 6, 1), D(2026, 8, 31), D(2026, 9, 1), D(2026, 11, 30), D(2026, 12, 1),
        D(2026, 12, 24), D(2026, 12, 25), D(2026, 12, 26), D(2026, 12, 29), D(2026, 12, 31), D(2027, 1, 1), D(2027, 1, 2), D(2027, 1, 7), D(2027, 1, 8),
        D(2027, 2, 5), D(2027, 2, 6), D(2027, 2, 7), D(2027, 2, 8), D(2027, 2, 9), D(2027, 2, 13), D(2027, 2, 14), D(2027, 2, 28), D(2027, 3, 1),
        D(2027, 5, 4), D(2027, 5, 5), D(2027, 5, 6), D(2027, 9, 14), D(2027, 9, 15), D(2027, 9, 16), D(2027, 9, 17), D(2027, 10, 9), D(2027, 10, 10),
        D(2028, 1, 26), D(2028, 1, 27), D(2028, 2, 29), D(2028, 10, 3), D(2036, 10, 4), D(2040, 2, 12), D(2040, 9, 21), D(2040, 12, 31), D(2041, 1, 1),
        D(2041, 2, 1), D(2041, 9, 10), D(2025, 1, 29), D(2025, 12, 31), D(2026, 1, 1), D(2100, 1, 1), 9999999,
      ],
      states: [
        null, 7, [], {},
        { ver: 1, seenDay: D(2026, 12, 29), found: [1, 0, 0, 0, 0, 0, 3, 2, 0, 0, 0, 5, 1, 0], sets: [false, false, false, false], all: false, gift: [0, 0, 0, 0, 0, 2026], keeps: [0, 0, 0, 0, 0, 1] },
        { ver: 1, seenDay: D(2027, 2, 7), found: [2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 0], sets: [true, true, true, false], all: false, gift: [2027, 2026, 2026, 2026, 2026, 2026], keeps: [1, 1, 1, 1, 1, 1], wtold: D(2027, 2, 1), htold: D(2027, 1, 1) },
        { ver: 9, seenDay: 'x', found: [-1, 2.9, 'a', 1e12, null], sets: [1, true, 'yes'], all: 'true', gift: [99999, -3, 2027.9], keeps: [1000, -1, 2.5, 'x'] },
        { ver: 1, seenDay: D(2030, 1, 1), found: new Array(14).fill(1), sets: [true, true, true, true], all: true, gift: [2030, 2029, 2029, 2029, 2029, 2029], keeps: [4, 3, 3, 3, 3, 3] },
        { found: new Array(20).fill(4), sets: new Array(9).fill(true), gift: new Array(9).fill(2027), keeps: new Array(9).fill(2) },
      ],
      settings: [
        null, 3, 'x', [], {},
        { ver: 1, music: 7, sfx: 3, mute: true, text: 2, motion: 1, season: 4, demo: false },
        { music: -4, sfx: 99, mute: 'yes', text: 3, motion: -1, season: 5, demo: 0 },
        { music: 5.9, sfx: null, text: 1.7, motion: 2.2, season: 2.5 },
        { music: '7', sfx: NaN, text: '2', motion: [], season: {}, demo: null },
        { ver: 4, music: 0, sfx: 0, mute: false, text: 0, motion: 2, season: 0, demo: true, extra: { a: 1 } },
      ],
      texts: ['', 'null', '{', '[1,2]', '{"music":4,"text":1}', '{"season":3,"motion":1,"mute":true}', '"x"', '12'],
      us: [0, 0.0799, 0.08, 0.3, 0.4999, 0.5, 0.7, 0.8333, 0.84, 0.8999, 0.9, 0.9199, 0.92, 0.999999],
      device: [null, [2027], [2027, 2026, 'x', -1, 99999, 2030, 2031], 'no', [0, 0, 0, 0, 0, 2026]],
      room: [[0, 0, 100], [3, 1000, 2999], [3, 1000, 3000], [4, 0, 0], [-1, 0, 0], [1.5, 0, 0], ['2', 0, 0], [null, 0, 0], [2, -5, 10]],
      order: [0, 1, 8, 6, 7, 11, 12, 13, 2, 3, 9, 4, 5, 10, 0, 14, -1],
    };
  })();

  function clone(x) { return JSON.parse(JSON.stringify(x)); }
  function parityDump() {
    const states = CASES.states.map(normalize);
    return {
      consts: {
        SEASON_COUNT, SPECIES, HOLIDAYS, V_COUNT, BUG_SLOTS, FISH_SPOTS, MODE_CALENDAR, MODE_MAX, FISH_PCT, FISH_PCT_WET, WET_PCT,
        GIFT_LATE, GIFT_BELLS, SET_BELLS, SET_STAMPS, ALL_BELLS, ALL_STAMPS, COUNT_MAX, KEEP_MAX, DAY_NO_MAX, YEAR_MAX,
        VOL_MAX, TEXT_SIZES, MOTION_MODES, TEXT_SCALE, WX_CLEAR, WX_RAIN, WX_SNOW, ROOM_GAP_MS,
      },
      data: DATA,
      civil: CASES.days.map(civil),
      season: CASES.days.map(calendarSeason),
      turn: CASES.days.map(daysToTurn),
      seasonFor: CASES.days.slice(0, 12).map(d => [0, 1, 2, 3, 4, 5, -1].map(m => seasonFor(m, d))),
      modeLine: CASES.days.slice(2, 16).map(d => [0, 2, 4].map(m => [modeLine(m, d, seasonFor(m, d), false), modeLine(m, d, 1, true)])),
      modeLabel: [0, 1, 2, 3, 4, 5, -1].map(modeLabel),
      yearSeasons: Array.from({ length: 366 }, (_, k) => calendarSeason(dayOf(2028, 1, 1) + k)),
      fishOf: [0, 1, 2, 3].map(s => [0, 1, 2, 3].map(p => fishOf(s, p))),
      fishRoll: [0, 1, 2, 3].map(s => [0, 1, 2].map(p => [false, true].map(w => CASES.us.map(u => fishRoll(s, p, w, u))))),
      netSlots: [0, 1, 2, 3].map(netSlots),
      netExtras: [0, 1, 2, 3].map(netExtras),
      seasonSpecies: [0, 1, 2, 3].map(seasonSpecies),
      index: DATA.species.map(s => speciesIndex(s.name)).concat([speciesIndex('붕어'), speciesIndex('')]),
      states,
      empty: emptyState(),
      discover: states.map(s => { const c = clone(s); const r = CASES.order.map(i => { const res = discover(c, i); return [res, discoverNote(res)]; }); return { r, c }; }),
      dex: states.map(s => [dexHeadLine(s), dexView(s), foundCount(s), [0, 1, 2, 3].map(k => setDone(s, k))]),
      once: [onceBells(), onceStamps(), giftDayMax()],
      holidayDay: [2025, 2026, 2027, 2028, 2033, 2036, 2040, 2041, 2100, 1969, 10000].map(y => [0, 1, 2, 3, 4, 5, 6].map(h => holidayDay(h, y))),
      occurrence: CASES.days.map(d => [0, 1, 2, 3, 4, 5].map(h => occurrence(h, d))),
      holidayOn: CASES.days.map(holidayOn),
      holidayIn: CASES.days.map(d => [0, 1, 2, 3, 4, 5].map(h => holidayIn(h, d))),
      holidayRun: Array.from({ length: 400 }, (_, k) => holidayOn(dayOf(2026, 12, 20) + k)),
      due: states.map(s => CASES.days.map(d => giftsDue(s, d))),
      claim: states.map(s => CASES.days.map(d => [0, 1, 2, 3, 4, 5].map(h => {
        const c = clone(s); touchDay(c, d);
        const a = claimGift(c, d, h, 0), b = claimGift(c, d, h, 0), back = claimGift(c, d - 400, h, 0);
        const c2 = clone(s); touchDay(c2, d); const dev = claimGift(c2, d, h, 9999);
        return [a, a.ok ? giftText(h, a) : '', b.ok, back.ok, dev, dev.ok ? giftText(h, dev) : '', c.gift, c.keeps, c.seenDay];
      }))),
      holView: states.map(s => CASES.days.slice(10, 20).map(d => holidayView(s, d))),
      holNotice: CASES.days.map(holidayNotice),
      giftNotice: states.map(s => CASES.days.slice(10, 36).map(d => giftNotice(s, d))),
      lines: [0, 1, 2, 3, 4, 5, 6].map(h => [0, 1, 2, 3, 4].map(v => holidayLine(h, v))),
      wet: CASES.days.map(wetDay),
      wetRun: Array.from({ length: 800 }, (_, k) => wetDay(dayOf(2026, 12, 1) + k)),
      weather: CASES.days.map(d => [0, 1, 2, 3].map(s => [weather(d, s, false), weather(d, s, true)])),
      wxNotice: [0, 1, 2, 3, -1].map(weatherNotice),
      wxLine: [0, 1, 2, 3].map(wx => [0, 1, 2, 3, 4].map(v => [0, 1, 2, 7, -1].map(n => weatherLine(wx, v, n)))),
      special: CASES.days.slice(10, 40).map(d => [0, 1, 2].map(wx => [0, 3].map(v => CASES.us.map(u => specialLine(d, wx, v, u))))),
      merge: states.map((s, i) => { const c = clone(s); merge(c, states[(i + 1) % states.length]); return c; }),
      touch: states.map(s => CASES.days.slice(10, 30).map(d => { const c = clone(s); touchDay(c, d); return [c.seenDay, clockOk(s, d)]; })),
      settings: CASES.settings.map(normalizeSettings),
      parse: CASES.texts.map(parseSettings),
      defaults: defaultSettings(),
      scale: [0, 1, 2, 3, -1, 1.5, 'x', null].map(textScale),
      motion: [0, 1, 2, 3].map(m => [false, true].map(d => motionReduced(m, d))),
      volume: [[10, false], [0, false], [7, false], [7, true], [99, false], [-3, false], ['x', false]].map(v => volume(v[0], v[1])),
      device: CASES.device.map(normalizeDeviceGifts),
      room: CASES.room.map(r => roomSeasonOk(r[0], r[1], r[2])),
      fmt: [0, 100, 1500, 12345].map(fmtBell),
    };
  }

  const api = {
    SEASON_COUNT, SPECIES, HOLIDAYS, V_COUNT, BUG_SLOTS, FISH_SPOTS, MODE_CALENDAR, MODE_MAX, FISH_PCT, FISH_PCT_WET, WET_PCT,
    GIFT_LATE, GIFT_BELLS, SET_BELLS, SET_STAMPS, ALL_BELLS, ALL_STAMPS, COUNT_MAX, KEEP_MAX, DAY_NO_MAX, YEAR_MAX,
    VOL_MAX, TEXT_SIZES, MOTION_MODES, TEXT_SCALE, WX_CLEAR, WX_RAIN, WX_SNOW, ROOM_GAP_MS,
    DATA, UI: DATA.ui, CASES,
    mix, fmtBell, clampDay, civil, dayOf, seasonOfMonth, calendarSeason, seasonFor, daysToTurn, modeLabel, modeLine,
    speciesIndex, fishOf, fishPct, fishRoll, netSlots, netExtras, seasonSpecies, setDone, foundCount, discover, rewardText, discoverNote,
    dexView, dexHeadLine, onceBells, onceStamps,
    holidayDay, occurrence, holidayOn, holidayIn, clockOk, touchDay, giftsDue, claimGift, giftText, holidayNotice, giftNotice, holidayLine, holidayView, giftDayMax,
    wetDay, weather, weatherNotice, weatherLine, specialLine,
    emptyState, normalize, merge,
    defaultSettings, normalizeSettings, parseSettings, textScale, motionReduced, volume, normalizeDeviceGifts, roomSeasonOk,
    parityDump,
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  root.LeafSeasons = api;
})(typeof window !== 'undefined' ? window : globalThis);

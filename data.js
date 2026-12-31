// 문항 카테고리 및 문항 데이터
window.STUDIO_CATEGORIES = [
  { id: 'all', name: '모든 문항' },
  { id: 'core', name: '빠른 뼈대' },
  { id: 'unset', name: '안 정한 문항' },
  { id: 'pinned', name: '중심 설정 ★' },
  { id: 'memoed', name: '메모한 문항' },
  { id: 'habit', name: '생활 습관' },
  { id: 'speech', name: '말투와 대화' },
  { id: 'body', name: '몸짓과 표정' },
  { id: 'emotion', name: '감정' },
  { id: 'social', name: '사람 사이' },
  { id: 'love', name: '사랑' },
  { id: 'crisis', name: '갈등과 위기' }
];

window.STUDIO_QUESTIONS = [
  // 생활 습관
  { id: 'q_meal', cat: 'habit', core: true, title: '식사량', left: '적게 먹는다', right: '많이 먹는다', related: ['q_taste', 'q_sleep'],
    levels: ['거의 손대지 않는다', '한 그릇을 다 비우는 일이 드물다', '보통 사람만큼 먹는다', '남들보다 한 공기 더 먹는 편이다', '배가 부를 때까지 끊임없이 먹는다'] },
  { id: 'q_taste', cat: 'habit', core: false, title: '입맛과 편식', left: '까다롭다', right: '가리지 않는다', related: ['q_meal'],
    levels: ['싫어하는 재료는 절대 못 먹는다', '익숙한 메뉴 위주로 고른다', '무난하게 먹는 편이다', '웬만한 음식은 다 잘 먹는다', '어떤 음식이든 맛있게 먹는다'] },
  { id: 'q_tidy', cat: 'habit', core: true, title: '정리정돈', left: '어질러 둔다', right: '각을 맞춘다', related: ['q_money', 'q_selfcare'],
    levels: ['물건이 어디 있는지도 모른다', '필요한 것만 대충 치운다', '기본적인 정돈은 유지한다', '제자리에 두지 않으면 신경 쓰인다', '먼지 하나 없이 완벽하게 정리한다'] },
  { id: 'q_money', cat: 'habit', core: true, title: '씀씀이', left: '아낀다', right: '아낌없이 쓴다', related: ['q_tidy'],
    levels: ['한 푼도 허투루 쓰지 않는다', '필요한 곳에만 계산해서 쓴다', '수입에 맞춰 균형 있게 쓴다', '마음에 들면 망설이지 않는다', '내일을 생각하지 않고 크게 쓴다'] },
  { id: 'q_sleep', cat: 'habit', core: false, title: '생활 시간대', left: '아침형', right: '밤형', related: ['q_meal'],
    levels: ['해 뜨기 전에 일어난다', '이른 아침이 가장 개운하다', '일반적인 낮 시간대에 맞춘다', '밤이 깊어질수록 집중된다', '새벽까지 깨어 있고 낮에 잔다'] },
  { id: 'q_selfcare', cat: 'habit', core: false, title: '자기 관리', left: '방치한다', right: '철저하다', related: ['q_tidy'],
    levels: ['몸 상하는 줄도 모르고 지낸다', '티 날 때만 겨우 챙긴다', '기본적인 위생과 건강은 챙긴다', '루틴을 정해 꾸준히 관리한다', '컨디션과 외모를 빈틈없이 관리한다'] },

  // 말투와 대화
  { id: 'q_talk_amt', cat: 'speech', core: true, title: '말수', left: '과묵하다', right: '수다스럽다', related: ['q_talk_style', 'q_expr'],
    levels: ['꼭 필요한 단어만 꺼낸다', '묻는 말에만 짧게 답한다', '상황에 맞게 대화를 이어간다', '분위기를 띄우며 말이 많은 편이다', '혼자서도 쉴 새 없이 떠든다'] },
  { id: 'q_talk_style', cat: 'speech', core: true, title: '말하는 방식', left: '직설적이다', right: '에둘러 말한다', related: ['q_talk_amt', 'q_honesty'],
    levels: ['거침없이 핵심만 찌른다', '분명하고 솔직하게 말한다', '상대에 따라 수위를 조절한다', '배려하며 한 번 걸러서 말한다', '본심을 숨기고 돌려서 표현한다'] },
  { id: 'q_honesty', cat: 'speech', core: false, title: '거짓말', left: '거의 못 한다', right: '자연스럽다', related: ['q_talk_style', 'q_hide_emo'],
    levels: ['거짓말을 하면 바로 얼굴에 드러난다', '되도록 사실만 말하려 한다', '선의의 거짓말 정도는 한다', '필요하면 태연하게 꾸며낸다', '진실과 거짓의 경계가 모호하다'] },
  { id: 'q_humor', cat: 'speech', core: false, title: '농담과 유머', left: '진지하다', right: '장난스럽다', related: ['q_talk_amt'],
    levels: ['농담을 거의 이해하지 못한다', '진중한 대화를 선호한다', '적당히 웃고 넘길 줄 안다', '진지한 순간에도 농담을 섞는다', '모든 대화를 장난으로 받아친다'] },

  // 몸짓과 표정
  { id: 'q_expr', cat: 'body', core: true, title: '표정 변화', left: '무표정하다', right: '풍부하다', related: ['q_hide_emo', 'q_laugh'],
    levels: ['감정이 전혀 읽히지 않는 포커페이스', '큰 일이 아니면 표정이 움직이지 않는다', '평범하게 감정이 드러난다', '기분에 따라 표정이 금방 바뀐다', '속마음이 얼굴에 그대로 쓰여 있다'] },
  { id: 'q_laugh', cat: 'body', core: true, title: '웃음', left: '웃지 않는다', right: '잘 웃는다', related: ['q_expr', 'q_kindness'],
    levels: ['웃는 모습을 본 사람이 거의 없다', '입꼬리만 살짝 올리는 정도다', '웃길 때 자연스럽게 웃는다', '사소한 일에도 잘 미소 짓는다', '항상 환하게 웃고 다닌다'] },
  { id: 'q_touch', cat: 'body', core: false, title: '스킨십 거리감', left: '거리를 둔다', right: '스스럼없다', related: ['q_trust_speed'],
    levels: ['손이 닿는 것조차 극도로 피한다', '일정 간격을 유지하려 한다', '친한 사람과는 자연스럽다', '반가우면 먼저 팔짱이나 어깨를 잡는다', '누구에게나 거리낌 없이 가까이 다가간다'] },

  // 감정
  { id: 'q_hide_emo', cat: 'emotion', core: true, title: '감정 드러내기', left: '속으로 삼킨다', right: '바로 드러낸다', related: ['q_expr', 'q_anger'],
    levels: ['혼자 있을 때도 감정을 억누른다', '티 내지 않고 속으로 삭인다', '가까운 사람에게는 털어놓는다', '기분 좋거나 나쁜 티가 바로 난다', '느끼는 감정을 즉각 표출한다'] },
  { id: 'q_anger', cat: 'emotion', core: true, title: '화의 온도', left: '차갑게 식는다', right: '뜨겁게 터진다', related: ['q_hide_emo', 'q_conflict'],
    levels: ['화가 날수록 말수가 줄고 싸늘해진다', '조용히 선을 긋고 거리를 둔다', '이성적으로 불만을 전달한다', '목소리가 커지며 감정이 격해진다', '참지 못하고 그 자리에서 폭발한다'] },
  { id: 'q_desire', cat: 'emotion', core: false, title: '욕구 다루기', left: '절제한다', right: '충실하다', related: ['q_money'],
    levels: ['원하는 것이 있어도 스스로 금지한다', '우선순위를 따져 참고 넘긴다', '적절한 선에서 욕구를 채운다', '원하는 바를 솔직히 추구한다', '욕망이 생기면 수단 가리지 않고 얻는다'] },

  // 사람 사이
  { id: 'q_mind_door', cat: 'social', core: true, title: '마음의 문', left: '쉽게 열지 않는다', right: '금방 곁을 준다', related: ['q_trust_speed', 'q_rely'],
    levels: ['아무도 내면에 들이지 않는다', '오랜 검증을 거쳐야 곁을 준다', '적당한 선을 지키며 어울린다', '금방 친해지고 먼저 다가간다', '처음 본 사람도 금세 내 편으로 여긴다'] },
  { id: 'q_trust_speed', cat: 'social', core: false, title: '믿는 속도', left: '의심이 많다', right: '잘 믿는다', related: ['q_mind_door'],
    levels: ['모든 호의에 숨은 의도를 의심한다', '쉽게 신뢰하지 않고 지켜본다', '근거가 있으면 믿는 편이다', '상대의 말을 기본적으로 신뢰한다', '의심 없이 전적으로 믿어버린다'] },
  { id: 'q_kindness', cat: 'social', core: true, title: '다정함', left: '무심하다', right: '세심하다', related: ['q_laugh', 'q_rely'],
    levels: ['남의 사정에는 전혀 관심이 없다', '티 안 나게 최소한만 챙긴다', '부탁받으면 성실히 돕는다', '작은 변화도 알아채고 챙겨준다', '자신보다 남을 먼저 보살핀다'] },
  { id: 'q_rely', cat: 'social', core: false, title: '의지하기', left: '혼자 버틴다', right: '기댄다', related: ['q_mind_door', 'q_crisis_act'],
    levels: ['무너져도 절대 도움을 청하지 않는다', '웬만하면 혼자 해결하려 든다', '필요할 때는 도움을 요청한다', '친한 사람에게 자주 기대고 의논한다', '혼자 결정하기보다 누군가에게 맡긴다'] },

  // 사랑
  { id: 'q_love_expr', cat: 'love', core: true, title: '애정 표현', left: '서툴고 숨긴다', right: '아낌없이 드러낸다', related: ['q_love_devotion'],
    levels: ['좋아할수록 오히려 퉁명스러워진다', '말 대신 행동으로 겨우 티를 낸다', '상황에 맞게 애정을 표현한다', '좋아하는 마음을 숨기지 않고 전한다', '언제 어디서나 애정 표현을 쏟아낸다'] },
  { id: 'q_love_devotion', cat: 'love', core: false, title: '사랑의 방식', left: '이성적이다', right: '헌신적이다', related: ['q_love_expr'],
    levels: ['사랑보다 자신의 목표와 선을 지킨다', '서로의 영역을 존중하는 선에서 사랑한다', '균형 잡힌 관계를 추구한다', '상대를 위해 많은 것을 양보한다', '상대가 곧 세상의 전부다'] },
  { id: 'q_jealousy', cat: 'love', core: false, title: '질투와 독점욕', left: '담담하다', right: '강하다', related: ['q_love_expr'],
    levels: ['질투라는 감정을 거의 느끼지 않는다', '신경 쓰여도 내색하지 않는다', '적당한 선에서 질투를 느낀다', '은근히 소유욕을 드러낸다', '시선 하나까지 독점하고 싶어 한다'] },

  // 갈등과 위기
  { id: 'q_conflict', cat: 'crisis', core: true, title: '맞서는 힘', left: '회피한다', right: '정면 돌파한다', related: ['q_anger', 'q_crisis_act'],
    levels: ['갈등 조짐이 보이면 자리를 뜬다', '일단 한 발 물러서서 피한다', '상황을 보며 대화를 시도한다', '불합리하면 물러서지 않고 따진다', '위기 앞에서도 정면으로 부딪힌다'] },
  { id: 'q_crisis_act', cat: 'crisis', core: true, title: '위기 대처', left: '흔들린다', right: '냉정해진다', related: ['q_conflict', 'q_rely'],
    levels: ['패닉에 빠져 판단을 못 한다', '당황하지만 버티려 애쓴다', '잠시 흔들리다 금방 수습한다', '평소보다 오히려 머리가 맑아진다', '어떤 비상 상황에서도 기계처럼 침착하다'] }
];

window.DEFAULT_PROJECT = {
  title: '새 캐릭터 · 스토리 프로젝트',
  characters: [
    {
      id: 'char_a',
      name: '캐릭터 A',
      color: '#2f6fed',
      tagline: '겉은 차갑고 속은 다정한 수리공',
      role: '주인공',
      bio: '오래된 시계·라디오 수리점을 혼자 운영하는 인물. 말수가 적고 무표정하지만 단골의 사소한 변화를 기억해 둔다.',
      answers: {
        q_meal: { split: false, common: 28, outer: 28, inner: 28, pinned: false, memo: '한 그릇을 다 비우는 일이 드물다.', exception: '단골이 직접 만들어 온 음식은 남기지 않는다.', episode: '1화' },
        q_tidy: { split: false, common: 84, outer: 84, inner: 84, pinned: true, memo: '공구는 크기 순으로 칼같이 정렬한다.', exception: '', episode: '1화' },
        q_talk_amt: { split: true, common: 25, outer: 20, inner: 62, pinned: true, memo: '겉으로는 과묵하지만 속으로는 생각이 많다.', exception: '수리 이야기만 나오면 말이 길어진다.', episode: '2화' },
        q_expr: { split: true, common: 22, outer: 18, inner: 70, pinned: false, memo: '포커페이스를 유지하려 애쓴다.', exception: '', episode: '' },
        q_kindness: { split: true, common: 75, outer: 35, inner: 85, pinned: true, memo: '무심한 척하면서 필요한 것을 슬쩍 챙겨준다.', exception: '', episode: '3화' },
        q_hide_emo: { split: false, common: 20, outer: 20, inner: 20, pinned: false, memo: '', exception: '', episode: '' },
        q_anger: { split: false, common: 24, outer: 24, inner: 24, pinned: false, memo: '화가 날수록 오히려 차분해진다.', exception: '', episode: '8화' },
        q_mind_door: { split: false, common: 25, outer: 25, inner: 25, pinned: false, memo: '', exception: '', episode: '' },
        q_conflict: { split: false, common: 78, outer: 78, inner: 78, pinned: false, memo: '', exception: '', episode: '' }
      },
      stages: [
        { id: 'st_1', label: '처음', trigger: '이야기 시작 시점', changes: { q_laugh: 20, q_mind_door: 25, q_hide_emo: 20 } },
        { id: 'st_2', label: '12화부터', trigger: '캐릭터 B와 함께 가게를 지키며', changes: { q_laugh: 42, q_mind_door: 45, q_hide_emo: 35 } },
        { id: 'st_3', label: '24화부터', trigger: '과거의 오해를 푼 뒤', changes: { q_laugh: 65, q_mind_door: 68, q_hide_emo: 58 } }
      ]
    },
    {
      id: 'char_b',
      name: '캐릭터 B',
      color: '#e86b42',
      tagline: '밝지만 속내를 쉽게 들키지 않는 견습생',
      role: '주요 인물',
      bio: '사라진 형의 단서를 찾기 위해 수리점에 들어온 인물. 늘 웃고 다니지만 결정적인 순간에는 선을 긋는다.',
      answers: {
        q_meal: { split: false, common: 74, outer: 74, inner: 74, pinned: false, memo: '배고프면 예민해져서 잘 챙겨 먹는다.', exception: '', episode: '1화' },
        q_tidy: { split: false, common: 40, outer: 40, inner: 40, pinned: false, memo: '', exception: '', episode: '' },
        q_talk_amt: { split: false, common: 82, outer: 82, inner: 82, pinned: true, memo: '분위기를 띄우기 위해 일부러 말을 많이 한다.', exception: '혼자 있을 때는 한마디도 안 한다.', episode: '1화' },
        q_expr: { split: true, common: 78, outer: 88, inner: 30, pinned: true, memo: '겉으로는 풍부한 표정이지만 본심은 숨긴다.', exception: '', episode: '5화' },
        q_kindness: { split: false, common: 70, outer: 70, inner: 70, pinned: false, memo: '', exception: '', episode: '' },
        q_hide_emo: { split: true, common: 30, outer: 80, inner: 22, pinned: false, memo: '', exception: '', episode: '' },
        q_anger: { split: false, common: 72, outer: 72, inner: 72, pinned: false, memo: '', exception: '', episode: '' },
        q_mind_door: { split: true, common: 35, outer: 85, inner: 25, pinned: true, memo: '금방 친해 보이지만 진짜 속내는 아무에게도 안 연다.', exception: '', episode: '4화' },
        q_conflict: { split: false, common: 66, outer: 66, inner: 66, pinned: false, memo: '', exception: '', episode: '' }
      },
      stages: [
        { id: 'st_b1', label: '처음', trigger: '수리점에 처음 들어온 날', changes: { q_trust_speed: 25, q_mind_door: 25 } },
        { id: 'st_b2', label: '15화부터', trigger: '비밀을 들킨 뒤', changes: { q_trust_speed: 55, q_mind_door: 58 } }
      ]
    }
  ],
  relations: [
    {
      id: 'rel_1',
      from: 'char_a',
      to: 'char_b',
      title: '같은 가게에서 일하는 사이',
      fromToAttitude: '서툴지만 성실하다고 여기며 은근히 챙긴다.',
      toFromAttitude: '까칠해 보이지만 가장 믿을 수 있는 어른으로 본다.'
    }
  ],
  nodePositions: {
    char_a: { x: 30, y: 50 },
    char_b: { x: 70, y: 50 }
  },
  story: {
    era: '근현대 가상 도시 (1990년대 감성)',
    setting: '항구 근처 골목의 오래된 시계·라디오 수리점',
    motif: '멈춘 시간, 고쳐 쓰는 마음, 소음 속의 고요',
    logline: '말수를 아끼는 수리공과 비밀을 품은 견습생이 고장 난 물건들을 고치며 서로의 멈춘 시간을 다시 움직이는 이야기.',
    episodes: [
      { id: 'ep_1', number: '1화', title: '멈춘 회중시계', summary: '캐릭터 B가 고장 난 시계를 들고 수리점을 찾아오고, 견습생으로 일하기 시작한다.' },
      { id: 'ep_2', number: '12화', title: '비 오는 날의 공구함', summary: '폭우로 정전된 밤, 두 사람이 처음으로 서로의 과거 일부를 알게 된다.' }
    ]
  }
};

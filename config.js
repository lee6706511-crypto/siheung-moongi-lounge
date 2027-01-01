/* =========================================================
   시흥 뭉이네 라운지 — 사이트 설정 파일
   브랜드 이름·문의·링크·광고 자리처럼 자주 바꾸는 값은 여기서만 고치면 됩니다.
   ========================================================= */
window.PPUKKU_CONFIG = {
  /* 📮 광고·입점 문의 받을 곳 — 이메일 주소만 바꾸면 사이트 전체 문의 창이 따라 바뀝니다. */
  contactEmail: "lee6706511@gmail.com",
  /* 카카오톡 오픈채팅 주소(https://open.kakao.com/...)를 넣으면 문의 창에 카톡 버튼이 자동으로 생겨요. 비워 두면 안 보입니다. */
  kakaoOpenChat: "",

  brand: {
    name: "시흥 뭉이네 라운지",
    mark: "뭉",
    tagline: "반려동물 자랑 · 시흥 소식 · 우리동네",
    intro:
      "시흥의 동네 소식, 사랑스러운 반려동물 자랑, AI 창작과 생활 앱을 한 자리에 모았습니다. 구경하고, 가져가고, 함께 나눠요.",
    issue: "Vol. 01 · 2026.12.28"
  },

  links: {
    youtubeChannel: "https://www.youtube.com/channel/UCSE9wcmRwqWPL8ZUCIkg80w/shorts",
    youtubeMoongiPlaylist: "https://www.youtube.com/playlist?list=PLZWrK6kxpkwY",
    // 우리동네 댕냥자랑 (반려동물 자랑방) 공개 주소 — 상단 메뉴·대표 카드·푸터·앱 소개가 모두 이 주소로 연결됩니다.
    petTown: "https://pet-town-server.onrender.com",
    privacyPage: "privacy.html",
    // 후원·디지털 콘텐츠 페이지가 생기면 아래에 주소를 넣으세요. 비워 두면 "준비 중"으로 표시됩니다.
    supportUrl: "",
    storeUrl: ""
  },

  contact: {
    // 문의 창의 이메일 버튼 옆에 붙는 짧은 이름
    label: "이메일로 문의하기"
  },

  ads: {
    // AdSense 승인 후 실제 값으로 바꾸세요. (아래 값은 예시용 자리표시자입니다.)
    client: "ca-pub-XXXXXXXXXXXXXXXX",
    slots: {
      top: "0000000000",
      mid: "0000000000",
      bottom: "0000000000"
    },
    defaultOn: true
  },

  sponsor: {
    subject: "시흥 지역 소상공인 · 카페 · 업체",
    hint: "월간 배너 자리 · 규격과 기간은 상담 후 결정"
  },

  /* =========================================================
     우리동네 자유게시판 서버 연결 (선택)
     ---------------------------------------------------------
     지금은 비워 두어서 작성 글이 이 기기(localStorage)에만 임시 저장됩니다.
     이웃 모두가 같은 글을 보게 하려면 Supabase 프로젝트를 만들고 아래를 채우세요.
       · 테이블 예시 (SQL):
           create table lounge_posts (
             id uuid primary key default gen_random_uuid(),
             topic text not null,
             nick text not null,
             body text not null,
             created_at timestamptz not null default now()
           );
           alter table lounge_posts enable row level security;
           create policy "anyone can read" on lounge_posts for select using (true);
           create policy "anyone can post" on lounge_posts for insert with check (true);
       · 여기에는 공개용 anon(publishable) 키만 넣으세요 — service_role 비밀 키는 절대 넣지 않습니다.
       · 값을 채우면 게시판이 자동으로 서버 모드로 바뀝니다.
     ========================================================= */
  board: {
    supabaseUrl: "",
    supabaseAnonKey: "",
    table: "lounge_posts"
  }
};

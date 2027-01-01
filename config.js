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
     우리동네 자유게시판 서버 연결 (Supabase · 무료 · 2027-01-01 연결 완료)
     ---------------------------------------------------------
     지금은 Supabase 프로젝트 pet-town-db 의 public.lounge_posts 테이블에 글이 쌓여
     모든 방문자가 같은 글을 실시간으로 볼니다. (테이블·RLS 설정 완료)

     · boardSupabaseUrl     = 프로젝트 주소 (https://<ref>.supabase.co)
     · boardSupabaseAnonKey = 공개용 publishable(anon) 키 — 브라우저에 노출되는 공개 키
     · boardTable           = lounge_posts
     ⚠️ secret(service_role) 키는 절대 여기 넣지 마세요. 이 파일은 누구나 볼 수 있습니다.

     ---- 저장된 보안 설정 (이미 적용됨 · 다시 만들 때 참고) ----
       · public.lounge_posts : id uuid PK · topic · nick · body(1~500자) · created_at
       · RLS 켬 · anon 권한: SELECT · INSERT 만 (UPDATE · DELETE · TRUNCATE 없음)
       · INSERT 정책: 길이 검사(topic 1~20 / nick 1~20 / body 1~500)
                     + 도배 방지 — 최근 1분 사이 전체 새 글이 30개를 넘으면 거부
     ========================================================= */
  boardSupabaseUrl: "https://shasdlaycifkypanlwov.supabase.co",
  boardSupabaseAnonKey: "sb_publishable_2boD01rZyBNcf8MKrLKlHg_C5YIDlid",
  boardTable: "lounge_posts"
};

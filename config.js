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
     우리동네 자유게시판 서버 연결 (Supabase · 무료 · 선택)
     ---------------------------------------------------------
     지금은 세 값이 비어 있어서 작성 글이 '이 기기(localStorage)'에만 임시 저장됩니다.
     아래 세 줄을 채우면 게시판이 자동으로 '이웃 모두와 함께 보는 서버 모드'로 바뀝니다.
       boardSupabaseUrl     = "https://<프로젝트ref>.supabase.co"
       boardSupabaseAnonKey = 공개용 anon(publishable) 키 — 브라우저에 노출되는 공개 키
       boardTable           = "lounge_posts"

     ⚠️ service_role(secret) 키 · DB 비밀번호 같은 비밀 값은 절대 넣지 마세요. 이 파일은 누구나 볼 수 있습니다.
     ---------------------------------------------------------
     Supabase 대시보드 → SQL Editor 에서 아래를 그대로 실행하세요.
     (공개 읽기 SELECT · 공개 쓰기 INSERT 만 허용, DELETE·UPDATE 권한은 anon 에 주지 않음)

       create table if not exists public.lounge_posts (
         id uuid primary key default gen_random_uuid(),
         topic text not null check (char_length(topic) between 1 and 20),
         nick text not null check (char_length(nick) between 1 and 20),
         body text not null check (char_length(btrim(body)) between 1 and 500),
         created_at timestamptz not null default now()
       );

       alter table public.lounge_posts enable row level security;
       revoke all on table public.lounge_posts from anon;
       grant select, insert on table public.lounge_posts to anon;
       -- DELETE·UPDATE 권한은 anon 에 주지 않습니다 (글 수정·삭제는 대시보드에서만).

       drop policy if exists "lounge_posts_select_public" on public.lounge_posts;
       create policy "lounge_posts_select_public"
         on public.lounge_posts for select
         to anon using (true);

       drop policy if exists "lounge_posts_insert_public" on public.lounge_posts;
       create policy "lounge_posts_insert_public"
         on public.lounge_posts for insert
         to anon with check (
           char_length(topic) between 1 and 20
           and char_length(nick) between 1 and 20
           and char_length(btrim(body)) between 1 and 500
           -- 도배 방지: 최근 1분 사이 전체 새 글이 30개를 넘으면 INSERT를 거부합니다.
           and (select count(*) from public.lounge_posts p
                where p.created_at > now() - interval '1 minute') < 30
         );
     ========================================================= */
  boardSupabaseUrl: "",
  boardSupabaseAnonKey: "",
  boardTable: "lounge_posts"
};

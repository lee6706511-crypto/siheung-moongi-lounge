# 시흥 뭉이네 라운지 — 홈페이지

> **반려동물 자랑 · 시흥 소식 · 우리동네**
> 시흥의 동네 소식, 사랑스러운 반려동물 자랑, AI 창작과 직접 만든 앱을 한 곳에 모은 개인 미디어 사이트입니다.
> 유튜브 채널 「뿌꾸」의 작품과 뭉이 이야기도 함께 담았습니다.
> 2027-01-01 **B-1 따뜻한 코랄** 디자인으로 리뉴얼해 공개 중입니다 — https://lee6706511-crypto.github.io/siheung-moongi-lounge/

---

## 1. 파일 구성

| 파일 | 하는 일 |
| --- | --- |
| `index.html` | 메인 화면 — 따뜻한 코랄(B-1) 리뉴얼: 실시간 날씨 칩 · 대표 카드 2장(반려동물 자랑·오늘도 안녕) · 동네소식 · 맛집/미용실/카페 Top7(실제 업체·1~3위 카드, PC 2×2 · 모바일 1열) · 알아두면 좋은 정보 Top6 · 전체 콘텐츠(접힘) · 우리동네 자유게시판 · 수익화 라운지(접힘) |
| `styles-warm.css` | 메인 화면 디자인 (따뜻한 크림·코랄 테마, 모바일·PC 반응형) |
| `styles.css` | 개인정보처리방침 등 문서 페이지용 기존 스타일 |
| `app.js` | 실시간 검색 · 카테고리 필터 · 전체 콘텐츠 접기/펼치기 · 카드 상세 모달 · 「오늘도 안녕」 패널 · 맛집/미용실/카페 Top17 패널(1~7위 카드 + 8~17위 상호·업종 목록 · 단골 하트 ♥ · 사장님 정보 수정) · 광고·입점 문의 패널(가게 정보 미리 채움) · 자유게시판(Supabase)  · 시흥시 날씨(Open-Meteo) · 공유하기 |
| `data.js` | 반려동물 자랑·시흥 소식·작품·앱·추천 아이템 내용과 링크 (새 글은 여기에 추가) + `window.PPUKKU_TOP17` (시흥 장현·능곡 맛집·미용실·카페 17곳씩, 2027.01.01 네이버 리뷰 기준) |
| `config.js` | 브랜드 · 문의(`contactEmail` · `kakaoOpenChat`) · 게시판 Supabase 훅(`boardSupabaseUrl` · `boardSupabaseAnonKey` · `boardTable`) · 애드센스 값 |
| `visit-counter.js` | 익명 방문자 수(Abacus 공개 카운터). 쿠키 없음, `localhost`·`file://`·`?nocount=1`에서는 숫자가 오르지 않음 |
| `privacy.html` | 개인정보처리방침 초안 |
| `neunggok-parking-map.html` | 능곡동 주정차 CCTV 지도 (Leaflet) |
| `pet-map.html` | 반려동물 동반 산책·카페 지도 (Leaflet) |
| `bike-map.html` | 우리동네 자전거여행 — 시흥시청역→장현천→보통천 자전거길→시흥갯골생태공원 4.3km 코스 지도 (Leaflet) |
| `assets/` | 썸네일 이미지 · 파비콘 · `assets/today-hi/`(APK · 사용설명서 · 하트 버튼) · `assets/top17/`(맛집·미용실·카페 Top7 사진 21장, 640×400 WebP) |
| `robots.txt` / `sitemap.xml` | 검색엔진(SEO) 기본 파일 |
| `README.md` | 이 문서 |

---

## 2. 로컬에서 미리 보기 (30초)

```bash
cd websites/ppukku-hub
python3 -m http.server 8080
# 브라우저에서 http://localhost:8080 열기
```

`index.html`을 더블클릭해도 대부분 보이지만, 미리보기는 로컬 서버로 여는 것을 권장합니다.

---


### 맛집·미용실·카페 Top17 (장현·능곡 17곳씩) — `data.js`의 `window.PPUKKU_TOP17`

- **2027.01.01 네이버 플레이스 방문자 리뷰 수 기준 참고 순위**입니다. 출처·검증 메모는 `downloads/siheung-janghyeon-top17/report.md`.
- 메인 카드(`맛집 Top7` · `미용실 Top7` · `카페 Top7`)에는 **1~3위만** 사진·상호·업종·리뷰 수로 보여 주고(별점은 네이버에 표시된 곳만), 카드를 누르면 **1~7위 상세 카드 + 8~17위 상호·업종 목록**이 열립니다. 2행(동네소식 · Top7 3장)은 PC에서 2×2, 모바일에서 1열로 쌓입니다.
- `카페`는 장현지구(장곡동·장현동)·능곡동·군자동 생활권의 카페·베이커리·디저트 중 **대형·글로벌 체인 13개 브랜드를 뺀** 17곳입니다(중소 가맹점은 포함).
- **사장님 「정보 수정 / 사진 등록」** — 카드의 ✎ 버튼이나 목록 아래 안내줄을 누르면 「광고·입점 문의」 창이 그 가게 이름·업종·동네·문의 제목(`정보 수정 / 대표 사진 등록 문의`)으로 미리 채워집니다.
- **단골 하트 ♥** — Abacus 공개 카운터 네임스페이스 `siheung-moongi-lounge-like`, 키 `food-01`~`food-07` · `hair-01`~`hair-07` · `cafe-01`~`cafe-07`. 방문자 수(`siheung-moongi-lounge`) 키와는 완전히 분리되어 있고, `localhost`·`file://`·`?nocount=1`에서는 `/hit/`을 부르지 않습니다. 한 사람당 한 번(localStorage). 서버에 못 닿으면 숫자만 감추고 하트는 기기에만 남깁니다.
- **제휴 · 혜택(쿠폰) 뱃지 자리** — `top7`/`more` 각 항목의 `partner: true`, `couponBadge: "첫 방문 10%"` 값만 바꾸면 카드에 코랄색 「제휴 · 혜택」 뱃지가 붙고 카드가 강조됩니다. **지금은 51곳 모두 `partner: false`** (가짜 할인 없음).
- 사진은 공개 지도 등록 이미지 참고용이며, 사장님 요청 시 대표 사진으로 교체·내림 처리합니다.

## 3. 내용·브랜드 바꾸기

### 브랜드 이름·부제 바꾸기 → `config.js`
```js
brand: {
  name: "시흥 뭉이네 라운지",      // 화면 제목. 여러 단어면 마지막 단어('라운지')가 코랄색으로 강조됩니다.
  tagline: "반려동물 자랑 · 시흥 소식 · 우리동네",
  intro: "시흥의 동네 소식, 사랑스러운 반려동물 자랑, AI 창작과 생활 앱을 한 자리에 모았습니다. 구경하고, 가져가고, 함께 나눠요.",
  issue: "Vol. 01 · 2026.12.28"
}
```
> 페이지 `<title>`·`og:title`·`meta description`에 브랜드 이름이 들어 있으니, 이름을 바꿀 땐 `index.html`의 `<head>`도 같이 바꿔 주세요.

### 새 작품·글 추가하기 → `data.js`
`items` 배열에 객체 하나를 추가하면 카드 목록·검색·상세 모달이 자동으로 늘어납니다.
카테고리 탭은 `전체 · 🐾 반려동물 자랑(pets) · 📍 시흥 소식(siheung) · 🎬 AI 창작(creative) · 📱 만든 앱(apps) · 🛍 추천 아이템(picks)` 순서이고, `picks` 탭은 수익화 슬롯을 끄면 숨어요. `pets` 탭에는 `index.html`의 `#petsSpotlight`(「우리동네 댕냥자랑」 앱 소개 배너)가 함께 보입니다.
```js
{
  id: "c-new-video",              // 고유 id (다른 항목과 겹치지 않게)
  category: "pets",               // pets | siheung | creative | apps | picks
  badge: "YouTube 쇼츠",
  title: "새 영상 제목",
  summary: "카드에 보이는 두세 줄 소개",
  date: "2027.01.05",
  metaShort: "30초 · 쇼츠",
  image: "assets/새-썸네일.jpg",   // 없으면 image 대신 emoji + cover 색상 클래스 사용
  imageAlt: "이미지 설명",
  tags: ["시흥", "해돋이"],
  keywords: ["검색어"],
  links: [{ label: "유튜브에서 보기", url: "https://youtube.com/shorts/…" }],
  facts: [{ k: "길이", v: "30초" }],
  body: ["본문 문단 1", "본문 문단 2"],
  bullets: ["한눈에 보기 항목"],
  note: "AI 생성 표시 등 안내 문구"
}
```
- 이미지는 `assets/`에 넣고 **800×600(4:3) JPEG·100KB 안팎**을 권장합니다.
- 이미지 없는 카드는 `emoji: "🎻"`, `cover: "cover--violet"`처럼 지정합니다.
  사용 가능한 커버 색: `cover--rose` `cover--peach` `cover--amber` `cover--sky` `cover--mint` `cover--green` `cover--violet` `cover--indigo` `cover--cream`

---

## 4. GitHub Pages 3분 배포 (검수 승인 후에만 실행)

> ⚠️ 지금 단계에서는 저장소를 만들지 않습니다. 사용자가 **`[GitHub Pages 공개 배포]`** 승인 카드를 눌러 준 뒤에 아래 순서로 진행하세요.

1. GitHub에서 새 저장소를 만듭니다 — 이름 **`siheung-moongi-lounge`**, 공개(Public), README 추가는 하지 않음.
2. `websites/ppukku-hub/` 안의 파일 **전부**를 저장소 루트에 올립니다. (GitHub 웹: *Add file → Upload files*에 폴더째 드래그, 또는 아래 명령)
   ```bash
   cd websites/ppukku-hub
   git init -b main
   git add .
   git commit -m "🌐 시흥 뭉이네 라운지 홈페이지"
   git remote add origin https://github.com/lee6706511-crypto/siheung-moongi-lounge.git
   git push -u origin main
   ```
3. 저장소 → **Settings → Pages** → *Build and deployment*에서 **Deploy from a branch** 선택, Branch는 **main / (root)** → Save.
4. 1~3분 기다린 뒤 주소를 확인합니다 — `https://lee6706511-crypto.github.io/siheung-moongi-lounge/`
5. **배포 주소** — canonical·og·sitemap·robots 주소는 실제 배포 주소로 반영되어 있습니다.
   - `robots.txt` → `Sitemap:`
   - `sitemap.xml` → 두 개의 `<loc>`
   - `index.html` `<head>` → `canonical`, `og:url`, `og:image`
   - (나중에 개인 도메인을 붙이면 그 주소로 바꿉니다.)

---

## 5. 수익화 연결 가이드

수익화 영역은 `index.html`의 **수익화 라운지** 섹션에 있고, 오른쪽 위 **「광고·수익화 슬롯 ON/OFF」** 스위치로 한 번에 켜고 끌 수 있습니다. 끄면 광고 자리 3곳·제휴·지역 배너·후원 카드가 방문자 화면에서 숨겨집니다.

> 📮 **광고·입점 문의** — `config.js`의 `contactEmail` 한 줄만 바꾸면 사이트 전체 문의 창(`이메일로 문의 보내기`)의 받는 주소가 바뀝니다. `kakaoOpenChat`에 `https://open.kakao.com/...` 주소를 넣으면 문의 창에 카카오톡 버튼이 자동으로 생깁니다.
>
> 📝 **우리동네 자유게시판** — 2027-01-01 Supabase 프로젝트 `pet-town-db` 의 `public.lounge_posts` 테이블에 연결했습니다(`config.js`의 `boardSupabaseUrl` · `boardSupabaseAnonKey`(공개용 publishable 키) · `boardTable`). 이제 모든 방문자가 같은 글을 보고 바로 글을 올릴 수 있습니다. RLS: anon 에 SELECT·INSERT 만 허용(UPDATE·DELETE·TRUNCATE 없음), INSERT 는 길이(1~20/1~20/1~500자)와 도배 방지(최근 1분 전체 30건) 검사를 통과해야 합니다. secret(service_role) 키는 절대 `config.js`에 넣지 않습니다. 연결이 끊기면 게시판은 자동으로 이 기기(localStorage) 임시 저장 모드로 내려오고 화면에 그렇게 안내됩니다.
>
> 🌤 **시흥시 날씨** — `app.js`가 Open-Meteo(`api.open-meteo.com`)를 브라우저에서 바로 불러옵니다. 키 없음 · 무료. 인터넷이 안 되면 `🌤 시흥시 날씨`로 조용히 남습니다.

### ① Google AdSense
1. 콘텐츠를 **고유 글 20~30편** 이상으로 채우고, `privacy.html`(개인정보처리방침)과 소개·문의 정보가 있는지 확인합니다.
2. [Google AdSense](https://adsense.google.com)에 사이트 주소로 신청 → 사이트 소유권 확인 코드를 받습니다.
3. 승인 후 **`index.html` `<head>`**의 “Google AdSense 승인 후…” 주석을 풀고 `ca-pub-XXXXXXXXXXXXXXXX`을 본인 값으로 바꿉니다.
4. 본문에 있는 **“AdSense 코드 ①·②·③”** 주석 3곳을 각각 풀고 `data-ad-client`·`data-ad-slot` 값을 채웁니다.
5. `config.js`의 `ads.client`·`ads.slots` 값도 같은 값으로 맞춰 두면 나중에 관리하기 편합니다.

### ② 쿠팡 파트너스 (추천 아이템)
1. [쿠팡 파트너스](https://partners.coupang.com) 승인 후 상품 링크를 발급받습니다.
2. `data.js`에서 `"id": "p-golf-gloves"` 등 `picks` 항목을 찾아 `links`에 실제 링크를 넣습니다.
   ```js
   links: [{ label: "쿠팡에서 보기", url: "https://link.coupang.com/a/…" }]
   ```
3. 카드·수익화 목록·모달의 버튼이 자동으로 바뀝니다. **쿠팡 파트너스 공정위 문구**는 수익화 영역과 각 상품 카드에 이미 들어 있습니다.
   > 이 포스팅은 쿠팡 파트너스 활동의 일환으로 이에 따른 일정액의 수수료를 제공받습니다.

### ③ 시흥 지역 홍보 배너 / 협찬 문의
- `config.js`의 `contactEmail`에 실제 문의 이메일이 들어 있으면 「협찬·제휴 문의」와 「광고·입점 문의」 버튼이 문의 창을 열고 `mailto:` 메일 문의로 연결됩니다.
- 지역 업체 배너를 실제로 받으면 `index.html`의 `banner-mock` 자리를 이미지 배너(`<img>`)로 바꾸면 됩니다. (예: 월 5~10만 원, 기간·규격은 상담 후 결정)

### ④ 커피 한 잔 후원 / 디지털 콘텐츠
- 후원 페이지(토스뱅크 QR·카카오페이 등)나 판매 페이지 주소가 생기면 `config.js`의 `links.supportUrl`·`links.storeUrl`에 넣습니다.
- 비워 두면 지금처럼 “준비 중” 안내가 뜹니다.

---

## 6. 공개 전 개인정보 체크리스트

- [ ] 집 주소·동호수·상세 좌표, 전화번호, 이메일 원문, 생년월일이 없는지
- [ ] 가족 실명·가족관계 표현이 없는지 (공개 마스코트는 **뭉이**만)
- [ ] 부동산·임대 관련 내부 정보, 건강·행정 관련 개인 기록, 인증·결제 관련 번호가 없는지
- [ ] 이메일 주소를 `config.js`에 넣기 전, 공개돼도 괜찮은 문의용 주소인지 확인
- [ ] 사진 썸네일에 사람 얼굴이 크게 나오지 않는지 (현재 작품 카드는 풍경·뭉이·웹툰 포스터 위주)
- [ ] `assets/`에 원본 고해상도 사진이 아닌 리사이즈본만 들어 있는지

---

## 7. 참고

- **폰트**: Google Fonts의 Noto Sans KR / Noto Serif KR (인터넷이 끊기면 기기에 설치된 Noto Sans CJK KR 등으로 자동 대체)
- **상세 모달 주소**: 카드를 열면 `#item/<id>`가 붙어 링크를 복사해 공유할 수 있습니다.
- **접근성**: 키보드 탭 이동, ESC로 모달 닫기, 스크린리더용 라벨을 넣어 두었습니다.
- **테스트 결과**는 제작 보고에 정리되어 있습니다 (필터·검색·모달·토글·콘솔 오류 0건·금지 개인정보 0건).

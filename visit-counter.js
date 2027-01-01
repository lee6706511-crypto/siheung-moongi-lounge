/* =========================================================
   시흥 뭉이네 라운지 — 방문자 수 (익명 누적 카운터)
   · Abacus(abacus.jasoncameron.dev) 공개 카운터: 무료 · 회원가입 없음
   · /hit/ = 숫자 1 증가    /get/ = 읽기만 (숫자를 올리지 않음)
   · 쿠키 없음 · 개인정보 수집 없음 · Referer 보내지 않음
   · 미리보기(localhost · 127.0.0.1 · file:// · ?nocount=1)에서는 /get/만 호출해 숫자가 오르지 않음
   · 같은 탭(세션)에서는 한 번만 증가 → 새로고침해도 숫자가 부풀지 않음

   사용법
     <script src="visit-counter.js?v=20270101" data-visit-key="home"></script>
     <span data-visit-counter hidden>방문 <span data-visit-count>0</span>회</span>
   ========================================================= */
(function () {
  "use strict";
  var NAMESPACE = "siheung-moongi-lounge";
  var BASE = "https://abacus.jasoncameron.dev";

  try {
    var script = document.currentScript;
    var key = (script && script.getAttribute("data-visit-key")) || "home";
    var box = document.querySelector("[data-visit-counter]");
    if (!box) return;
    var numEl = box.querySelector("[data-visit-count]");

    var host = location.hostname || "";
    var isLocal =
      location.protocol === "file:" ||
      /^(localhost|127\.0\.0\.1|0\.0\.0\.0|\[::1\])$/i.test(host) ||
      /^192\.168\./.test(host) ||
      /^10\./.test(host) ||
      /^172\.(1[6-9]|2\d|3[01])\./.test(host);
    var noCount = /[?&]nocount=1(?:&|$)/.test(location.search);

    var sessionKey = "moongi-visit-" + key;
    var seen = false;
    try { seen = sessionStorage.getItem(sessionKey) === "1"; } catch (e) { /* 저장소 막혀 있으면 매번 신규 방문으로 취급 */ }

    var countThisView = !isLocal && !noCount && !seen;
    var url = BASE + (countThisView ? "/hit/" : "/get/") + NAMESPACE + "/" + encodeURIComponent(key);

    fetch(url, { method: "GET", mode: "cors", credentials: "omit", cache: "no-store", referrerPolicy: "no-referrer" })
      .then(function (res) {
        if (!res.ok) return null;
        return res.json();
      })
      .then(function (data) {
        if (!data || typeof data.value !== "number" || !isFinite(data.value)) return;
        if (countThisView) { try { sessionStorage.setItem(sessionKey, "1"); } catch (e) {} }
        if (numEl) numEl.textContent = data.value.toLocaleString("ko-KR");
        box.hidden = false;
      })
      .catch(function () { /* 카운터 서버에 못 닿아도 페이지는 그대로, 숫자 자리만 조용히 숨김 */ });
  } catch (e) { /* 스크립트 오류가 페이지 동작을 막지 않게 조용히 무시 */ }
})();

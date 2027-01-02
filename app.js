/* =========================================================
   시흥 뭉이네 라운지 — 화면 동작 (2027.01 따뜻한 코랄 리뉴얼)
   · 실시간 검색 · 카테고리 필터 · 전체 콘텐츠 보관함(접힘/펼침)
   · 카드 상세 모달 · 「오늘도 안녕」 패널 · 맛집/미용실/카페 Top7 패널
   · 「광고·입점 문의」 패널 (mailto + 문의 내용 복사)
   · 수익화 슬롯 ON/OFF 토글
   ========================================================= */
(function () {
  "use strict";

  var CFG = window.PPUKKU_CONFIG || {};
  var CATEGORIES = window.PPUKKU_CATEGORIES || [];
  var ITEMS = (window.PPUKKU_DATA && window.PPUKKU_DATA.items) || [];
  var STORAGE_KEY = "ppukku.moneyOn";

  var state = {
    category: "all",
    query: "",
    moneyOn: true,
    archiveOpen: false,
    boardPosts: [],
    inquirySubject: ""
  };

  var els = {};
  var lastFocused = null;
  var toastTimer = null;

  /* 맛집·미용실·카페 Top17 — data.js 의 window.PPUKKU_TOP17
     · 2027.01.01 네이버 플레이스 방문자 리뷰 수 기준 검증 데이터 (예시 업체명 없음)
     · top7[0..6] = 1~7위 카드, more[0..9] = 8~17위 상호·업종만 보여 주는 간단 목록 */
  var TOP17 = window.PPUKKU_TOP17 || {};
  var TOP7 = {};
  ["food", "hair", "cafe"].forEach(function (k) {
    if (TOP17[k]) TOP7[k] = TOP17[k];
  });
  var TOP17_UNIT_FALLBACK = { food: "맛집", hair: "미용실", cafe: "카페" };

  function $(sel, root) {
    return (root || document).querySelector(sel);
  }

  function $$(sel, root) {
    return Array.prototype.slice.call((root || document).querySelectorAll(sel));
  }

  function esc(value) {
    return String(value == null ? "" : value).replace(/[&<>"']/g, function (ch) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[ch];
    });
  }

  function setText(selector, value) {
    if (!value) return;
    $$(selector).forEach(function (el) {
      el.textContent = value;
    });
  }

  function catById(id) {
    for (var i = 0; i < CATEGORIES.length; i++) {
      if (CATEGORIES[i].id === id) return CATEGORIES[i];
    }
    return { id: id, label: id, emoji: "📄" };
  }

  function contactEmail() {
    return String(CFG.contactEmail || (CFG.contact && CFG.contact.email) || "").trim();
  }

  /* ---------------- 설정 반영 ---------------- */
  function applyConfig() {
    var brand = CFG.brand || {};
    var links = CFG.links || {};

    if (brand.name) {
      document.title = brand.name + (brand.tagline ? " — " + brand.tagline : "");
    }

    setText("[data-brand-name]", brand.name);
    setText("[data-brand-tagline]", brand.tagline);
    setText("[data-brand-intro]", brand.intro);

    if (links.youtubeChannel) {
      $$("[data-youtube-channel]").forEach(function (a) {
        a.setAttribute("href", links.youtubeChannel);
      });
    }
    if (links.youtubeMoongiPlaylist) {
      $$("[data-youtube-playlist]").forEach(function (a) {
        a.setAttribute("href", links.youtubeMoongiPlaylist);
      });
    }
    if (links.petTown) {
      $$("[data-pet-town]").forEach(function (a) {
        a.setAttribute("href", links.petTown);
      });
    }

    var contactLabel = (CFG.contact && CFG.contact.label) || "이메일로 문의하기";
    setText("[data-contact-label]", contactLabel);
  }

  /* 오늘 날짜 (히어로 오른쪽 알약) */
  function renderTodayDate() {
    var el = document.getElementById("heroDate");
    if (!el) return;
    try {
      var d = new Date();
      var days = ["일", "월", "화", "수", "목", "금", "토"];
      el.textContent = d.getFullYear() + ". " + (d.getMonth() + 1) + ". " + d.getDate() + ". " + days[d.getDay()] + "요일";
    } catch (e) {
      /* 실패하면 HTML에 적힌 날짜를 그대로 둠 */
    }
  }

  /* ---------------- 시흥시 실시간 날씨 (Open-Meteo · 무료 · 키 없음) ----------------
     실패하거나 느리면 조용히 “🌤 시흥시 날씨” 그대로 두고 페이지 동작에 영향을 주지 않음 */
  var WX_CODE = {
    0: ["☀️", "맑음"],
    1: ["🌤", "대체로 맑음"],
    2: ["⛅", "구름 조금"],
    3: ["☁️", "흐림"],
    45: ["🌫", "안개"],
    48: ["🌫", "안개"],
    51: ["🌦", "약한 이슬비"],
    53: ["🌦", "이슬비"],
    55: ["🌦", "짙은 이슬비"],
    56: ["🌧", "어는 이슬비"],
    57: ["🌧", "어는 이슬비"],
    61: ["🌧", "약한 비"],
    63: ["🌧", "비"],
    65: ["🌧", "강한 비"],
    66: ["🌧", "어는 비"],
    67: ["🌧", "어는 비"],
    71: ["🌨", "약한 눈"],
    73: ["🌨", "눈"],
    75: ["🌨", "많은 눈"],
    77: ["🌨", "눈 날림"],
    80: ["🌦", "약한 소나기"],
    81: ["🌦", "소나기"],
    82: ["⛈", "강한 소나기"],
    85: ["🌨", "소나기 눈"],
    86: ["🌨", "소나기 눈"],
    95: ["⛈", "뇌우"],
    96: ["⛈", "뇌우 · 우박"],
    99: ["⛈", "강한 뇌우"]
  };

  function setWeather(emoji, text, title) {
    $$("[data-wx]").forEach(function (el) {
      var e = $("[data-wx-emoji]", el);
      var t = $("[data-wx-text]", el);
      if (e) e.textContent = emoji;
      if (t) t.textContent = text;
      if (title) el.setAttribute("title", title);
    });
  }

  function loadWeather() {
    if (typeof fetch !== "function") return;
    var url =
      "https://api.open-meteo.com/v1/forecast?latitude=37.38&longitude=126.80&current=temperature_2m,weather_code&timezone=Asia%2FSeoul";

    function attempt(retry) {
      var ctrl = typeof AbortController === "function" ? new AbortController() : null;
      var timer = window.setTimeout(function () {
        if (ctrl) ctrl.abort();
      }, 6000);
      var done = function () {
        window.clearTimeout(timer);
      };
      var retryLater = function () {
        done();
        if (retry < 1) window.setTimeout(function () { attempt(retry + 1); }, 2000);
        else setWeather("🌤", "시흥시 날씨", "시흥시 날씨 — 지금은 불러오지 못했어요");
      };
      fetch(url, { signal: ctrl ? ctrl.signal : undefined, cache: "no-store" })
        .then(function (res) {
          if (!res.ok) throw new Error("weather " + res.status);
          return res.json();
        })
        .then(function (data) {
          var cur = data && data.current;
          if (!cur || typeof cur.temperature_2m !== "number") throw new Error("weather data");
          var code = WX_CODE[cur.weather_code] || ["🌤", "날씨"];
          var temp = Math.round(cur.temperature_2m);
          setWeather(
            code[0],
            "시흥시 " + temp + "°C",
            "시흥시 현재 날씨 · " + code[1] + " · " + temp + "°C (Open-Meteo 실시간)"
          );
          done();
        })
        .catch(retryLater);
    }

    attempt(0);
  }

  /* ---------------- 복사 · 공유 ---------------- */
  function fallbackCopy(text) {
    try {
      var host = (els.panelContent && els.panelContent.closest("dialog[open]") && els.panelContent) || document.body;
      var ta = document.createElement("textarea");
      ta.value = text;
      ta.setAttribute("readonly", "");
      ta.style.position = "fixed";
      ta.style.top = "0";
      ta.style.left = "0";
      ta.style.opacity = "0";
      host.appendChild(ta);
      ta.focus();
      ta.select();
      ta.setSelectionRange(0, ta.value.length);
      var ok = document.execCommand("copy");
      host.removeChild(ta);
      return ok;
    } catch (e) {
      return false;
    }
  }

  function copyText(text, okMsg, failMsg) {
    var ok = function () {
      showToast(okMsg);
    };
    var fail = function () {
      showToast(failMsg || "복사하지 못했어요. 내용을 길게 눌러 직접 복사해 주세요.");
    };
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(ok, function () {
        if (fallbackCopy(text)) ok();
        else fail();
      });
    } else if (fallbackCopy(text)) {
      ok();
    } else {
      fail();
    }
  }

  function sharePage() {
    var url = location.href.split("#")[0];
    var title = document.title || "시흥 뭉이네 라운지";
    if (navigator.share) {
      navigator.share({ title: title, text: "시흥 뭉이네 라운지 — 동네 소식·반려동물 자랑·생활 정보", url: url }).catch(function () {});
      return;
    }
    copyText(url, "페이지 주소를 복사했어요. 카카오톡·문자에 붙여넣어 보내 주세요.", "주소를 복사하지 못했어요. 주소창의 주소를 복사해 주세요.");
  }

  /* ---------------- 검색 · 필터 ---------------- */
  function normalize(text) {
    return String(text || "").toLowerCase().replace(/\s+/g, " ").trim();
  }

  function matchesQuery(item) {
    var q = normalize(state.query);
    if (!q) return true;
    var hay = []
      .concat(item.title || [], item.summary || [], item.badge || "", item.date || "", item.metaShort || "")
      .concat(item.tags || [], item.keywords || [], item.body || [], item.bullets || [])
      .join(" ")
      .toLowerCase();
    return q.split(" ").every(function (token) {
      var t = token.replace(/^#/, "");
      return !t || hay.indexOf(t) !== -1;
    });
  }

  function matchesMoney(item) {
    return state.moneyOn || item.category !== "picks";
  }

  function visibleItems() {
    return ITEMS.filter(function (item) {
      if (!matchesMoney(item)) return false;
      if (state.category !== "all" && item.category !== state.category) return false;
      return matchesQuery(item);
    });
  }

  function renderTabs() {
    if (!els.tabs) return;
    var queryMatched = ITEMS.filter(function (item) {
      return matchesMoney(item) && matchesQuery(item);
    });
    var counts = { all: queryMatched.length };
    queryMatched.forEach(function (item) {
      counts[item.category] = (counts[item.category] || 0) + 1;
    });

    var cats = CATEGORIES.filter(function (c) {
      return c.id !== "picks" || state.moneyOn;
    });

    els.tabs.innerHTML = cats
      .map(function (c) {
        var active = c.id === state.category;
        return (
          '<button class="tab" type="button" role="tab" id="tab-' +
          esc(c.id) +
          '" aria-selected="' +
          active +
          '" aria-controls="cardGrid" data-cat="' +
          esc(c.id) +
          '" tabindex="' +
          (active ? "0" : "-1") +
          '">' +
          '<span class="tab__emoji" aria-hidden="true">' +
          esc(c.emoji) +
          "</span>" +
          esc(c.label) +
          '<span class="tab__count">' +
          (counts[c.id] || 0) +
          "</span></button>"
        );
      })
      .join("");
  }

  function cardHTML(item) {
    var cat = catById(item.category);
    var cover = item.image
      ? '<img src="' +
        esc(item.image) +
        '" alt="' +
        esc(item.imageAlt || item.title) +
        '" width="800" height="600" loading="lazy" decoding="async">'
      : '<span class="cover__emoji" aria-hidden="true">' + esc(item.emoji || cat.emoji) + "</span>";

    return (
      '<article class="a-card" data-id="' +
      esc(item.id) +
      '" data-category="' +
      esc(item.category) +
      '">' +
      '<div class="a-card__cover' +
      (item.image ? "" : " a-card__cover--art " + esc(item.cover || "cover--cream")) +
      '">' +
      cover +
      '<span class="a-card__badge">' +
      esc(item.badge || cat.label) +
      "</span></div>" +
      '<div class="a-card__body">' +
      '<span class="chip chip--' +
      esc(item.category) +
      '">' +
      esc(cat.emoji) +
      " " +
      esc(cat.label) +
      "</span>" +
      '<h3 class="a-card__title">' +
      esc(item.title) +
      "</h3>" +
      '<p class="a-card__summary">' +
      esc(item.summary) +
      "</p>" +
      '<div class="a-card__foot"><span>' +
      esc(item.metaShort || item.date || "") +
      '</span><span class="a-card__more" aria-hidden="true">자세히 보기 →</span></div>' +
      "</div>" +
      '<button class="a-card__hit" type="button" data-open="' +
      esc(item.id) +
      '" aria-label="' +
      esc(item.title) +
      ' 자세히 보기"></button>' +
      "</article>"
    );
  }

  function renderGrid() {
    if (!els.grid) return;
    var items = visibleItems();
    els.grid.innerHTML = items.map(cardHTML).join("");
    els.grid.hidden = items.length === 0;
    if (els.empty) els.empty.hidden = items.length !== 0;
    if (els.petsSpot) els.petsSpot.hidden = state.category !== "pets";

    var q = state.query.trim();
    var cat = catById(state.category);
    var scope = state.category === "all" ? "전체" : cat.label;
    if (els.count) {
      els.count.innerHTML = q
        ? "“" + esc(q) + "” 검색 결과 <strong>" + items.length + "</strong>편 · " + esc(scope)
        : esc(scope) + " <strong>" + items.length + "</strong>편";
    }
    if (els.resetFilter) els.resetFilter.hidden = !(state.category !== "all" || q);
  }

  /* 전체 콘텐츠 보관함 접기/펼치기 */
  function setArchiveOpen(open, scroll) {
    state.archiveOpen = !!open;
    if (els.archiveBody) els.archiveBody.hidden = !open;
    if (els.archiveToggle) {
      els.archiveToggle.setAttribute("aria-expanded", open ? "true" : "false");
      els.archiveToggle.textContent = open ? "접기 ↑" : "전체 보기 →";
    }
    if (open && scroll && els.archive) {
      els.archive.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  }

  function setCategory(id, focusTab) {
    state.category = id;
    renderTabs();
    renderGrid();
    if (focusTab && els.tabs) {
      var btn = $("#tab-" + id, els.tabs);
      if (btn) btn.focus();
    }
  }

  function resetFilters() {
    state.category = "all";
    state.query = "";
    if (els.searchInput) els.searchInput.value = "";
    renderTabs();
    renderGrid();
  }

  function runSearch(scroll) {
    state.query = els.searchInput ? els.searchInput.value : "";
    if (state.query.trim() && !state.archiveOpen) setArchiveOpen(true, false);
    renderTabs();
    renderGrid();
    if (scroll) setArchiveOpen(true, true);
  }

  /* ---------------- 카드 상세 모달 ---------------- */
  function openDetail(id) {
    if (!els.modal || !els.modalContent) return;
    var item = null;
    for (var i = 0; i < ITEMS.length; i++) {
      if (ITEMS[i].id === id) {
        item = ITEMS[i];
        break;
      }
    }
    if (!item) return;

    var cat = catById(item.category);
    var cover = item.image
      ? '<img class="modal__cover" src="' +
        esc(item.image) +
        '" alt="' +
        esc(item.imageAlt || item.title) +
        '" width="800" height="600">'
      : '<div class="modal__cover modal__cover--art ' +
        esc(item.cover || "cover--cream") +
        '" role="img" aria-label="' +
        esc(item.title) +
        '"><span class="cover__emoji" aria-hidden="true">' +
        esc(item.emoji || cat.emoji) +
        "</span></div>";

    var facts = (item.facts || []).length
      ? '<dl class="facts">' +
        item.facts
          .map(function (f) {
            return '<div class="fact"><dt>' + esc(f.k) + "</dt><dd>" + esc(f.v) + "</dd></div>";
          })
          .join("") +
        "</dl>"
      : "";

    var paragraphs = (item.body || [])
      .map(function (p) {
        return '<p class="modal__text">' + esc(p) + "</p>";
      })
      .join("");

    var bullets = (item.bullets || []).length
      ? '<h3 class="modal__subhead">한눈에 보기</h3><ul class="modal__list">' +
        item.bullets
          .map(function (b) {
            return "<li>" + esc(b) + "</li>";
          })
          .join("") +
        "</ul>"
      : "";

    var preview = item.preview && item.preview.src
      ? '<figure class="modal__preview"><a href="' +
        esc(item.preview.href || item.preview.src) +
        '" target="_blank" rel="noopener noreferrer"><img src="' +
        esc(item.preview.src) +
        '" alt="' +
        esc(item.preview.alt || item.title) +
        '" loading="lazy" decoding="async"></a>' +
        (item.preview.caption ? "<figcaption>" + esc(item.preview.caption) + "</figcaption>" : "") +
        "</figure>"
      : "";

    var note = item.note ? '<p class="modal__note">' + esc(item.note) + "</p>" : "";

    var tags = (item.tags || []).length
      ? '<div class="modal__tags">' +
        item.tags
          .map(function (t) {
            return '<span class="tag">#' + esc(t) + "</span>";
          })
          .join("") +
        "</div>"
      : "";

    var links = (item.links || []).filter(function (l) {
      return l && l.url;
    });

    var actions = links.length
      ? '<div class="modal__actions">' +
        links
          .map(function (l, idx) {
            var cls = "btn " + (idx === 0 ? "btn--primary" : "btn--ghost");
            var hit = l.hitKey ? ' data-hit-key="' + esc(l.hitKey) + '"' : "";
            if (l.download) {
              return (
                '<a class="' + cls + '" href="' + esc(l.url) + '" download' + hit + ">" + esc(l.label || "내려받기") + " ⬇</a>"
              );
            }
            return (
              '<a class="' +
              cls +
              '" href="' +
              esc(l.url) +
              '" target="_blank" rel="noopener noreferrer"' +
              hit +
              ">" +
              esc(l.label || "자세히 보기") +
              " ↗</a>"
            );
          })
          .join("") +
        '<button class="btn btn--ghost" type="button" data-copy-link>🔗 카드 링크 복사</button></div>'
      : '<div class="modal__actions"><button class="btn btn--ghost" type="button" data-copy-link>🔗 카드 링크 복사</button></div>' +
        '<p class="modal__hint">이 카드에 연결된 공개 링크는 아직 준비 중이에요.</p>';

    els.modalContent.innerHTML =
      cover +
      '<div class="modal__body">' +
      '<div class="modal__topline"><span class="chip chip--' +
      esc(item.category) +
      '">' +
      esc(cat.emoji) +
      " " +
      esc(cat.label) +
      '</span><span class="modal__date">' +
      esc(item.date || "") +
      (item.metaShort ? " · " + esc(item.metaShort) : "") +
      "</span></div>" +
      '<h2 class="modal__title" id="modalTitle">' +
      esc(item.title) +
      "</h2>" +
      '<p class="modal__lead">' +
      esc(item.summary) +
      "</p>" +
      facts +
      paragraphs +
      bullets +
      note +
      preview +
      tags +
      actions +
      "</div>";

    els.modal.dataset.currentId = item.id;
    setLastFocused();

    if (typeof els.modal.showModal === "function") {
      if (!els.modal.open) els.modal.showModal();
    } else {
      els.modal.setAttribute("open", "");
    }
    document.body.classList.add("modal-open");
    els.modalContent.scrollTop = 0;

    var closeBtn = $(".modal__close", els.modal);
    if (closeBtn) closeBtn.focus({ preventScroll: true });

    try {
      history.replaceState(null, "", "#item/" + encodeURIComponent(item.id));
    } catch (e) {
      /* file:// 등에서 막히면 해시만 건너뜀 */
    }
  }

  function closeDetail() {
    if (!els.modal || !els.modal.open) return;
    if (typeof els.modal.close === "function") {
      els.modal.close();
    } else {
      els.modal.removeAttribute("open");
      onDialogClosed(els.modal);
    }
  }

  function onDialogClosed(dlg) {
    if (dlg === els.modal) {
      if (els.modalContent) els.modalContent.innerHTML = "";
      if (els.modal) delete els.modal.dataset.currentId;
      try {
        if (/^#item\//.test(location.hash || "")) {
          history.replaceState(null, "", location.pathname + location.search);
        }
      } catch (e) {
        /* 무시 */
      }
    }
    if (dlg === els.panelModal) {
      if (els.panelContent) els.panelContent.innerHTML = "";
    }

    var anyOpen = (els.modal && els.modal.open) || (els.panelModal && els.panelModal.open);
    if (!anyOpen) document.body.classList.remove("modal-open");

    if (lastFocused && document.contains(lastFocused)) {
      lastFocused.focus({ preventScroll: true });
    }
  }

  function copyCardLink(itemId) {
    var url = location.href.split("#")[0] + "#item/" + encodeURIComponent(itemId);
    var done = function () {
      showToast("카드 링크를 복사했어요. 공유하고 싶은 곳에 붙여넣기만 하면 돼요.");
    };
    var fail = function () {
      showToast("링크를 자동으로 복사하지 못했어요. 주소창의 주소를 복사해 주세요.");
    };
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(url).then(done).catch(fail);
    } else {
      fail();
    }
  }

  function openFromHash() {
    var m = (location.hash || "").match(/^#item\/(.+)$/);
    if (!m) return;
    var id;
    try {
      id = decodeURIComponent(m[1]);
    } catch (e) {
      return;
    }
    if (ITEMS.some(function (x) { return x.id === id; })) openDetail(id);
  }

  /* ---------------- 패널 모달 (오늘도 안녕 · Top7 · 문의) ---------------- */
  function setLastFocused() {
    var a = document.activeElement;
    if (a && a.closest && a.closest("dialog")) return; /* 이미 모달 안이면 원래 위치를 유지 */
    lastFocused = a;
  }

  function openPanelHTML(html) {
    if (!els.panelModal || !els.panelContent) return;
    setLastFocused();
    els.panelContent.innerHTML = html;
    els.panelContent.scrollTop = 0;

    if (typeof els.panelModal.showModal === "function") {
      if (!els.panelModal.open) els.panelModal.showModal();
    } else {
      els.panelModal.setAttribute("open", "");
    }
    document.body.classList.add("modal-open");

    var closeBtn = $(".modal__close", els.panelModal);
    if (closeBtn) closeBtn.focus({ preventScroll: true });
  }

  function closePanel() {
    if (!els.panelModal || !els.panelModal.open) return;
    if (typeof els.panelModal.close === "function") {
      els.panelModal.close();
    } else {
      els.panelModal.removeAttribute("open");
      onDialogClosed(els.panelModal);
    }
  }

  function renderTodayHi() {
    var tpl = document.getElementById("tpl-todayhi");
    if (!tpl) return;
    openPanelHTML(tpl.innerHTML);
  }

  /* ---------------- 단골 하트 ♥ (Abacus 공개 카운터) ----------------
     · 네임스페이스 siheung-moongi-lounge-like — 방문자 수(siheung-moongi-lounge) 키와 완전히 분리
     · /get/ 로 읽기만 하고, 하트를 누를 때만 /hit/ (한 사람당 1번 · localStorage 기록)
     · 미리보기(localhost · file:// · ?nocount=1)에서는 /hit/ 을 부르지 않아 숫자가 오르지 않음
     · Abacus 에 못 닿으면 숫자만 조용히 감추고, 누른 하트는 이 기기에만 남겨 둠 */
  var LIKE_NS = "siheung-moongi-lounge-like";
  var LIKE_BASE = "https://abacus.jasoncameron.dev";
  var likeHost = location.hostname || "";
  var likeIsLocal =
    location.protocol === "file:" ||
    /^(localhost|127\.0\.0\.1|0\.0\.0\.0|\[::1\])$/i.test(likeHost) ||
    /^192\.168\./.test(likeHost) ||
    /^10\./.test(likeHost) ||
    /^172\.(1[6-9]|2\d|3[01])\./.test(likeHost);
  var likeNoCount = /[?&]nocount=1(?:&|$)/.test(location.search);
  var likeCanCount = !likeIsLocal && !likeNoCount;
  var likeStore = {};
  var likeQueue = [];
  var likePumping = false;

  function likeUrl(kind, key) {
    return LIKE_BASE + "/" + kind + "/" + LIKE_NS + "/" + encodeURIComponent(key);
  }

  function likeVotedFlag(key) {
    try { return localStorage.getItem("moongi-like-" + key) === "1"; } catch (e) { return false; }
  }

  function likeSetVotedFlag(key) {
    try { localStorage.setItem("moongi-like-" + key, "1"); } catch (e) { /* 저장소가 막혀 있으면 이번 화면에서만 */ }
  }

  function likeEntry(key) {
    if (!likeStore[key]) {
      likeStore[key] = { count: null, voted: likeVotedFlag(key), loaded: false, busy: false, failed: false };
    }
    return likeStore[key];
  }

  function likeEnqueue(key) {
    var st = likeEntry(key);
    if (st.loaded || st.busy) return;
    st.busy = true;
    likeQueue.push(key);
    likePump();
  }

  function likePump() {
    if (likePumping) return;
    var key = likeQueue.shift();
    if (!key) return;
    likePumping = true;
    var st = likeEntry(key);
    fetch(likeUrl("get", key), { method: "GET", mode: "cors", credentials: "omit", cache: "no-store", referrerPolicy: "no-referrer" })
      .then(function (res) {
        if (res.status === 404) return { value: 0 }; /* 아직 아무도 안 누른 가게 = 0 */
        if (!res.ok) throw new Error("like get " + res.status);
        return res.json();
      })
      .then(function (data) {
        if (data && typeof data.value === "number" && isFinite(data.value)) st.count = data.value;
        st.failed = false;
      })
      .catch(function () {
        st.failed = true;
      })
      .then(function () {
        st.loaded = true;
        st.busy = false;
        likePumping = false;
        likePaint(key);
        likePump();
      });
  }

  function likePaint(key) {
    var st = likeEntry(key);
    $$('[data-like-key="' + key + '"]').forEach(function (btn) {
      btn.classList.toggle("is-on", !!st.voted);
      btn.setAttribute("aria-pressed", st.voted ? "true" : "false");
      var num = $("[data-like-count]", btn);
      if (num) {
        if (st.count == null) {
          num.hidden = true;
        } else {
          num.hidden = false;
          num.textContent = st.count.toLocaleString("ko-KR");
        }
      }
    });
  }

  function shopNameByKey(key) {
    var f = findShop(key);
    return f && f.shop ? f.shop.name : "";
  }

  function likeVote(key) {
    var st = likeEntry(key);
    var name = shopNameByKey(key) || "단골";
    if (st.voted) {
      showToast("이미 하트를 눌렀어요. 한 사람당 한 번이에요 ♥");
      return;
    }
    st.voted = true;
    likeSetVotedFlag(key);
    if (!likeCanCount) {
      st.count = (st.count || 0) + 1;
      likePaint(key);
      showToast(name + " 하트 ♥ — 미리보기 중이라 실제 숫자에는 반영하지 않았어요.");
      return;
    }
    likePaint(key);
    fetch(likeUrl("hit", key), { method: "GET", mode: "cors", credentials: "omit", cache: "no-store", referrerPolicy: "no-referrer", keepalive: true })
      .then(function (res) {
        if (!res.ok) throw new Error("like hit " + res.status);
        return res.json();
      })
      .then(function (data) {
        if (data && typeof data.value === "number" && isFinite(data.value)) st.count = data.value;
        st.failed = false;
        likePaint(key);
        showToast(name + " 하트 ♥ 꾹! 고마워요.");
      })
      .catch(function () {
        st.failed = true;
        st.count = (st.count || 0) + 1; /* 서버에 못 닿으면 이 기기에서만 보이는 하트로 마무리 */
        likePaint(key);
        showToast("하트를 눌렀어요! 지금은 세는 서버에 못 닿아 이 기기에만 남겨 두었어요.");
      });
  }

  /* ---------------- Top17 데이터 도우미 ---------------- */
  function top17Group(key) {
    return TOP17[key] || null;
  }

  function findShop(key) {
    var groups = ["food", "hair", "cafe"];
    for (var g = 0; g < groups.length; g++) {
      var grp = TOP17[groups[g]];
      if (!grp) continue;
      var all = (grp.top7 || []).concat(grp.more || []);
      for (var i = 0; i < all.length; i++) {
        if (all[i].key === key) return { group: grp, key: groups[g], shop: all[i] };
      }
    }
    return null;
  }

  function fmtReviews(n) {
    return typeof n === "number" && isFinite(n) ? n.toLocaleString("ko-KR") : "";
  }

  function partnerPill(s) {
    if (!s || !s.partner) return "";
    return '<span class="t7-partner">제휴 · 혜택' + (s.couponBadge ? " · " + esc(s.couponBadge) : "") + "</span>";
  }

  /* ---------------- 메인 화면 Top3 (맛집/미용실 카드 안) ---------------- */
  function renderTop3(groupKey) {
    var g = TOP17[groupKey];
    var ol = document.getElementById(groupKey + "Top3");
    if (!g || !ol) return;
    var shops = (g.top7 || []).slice(0, 3);
    ol.innerHTML = shops
      .map(function (s) {
        var star = typeof s.rating === "number" ? '<span class="t3-star">★' + s.rating + "</span>" : "";
        return (
          '<li class="rank-row t3-row' +
          (s.partner ? " is-partner" : "") +
          '">' +
          '<span class="t3-thumb">' +
          '<img src="' +
          esc(s.photo) +
          '" alt="' +
          esc(s.name) +
          " " +
          esc(s.category) +
          ' 사진" width="640" height="400" loading="lazy" decoding="async">' +
          '<span class="t3-rank r' +
          s.rank +
          '">' +
          s.rank +
          "</span>" +
          "</span>" +
          '<div class="rank-body">' +
          '<div class="rank-name"><span class="t3-name">' +
          esc(s.name) +
          "</span></div>" +
          '<div class="rank-meta t3-meta">' +
          '<span class="t3-cat">' +
          esc(s.category) +
          "</span>" +
          '<span class="t3-rev">리뷰 ' +
          fmtReviews(s.reviews) +
          "</span>" +
          star +
          "</div>" +
          (s.partner ? '<div class="t3-partner-row" title="제휴 · 혜택 업체">' + partnerPill(s) + "</div>" : "") +
          "</div>" +
          '<button class="like-btn like-btn--sm" type="button" data-like-key="' +
          esc(s.key) +
          '" aria-pressed="false" aria-label="' +
          esc(s.name) +
          ' 단골 하트 누르기" title="단골 하트 ♥">' +
          '<span class="like-heart" aria-hidden="true">♥</span><span class="like-count" data-like-count hidden>0</span>' +
          "</button>" +
          '<button class="edit-btn" type="button" data-shop-edit="' +
          esc(s.key) +
          '" aria-label="' +
          esc(s.name) +
          ' 사장님 정보 수정 · 대표 사진 등록 문의" title="사장님이세요? 정보 수정 · 사진 등록">✎</button>' +
          "</li>"
        );
      })
      .join("");

    shops.forEach(function (s) {
      likeEnqueue(s.key);
      likePaint(s.key);
    });
  }

  /* ---------------- Top7 패널 (1~7위 카드 + 8~17위 상호·업종 목록) ---------------- */
  function renderTop7(key) {
    var g = TOP17[key];
    if (!g) return;
    var unit = g.unit || TOP17_UNIT_FALLBACK[key] || "맛집";

    var top = (g.top7 || [])
      .map(function (s) {
        var star = typeof s.rating === "number" ? '<span class="t7-stat t7-stat--star">★ ' + s.rating + "</span>" : "";
        var hoursText = s.hours ? s.hours : "영업시간 전화 확인";
        var maps = "";
        if (s.kakaoMap) {
          maps +=
            '<a class="t7-map t7-map--kakao" href="' +
            esc(s.kakaoMap) +
            '" target="_blank" rel="noopener noreferrer">카카오맵 길찾기 ↗</a>';
        }
        if (s.naverMap) {
          maps +=
            '<a class="t7-map t7-map--naver" href="' +
            esc(s.naverMap) +
            '" target="_blank" rel="noopener noreferrer">네이버 지도 ↗</a>';
        }
        var phone = s.phone
          ? '<span class="t7-line">☎ <a href="tel:' +
            esc(String(s.phone).replace(/[^0-9+]/g, "")) +
            '">' +
            esc(s.phone) +
            "</a></span>"
          : "";
        return (
          '<li class="t7-card' +
          (s.partner ? " is-partner" : "") +
          '">' +
          '<span class="t7-card__photo">' +
          '<img src="' +
          esc(s.photo) +
          '" alt="' +
          esc(s.name) +
          " " +
          esc(s.category) +
          ' 사진" width="640" height="400" loading="lazy" decoding="async">' +
          '<span class="t7-card__rank r' +
          s.rank +
          '">' +
          s.rank +
          "위</span>" +
          partnerPill(s) +
          "</span>" +
          '<div class="t7-card__body">' +
          '<div class="t7-card__title"><h3>' +
          esc(s.name) +
          '</h3><span class="t7-card__cat">' +
          esc(s.category) +
          "</span></div>" +
          '<div class="t7-card__stats">' +
          '<span class="t7-stat t7-stat--town">' +
          esc(s.neighborhood) +
          "</span>" +
          '<span class="t7-stat t7-stat--rev">리뷰 ' +
          fmtReviews(s.reviews) +
          "</span>" +
          star +
          "</div>" +
          '<div class="t7-card__lines">' +
          '<span class="t7-line">🕒 ' + esc(hoursText) + "</span>" +
          phone +
          "</div>" +
          '<div class="t7-card__actions">' +
          maps +
          '<button class="like-btn" type="button" data-like-key="' +
          esc(s.key) +
          '" aria-pressed="false" aria-label="' +
          esc(s.name) +
          ' 단골 하트 누르기"><span class="like-heart" aria-hidden="true">♥</span><span class="t7-like-label">단골</span><span class="like-count" data-like-count hidden>0</span></button>' +
          "</div>" +
          '<button class="t7-edit" type="button" data-shop-edit="' +
          esc(s.key) +
          '">✎ 사장님 정보 수정 · 사진 등록</button>' +
          "</div>" +
          "</li>"
        );
      })
      .join("");

    var more = (g.more || [])
      .map(function (s) {
        var map = s.naverMap
          ? '<a class="t7-more__map" href="' +
            esc(s.naverMap) +
            '" target="_blank" rel="noopener noreferrer" aria-label="' +
            esc(s.name) +
            ' 네이버 지도로 보기" title="네이버 지도로 보기">📍</a>'
          : "";
        return (
          '<li class="t7-more__row' +
          (s.partner ? " is-partner" : "") +
          '">' +
          '<span class="t7-more__rank">' +
          s.rank +
          "</span>" +
          '<span class="t7-more__name">' +
          esc(s.name) +
          "</span>" +
          partnerPill(s) +
          '<span class="t7-more__cat">' +
          esc(s.category) +
          "</span>" +
          map +
          "</li>"
        );
      })
      .join("");

    var html =
      '<div class="panel panel--top7 panel--' +
      esc(key) +
      '">' +
      '<div class="panel__head">' +
      '<span class="panel__badge">장현·능곡 생활권 · 2027.01.01 기준</span>' +
      '<h2 id="panelTitle">' +
      esc(g.title) +
      "</h2>" +
      "<p>" +
      esc(g.subtitle) +
      " — 사진·영업시간·전화는 공개 정보를 참고해 정리했어요.</p>" +
      "</div>" +
      '<section class="t7-sec" aria-label="1~7위 자세히 보기">' +
      '<h3 class="t7-sec__head"><b>1~7위</b> 사진·정보 자세히 보기</h3>' +
      '<ol class="t7-cards">' +
      top +
      "</ol>" +
      "</section>" +
      '<section class="t7-sec" aria-label="8~17위 상호와 업종">' +
      '<h3 class="t7-sec__head"><b>8~17위</b> 상호·업종만 더 보기 · 10곳</h3>' +
      '<ol class="t7-more">' +
      more +
      "</ol>" +
      '<button class="t7-owner-bar" type="button" data-owner-edit="' +
      esc(key) +
      '">🏪 여기 내 가게가 있나요? 사장님 정보 수정 · 대표 사진 등록 문의 →</button>' +
      "</section>" +
      '<p class="panel__note">사진은 공개 지도 등록 이미지 참고용이며, 사장님 요청 시 대표 사진으로 즉시 교체·내림 처리됩니다.</p>' +
      /* 2027-01-02 사용자 요청으로 ‘입점·광고 문의하기’ 버튼 숨김 */
      '<div class="panel__actions">' +
      '<button class="btn btn--ghost" type="button" data-panel-close>닫기</button>' +
      "</div>" +
      "</div>";

    openPanelHTML(html);
    (g.top7 || []).forEach(function (s) {
      likeEnqueue(s.key);
      likePaint(s.key);
    });
  }

  /* 사장님 「내 가게 정보 수정 / 사진 등록」 → 광고·입점 문의 창을 그 가게 정보로 미리 채움 */
  function ownerPreset(kind, shopKey) {
    var found = shopKey ? findShop(shopKey) : null;
    var group = found ? found.group : top17Group(kind);
    var unit = group && group.unit ? group.unit : TOP17_UNIT_FALLBACK[kind] || "맛집";
    var subject = "정보 수정 / 대표 사진 등록 문의";
    if (found && found.shop) {
      var s = found.shop;
      return {
        type: unit,
        shop: s.name,
        town: s.neighborhood,
        subject: subject,
        context:
          "「" + s.name + "」 사장님 정보 수정 · 대표 사진 등록 문의로 미리 채워 두었어요. 필요한 부분만 고쳐서 보내 주세요.",
        message:
          "안녕하세요, 「" + s.name + "」 사장님입니다.\n" + subject + "드립니다.\n· 수정할 내용: \n· 등록할 대표 사진: "
      };
    }
    return {
      type: unit,
      subject: subject,
      context: "사장님이세요? 가게 이름·동네를 적고 " + subject + "를 보내 주시면 확인 후 바로 고쳐 드려요.",
      message: subject + "드립니다.\n· 수정할 내용: \n· 등록할 대표 사진: "
    };
  }

  function renderInquiry(preset) {
    var tpl = document.getElementById("tpl-inquiry");
    if (!tpl) return;
    openPanelHTML(tpl.innerHTML);

    var p = typeof preset === "string" ? { type: preset } : preset || {};
    state.inquirySubject = p.subject || "";

    /* 제목·배지: 문의 종류(사장님 정보 수정 등)에 맞춰 바꿔 표시 */
    var titleEl = $("[data-inquiry-title]", els.panelContent || document);
    var badgeEl = $("[data-inquiry-badge]", els.panelContent || document);
    if (p.subject) {
      if (titleEl) titleEl.textContent = p.subject;
      if (badgeEl) badgeEl.textContent = "사장님 문의";
    }

    if (p.type) {
      var sel = document.getElementById("inqType");
      if (sel) {
        for (var i = 0; i < sel.options.length; i++) {
          if (sel.options[i].value === p.type) {
            sel.selectedIndex = i;
            break;
          }
        }
      }
    }
    var shopEl = document.getElementById("inqShop");
    if (shopEl && p.shop) shopEl.value = p.shop;
    var townEl = document.getElementById("inqTown");
    if (townEl && p.town) townEl.value = p.town;
    var msgEl = document.getElementById("inqMessage");
    if (msgEl && p.message) msgEl.value = p.message;
    var ctxEl = $("[data-inquiry-context]", els.panelContent || document);
    if (ctxEl && p.context) {
      ctxEl.textContent = p.context;
      ctxEl.hidden = false;
    }

    var email = contactEmail();
    $$("[data-contact-email]", els.panelContent || document).forEach(function (el) {
      el.textContent = email || "이메일 주소 준비 중";
    });
    var link = $("[data-contact-email-link]", els.panelContent || document);
    if (link && email) link.setAttribute("href", "mailto:" + email);

    var kakao = String(CFG.kakaoOpenChat || "").trim();
    var kakaoBtn = $("[data-kakao-link]", els.panelContent || document);
    if (kakaoBtn && /^https?:\/\//i.test(kakao)) {
      kakaoBtn.hidden = false;
      kakaoBtn.setAttribute("href", kakao);
    }
  }

  function inquiryValues() {
    function v(id) {
      var el = document.getElementById(id);
      return el ? String(el.value || "").trim() : "";
    }
    return {
      shop: v("inqShop"),
      type: v("inqType") || "기타",
      town: v("inqTown"),
      contact: v("inqContact"),
      message: v("inqMessage")
    };
  }

  function inquirySubjectText(d) {
    return state.inquirySubject
      ? state.inquirySubject + " — " + (d.shop || d.type)
      : "문의 — " + (d.shop || d.type + " 문의");
  }

  function inquiryText(d) {
    return [
      "[시흥 뭉이네 라운지] " + inquirySubjectText(d),
      "· 가게 이름: " + (d.shop || "(적지 않음)"),
      "· 업종: " + (d.type || "(적지 않음)"),
      "· 동네: " + (d.town || "(적지 않음)"),
      "· 연락처/이메일: " + (d.contact || "(적지 않음)"),
      "· 문의 내용:",
      d.message || "(적지 않음)"
    ].join("\n");
  }

  function sendInquiryMail() {
    var email = contactEmail();
    if (!email) {
      showToast("문의 이메일 주소를 준비 중이에요. 잠시 뒤 다시 시도해 주세요.");
      return;
    }
    var d = inquiryValues();
    var subject = "[시흥 뭉이네 라운지] " + inquirySubjectText(d);
    var href =
      "mailto:" + email + "?subject=" + encodeURIComponent(subject) + "&body=" + encodeURIComponent(inquiryText(d));
    showToast("메일 앱이 열리면 그대로 보내 주세요. 안 열리면 ‘문의 내용 복사하기’를 눌러 주세요.");
    window.location.href = href;
  }

  function copyInquiry() {
    var text = inquiryText(inquiryValues());
    copyText(
      text,
      "문의 내용을 복사했어요. 카카오톡·문자에 붙여넣어 보내 주세요.",
      "자동으로 복사하지 못했어요. 입력한 내용을 길게 눌러 직접 복사해 주세요."
    );
  }

  /* ---------------- 우리동네 자유게시판 ----------------
     · 기본값: 이 기기(localStorage)에만 저장 — 이웃과 함께 보는 서버는 아직 없음(숨기지 않고 안내 문구로 표시)
     · config.js 에 boardSupabaseUrl / boardSupabaseAnonKey 를 넣으면 그때부터 서버(Supabase REST)에 저장 */
  var BOARD_KEY = "ppukku.board.v1";
  var TOPIC_CLASS = { "자유": "free", "맛집추천": "food", "미용실후기": "hair", "정보": "info" };

  function boardCfg() {
    var b = CFG.board || {};
    return {
      url: String(CFG.boardSupabaseUrl || b.supabaseUrl || "").replace(/\/+$/, ""),
      key: String(CFG.boardSupabaseAnonKey || b.supabaseAnonKey || ""),
      table: String(CFG.boardTable || b.table || "lounge_posts")
    };
  }

  function boardOnline() {
    var c = boardCfg();
    return !!(c.url && c.key);
  }

  function loadLocalPosts() {
    try {
      var raw = window.localStorage.getItem(BOARD_KEY);
      var arr = raw ? JSON.parse(raw) : [];
      return Array.isArray(arr) ? arr : [];
    } catch (e) {
      return [];
    }
  }

  function saveLocalPosts(list) {
    try {
      window.localStorage.setItem(BOARD_KEY, JSON.stringify(list.slice(0, 30)));
    } catch (e) {
      /* 저장소를 못 쓰면 이번 화면에만 보임 */
    }
  }

  function remoteHeaders() {
    var c = boardCfg();
    return { apikey: c.key, Authorization: "Bearer " + c.key, "Content-Type": "application/json" };
  }

  function remoteList() {
    var c = boardCfg();
    return fetch(
      c.url +
        "/rest/v1/" +
        encodeURIComponent(c.table) +
        "?select=id,topic,nick,body,created_at&order=created_at.desc&limit=30",
      { headers: remoteHeaders(), cache: "no-store" }
    )
      .then(function (res) {
        if (!res.ok) throw new Error("board load " + res.status);
        return res.json();
      })
      .then(function (rows) {
        return (rows || []).map(function (r) {
          return {
            id: String(r.id),
            topic: r.topic || "자유",
            nick: r.nick || "이웃",
            body: r.body || "",
            ts: Date.parse(r.created_at) || Date.now(),
            remote: true
          };
        });
      });
  }

  function remoteAdd(post) {
    var c = boardCfg();
    var headers = remoteHeaders();
    headers.Prefer = "return=representation";
    return fetch(c.url + "/rest/v1/" + encodeURIComponent(c.table), {
      method: "POST",
      headers: headers,
      body: JSON.stringify({ topic: post.topic, nick: post.nick, body: post.body })
    }).then(function (res) {
      if (!res.ok) throw new Error("board save " + res.status);
      return res.json();
    });
  }

  function pad2(n) {
    return (n < 10 ? "0" : "") + n;
  }

  function fmtTime(ts) {
    var d = new Date(ts || Date.now());
    return d.getFullYear() + ". " + (d.getMonth() + 1) + ". " + d.getDate() + ". " + pad2(d.getHours()) + ":" + pad2(d.getMinutes());
  }

  function boardCardHTML(p) {
    var cls = TOPIC_CLASS[p.topic] || "free";
    return (
      '<article class="bcard" data-post-id="' +
      esc(p.id) +
      '">' +
      '<div class="bcard__top">' +
      '<span class="bcard__topic bcard__topic--' +
      cls +
      '">' +
      esc(p.topic) +
      "</span>" +
      '<strong class="bcard__nick">' +
      esc(p.nick) +
      "</strong>" +
      '<span class="bcard__time">' +
      esc(fmtTime(p.ts)) +
      "</span>" +
      (p.remote ? "" : '<span class="bcard__local">이 기기에 저장</span>') +
      "</div>" +
      '<p class="bcard__body">' +
      esc(p.body) +
      "</p>" +
      '<div class="bcard__actions">' +
      '<button class="bcard__btn" type="button" data-board-share="' +
      esc(p.id) +
      '">🔗 공유·복사</button>' +
      (p.remote
        ? ""
        : '<button class="bcard__btn bcard__btn--del" type="button" data-board-del="' + esc(p.id) + '">삭제</button>') +
      "</div>" +
      "</article>"
    );
  }

  function renderBoard(posts) {
    if (posts) state.boardPosts = posts;
    var list = state.boardPosts || [];
    if (els.boardList) els.boardList.innerHTML = list.map(boardCardHTML).join("");
    if (els.boardEmpty) els.boardEmpty.hidden = list.length > 0;
    if (els.boardCountLabel) {
      els.boardCountLabel.textContent = (boardOnline() ? "우리동네 게시판 글 " : "이 기기에 저장된 글 ") + list.length + "개";
    }
  }

  function updateBoardCount() {
    if (!els.bCount) return;
    var len = els.bBody ? els.bBody.value.length : 0;
    els.bCount.textContent = len + " / 500";
  }

  function boardText(p) {
    return (
      "[시흥 뭉이네 라운지 · 우리동네 자유게시판]\n" +
      "[" +
      p.topic +
      "] " +
      p.nick +
      " · " +
      fmtTime(p.ts) +
      "\n" +
      p.body +
      "\n" +
      location.href.split("#")[0] +
      "#board"
    );
  }

  function shareBoardPost(id) {
    var list = state.boardPosts || [];
    var post = null;
    for (var i = 0; i < list.length; i++) {
      if (String(list[i].id) === String(id)) {
        post = list[i];
        break;
      }
    }
    if (!post) return;
    var text = boardText(post);
    if (navigator.share) {
      navigator.share({ title: "시흥 뭉이네 라운지 · 우리동네 자유게시판", text: text }).catch(function () {});
      return;
    }
    copyText(text, "글을 복사했어요. 카카오톡·문자에 붙여넣어 보내 주세요.", "글을 복사하지 못했어요. 내용을 길게 눌러 직접 복사해 주세요.");
  }

  function deleteBoardPost(id) {
    var list = loadLocalPosts().filter(function (p) {
      return String(p.id) !== String(id);
    });
    saveLocalPosts(list);
    renderBoard(list);
    showToast("글을 삭제했어요.");
  }

  function clearBoardForm() {
    if (els.bBody) els.bBody.value = "";
    updateBoardCount();
  }

  function submitBoard(e) {
    if (e) e.preventDefault();
    var nick = String((els.bNick && els.bNick.value) || "").trim() || "익명 이웃";
    var topic = String((els.bTopic && els.bTopic.value) || "자유");
    var body = String((els.bBody && els.bBody.value) || "").trim();
    if (!body) {
      showToast("내용을 한 줄 이상 적어 주세요.");
      if (els.bBody) els.bBody.focus();
      return;
    }
    var post = { id: "p" + Date.now(), topic: topic, nick: nick, body: body, ts: Date.now() };

    if (boardOnline()) {
      remoteAdd(post)
        .then(function () {
          return remoteList();
        })
        .then(function (rows) {
          renderBoard(rows);
          clearBoardForm();
          showToast("우리동네 게시판에 글을 올렸어요.");
        })
        .catch(function () {
          addLocalPost(post);
          showToast("게시판 서버에 연결하지 못해 이 기기에만 저장했어요.");
        });
      return;
    }
    addLocalPost(post);
    showToast("글이 이 기기에 저장됐어요. ‘공유·복사’로 이웃에게 보내 보세요.");
  }

  function addLocalPost(post) {
    var list = loadLocalPosts();
    list.unshift(post);
    saveLocalPosts(list);
    renderBoard(list);
    clearBoardForm();
  }

  function focusBoard() {
    if (els.board && els.board.scrollIntoView) els.board.scrollIntoView({ behavior: "smooth", block: "start" });
    if (els.bBody) {
      window.setTimeout(function () {
        try {
          els.bBody.focus({ preventScroll: true });
        } catch (e) {
          els.bBody.focus();
        }
      }, 280);
    }
  }

  function initBoard() {
    els.board = document.getElementById("board");
    els.boardForm = document.getElementById("boardForm");
    els.bNick = document.getElementById("bNick");
    els.bTopic = document.getElementById("bTopic");
    els.bBody = document.getElementById("bBody");
    els.bCount = document.getElementById("bCount");
    els.boardList = document.getElementById("boardList");
    els.boardEmpty = document.getElementById("boardEmpty");
    els.boardCountLabel = document.getElementById("boardCountLabel");
    els.boardNote = document.getElementById("boardNote");
    els.boardClear = document.getElementById("boardClear");

    if (els.bBody) els.bBody.addEventListener("input", updateBoardCount);
    if (els.boardForm) els.boardForm.addEventListener("submit", submitBoard);
    if (els.boardClear) {
      els.boardClear.addEventListener("click", function () {
        clearBoardForm();
        if (els.bBody) els.bBody.focus();
      });
    }

    if (boardOnline()) {
      if (els.boardNote) {
        els.boardNote.classList.add("is-online");
        els.boardNote.innerHTML = "🌐 이웃들과 함께 보는 게시판이에요 · 글은 게시판 서버에 저장됩니다";
      }
      remoteList()
        .then(function (rows) {
          renderBoard(rows);
        })
        .catch(function () {
          if (els.boardNote) {
            els.boardNote.classList.remove("is-online");
            els.boardNote.innerHTML =
              "⚠️ 현재 작성 글은 <b>이 기기에만 임시 저장</b>됩니다 · 게시판 서버에 연결하지 못했어요";
          }
          renderBoard(loadLocalPosts());
        });
    } else {
      renderBoard(loadLocalPosts());
    }
    updateBoardCount();
  }

  /* ---------------- 토스트 · 수익화 자리 ---------------- */
  function showToast(message) {
    if (!els.toast) return;
    els.toast.textContent = message;
    els.toast.classList.add("is-visible");
    window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(function () {
      els.toast.classList.remove("is-visible");
    }, 3400);
  }

  function loadMoneyPref() {
    try {
      var v = window.localStorage.getItem(STORAGE_KEY);
      if (v === "0") return false;
      if (v === "1") return true;
    } catch (e) {
      /* 저장소를 못 쓰면 기본값 사용 */
    }
    return !CFG.ads || CFG.ads.defaultOn !== false;
  }

  function applyMoneyState(persist) {
    var on = state.moneyOn;
    document.body.classList.toggle("money-off", !on);
    document.body.classList.toggle("money-on", on);

    $$("[data-ad-wrap]").forEach(function (el) {
      el.hidden = !on;
    });
    if (els.moneyGrid) els.moneyGrid.hidden = !on;
    if (els.moneyOffNote) els.moneyOffNote.hidden = on;
    if (els.moneyToggle) els.moneyToggle.checked = on;
    if (els.moneyToggleLabel) {
      els.moneyToggleLabel.textContent = on ? "광고·수익화 슬롯 ON" : "광고·수익화 슬롯 OFF";
    }
    if (!on && state.category === "picks") state.category = "all";
    if (persist) {
      try {
        window.localStorage.setItem(STORAGE_KEY, on ? "1" : "0");
      } catch (e) {
        /* 무시 */
      }
    }
    renderTabs();
    renderGrid();
  }

  function renderAffiliateList() {
    if (!els.affiliateList) return;
    var picks = ITEMS.filter(function (it) {
      return it.category === "picks";
    });
    els.affiliateList.innerHTML = picks
      .map(function (it) {
        var url = (it.links || []).filter(function (l) { return l && l.url; })[0];
        var shortTitle = String(it.title || "").split("—")[0].trim();
        var inner =
          '<span class="affiliate-row__icon" aria-hidden="true">' +
          esc(it.emoji || "🛍") +
          "</span>" +
          '<span class="affiliate-row__text"><span class="affiliate-row__title">' +
          esc(shortTitle) +
          '</span><span class="affiliate-row__sub">' +
          esc(it.metaShort || "") +
          "</span></span>" +
          '<span class="affiliate-row__pill">' +
          (url ? "보러 가기 ↗" : "링크 준비 중") +
          "</span>";
        if (url) {
          return (
            '<a class="affiliate-row" href="' +
            esc(url) +
            '" target="_blank" rel="noopener noreferrer">' +
            inner +
            "</a>"
          );
        }
        return (
          '<button class="affiliate-row" type="button" data-open="' + esc(it.id) + '">' + inner + "</button>"
        );
      })
      .join("");
  }

  function handlePlaceholder(kind) {
    var links = CFG.links || {};
    if (kind === "support" && links.supportUrl) {
      window.open(links.supportUrl, "_blank", "noopener");
      return;
    }
    if (kind === "store" && links.storeUrl) {
      window.open(links.storeUrl, "_blank", "noopener");
      return;
    }
    showToast(
      kind === "support"
        ? "후원 링크를 준비 중이에요. config.js의 links.supportUrl에 후원 페이지 주소를 넣으면 바로 연결돼요."
        : "스토어 링크를 준비 중이에요. config.js의 links.storeUrl에 판매 페이지 주소를 넣으면 바로 연결돼요."
    );
  }

  /* ---------------- 이벤트 연결 ---------------- */
  function bindEvents() {
    if (els.searchInput) {
      els.searchInput.addEventListener("input", function () {
        runSearch(false);
      });
    }

    if (els.searchForm) {
      els.searchForm.addEventListener("submit", function (e) {
        e.preventDefault();
        runSearch(true);
      });
    }

    if (els.archiveToggle) {
      els.archiveToggle.addEventListener("click", function () {
        setArchiveOpen(!state.archiveOpen, false);
      });
    }

    if (els.resetFilter) els.resetFilter.addEventListener("click", resetFilters);
    if (els.emptyReset) els.emptyReset.addEventListener("click", resetFilters);

    if (els.moneyToggle) {
      els.moneyToggle.addEventListener("change", function () {
        state.moneyOn = els.moneyToggle.checked;
        applyMoneyState(true);
        showToast(
          state.moneyOn
            ? "광고·수익화 슬롯을 켰어요."
            : "광고·수익화 슬롯을 껐어요. 방문자에게는 광고·제휴·후원 자리가 보이지 않아요."
        );
      });
    }

    if (els.tabs) {
      els.tabs.addEventListener("keydown", function (e) {
        if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
        var tabs = $$(".tab", els.tabs);
        var idx = tabs.indexOf(document.activeElement);
        if (idx === -1) return;
        e.preventDefault();
        var next = tabs[(idx + (e.key === "ArrowRight" ? 1 : -1) + tabs.length) % tabs.length];
        setCategory(next.dataset.cat, true);
      });
    }

    if (els.modal) {
      els.modal.addEventListener("click", function (e) {
        if (e.target === els.modal) closeDetail();
      });
      els.modal.addEventListener("close", function () {
        onDialogClosed(els.modal);
      });
    }

    if (els.panelModal) {
      els.panelModal.addEventListener("click", function (e) {
        if (e.target === els.panelModal) closePanel();
      });
      els.panelModal.addEventListener("close", function () {
        onDialogClosed(els.panelModal);
      });
    }

    document.addEventListener("click", function (e) {
      if (!e.target || !e.target.closest) return;

      /* 닫기 버튼 (어느 모달이든) */
      var closeBtn = e.target.closest("[data-modal-close]");
      if (closeBtn) {
        var dlg = closeBtn.closest("dialog");
        if (dlg === els.panelModal) closePanel();
        else closeDetail();
        return;
      }

      if (e.target.closest("[data-panel-close]")) {
        closePanel();
        return;
      }

      var copyBtn = e.target.closest("[data-copy-link]");
      if (copyBtn && els.modal && els.modal.dataset.currentId) {
        copyCardLink(els.modal.dataset.currentId);
        return;
      }

      var openEl = e.target.closest("[data-open]");
      if (openEl) {
        e.preventDefault();
        openDetail(openEl.dataset.open);
        return;
      }

      if (e.target.closest("[data-todayhi]")) {
        renderTodayHi();
        return;
      }

      var top7El = e.target.closest("[data-top7]");
      if (top7El) {
        renderTop7(top7El.dataset.top7);
        return;
      }

      /* 단골 하트 ♥ */
      var likeBtn = e.target.closest("[data-like-key]");
      if (likeBtn) {
        e.preventDefault();
        likeVote(likeBtn.getAttribute("data-like-key"));
        return;
      }

      /* 사장님 정보 수정 / 사진 등록 → 문의 창 미리 채우기 */
      var shopEditEl = e.target.closest("[data-shop-edit]");
      if (shopEditEl) {
        e.preventDefault();
        renderInquiry(ownerPreset("", shopEditEl.getAttribute("data-shop-edit")));
        return;
      }
      var ownerEl = e.target.closest("[data-owner-edit]");
      if (ownerEl) {
        e.preventDefault();
        renderInquiry(ownerPreset(ownerEl.getAttribute("data-owner-edit"), ""));
        return;
      }

      var inquiryEl = e.target.closest("[data-inquiry]");
      if (inquiryEl) {
        renderInquiry(inquiryEl.dataset.type || "");
        return;
      }

      if (e.target.closest("[data-inquiry-mail]")) {
        sendInquiryMail();
        return;
      }

      if (e.target.closest("[data-inquiry-copy]")) {
        copyInquiry();
        return;
      }

      var phEl = e.target.closest("[data-placeholder]");
      if (phEl) {
        handlePlaceholder(phEl.dataset.placeholder);
        return;
      }

      if (e.target.closest("[data-archive-open]")) {
        setArchiveOpen(true, true);
        return;
      }

      if (e.target.closest("[data-share-page]")) {
        sharePage();
        return;
      }

      if (e.target.closest("[data-board-focus]")) {
        focusBoard();
        return;
      }

      var boardShareEl = e.target.closest("[data-board-share]");
      if (boardShareEl) {
        shareBoardPost(boardShareEl.dataset.boardShare);
        return;
      }

      var boardDelEl = e.target.closest("[data-board-del]");
      if (boardDelEl) {
        deleteBoardPost(boardDelEl.dataset.boardDel);
        return;
      }

      var catLink = e.target.closest("[data-cat-link]");
      if (catLink) {
        var cid = catLink.dataset.catLink;
        if (CATEGORIES.some(function (c) { return c.id === cid; })) {
          if (cid === "picks" && !state.moneyOn) {
            state.moneyOn = true;
            applyMoneyState(true);
          }
          setCategory(cid, false);
          setArchiveOpen(true, true);
        }
        return;
      }

      var tabBtn = e.target.closest(".tab");
      if (tabBtn && els.tabs && els.tabs.contains(tabBtn)) {
        setCategory(tabBtn.dataset.cat, false);
      }
    });

    window.addEventListener("hashchange", openFromHash);
  }

  /* ---------------- 시작 ---------------- */
  function init() {
    applyConfig();
    renderTodayDate();

    els.tabs = document.getElementById("categoryTabs");
    els.grid = document.getElementById("cardGrid");
    els.count = document.getElementById("resultCount");
    els.empty = document.getElementById("emptyState");
    els.resetFilter = document.getElementById("resetFilter");
    els.emptyReset = document.getElementById("emptyReset");
    els.petsSpot = document.getElementById("petsSpotlight");
    els.searchInput = document.getElementById("searchInput");
    els.searchForm = document.getElementById("searchForm");
    els.archive = document.getElementById("archive");
    els.archiveBody = document.getElementById("archiveBody");
    els.archiveToggle = document.getElementById("archiveToggle");
    els.modal = document.getElementById("detailModal");
    els.modalContent = document.getElementById("modalContent");
    els.panelModal = document.getElementById("panelModal");
    els.panelContent = document.getElementById("panelContent");
    els.toast = document.getElementById("toast");
    els.moneyToggle = document.getElementById("moneyToggle");
    els.moneyToggleLabel = document.getElementById("moneyToggleLabel");
    els.moneyOffNote = document.getElementById("moneyOffNote");
    els.moneyGrid = document.getElementById("moneyGrid");
    els.affiliateList = document.getElementById("affiliateList");

    if (!els.tabs || !els.grid) return;

    state.moneyOn = loadMoneyPref();

    renderAffiliateList();
    renderTop3("food");
    renderTop3("hair");
    renderTop3("cafe");
    bindEvents();
    setArchiveOpen(false, false);
    applyMoneyState(false);
    initBoard();
    loadWeather();
    openFromHash();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();

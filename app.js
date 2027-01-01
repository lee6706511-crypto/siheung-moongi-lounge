/* =========================================================
   시흥 뭉이네 라운지 — 화면 동작 (필터 · 검색 · 상세 모달 · 수익화 슬롯 토글)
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
    moneyOn: true
  };

  var els = {};
  var lastFocused = null;
  var toastTimer = null;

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

  /* ---------------- 설정 반영 ---------------- */
  function applyConfig() {
    var brand = CFG.brand || {};
    var links = CFG.links || {};

    if (brand.name) {
      document.title = brand.name + (brand.tagline ? " — " + brand.tagline : "");
    }

    var parts = String(brand.name || "").trim().split(/\s+/);
    var last = parts.length > 1 ? parts.pop() : "";
    var first = parts.join(" ");

    setText("[data-brand-name]", brand.name);
    setText("[data-brand-tagline]", brand.tagline);
    setText("[data-brand-intro]", brand.intro);
    setText("[data-brand-issue]", brand.issue);
    setText("[data-brand-first]", first);
    if (last) setText("[data-brand-last]", last);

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

    var contactLabel = (CFG.contact && CFG.contact.label) || "이메일 문의 준비 중";
    setText("[data-contact-label]", contactLabel);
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
      ? '<img class="card__img" src="' +
        esc(item.image) +
        '" alt="' +
        esc(item.imageAlt || item.title) +
        '" width="800" height="600">'
      : '<span class="cover__emoji" aria-hidden="true">' + esc(item.emoji || cat.emoji) + "</span>";

    return (
      '<article class="card" data-id="' +
      esc(item.id) +
      '" data-category="' +
      esc(item.category) +
      '">' +
      '<div class="card__cover' +
      (item.image ? "" : " card__cover--art " + esc(item.cover || "cover--cream")) +
      '">' +
      cover +
      '<span class="card__badge">' +
      esc(item.badge || cat.label) +
      "</span></div>" +
      '<div class="card__body">' +
      '<span class="chip chip--' +
      esc(item.category) +
      '">' +
      esc(cat.emoji) +
      " " +
      esc(cat.label) +
      "</span>" +
      '<h3 class="card__title">' +
      esc(item.title) +
      "</h3>" +
      '<p class="card__summary">' +
      esc(item.summary) +
      "</p>" +
      '<div class="card__foot"><span>' +
      esc(item.metaShort || item.date || "") +
      '</span><span class="card__more" aria-hidden="true">자세히 보기 →</span></div>' +
      "</div>" +
      '<button class="card__open" type="button" data-open="' +
      esc(item.id) +
      '" aria-label="' +
      esc(item.title) +
      ' 자세히 보기"><span>자세히 보기</span></button>' +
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
        ? "<strong>“" + esc(q) + "”</strong> 검색 결과 <strong>" + items.length + "</strong>편 · " + esc(scope)
        : esc(scope) + " <strong>" + items.length + "</strong>편";
    }
    if (els.resetFilter) els.resetFilter.hidden = !(state.category !== "all" || q);

    $$(".card", els.grid).forEach(function (card, i) {
      card.style.animationDelay = Math.min(i, 8) * 26 + "ms";
    });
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

  /* ---------------- 상세 모달 ---------------- */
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
                '<a class="' + cls + '" href="' + esc(l.url) + '" download' + hit + ">" +
                esc(l.label || "내려받기") +
                " ⬇</a>"
              );
            }
            return (
              '<a class="' + cls + '" href="' + esc(l.url) + '" target="_blank" rel="noopener noreferrer"' + hit + ">" +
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
    lastFocused = document.activeElement;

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
      onModalClosed();
    }
  }

  function onModalClosed() {
    document.body.classList.remove("modal-open");
    if (els.modalContent) els.modalContent.innerHTML = "";
    if (els.modal) delete els.modal.dataset.currentId;
    try {
      history.replaceState(null, "", location.pathname + location.search);
    } catch (e) {
      /* 무시 */
    }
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

  /* ---------------- 토스트 · 수익화 자리 ---------------- */
  function showToast(message) {
    if (!els.toast) return;
    els.toast.textContent = message;
    els.toast.classList.add("is-visible");
    window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(function () {
      els.toast.classList.remove("is-visible");
    }, 2800);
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
          '<button class="affiliate-row" type="button" data-open="' +
          esc(it.id) +
          '">' +
          inner +
          "</button>"
        );
      })
      .join("");
  }

  function handleInquiry() {
    var email = ((CFG.contact && CFG.contact.email) || "").trim();
    if (email) {
      window.location.href =
        "mailto:" + email + "?subject=" + encodeURIComponent("[시흥 뭉이네 라운지] 협찬·제휴 문의");
    } else {
      showToast(
        "문의 이메일 주소를 준비 중이에요. config.js의 contact.email에 주소를 넣으면 이 버튼이 메일 문의로 연결돼요."
      );
    }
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
        state.query = els.searchInput.value;
        renderTabs();
        renderGrid();
      });
    }

    if (els.heroSearchForm) {
      els.heroSearchForm.addEventListener("submit", function (e) {
        e.preventDefault();
        state.query = els.searchInput ? els.searchInput.value : "";
        renderTabs();
        renderGrid();
        var feed = document.getElementById("feed");
        if (feed) feed.scrollIntoView({ behavior: "smooth", block: "start" });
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
      els.modal.addEventListener("close", onModalClosed);
    }

    document.addEventListener("click", function (e) {
      if (!e.target || !e.target.closest) return;

      var closeBtn = e.target.closest("[data-modal-close]");
      if (closeBtn) {
        closeDetail();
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

      var inquiryEl = e.target.closest("[data-inquiry]");
      if (inquiryEl) {
        handleInquiry();
        return;
      }

      var phEl = e.target.closest("[data-placeholder]");
      if (phEl) {
        handlePlaceholder(phEl.dataset.placeholder);
        return;
      }

      var tabLink = e.target.closest("[data-tab-link]");
      if (tabLink) {
        var cid = tabLink.dataset.tabLink;
        if (CATEGORIES.some(function (c) { return c.id === cid; })) {
          if (cid === "picks" && !state.moneyOn) state.moneyOn = true;
          state.category = cid;
          renderTabs();
          renderGrid();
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

    els.tabs = document.getElementById("categoryTabs");
    els.grid = document.getElementById("cardGrid");
    els.count = document.getElementById("resultCount");
    els.empty = document.getElementById("emptyState");
    els.resetFilter = document.getElementById("resetFilter");
    els.emptyReset = document.getElementById("emptyReset");
    els.petsSpot = document.getElementById("petsSpotlight");
    els.searchInput = document.getElementById("searchInput");
    els.heroSearchForm = document.getElementById("heroSearchForm");
    els.modal = document.getElementById("detailModal");
    els.modalContent = document.getElementById("modalContent");
    els.toast = document.getElementById("toast");
    els.moneyToggle = document.getElementById("moneyToggle");
    els.moneyToggleLabel = document.getElementById("moneyToggleLabel");
    els.moneyOffNote = document.getElementById("moneyOffNote");
    els.moneyGrid = document.getElementById("moneyGrid");
    els.affiliateList = document.getElementById("affiliateList");

    if (!els.tabs || !els.grid) return;

    state.moneyOn = loadMoneyPref();

    renderAffiliateList();
    bindEvents();
    applyMoneyState(false);
    openFromHash();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();

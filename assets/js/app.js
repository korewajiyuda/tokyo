(function () {
  const DATA = window.TOKYO_TRIP_DATA;

  const state = {
    tab: "itinerary",
    plan: "A",
    day: "ALL",
    day2Option: "A",
    personMult: 1,
    checks: JSON.parse(localStorage.getItem("tokyo_2027_checks_v1") || "{}"),
    customChecks: JSON.parse(localStorage.getItem("tokyo_2027_custom_checks_v1") || "[]")
  };

  // Load saved theme or OS preference
  const savedTheme = localStorage.getItem("tokyo_2027_theme");
  const prefersDark = window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches;
  const initialTheme = savedTheme || (prefersDark ? "dark" : "light");
  document.documentElement.setAttribute("data-theme", initialTheme);

  // Parse URL hash (#plan=B&day=2&tab=budget) for KakaoTalk deep-link sharing
  function applyHashState() {
    const hash = window.location.hash.replace(/^#/, "");
    if (!hash) return;
    const params = new URLSearchParams(hash);
    if (params.get("plan") === "A" || params.get("plan") === "B") state.plan = params.get("plan");
    if (params.get("day")) state.day = params.get("day") === "ALL" ? "ALL" : Number(params.get("day")) || "ALL";
    if (params.get("opt") === "A" || params.get("opt") === "B") state.day2Option = params.get("opt");
    const t = params.get("tab");
    if (["itinerary", "compare", "checklist", "budget", "tips"].includes(t)) state.tab = t;
  }

  function syncHash() {
    const params = new URLSearchParams();
    params.set("tab", state.tab);
    params.set("plan", state.plan);
    if (state.day !== "ALL") params.set("day", String(state.day));
    if (state.plan === "B" && state.day2Option === "B") params.set("opt", "B");
    history.replaceState(null, "", "#" + params.toString());
  }

  window.showToast = function (msg) {
    const el = document.getElementById("toast");
    el.textContent = msg;
    el.classList.remove("hidden");
    clearTimeout(window._toastTimer);
    window._toastTimer = setTimeout(() => el.classList.add("hidden"), 2200);
  };

  window.copyText = function (txt, msg) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(txt).then(() => window.showToast(msg || "복사되었습니다!"));
    } else {
      const ta = document.createElement("textarea");
      ta.value = txt;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand("copy");
      document.body.removeChild(ta);
      window.showToast(msg || "복사되었습니다!");
    }
  };

  window.shareCurrentView = function () {
    syncHash();
    const url = window.location.href;
    const label = `${DATA.plans[state.plan].name}${state.day !== "ALL" ? " · Day " + state.day : ""}`;
    if (navigator.share) {
      navigator.share({ title: `도쿄 4박 5일 (${label})`, url }).catch(() => {});
    } else {
      window.copyText(url, `현재 화면 링크 복사됨! (${label})`);
    }
  };

  window.toggleTheme = function () {
    const cur = document.documentElement.getAttribute("data-theme");
    const next = cur === "dark" ? "light" : "dark";
    document.documentElement.setAttribute("data-theme", next);
    localStorage.setItem("tokyo_2027_theme", next);
    updateThemeBtn();
  };

  function updateThemeBtn() {
    const btn = document.getElementById("themeBtn");
    if (!btn) return;
    const cur = document.documentElement.getAttribute("data-theme");
    btn.textContent = cur === "dark" ? "☀️ 라이트" : "🌙 다크";
  }

  window.toggleBookingPanel = function () {
    const panel = document.getElementById("bookingPanel");
    const btn = document.getElementById("toggleBookingBtn");
    const hidden = panel.classList.toggle("hidden");
    btn.textContent = hidden ? "✈️ 예약 정보 펼치기 ▼" : "✈️ 예약 정보 접기 ▲";
  };

  window.switchMainTab = function (tabId) {
    state.tab = tabId;
    ["itinerary", "compare", "checklist", "budget", "tips"].forEach((id) => {
      document.getElementById("tab-" + id).classList.toggle("hidden", id !== tabId);
    });
    document.querySelectorAll(".tab-btn").forEach((btn) => {
      btn.classList.toggle("active", btn.dataset.tab === tabId);
    });
    syncHash();
  };

  window.selectPlan = function (p) {
    state.plan = p;
    document.getElementById("btnPlanA").classList.toggle("active", p === "A");
    document.getElementById("btnPlanB").classList.toggle("active", p === "B");

    const planObj = DATA.plans[p];
    document.getElementById("planBanner").innerHTML = `
      <div>💡 <b>${planObj.name}:</b> ${planObj.summary}</div>
      <div style="margin-top:4px;color:var(--text-muted);font-weight:600;">📌 ${planObj.dedup}</div>
    `;
    syncHash();
    window.renderItinerary();
  };

  window.selectDay = function (d) {
    state.day = d;
    document.querySelectorAll(".day-pill").forEach((btn) => {
      btn.classList.toggle("active", String(btn.dataset.day) === String(d));
    });
    syncHash();
    window.renderItinerary();
  };

  window.setDay2Option = function (opt) {
    state.day2Option = opt;
    syncHash();
    window.renderItinerary();
  };

  function catBadge(cat) {
    if (cat === "food") return `<span class="cat-tag cat-food">🍽️ 식사·카페</span>`;
    if (cat === "spot") return `<span class="cat-tag cat-spot">🎢 관광·쇼핑</span>`;
    return `<span class="cat-tag cat-move">🚇 이동·숙소</span>`;
  }

  function escapeAttr(s) {
    return String(s).replace(/'/g, "\\'").replace(/"/g, "&quot;");
  }

  window.renderItinerary = function () {
    const container = document.getElementById("itineraryContainer");
    const cat = document.getElementById("catFilter").value;
    const q = document.getElementById("searchInput").value.trim().toLowerCase();
    const planObj = DATA.plans[state.plan];

    let html = "";
    planObj.days.forEach((dObj) => {
      if (state.day !== "ALL" && Number(state.day) !== dObj.day) return;

      const rawItems = dObj.hasOptionToggle
        ? state.day2Option === "A"
          ? dObj.itemsA
          : dObj.itemsB
        : dObj.items;

      const filtered = rawItems.filter((it) => {
        if (cat !== "ALL" && it.cat !== cat) return false;
        if (!q) return true;
        const hay = [it.time, it.place, it.sub || "", it.route || "", it.tip || "", it.map || ""]
          .join(" ")
          .toLowerCase();
        return hay.includes(q);
      });

      if (filtered.length === 0) return;

      let optCompareHtml = "";
      if (dObj.hasOptionToggle) {
        optCompareHtml = `
          <div style="margin-top:10px;display:flex;flex-wrap:wrap;gap:6px;">
            <button onclick="setDay2Option('A')" class="btn ${state.day2Option === "A" ? "btn-primary" : ""}">
              🏆 메인: 옵션 A (오전 츠지한·하브스 + 15시 After 3 야경)
            </button>
            <button onclick="setDay2Option('B')" class="btn ${state.day2Option === "B" ? "btn-primary" : ""}">
              🔁 서브: 옵션 B (오전 오픈런 프로즌 DPA + 저녁 빈쵸)
            </button>
          </div>
          <div class="table-wrap" style="margin-top:10px;">
            <table class="data-table" style="background:var(--surface);border-radius:8px;overflow:hidden;">
              <thead>
                <tr><th>Day 2 옵션 비교</th><th>옵션 A — 15시 입장 (After 3)</th><th>옵션 B — 오전 오픈런 후 15:30 퇴장</th></tr>
              </thead>
              <tbody>
                ${DATA.day2OptionCompare
                  .map((r) => `<tr><td><b>${r.item}</b></td><td>${r.optA}</td><td>${r.optB}</td></tr>`)
                  .join("")}
              </tbody>
            </table>
          </div>
        `;
      }

      html += `
        <article class="card day-card">
          <div class="day-header">
            <div class="day-header-top">
              <div style="display:flex;flex-wrap:wrap;align-items:center;gap:8px;">
                <span class="pill pill-primary">Day ${dObj.day} · ${dObj.date}</span>
                <h3 class="day-title">${dObj.title}</h3>
              </div>
              <span class="pill">${dObj.badge}</span>
            </div>
            ${dObj.note ? `<div class="warn-text" style="margin-top:6px;font-size:12.5px;">📌 ${dObj.note}</div>` : ""}
            ${optCompareHtml}
          </div>

          <div>
            ${filtered
              .map(
                (it) => `
              <div class="timeline-item">
                <div class="time-col">
                  <span class="time-badge">${it.time}</span>
                  ${catBadge(it.cat)}
                </div>
                <div class="item-body">
                  <div class="item-head">
                    <div class="item-place">${it.place}</div>
                    ${
                      it.map
                        ? `<div style="display:flex;gap:5px;flex-shrink:0;">
                            <button onclick="copyText('${escapeAttr(it.map)}', '검색어 복사: ${escapeAttr(it.map)}')" class="btn btn-sm">복사 📋</button>
                            <a href="https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(it.map)}" target="_blank" rel="noopener" class="btn btn-sm btn-primary" style="text-decoration:none;">구글맵 ↗</a>
                          </div>`
                        : ""
                    }
                  </div>
                  ${it.route ? `<div class="item-route">🚇 ${it.route}</div>` : ""}
                  ${it.tip ? `<div class="item-tip">💡 ${it.tip}</div>` : ""}
                  ${it.sub ? `<div class="item-sub">🔁 <b>대안 / Sub:</b> ${it.sub}</div>` : ""}
                </div>
              </div>
            `
              )
              .join("")}
          </div>
        </article>
      `;
    });

    container.innerHTML =
      html ||
      `<div class="card card-pad" style="text-align:center;color:var(--text-muted);margin-top:16px;">조건에 맞는 일정이 없습니다. 필터나 검색어를 초기화해 주세요.</div>`;
  };

  window.toggleCheck = function (id) {
    state.checks[id] = !state.checks[id];
    localStorage.setItem("tokyo_2027_checks_v1", JSON.stringify(state.checks));
    renderChecklist();
  };

  window.addCustomCheck = function () {
    const inp = document.getElementById("customCheckInput");
    const val = inp.value.trim();
    if (!val) return;
    const id = "custom_" + Date.now();
    state.customChecks.push({ id, text: val });
    localStorage.setItem("tokyo_2027_custom_checks_v1", JSON.stringify(state.customChecks));
    inp.value = "";
    renderChecklist();
    window.showToast("체크 항목이 추가되었습니다!");
  };

  window.deleteCustomCheck = function (id, ev) {
    ev.preventDefault();
    ev.stopPropagation();
    state.customChecks = state.customChecks.filter((c) => c.id !== id);
    delete state.checks[id];
    localStorage.setItem("tokyo_2027_custom_checks_v1", JSON.stringify(state.customChecks));
    localStorage.setItem("tokyo_2027_checks_v1", JSON.stringify(state.checks));
    renderChecklist();
  };

  window.resetChecklist = function () {
    state.checks = {};
    localStorage.removeItem("tokyo_2027_checks_v1");
    renderChecklist();
    window.showToast("체크 상태가 초기화되었습니다.");
  };

  function renderChecklist() {
    const renderList = (arr, targetId, removable) => {
      document.getElementById(targetId).innerHTML = arr
        .map((item) => {
          const done = !!state.checks[item.id];
          return `
            <label class="check-item ${done ? "done" : ""}">
              <input type="checkbox" ${done ? "checked" : ""} onchange="toggleCheck('${item.id}')" />
              <span style="flex:1;">${item.text}</span>
              ${
                removable
                  ? `<button onclick="deleteCustomCheck('${item.id}', event)" class="btn btn-sm" title="삭제">✕</button>`
                  : ""
              }
            </label>
          `;
        })
        .join("");
    };

    renderList(DATA.prebookChecks, "preBookList", false);
    renderList([...DATA.packingChecks, ...state.customChecks], "packingList", false);

    if (state.customChecks.length > 0) {
      renderList(DATA.packingChecks, "packingList", false);
      document.getElementById("customCheckList").innerHTML = state.customChecks
        .map((item) => {
          const done = !!state.checks[item.id];
          return `
            <label class="check-item ${done ? "done" : ""}">
              <input type="checkbox" ${done ? "checked" : ""} onchange="toggleCheck('${item.id}')" />
              <span style="flex:1;">${item.text}</span>
              <button onclick="deleteCustomCheck('${item.id}', event)" class="btn btn-sm">삭제</button>
            </label>
          `;
        })
        .join("");
    } else {
      document.getElementById("customCheckList").innerHTML = "";
    }

    const allItems = [...DATA.prebookChecks, ...DATA.packingChecks, ...state.customChecks];
    const doneCount = allItems.filter((i) => state.checks[i.id]).length;
    const total = allItems.length;
    const pct = total ? Math.round((doneCount / total) * 100) : 0;

    document.getElementById("checkProgressText").textContent = `${doneCount} / ${total} 완료 (${pct}%)`;
    document.getElementById("checkProgressBar").style.width = pct + "%";
    document.getElementById("navCheckBadge").textContent = `${doneCount}/${total}`;
  }

  window.setPersonMode = function (mult) {
    state.personMult = mult;
    document.getElementById("btnPer1").classList.toggle("btn-primary", mult === 1);
    document.getElementById("btnPer4").classList.toggle("btn-primary", mult === 4);
    window.renderBudget();
  };

  function fmtWon(yen, fx100) {
    const won = Math.round((yen * (fx100 / 100)) / 1000) * 1000;
    return (won / 10000).toFixed(1) + "만 원";
  }

  window.renderBudget = function () {
    const fx = Number(document.getElementById("fxSlider").value);
    document.getElementById("fxReadout").textContent = `100엔 = ${fx}원`;
    const m = state.personMult;
    const pLabel = m === 1 ? "1인 기준" : "4인 총합";

    const hotelKRW = m === 1 ? 422127 : 1688508;
    const sumPlan = (arr) =>
      arr.reduce((acc, r) => ({ min: acc.min + r.min * m, max: acc.max + r.max * m }), { min: 0, max: 0 });
    const totA = sumPlan(DATA.budgets.A);
    const totB = sumPlan(DATA.budgets.B);

    const grandMinA = hotelKRW + Math.round(totA.min * (fx / 100));
    const grandMaxA = hotelKRW + Math.round(totA.max * (fx / 100));
    const grandMinB = hotelKRW + Math.round(totB.min * (fx / 100));
    const grandMaxB = hotelKRW + Math.round(totB.max * (fx / 100));

    document.getElementById("budgetSummaryCards").innerHTML = `
      <div class="info-box">
        <div style="color:var(--text-muted);font-size:12px;">🏨 확정 숙박비 (${pLabel} · 결제완료)</div>
        <div class="mono" style="font-size:18px;font-weight:800;margin:4px 0;">${hotelKRW.toLocaleString()}원</div>
        <div style="color:var(--text-muted);font-size:12px;">몬토레 2박(114.2만) + 히즈 2박(54.7만)</div>
      </div>
      <div class="info-box">
        <div style="color:var(--text-muted);font-size:12px;">🅰️ 1안 현지 경비 (${pLabel})</div>
        <div class="mono" style="font-size:18px;font-weight:800;margin:4px 0;">¥${totA.min.toLocaleString()} ~ ¥${totA.max.toLocaleString()}</div>
        <div style="font-weight:700;font-size:12.5px;">약 ${fmtWon(totA.min, fx)} ~ ${fmtWon(totA.max, fx)}</div>
        <div style="color:var(--text-muted);font-size:11.5px;margin-top:2px;">숙박 합산 시: ${(grandMinA / 10000).toFixed(1)}~${(grandMaxA / 10000).toFixed(1)}만 원</div>
      </div>
      <div class="info-box">
        <div style="color:var(--text-muted);font-size:12px;">🅱️ 2안 현지 경비 (${pLabel})</div>
        <div class="mono" style="font-size:18px;font-weight:800;margin:4px 0;">¥${totB.min.toLocaleString()} ~ ¥${totB.max.toLocaleString()}</div>
        <div style="font-weight:700;font-size:12.5px;">약 ${fmtWon(totB.min, fx)} ~ ${fmtWon(totB.max, fx)}</div>
        <div style="color:var(--text-muted);font-size:11.5px;margin-top:2px;">숙박 합산 시: ${(grandMinB / 10000).toFixed(1)}~${(grandMaxB / 10000).toFixed(1)}만 원</div>
      </div>
    `;

    const buildTable = (title, rows, tot) => `
      <div class="card card-pad">
        <h3 style="margin:0 0 10px;font-size:15px;font-weight:800;">${title} (${pLabel})</h3>
        <div class="table-wrap">
          <table class="data-table">
            <thead>
              <tr><th>구분</th><th>세부 내역</th><th class="text-right">엔화</th><th class="text-right">원화(약)</th></tr>
            </thead>
            <tbody>
              ${rows
                .map((r) => {
                  const rMin = r.min * m;
                  const rMax = r.max * m;
                  const yenStr =
                    rMin === rMax ? `¥${rMin.toLocaleString()}` : `¥${rMin.toLocaleString()}~${rMax.toLocaleString()}`;
                  const wonStr = rMin === rMax ? fmtWon(rMin, fx) : `${fmtWon(rMin, fx)}~${fmtWon(rMax, fx)}`;
                  return `<tr>
                    <td style="white-space:nowrap;font-weight:700;">${r.label}</td>
                    <td style="color:var(--text-muted);">${r.desc}</td>
                    <td class="mono text-right" style="white-space:nowrap;">${yenStr}</td>
                    <td class="mono text-right" style="white-space:nowrap;">${wonStr}</td>
                  </tr>`;
                })
                .join("")}
              <tr class="total-row">
                <td colspan="2">현지 소계 (개인 가챠·쇼핑 ¥${(10000 * m).toLocaleString()}~ 별도)</td>
                <td class="mono text-right">¥${tot.min.toLocaleString()}~${tot.max.toLocaleString()}</td>
                <td class="mono text-right">${fmtWon(tot.min, fx)}~${fmtWon(tot.max, fx)}</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    `;

    document.getElementById("budgetDetailTables").innerHTML =
      buildTable("🅰️ 1안 현지 경비 내역", DATA.budgets.A, totA) +
      buildTable("🅱️ 2안 현지 경비 내역", DATA.budgets.B, totB);
  };

  function renderTransitTable() {
    const tbody = document.getElementById("transitPassBody");
    if (!tbody) return;
    tbody.innerHTML = DATA.transitPasses
      .map(
        (p) => `
      <tr>
        <td style="font-weight:700;">${p.name}</td>
        <td class="mono">${p.price}</td>
        <td>${p.usage}</td>
        <td style="font-weight:800;white-space:nowrap;">${p.verdict}</td>
      </tr>
    `
      )
      .join("");
  }

  window.renderMapBookmarks = function () {
    const q = document.getElementById("mapSearchInput").value.trim().toLowerCase();
    const list = DATA.mapQueries.filter(
      (m) => !q || m.kr.toLowerCase().includes(q) || m.jp.toLowerCase().includes(q) || m.tag.toLowerCase().includes(q)
    );
    document.getElementById("mapBookmarksGrid").innerHTML = list
      .map(
        (m) => `
      <div class="info-box" style="display:flex;flex-direction:column;justify-content:space-between;gap:8px;">
        <div>
          <div style="display:flex;align-items:center;justify-content:space-between;gap:6px;">
            <span style="font-weight:800;font-size:13px;">${m.kr}</span>
            <span class="pill" style="font-size:11px;padding:1px 7px;">${m.tag}</span>
          </div>
          <div class="mono" style="margin-top:4px;color:var(--text-muted);font-size:12px;user-select:all;">${m.jp}</div>
        </div>
        <div style="display:flex;gap:6px;">
          <button onclick="copyText('${escapeAttr(m.jp)}', '복사됨: ${escapeAttr(m.jp)}')" class="btn btn-sm" style="flex:1;">검색어 복사 📋</button>
          <a href="https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(m.jp)}" target="_blank" rel="noopener" class="btn btn-sm btn-primary" style="flex:1;text-decoration:none;">구글맵 열기 ↗</a>
        </div>
      </div>
    `
      )
      .join("");
  };

  // Register offline Service Worker for GitHub Pages HTTPS
  if ("serviceWorker" in navigator && (location.protocol === "https:" || location.hostname === "localhost")) {
    window.addEventListener("load", () => {
      navigator.serviceWorker.register("./sw.js").catch(() => {});
    });
  }

  // Boot App
  applyHashState();
  updateThemeBtn();
  document.getElementById("finalWarnText").textContent = DATA.meta.finalCheckWarning;
  renderTransitTable();
  window.selectPlan(state.plan);
  window.selectDay(state.day);
  window.switchMainTab(state.tab);
  renderChecklist();
  window.renderBudget();
  window.renderMapBookmarks();
})();

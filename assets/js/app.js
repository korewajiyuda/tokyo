(function () {
  const DATA = window.TOKYO_TRIP_DATA;

  const state = {
    tab: "schedule",
    plan: "A",
    day: 1, // Show Day 1 cleanly by default (or "ALL")
    day2Option: "A",
    personMult: 1,
    resOpen: false,
    checks: JSON.parse(localStorage.getItem("tokyo_2027_checks_v1") || "{}")
  };

  const savedTheme = localStorage.getItem("tokyo_2027_theme") || "light";
  document.documentElement.setAttribute("data-theme", savedTheme);

  function loadHash() {
    const h = window.location.hash.replace(/^#/, "");
    if (!h) return;
    const p = new URLSearchParams(h);
    if (p.get("plan") === "A" || p.get("plan") === "B") state.plan = p.get("plan");
    if (p.get("day")) state.day = p.get("day") === "ALL" ? "ALL" : Number(p.get("day")) || 1;
    if (p.get("opt") === "A" || p.get("opt") === "B") state.day2Option = p.get("opt");
    if (["schedule", "compare", "info", "check"].includes(p.get("tab"))) state.tab = p.get("tab");
  }

  function saveHash() {
    const p = new URLSearchParams();
    p.set("plan", state.plan);
    p.set("day", String(state.day));
    if (state.tab !== "schedule") p.set("tab", state.tab);
    if (state.plan === "B" && state.day2Option === "B") p.set("opt", "B");
    history.replaceState(null, "", "#" + p.toString());
  }

  window.toast = function (msg) {
    const el = document.getElementById("toast");
    el.textContent = msg;
    el.classList.remove("hidden");
    clearTimeout(window._tt);
    window._tt = setTimeout(() => el.classList.add("hidden"), 2000);
  };

  window.copyTxt = function (txt, label, ev) {
    if (ev) ev.stopPropagation();
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(txt).then(() => window.toast(label || "복사 완료!"));
    }
  };

  window.shareLink = function () {
    saveHash();
    const url = window.location.href;
    const title = `도쿄 4박 5일 (${state.plan === "A" ? "1안" : "2안"})`;
    if (navigator.share) {
      navigator.share({ title, url }).catch(() => {});
    } else {
      window.copyTxt(url, "현재 일정 링크가 복사되었습니다!");
    }
  };

  window.toggleTheme = function () {
    const next = document.documentElement.getAttribute("data-theme") === "dark" ? "light" : "dark";
    document.documentElement.setAttribute("data-theme", next);
    localStorage.setItem("tokyo_2027_theme", next);
    document.getElementById("themeBtn").textContent = next === "dark" ? "☀️" : "🌙";
  };

  window.toggleResDetail = function () {
    state.resOpen = !state.resOpen;
    document.getElementById("resDetail").classList.toggle("hidden", !state.resOpen);
    document.getElementById("resChevron").textContent = state.resOpen ? "접기 ▲" : "자세히 ▼";
  };

  window.setTab = function (tab) {
    state.tab = tab;
    ["schedule", "compare", "info", "check"].forEach((t) => {
      document.getElementById("view-" + t).classList.toggle("hidden", t !== tab);
    });
    document.querySelectorAll(".nav-tab").forEach((b) => {
      b.classList.toggle("active", b.dataset.tab === tab);
    });
    saveHash();
  };

  window.setPlan = function (plan) {
    state.plan = plan;
    document.getElementById("segA").classList.toggle("active", plan === "A");
    document.getElementById("segB").classList.toggle("active", plan === "B");
    saveHash();
    renderSchedule();
  };

  window.setDay = function (day) {
    state.day = day;
    saveHash();
    renderSchedule();
  };

  window.setDay2Opt = function (opt) {
    state.day2Option = opt;
    saveHash();
    renderSchedule();
  };

  function renderTimetable(planObj) {
    const tt = planObj.timetable;
    const rows = [
      { key: "am", label: "오전" },
      { key: "lunch", label: "점심" },
      { key: "pm", label: "오후" },
      { key: "dinner", label: "저녁" },
      { key: "stay", label: "숙소" }
    ];

    const thead = `
      <tr>
        <th class="tt-row-lbl">${state.plan === "A" ? "1안" : "2안"}</th>
        ${tt
          .map(
            (c) => `
          <th onclick="setDay(${c.day})" class="${state.day === c.day ? "col-active" : ""}">
            Day ${c.day}
            <span class="tt-date">${c.date}</span>
          </th>
        `
          )
          .join("")}
      </tr>
    `;

    const tbody = rows
      .map(
        (r) => `
      <tr>
        <td class="tt-row-lbl">${r.label}</td>
        ${tt
          .map(
            (c) => `
          <td onclick="setDay(${c.day})" style="cursor:pointer;" class="${state.day === c.day ? "tt-cell-active" : ""}">
            ${c[r.key]}
          </td>
        `
          )
          .join("")}
      </tr>
    `
      )
      .join("");

    document.getElementById("timetableHead").innerHTML = thead;
    document.getElementById("timetableBody").innerHTML = tbody;
    document.getElementById("planTagline").textContent = planObj.tagline;
  }

  function renderSchedule() {
    const planObj = DATA.plans[state.plan];
    renderTimetable(planObj);

    // Day pills active state
    document.querySelectorAll(".day-btn").forEach((b) => {
      b.classList.toggle("active", String(b.dataset.day) === String(state.day));
    });

    const daysToRender =
      state.day === "ALL" ? planObj.days : planObj.days.filter((d) => d.day === Number(state.day));

    const html = daysToRender
      .map((d) => {
        const items = d.hasOptionToggle ? (state.day2Option === "A" ? d.itemsA : d.itemsB) : d.items;

        const optSwitch = d.hasOptionToggle
          ? `
          <div style="margin-top:12px;display:flex;flex-wrap:wrap;gap:6px;">
            <button onclick="setDay2Opt('A')" class="mini-btn ${state.day2Option === "A" ? "active" : ""}">
              옵션 A · 오전 도심맛집 + 15시 디즈니 (추천)
            </button>
            <button onclick="setDay2Opt('B')" class="mini-btn ${state.day2Option === "B" ? "active" : ""}">
              옵션 B · 오전 디즈니 오픈런 + 저녁 장어덮밥
            </button>
          </div>
        `
          : "";

        const stepsHtml = items
          .map((it, idx) => {
            const dotCls = it.type === "food" ? "dot-food" : it.type === "spot" ? "dot-spot" : "dot-stay";
            const pillCls = it.type === "food" ? "pill-food" : it.type === "spot" ? "pill-spot" : "pill-stay";

            return `
            <div class="step-row">
              <div class="step-time">${it.time}</div>
              <div class="step-rail">
                <div class="step-dot ${dotCls}">${idx + 1}</div>
                <div class="step-line"></div>
              </div>
              <div class="step-content">
                <div class="place-card">
                  <div class="place-top">
                    <div class="place-title-wrap">
                      <span class="type-pill ${pillCls}">${it.tag}</span>
                      <span class="place-name">${it.place}</span>
                    </div>
                    ${
                      it.map
                        ? `<a href="https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(it.map)}" target="_blank" rel="noopener" class="map-link">📍 지도</a>`
                        : ""
                    }
                  </div>
                  <div class="place-desc">${it.desc}</div>
                  ${it.move ? `<div class="move-chip">🚇 ${it.move}</div>` : ""}
                  ${
                    it.sub
                      ? `<details class="sub-box">
                          <summary>＋ 웨이팅·예약 실패 시 플랜 B 보기</summary>
                          <div class="sub-body">${it.sub}</div>
                        </details>`
                      : ""
                  }
                </div>
              </div>
            </div>
          `;
          })
          .join("");

        return `
          <div class="day-panel">
            <div class="day-head">
              <div class="day-head-left">
                <div class="day-num-row">
                  <span class="day-num">Day ${d.day}</span>
                  <span class="day-date-txt">${d.date}</span>
                </div>
                <div class="day-summary">${d.title}</div>
              </div>
              <span class="pass-badge">${d.badge}</span>
            </div>
            ${optSwitch}
            <div class="steps-list">${stepsHtml}</div>
          </div>
        `;
      })
      .join("");

    document.getElementById("timelineOutput").innerHTML = html;
  }

  // Budget & Info Tab
  window.setPerson = function (m) {
    state.personMult = m;
    document.getElementById("pBtn1").classList.toggle("active", m === 1);
    document.getElementById("pBtn4").classList.toggle("active", m === 4);
    window.renderBudget();
  };

  function krwStr(yen, fx) {
    const won = Math.round((yen * (fx / 100)) / 1000) * 1000;
    return (won / 10000).toFixed(1) + "만";
  }

  window.renderBudget = function () {
    const fx = Number(document.getElementById("fxRange").value);
    document.getElementById("fxLabel").textContent = `100엔 = ${fx}원`;
    const m = state.personMult;
    const unit = m === 1 ? "1인" : "4인 합계";
    const hotel = m === 1 ? "42.2만 원" : "168.9만 원";

    const sum = (arr) => arr.reduce((a, r) => ({ min: a.min + r.min * m, max: a.max + r.max * m }), { min: 0, max: 0 });
    const sA = sum(DATA.budgets.A);
    const sB = sum(DATA.budgets.B);

    document.getElementById("budgetKpis").innerHTML = `
      <div class="res-box">
        <div style="color:var(--text-muted);font-size:12px;">🏨 확정 숙박비 (${unit} · 결제완료)</div>
        <div style="font-size:18px;font-weight:800;margin-top:2px;">${hotel}</div>
        <div style="font-size:12px;color:var(--text-muted);">몬토레 2박 + 히즈 2박</div>
      </div>
      <div class="res-box">
        <div style="color:var(--text-muted);font-size:12px;">🅰️ 1안 현지 경비 (${unit})</div>
        <div class="mono" style="font-size:18px;font-weight:800;margin-top:2px;">약 ${krwStr(sA.min, fx)} ~ ${krwStr(sA.max, fx)} 원</div>
        <div class="mono" style="font-size:12px;color:var(--text-muted);">¥${sA.min.toLocaleString()} ~ ¥${sA.max.toLocaleString()}</div>
      </div>
      <div class="res-box">
        <div style="color:var(--text-muted);font-size:12px;">🅱️ 2안 현지 경비 (${unit})</div>
        <div class="mono" style="font-size:18px;font-weight:800;margin-top:2px;">약 ${krwStr(sB.min, fx)} ~ ${krwStr(sB.max, fx)} 원</div>
        <div class="mono" style="font-size:12px;color:var(--text-muted);">¥${sB.min.toLocaleString()} ~ ¥${sB.max.toLocaleString()}</div>
      </div>
    `;

    const tbl = (title, arr, tot) => `
      <div class="section-card" style="margin-top:0;">
        <h3 class="section-title" style="margin-bottom:10px;">${title} (${unit})</h3>
        <div class="clean-table-wrap">
          <table class="clean-table">
            <thead><tr><th>항목</th><th>내역</th><th class="text-right">엔화</th><th class="text-right">원화</th></tr></thead>
            <tbody>
              ${arr
                .map((r) => {
                  const mn = r.min * m, mx = r.max * m;
                  const y = mn === mx ? `¥${mn.toLocaleString()}` : `¥${mn.toLocaleString()}~${mx.toLocaleString()}`;
                  const w = mn === mx ? `${krwStr(mn, fx)}` : `${krwStr(mn, fx)}~${krwStr(mx, fx)}`;
                  return `<tr><td><b>${r.label}</b></td><td style="color:var(--text-sub);">${r.desc}</td><td class="text-right mono">${y}</td><td class="text-right mono"><b>${w}</b></td></tr>`;
                })
                .join("")}
              <tr style="background:var(--surface-sub);font-weight:800;">
                <td colspan="2">합계 (개인 쇼핑·가챠 별도)</td>
                <td class="text-right mono">¥${tot.min.toLocaleString()}~${tot.max.toLocaleString()}</td>
                <td class="text-right mono">${krwStr(tot.min, fx)}~${krwStr(tot.max, fx)}</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    `;
    document.getElementById("budgetTables").innerHTML =
      tbl("🅰️ 1안 현지 경비", DATA.budgets.A, sA) + tbl("🅱️ 2안 현지 경비", DATA.budgets.B, sB);
  };

  window.renderMaps = function () {
    const q = document.getElementById("mapFilter").value.trim().toLowerCase();
    const list = DATA.mapQueries.filter(
      (m) => !q || m.kr.toLowerCase().includes(q) || m.jp.toLowerCase().includes(q) || m.tag.toLowerCase().includes(q)
    );
    document.getElementById("mapGrid").innerHTML = list
      .map(
        (m) => `
      <div class="res-box" style="display:flex;align-items:center;justify-content:space-between;gap:8px;">
        <div style="min-width:0;">
          <div style="font-weight:750;font-size:13.5px;">${m.kr} <span style="font-size:11.5px;color:var(--text-muted);font-weight:600;">· ${m.tag}</span></div>
          <div class="mono" style="font-size:12px;color:var(--text-muted);overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${m.jp}</div>
        </div>
        <div style="display:flex;gap:5px;flex-shrink:0;">
          <button onclick="copyTxt('${m.jp.replace(/'/g, "\\'")}', '검색어 복사됨!')" class="mini-btn">복사</button>
          <a href="https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(m.jp)}" target="_blank" rel="noopener" class="map-link">지도 ↗</a>
        </div>
      </div>
    `
      )
      .join("");
  };

  // Checklist
  window.toggleChk = function (id) {
    state.checks[id] = !state.checks[id];
    localStorage.setItem("tokyo_2027_checks_v1", JSON.stringify(state.checks));
    renderChecks();
  };

  window.resetChks = function () {
    state.checks = {};
    localStorage.removeItem("tokyo_2027_checks_v1");
    renderChecks();
    window.toast("체크리스트를 초기화했습니다.");
  };

  function renderChecks() {
    const draw = (arr, id) => {
      document.getElementById(id).innerHTML = arr
        .map((c) => {
          const done = !!state.checks[c.id];
          return `
          <label class="chk-row ${done ? "done" : ""}">
            <input type="checkbox" ${done ? "checked" : ""} onchange="toggleChk('${c.id}')" />
            <span>${c.text}</span>
          </label>
        `;
        })
        .join("");
    };
    draw(DATA.prebookChecks, "chkPre");
    draw(DATA.packingChecks, "chkPack");

    const all = [...DATA.prebookChecks, ...DATA.packingChecks];
    const done = all.filter((x) => state.checks[x.id]).length;
    const pct = Math.round((done / all.length) * 100);
    document.getElementById("chkCount").textContent = `${done}/${all.length}`;
    document.getElementById("chkStatus").textContent = `${done} / ${all.length} 완료 (${pct}%)`;
    document.getElementById("chkFill").style.width = pct + "%";
  }

  // Static tables
  function initStaticTables() {
    document.getElementById("passBody").innerHTML = DATA.transitPasses
      .map((p) => `<tr><td><b>${p.name}</b></td><td class="mono">${p.price}</td><td>${p.usage}</td><td><b>${p.verdict}</b></td></tr>`)
      .join("");
    document.getElementById("optCompareBody").innerHTML = DATA.day2OptionCompare
      .map((r) => `<tr><td><b>${r.item}</b></td><td>${r.optA}</td><td>${r.optB}</td></tr>`)
      .join("");
    document.getElementById("warnText").textContent = DATA.meta.finalCheckWarning;
  }

  if ("serviceWorker" in navigator && (location.protocol === "https:" || location.hostname === "localhost")) {
    window.addEventListener("load", () => navigator.serviceWorker.register("./sw.js").catch(() => {}));
  }

  // Init
  loadHash();
  document.getElementById("themeBtn").textContent =
    document.documentElement.getAttribute("data-theme") === "dark" ? "☀️" : "🌙";
  initStaticTables();
  window.setPlan(state.plan);
  window.setTab(state.tab);
  window.renderBudget();
  window.renderMaps();
  renderChecks();
})();

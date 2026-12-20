(function () {
  "use strict";
  const D = window.SPEAKUP_DATA;
  const $ = (s) => document.querySelector(s);
  const $$ = (s) => document.querySelectorAll(s);

  /* ===== Tiện ích ngày giờ (giờ địa phương) ===== */
  const pad = (n) => String(n).padStart(2, "0");
  const iso = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const parse = (s) => { const [y, m, d] = s.split("-").map(Number); return new Date(y, m - 1, d); };
  const addDays = (d, n) => { const x = new Date(d); x.setDate(x.getDate() + n); return x; };
  const mondayOf = (d) => { const x = new Date(d.getFullYear(), d.getMonth(), d.getDate()); x.setDate(x.getDate() - ((x.getDay() + 6) % 7)); return x; };
  const hhmm = (m) => `${pad(Math.floor(m / 60))}:${pad(m % 60)}`;
  const norm = (s) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/đ/g, "d").toLowerCase();

  const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
  const MON = MONTHS.map((m) => m.slice(0, 3));
  const DOW = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
  const H0 = 6, H1 = 22;                       // khung giờ hiển thị 06:00 – 22:00

  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const todayISO = iso(today);

  /* ===== Dữ liệu tra cứu ===== */
  const byId = (arr) => Object.fromEntries(arr.map((x) => [x.id, x]));
  const courseMap = byId(D.courses), teacherMap = byId(D.teachers), studentMap = byId(D.students);
  const holidayMap = Object.fromEntries(D.holidays.map((h) => [h.date, h]));

  /* ===== Trải lớp học thành các buổi ===== */
  const SESSIONS = [];
  D.classes.forEach((c) => {
    const [sh, sm] = c.start.split(":").map(Number);
    const startMin = sh * 60 + sm;
    for (let d = parse(c.from), end = parse(c.to); d <= end; d = addDays(d, 1)) {
      const key = iso(d);
      if (!c.days.includes(((d.getDay() + 6) % 7) + 1)) continue;
      if (holidayMap[key] && holidayMap[key].type === "off") continue;
      SESSIONS.push({
        date: key, code: c.code, courseId: c.courseId, teacherId: c.teacherId,
        studentIds: c.studentIds, room: c.room, startMin, duration: c.duration,
        endMin: startMin + c.duration, cancelled: (c.cancelled || []).includes(key)
      });
    }
  });
  const SBYDATE = {};
  SESSIONS.forEach((s) => (SBYDATE[s.date] ||= []).push(s));

  function statusOf(s) {
    if (s.cancelled) return "cancelled";
    const st = parse(s.date); st.setMinutes(s.startMin);
    const en = new Date(st.getTime() + s.duration * 60000);
    const n = new Date();
    return n >= en ? "completed" : n >= st ? "ongoing" : "upcoming";
  }

  /* ===== Trạng thái giao diện ===== */
  const defaults = () => ({
    q: "",
    course: new Set(), teacher: new Set(), student: new Set(), status: new Set(),
    holidays: true
  });
  const state = {
    range: "week", mode: "calendar",
    anchor: new Date(today),
    miniMonth: new Date(today.getFullYear(), today.getMonth(), 1),
    selected: new Set(),
    f: defaults()
  };

  const hasFilter = () => {
    const f = state.f;
    return f.q.trim() || f.course.size || f.teacher.size || f.student.size || f.status.size;
  };
  const holiday = (key) => (state.f.holidays ? holidayMap[key] : null);

  /* Trong 1 nhóm: HOẶC. Giữa các nhóm: VÀ. */
  function matches(s) {
    const f = state.f;
    if (f.course.size  && !f.course.has(s.courseId))   return false;
    if (f.teacher.size && !f.teacher.has(s.teacherId)) return false;
    if (f.student.size && !s.studentIds.some((id) => f.student.has(id))) return false;
    if (f.status.size  && !f.status.has(statusOf(s)))  return false;
    const q = norm(f.q.trim());
    if (q) {
      const hay = norm([s.code, courseMap[s.courseId].name, teacherMap[s.teacherId].name, s.room,
        ...s.studentIds.map((id) => studentMap[id].name)].join(" "));
      if (!hay.includes(q)) return false;
    }
    return true;
  }
  const sessionsOn = (key) => (hasFilter() ? (SBYDATE[key] || []).filter(matches) : []);

  /* ===== Các ngày đang hiển thị ===== */
  function rangeDates() {
    const a = state.anchor;
    if (state.range === "week") {
      const m = mondayOf(a);
      return Array.from({ length: 7 }, (_, i) => addDays(m, i));
    }
    if (state.range === "month") {
      const n = new Date(a.getFullYear(), a.getMonth() + 1, 0).getDate();
      return Array.from({ length: n }, (_, i) => new Date(a.getFullYear(), a.getMonth(), i + 1));
    }
    const sel = [...state.selected].sort();
    return sel.length ? sel.map(parse) : [new Date(a)];
  }

  function titleText(dates) {
    const a = state.anchor;
    if (state.range === "month") return `${MONTHS[a.getMonth()]} ${a.getFullYear()}`;
    if (state.range === "week") {
      const f = dates[0], l = dates[6];
      return `${f.getDate()} ${MON[f.getMonth()]} – ${l.getDate()} ${MON[l.getMonth()]} ${l.getFullYear()}`;
    }
    if (dates.length > 1) return `${dates.length} days selected`;
    const d = dates[0];
    return `${DOW[(d.getDay() + 6) % 7]}, ${d.getDate()} ${MONTHS[d.getMonth()]} ${d.getFullYear()}`;
  }

  /* ===== Lịch mini (sidebar) ===== */
  function renderMini() {
    const y = state.miniMonth.getFullYear(), m = state.miniMonth.getMonth();
    $("#miniTitle").textContent = `${MONTHS[m]} ${y}`;
    const first = new Date(y, m, 1);
    const offset = (first.getDay() + 6) % 7;
    const total = Math.ceil((offset + new Date(y, m + 1, 0).getDate()) / 7) * 7;
    const start = addDays(first, -offset);

    let html = DOW.map((d) => `<span class="mini-dow">${d.slice(0, 2)}</span>`).join("");
    for (let i = 0; i < total; i++) {
      const d = addDays(start, i), key = iso(d), h = holiday(key);
      const cls = ["d",
        d.getMonth() !== m ? "out" : "",
        key === todayISO ? "today" : "",
        state.selected.has(key) ? "sel" : "",
        h ? "hol" : ""].join(" ");
      html += `<button class="${cls}" data-date="${key}" ${h ? `title="${h.name}"` : ""}>${d.getDate()}</button>`;
    }
    $("#miniGrid").innerHTML = html;
  }

  /* ===== Lưới giờ (Day / Week) ===== */
  function layoutDay(evs) {
    evs.sort((a, b) => a.startMin - b.startMin);
    const lanes = [];
    evs.forEach((e) => {
      let i = lanes.findIndex((end) => end <= e.startMin);
      if (i < 0) { i = lanes.length; lanes.push(0); }
      lanes[i] = e.endMin; e.lane = i;
    });
    evs.forEach((e) => (e.lanes = lanes.length));
  }

  function eventHtml(s, ROW) {
    const st = statusOf(s), c = courseMap[s.courseId], t = teacherMap[s.teacherId];
    const top = Math.max(0, ((s.startMin - H0 * 60) / 60) * ROW);
    const h = (s.duration / 60) * ROW - 3;
    return `<div class="ev st-${st}" style="--c:${c.color};top:${top}px;height:${h}px;left:calc(${s.lane} / ${s.lanes} * 100% + 2px);width:calc(100% / ${s.lanes} - 4px)"
      title="${s.code} · ${c.name} · ${t.name} · ${hhmm(s.startMin)}–${hhmm(s.endMin)} · ${s.room}">
      <b>${s.code}</b><span>${hhmm(s.startMin)}–${hhmm(s.endMin)} · ${t.name}</span></div>`;
  }

  function renderTimeGrid(dates) {
    const ROW = 56, rows = H1 - H0;
    const head = dates.map((d) => {
      const key = iso(d), h = holiday(key);
      return `<div class="tg-day ${key === todayISO ? "today" : ""} ${state.selected.has(key) ? "sel" : ""} ${h ? "holiday" : ""}">
        <span>${DOW[(d.getDay() + 6) % 7]}</span><b>${d.getDate()}</b>
        ${h ? `<em class="hol-chip" title="${h.name}">${h.name}</em>` : ""}</div>`;
    }).join("");

    const times = Array.from({ length: rows }, (_, i) => `<div class="tg-time">${pad(H0 + i)}:00</div>`).join("");

    const cols = dates.map((d) => {
      const key = iso(d), h = holiday(key);
      const evs = sessionsOn(key); layoutDay(evs);
      const nowMin = now.getHours() * 60 + now.getMinutes();
      const nowLine = key === todayISO && nowMin >= H0 * 60 && nowMin <= H1 * 60
        ? `<div class="now-line" style="top:${((nowMin - H0 * 60) / 60) * ROW}px"></div>` : "";
      return `<div class="tg-col ${key === todayISO ? "today" : ""} ${state.selected.has(key) ? "sel" : ""} ${h ? "holiday" : ""}">${evs.map((e) => eventHtml(e, ROW)).join("")}${nowLine}</div>`;
    }).join("");

    return `<div class="tg" style="--cols:${dates.length};--row:${ROW}px;--rows:${rows}">
      <div class="tg-head"><div class="tg-corner"></div>${head}</div>
      <div class="tg-body"><div class="tg-times">${times}</div>${cols}</div></div>`;
  }

  /* ===== Lưới tháng ===== */
  function renderMonth() {
    const a = state.anchor, y = a.getFullYear(), m = a.getMonth();
    const first = new Date(y, m, 1), offset = (first.getDay() + 6) % 7;
    const total = Math.ceil((offset + new Date(y, m + 1, 0).getDate()) / 7) * 7;
    const start = addDays(first, -offset);

    let html = DOW.map((d) => `<div class="m-head">${d}</div>`).join("");
    for (let i = 0; i < total; i++) {
      const d = addDays(start, i), key = iso(d), h = holiday(key), evs = sessionsOn(key).sort((p, q) => p.startMin - q.startMin);
      const chips = evs.slice(0, 3).map((s) =>
        `<span class="chip st-${statusOf(s)}" style="--c:${courseMap[s.courseId].color}">${hhmm(s.startMin)} ${s.code}</span>`).join("");
      html += `<div class="m-cell ${d.getMonth() !== m ? "out" : ""} ${key === todayISO ? "today" : ""} ${state.selected.has(key) ? "sel" : ""} ${h ? "holiday" : ""}" data-date="${key}">
        <span class="num">${d.getDate()}</span>
        ${h ? `<span class="hol-chip" title="${h.name}">${h.name}</span>` : ""}
        ${chips}${evs.length > 3 ? `<span class="more">+${evs.length - 3} more</span>` : ""}</div>`;
    }
    return `<div class="month">${html}</div>`;
  }

  /* ===== Danh sách ===== */
  function renderList(dates) {
    const rows = [];
    dates.forEach((d) => {
      const key = iso(d), h = holiday(key);
      const label = `${DOW[(d.getDay() + 6) % 7]}, ${pad(d.getDate())}/${pad(d.getMonth() + 1)}`;
      if (h) rows.push(`<tr class="row-hol"><td>${label}</td><td colspan="7"><span class="badge b-hol">${h.type === "off" ? "Holiday" : "Observance"}</span> ${h.name}</td></tr>`);
      sessionsOn(key).sort((a, b) => a.startMin - b.startMin).forEach((s) => {
        const st = statusOf(s), stName = D.statuses.find((x) => x.id === st).name;
        rows.push(`<tr>
          <td>${label}</td><td>${hhmm(s.startMin)} – ${hhmm(s.endMin)}</td>
          <td><b>${s.code}</b></td>
          <td><span class="dot" style="background:${courseMap[s.courseId].color}"></span>${courseMap[s.courseId].name}</td>
          <td>${teacherMap[s.teacherId].name}</td><td>${s.studentIds.length}</td><td>${s.room}</td>
          <td><span class="badge b-${st}">${stName}</span></td></tr>`);
      });
    });
    if (!rows.length) {
      return `<div class="empty"><i class="fa-regular fa-calendar-check"></i><p>${hasFilter()
        ? "No sessions match the filters in this period."
        : "No classes are shown yet. Tick a course, teacher, student or status on the left."}</p></div>`;
    }
    return `<table class="table"><thead><tr><th>Date</th><th>Time</th><th>Class</th><th>Course</th><th>Teacher</th><th>Students</th><th>Room</th><th>Status</th></tr></thead><tbody>${rows.join("")}</tbody></table>`;
  }

  /* ===== Vẽ lại toàn bộ ===== */
  function render() {
    const dates = rangeDates();
    const view = $("#view"), keep = view.scrollTop;

    renderMini();
    $("#rangeTitle").textContent = titleText(dates);
    $$("[data-range]").forEach((b) => b.classList.toggle("on", b.dataset.range === state.range));
    $$("[data-mode]").forEach((b) => b.classList.toggle("on", b.dataset.mode === state.mode));

    if (state.mode === "list") view.innerHTML = renderList(dates);
    else if (state.range === "month") view.innerHTML = renderMonth();
    else view.innerHTML = renderTimeGrid(dates);
    view.scrollTop = keep;

    const count = dates.reduce((n, d) => n + sessionsOn(iso(d)).length, 0);
    $("#filterNote").textContent = hasFilter()
      ? `${count} session${count === 1 ? "" : "s"} in this view.`
      : "Tick a course, teacher, student or status to show classes.";
  }

  /* ===== Điều hướng ===== */
  function syncMini() { state.miniMonth = new Date(state.anchor.getFullYear(), state.anchor.getMonth(), 1); }
  function shift(dir) {
    const a = state.anchor;
    state.anchor = state.range === "month"
      ? new Date(a.getFullYear(), a.getMonth() + dir, 1)
      : addDays(a, (state.range === "week" ? 7 : 1) * dir);
    state.selected.clear(); syncMini(); render();
  }
  function selectDate(key, multi) {
    const s = state.selected;
    if (multi) { s.has(key) ? s.delete(key) : s.add(key); }
    else if (s.size === 1 && s.has(key)) s.clear();
    else { s.clear(); s.add(key); }
    if (s.size) { state.anchor = parse([...s].sort()[0]); }
    if (s.size > 1) state.range = "day";          // nhiều ngày → hiện từng ngày
    render();
  }

  /* ===== Sự kiện ===== */
  $("#miniGrid").addEventListener("click", (e) => {
    const b = e.target.closest(".d"); if (!b) return;
    const d = parse(b.dataset.date);
    if (b.classList.contains("out")) state.miniMonth = new Date(d.getFullYear(), d.getMonth(), 1);
    selectDate(b.dataset.date, e.ctrlKey || e.metaKey || e.shiftKey);
  });
  $("#miniPrev").addEventListener("click", () => { state.miniMonth = new Date(state.miniMonth.getFullYear(), state.miniMonth.getMonth() - 1, 1); renderMini(); });
  $("#miniNext").addEventListener("click", () => { state.miniMonth = new Date(state.miniMonth.getFullYear(), state.miniMonth.getMonth() + 1, 1); renderMini(); });
  $("#clearSel").addEventListener("click", () => { state.selected.clear(); render(); });

  $("#prev").addEventListener("click", () => shift(-1));
  $("#next").addEventListener("click", () => shift(1));
  $("#goToday").addEventListener("click", () => { state.anchor = new Date(today); state.selected.clear(); syncMini(); render(); });

  document.addEventListener("click", (e) => {
    const r = e.target.closest("[data-range]"), m = e.target.closest("[data-mode]");
    if (r) { state.range = r.dataset.range; render(); }
    if (m) { state.mode = m.dataset.mode; render(); }
  });
  $("#view").addEventListener("click", (e) => {            // bấm ô trong lịch tháng → xem ngày đó
    const c = e.target.closest(".m-cell"); if (!c) return;
    state.selected = new Set([c.dataset.date]);
    state.anchor = parse(c.dataset.date); state.range = "day"; syncMini(); render();
  });
  $("#btnNew").addEventListener("click", () => alert("New schedule form: coming soon."));

  /* ===== Bộ lọc nhiều lựa chọn ===== */
  const GROUPS = [
    { key: "course",  box: "#gCourse",  cnt: "#gCourseCount",  items: D.courses,  all: "All courses" },
    { key: "teacher", box: "#gTeacher", cnt: "#gTeacherCount", items: D.teachers, all: "All teachers" },
    { key: "student", box: "#gStudent", cnt: "#gStudentCount", items: D.students, all: "All students" },
    { key: "status",  box: "#gStatus",  cnt: "#gStatusCount",  items: D.statuses, all: "All statuses" }
  ];

  // dựng danh sách ô tích một lần
  GROUPS.forEach((g) => {
    $(g.box).innerHTML =
      `<label class="opt opt-all"><input type="checkbox" data-g="${g.key}" data-all> ${g.all}</label>` +
      g.items.map((i) =>
        `<label class="opt"><input type="checkbox" data-g="${g.key}" value="${i.id}">` +
        `${i.color ? `<i class="dot" style="background:${i.color}"></i>` : ""}${i.name}</label>`).join("");
  });

  // đồng bộ trạng thái ô tích + số lượng đã chọn
  function syncGroups() {
    GROUPS.forEach((g) => {
      const sel = state.f[g.key];
      $$(`${g.box} input`).forEach((inp) => {
        inp.checked = inp.hasAttribute("data-all") ? sel.size === g.items.length : sel.has(inp.value);
      });
      $(g.cnt).textContent = sel.size ? `(${sel.size})` : "";
    });
  }

  $(".filters").addEventListener("change", (e) => {
    const t = e.target;
    if (!t.dataset.g) return;
    const g = GROUPS.find((x) => x.key === t.dataset.g), sel = state.f[g.key];
    if (t.hasAttribute("data-all")) { sel.clear(); if (t.checked) g.items.forEach((i) => sel.add(i.id)); }
    else if (t.checked) sel.add(t.value);
    else sel.delete(t.value);
    syncGroups(); render();
  });

  $("#fSearch").addEventListener("input", (e) => { state.f.q = e.target.value; render(); });
  $("#fHolidays").addEventListener("change", (e) => { state.f.holidays = e.target.checked; render(); });
  $("#resetFilters").addEventListener("click", () => {
    state.f = defaults();
    $("#fSearch").value = "";
    $("#fHolidays").checked = true;
    syncGroups(); render();
  });

  /* ===== Khởi động ===== */
  $("#badgeDay").textContent = today.getDate();
  $("#badgeMon").textContent = MON[today.getMonth()].toUpperCase();
  syncGroups();
  render();
  $("#view").scrollTop = Math.max(0, (now.getHours() - 1 - H0) * 56);   // cuộn tới giờ hiện tại
})();
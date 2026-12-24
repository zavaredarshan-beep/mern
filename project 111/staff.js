document.addEventListener("DOMContentLoaded", () => {
  const session = SunbeamDB.requireAuth("staff");
  if (!session) return;

  const esc = SunbeamDB.escapeHtml;
  const toastEl = document.getElementById("toast");
  const editLogId = document.getElementById("editLogId");
  const logFormTitle = document.getElementById("logFormTitle");
  const saveLogBtn = document.getElementById("saveLogBtn");
  const cancelEditBtn = document.getElementById("cancelEditBtn");
  const logForm = document.getElementById("logForm");

  document.getElementById("userPill").textContent = `${session.name} (Staff)`;
  document.getElementById("welcomeHeading").textContent = `Welcome, ${session.name}`;
  document.getElementById("logDate").value = SunbeamDB.todayISO();
  document.getElementById("logoutBtn").addEventListener("click", () => SunbeamDB.logout());

  let toastTimer;
  function showToast(msg) {
    toastEl.textContent = msg;
    toastEl.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastEl.classList.remove("show"), 2600);
  }

  function resetForm() {
    editLogId.value = "";
    logForm.reset();
    document.getElementById("logDate").value = SunbeamDB.todayISO();
    document.getElementById("logHours").value = 1.5;
    document.getElementById("logAttendance").value = 32;
    logFormTitle.textContent = "Add Daily Log";
    saveLogBtn.textContent = "Submit Daily Log";
    cancelEditBtn.hidden = true;
  }

  cancelEditBtn.addEventListener("click", resetForm);

  function renderKPIs(db) {
    const today = SunbeamDB.todayISO();
    const mySchedules = db.schedules
      .filter((s) => s.staffEmail === session.email)
      .sort((a, b) => a.time.localeCompare(b.time));
    const myLogs = db.logs.filter((l) => l.staffEmail === session.email);
    const todayHours = myLogs
      .filter((l) => l.date === today)
      .reduce((sum, l) => sum + (Number(l.hours) || 0), 0);
    const approved = myLogs.filter((l) => l.status === "Approved").length;
    const nextLecture = mySchedules.length ? mySchedules[0].time : "—";

    document.getElementById("kpiGrid").innerHTML = `
      <div class="kpi-card">
        <span>Assigned Sessions</span>
        <strong>${mySchedules.length}</strong>
        <small>Active term timetable</small>
      </div>
      <div class="kpi-card">
        <span>Next Lecture</span>
        <strong>${esc(nextLecture)}</strong>
        <small>${mySchedules[0] ? esc(mySchedules[0].room) : "No upcoming class"}</small>
      </div>
      <div class="kpi-card">
        <span>Logged Today</span>
        <strong>${todayHours.toFixed(1)}h</strong>
        <small>Across today's submissions</small>
      </div>
      <div class="kpi-card">
        <span>Approved Logs</span>
        <strong>${approved} / ${myLogs.length}</strong>
        <small>Verified by coordinator</small>
      </div>
    `;
  }

  function renderCourseSelect(db) {
    document.getElementById("logCourse").innerHTML = db.courses
      .map((c) => `<option value="${esc(c.id)}">${esc(c.code)} — ${esc(c.title)}</option>`)
      .join("");
  }

  function renderSchedules(db) {
    const courseMap = Object.fromEntries(db.courses.map((c) => [c.id, c]));
    const mySchedules = db.schedules
      .filter((s) => s.staffEmail === session.email)
      .sort((a, b) => a.time.localeCompare(b.time));
    const container = document.getElementById("mySchedulesTable");

    if (!mySchedules.length) {
      container.innerHTML = `<p class="empty">No lectures are assigned to you yet.</p>`;
      return;
    }

    container.innerHTML = `
      <table>
        <thead>
          <tr><th>Time</th><th>Course &amp; Module</th><th>Room</th><th class="no-print">Quick Log</th></tr>
        </thead>
        <tbody>
          ${mySchedules
            .map((s) => {
              const crs = courseMap[s.courseId];
              return `
                <tr>
                  <td><strong>${esc(s.time)}</strong><span class="sub-text">${esc(s.date)} · ${esc(s.hours)}h</span></td>
                  <td><strong>${esc(s.module)}</strong><span class="sub-text">${esc(crs ? crs.code : s.courseId)}</span></td>
                  <td>${esc(s.room)}</td>
                  <td class="no-print">
                    <button class="btn btn-soft btn-sm" data-prefill="${esc(s.id)}">Fill Log</button>
                  </td>
                </tr>
              `;
            })
            .join("")}
        </tbody>
      </table>
    `;

    container.querySelectorAll("[data-prefill]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const sch = mySchedules.find((s) => s.id === btn.dataset.prefill);
        if (!sch) return;
        resetForm();
        document.getElementById("logDate").value = sch.date;
        document.getElementById("logCourse").value = sch.courseId;
        document.getElementById("logTopic").value = sch.module;
        document.getElementById("logHours").value = sch.hours;
        document.getElementById("logTopic").focus();
        showToast("Prefilled form from schedule.");
      });
    });
  }

  function renderLogs(db) {
    const courseMap = Object.fromEntries(db.courses.map((c) => [c.id, c]));
    const myLogs = db.logs.filter((l) => l.staffEmail === session.email);
    const container = document.getElementById("myLogsTable");

    if (!myLogs.length) {
      container.innerHTML = `<p class="empty">No daily logs submitted yet.</p>`;
      return;
    }

    container.innerHTML = `
      <table>
        <thead>
          <tr><th>Topic &amp; Course</th><th>Hours / Att.</th><th>Status &amp; Remarks</th><th class="no-print">Actions</th></tr>
        </thead>
        <tbody>
          ${myLogs
            .map((l) => {
              const crs = courseMap[l.courseId];
              return `
                <tr>
                  <td>
                    <strong>${esc(l.topic)}</strong>
                    <span class="sub-text">${esc(crs ? crs.code : l.courseId)} · ${esc(l.date)}</span>
                    ${l.notes ? `<span class="sub-text">${esc(l.notes)}</span>` : ""}
                  </td>
                  <td>${esc(l.hours)}h<span class="sub-text">${esc(l.attendance)} present</span></td>
                  <td>
                    <span class="badge badge-${esc(l.status)}">${esc(l.status)}</span>
                    ${l.remark ? `<span class="sub-text"><em>${esc(l.remark)}</em></span>` : ""}
                  </td>
                  <td class="no-print">
                    <div class="btn-row">
                      ${
                        l.status !== "Approved"
                          ? `<button class="btn btn-soft btn-sm" data-edit="${esc(l.id)}">Edit</button>
                             <button class="btn btn-danger btn-sm" data-delete="${esc(l.id)}">Delete</button>`
                          : `<span class="sub-text">Locked</span>`
                      }
                    </div>
                  </td>
                </tr>
              `;
            })
            .join("")}
        </tbody>
      </table>
    `;

    container.querySelectorAll("[data-edit]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const log = myLogs.find((l) => l.id === btn.dataset.edit);
        if (!log) return;
        editLogId.value = log.id;
        document.getElementById("logDate").value = log.date;
        document.getElementById("logCourse").value = log.courseId;
        document.getElementById("logTopic").value = log.topic;
        document.getElementById("logHours").value = log.hours;
        document.getElementById("logAttendance").value = log.attendance;
        document.getElementById("logNotes").value = log.notes || "";
        logFormTitle.textContent = `Edit Log ${log.id}`;
        saveLogBtn.textContent = "Resubmit for Review";
        cancelEditBtn.hidden = false;
        window.scrollTo({ top: 0, behavior: "smooth" });
      });
    });

    container.querySelectorAll("[data-delete]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const dbNow = SunbeamDB.load();
        dbNow.logs = dbNow.logs.filter((l) => l.id !== btn.dataset.delete);
        SunbeamDB.addAudit(dbNow, session.name, `Deleted log ${btn.dataset.delete}`);
        SunbeamDB.save(dbNow);
        renderAll();
        showToast("Log deleted.");
      });
    });
  }

  logForm.addEventListener("submit", (e) => {
    e.preventDefault();
    const db = SunbeamDB.load();
    const existingId = editLogId.value;
    const payload = {
      date: document.getElementById("logDate").value,
      courseId: document.getElementById("logCourse").value,
      staffEmail: session.email,
      topic: document.getElementById("logTopic").value.trim(),
      hours: Number(document.getElementById("logHours").value),
      attendance: Number(document.getElementById("logAttendance").value),
      notes: document.getElementById("logNotes").value.trim(),
      status: "Pending",
      remark: "",
      updatedAt: new Date().toISOString(),
    };

    if (existingId) {
      const idx = db.logs.findIndex((l) => l.id === existingId);
      if (idx !== -1) {
        db.logs[idx] = { id: existingId, ...payload };
        SunbeamDB.addAudit(db, session.name, `Updated and resubmitted log ${existingId}`);
        showToast(`Log ${existingId} resubmitted for verification.`);
      }
    } else {
      const newId = "LOG-" + Date.now().toString().slice(-4);
      db.logs.unshift({ id: newId, ...payload });
      SunbeamDB.addAudit(db, session.name, `Submitted new daily log ${newId} (${payload.topic})`);
      showToast(`Daily log ${newId} submitted.`);
    }

    SunbeamDB.save(db);
    resetForm();
    renderAll();
  });

  function renderAll() {
    const db = SunbeamDB.load();
    renderKPIs(db);
    renderCourseSelect(db);
    renderSchedules(db);
    renderLogs(db);
  }

  renderAll();
});
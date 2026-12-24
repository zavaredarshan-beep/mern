document.addEventListener("DOMContentLoaded", () => {
  const session = SunbeamDB.requireAuth("admin");
  if (!session) return;

  const esc = SunbeamDB.escapeHtml;
  const toastEl = document.getElementById("toast");
  const logFilter = document.getElementById("logFilter");

  document.getElementById("userPill").textContent = `${session.name} (Admin)`;
  document.getElementById("schDate").value = SunbeamDB.todayISO();

  let toastTimer;
  function showToast(msg) {
    toastEl.textContent = msg;
    toastEl.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastEl.classList.remove("show"), 2600);
  }

  // Tabs
  document.querySelectorAll(".tab-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      document.querySelectorAll(".tab-btn").forEach((b) => b.classList.remove("active"));
      document.querySelectorAll(".tab-panel").forEach((p) => p.classList.remove("active"));
      btn.classList.add("active");
      document.getElementById(`tab-${btn.dataset.tab}`).classList.add("active");
    });
  });

  document.getElementById("logoutBtn").addEventListener("click", () => SunbeamDB.logout());
  document.getElementById("printReportBtn").addEventListener("click", () => window.print());

  document.getElementById("resetDemoBtn").addEventListener("click", () => {
    if (!confirm("Reset all demo data back to defaults?")) return;
    SunbeamDB.resetDemo();
    renderAll();
    showToast("Demo data has been reset.");
  });

  document.getElementById("exportCsvBtn").addEventListener("click", () => {
    const db = SunbeamDB.load();
    const courseMap = Object.fromEntries(db.courses.map((c) => [c.id, `${c.code} - ${c.title}`]));
    const staffMap = Object.fromEntries(db.staff.map((s) => [s.email, s.name]));
    const headers = ["Log ID", "Date", "Staff", "Course", "Topic", "Hours", "Attendance", "Status", "Coordinator Remark"];
    const rows = db.logs.map((l) => [
      l.id,
      l.date,
      staffMap[l.staffEmail] || l.staffEmail,
      courseMap[l.courseId] || l.courseId,
      l.topic,
      l.hours,
      l.attendance,
      l.status,
      l.remark || "",
    ]);
    SunbeamDB.exportCSV(`sunbeam-completion-report-${SunbeamDB.todayISO()}.csv`, headers, rows);
    showToast("CSV completion report downloaded.");
  });

  logFilter.addEventListener("change", renderVerify);

  function renderKPIs(db) {
    const facultyCount = db.staff.filter((s) => s.role === "staff").length;
    const pendingCount = db.logs.filter((l) => l.status === "Pending").length;
    const approvedCount = db.logs.filter((l) => l.status === "Approved").length;
    const approvalRate = db.logs.length ? Math.round((approvedCount / db.logs.length) * 100) : 0;

    document.getElementById("kpiGrid").innerHTML = `
      <div class="kpi-card">
        <span>Active Courses</span>
        <strong>${db.courses.length}</strong>
        <small>Configured for Term 2026–27</small>
      </div>
      <div class="kpi-card">
        <span>Faculty Staff</span>
        <strong>${facultyCount}</strong>
        <small>${db.staff.length} total portal accounts</small>
      </div>
      <div class="kpi-card">
        <span>Pending Logs</span>
        <strong>${pendingCount}</strong>
        <small>Awaiting coordinator review</small>
      </div>
      <div class="kpi-card">
        <span>Log Approval Rate</span>
        <strong>${approvalRate}%</strong>
        <small>${approvedCount} of ${db.logs.length} logs approved</small>
      </div>
    `;
  }

  function renderVerify() {
    const db = SunbeamDB.load();
    const filter = logFilter.value;
    const courseMap = Object.fromEntries(db.courses.map((c) => [c.id, c]));
    const staffMap = Object.fromEntries(db.staff.map((s) => [s.email, s.name]));

    const logs = filter === "All" ? db.logs : db.logs.filter((l) => l.status === filter);
    const container = document.getElementById("verifyTable");

    if (!logs.length) {
      container.innerHTML = `<p class="empty">No lecture logs match this filter.</p>`;
      return;
    }

    container.innerHTML = `
      <table>
        <thead>
          <tr>
            <th>Staff &amp; Course</th>
            <th>Topic &amp; Notes</th>
            <th>Hours / Att.</th>
            <th>Status</th>
            <th class="no-print">Action</th>
          </tr>
        </thead>
        <tbody>
          ${logs
            .map((l) => {
              const crs = courseMap[l.courseId];
              return `
                <tr>
                  <td>
                    <strong>${esc(staffMap[l.staffEmail] || l.staffEmail)}</strong>
                    <span class="sub-text">${esc(crs ? `${crs.code} · ${crs.batch}` : l.courseId)} · ${esc(l.date)}</span>
                  </td>
                  <td>
                    <strong>${esc(l.topic)}</strong>
                    ${l.notes ? `<span class="sub-text">${esc(l.notes)}</span>` : ""}
                    ${l.remark ? `<span class="sub-text"><em>Remark: ${esc(l.remark)}</em></span>` : ""}
                  </td>
                  <td>${esc(l.hours)}h<span class="sub-text">${esc(l.attendance)} students</span></td>
                  <td><span class="badge badge-${esc(l.status)}">${esc(l.status)}</span></td>
                  <td class="no-print">
                    <div class="btn-row">
                      <button class="btn btn-mint btn-sm" data-verify-id="${esc(l.id)}" data-action="Approved">Approve</button>
                      <button class="btn btn-danger btn-sm" data-verify-id="${esc(l.id)}" data-action="Rejected">Reject</button>
                    </div>
                  </td>
                </tr>
              `;
            })
            .join("")}
        </tbody>
      </table>
    `;

    container.querySelectorAll("[data-verify-id]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const id = btn.dataset.verifyId;
        const action = btn.dataset.action;
        const dbNow = SunbeamDB.load();
        const log = dbNow.logs.find((x) => x.id === id);
        if (!log) return;

        const defaultRemark =
          action === "Approved" ? "Verified and approved." : "";
        const remark = prompt(
          `${action === "Approved" ? "Approve" : "Reject"} remark for ${id}:`,
          defaultRemark
        );
        if (remark === null) return;

        log.status = action;
        log.remark = remark.trim();
        log.updatedAt = new Date().toISOString();
        SunbeamDB.addAudit(
          dbNow,
          session.name,
          `${action} log ${id}${log.remark ? ` — "${log.remark}"` : ""}`
        );
        SunbeamDB.save(dbNow);
        renderAll();
        showToast(`Log ${id} marked as ${action}.`);
      });
    });
  }

  function renderStaff(db) {
    const container = document.getElementById("staffTable");
    container.innerHTML = `
      <table>
        <thead>
          <tr>
            <th>Member</th>
            <th>Department</th>
            <th>Role</th>
            <th class="no-print">Action</th>
          </tr>
        </thead>
        <tbody>
          ${db.staff
            .map(
              (s) => `
              <tr>
                <td>
                  <strong>${esc(s.name)}</strong>
                  <span class="sub-text">${esc(s.email)} · ${esc(s.id)}</span>
                </td>
                <td>${esc(s.department)}<span class="sub-text">${esc(s.designation)}</span></td>
                <td><span class="badge badge-Role">${s.role === "admin" ? "Coordinator" : "Staff"}</span></td>
                <td class="no-print">
                  ${
                    s.email === session.email
                      ? `<span class="sub-text">Active user</span>`
                      : `<button class="btn btn-danger btn-sm" data-del-staff="${esc(s.id)}">Remove</button>`
                  }
                </td>
              </tr>
            `
            )
            .join("")}
        </tbody>
      </table>
    `;

    container.querySelectorAll("[data-del-staff]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const dbNow = SunbeamDB.load();
        const removed = dbNow.staff.find((s) => s.id === btn.dataset.delStaff);
        if (!removed) return;
        dbNow.staff = dbNow.staff.filter((s) => s.id !== btn.dataset.delStaff);
        SunbeamDB.addAudit(dbNow, session.name, `Removed staff member ${removed.name}`);
        SunbeamDB.save(dbNow);
        renderAll();
        showToast(`Removed ${removed.name}.`);
      });
    });
  }

  function renderCourses(db) {
    const container = document.getElementById("coursesTable");
    container.innerHTML = `
      <table>
        <thead>
          <tr>
            <th>Course</th>
            <th>Modules</th>
            <th>Hours</th>
            <th class="no-print">Action</th>
          </tr>
        </thead>
        <tbody>
          ${db.courses
            .map(
              (c) => `
              <tr>
                <td>
                  <strong>${esc(c.code)} — ${esc(c.title)}</strong>
                  <span class="sub-text">${esc(c.batch)}</span>
                </td>
                <td>${esc(c.modules)}</td>
                <td>${esc(c.totalHours)}h</td>
                <td class="no-print">
                  <button class="btn btn-danger btn-sm" data-del-course="${esc(c.id)}">Delete</button>
                </td>
              </tr>
            `
            )
            .join("")}
        </tbody>
      </table>
    `;

    container.querySelectorAll("[data-del-course]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const dbNow = SunbeamDB.load();
        const removed = dbNow.courses.find((c) => c.id === btn.dataset.delCourse);
        if (!removed) return;
        dbNow.courses = dbNow.courses.filter((c) => c.id !== btn.dataset.delCourse);
        SunbeamDB.addAudit(dbNow, session.name, `Deleted course ${removed.code}`);
        SunbeamDB.save(dbNow);
        renderAll();
        showToast(`Deleted ${removed.code}.`);
      });
    });
  }

  function renderScheduleSelectors(db) {
    const crsSelect = document.getElementById("schCourse");
    crsSelect.innerHTML = db.courses
      .map((c) => `<option value="${esc(c.id)}">${esc(c.code)} — ${esc(c.title)}</option>`)
      .join("");

    const stfSelect = document.getElementById("schStaff");
    stfSelect.innerHTML = db.staff
      .filter((s) => s.role === "staff")
      .map((s) => `<option value="${esc(s.email)}">${esc(s.name)} (${esc(s.email)})</option>`)
      .join("");
  }

  function renderSchedules(db) {
    const courseMap = Object.fromEntries(db.courses.map((c) => [c.id, c]));
    const staffMap = Object.fromEntries(db.staff.map((s) => [s.email, s.name]));
    const container = document.getElementById("schedulesTable");

    if (!db.schedules.length) {
      container.innerHTML = `<p class="empty">No schedules uploaded yet.</p>`;
      return;
    }

    container.innerHTML = `
      <table>
        <thead>
          <tr>
            <th>Date &amp; Time</th>
            <th>Course &amp; Module</th>
            <th>Faculty / Room</th>
            <th class="no-print">Action</th>
          </tr>
        </thead>
        <tbody>
          ${db.schedules
            .map((s) => {
              const crs = courseMap[s.courseId];
              return `
                <tr>
                  <td><strong>${esc(s.time)}</strong><span class="sub-text">${esc(s.date)} · ${esc(s.hours)}h</span></td>
                  <td><strong>${esc(s.module)}</strong><span class="sub-text">${esc(crs ? crs.code : s.courseId)}</span></td>
                  <td>${esc(staffMap[s.staffEmail] || s.staffEmail)}<span class="sub-text">${esc(s.room)}</span></td>
                  <td class="no-print">
                    <button class="btn btn-danger btn-sm" data-del-sch="${esc(s.id)}">Remove</button>
                  </td>
                </tr>
              `;
            })
            .join("")}
        </tbody>
      </table>
    `;

    container.querySelectorAll("[data-del-sch]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const dbNow = SunbeamDB.load();
        dbNow.schedules = dbNow.schedules.filter((s) => s.id !== btn.dataset.delSch);
        SunbeamDB.addAudit(dbNow, session.name, `Removed schedule ${btn.dataset.delSch}`);
        SunbeamDB.save(dbNow);
        renderAll();
        showToast("Schedule removed.");
      });
    });
  }

  function renderReports(db) {
    const workloadMap = {};
    db.staff
      .filter((s) => s.role === "staff")
      .forEach((s) => (workloadMap[s.email] = { name: s.name, hours: 0 }));
    db.logs.forEach((l) => {
      if (!workloadMap[l.staffEmail]) {
        workloadMap[l.staffEmail] = { name: l.staffEmail, hours: 0 };
      }
      workloadMap[l.staffEmail].hours += Number(l.hours) || 0;
    });

    const entries = Object.values(workloadMap);
    const maxHours = Math.max(1, ...entries.map((e) => e.hours));
    document.getElementById("workloadBars").innerHTML = entries
      .map(
        (e) => `
        <div>
          <div class="bar-item-head">
            <span>${esc(e.name)}</span>
            <span>${e.hours.toFixed(1)}h</span>
          </div>
          <div class="bar-track">
            <div class="bar-fill" style="width:${(e.hours / maxHours) * 100}%"></div>
          </div>
        </div>
      `
      )
      .join("");

    document.getElementById("auditTable").innerHTML = `
      <table>
        <thead>
          <tr><th>Time</th><th>Actor</th><th>Action</th></tr>
        </thead>
        <tbody>
          ${db.audit
            .slice(0, 20)
            .map(
              (a) => `
              <tr>
                <td><span class="sub-text">${esc(SunbeamDB.formatDateTime(a.timestamp))}</span></td>
                <td><strong>${esc(a.actor)}</strong></td>
                <td>${esc(a.action)}</td>
              </tr>
            `
            )
            .join("")}
        </tbody>
      </table>
    `;
  }

  // Form submissions
  document.getElementById("staffForm").addEventListener("submit", (e) => {
    e.preventDefault();
    const db = SunbeamDB.load();
    const email = document.getElementById("stfEmail").value.trim().toLowerCase();
    if (db.staff.some((s) => s.email.toLowerCase() === email)) {
      showToast("An account with that email already exists.");
      return;
    }
    const newStaff = {
      id: "STF-" + String(100 + db.staff.length + 1),
      name: document.getElementById("stfName").value.trim(),
      email,
      password: document.getElementById("stfPass").value,
      role: document.getElementById("stfRole").value,
      department: document.getElementById("stfDept").value.trim(),
      designation: document.getElementById("stfDesig").value.trim(),
    };
    db.staff.push(newStaff);
    SunbeamDB.addAudit(db, session.name, `Added staff profile ${newStaff.name}`);
    SunbeamDB.save(db);
    e.target.reset();
    document.getElementById("stfPass").value = "staff123";
    renderAll();
    showToast(`Added ${newStaff.name}.`);
  });

  document.getElementById("courseForm").addEventListener("submit", (e) => {
    e.preventDefault();
    const db = SunbeamDB.load();
    const newCourse = {
      id: "CRS-" + Date.now().toString().slice(-4),
      code: document.getElementById("crsCode").value.trim().toUpperCase(),
      title: document.getElementById("crsTitle").value.trim(),
      batch: document.getElementById("crsBatch").value.trim(),
      modules: document.getElementById("crsModules").value.trim(),
      totalHours: Number(document.getElementById("crsHours").value),
    };
    db.courses.push(newCourse);
    SunbeamDB.addAudit(db, session.name, `Added course ${newCourse.code} — ${newCourse.title}`);
    SunbeamDB.save(db);
    e.target.reset();
    document.getElementById("crsHours").value = 40;
    renderAll();
    showToast(`Course ${newCourse.code} added.`);
  });

  document.getElementById("scheduleForm").addEventListener("submit", (e) => {
    e.preventDefault();
    const db = SunbeamDB.load();
    const newSch = {
      id: "SCH-" + Date.now().toString().slice(-4),
      date: document.getElementById("schDate").value,
      time: document.getElementById("schTime").value,
      courseId: document.getElementById("schCourse").value,
      staffEmail: document.getElementById("schStaff").value,
      module: document.getElementById("schModule").value.trim(),
      room: document.getElementById("schRoom").value.trim(),
      hours: Number(document.getElementById("schHours").value),
    };
    db.schedules.unshift(newSch);
    SunbeamDB.addAudit(db, session.name, `Assigned lecture "${newSch.module}" to ${newSch.staffEmail}`);
    SunbeamDB.save(db);
    e.target.reset();
    document.getElementById("schDate").value = SunbeamDB.todayISO();
    document.getElementById("schTime").value = "10:00";
    document.getElementById("schHours").value = 1.5;
    renderAll();
    showToast("Lecture schedule assigned.");
  });

  function renderAll() {
    const db = SunbeamDB.load();
    renderKPIs(db);
    renderVerify();
    renderStaff(db);
    renderCourses(db);
    renderScheduleSelectors(db);
    renderSchedules(db);
    renderReports(db);
  }

  renderAll();
});
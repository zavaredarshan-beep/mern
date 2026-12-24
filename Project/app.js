(() => {
    const DB_KEY = "sunbeam-cms-data-v1";
    const SESSION_KEY = "sunbeam-cms-user-v1";
    const seed = {
        staff: [
            { id: "st1", name: "Aarav Shah", email: "aarav@sunbeam.edu", role: "Instructor" },
            { id: "st2", name: "Meera Joshi", email: "meera@sunbeam.edu", role: "Coordinator" },
            { id: "st3", name: "Rohan Patil", email: "rohan@sunbeam.edu", role: "Instructor" }
        ],
        courses: [
            { id: "co1", name: "Full Stack Web Development", description: "Modern web application development", status: "Active" },
            { id: "co2", name: "Java Programming", description: "Core Java and object-oriented programming", status: "Active" },
            { id: "co3", name: "Data Analytics", description: "Data analysis and visualization", status: "Active" }
        ],
        modules: [
            { id: "mo1", name: "HTML & CSS", courseId: "co1", duration: "3 weeks" },
            { id: "mo2", name: "JavaScript", courseId: "co1", duration: "4 weeks" },
            { id: "mo3", name: "Core Java", courseId: "co2", duration: "5 weeks" },
            { id: "mo4", name: "Data Fundamentals", courseId: "co3", duration: "3 weeks" }
        ],
        schedules: [
            { id: "sc1", courseId: "co1", moduleId: "mo1", staffId: "st1", date: "2026-12-28", time: "10:00" },
            { id: "sc2", courseId: "co2", moduleId: "mo3", staffId: "st3", date: "2026-12-29", time: "14:00" },
            { id: "sc3", courseId: "co3", moduleId: "mo4", staffId: "st2", date: "2026-12-30", time: "11:00" }
        ],
        logs: [
            { id: "lg1", scheduleId: "sc1", staffId: "st1", date: "2026-12-21", topic: "JavaScript functions", hours: 2, attendance: "Present", remarks: "Students completed practice exercises.", status: "Pending", reviewRemarks: "" },
            { id: "lg2", scheduleId: "sc2", staffId: "st3", date: "2026-12-20", topic: "Classes and objects", hours: 2, attendance: "Present", remarks: "Covered examples and answered questions.", status: "Approved", reviewRemarks: "Good work." },
            { id: "lg3", scheduleId: "sc3", staffId: "st2", date: "2026-12-19", topic: "Data cleaning", hours: 1.5, attendance: "Present", remarks: "Reviewed assignment submissions.", status: "Pending", reviewRemarks: "" }
        ]
    };

    const safeParse = (value) => { try { return JSON.parse(value); } catch { return null; } };
    const savedData = safeParse(localStorage.getItem(DB_KEY));
    let db = savedData && ["staff", "courses", "modules", "schedules", "logs"].every((key) => Array.isArray(savedData[key])) ? savedData : structuredClone(seed);
    const page = document.body.dataset.page;
    const appRoot = document.getElementById("page-content");
    const escapeHtml = (value) => String(value ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
    const todayISO = () => new Date().toISOString().slice(0, 10);
    const dateText = (value) => value ? new Date(`${value}T00:00:00`).toLocaleDateString(undefined, { day: "2-digit", month: "short", year: "numeric" }) : "—";
    const timeText = (value) => {
        if (!value) return "—";
        const [hours, minutes] = value.split(":").map(Number);
        return new Date(2000, 0, 1, hours, minutes).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
    };
    const byId = (rows, id) => rows.find((row) => row.id === id);
    const courseName = (id) => byId(db.courses, id)?.name || "Course removed";
    const moduleName = (id) => byId(db.modules, id)?.name || "Module removed";
    const staffName = (id) => byId(db.staff, id)?.name || "Staff removed";

    function persist() {
        localStorage.setItem(DB_KEY, JSON.stringify(db));
        render();
    }

    function notify(message) {
        document.querySelector(".toast")?.remove();
        const toast = document.createElement("div");
        toast.className = "toast";
        toast.textContent = message;
        document.body.append(toast);
        setTimeout(() => toast.remove(), 2300);
    }

    function requireSession(requiredRole) {
        const user = safeParse(sessionStorage.getItem(SESSION_KEY));
        if (!user || user.role !== requiredRole) {
            location.replace("Login.html");
            return null;
        }
        return user;
    }

    if (page === "login") {
        const form = document.getElementById("login-form");
        form.addEventListener("submit", (event) => {
            event.preventDefault();
            const email = form.email.value.trim().toLowerCase();
            const password = form.password.value;
            let user = null;
            if (email === "admin@sunbeam.edu" && password === "admin123") user = { name: "Administrator", email, role: "admin" };
            if (password === "staff123") {
                const member = db.staff.find((row) => row.email.toLowerCase() === email);
                if (member) user = { name: member.name, email: member.email, role: "staff", staffId: member.id };
            }
            if (!user) {
                document.getElementById("login-error").textContent = "Email or password is incorrect. Check the demo accounts below.";
                return;
            }
            sessionStorage.setItem(SESSION_KEY, JSON.stringify(user));
            location.href = user.role === "admin" ? "Admin.html" : "Staff.html";
        });
        return;
    }

    const user = requireSession(page);
    if (!user) return;
    document.getElementById("year").textContent = new Date().getFullYear();
    document.getElementById("user-name").innerHTML = `${escapeHtml(user.name)}<small>${page === "admin" ? "Course coordinator" : "Staff member"}</small>`;
    const avatar = document.getElementById("user-avatar");
    if (avatar) avatar.textContent = user.name.charAt(0).toUpperCase();

    const adminViews = ["dashboard", "staff", "courses", "modules", "schedules", "logs", "reports"];
    const staffViews = ["dashboard", "schedule", "logs"];
    const viewLabels = { dashboard: page === "admin" ? "Dashboard" : "My Dashboard", staff: "Manage Staff", courses: "Manage Courses", modules: "Manage Modules", schedules: "Schedule", schedule: "My Schedule", logs: page === "admin" ? "Verify Logs" : "My Daily Logs", reports: "Reports" };
    let currentView = location.hash.slice(1) || "dashboard";
    let searchText = "";

    function stat(label, value, icon, accent) {
        return `<article class="stat-card" style="--accent:${accent}"><div class="stat-top"><span>${label}</span><span class="stat-icon">${icon}</span></div><strong>${value}</strong></article>`;
    }

    function logRows(logs, includeStaff = true, adminActions = false) {
        const headers = `${includeStaff ? "<th>Staff</th>" : ""}<th>Date</th><th>Course / Module</th><th>Topic and remarks</th><th>Hours</th><th>Attendance</th><th>Status</th>${adminActions ? "<th>Review</th>" : ""}`;
        const body = logs.length ? logs.map((log) => {
            const schedule = byId(db.schedules, log.scheduleId);
            const statusClass = log.status.toLowerCase();
            const action = adminActions && log.status === "Pending" ? `<td><div class="table-actions"><button class="button compact success" data-review="${log.id}" data-decision="Approved">Approve</button><button class="button compact danger" data-review="${log.id}" data-decision="Rejected">Reject</button></div></td>` : `<td>${escapeHtml(log.reviewRemarks || "—")}</td>`;
            return `<tr>${includeStaff ? `<td>${escapeHtml(staffName(log.staffId))}</td>` : ""}<td>${dateText(log.date)}</td><td>${escapeHtml(courseName(schedule?.courseId))}<small class="cell-sub">${escapeHtml(moduleName(schedule?.moduleId))}</small></td><td>${escapeHtml(log.topic)}<small class="cell-sub">${escapeHtml(log.remarks)}</small></td><td>${escapeHtml(log.hours)}</td><td>${escapeHtml(log.attendance)}</td><td><span class="badge ${statusClass}">${escapeHtml(log.status)}</span></td>${adminActions ? action : ""}</tr>`;
        }).join("") : `<tr><td class="empty-cell" colspan="${(includeStaff ? 1 : 0) + 6 + (adminActions ? 1 : 0)}">No logs found.</td></tr>`;
        return `<div class="table-card"><table><thead><tr>${headers}</tr></thead><tbody>${body}</tbody></table></div>`;
    }

    function scheduleRows(rows, includeStaff = true, actions = false) {
        const headers = `<th>Date</th><th>Time</th><th>Course</th><th>Module</th>${includeStaff ? "<th>Staff</th>" : ""}${actions ? "<th>Actions</th>" : ""}`;
        const body = rows.length ? rows.map((entry) => `<tr><td>${dateText(entry.date)}</td><td>${timeText(entry.time)}</td><td>${escapeHtml(courseName(entry.courseId))}</td><td>${escapeHtml(moduleName(entry.moduleId))}</td>${includeStaff ? `<td>${escapeHtml(staffName(entry.staffId))}</td>` : ""}${actions ? `<td><button class="button compact danger" data-delete="schedules:${entry.id}">Delete</button></td>` : ""}</tr>`).join("") : `<tr><td class="empty-cell" colspan="${3 + Number(includeStaff) + Number(actions)}">No schedule entries found.</td></tr>`;
        return `<div class="table-card"><table><thead><tr>${headers}</tr></thead><tbody>${body}</tbody></table></div>`;
    }

    function dashboard() {
        if (page === "staff") return staffDashboard();
        const pending = db.logs.filter((row) => row.status === "Pending").length;
        const recent = [...db.logs].sort((a, b) => b.date.localeCompare(a.date)).slice(0, 5);
        const nextSchedules = [...db.schedules].filter((row) => row.date >= todayISO()).sort((a, b) => `${a.date}${a.time}`.localeCompare(`${b.date}${b.time}`)).slice(0, 5);
        return `<div class="page-heading"><div><h2>Application overview</h2><p class="subtle">Manage staff, learning plans, daily work and approvals.</p></div><button class="button" data-go="schedules">＋ Create schedule</button></div>
            <div class="stats-grid">${stat("Staff members", db.staff.length, "♙", "#317bb5")}${stat("Courses", db.courses.length, "▤", "#219966")}${stat("Modules", db.modules.length, "▣", "#d99122")}${stat("Pending logs", pending, "☷", "#d65d50")}</div>
            <section class="panel"><h2>Course management workflow</h2><div class="workflow"><span class="workflow-step">1 · Add staff</span><span class="workflow-arrow">→</span><span class="workflow-step">2 · Add courses and modules</span><span class="workflow-arrow">→</span><span class="workflow-step">3 · Assign a schedule</span><span class="workflow-arrow">→</span><span class="workflow-step">4 · Staff submits daily log</span><span class="workflow-arrow">→</span><span class="workflow-step">5 · Admin verifies and reports</span></div></section>
            <div class="grid-two"><section class="panel"><h2>Upcoming schedule</h2>${scheduleRows(nextSchedules)}</section><section class="panel"><h2>Recent staff activity</h2>${logRows(recent.slice(0, 3), true)}</section></div>`;
    }

    function staffDashboard() {
        const mine = db.schedules.filter((row) => row.staffId === user.staffId).sort((a, b) => `${a.date}${a.time}`.localeCompare(`${b.date}${b.time}`));
        const logs = db.logs.filter((row) => row.staffId === user.staffId).sort((a, b) => b.date.localeCompare(a.date));
        const next = mine.filter((row) => row.date >= todayISO()).length;
        const pending = logs.filter((row) => row.status === "Pending").length;
        return `<div class="page-heading"><div><h2>Welcome, ${escapeHtml(user.name.split(" ")[0])}</h2><p class="subtle">Here is your assigned work and recent activity.</p></div><button class="button" data-go="logs">＋ Add daily log</button></div>
            <div class="stats-grid">${stat("Upcoming sessions", next, "◷", "#317bb5")}${stat("Logs submitted", logs.length, "☷", "#219966")}${stat("Awaiting review", pending, "◉", "#d99122")}${stat("Approved logs", logs.filter((row) => row.status === "Approved").length, "✓", "#6e69b2")}</div>
            <section class="panel"><h2>Next assigned work</h2>${scheduleRows(mine.filter((row) => row.date >= todayISO()).slice(0, 5), false)}</section>
            <section class="panel"><h2>Recent daily logs</h2>${logRows(logs.slice(0, 5), false)}</section>`;
    }

    const definitions = {
        staff: { title: "Staff directory", help: "Maintain staff profiles and system roles.", collection: "staff", fields: [{ key: "name", label: "Staff name" }, { key: "email", label: "Email", type: "email" }, { key: "role", label: "Role" }], columns: [["name", "Name"], ["email", "Email"], ["role", "Role"]] },
        courses: { title: "Courses", help: "Create and track available courses.", collection: "courses", fields: [{ key: "name", label: "Course name" }, { key: "description", label: "Description" }, { key: "status", label: "Status", type: "select", options: ["Active", "Archived"] }], columns: [["name", "Course"], ["description", "Description"], ["status", "Status"]] },
        modules: { title: "Modules", help: "Organize course content into modules.", collection: "modules", fields: [{ key: "name", label: "Module name" }, { key: "courseId", label: "Course", type: "course" }, { key: "duration", label: "Duration" }], columns: [["name", "Module"], ["courseId", "Course"], ["duration", "Duration"]] },
        schedules: { title: "Schedule", help: "Assign a course, module, staff member, date and time.", collection: "schedules", fields: [{ key: "courseId", label: "Course", type: "course" }, { key: "moduleId", label: "Module", type: "module" }, { key: "staffId", label: "Staff member", type: "staff" }, { key: "date", label: "Date", type: "date" }, { key: "time", label: "Start time", type: "time" }], columns: [["date", "Date"], ["time", "Time"], ["courseId", "Course"], ["moduleId", "Module"], ["staffId", "Staff"]] }
    };

    function displayField(type, value) {
        if (type === "courseId") return courseName(value);
        if (type === "moduleId") return moduleName(value);
        if (type === "staffId") return staffName(value);
        if (type === "date") return dateText(value);
        if (type === "time") return timeText(value);
        return value;
    }

    function managementView(view) {
        const def = definitions[view];
        const search = searchText.trim().toLowerCase();
        let rows = db[def.collection].filter((record) => Object.values(record).some((value) => String(displayField("", value) ?? value).toLowerCase().includes(search)) || def.columns.some(([key]) => String(displayField(key, record[key])).toLowerCase().includes(search)));
        const head = `${def.columns.map(([, label]) => `<th>${label}</th>`).join("")}<th>Actions</th>`;
        const body = rows.length ? rows.map((record) => `<tr>${def.columns.map(([key]) => `<td>${escapeHtml(displayField(key, record[key]))}</td>`).join("")}<td><div class="table-actions"><button class="button compact light" data-edit="${view}:${record.id}">Edit</button><button class="button compact danger" data-delete="${view}:${record.id}">Delete</button></div></td></tr>`).join("") : `<tr><td class="empty-cell" colspan="${def.columns.length + 1}">No matching records.</td></tr>`;
        return `<div class="page-heading"><div><h2>${def.title}</h2><p class="subtle">${def.help}</p></div><div class="action-row"><input class="text-input search-input" id="search" type="search" placeholder="Search records" value="${escapeHtml(searchText)}"><button class="button" data-add="${view}">＋ Add ${view === "staff" ? "staff" : view === "schedules" ? "schedule" : view.slice(0, -1)}</button></div></div><div class="table-card"><table><thead><tr>${head}</tr></thead><tbody>${body}</tbody></table></div>`;
    }

    function selectOptions(field, value) {
        let options = [];
        if (field.type === "select") options = field.options.map((item) => [item, item]);
        if (field.type === "course") options = db.courses.map((item) => [item.id, item.name]);
        if (field.type === "module") options = db.modules.filter((item) => item.courseId === document.querySelector('[name="courseId"]')?.value || !document.querySelector('[name="courseId"]')).map((item) => [item.id, item.name]);
        if (field.type === "staff") options = db.staff.map((item) => [item.id, item.name]);
        return options.map(([key, label]) => `<option value="${escapeHtml(key)}" ${String(key) === String(value) ? "selected" : ""}>${escapeHtml(label)}</option>`).join("");
    }

    function openForm(view, existing = null) {
        const def = definitions[view];
        const formFields = def.fields.map((field) => {
            const value = existing?.[field.key] ?? (field.type === "date" ? todayISO() : "");
            let control;
            if (["select", "course", "module", "staff"].includes(field.type)) control = `<select name="${field.key}" required><option value="">Choose ${field.label.toLowerCase()}</option>${selectOptions(field, value)}</select>`;
            else control = `<input name="${field.key}" type="${field.type || "text"}" value="${escapeHtml(value)}" required>`;
            return `<div class="field"><label>${field.label}</label>${control}</div>`;
        }).join("");
        const modal = document.createElement("div");
        modal.className = "modal-backdrop";
        modal.innerHTML = `<section class="modal" role="dialog" aria-modal="true" aria-labelledby="modal-title"><div class="modal-heading"><h2 id="modal-title">${existing ? "Edit" : "Add"} ${def.title.replace(/s$/, "")}</h2><button class="icon-button" type="button" data-close-modal aria-label="Close">×</button></div><form id="record-form"><div class="form-grid">${formFields}</div><div class="modal-actions"><button type="button" class="button light" data-close-modal>Cancel</button><button class="button" type="submit">Save record</button></div></form></section>`;
        document.body.append(modal);
        modal.querySelector('[name="courseId"]')?.addEventListener("change", () => {
            const moduleSelect = modal.querySelector('[name="moduleId"]');
            if (moduleSelect) moduleSelect.innerHTML = `<option value="">Choose module</option>${selectOptions(def.fields.find((item) => item.key === "moduleId"), "")}`;
        });
        modal.querySelector("#record-form").addEventListener("submit", (event) => {
            event.preventDefault();
            const record = Object.fromEntries(new FormData(event.currentTarget).entries());
            if (existing) Object.assign(existing, record);
            else db[def.collection].push({ id: `${view.slice(0, 2)}${Date.now()}`, ...record });
            modal.remove();
            persist();
            notify(existing ? "Record updated." : "Record added.");
        });
        modal.addEventListener("click", (event) => { if (event.target === modal || event.target.closest("[data-close-modal]")) modal.remove(); });
        modal.querySelector("input, select")?.focus();
    }

    function logsView() {
        const isAdmin = page === "admin";
        const logs = (isAdmin ? [...db.logs] : db.logs.filter((entry) => entry.staffId === user.staffId)).sort((a, b) => b.date.localeCompare(a.date));
        return `<div class="page-heading"><div><h2>${isAdmin ? "Staff daily logs" : "My daily logs"}</h2><p class="subtle">${isAdmin ? "Review work details and approve or reject submitted logs." : "Record topics covered, hours, attendance and remarks."}</p></div>${isAdmin ? "" : `<button class="button" data-add-log>＋ Submit daily log</button>`}</div>${logRows(logs, isAdmin, isAdmin)}`;
    }

    function openLogForm() {
        const ownSchedules = db.schedules.filter((entry) => entry.staffId === user.staffId);
        if (!ownSchedules.length) { notify("Ask the coordinator to assign a schedule first."); return; }
        const modal = document.createElement("div");
        modal.className = "modal-backdrop";
        modal.innerHTML = `<section class="modal" role="dialog" aria-modal="true"><div class="modal-heading"><h2>Submit daily log</h2><button class="icon-button" type="button" data-close-modal aria-label="Close">×</button></div><form id="log-form"><div class="form-grid"><div class="field full-width"><label>Assigned session</label><select name="scheduleId" required>${ownSchedules.map((item) => `<option value="${item.id}">${escapeHtml(courseName(item.courseId))} · ${escapeHtml(moduleName(item.moduleId))} · ${dateText(item.date)}</option>`).join("")}</select></div><div class="field"><label>Log date</label><input name="date" type="date" value="${todayISO()}" required></div><div class="field"><label>Hours worked</label><input name="hours" type="number" min="0.25" max="24" step="0.25" required></div><div class="field"><label>Topic covered</label><input name="topic" required></div><div class="field"><label>Attendance</label><select name="attendance"><option>Present</option><option>Partial</option><option>Absent</option></select></div><div class="field full-width"><label>Remarks</label><textarea name="remarks" placeholder="Class progress, questions, follow-up..."></textarea></div></div><div class="modal-actions"><button type="button" class="button light" data-close-modal>Cancel</button><button class="button" type="submit">Submit for review</button></div></form></section>`;
        document.body.append(modal);
        modal.addEventListener("click", (event) => { if (event.target === modal || event.target.closest("[data-close-modal]")) modal.remove(); });
        modal.querySelector("form").addEventListener("submit", (event) => {
            event.preventDefault();
            const details = Object.fromEntries(new FormData(event.currentTarget).entries());
            db.logs.push({ id: `lg${Date.now()}`, ...details, staffId: user.staffId, hours: Number(details.hours), status: "Pending", reviewRemarks: "" });
            modal.remove();
            persist();
            notify("Daily log sent to the coordinator.");
        });
    }

    function reportsView() {
        const approved = db.logs.filter((item) => item.status === "Approved").length;
        const pending = db.logs.filter((item) => item.status === "Pending").length;
        const rejected = db.logs.filter((item) => item.status === "Rejected").length;
        const hours = db.logs.reduce((total, item) => total + Number(item.hours || 0), 0);
        const stats = [["Staff members", db.staff.length], ["Active courses", db.courses.filter((item) => item.status === "Active").length], ["Modules", db.modules.length], ["Scheduled sessions", db.schedules.length], ["Approved logs", approved], ["Pending logs", pending], ["Rejected logs", rejected], ["Hours recorded", hours]];
        const max = Math.max(1, ...stats.map(([, value]) => Number(value)));
        return `<div class="page-heading"><div><h2>Reports & analytics</h2><p class="subtle">Course tracking, staff workload and log completion overview.</p></div><button class="button" id="export-csv">⇩ Export logs CSV</button></div><div class="stats-grid">${stat("Hours recorded", hours, "◷", "#317bb5")}${stat("Approved logs", approved, "✓", "#219966")}${stat("Pending logs", pending, "☷", "#d99122")}${stat("Rejected logs", rejected, "×", "#d65d50")}</div><section class="panel"><h2>System summary</h2>${stats.map(([label, value]) => `<div class="report-row"><span>${label}</span><div class="bar-track"><div class="bar" style="width:${Math.max(value ? 3 : 0, Number(value) / max * 100)}%"></div></div><b>${value}</b></div>`).join("")}</section><section class="panel"><h2>Course tracking</h2>${db.courses.length ? db.courses.map((course) => { const courseModules = db.modules.filter((item) => item.courseId === course.id).length; const courseLogs = db.logs.filter((log) => byId(db.schedules, log.scheduleId)?.courseId === course.id).length; return `<div class="report-row"><span>${escapeHtml(course.name)}</span><div class="bar-track"><div class="bar" style="width:${Math.max(4, Math.min(100, courseModules * 17 + courseLogs * 8))}%"></div></div><b>${courseModules}M / ${courseLogs}L</b></div>`; }).join("") : `<p class="subtle">Add courses to see course tracking.</p>`}</section>`;
    }

    function render() {
        const available = page === "admin" ? adminViews : staffViews;
        if (!available.includes(currentView)) currentView = "dashboard";
        document.getElementById("page-title").textContent = viewLabels[currentView];
        document.querySelectorAll("[data-view]").forEach((link) => link.classList.toggle("active", link.dataset.view === currentView));
        if (currentView === "dashboard") appRoot.innerHTML = dashboard();
        else if (definitions[currentView]) appRoot.innerHTML = managementView(currentView);
        else if (currentView === "logs") appRoot.innerHTML = logsView();
        else if (currentView === "schedule") {
            const ownSchedules = db.schedules.filter((item) => item.staffId === user.staffId).sort((a, b) => `${a.date}${a.time}`.localeCompare(`${b.date}${b.time}`));
            appRoot.innerHTML = `<div class="page-heading"><div><h2>My assigned schedule</h2><p class="subtle">Your upcoming courses and teaching sessions.</p></div></div>${scheduleRows(ownSchedules, false)}`;
        } else if (currentView === "reports") appRoot.innerHTML = reportsView();
    }

    document.addEventListener("click", (event) => {
        const nav = event.target.closest("[data-view]");
        if (nav) {
            event.preventDefault();
            currentView = nav.dataset.view;
            searchText = "";
            location.hash = currentView;
            render();
            document.getElementById("sidebar").classList.remove("open");
            return;
        }
        const go = event.target.closest("[data-go]");
        if (go) { currentView = go.dataset.go; location.hash = currentView; render(); return; }
        const add = event.target.closest("[data-add]");
        if (add) { openForm(add.dataset.add); return; }
        if (event.target.closest("[data-add-log]")) { openLogForm(); return; }
        const edit = event.target.closest("[data-edit]");
        if (edit) {
            const [collection, id] = edit.dataset.edit.split(":");
            openForm(collection, byId(db[collection], id));
            return;
        }
        const remove = event.target.closest("[data-delete]");
        if (remove) {
            const [collection, id] = remove.dataset.delete.split(":");
            if (!confirm("Delete this record? Related schedules or logs may refer to it.")) return;
            db[collection] = db[collection].filter((row) => row.id !== id);
            persist();
            notify("Record deleted.");
            return;
        }
        const review = event.target.closest("[data-review]");
        if (review) {
            const log = byId(db.logs, review.dataset.review);
            const decision = review.dataset.decision;
            const remarks = prompt(`${decision} remarks (optional):`, "");
            if (remarks === null) return;
            log.status = decision;
            log.reviewRemarks = remarks.trim();
            persist();
            notify(`Log ${decision.toLowerCase()}.`);
            return;
        }
        if (event.target.closest("#export-csv")) exportCsv();
        if (event.target.closest("#logout-button")) {
            sessionStorage.removeItem(SESSION_KEY);
            location.href = "Login.html";
        }
    });

    appRoot.addEventListener("input", (event) => {
        if (event.target.id === "search") {
            searchText = event.target.value;
            const caret = event.target.selectionStart;
            render();
            const input = document.getElementById("search");
            input.focus();
            input.setSelectionRange(caret, caret);
        }
    });
    document.getElementById("menu-toggle")?.addEventListener("click", () => document.getElementById("sidebar").classList.toggle("open"));
    window.addEventListener("hashchange", () => { currentView = location.hash.slice(1) || "dashboard"; render(); });

    function exportCsv() {
        const columns = ["staff", "date", "course", "module", "topic", "hours", "attendance", "status", "remarks", "review remarks"];
        const rows = db.logs.map((log) => {
            const schedule = byId(db.schedules, log.scheduleId);
            return [staffName(log.staffId), log.date, courseName(schedule?.courseId), moduleName(schedule?.moduleId), log.topic, log.hours, log.attendance, log.status, log.remarks, log.reviewRemarks];
        });
        const csvCell = (value) => `"${String(value ?? "").replace(/"/g, '""')}"`;
        const csv = [columns, ...rows].map((row) => row.map(csvCell).join(",")).join("\r\n");
        const link = document.createElement("a");
        link.href = URL.createObjectURL(new Blob(["\uFEFF", csv], { type: "text/csv;charset=utf-8" }));
        link.download = "sunbeam-course-management-report.csv";
        link.click();
        URL.revokeObjectURL(link.href);
    }

    render();
})();

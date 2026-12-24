window.SunbeamDB = (() => {
  const DB_KEY = "sunbeam_portal_db_v1";
  const SESSION_KEY = "sunbeam_portal_session_v1";

  function todayISO() {
    const d = new Date();
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, "0");
    const day = String(d.getDate()).padStart(2, "0");
    return `${y}-${m}-${day}`;
  }

  function createSeedData() {
    const today = todayISO();
    return {
      staff: [
        {
          id: "STF-101",
          name: "Dr. Aarav Mehta",
          email: "faculty@sunbeam.edu",
          password: "staff123",
          role: "staff",
          department: "Computer Science",
          designation: "Senior Lecturer",
        },
        {
          id: "STF-102",
          name: "Prof. Priya Sharma",
          email: "priya.sharma@sunbeam.edu",
          password: "staff123",
          role: "staff",
          department: "Data Science",
          designation: "Assistant Professor",
        },
        {
          id: "ADM-001",
          name: "Rohan Deshmukh",
          email: "coordinator@sunbeam.edu",
          password: "admin123",
          role: "admin",
          department: "Academic Coordination",
          designation: "Course Coordinator",
        },
      ],
      courses: [
        {
          id: "CRS-201",
          code: "CS-301",
          title: "Full Stack Web Engineering",
          batch: "Batch A (2026)",
          modules: "HTML/CSS, JavaScript, REST APIs, Deployment",
          totalHours: 48,
        },
        {
          id: "CRS-202",
          code: "DS-204",
          title: "Database Management Systems",
          batch: "Batch B (2026)",
          modules: "ER Modeling, SQL, Indexing, Transactions",
          totalHours: 36,
        },
        {
          id: "CRS-203",
          code: "CS-315",
          title: "Cloud & DevOps Fundamentals",
          batch: "Batch A (2026)",
          modules: "Linux, Docker, CI/CD, Monitoring",
          totalHours: 32,
        },
      ],
      schedules: [
        {
          id: "SCH-1",
          date: today,
          time: "09:30",
          courseId: "CRS-201",
          staffEmail: "faculty@sunbeam.edu",
          module: "REST APIs & Async Fetch",
          room: "Lab 204",
          hours: 2,
        },
        {
          id: "SCH-2",
          date: today,
          time: "11:45",
          courseId: "CRS-202",
          staffEmail: "faculty@sunbeam.edu",
          module: "SQL Joins & Subqueries",
          room: "Room 108",
          hours: 1.5,
        },
        {
          id: "SCH-3",
          date: today,
          time: "14:00",
          courseId: "CRS-203",
          staffEmail: "priya.sharma@sunbeam.edu",
          module: "Docker Containers Basics",
          room: "Lab 301",
          hours: 2,
        },
        {
          id: "SCH-4",
          date: today,
          time: "16:15",
          courseId: "CRS-201",
          staffEmail: "faculty@sunbeam.edu",
          module: "Mini Project Code Review",
          room: "Lab 204",
          hours: 1.5,
        },
      ],
      logs: [
        {
          id: "LOG-1001",
          date: today,
          courseId: "CRS-201",
          staffEmail: "faculty@sunbeam.edu",
          topic: "Semantic HTML5 Forms & Accessibility",
          hours: 2,
          attendance: 38,
          notes: "Completed live form validation exercise.",
          status: "Approved",
          remark: "Well documented. Attendance sheet matches.",
          updatedAt: new Date().toISOString(),
        },
        {
          id: "LOG-1002",
          date: today,
          courseId: "CRS-202",
          staffEmail: "faculty@sunbeam.edu",
          topic: "Normalization (1NF to BCNF) Walkthrough",
          hours: 1.5,
          attendance: 34,
          notes: "Solved 3 case studies in class.",
          status: "Pending",
          remark: "",
          updatedAt: new Date().toISOString(),
        },
        {
          id: "LOG-1003",
          date: today,
          courseId: "CRS-203",
          staffEmail: "priya.sharma@sunbeam.edu",
          topic: "Linux File Permissions & Shell Scripting",
          hours: 2,
          attendance: 31,
          notes: "Covered chmod, chown, and cron basics.",
          status: "Pending",
          remark: "",
          updatedAt: new Date().toISOString(),
        },
        {
          id: "LOG-1004",
          date: today,
          courseId: "CRS-201",
          staffEmail: "faculty@sunbeam.edu",
          topic: "CSS Grid & Responsive Layouts Lab",
          hours: 3,
          attendance: 36,
          notes: "Students built a 4-column workflow grid.",
          status: "Rejected",
          remark: "Please specify exact lab batch number in notes.",
          updatedAt: new Date().toISOString(),
        },
      ],
      audit: [
        {
          id: "AUD-1",
          timestamp: new Date().toISOString(),
          actor: "Rohan Deshmukh",
          action: "Approved log LOG-1001 (Semantic HTML5 Forms & Accessibility)",
        },
        {
          id: "AUD-2",
          timestamp: new Date().toISOString(),
          actor: "Rohan Deshmukh",
          action: "Rejected log LOG-1004 with remark: specify lab batch number",
        },
      ],
    };
  }

  function load() {
    const raw = localStorage.getItem(DB_KEY);
    if (!raw) {
      const seed = createSeedData();
      save(seed);
      return seed;
    }
    try {
      return JSON.parse(raw);
    } catch {
      const seed = createSeedData();
      save(seed);
      return seed;
    }
  }

  function save(db) {
    localStorage.setItem(DB_KEY, JSON.stringify(db));
  }

  function resetDemo() {
    const seed = createSeedData();
    save(seed);
    return seed;
  }

  function addAudit(db, actor, action) {
    db.audit.unshift({
      id: "AUD-" + Date.now(),
      timestamp: new Date().toISOString(),
      actor,
      action,
    });
  }

  function authenticate(email, password, expectedRole) {
    const db = load();
    const user = db.staff.find(
      (u) => u.email.toLowerCase() === email.trim().toLowerCase()
    );
    if (!user) {
      return { ok: false, message: "No account found for that email or ID." };
    }
    if (user.password !== password) {
      return { ok: false, message: "Incorrect password. Please try again." };
    }
    if (expectedRole && user.role !== expectedRole) {
      const needed =
        user.role === "admin" ? "Admin / Coordinator" : "Staff";
      return {
        ok: false,
        message: `This account belongs to ${needed}. Switch the role tab above.`,
      };
    }

    const session = {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
      department: user.department,
      designation: user.designation,
      loginAt: new Date().toISOString(),
    };
    sessionStorage.setItem(SESSION_KEY, JSON.stringify(session));
    return { ok: true, user: session };
  }

  function getSession() {
    const raw = sessionStorage.getItem(SESSION_KEY);
    if (!raw) return null;
    try {
      return JSON.parse(raw);
    } catch {
      return null;
    }
  }

  function requireAuth(role) {
    const session = getSession();
    if (!session || (role && session.role !== role)) {
      window.location.href = "index.html";
      return null;
    }
    return session;
  }

  function logout() {
    sessionStorage.removeItem(SESSION_KEY);
    window.location.href = "index.html";
  }

  function escapeHtml(value) {
    return String(value ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function exportCSV(filename, headers, rows) {
    const escapeCell = (val) => {
      const str = String(val ?? "").replace(/"/g, '""');
      return `"${str}"`;
    };
    const lines = [
      headers.map(escapeCell).join(","),
      ...rows.map((r) => r.map(escapeCell).join(",")),
    ];
    const blob = new Blob([lines.join("\n")], {
      type: "text/csv;charset=utf-8;",
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  }

  function formatDateTime(iso) {
    try {
      return new Date(iso).toLocaleString([], {
        month: "short",
        day: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      });
    } catch {
      return iso;
    }
  }

  return {
    todayISO,
    load,
    save,
    resetDemo,
    addAudit,
    authenticate,
    getSession,
    requireAuth,
    logout,
    escapeHtml,
    exportCSV,
    formatDateTime,
  };
})();
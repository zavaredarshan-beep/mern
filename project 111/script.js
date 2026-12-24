document.addEventListener("DOMContentLoaded", () => {
  const roleConfig = {
    staff: {
      label: "Staff Email or ID",
      placeholder: "faculty@sunbeam.edu",
      defaultEmail: "faculty@sunbeam.edu",
      submitText: "Open Staff Portal",
      helperText:
        "Demo Staff: faculty@sunbeam.edu / staff123 — submit daily logs and view schedules.",
    },
    admin: {
      label: "Admin / Coordinator Email or ID",
      placeholder: "coordinator@sunbeam.edu",
      defaultEmail: "coordinator@sunbeam.edu",
      submitText: "Open Admin Portal",
      helperText:
        "Demo Admin: coordinator@sunbeam.edu / admin123 — manage setup and approve logs.",
    },
  };

  let currentRole = "staff";

  const signinCard = document.getElementById("signinCard");
  const roleButtons = document.querySelectorAll(".role-btn");
  const emailLabel = document.getElementById("emailLabel");
  const emailInput = document.getElementById("emailInput");
  const passwordInput = document.getElementById("passwordInput");
  const submitBtnText = document.getElementById("submitBtnText");
  const roleHelperText = document.getElementById("roleHelperText");
  const signinForm = document.getElementById("signinForm");
  const formFeedback = document.getElementById("formFeedback");
  const togglePasswordBtn = document.getElementById("togglePasswordBtn");
  const eyeIcon = document.getElementById("eyeIcon");
  const headerSignInBtn = document.getElementById("headerSignInBtn");
  const workspaceButtons = document.querySelectorAll("[data-select-role]");

  const resetModal = document.getElementById("resetModal");
  const resetPasswordTrigger = document.getElementById("resetPasswordTrigger");
  const closeModalBtn = document.getElementById("closeModalBtn");
  const cancelResetBtn = document.getElementById("cancelResetBtn");
  const resetForm = document.getElementById("resetForm");
  const resetEmail = document.getElementById("resetEmail");
  const resetFeedback = document.getElementById("resetFeedback");

  function setFeedback(element, message, type = "") {
    element.textContent = message;
    element.className = "form-feedback" + (type ? ` ${type}` : "");
  }

  function switchRole(role) {
    if (!roleConfig[role]) return;
    currentRole = role;
    const config = roleConfig[role];

    roleButtons.forEach((btn) => {
      const isActive = btn.dataset.role === role;
      btn.classList.toggle("active", isActive);
      btn.setAttribute("aria-selected", String(isActive));
    });

    emailLabel.textContent = config.label;
    emailInput.placeholder = config.placeholder;
    emailInput.value = config.defaultEmail;
    passwordInput.value = "";
    submitBtnText.textContent = config.submitText;
    roleHelperText.textContent = config.helperText;
    setFeedback(formFeedback, "");
  }

  function focusSignInCard(role = null) {
    if (role) switchRole(role);
    signinCard.scrollIntoView({ behavior: "smooth", block: "center" });
    signinCard.classList.add("highlight");
    setTimeout(() => passwordInput.focus(), 350);
    setTimeout(() => signinCard.classList.remove("highlight"), 1600);
  }

  roleButtons.forEach((btn) => {
    btn.addEventListener("click", () => switchRole(btn.dataset.role));
  });

  headerSignInBtn.addEventListener("click", () => focusSignInCard());
  workspaceButtons.forEach((btn) => {
    btn.addEventListener("click", () => focusSignInCard(btn.dataset.selectRole));
  });

  togglePasswordBtn.addEventListener("click", () => {
    const isHidden = passwordInput.type === "password";
    passwordInput.type = isHidden ? "text" : "password";
    togglePasswordBtn.setAttribute("aria-pressed", String(isHidden));
    togglePasswordBtn.setAttribute(
      "aria-label",
      isHidden ? "Hide password" : "Show password"
    );
    eyeIcon.innerHTML = isHidden
      ? `<path d="M17.94 17.94A10.94 10.94 0 0 1 12 19c-6.5 0-10-7-10-7a21.8 21.8 0 0 1 5.06-5.94"/>
         <path d="M9.9 4.24A9.12 9.12 0 0 1 12 4c6.5 0 10 7 10 7a21.8 21.8 0 0 1-2.16 3.19"/>
         <path d="M14.12 14.12a3 3 0 1 1-4.24-4.24"/>
         <line x1="1" y1="1" x2="23" y2="23"/>`
      : `<path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7Z" />
         <circle cx="12" cy="12" r="3" />`;
  });

  signinForm.addEventListener("submit", (event) => {
    event.preventDefault();
    const email = emailInput.value.trim();
    const password = passwordInput.value;

    if (!email || !password) {
      setFeedback(formFeedback, "Please enter both email and password.", "error");
      return;
    }

    const result = SunbeamDB.authenticate(email, password, currentRole);
    if (!result.ok) {
      setFeedback(formFeedback, result.message, "error");
      return;
    }

    const target = result.user.role === "admin" ? "admin.html" : "staff.html";
    setFeedback(formFeedback, `Welcome, ${result.user.name}. Redirecting...`, "success");
    setTimeout(() => {
      window.location.href = target;
    }, 450);
  });

  // Reset Password Modal
  function openModal() {
    resetModal.hidden = false;
    resetEmail.value = emailInput.value.trim();
    setFeedback(resetFeedback, "");
    resetEmail.focus();
  }

  function closeModal() {
    resetModal.hidden = true;
    resetPasswordTrigger.focus();
  }

  resetPasswordTrigger.addEventListener("click", openModal);
  closeModalBtn.addEventListener("click", closeModal);
  cancelResetBtn.addEventListener("click", closeModal);
  resetModal.addEventListener("click", (e) => {
    if (e.target === resetModal) closeModal();
  });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && !resetModal.hidden) closeModal();
  });

  resetForm.addEventListener("submit", (e) => {
    e.preventDefault();
    const targetEmail = resetEmail.value.trim();
    if (!targetEmail || !targetEmail.includes("@")) {
      setFeedback(resetFeedback, "Please enter a valid institutional email.", "error");
      return;
    }
    setFeedback(
      resetFeedback,
      `Demo mode: password for Staff is "staff123" and Admin is "admin123".`,
      "success"
    );
  });

  // Populate initial helper text with demo credentials
  switchRole("staff");
});
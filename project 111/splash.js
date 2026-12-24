(() => {
  const intro = document.getElementById("logoIntro");
  if (!intro) return;

  const body = document.body;
  const holdDuration = 2300;
  const fadeDuration = 560;
  let removed = false;

  function revealLoginPage() {
    if (removed) return;
    removed = true;
    intro.remove();
    body.classList.remove("intro-active");
  }

  window.setTimeout(() => {
    intro.classList.add("is-exiting");
    window.setTimeout(revealLoginPage, fadeDuration + 80);
  }, holdDuration);

  intro.addEventListener("transitionend", (event) => {
    if (event.target === intro && event.propertyName === "opacity") revealLoginPage();
  });
})();

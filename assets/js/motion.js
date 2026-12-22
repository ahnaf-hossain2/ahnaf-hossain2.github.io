// Scroll-linked behaviour: reveal on scroll, active nav link, progress line,
// pointer light on glass cards and the hero parallax. All of it is skipped or
// reduced when the visitor asks for less motion.

const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
const finePointer = window.matchMedia("(hover: hover) and (pointer: fine)");

export function initReveal() {
  if (reduceMotion.matches || !("IntersectionObserver" in window)) return;
  const items = document.querySelectorAll(".reveal");
  const observer = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      entry.target.classList.add("is-in");
      observer.unobserve(entry.target);
    }
  }, { rootMargin: "0px 0px -8% 0px", threshold: 0.08 });
  // Only hide things once we know they will be revealed again.
  document.documentElement.classList.add("reveal-ready");
  items.forEach((item) => observer.observe(item));
}

export function initNav() {
  const links = [...document.querySelectorAll(".site-nav__link")];
  const byId = new Map(links.map((link) => [link.getAttribute("href").slice(1), link]));
  const nav = document.querySelector(".site-nav");

  const setCurrent = (id) => {
    links.forEach((link) => {
      if (byId.get(id) === link) link.setAttribute("aria-current", "location");
      else link.removeAttribute("aria-current");
    });
    // On phones the nav scrolls sideways: keep the current link in view.
    const active = byId.get(id);
    if (active && nav && nav.scrollWidth > nav.clientWidth) {
      const left = active.offsetLeft - (nav.clientWidth - active.offsetWidth) / 2;
      nav.scrollTo({ left, behavior: reduceMotion.matches ? "auto" : "smooth" });
    }
  };

  if ("IntersectionObserver" in window) {
    const observer = new IntersectionObserver((entries) => {
      for (const entry of entries) {
        if (entry.isIntersecting) setCurrent(entry.target.id);
      }
    }, { rootMargin: "-40% 0px -55% 0px" });
    ["top", ...byId.keys()].forEach((id) => {
      const section = document.getElementById(id);
      if (section) observer.observe(section);
    });
  }

  // Scroll progress line under the header.
  const bar = document.querySelector(".site-header__progress");
  if (!bar) return;
  let ticking = false;
  const update = () => {
    const max = document.documentElement.scrollHeight - window.innerHeight;
    const value = max > 0 ? Math.min(1, window.scrollY / max) : 0;
    document.documentElement.style.setProperty("--progress", value.toFixed(4));
    ticking = false;
  };
  window.addEventListener("scroll", () => {
    if (!ticking) { ticking = true; requestAnimationFrame(update); }
  }, { passive: true });
  update();
}

export function initPointer() {
  if (!finePointer.matches) return;

  // Soft light that follows the pointer inside glass cards.
  document.addEventListener("pointermove", (event) => {
    const spot = event.target instanceof Element ? event.target.closest(".spot") : null;
    if (!spot) return;
    const rect = spot.getBoundingClientRect();
    spot.style.setProperty("--mx", `${event.clientX - rect.left}px`);
    spot.style.setProperty("--my", `${event.clientY - rect.top}px`);
  }, { passive: true });

  // A small parallax on the hero portrait.
  const hero = document.querySelector("[data-parallax]");
  if (!hero || reduceMotion.matches) return;
  const area = document.querySelector(".hero");
  area.addEventListener("pointermove", (event) => {
    const rect = area.getBoundingClientRect();
    const x = (event.clientX - rect.left) / rect.width - 0.5;
    const y = (event.clientY - rect.top) / rect.height - 0.5;
    hero.style.setProperty("--px", x.toFixed(3));
    hero.style.setProperty("--py", y.toFixed(3));
  }, { passive: true });
  area.addEventListener("pointerleave", () => {
    hero.style.setProperty("--px", "0");
    hero.style.setProperty("--py", "0");
  });
}

export function initClock() {
  const year = document.getElementById("year");
  if (year) year.textContent = String(new Date().getFullYear());

  const wrap = document.getElementById("local-time-wrap");
  const time = document.getElementById("local-time");
  if (!wrap || !time) return;
  try {
    const format = new Intl.DateTimeFormat("en", { hour: "numeric", minute: "2-digit", timeZone: "Asia/Dhaka" });
    const tick = () => {
      const now = new Date();
      time.textContent = format.format(now);
      time.setAttribute("datetime", now.toISOString());
    };
    tick();
    wrap.hidden = false;
    window.setInterval(tick, 30000);
  } catch (e) { /* time zones unsupported: leave the clock hidden */ }
}

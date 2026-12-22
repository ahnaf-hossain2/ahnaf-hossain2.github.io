// Light/dark theme: follows the system until the visitor picks one.

const root = document.documentElement;
const systemDark = window.matchMedia("(prefers-color-scheme: dark)");

const isDark = () => {
  const chosen = root.getAttribute("data-theme");
  return chosen ? chosen === "dark" : systemDark.matches;
};

export function initTheme() {
  const button = document.getElementById("theme-toggle");
  if (!button) return;

  const sync = () => button.setAttribute("aria-pressed", String(isDark()));
  sync();

  button.addEventListener("click", () => {
    const next = isDark() ? "light" : "dark";
    root.classList.add("theme-fade");
    root.setAttribute("data-theme", next);
    try { localStorage.setItem("theme", next); } catch (e) { /* storage can be blocked */ }
    sync();
    window.setTimeout(() => root.classList.remove("theme-fade"), 450);
  });

  systemDark.addEventListener("change", sync);
}

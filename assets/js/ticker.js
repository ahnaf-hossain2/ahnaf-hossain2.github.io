// Technology ticker: pause button, and a caption that says where each
// technology has been used. Pauses on hover through CSS.

const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

export function initTicker() {
  const ticker = document.getElementById("ticker");
  const caption = document.getElementById("ticker-caption");
  const toggle = document.getElementById("ticker-toggle");
  if (!ticker || !caption) return;

  const idle = caption.textContent;
  const items = [...ticker.querySelectorAll(".ticker__item")];

  const show = (item) => {
    const name = item.firstChild.textContent.trim();
    items.forEach((other) => other.classList.toggle("is-active", other.firstChild.textContent === item.firstChild.textContent));
    const label = document.createElement("strong");
    label.textContent = name;
    caption.replaceChildren(label, `used in ${item.dataset.use}.`);
  };
  const clear = () => {
    items.forEach((item) => item.classList.remove("is-active"));
    caption.textContent = idle;
  };

  items.forEach((item) => {
    item.addEventListener("pointerenter", () => show(item));
    item.addEventListener("pointerleave", clear);
    item.addEventListener("click", () => show(item));
  });

  if (!toggle) return;
  const text = toggle.querySelector(".ticker__toggle-text");
  const apply = () => { toggle.hidden = reduceMotion.matches; };
  apply();
  reduceMotion.addEventListener("change", apply);

  toggle.addEventListener("click", () => {
    const paused = ticker.classList.toggle("is-paused");
    text.textContent = paused ? "Play animation" : "Pause animation";
  });
}

// Entry point. Each feature is its own module and is started on its own, so
// one failing feature never stops the others. The page works without any of it.

import { initTheme } from "./theme.js";
import { initReveal, initNav, initPointer, initClock } from "./motion.js";
import { initTicker } from "./ticker.js";
import { initContact } from "./contact.js";
import { initTaskflowDemo } from "./taskflow-demo.js";

const start = (name, fn) => {
  try { fn(); } catch (error) { console.error(`Could not start ${name}`, error); }
};

start("theme", initTheme);
start("clock", initClock);
start("navigation", initNav);
start("pointer effects", initPointer);
start("ticker", initTicker);
start("contact", initContact);
start("TaskFlow demo", initTaskflowDemo);
start("reveal", initReveal);

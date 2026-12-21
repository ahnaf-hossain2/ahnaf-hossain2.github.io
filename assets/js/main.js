/* Small enhancements. The page works without this file:
   theme toggle, Dhaka clock, current-section highlight and the footer year. */
(function () {
  "use strict";

  var root = document.documentElement;
  var darkQuery = window.matchMedia("(prefers-color-scheme: dark)");

  /* Theme toggle. No saved choice means the system setting decides. */
  var button = document.getElementById("theme-toggle");

  function savedTheme() {
    try {
      var value = localStorage.getItem("theme");
      return value === "light" || value === "dark" ? value : null;
    } catch (e) {
      return null;
    }
  }

  function currentTheme() {
    return root.getAttribute("data-theme") || (darkQuery.matches ? "dark" : "light");
  }

  function showState() {
    if (button) button.setAttribute("aria-pressed", String(currentTheme() === "dark"));
  }

  if (button) {
    button.addEventListener("click", function () {
      var next = currentTheme() === "dark" ? "light" : "dark";
      root.setAttribute("data-theme", next);
      try { localStorage.setItem("theme", next); } catch (e) {}
      showState();
    });
    showState();
  }

  if (darkQuery.addEventListener) {
    darkQuery.addEventListener("change", function () {
      if (!savedTheme()) {
        root.removeAttribute("data-theme");
        showState();
      }
    });
  }

  /* Local time in Dhaka, shown next to the location. */
  var timeEl = document.getElementById("local-time");
  var timeWrap = document.getElementById("local-time-wrap");

  function updateTime() {
    try {
      timeEl.textContent = new Intl.DateTimeFormat("en-US", {
        hour: "numeric",
        minute: "2-digit",
        timeZone: "Asia/Dhaka"
      }).format(new Date());
      timeWrap.hidden = false;
    } catch (e) {
      timeWrap.hidden = true;
    }
  }

  if (timeEl && timeWrap) {
    updateTime();
    setInterval(updateTime, 30000);
  }

  /* Footer year. */
  var year = document.getElementById("year");
  if (year) year.textContent = String(new Date().getFullYear());

  /* Mark the nav link for the section on screen. */
  var links = Array.prototype.slice.call(document.querySelectorAll(".site-nav a[href^='#']"));
  var linkById = {};
  links.forEach(function (link) { linkById[link.getAttribute("href").slice(1)] = link; });

  if ("IntersectionObserver" in window) {
    var observer = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        links.forEach(function (link) { link.removeAttribute("aria-current"); });
        var active = linkById[entry.target.id];
        if (active) active.setAttribute("aria-current", "location");
      });
    }, { rootMargin: "-35% 0px -60% 0px" });

    ["top"].concat(Object.keys(linkById)).forEach(function (id) {
      var section = document.getElementById(id);
      if (section) observer.observe(section);
    });
  }
})();

/* Digitalmade — process map switch */
(function () {
  "use strict";
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* the process map: Hoje / Com IA */
  var map = document.querySelector(".map");
  if (!map) return;
  var buttons = map.querySelectorAll(".switch button");
  var touched = false;

  function set(state) {
    map.setAttribute("data-state", state);
    buttons.forEach(function (b) { b.setAttribute("aria-pressed", String(b.value === state)); });
  }
  buttons.forEach(function (b) {
    b.addEventListener("click", function () { touched = true; set(b.value); });
  });

  // An inline script already put the map in its "before" state during parsing,
  // so it never flashes. It redraws itself once, the page's only motion.
  if (!reduce) {
    set("before");
    var started = false;
    var play = function () {
      if (started) return;
      started = true;
      setTimeout(function () { if (!touched) set("after"); }, 1400);
    };
    if ("IntersectionObserver" in window) {
      var mo = new IntersectionObserver(function (es) {
        if (es[0].isIntersecting) { play(); mo.disconnect(); }
      }, { threshold: 0.5 });
      mo.observe(map);
    } else { play(); }
  }
})();

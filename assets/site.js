/* Digitalmade — process map switch, weld */
(function () {
  "use strict";
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* the weld: the spark's own pixels flicker like a welding arc */
  (function weld() {
    var fig = document.querySelector(".weld-fig");
    if (!fig || reduce || !window.IntersectionObserver) return;
    var img = fig.querySelector("img"), cv = fig.querySelector("canvas"), ctx = cv.getContext("2d");
    var B = 28 / 3, O = 1, POS = [0.3, 0.6];
    var s = 1, ox = 0, oy = 0, cw = 0, ch = 0;

    function fit() {
      var r = window.devicePixelRatio || 1; cw = fig.clientWidth; ch = fig.clientHeight;
      cv.width = Math.round(cw * r); cv.height = Math.round(ch * r);
      ctx.setTransform(r, 0, 0, r, 0, 0);
      s = Math.max(cw / img.naturalWidth, ch / img.naturalHeight);
      ox = (cw - img.naturalWidth * s) * POS[0]; oy = (ch - img.naturalHeight * s) * POS[1];
    }
    function watch(onIn, onOut) {
      new IntersectionObserver(function (es) { es[0].isIntersecting ? onIn() : onOut && onOut(); },
        { threshold: 0.35 }).observe(fig);
    }

    /* the spark's pixels pulse together like a welding arc */
    function arco() {
      var W = img.naturalWidth, H = img.naturalHeight, c = document.createElement("canvas");
      c.width = W; c.height = H; var g = c.getContext("2d"); g.drawImage(img, 0, 0);
      var d = g.getImageData(0, 0, W, H).data, blocks = [], cx = 365, cy = 510;
      for (var gy = 0; gy * B + O < H; gy++) for (var gx = 0; gx * B + O < 700; gx++) {
        var x = Math.round(gx * B + O + B / 2), y = Math.round(gy * B + O + B / 2);
        if (y >= H) continue;
        var k = (y * W + x) * 4, L = 0.3 * d[k] + 0.59 * d[k + 1] + 0.11 * d[k + 2];
        var dist = Math.hypot(x - cx, y - cy);
        if (L > 70 && dist < 330) blocks.push({ gx: gx, gy: gy, w: (L / 255) * Math.max(0, 1 - dist / 330), j: Math.random() });
      }
      var level = 0, target = 0, running = false, last = 0;
      function frame(t) {
        if (!running) return;
        if (t - last > 40) {
          last = t;
          if (Math.random() < 0.18) target = Math.random() < 0.25 ? 1 : 0.2 + Math.random() * 0.5;
          level += (target - level) * 0.35; target *= 0.92;
          ctx.clearRect(0, 0, cw, ch);
          ctx.globalCompositeOperation = "lighter";
          for (var i = 0; i < blocks.length; i++) {
            var b = blocks[i], a = level * b.w * (0.7 + 0.3 * Math.sin(t / 180 + b.j * 6.28));
            if (a < 0.02) continue;
            ctx.fillStyle = "rgba(255,226,190," + Math.min(0.9, a).toFixed(3) + ")";
            ctx.fillRect(ox + (b.gx * B + O) * s, oy + (b.gy * B + O) * s, Math.ceil(B * s), Math.ceil(B * s));
          }
        }
        requestAnimationFrame(frame);
      }
      fit(); window.addEventListener("resize", fit);
      watch(function () { if (!running) { running = true; requestAnimationFrame(frame); } },
            function () { running = false; ctx.clearRect(0, 0, cw, ch); });
    }

    function start() { try { arco(); } catch (e) {} }
    if (img.complete && img.naturalWidth) start(); else img.addEventListener("load", start);
  })();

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

/* Digitalmade — the pixel "d." assembled from hand-placed squares */
(function () {
  "use strict";
  document.documentElement.classList.add("js");

  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ---- nav border on scroll ---- */
  var nav = document.querySelector(".nav");
  if (nav) {
    var onScroll = function () { nav.classList.toggle("scrolled", window.scrollY > 8); };
    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();
  }

  /* ---- reveal on scroll (content is visible without JS) ---- */
  var rv = document.querySelectorAll(".rv");
  if ("IntersectionObserver" in window && !reduce) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); }
      });
    }, { rootMargin: "0px 0px -8% 0px" });
    rv.forEach(function (el) { io.observe(el); });
  } else {
    rv.forEach(function (el) { el.classList.add("in"); });
  }

  /* ---- hero squares ---- */
  var field = document.querySelector(".hero-field");
  if (!field) return;
  var svg = field.querySelector("svg");
  var NS = "http://www.w3.org/2000/svg";

  // The mark on a 12 x 13 grid. k = ink body, t = accent square, g = grey square.
  var MAP = [
    ".ttt.kkk....",
    ".ttt.kkk....",
    ".ttt.kkk....",
    ".....kkk....",
    "..kkkkkk....",
    "..kkkkkk....",
    "kkk..kkk....",
    "kkk..kkk....",
    "kkk..kkk....",
    "kkk..kkk....",
    "kkk..kkk.ggg",
    "kkkkkkkk.ggg",
    "..kkkkkk.ggg"
  ];
  var COLS = 12, ROWS = 13;
  var COLORS = { k: "#16181a", t: "#f1f2ee", g: "#87868a" };

  // seeded random so the composition is the same on every visit
  var seed = 20120;
  function rnd() { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; }

  var cells = [];
  MAP.forEach(function (row, r) {
    row.split("").forEach(function (ch, c) {
      if (ch === ".") return;
      cells.push({ c: c, r: r, color: COLORS[ch], loose: false });
    });
  });
  // a few squares that never join the mark: the metaesquema left on the table
  var looseSpec = [
    [-0.36, -0.30, "#f1f2ee", 1.6], [0.40, -0.36, "#16181a", 0.9], [0.44, 0.06, "#f1f2ee", 0.7],
    [-0.42, 0.34, "#87868a", 1.1], [0.30, 0.42, "#16181a", 0.6], [-0.10, -0.44, "#87868a", 0.8],
    [-0.46, -0.02, "#16181a", 0.55], [0.12, 0.47, "#f1f2ee", 0.9],
    [-0.52, 0.2, "#16181a", 1.3], [-0.5, -0.12, "#87868a", 0.8]
  ];
  looseSpec.forEach(function (l) {
    cells.push({ fx: l[0], fy: l[1], color: l[2], scale: l[3], loose: true });
  });

  cells.forEach(function (cell) {
    var el = document.createElementNS(NS, "rect");
    el.setAttribute("fill", cell.color);
    if (cell.loose && cell.color === "#f1f2ee" && cell.scale > 1) {
      el.setAttribute("fill", "none");
      el.setAttribute("stroke", cell.color);
    }
    svg.appendChild(el);
    cell.el = el;
    // hand-placed residue: a little rotation and drift that never fully straightens
    // clamped so neighbours of the same colour always keep a visible gap
    cell.rest = (rnd() - 0.5) * 9;
    cell.dx = (rnd() - 0.5) * 0.08;
    cell.dy = (rnd() - 0.5) * 0.08;
    cell.size = 0.72 + rnd() * 0.1;
    // scattered start
    cell.sx = rnd(); cell.sy = rnd(); cell.sa = (rnd() - 0.5) * 70;
    cell.delay = rnd() * 0.55 + (cell.loose ? 0 : (cell.r / ROWS) * 0.35);
  });

  var W, H, size, ox, oy;
  function layout() {
    var b = field.getBoundingClientRect();
    W = b.width; H = b.height;
    svg.setAttribute("viewBox", "0 0 " + W + " " + H);
    size = Math.min(W / (COLS + 6), H / (ROWS + 5));
    ox = (W - COLS * size) / 2;
    oy = (H - ROWS * size) / 2;
    cells.forEach(function (cell) {
      var s = cell.loose ? size * cell.scale : size * cell.size;
      cell.s = s;
      cell.el.setAttribute("width", s);
      cell.el.setAttribute("height", s);
      cell.el.setAttribute("x", -s / 2);
      cell.el.setAttribute("y", -s / 2);
      if (cell.loose) {
        cell.el.setAttribute("stroke-width", Math.max(2, size * 0.12));
        cell.tx = W / 2 + cell.fx * W;
        cell.ty = H / 2 + cell.fy * H;
      } else {
        cell.tx = ox + (cell.c + 0.5 + cell.dx) * size;
        cell.ty = oy + (cell.r + 0.5 + cell.dy) * size;
      }
      if (cell.x === undefined) {
        cell.x = cell.sx * W; cell.y = cell.sy * H; cell.a = cell.sa;
        cell.vx = 0; cell.vy = 0; cell.va = 0;
      }
    });
  }

  function draw(cell) {
    cell.el.setAttribute("transform", "translate(" + cell.x.toFixed(2) + " " + cell.y.toFixed(2) + ") rotate(" + cell.a.toFixed(2) + ")");
  }

  layout();

  if (reduce) {
    cells.forEach(function (cell) { cell.x = cell.tx; cell.y = cell.ty; cell.a = cell.rest; draw(cell); });
    window.addEventListener("resize", function () {
      layout();
      cells.forEach(function (cell) { cell.x = cell.tx; cell.y = cell.ty; draw(cell); });
    });
    return;
  }

  cells.forEach(draw);

  var px = -1e4, py = -1e4, t0 = performance.now(), running = true, raf = 0;
  field.addEventListener("pointermove", function (e) {
    var b = field.getBoundingClientRect();
    px = e.clientX - b.left; py = e.clientY - b.top; wake();
  });
  field.addEventListener("pointerleave", function () { px = py = -1e4; wake(); });
  window.addEventListener("resize", function () { layout(); wake(); });

  // pause when the hero is off screen
  var visible = true;
  if ("IntersectionObserver" in window) {
    new IntersectionObserver(function (es) { visible = es[0].isIntersecting; if (visible) wake(); }).observe(field);
  }

  function wake() { if (!running && visible) { running = true; raf = requestAnimationFrame(step); } }

  var last = t0;
  function step(now) {
    var dt = Math.min(0.033, (now - last) / 1000); last = now;
    var t = (now - t0) / 1000;
    var energy = 0;
    var reach = size * 3.2;
    cells.forEach(function (cell) {
      if (t < cell.delay) return;
      // spring toward its place
      var k = 38, d = 9.5;
      var ax = (cell.tx - cell.x) * k - cell.vx * d;
      var ay = (cell.ty - cell.y) * k - cell.vy * d;
      var aa = (cell.rest - cell.a) * k - cell.va * d;
      // the hand nudges nearby squares
      var ddx = cell.x - px, ddy = cell.y - py;
      var dist = Math.sqrt(ddx * ddx + ddy * ddy);
      if (dist < reach && dist > 0.01) {
        var f = (1 - dist / reach) * 2600;
        ax += (ddx / dist) * f;
        ay += (ddy / dist) * f;
        aa += (ddx > 0 ? 1 : -1) * f * 0.12;
      }
      cell.vx += ax * dt; cell.vy += ay * dt; cell.va += aa * dt;
      cell.x += cell.vx * dt; cell.y += cell.vy * dt; cell.a += cell.va * dt;
      energy += Math.abs(cell.vx) + Math.abs(cell.vy) + Math.abs(cell.va) +
        Math.abs(cell.tx - cell.x) + Math.abs(cell.ty - cell.y);
      draw(cell);
    });
    if (t < 1.2 || energy > 2) {
      raf = requestAnimationFrame(step);
    } else {
      running = false;
    }
  }
  raf = requestAnimationFrame(step);
})();

/* Digitalmade — reveals, tilt, process map switch, routing traces, weld */
(function () {
  "use strict";
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* scroll reveals: text is plotted in (left-to-right wipe), lists build item by
     item, figures rise from the drafting table in 3D. Nothing already on screen
     is hidden, and nothing is hidden without JS or with reduced motion. */
  (function reveals() {
    if (reduce || !window.IntersectionObserver) return;
    var TEXT = ".band .head > *, .case-intro .head > *, .pipe-intro > *, .agents > div > *, .about .head > *, .past > p, .answer, .weld-body .head > *";
    var LIST = ".questions > li, .stage, .meta > div, .flow-steps > li, .principles > li, .channels > li, .logos > li";
    var FIG = ".diagram, .pipe-fig, .weld-fig";
    var vh = window.innerHeight, items = [];
    function tag(sel, kind) {
      document.querySelectorAll(sel).forEach(function (el) {
        if (el.dataset.rv || el.getBoundingClientRect().top < vh * 0.92) return;
        el.dataset.rv = kind; items.push(el);
      });
    }
    tag(FIG, "fig"); tag(LIST, "item"); tag(TEXT, "text");
    // stagger siblings that enter together, capped
    items.forEach(function (el) {
      if (el.dataset.rv !== "item" && el.dataset.rv !== "text") return;
      var i = 0, p = el.previousElementSibling;
      while (p && i < 6) { if (p.dataset.rv) i++; p = p.previousElementSibling; }
      el.style.transitionDelay = (i * 80) + "ms";
    });
    // Clipped elements report no visible area, so watch each one's container
    // (figures are only transformed, so they watch themselves).
    function show(el) {
      el.classList.add("rv-in");
      // once settled, drop the reveal state so hover tilt and layout are untouched
      setTimeout(function () { el.classList.remove("rv", "rv-in"); el.style.transitionDelay = ""; }, 1800);
    }
    var groups = new Map();
    items.forEach(function (el) {
      el.classList.add("rv");
      var key = el.dataset.rv === "fig" ? el : el.parentElement;
      if (!groups.has(key)) groups.set(key, []);
      groups.get(key).push(el);
    });
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        if (!e.isIntersecting) return;
        io.unobserve(e.target);
        (groups.get(e.target) || []).forEach(show);
      });
    }, { rootMargin: "0px 0px -8% 0px", threshold: 0 });
    groups.forEach(function (_, key) { io.observe(key); });
  })();

  /* pointer tilt: drawn figures lean slightly toward the pointer (desktop only) */
  (function tilt() {
    if (reduce || !window.matchMedia("(hover: hover) and (pointer: fine)").matches) return;
    document.querySelectorAll(".map, .diagram, .pipe-fig").forEach(function (el) {
      var raf = 0;
      el.addEventListener("pointermove", function (e) {
        cancelAnimationFrame(raf);
        raf = requestAnimationFrame(function () {
          var r = el.getBoundingClientRect(), x = (e.clientX - r.left) / r.width - 0.5, y = (e.clientY - r.top) / r.height - 0.5;
          el.style.setProperty("--ry", (x * 3).toFixed(2) + "deg");
          el.style.setProperty("--rx", (-y * 3).toFixed(2) + "deg");
        });
      });
      el.addEventListener("pointerleave", function () {
        cancelAnimationFrame(raf); el.style.setProperty("--ry", "0deg"); el.style.setProperty("--rx", "0deg");
      });
    });
  })();

  /* routing traces and small UML figures, plotted on the drafting grid around the content */
  (function traces() {
    if (reduce || !window.IntersectionObserver) return;
    var NS = "http://www.w3.org/2000/svg", G = 24, V = 110, HOLD = 1400;
    var KEEP = "h1,h2,h3,p,ul,ol,dl,figure,.map,.actions,.case-logo";
    var D = [[1, 0], [0, 1], [-1, 0], [0, -1]];

    document.querySelectorAll(".sheet").forEach(function (sec) {
      var svg = document.createElementNS(NS, "svg");
      svg.setAttribute("class", "traces"); svg.setAttribute("aria-hidden", "true");
      sec.insertBefore(svg, sec.firstChild);
      var live = [], on = false, next = 0, raf = 0;

      function keepouts() {
        var o = sec.getBoundingClientRect();
        return Array.prototype.map.call(sec.querySelectorAll(KEEP), function (el) {
          var r = el.getBoundingClientRect();
          return [r.left - o.left - 14, r.top - o.top - 14, r.right - o.left + 14, r.bottom - o.top + 14];
        });
      }
      function blocked(x, y, ko, W, H) {
        if (x < G || y < G || x > W - G || y > H - G) return true;
        for (var i = 0; i < ko.length; i++) { var k = ko[i]; if (x > k[0] && x < k[2] && y > k[1] && y < k[3]) return true; }
        for (var j = 0; j < live.length; j++) if (live[j].cells[x + "," + y]) return true;
        return false;
      }
      function plan() {
        var W = sec.clientWidth, H = sec.clientHeight, ko = keepouts();
        for (var tries = 0; tries < 80; tries++) {
          var x = G * (1 + Math.floor(Math.random() * (W / G - 2))), y = G * (1 + Math.floor(Math.random() * (H / G - 2)));
          if (blocked(x, y, ko, W, H)) continue;
          var pts = [[x, y]], cells = {}, n = 0, d = (Math.random() * 4) | 0, ok = true, segs = 2 + ((Math.random() * 3) | 0);
          cells[x + "," + y] = 1;
          for (var s = 0; s < segs && ok; s++) {
            var len = 2 + ((Math.random() * 6) | 0);
            for (var i = 0; i < len; i++) {
              x += D[d][0] * G; y += D[d][1] * G;
              if (blocked(x, y, ko, W, H) || cells[x + "," + y]) { ok = false; break; }
              cells[x + "," + y] = 1; n++;
            }
            pts.push([x, y]); d = (d + (Math.random() < 0.5 ? 1 : 3)) % 4;
          }
          if (ok && n >= 6) return { pts: pts, cells: cells, L: n * G };
        }
        return null;
      }
      function el(tag, cls) { var e = document.createElementNS(NS, tag); e.setAttribute("class", cls); svg.appendChild(e); return e; }
      /* small UML-style figures, in grid cells: [type, w, h, parts]; parts are
         ["l", points] solid line, ["d", points] dashed line, ["h", points] filled head */
      var GLYPHS = [
        ["class", 4, 9, [
          ["l", [[0,0],[4,0],[4,3],[0,3],[0,0]]], ["l", [[0,1],[4,1]]],
          ["l", [[0.4,1.7],[2.8,1.7]]], ["l", [[0.4,2.35],[2.1,2.35]]],
          ["l", [[2,3],[2.35,3.6],[1.65,3.6],[2,3]]], ["l", [[2,3.6],[2,6]]],
          ["l", [[0,6],[4,6],[4,9],[0,9],[0,6]]], ["l", [[0,7],[4,7]]],
          ["l", [[0.4,7.7],[2.6,7.7]]], ["l", [[0.4,8.35],[3,8.35]]]]],
        ["sequence", 7, 7, [
          ["l", [[0,0],[3,0],[3,1],[0,1],[0,0]]], ["l", [[4,0],[7,0],[7,1],[4,1],[4,0]]],
          ["d", [[1.5,1],[1.5,7]]], ["d", [[5.5,1],[5.5,7]]],
          ["l", [[1.5,2.5],[5.5,2.5]]], ["h", [[5.5,2.5],[5.1,2.32],[5.1,2.68]]],
          ["d", [[5.5,4.5],[1.5,4.5]]], ["l", [[1.85,4.32],[1.5,4.5],[1.85,4.68]]]]],
        ["decision", 7, 6, [
          ["l", [[3,0],[3,1.5]]], ["h", [[3,1.5],[2.82,1.1],[3.18,1.1]]],
          ["l", [[3,1.5],[4,2.5],[3,3.5],[2,2.5],[3,1.5]]],
          ["l", [[3,3.5],[3,5]]], ["h", [[3,5],[2.82,4.6],[3.18,4.6]]],
          ["l", [[4,2.5],[6,2.5],[6,5]]], ["h", [[6,5],[5.82,4.6],[6.18,4.6]]],
          ["l", [[2,5],[4,5],[4,6],[2,6],[2,5]]], ["l", [[5,5],[7,5],[7,6],[5,6],[5,5]]]]]
      ];
      function planGlyph() {
        var W = sec.clientWidth, H = sec.clientHeight, ko = keepouts(), g = GLYPHS[(Math.random() * GLYPHS.length) | 0];
        for (var tries = 0; tries < 60; tries++) {
          var x0 = G * (1 + Math.floor(Math.random() * (W / G - g[1] - 2))), y0 = G * (1 + Math.floor(Math.random() * (H / G - g[2] - 2)));
          var ok = true, cells = {};
          for (var cx = -1; cx <= g[1] + 1 && ok; cx++) for (var cy = -1; cy <= g[2] + 1; cy++) {
            var x = x0 + cx * G, y = y0 + cy * G;
            if (blocked(x, y, ko, W, H)) { ok = false; break; }
            cells[x + "," + y] = 1;
          }
          if (ok) return { g: g, x0: x0, y0: y0, cells: cells };
        }
        return null;
      }
      function spawnGlyph(now) {
        var q = planGlyph(); if (!q) return false;
        var grp = document.createElementNS(NS, "g"); grp.setAttribute("class", "tr-uml"); svg.appendChild(grp);
        var parts = q.g[3], step = 160, draw = 520;
        parts.forEach(function (pt, i) {
          var e = document.createElementNS(NS, pt[0] === "h" ? "path" : "polyline");
          var pts = pt[1].map(function (c) { return (q.x0 + c[0] * G - 0.5).toFixed(1) + "," + (q.y0 + c[1] * G - 0.5).toFixed(1); });
          if (pt[0] === "h") { e.setAttribute("d", "M" + pts.join("L") + "Z"); e.setAttribute("class", "tr-head"); }
          else { e.setAttribute("points", pts.join(" ")); e.setAttribute("class", pt[0] === "d" ? "tr-line tr-dash" : "tr-line"); }
          grp.appendChild(e);
          if (pt[0] === "l") {
            e.setAttribute("pathLength", "1"); e.style.strokeDasharray = "1 1"; e.style.strokeDashoffset = "1";
            e.animate([{ strokeDashoffset: 1 }, { strokeDashoffset: 0 }], { duration: draw, delay: i * step, fill: "forwards", easing: "cubic-bezier(0.16,1,0.3,1)" });
          } else {
            e.style.opacity = "0";
            e.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 400, delay: i * step + 200, fill: "forwards" });
          }
        });
        var end = now + parts.length * step + draw + 3600;
        live.push({ cells: q.cells, kill: function () { grp.remove(); }, render: function (t) {
          if (t > end + 800) { grp.remove(); return false; }
          if (t > end && !grp.style.opacity) { grp.style.transition = "opacity 0.8s"; grp.style.opacity = "0"; }
          return true;
        } });
        return true;
      }
      function spawn(now) {
        if (Math.random() < 0.4 && spawnGlyph(now)) return;
        var p = plan(); if (!p) return;
        p.t0 = now; p.draw = p.L / V * 1000;
        p.line = el("polyline", "tr-line"); p.head = el("path", "tr-head"); p.node = el("rect", "tr-node");
        p.node.setAttribute("x", p.pts[0][0] - 3.5); p.node.setAttribute("y", p.pts[0][1] - 3.5);
        p.node.setAttribute("width", 6); p.node.setAttribute("height", 6);
        p.kill = function () { [p.line, p.head, p.node].forEach(function (e) { e.remove(); }); };
        p.render = function (t) { return render(p, t); };
        live.push(p);
      }
      function at(p, dist) {               // point and direction at a distance along the route
        for (var i = 1; i < p.pts.length; i++) {
          var a = p.pts[i - 1], b = p.pts[i], l = Math.abs(b[0] - a[0]) + Math.abs(b[1] - a[1]);
          var dx = Math.sign(b[0] - a[0]), dy = Math.sign(b[1] - a[1]);
          if (dist <= l || i === p.pts.length - 1) return { x: a[0] + dx * Math.min(dist, l), y: a[1] + dy * Math.min(dist, l), dx: dx, dy: dy, i: i };
          dist -= l;
        }
      }
      function render(p, now) {
        var t = now - p.t0, h = Math.min(p.L, t / 1000 * V);
        var tail = Math.max(0, (t - p.draw - HOLD) / 1000 * V);
        if (tail >= p.L) { [p.line, p.head, p.node].forEach(function (e) { e.remove(); }); return false; }
        var A = at(p, tail), B = at(p, h), pts = [[A.x, A.y]];
        for (var i = A.i; i < B.i; i++) pts.push(p.pts[i]);
        pts.push([B.x, B.y]);
        p.line.setAttribute("points", pts.map(function (q) { return (q[0] - 0.5) + "," + (q[1] - 0.5); }).join(" "));
        var x = B.x - 0.5, y = B.y - 0.5, px = -B.dy, py = B.dx;
        p.head.setAttribute("d", "M" + (x + B.dx * 2) + " " + (y + B.dy * 2) + "L" + (x - B.dx * 6 + px * 3.5) + " " + (y - B.dy * 6 + py * 3.5) +
          "L" + (x - B.dx * 6 - px * 3.5) + " " + (y - B.dy * 6 - py * 3.5) + "Z");
        p.node.style.opacity = tail > 0 ? 0 : 1;
        return true;
      }
      function frame(now) {
        if (!on) return;
        var max = sec.clientWidth > 900 ? 4 : 1;
        if (now > next && live.length < max) { spawn(now); next = now + 1100 + Math.random() * 1900; }
        live = live.filter(function (p) { return p.render(now); });
        raf = requestAnimationFrame(frame);
      }
      new IntersectionObserver(function (es) {
        if (es[0].isIntersecting && !on) { on = true; next = performance.now() + 3200; raf = requestAnimationFrame(frame); }
        else if (!es[0].isIntersecting && on) {
          on = false; cancelAnimationFrame(raf);
          live.forEach(function (p) { p.kill(); }); live = [];
        }
      }).observe(sec);
    });
  })();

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

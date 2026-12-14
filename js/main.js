/* =========================================================
   Keady Van Zandt: Portfolio
   main.js
   ---------------------------------------------------------
   1. Helpers
   2. Header border on scroll
   3. Bouncy letters (data-split)
   4. Scroll-reveal (data-reveal)
   5. Fill the gumball machine
   6. Turn the knob: gumballs roll into the project cards
   7. "Filter by type" filter
   8. Count-up numbers on case studies
   9. Bubble transition: blow up a bubble, then pop it on the next page
  10. Photo viewer: select a photo to see it larger, click anywhere to close
   ========================================================= */
(function () {
  "use strict";

  /* ---------- 1. Helpers ---------- */
  var root = document.documentElement;
  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  // Gumball colors: classic candy. The colors live in the --gum-* variables in
  // styles.css. Decorative only: categories don't have colors.
  var MAIN_TONES = ["grape", "blue", "green", "yellow", "pink", "white"];   // about 14 to 15% each
  var WARM_TONES = ["red", "orange"];                                      // about 6% each, never touching
  var TONES = MAIN_TONES.concat(WARM_TONES);
  function toneColor(key) { return "var(--gum-" + key + ")"; }
  var SVG_NS = "http://www.w3.org/2000/svg";
  var arriving = root.classList.contains("is-arriving");

  function $(sel, ctx) { return (ctx || document).querySelector(sel); }
  function $$(sel, ctx) { return Array.prototype.slice.call((ctx || document).querySelectorAll(sel)); }
  function rand(min, max) { return min + Math.random() * (max - min); }

  // sessionStorage can throw in private browsing, so wrap it.
  function getStore(key) { try { return sessionStorage.getItem(key); } catch (e) { return null; } }
  function setStore(key, value) { try { sessionStorage.setItem(key, value); } catch (e) { /* ignore */ } }
  function removeStore(key) { try { sessionStorage.removeItem(key); } catch (e) { /* ignore */ } }


  /* ---------- 2. Header border on scroll ---------- */
  var header = $(".site-header");
  if (header) {
    var onScroll = function () { header.classList.toggle("is-scrolled", window.scrollY > 8); };
    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();

    // Share the header's real height with the CSS (scroll-padding-top), so
    // keyboard focus never lands underneath it. It grows when the nav wraps.
    var setHeaderHeight = function () {
      document.documentElement.style.setProperty("--header-live", header.offsetHeight + "px");
    };
    setHeaderHeight();
    if ("ResizeObserver" in window) { new ResizeObserver(setHeaderHeight).observe(header); }
    else { window.addEventListener("resize", setHeaderHeight); }
  }


  /* ---------- 3. Bouncy letters ---------- */
  // <h1 data-split>Hi, I'm Keady.</h1> becomes one <span> per letter.
  // The text exists only once: the heading gets an aria-label with the plain
  // text, and the animated letters are hidden from screen readers, so the
  // heading is announced exactly once. With reduced motion, nothing is split.
  $$("[data-split]").forEach(function (el) {
    if (reduceMotion.matches) { return; }
    var text = el.textContent;
    // aria-label only works on the heading itself, not on a span inside it
    var heading = el.closest("h1, h2, h3, h4, h5, h6") || el;
    heading.setAttribute("aria-label", heading.textContent.trim());
    var i = 0;
    var visual = document.createElement("span");
    visual.setAttribute("aria-hidden", "true");

    text.split(" ").forEach(function (word, w) {
      if (w > 0) { visual.appendChild(document.createTextNode(" ")); }
      var wordEl = document.createElement("span");
      wordEl.className = "word";
      Array.prototype.forEach.call(word, function (letter) {
        var c = document.createElement("span");
        c.className = "char";
        c.style.setProperty("--i", i++);
        c.textContent = letter;
        wordEl.appendChild(c);
      });
      visual.appendChild(wordEl);
    });

    el.textContent = "";
    el.appendChild(visual);
    if (arriving) { el.style.setProperty("--split-delay", "380ms"); }
  });


  /* ---------- 4. Scroll-reveal ---------- */
  var revealEls = $$("[data-reveal]");
  var revealCallbacks = [];   // things to run when an element appears (count-ups)

  function show(el) {
    el.classList.add("is-visible");
    revealCallbacks.forEach(function (cb) { cb(el); });
  }

  function startReveal() {
    if (reduceMotion.matches || !("IntersectionObserver" in window)) {
      revealEls.forEach(show);
      return;
    }
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          show(entry.target);
          io.unobserve(entry.target);
        }
      });
    }, { threshold: 0.12, rootMargin: "0px 0px -6% 0px" });
    revealEls.forEach(function (el) { io.observe(el); });
  }


  /* ---------- 5. Fill the gumball machine ---------- */
  var globe = document.getElementById("globe-balls");
  var globeBack = document.getElementById("globe-back");   // a second, darker layer behind, for depth

  function makeCircle(cx, cy, r) {
    var c = document.createElementNS(SVG_NS, "circle");
    c.setAttribute("cx", cx);
    c.setAttribute("cy", cy);
    c.setAttribute("r", r);
    return c;
  }

  // A "bag" of gumball colors in the right proportions for the jar:
  // each main color about 14 to 15%, red and orange about 6% each.
  function makeBag(total) {
    var bag = {};
    var warmEach = Math.max(1, Math.round(total * 0.06));
    WARM_TONES.forEach(function (t) { bag[t] = warmEach; });
    var rest = total - warmEach * WARM_TONES.length;
    var each = Math.floor(rest / MAIN_TONES.length);
    MAIN_TONES.forEach(function (t) { bag[t] = each; });
    // Hand out the leftovers to random main colors
    var extra = MAIN_TONES.slice().sort(function () { return Math.random() - 0.5; });
    for (var k = 0; k < rest - each * MAIN_TONES.length; k++) { bag[extra[k]]++; }
    return bag;
  }

  // Pick a color from the bag that doesn't match a touching neighbor, and
  // never put red or orange next to another red or orange.
  function drawFromBag(bag, neighbors) {
    var warmNear = neighbors.some(function (n) { return WARM_TONES.indexOf(n) !== -1; });
    function options(strict) {
      var list = [];
      Object.keys(bag).forEach(function (t) {
        if (!bag[t]) { return; }
        if (WARM_TONES.indexOf(t) !== -1 && warmNear) { return; }
        if (strict && neighbors.indexOf(t) !== -1) { return; }
        for (var c = 0; c < bag[t]; c++) { list.push(t); }   // weighted by what's left
      });
      return list;
    }
    var list = options(true);
    if (!list.length) { list = options(false); }
    if (!list.length) { list = Object.keys(bag).filter(function (t) { return bag[t]; }); }
    var tone = list[Math.floor(Math.random() * list.length)];
    bag[tone]--;
    return tone;
  }

  // Where gumballs sit: packed from the bottom of the glass up, like real
  // gumballs settling under gravity. Rows are 33 apart and alternate by half a
  // ball (19), and each row holds as many as fit inside the curve of the glass.
  // Returns rows top to bottom: [{ y, xs: [...] }].
  var BALL_R = 19;                    // 38 across, so neighbors touch like real gumballs
  var GLASS_ROOM = 140 - 2 - BALL_R;   // globe radius, minus half the outline, minus a ball
  function globeRows() {
    var rows = [];
    for (var k = 0; k < 7; k++) {
      // This offset puts 3 gumballs on the bottom row, resting on the curve of the
      // glass, and fills the jar to just under the cap (36 gumballs)
      var y = 150 + GLASS_ROOM - 7 - k * 33;
      var shift = k % 2 ? 19 : 0;
      var xs = [];
      for (var m = -4; m <= 4; m++) {
        var x = 150 + shift + m * 38;
        if (Math.hypot(x - 150, y - 150) <= GLASS_ROOM) { xs.push(x); }
      }
      rows.unshift({ y: y, xs: xs });
    }
    return rows;
  }

  // Pour one gumball in: it drops from under the cap, speeds up as it falls,
  // drifts sideways onto the pile, rolls into its spot and settles with a
  // little bounce. Each one gets slightly different timing, so the jar fills
  // unevenly, the way real gumballs do.
  function pourIn(g, x, y, delay) {
    var sx = 150 + (Math.random() * 24 - 12) - x;   // start: just under the cap, near the middle
    var sy = -6 - y;
    var side = sx > 0 ? -1 : 1;
    g.animate([
      { transform: "translate(" + sx + "px," + sy + "px)", easing: "cubic-bezier(.45, 0, .85, .55)" },            // falls, speeding up
      { transform: "translate(" + sx * 0.35 + "px," + (-4) + "px)", offset: 0.62, easing: "cubic-bezier(.25, .6, .4, 1)" },   // lands on the pile beside its spot
      { transform: "translate(" + side * -2 + "px, 2px)", offset: 0.84, easing: "ease-in-out" },                       // rolls in, squishes a touch
      { transform: "translate(0, -1.5px)", offset: 0.93 },                                                       // tiny bounce
      { transform: "none" }
    ], { duration: 820 + Math.random() * 380, delay: delay, fill: "backwards" });
  }

  // The back layer: gumballs deeper in the jar, sitting in the gaps between
  // the front ones (offset half a ball across and a third of a row down), a
  // little smaller and darker so they read as further away. Only the front
  // gumballs leave when the knob turns; the back layer follows them down.
  function fillBack(animate, baseDelay) {
    if (!globeBack) { return; }
    globeBack.textContent = "";
    var spots = [];
    var rows = globeRows();
    rows.forEach(function (r, row) {
      var y = r.y + 11;
      var shift = r.xs.length && (r.xs[0] - 150) % 38 === 0 ? 19 : 0;   // the other half step from the front row
      for (var m = -4; m <= 4; m++) {
        var x = 150 + shift + m * 38;
        if (Math.hypot(x - 150, y - 150) > GLASS_ROOM - 20) { continue; }   // only in the gaps, never peeking out at the sides
        spots.push({ x: x, y: y, row: row });
      }
    });
    var bag = makeBag(spots.length);
    spots.forEach(function (spot) {
      var tone = drawFromBag(bag, []);
      var g = document.createElementNS(SVG_NS, "g");
      g.setAttribute("class", "gumball");
      if (animate) {
        // Faint and behind the pile, so it simply fades in as the rows fill
        g.animate([{ opacity: 0 }, { opacity: 1 }],
          { duration: 500, delay: (baseDelay || 0) + (rows.length - 1 - spot.row) * 100 + 400, fill: "backwards" });
      }
      if (tone === "white") { g.classList.add("is-white"); }
      var ball = makeCircle(spot.x, spot.y, BALL_R);
      ball.setAttribute("fill", "url(#gb-" + tone + ")");
      var gloss = makeCircle(spot.x, spot.y, BALL_R);
      gloss.setAttribute("fill", "url(#gb-gloss)");
      g.appendChild(ball);
      g.appendChild(gloss);
      globeBack.appendChild(g);
    });
    syncBack();
  }

  // Hide back gumballs that would float above the top of the front pile
  function syncBack() {
    if (!globeBack) { return; }
    var tops = $$(".gumball:not(.is-gone)", globe).map(function (g) { return +g.firstChild.getAttribute("cy"); });
    var top = tops.length ? Math.min.apply(null, tops) : 999;
    $$(".gumball", globeBack).forEach(function (g) {
      g.classList.toggle("is-hidden", +g.firstChild.getAttribute("cy") < top);
    });
  }

  // One gumball at the front of the jar: its color, plus the highlight layers
  function makeFrontBall(x, y, tone) {
    var g = document.createElementNS(SVG_NS, "g");
    g.setAttribute("class", "gumball");
    if (tone === "white") { g.classList.add("is-white"); }
    var ball = makeCircle(x, y, BALL_R);
    ball.setAttribute("fill", "url(#gb-" + tone + ")");
    var shine = makeCircle(x, y, BALL_R);
    shine.setAttribute("fill", "url(#gb-shine)");
    var gloss = makeCircle(x, y, BALL_R);
    gloss.setAttribute("fill", "url(#gb-gloss)");
    g.appendChild(ball);
    g.appendChild(shine);
    g.appendChild(gloss);
    globe.appendChild(g);
    return g;
  }

  // animate: gumballs pour in from under the cap, bottom rows first
  function fillGlobe(animate, baseDelay) {
    var rows = globeRows();             // top to bottom
    var placed = {};                    // "row,col" -> color, to avoid clumps
    var bag = makeBag(rows.reduce(function (n, r) { return n + r.xs.length; }, 0));
    globe.textContent = "";
    rows.forEach(function (r, row) {
      var y = r.y;
      for (var i = 0; i < r.xs.length; i++) {
        var x = r.xs[i];
        // Touching neighbors already placed: left, upper left, upper right
        var col = Math.round(x / 19);
        var neighbors = [placed[row + "," + (col - 2)], placed[(row - 1) + "," + (col - 1)], placed[(row - 1) + "," + (col + 1)]];
        var tone = drawFromBag(bag, neighbors);
        placed[row + "," + col] = tone;
        var g = makeFrontBall(x, y, tone);
        // Bottom rows first, with a loose, uneven rhythm
        if (animate) { pourIn(g, x, y, (baseDelay || 0) + (rows.length - 1 - row) * 100 + Math.random() * 140); }
      }
    });
    fillBack(animate, baseDelay);
  }

  // Every spot in the jar, lowest row first (the order gumballs settle into)
  function globeSlots() {
    var slots = [];
    globeRows().forEach(function (r) {
      r.xs.forEach(function (x) { slots.push({ x: x, y: r.y }); });
    });
    return slots.sort(function (a, b) { return b.y - a.y || Math.abs(a.x - 150) - Math.abs(b.x - 150); });
  }

  // Gravity: after gumballs leave, the ones above drop into the lowest open
  // spots, each one falling roughly straight down, with a small bounce.
  function settleGlobe() {
    $$(".gumball.is-gone", globe).forEach(function (g) { g.remove(); });
    var balls = $$(".gumball", globe).map(function (g) {
      var c = g.firstChild;
      return { g: g, x: +c.getAttribute("cx"), y: +c.getAttribute("cy") };
    });
    var slots = globeSlots().slice(0, balls.length);
    var free = balls.slice();
    slots.forEach(function (slot) {
      // Pick the nearest gumball that is level with or above this spot
      var best = null, bestCost = Infinity;
      free.forEach(function (b) {
        if (b.y > slot.y + 1) { return; }   // never fall upward
        var cost = Math.abs(b.x - slot.x) * 3 + (slot.y - b.y);
        if (cost < bestCost) { best = b; bestCost = cost; }
      });
      if (!best) { best = free[0]; }
      free.splice(free.indexOf(best), 1);
      var dx = best.x - slot.x;
      var dy = best.y - slot.y;
      if (!dx && !dy) { return; }
      Array.prototype.forEach.call(best.g.querySelectorAll("circle"), function (c) {
        c.setAttribute("cx", slot.x);
        c.setAttribute("cy", slot.y);
      });
      if (reduceMotion.matches) { return; }
      var fall = Math.abs(dy);
      best.g.animate([
        { transform: "translate(" + dx + "px," + dy + "px)", easing: "cubic-bezier(.55, 0, 1, .45)" },   // speeds up as it falls
        { transform: "translate(0, 2px)", offset: 0.82, easing: "ease-out" },                           // lands, squishes a touch
        { transform: "translate(0, -2px)", offset: 0.92 },                                               // tiny bounce
        { transform: "none" }
      ], { duration: 380 + fall * 5, delay: Math.random() * 140 });
    });
    syncBack();
  }

  // Take one gumball out of the globe for each color in the list, using the
  // lowest gumball of that color (the one closest to the chute). If a color
  // isn't in the jar, the lowest gumball of any color goes instead.
  // Returns how many gumballs are left.
  function takeFromGlobe(tones) {
    function lowestFirst(a, b) {
      return b.firstChild.getAttribute("cy") - a.firstChild.getAttribute("cy");
    }
    tones.forEach(function (tone) {
      var balls = $$(".gumball:not(.is-gone)", globe).sort(lowestFirst);
      var match = balls.filter(function (g) {
        return g.firstChild.getAttribute("fill") === "url(#gb-" + tone + ")";
      })[0];
      var ball = match || balls[0];
      if (ball) { ball.classList.add("is-gone"); }
    });
    return $$(".gumball:not(.is-gone)", globe).length;
  }

  // Modeled on real gumballs: a flat, satin candy color that only darkens near
  // the edge, one soft highlight in the upper left and a small glint at the
  // upper right (two shared white layers on top of each color).
  function makeGumballGradients() {
    var defs = document.getElementById("gb-defs");
    if (!defs) { return; }
    function gradient(id, attrs, stops, tone) {
      var grad = document.createElementNS(SVG_NS, "radialGradient");
      grad.setAttribute("id", id);
      Object.keys(attrs).forEach(function (a) { grad.setAttribute(a, attrs[a]); });
      if (tone) { grad.setAttribute("data-tone", tone); }   // sets --flavor for the stops
      stops.forEach(function (st) {
        var stop = document.createElementNS(SVG_NS, "stop");
        stop.setAttribute("offset", st[0]);
        stop.setAttribute("class", st[1]);
        if (st[2] !== undefined) { stop.setAttribute("stop-opacity", st[2]); }
        grad.appendChild(stop);
      });
      defs.appendChild(grad);
    }
    TONES.forEach(function (key) {
      gradient("gb-" + key, { cx: "45%", cy: "40%", r: "62%" },
        [["0", "gb-stop-base"], [".62", "gb-stop-base"], ["1", "gb-stop-lo"]], key);
    });
    gradient("gb-gloss", { cx: "34%", cy: "27%", r: "20%" },
      [["0", "gb-stop-gloss", ".8"], [".45", "gb-stop-gloss", ".55"], ["1", "gb-stop-gloss", "0"]]);
    gradient("gb-shine", { cx: "63%", cy: "22%", r: "7%" },
      [["0", "gb-stop-gloss", ".5"], ["1", "gb-stop-gloss", "0"]]);
  }

  if (globe) {
    makeGumballGradients();
    fillGlobe(!reduceMotion.matches, 250);   // starts pouring while the machine drops in
  }


  /* ---------- 6. Project cards + the knob ---------- */
  // The cards are always there. They slide in when the work section scrolls
  // into view. Turning the knob is a bonus: gumballs roll into each card.
  var machine = $(".machine");
  var knob = document.getElementById("knob");
  var tray = document.getElementById("tray");
  var chipsWrap = document.getElementById("flavor-chips");
  var startWith = document.getElementById("start-with");
  var filterStatus = document.getElementById("filter-status");
  var chips = chipsWrap ? $$(".chip", chipsWrap) : [];
  chips.forEach(function (chip, i) { chip.style.setProperty("--i", i); });

  // How each filter is said in the status line ("Showing 1 project in UX research")
  var FILTER_NAMES = {
    product: "product",
    design: "UX design",
    research: "UX research",
    pm: "project management",
    cs: "customer success"
  };
  var filterRun = 0;   // lets a new click cancel an animation still running
  var cards = tray ? $$(".card", tray) : [];
  var currentFlavor = "all";

  // Once a card has slid in, mark it so the slide-in never replays
  cards.forEach(function (card) {
    card.addEventListener("animationend", function (e) {
      if (e.animationName === "card-in") { card.classList.add("is-settled"); }
    });
  });
  var turns = 0;
  var busy = false;

  function popBall(card) {
    var ball = $(".card-ball", card);
    ball.classList.remove("pop");
    void ball.offsetWidth;            // restart the animation
    ball.classList.add("pop");
  }

  function hitCard(card) {
    card.classList.remove("is-hit");
    void card.offsetWidth;
    card.classList.add("is-hit");
  }

  // Slide the cards and filter chips in
  var cardsShown = false;
  function showCards() {
    if (!tray || cardsShown) { return; }
    cardsShown = true;
    cards.forEach(function (card, i) {
      card.style.setProperty("--i", i);
      card.classList.add("is-in");
    });
    if (chipsWrap) { chipsWrap.classList.add("is-ready"); }
    applyFilter(currentFlavor);
  }

  // Scroll so all the project cards fit on screen when possible.
  // Never stops above the start of the work section, and never scrolls past
  // the top of the cards (on short screens the cards start under the header).
  // duration (ms): glide there at our own pace instead of the browser's quick smooth scroll
  function scrollToCards(smooth, duration) {
    var work = document.getElementById("work");
    var headerH = header ? header.offsetHeight : 0;
    var room = 32;   // space left below the last card
    var trayRect = tray.getBoundingClientRect();
    var trayTop = trayRect.top + window.scrollY;
    var trayBottom = trayRect.bottom + window.scrollY;
    var workTop = work.getBoundingClientRect().top + window.scrollY;
    var fitAll = trayBottom + room - window.innerHeight;   // just far enough to show the last row
    var target = Math.max(workTop - headerH, fitAll);
    target = Math.min(target, trayTop - headerH - room);   // keep the first row in view
    target = Math.max(0, target);
    if (smooth && duration) {
      var from = window.scrollY;
      var start = performance.now();
      var step = function (now) {
        var t = Math.min(1, (now - start) / duration);
        var eased = t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;   // ease in and out
        window.scrollTo({ top: from + (target - from) * eased, behavior: "instant" });
        if (t < 1) { requestAnimationFrame(step); }
      };
      requestAnimationFrame(step);
      return;
    }
    window.scrollTo({ top: target, behavior: smooth ? "smooth" : "auto" });
  }

  // Where an element sits on the page, ignoring hover lifts and slide-ins
  function pagePosition(el) {
    var x = 0, y = 0, node = el;
    while (node) {
      x += node.offsetLeft;
      y += node.offsetTop;
      node = node.offsetParent;
    }
    return { x: x + el.offsetWidth / 2, y: y + el.offsetHeight / 2, width: el.offsetWidth };
  }

  // auto: the automatic first turn. The cards are already showing either way
  // (nobody waits for a gumball to see the work); each card bounces as its
  // gumball lands. Only a turn by hand scrolls the page to follow them.
  // followDelay: how long a turn by hand waits before the page follows the gumballs
  // scrollDuration: how long that follow takes (none: the browser's smooth scroll)
  function dropGumballs(auto, followDelay, scrollDuration) {
    var svgBox = $("svg", machine).getBoundingClientRect();
    var scale = svgBox.width / 300;                         // SVG viewBox is 300 wide
    var startX = svgBox.left + window.scrollX + 150 * scale;
    var startY = svgBox.top + window.scrollY + 456 * scale;  // middle of the chute
    var size = 34 * scale;
    var landed = 0;

    machine.classList.add("is-shaking");
    setTimeout(function () { machine.classList.remove("is-shaking"); }, 600);
    var targets = cards.filter(function (card) { return !card.hidden; });
    // Each card gets a gumball of its own color, taken from the jar
    var left = takeFromGlobe(targets.map(function (card) { return card.getAttribute("data-tone"); }));
    setTimeout(settleGlobe, 650);   // after the shake, the rest fall into the gaps

    // When someone turns the knob by hand, follow the gumballs down
    if (!auto) {
      setTimeout(function () { scrollToCards(true, scrollDuration); }, followDelay || 450);
    }

    function at(x, y, sx, sy) {
      return "translate(" + (x - size / 2) + "px," + (y - size / 2) + "px) scale(" + sx + "," + (sy || sx) + ")";
    }

    targets.forEach(function (card, i) {
      var target = pagePosition($(".card-ball", card));
      var tx = target.x;
      var ty = target.y;
      var dx = tx - startX;
      var dy = ty - startY;
      var s = target.width / size;

      var ball = document.createElement("span");
      ball.className = "flying-ball";
      ball.setAttribute("aria-hidden", "true");
      ball.style.width = size + "px";
      ball.style.height = size + "px";
      ball.style.setProperty("--gb", size + "px");
      ball.setAttribute("data-tone", card.getAttribute("data-tone"));   // matches the card it lands on
      document.body.appendChild(ball);

      // A lazy, natural path: the gumball rolls out of the chute, tips over the
      // lip and drops to its card on a gravity curve (sideways at a steady pace,
      // falling faster as it goes, never rising), then lands with two small
      // bounces that die out. Each one gets a slightly different pace.
      var dir = dx < 0 ? -1 : 1;
      var lipX = startX + dir * size * 0.5;
      var lipY = startY + size * 0.15;
      var frames = [
        { transform: at(startX, startY - size * 0.5, 1), opacity: 0, offset: 0 },
        { transform: at(startX, startY, 1), opacity: 1, offset: 0.06 },                       // appears in the chute
        { transform: at(lipX, lipY, 1), offset: 0.16, easing: "ease-in" }                      // rolls to the lip
      ];
      var steps = 14;
      for (var k = 1; k <= steps; k++) {
        var t = k / steps;
        var x = lipX + (tx - lipX) * t;
        var y = lipY + (ty - lipY) * t * t;   // falls from rest: slow at first, then faster
        var sc = 1 + (s - 1) * t;
        frames.push({ transform: at(x, y, sc), offset: 0.16 + 0.62 * t });
      }
      var b1 = Math.max(10, size * 0.45) * s;   // first bounce height
      frames.push(
        { transform: at(tx, ty, s * 1.12, s * 0.88), offset: 0.79, easing: "ease-out" },       // lands, squishes
        { transform: at(tx, ty - b1, s * 0.97, s * 1.03), offset: 0.87, easing: "ease-in" },   // first bounce
        { transform: at(tx, ty, s * 1.06, s * 0.94), offset: 0.93, easing: "ease-out" },
        { transform: at(tx, ty - b1 * 0.3, s), offset: 0.965, easing: "ease-in" },             // a smaller one
        { transform: at(tx, ty, s), offset: 1 }
      );
      var flight = ball.animate(frames, {
        duration: (auto ? 1200 : 1500) + Math.random() * 200,
        delay: (auto ? 300 + i * 160 : 250 + i * 220) + Math.random() * 100,
        fill: "both"
      });

      flight.onfinish = function () {
        ball.remove();
        hitCard(card);
        popBall(card);
        landed++;
        if (landed === targets.length) {
          busy = false;
          if (left < 8) {
            setTimeout(function () { fillGlobe(true, 0); }, 400);
          }
        }
      };
    });
  }

  // slow: a steady, visible turn (See my work) instead of the quick springy spin
  function turnKnob(slow) {
    knob.classList.remove("is-idle");
    knob.classList.toggle("is-slow-turn", !!slow);
    turns++;
    knob.style.rotate = turns * 360 + "deg";
  }

  // The first time the cards scroll into view, the cards slide in and the
  // knob turns by itself, dropping a gumball onto each one. Once per visit.
  function autoTurn() {
    if (cardsShown || busy) { return; }
    busy = true;
    setStore("kv-dropped", "1");
    turnKnob();
    showCards();          // the work shows right away; the gumballs are a bonus
    dropGumballs(true);

    // Safety net: never leave the work hidden if an animation stalls
    setTimeout(function () {
      cards.forEach(function (card) { card.classList.add("is-in"); });
      $$(".flying-ball").forEach(function (b) { b.remove(); });
      busy = false;
    }, 3000);
  }

  // A turn by hand (the knob, or "See my work"): the page follows the gumballs down
  // slow (See my work): the knob turns steadily (1.3s), the gumballs drop once
  // it's halfway round, and the page glides down after the turn is done.
  function handTurn(slow) {
    if (busy) { return; }
    setStore("kv-dropped", "1");   // they've seen the drop, so no automatic turn later
    turnKnob(slow);
    showCards();
    if (reduceMotion.matches) {
      scrollToCards(false);
      return;
    }
    busy = true;
    if (slow) {
      setTimeout(function () { dropGumballs(false, 900, 1000); }, 600);
    } else {
      dropGumballs(false);
    }
  }

  if (knob && tray) {
    knob.addEventListener("click", function () { handTurn(); });
  }

  // Is the whole knob on screen (below the sticky header)?
  function knobInView() {
    var r = knob.getBoundingClientRect();
    var top = header ? header.offsetHeight : 0;
    return r.top >= top && r.bottom <= window.innerHeight;
  }

  // "See my work" turns the knob for you, then follows the gumballs to the cards.
  // The knob turns slowly and the page waits for the turn to finish before
  // scrolling, so the turn is seen. If the knob is off screen (phones, where the machine sits under
  // the button), it first brings the machine into view.
  // With reduced motion (or no knob) it stays a plain link to #work.
  var seeWork = document.getElementById("see-work");
  if (seeWork && knob && tray) {
    seeWork.addEventListener("click", function (e) {
      if (reduceMotion.matches) { return; }
      e.preventDefault();
      if (busy) {
        scrollToCards(true);   // a turn is already running: just go to the cards
      } else if (knobInView()) {
        handTurn(true);
      } else {
        busy = true;           // ignore extra clicks while the machine scrolls into view
        machine.scrollIntoView({ behavior: "smooth", block: "center" });
        setTimeout(function () { busy = false; handTurn(true); }, 600);
      }
      // Keyboard users land in the work section, as the plain link would take them
      var work = document.getElementById("work");
      if (work) {
        work.setAttribute("tabindex", "-1");
        work.focus({ preventScroll: true });
      }
    });
  }

  if (tray) {
    var played = getStore("kv-dropped");
    if (reduceMotion.matches || !("IntersectionObserver" in window) || !knob) {
      showCards();
    } else {
      var cardWatcher = new IntersectionObserver(function (entries) {
        if (entries[0].isIntersecting) {
          cardWatcher.disconnect();
          if (played) {
            showCards();
          } else {
            // Let the machine finish dropping in and filling up first
            setTimeout(autoTurn, Math.max(0, 2000 - performance.now()));
          }
        }
      }, { threshold: 0.2 });
      cardWatcher.observe(tray);
    }
  }


  /* ---------- 7. "Filter by type" filter ---------- */

  function matches(card, flavor) {
    return flavor === "all" || card.getAttribute("data-flavors").split(" ").indexOf(flavor) !== -1;
  }

  function updateFilterText(flavor, shown) {
    var n = shown.length;
    if (filterStatus) {
      var noun = n === 1 ? "project" : "projects";
      filterStatus.textContent = flavor === "all"
        ? "Showing all " + n + " " + noun
        : "Showing " + n + " " + noun + " in " + FILTER_NAMES[flavor];
    }
    if (startWith) {
      startWith.textContent = shown.length
        ? "Start with: " + $(".card-title", shown[0]).textContent
        : "No projects in this category yet.";
      startWith.classList.remove("swap");
      void startWith.offsetWidth;
      startWith.classList.add("swap");
    }
  }

  // Hide cards that don't match (fade + slight shrink, then the hidden
  // attribute so they leave the tab order and screen readers), show the ones
  // that do, and slide the remaining cards smoothly into their new spots.
  function applyFilter(flavor) {
    currentFlavor = flavor;
    var run = ++filterRun;

    chips.forEach(function (chip) {
      chip.setAttribute("aria-pressed", chip.getAttribute("data-filter") === flavor ? "true" : "false");
    });

    // Stop any animation from an earlier click
    cards.forEach(function (card) {
      (card.filterAnims || []).forEach(function (a) { a.cancel(); });
      card.filterAnims = [];
    });

    var toHide = cards.filter(function (c) { return !c.hidden && !matches(c, flavor); });
    var toShow = cards.filter(function (c) { return c.hidden && matches(c, flavor); });
    var staying = cards.filter(function (c) { return !c.hidden && matches(c, flavor); });
    var shown = cards.filter(function (c) { return matches(c, flavor); });
    updateFilterText(flavor, shown);

    var animate = cardsShown && !reduceMotion.matches && (toHide.length || toShow.length);
    if (!animate) {
      toHide.forEach(function (c) { c.hidden = true; });
      toShow.forEach(function (c) { c.hidden = false; });
      return;
    }

    var SPEED = 200;
    var EASE = "cubic-bezier(.2, .7, .3, 1)";
    function track(card, anim) { card.filterAnims.push(anim); return anim; }

    // Where the staying cards are now (before anything moves)
    var before = staying.map(function (c) { return c.getBoundingClientRect(); });

    function reflow() {
      if (run !== filterRun) { return; }
      toHide.forEach(function (c) { c.hidden = true; });
      toShow.forEach(function (c) { c.hidden = false; });

      // Slide staying cards from their old spot to their new one
      staying.forEach(function (c, k) {
        var after = c.getBoundingClientRect();
        var dx = before[k].left - after.left;
        var dy = before[k].top - after.top;
        if (dx || dy) {
          track(c, c.animate([
            { transform: "translate(" + dx + "px," + dy + "px)" },
            { transform: "none" }
          ], { duration: SPEED, easing: EASE }));
        }
      });

      // Fade the newly matching cards in
      toShow.forEach(function (c) {
        track(c, c.animate([
          { opacity: 0, transform: "scale(.96)" },
          { opacity: 1, transform: "none" }
        ], { duration: SPEED, easing: EASE }));
      });
    }

    if (!toHide.length) { reflow(); return; }

    // Fade the non-matching cards out first, then hide them and reflow.
    // A timer (not the animation's finish event) moves things along, so the
    // cards always end up hidden even if the browser skips drawing frames.
    toHide.forEach(function (c) {
      track(c, c.animate([
        { opacity: 1, transform: "none" },
        { opacity: 0, transform: "scale(.96)" }
      ], { duration: SPEED, easing: EASE, fill: "forwards" }));
    });
    setTimeout(reflow, SPEED);
  }

  chips.forEach(function (chip) {
    chip.addEventListener("click", function () {
      applyFilter(chip.getAttribute("data-filter"));
    });
  });


  /* ---------- 8. Count-up numbers ---------- */
  // "~1,000" counts up from 0. Placeholders like "XX%" are left alone.
  function countUp(el) {
    var match = el.textContent.match(/^([^\d]*)([\d,]+(?:\.\d+)?)(.*)$/);
    if (!match || el.dataset.counted) { return; }
    el.dataset.counted = "1";
    var prefix = match[1], suffix = match[3], raw = match[2];
    var target = parseFloat(raw.replace(/,/g, ""));
    var decimals = (raw.split(".")[1] || "").length;
    var useCommas = raw.indexOf(",") !== -1;
    var start = null;

    function format(n) {
      var s = n.toFixed(decimals);
      return useCommas ? Number(s).toLocaleString("en-US", { minimumFractionDigits: decimals }) : s;
    }
    function step(t) {
      if (start === null) { start = t; }
      var p = Math.min(1, (t - start) / 1400);
      var eased = 1 - Math.pow(1 - p, 3);
      el.textContent = prefix + format(target * eased) + suffix;
      if (p < 1) { requestAnimationFrame(step); }
    }
    if (reduceMotion.matches) { return; }
    requestAnimationFrame(step);
  }
  revealCallbacks.push(function (el) { $$(".stat-num", el).forEach(countUp); });


  /* ---------- 9. Bubble transition ---------- */
  // Any link with data-bubble blows up a bubblegum bubble, then opens the page.
  document.addEventListener("click", function (e) {
    var link = e.target.closest("a[data-bubble]");
    if (!link || reduceMotion.matches || root.classList.contains("is-leaving")) { return; }
    // Only the first case study opened in a visit gets the bubble;
    // after that, links open instantly so browsing stays quick.
    if (getStore("kv-bubble-seen")) { return; }
    if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) { return; }
    e.preventDefault();
    blowBubble(link, e);
  });

  function blowBubble(link, e) {
    var colorEl = link.closest("[data-tone]");
    var color = colorEl ? colorEl.getAttribute("data-tone") : "pink";
    var card = link.closest(".card");
    var origin = card ? $(".card-ball", card) : null;
    var r = origin
      ? origin.getBoundingClientRect()
      : { left: e.clientX, top: e.clientY, width: 0, height: 0 };

    var vw = window.innerWidth;
    var vh = window.innerHeight;
    var cx = r.left + r.width / 2;
    var cy = r.top + r.height / 2;
    var dx = vw / 2 - cx;                 // drift toward the middle of the screen
    var dy = vh * 0.45 - cy;
    var size = 120;
    var cover = (2 * Math.hypot(vw / 2, vh * 0.55) / size) * 1.08;

    var bubble = document.createElement("div");
    bubble.className = "bubble";
    bubble.setAttribute("aria-hidden", "true");
    bubble.style.setProperty("--flavor", toneColor(color));
    bubble.style.left = cx - size / 2 + "px";
    bubble.style.top = cy - size / 2 + "px";
    bubble.style.width = size + "px";
    bubble.style.height = size + "px";
    document.body.appendChild(bubble);

    root.classList.add("is-leaving");
    if (card) { card.classList.add("is-blowing"); }

    function f(travel, sx, sy, offset, easing) {
      var frame = {
        transform: "translate(" + dx * travel + "px," + dy * travel + "px) scale(" + sx + "," + sy + ")",
        easing: easing || "ease-out"
      };
      if (offset !== undefined) { frame.offset = offset; }
      return frame;
    }

    // Real bubbles are never perfectly round: wobble the outline as it grows
    bubble.animate([
      { borderRadius: "50%" },
      { borderRadius: "47% 53% 51% 49% / 53% 47% 52% 48%" },
      { borderRadius: "52% 48% 47% 53% / 48% 53% 48% 52%" },
      { borderRadius: "49% 51% 52% 48% / 51% 49% 50% 50%" }
    ], { duration: 380, easing: "ease-in-out", fill: "forwards" });

    // One quick breath, then it swells to fill the screen (about 380 ms)
    bubble.animate([
      f(0,    0.1,  0.1,  0),
      f(0.3,  1.2,  1.1,  0.35),
      f(0.35, 1.1,  1.16, 0.45, "cubic-bezier(.5, 0, .75, 0)"),
      f(1,    cover, cover, 1)
    ], { duration: 380, fill: "forwards" })
      .onfinish = function () {
        setStore("kv-bubble", color);
        setStore("kv-bubble-seen", "1");
        window.location.href = link.href;
      };
  }

  // Coming back with the Back button: clean up the old bubble
  window.addEventListener("pageshow", function () {
    $$(".bubble").forEach(function (b) { b.remove(); });
    root.classList.remove("is-leaving");
    $$(".card.is-blowing").forEach(function (c) { c.classList.remove("is-blowing"); });
  });

  // Arriving on the new page: the bubble stretches thin for a split second,
  // tears open from one spot, and the film snaps back out of the way.
  function popBubble(colorName) {
    var cover = document.createElement("div");
    cover.className = "pop-cover";
    cover.setAttribute("aria-hidden", "true");
    cover.style.setProperty("--flavor", toneColor(colorName));
    document.body.appendChild(cover);
    root.classList.remove("is-arriving");   // the real cover takes over from the CSS one

    setTimeout(function () { cover.classList.add("is-straining"); }, 20);
    setTimeout(function () { cover.classList.add("is-popping"); }, 100);
    setTimeout(function () { cover.remove(); }, 400);
  }

  /* ---------- 10. Photo viewer ---------- */
  // Every photo in a frame opens larger in an overlay. If the photo is bigger
  // than the screen, selecting it zooms to full size (scroll to look around)
  // and selecting it again zooms back out. Clicking the dark area, pressing
  // Escape or the X goes back. Photos that aren't links yet get one, so
  // keyboard users can open them too. Without JavaScript, the links just open
  // the image file. Photos inside project cards are part of the card link.
  // Links with class="video-link" play their clip in the same overlay.
  (function () {
    var frames = Array.prototype.filter.call(
      document.querySelectorAll(".frame img"),
      function (img) { return !img.closest(".card"); }
    );
    if ((!frames.length && !$(".video-link")) || typeof HTMLDialogElement !== "function") { return; }

    frames.forEach(function (img) {
      if (img.closest("a")) { return; }
      var link = document.createElement("a");
      link.className = "image-link";
      link.href = img.getAttribute("src");
      img.parentNode.insertBefore(link, img);
      link.appendChild(img);
    });

    var viewer = document.createElement("dialog");
    viewer.className = "viewer";
    viewer.tabIndex = -1;
    viewer.setAttribute("aria-label", "Larger photo");
    viewer.innerHTML =
      '<button class="viewer-close" type="button" aria-label="Close">' +
      '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M6 6l12 12M18 6L6 18"/></svg></button>' +
      '<button class="viewer-zoom" type="button" aria-label="Zoom in" aria-pressed="false" aria-disabled="true" tabindex="-1">' +
      '<img class="viewer-img" alt=""></button>' +
      '<video class="viewer-video" controls muted loop playsinline preload="none" hidden></video>';
    document.body.appendChild(viewer);
    var zoom = viewer.querySelector(".viewer-zoom");
    var big = viewer.querySelector(".viewer-img");
    var clip = viewer.querySelector(".viewer-video");
    var opener = null;

    // A disabled button would swallow clicks, so "can't zoom" is aria-disabled
    // and out of the tab order instead; a click on it then closes the overlay.
    function setCanZoom(on) {
      zoom.setAttribute("aria-disabled", on ? "false" : "true");
      zoom.tabIndex = on ? 0 : -1;
    }
    // Zoom only helps when the photo is shown smaller than its real size
    function checkZoom() {
      if (viewer.classList.contains("is-zoomed")) { return; }
      var canZoom = big.naturalWidth > big.clientWidth + 8 || big.naturalHeight > big.clientHeight + 8;
      setCanZoom(canZoom);
      viewer.classList.toggle("can-zoom", canZoom);
    }
    function setZoom(on, e) {
      var r = big.getBoundingClientRect();
      // Keep the spot that was clicked under the pointer (or the middle, from the keyboard)
      var fx = e && e.detail > 0 ? (e.clientX - r.left) / r.width : .5;
      var fy = e && e.detail > 0 ? (e.clientY - r.top) / r.height : .5;
      viewer.classList.toggle("is-zoomed", on);
      zoom.setAttribute("aria-pressed", on ? "true" : "false");
      zoom.setAttribute("aria-label", on ? "Zoom out" : "Zoom in");
      if (on) {
        viewer.scrollLeft = fx * viewer.scrollWidth - viewer.clientWidth / 2;
        viewer.scrollTop = fy * viewer.scrollHeight - viewer.clientHeight / 2;
      } else {
        viewer.scrollTop = viewer.scrollLeft = 0;
        checkZoom();
      }
    }
    big.addEventListener("load", checkZoom);
    window.addEventListener("resize", function () { if (viewer.open) { checkZoom(); } });

    document.addEventListener("click", function (e) {
      var link = e.target.closest(".image-link, .video-link");
      if (!link || e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) { return; }
      var isVideo = link.classList.contains("video-link");
      var img = link.querySelector("img");
      if (!isVideo && !img) { return; }
      e.preventDefault();
      opener = link;
      viewer.classList.remove("is-zoomed", "can-zoom");
      setCanZoom(false);
      zoom.hidden = isVideo;
      clip.hidden = !isVideo;
      viewer.setAttribute("aria-label", isVideo ? "Video clip" : "Larger photo");
      if (isVideo) {
        clip.src = link.getAttribute("href");
        clip.setAttribute("aria-label", link.getAttribute("data-label") || "Video clip");
      } else {
        big.src = link.getAttribute("href");
        big.alt = img.alt;
      }
      root.classList.add("has-viewer");
      viewer.showModal();
      if (isVideo && !reduceMotion.matches) { clip.play().catch(function () {}); }   // with reduced motion, it waits for Play
      if (!isVideo && big.complete) { checkZoom(); }
      // Opened with a mouse or tap: focus the overlay itself, so the X doesn't
      // show a focus ring. Opened with the keyboard: focus stays on the X.
      if (e.detail > 0) { viewer.focus(); }
    });

    viewer.addEventListener("click", function (e) {
      if (e.target.closest(".viewer-video")) { return; }   // the video's own controls
      if (e.target.closest(".viewer-zoom") && zoom.getAttribute("aria-disabled") === "false") {
        setZoom(!viewer.classList.contains("is-zoomed"), e);
        return;
      }
      viewer.close();   // the dark area, the X, or a photo that can't zoom
    });
    viewer.addEventListener("close", function () {
      root.classList.remove("has-viewer");
      viewer.classList.remove("is-zoomed");
      clip.pause();
      clip.removeAttribute("src");
      clip.load();
      if (opener) { opener.focus(); opener = null; }
    });
  })();

  if (arriving) {
    var arriveColor = getStore("kv-bubble") || "pink";
    removeStore("kv-bubble");
    popBubble(arriveColor);
    setTimeout(startReveal, 250);
  } else {
    startReveal();
  }
})();

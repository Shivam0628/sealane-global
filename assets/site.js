/* Trade Finance Advisors: shared behaviour (navigation, motion, hero card, money flow, timeline) */
(function () {
  "use strict";
  var $ = function (id) { return document.getElementById(id); };
  var reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var inr = new Intl.NumberFormat("en-IN", { maximumFractionDigits: 0 });
  function rs(n) { return "Rs " + inr.format(Math.round(n)); }
  function countTo(node, from, to, ms, fmt) {
    fmt = fmt || rs;
    if (reduce || from === to) { node.textContent = fmt(to); return; }
    var t0 = performance.now();
    (function tick(now) {
      var p = Math.max(0, Math.min(1, (now - t0) / ms)), e = 1 - Math.pow(1 - p, 3);
      node.textContent = fmt(from + (to - from) * e);
      if (p < 1) requestAnimationFrame(tick);
    })(t0);
  }

  /* ---------- Header ---------- */
  var bar = $("bar");
  function onScroll() { bar.classList.toggle("solid", window.scrollY > 30); }
  window.addEventListener("scroll", onScroll, { passive: true }); onScroll();
  var burger = $("burger");
  if (burger) burger.addEventListener("click", function () {
    var open = bar.classList.toggle("open");
    burger.setAttribute("aria-expanded", open ? "true" : "false");
    if (open) bar.classList.add("solid"); else onScroll();
  });

  /* ---------- Reveal on scroll, with stagger inside groups ---------- */
  var rv = document.querySelectorAll(".rv, .strip");
  document.querySelectorAll("[data-stagger]").forEach(function (g) {
    Array.prototype.forEach.call(g.children, function (c, i) { c.style.transitionDelay = (i * 0.11) + "s"; });
  });
  if ("IntersectionObserver" in window && !reduce) {
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); } });
    }, { threshold: 0.14, rootMargin: "0px 0px -50px 0px" });
    rv.forEach(function (e) { io.observe(e); });
  } else { rv.forEach(function (e) { e.classList.add("in"); }); }

  /* ---------- Count-up numbers ---------- */
  document.querySelectorAll("[data-count]").forEach(function (n) {
    var to = +n.getAttribute("data-count"), suf = n.getAttribute("data-suffix") || "", pre = n.getAttribute("data-prefix") || "";
    var fmt = function (v) { return pre + Math.round(v) + suf; };
    n.textContent = fmt(reduce ? to : 0);
    if (reduce || !("IntersectionObserver" in window)) { n.textContent = fmt(to); return; }
    var o = new IntersectionObserver(function (es) { if (es[0].isIntersecting) { countTo(n, 0, to, 1400, fmt); o.disconnect(); } }, { threshold: 0.6 });
    o.observe(n);
  });

  /* ---------- Home hero: background photos change every few seconds ---------- */
  var heroBgs = document.querySelectorAll("#hero .bg");
  if (heroBgs.length > 1) {   // runs even with reduced motion: the photo then switches without a fade
    var HERO_EVERY = 4000, heroAt = 0;
    var loadBg = function (el, done) {
      var src = el.getAttribute("data-src");
      if (!src) { done(); return; }
      var im = new Image();
      im.onload = function () { el.style.backgroundImage = "url(" + src + ")"; el.removeAttribute("data-src"); done(); };
      im.onerror = function () { el.parentNode.removeChild(el); done(true); };
      im.src = src;
    };
    setInterval(function () {
      if (document.hidden) return;
      var list = document.querySelectorAll("#hero .bg"), next = (heroAt + 1) % list.length;
      loadBg(list[next], function (failed) {
        if (failed) return;
        list = document.querySelectorAll("#hero .bg");
        list.forEach(function (b, i) { b.classList.toggle("on", i === next); });
        heroAt = next;
      });
    }, HERO_EVERY);
  }

  /* ---------- Sector marquee ---------- */
  var track = $("track");
  if (track) {
    var SECTORS = ["Basmati rice", "Knitwear and garments", "Home textiles", "Carpets and rugs", "Hand tools", "Auto components", "Bicycle parts", "Pharmaceuticals", "Scientific instruments", "Sports goods", "Leather and footwear", "Brassware and handicrafts", "Spices", "Seafood", "Tea and coffee", "Specialty chemicals", "Ceramics and tiles", "Engineering goods"];
    for (var k = 0; k < 2; k++) SECTORS.forEach(function (s) { var e = document.createElement("span"); e.textContent = s; if (k) e.setAttribute("aria-hidden", "true"); track.appendChild(e); });
  }

  /* ---------- Home hero: example invoice card ---------- */
  var deal = $("deal");
  if (deal) {
    var STATES = [
      { st: "Goods shipped", day: "Day 0 of 90", got: 0, pct: 0, on: 1 },
      { st: "Advance paid", day: "Day 2 of 90", got: 4000000, pct: 80, on: 2 },
      { st: "Waiting for buyer", day: "Day 45 of 90", got: 4000000, pct: 80, on: 2 },
      { st: "Buyer has paid", day: "Day 90 of 90", got: 4000000, pct: 80, on: 3 },
      { st: "Balance released", day: "Day 91", got: 4856000, pct: 97, on: 4 }
    ];
    var di = 0, shown = 0, steps = deal.querySelectorAll("ol li");
    var paint = function () {
      var s = STATES[di];
      $("dealStatus").textContent = s.st; $("dealDay").textContent = s.day;
      $("dealBar").style.width = s.pct + "%";
      countTo($("dealGot"), shown, s.got, 1100); shown = s.got;
      steps.forEach(function (li, i) { li.classList.toggle("on", i < s.on); });
    };
    paint();
    if (!reduce) setInterval(function () { di = (di + 1) % STATES.length; if (di === 0) shown = 0; paint(); }, 2600);

    /* gentle parallax on pointer move */
    var stack = $("stack"), hero = document.querySelector(".hero"), tx = 0, ty = 0, cx = 0, cy = 0, live = false;
    if (!reduce && window.matchMedia("(pointer: fine)").matches) {
      hero.addEventListener("pointermove", function (e) {
        var r = hero.getBoundingClientRect();
        tx = (e.clientX - r.left) / r.width - 0.5; ty = (e.clientY - r.top) / r.height - 0.5;
        if (!live) { live = true; requestAnimationFrame(loop); }
      });
      hero.addEventListener("pointerleave", function () { tx = 0; ty = 0; });
      var floats = stack.querySelectorAll(".float");
      var loop = function () {
        cx += (tx - cx) * 0.07; cy += (ty - cy) * 0.07;
        deal.style.transform = "rotateY(" + (cx * 7) + "deg) rotateX(" + (-cy * 6) + "deg) translate3d(" + (cx * -14) + "px," + (cy * -10) + "px,0)";
        floats.forEach(function (f, i) { var m = i ? 34 : -30; f.style.transform = "translate3d(" + (cx * m) + "px," + (cy * m) + "px,0)"; });
        if (Math.abs(tx - cx) > 0.001 || Math.abs(ty - cy) > 0.001) requestAnimationFrame(loop); else live = false;
      };
    }
  }

  /* ---------- Money flow animation ---------- */
  var list = $("fsteps");
  if (list) {
    var FLOW = [
      { t: "We introduce the exporter", d: "We match the exporter with a regulated lender and help with the application. The lender checks the exporter and the buyer and sets a limit.", lanes: ["L_intro1", "L_intro2"], soft: 1, from: "exporter", to: "lender", nodes: ["exporter", "sealane", "lender"], tok: ["", "#7fd6cb"], recv: 0, day: "Before shipment" },
      { t: "Exporter ships the goods", d: "Goods and a Rs 50,00,000 invoice go to the overseas buyer on 90-day credit terms.", lanes: ["L_goods"], soft: 1, to: "buyer", nodes: ["exporter", "buyer"], tok: ["\u25A0", "#7fd6cb"], recv: 0, day: "Day 0" },
      { t: "Invoice goes to the lender", d: "The exporter uploads the invoice and shipping documents to the lender.", lanes: ["L_doc"], to: "lender", nodes: ["exporter", "lender"], tok: ["\u2261", "#ffffff"], recv: 0, day: "Day 1" },
      { t: "Lender pays the advance", d: "The lender pays 80% of the invoice, Rs 40,00,000, straight into the exporter's bank account.", lanes: ["L_adv"], to: "exporter", nodes: ["lender", "exporter"], tok: ["Rs", "#e6b866"], recv: 4000000, day: "Day 2" },
      { t: "Buyer pays on the due date", d: "The overseas buyer pays the full Rs 50,00,000 to the lender.", lanes: ["L_pay"], to: "lender", nodes: ["buyer", "lender"], tok: ["Rs", "#e6b866"], recv: 4000000, day: "Day 90" },
      { t: "Lender releases the balance", d: "The lender keeps its fee of about Rs 1,44,000 and pays the remaining Rs 8,56,000 to the exporter.", lanes: ["L_adv"], to: "exporter", nodes: ["lender", "exporter"], tok: ["Rs", "#e6b866"], recv: 4856000, day: "Day 91" }
    ];
    var token = $("token"), tkBg = $("tk_bg"), tkTx = $("tk_tx"), tr1 = $("trail1"), tr2 = $("trail2"), ring = $("ring");
    var cur = -1, playing = !reduce, raf = 0, timer = 0, got = 0, visible = false, started = false;
    FLOW.forEach(function (s, i) {
      var li = document.createElement("li"), n = document.createElement("span"), w = document.createElement("div"), st = document.createElement("strong"), d = document.createElement("span");
      n.className = "num"; n.textContent = i + 1; st.textContent = s.t; d.className = "d"; d.textContent = s.d;
      w.appendChild(st); w.appendChild(d); li.appendChild(n); li.appendChild(w);
      li.tabIndex = 0; li.setAttribute("role", "button");
      var go = function () { playing = false; $("fPlay").textContent = "Play"; run(i); };
      li.addEventListener("click", go);
      li.addEventListener("keydown", function (e) { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); go(); } });
      list.appendChild(li);
    });
    var clearMarks = function () {
      document.querySelectorAll(".lane.on").forEach(function (e) { e.classList.remove("on", "soft"); });
      document.querySelectorAll(".node.on").forEach(function (e) { e.classList.remove("on"); });
    };
    var place = function (g, p) { g.setAttribute("transform", "translate(" + p.x + "," + p.y + ")"); };
    var pulse = function (id) {
      var r = $("N_" + id).querySelector("rect");
      ring.setAttribute("cx", +r.getAttribute("x") + r.getAttribute("width") / 2);
      ring.setAttribute("cy", +r.getAttribute("y") + r.getAttribute("height") / 2);
      ring.classList.remove("go"); void ring.getBoundingClientRect(); ring.classList.add("go");
    };
    var run = function (i) {
      cancelAnimationFrame(raf); clearTimeout(timer);
      cur = i; var s = FLOW[i];
      clearMarks();
      Array.prototype.forEach.call(list.children, function (li, j) { li.className = j === i ? "on" : (j < i ? "done" : ""); });
      s.nodes.forEach(function (n) { $("N_" + n).classList.add("on"); });
      s.lanes.forEach(function (l) { $(l).classList.add("on"); if (s.soft) $(l).classList.add("soft"); });
      $("mDay").textContent = s.day;
      var before = i > 0 ? FLOW[i - 1].recv : 0;
      if (got !== before) { got = before; $("mRecv").textContent = rs(got); }
      tkBg.setAttribute("fill", s.tok[1]); tkTx.textContent = s.tok[0];
      tkTx.setAttribute("font-size", s.tok[0] === "Rs" ? 20 : 26);
      tr1.setAttribute("fill", s.tok[1]); tr2.setAttribute("fill", s.tok[1]);
      if (reduce) { countTo($("mRecv"), got, s.recv, 0); got = s.recv; return; }
      var paths = s.lanes.map(function (l) { return $(l); });
      var lens = paths.map(function (p) { return p.getTotalLength(); });
      var total = lens.reduce(function (a, b) { return a + b; }, 0);
      var at = function (dist) {
        dist = Math.max(0, Math.min(total, dist)); var k = 0;
        while (k < lens.length - 1 && dist > lens[k]) { dist -= lens[k]; k++; }
        return paths[k].getPointAtLength(Math.min(dist, lens[k]));
      };
      var dur = 1500 + total * 1.7, t0 = performance.now();
      [token, tr1, tr2].forEach(function (e) { e.classList.add("show"); });
      (function frame(now) {
        var p = Math.max(0, Math.min(1, (now - t0) / dur));
        var e = p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2;
        var dist = e * total;
        place(token, at(dist)); place(tr1, at(dist - 26)); place(tr2, at(dist - 52));
        if (p < 1) { raf = requestAnimationFrame(frame); return; }
        pulse(s.to);
        countTo($("mRecv"), got, s.recv, 900); got = s.recv;
        timer = setTimeout(function () {
          [token, tr1, tr2].forEach(function (x) { x.classList.remove("show"); });
          if (playing && visible) timer = setTimeout(function () { if (i === FLOW.length - 1) got = 0; run((i + 1) % FLOW.length); }, i === FLOW.length - 1 ? 2400 : 450);
        }, 950);
      })(t0);
    };
    $("fPlay").addEventListener("click", function () {
      playing = !playing; this.textContent = playing ? "Pause" : "Play";
      if (playing) run(cur < 0 ? 0 : (cur + 1) % FLOW.length);
    });
    $("fReplay").addEventListener("click", function () { got = 0; playing = !reduce; $("fPlay").textContent = playing ? "Pause" : "Play"; run(0); });
    if (reduce) $("fPlay").textContent = "Play";
    var board = document.querySelector(".board");
    if ("IntersectionObserver" in window) {
      new IntersectionObserver(function (es) {
        visible = es[0].isIntersecting;
        if (visible && !started) { started = true; run(0); }
        else if (visible && playing && cur >= 0) { run(cur); }
      }, { threshold: 0.3 }).observe(board);
    } else { visible = true; run(0); }
  }

  /* ---------- Scroll-drawn timeline ---------- */
  var tl = $("tl");
  if (tl) {
    var fill = tl.querySelector(".bar"), evs = tl.querySelectorAll(".ev"), ticking = false;
    var draw = function () {
      ticking = false;
      var r = tl.getBoundingClientRect(), mid = window.innerHeight * 0.62;
      var h = Math.max(0, Math.min(r.height - 12, mid - r.top));
      fill.style.height = h + "px";
      evs.forEach(function (e) { e.classList.toggle("on", e.getBoundingClientRect().top < mid); });
    };
    if (reduce) { evs.forEach(function (e) { e.classList.add("on"); }); fill.style.height = "calc(100% - 12px)"; }
    else {
      window.addEventListener("scroll", function () { if (!ticking) { ticking = true; requestAnimationFrame(draw); } }, { passive: true });
      window.addEventListener("resize", draw); draw();
    }
  }
})();

/* Trade Finance Advisors: page tools (calculator, checker, payment cycles, glossary, warning list) */
(function () {
  "use strict";
  var $ = function (id) { return document.getElementById(id); };
  var inr = new Intl.NumberFormat("en-IN", { maximumFractionDigits: 0 });
  function rs(n) { return "Rs " + inr.format(Math.round(n)); }
  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }

  /* ---------- Calculator ---------- */
  if ($("calc")) (function () {
  var inv = $("inv"), days = $("days"), adv = $("adv"), rate = $("rate");
  function calc() {
    var v = parseInt(inv.value.replace(/[^0-9]/g, ""), 10) || 0;
    var d = +days.value, a = +adv.value / 100, r = +rate.value / 100;
    var advance = v * a;
    var fee = advance * r * (d / 30);
    var balance = Math.max(0, v - advance - fee);
    $("daysO").textContent = d;
    $("advO").textContent = adv.value + "%";
    $("rateO").textContent = (+rate.value).toFixed(1) + "%";
    $("rAdv").textContent = rs(advance);
    $("rBal").textContent = rs(balance);
    $("rFee").textContent = rs(fee);
    $("rTot").textContent = rs(advance + balance);
    var t = v || 1;
    $("bA").style.width = (advance / t * 100) + "%";
    $("bB").style.width = (balance / t * 100) + "%";
    $("bC").style.width = (fee / t * 100) + "%";
  }
  [days, adv, rate].forEach(function (x) { x.addEventListener("input", calc); });
  inv.addEventListener("input", function () {
    var n = parseInt(inv.value.replace(/[^0-9]/g, ""), 10);
    inv.value = isNaN(n) ? "" : inr.format(Math.min(n, 9999999999));
    calc();
  });
  calc();

  })();

  /* ---------- Eligibility checker ---------- */
  if ($("questions")) (function () {
  var QUESTIONS = [
    { id: "ship", q: "Have you already completed export shipments?", a: [["Yes, regularly", 2], ["A few", 1], ["Not yet", -3]],
      tip: "Lenders want to see some export history before they set a limit." },
    { id: "terms", q: "How do your overseas buyers usually pay?", a: [["On credit, 45 days or more", 2], ["On credit, under 45 days", 1], ["Advance or at sight", -3]],
      tip: "There must be an unpaid invoice to finance. Advance or sight payments leave nothing to fund." },
    { id: "buyers", q: "Who are your main buyers?", a: [["Established companies", 2], ["A mix", 1], ["New or small buyers", 0]],
      tip: "The lender is relying on your buyer to pay, so the buyer's standing matters most." },
    { id: "market", q: "Where are most of your buyers?", a: [["US, UK, Europe, Canada, Australia", 2], ["Gulf or East Asia", 1], ["Elsewhere", 0]],
      tip: "Each lender covers a set list of buyer countries. Coverage is widest for these markets." },
    { id: "bank", q: "Is your bank limit enough for your orders?", a: [["No, it holds us back", 2], ["Just about", 1], ["Yes, with room to spare", -1]],
      tip: "If you have spare bank credit, it is usually cheaper than invoice finance. Use that first." }
  ];
  var answers = {};
  var qWrap = $("questions");
  QUESTIONS.forEach(function (Q) {
    var box = el("div", "q");
    box.appendChild(el("p", null, Q.q));
    var chips = el("div", "chips");
    Q.a.forEach(function (opt, i) {
      var b = el("button", "chip", opt[0]);
      b.type = "button";
      b.setAttribute("aria-pressed", "false");
      b.addEventListener("click", function () {
        answers[Q.id] = i;
        Array.prototype.forEach.call(chips.children, function (c, j) { c.setAttribute("aria-pressed", j === i ? "true" : "false"); });
        verdict();
      });
      chips.appendChild(b);
    });
    box.appendChild(chips);
    qWrap.appendChild(box);
  });
  function verdict() {
    var done = Object.keys(answers).length, total = QUESTIONS.length, score = 0, blockers = [], weak = [];
    QUESTIONS.forEach(function (Q) {
      if (!(Q.id in answers)) return;
      var pts = Q.a[answers[Q.id]][1];
      score += pts;
      if (pts <= -3) blockers.push(Q.tip); else if (pts <= 0) weak.push(Q.tip);
    });
    $("meter").style.width = (done / total * 100) + "%";
    var v = $("verdict"), h = $("vH"), b = $("vB");
    b.textContent = "";
    v.className = "verdict";
    if (done < total && !blockers.length) {
      h.textContent = done + " of " + total + " answered";
      b.appendChild(el("p", null, "Keep going. Your result will appear here."));
      return;
    }
    var list = el("ul");
    if (blockers.length) {
      v.classList.add("no");
      h.textContent = "Probably not a fit right now";
      b.appendChild(el("p", null, "Export invoice finance is unlikely to work for you at the moment:"));
      blockers.forEach(function (t) { list.appendChild(el("li", null, t)); });
      b.appendChild(list);
      b.appendChild(el("p", null, "This can change as your business does. You are welcome to ask us again later."));
    } else if (score >= 7) {
      v.classList.add("good");
      h.textContent = "You look like a good fit";
      b.appendChild(el("p", null, "Exporters with your profile are usually worth putting in front of a lender. The lender still makes the final decision after checking you and your buyers."));
      var a = el("a", "btn", "Talk to us"); a.href = "#contact"; b.appendChild(a);
    } else {
      v.classList.add("maybe");
      h.textContent = "Possibly, with some gaps";
      b.appendChild(el("p", null, "It may work, depending on the lender. These points will come up:"));
      weak.forEach(function (t) { list.appendChild(el("li", null, t)); });
      if (weak.length) b.appendChild(list);
      var a2 = el("a", "btn", "Talk to us"); a2.href = "#contact"; b.appendChild(a2);
    }
  }

  })();

  /* ---------- Cycle explorer ---------- */
  if ($("tabs")) (function () {
  var A = { buyer: "Buyer|importer", ibank: "Issuing bank|buyer's bank", sbank: "Beneficiary's bank|seller's bank", seller: "Seller|exporter", lender: "Lender|export finance company", bbank: "Buyer's own bank|collection" };
  var CYCLES = [
    { name: "Export invoice finance", actors: ["seller", "lender", "buyer"],
      about: "This is the service we help with. No letter of credit is involved; the lender relies on the buyer's promise to pay the invoice.",
      steps: [
        ["Exporter gets a limit", "The exporter applies to a lender. The lender checks the exporter and the overseas buyer and sets a limit.", ["seller", "lender"]],
        ["Goods are shipped", "The exporter ships to the buyer on the agreed credit terms, for example 90 days.", ["seller", "buyer"]],
        ["Invoice is uploaded", "The exporter sends the invoice and shipping documents to the lender.", ["seller", "lender"]],
        ["Lender pays the advance", "The lender pays most of the invoice value straight into the exporter's bank account, usually within days.", ["lender", "seller"]],
        ["Buyer pays on the due date", "The buyer pays the full invoice amount to the lender.", ["buyer", "lender"]],
        ["Balance is released", "The lender keeps its fee and pays the remaining balance to the exporter.", ["lender", "seller"]]
      ] },
    { name: "Sight LC", actors: ["buyer", "ibank", "sbank", "seller"],
      about: "A sight letter of credit pays the seller as soon as correct documents are presented. The buyer must pay before receiving the documents.",
      steps: [
        ["LC is issued", "The issuing bank issues the letter of credit to the beneficiary's bank.", ["ibank", "sbank"]],
        ["Seller is informed", "The beneficiary's bank tells the seller that the LC has arrived.", ["sbank", "seller"]],
        ["Goods are shipped", "The seller sends the goods to the port or warehouse.", ["seller"]],
        ["Documents go to the seller's bank", "The seller hands the shipping documents to their bank.", ["seller", "sbank"]],
        ["Documents are presented", "The beneficiary's bank sends the documents to the issuing bank by courier.", ["sbank", "ibank"]],
        ["Documents are checked", "The issuing bank checks the documents against the LC and informs the buyer.", ["ibank", "buyer"]],
        ["Buyer pays", "The buyer pays the full LC value to the issuing bank, or pays the beneficiary's bank directly, which then confirms by SWIFT.", ["buyer", "ibank", "sbank"]],
        ["Documents are released", "Once full payment is received, the issuing bank releases the documents to the buyer.", ["ibank", "buyer"]],
        ["Goods are collected", "The buyer presents the documents at the port or warehouse and takes the goods.", ["buyer"]]
      ] },
    { name: "Usance LC", actors: ["buyer", "ibank", "sbank", "seller"],
      about: "A usance letter of credit gives the buyer time to pay after delivery, commonly 30, 60 or 90 days and sometimes up to 120.",
      steps: [
        ["LC is issued", "The issuing bank issues the letter of credit to the beneficiary's bank.", ["ibank", "sbank"]],
        ["Seller is informed", "The beneficiary's bank tells the seller that the LC has arrived.", ["sbank", "seller"]],
        ["Goods are shipped", "The seller sends the goods to the port or warehouse.", ["seller"]],
        ["Documents go to the seller's bank", "The seller hands the shipping documents to their bank.", ["seller", "sbank"]],
        ["Documents are presented", "The beneficiary's bank sends the documents to the issuing bank by courier.", ["sbank", "ibank"]],
        ["Documents are checked", "The issuing bank checks the documents and informs the buyer.", ["ibank", "buyer"]],
        ["Payment or consent", "Either the buyer pays in full, or the seller's bank sends a consent message by SWIFT allowing the documents to be released before payment.", ["buyer", "ibank", "sbank"]],
        ["Documents are released", "On full payment or the consent message, the issuing bank releases the documents to the buyer. Without full payment, the amount falls due at the end of the usance period.", ["ibank", "buyer"]],
        ["Goods are collected", "The buyer presents the documents at the port or warehouse and takes the goods.", ["buyer"]]
      ] },
    { name: "Usance LC with collection", actors: ["buyer", "bbank", "ibank", "sbank", "seller"],
      about: "The same as a usance LC, except the documents are routed through the buyer's own bank, which hands them over on a collection basis.",
      steps: [
        ["LC is issued", "The issuing bank issues the letter of credit to the beneficiary's bank.", ["ibank", "sbank"]],
        ["Seller is informed", "The beneficiary's bank tells the seller that the LC has arrived.", ["sbank", "seller"]],
        ["Goods are shipped", "The seller sends the goods to the port or warehouse.", ["seller"]],
        ["Documents go to the seller's bank", "The seller hands the shipping documents to their bank.", ["seller", "sbank"]],
        ["Documents are presented", "The beneficiary's bank sends the documents to the issuing bank by courier.", ["sbank", "ibank"]],
        ["Documents are checked", "The issuing bank checks the documents and informs the buyer.", ["ibank", "buyer"]],
        ["Buyer's bank is asked to handle collection", "The issuing bank asks the buyer's own bank to handle the documents on a collection basis and, if it agrees, couriers them there.", ["ibank", "bbank"]],
        ["Buyer collects the documents", "The buyer collects the documents from their own bank.", ["bbank", "buyer"]],
        ["Goods are collected", "The buyer presents the documents at the port or warehouse and takes the goods.", ["buyer"]]
      ] },
    { name: "Standby LC or bank guarantee", actors: ["buyer", "ibank", "sbank", "seller"],
      about: "A standby LC or guarantee is a safety net, not the payment method. The bank pays only if the buyer fails to pay or perform.",
      steps: [
        ["Instrument is issued", "The issuing bank sends the standby LC or guarantee to the beneficiary's bank.", ["ibank", "sbank"]],
        ["Seller is informed", "The beneficiary's bank tells the seller the instrument has been received.", ["sbank", "seller"]],
        ["Goods are shipped", "The seller sends the goods to the port or warehouse.", ["seller"]],
        ["Documents go straight to the buyer", "The seller sends the shipping documents directly to the buyer, not through the banks.", ["seller", "buyer"]],
        ["Goods are collected", "The buyer presents the documents and takes the goods, then pays the seller as agreed. The seller claims on the instrument only if that payment does not come.", ["buyer"]]
      ] }
  ];
  var cur = 0, step = 0;
  var tabs = $("tabs");
  CYCLES.forEach(function (c, i) {
    var t = el("button", "tab", c.name);
    t.type = "button"; t.setAttribute("role", "tab");
    t.addEventListener("click", function () { cur = i; step = 0; drawCycle(); });
    tabs.appendChild(t);
  });
  function drawCycle() {
    var c = CYCLES[cur], s = c.steps[step];
    Array.prototype.forEach.call(tabs.children, function (t, i) { t.setAttribute("aria-selected", i === cur ? "true" : "false"); });
    $("about").textContent = c.about;
    var ac = $("actors"); ac.textContent = "";
    c.actors.forEach(function (k) {
      var parts = A[k].split("|");
      var d = el("div", "actor" + (s[2].indexOf(k) > -1 ? " on" : ""), parts[0]);
      d.appendChild(el("small", null, parts[1]));
      ac.appendChild(d);
    });
    $("sN").textContent = "Step " + (step + 1) + " of " + c.steps.length;
    $("sH").textContent = s[0];
    $("sP").textContent = s[1];
    $("prev").disabled = step === 0;
    $("next").textContent = step === c.steps.length - 1 ? "Start again" : "Next step";
    var dots = $("dots"); dots.textContent = "";
    c.steps.forEach(function (_, i) {
      var b = el("button", i === step ? "cur" : (i < step ? "done" : ""), String(i + 1));
      b.type = "button"; b.setAttribute("aria-label", "Go to step " + (i + 1));
      b.addEventListener("click", function () { step = i; drawCycle(); });
      dots.appendChild(b);
    });
  }
  $("prev").addEventListener("click", function () { if (step > 0) { step--; drawCycle(); } });
  $("next").addEventListener("click", function () { step = step === CYCLES[cur].steps.length - 1 ? 0 : step + 1; drawCycle(); });
  drawCycle();

  })();

  /* ---------- Glossary ---------- */
  if ($("gl")) (function () {
  var TERMS = [
    ["Letter of credit (LC)", "Instruments", "A bank's written promise to pay the seller, provided the seller presents the documents listed in the LC. It moves the payment risk from the buyer to the buyer's bank."],
    ["Sight LC", "Instruments", "A letter of credit that is paid as soon as correct documents are presented and checked."],
    ["Usance LC", "Instruments", "A letter of credit that is paid after an agreed credit period, so the buyer receives the goods first and pays later."],
    ["Usance period", "Payment terms", "The credit period on a usance LC, usually 30, 60 or 90 days and sometimes as long as 120."],
    ["Standby letter of credit (SBLC)", "Instruments", "A bank's promise to pay the seller only if the buyer fails to pay. It sits in the background as security and is not the normal payment route."],
    ["Bank guarantee (BG)", "Instruments", "A bank's promise to cover a loss up to a fixed amount and until a fixed expiry date if its customer does not do what a contract requires."],
    ["Performance guarantee", "Instruments", "A bank guarantee that pays the beneficiary if the bank's customer fails to deliver or complete the work as agreed."],
    ["Demand guarantee", "Instruments", "A guarantee that the bank must pay when the beneficiary makes a compliant written demand, without first proving the underlying dispute."],
    ["Bid or tender bond", "Instruments", "A guarantee given with a tender, showing the bidder will sign the contract if it wins."],
    ["Post-shipment finance", "Financing", "Credit given to an exporter after the goods are shipped and until the buyer pays."],
    ["Export invoice finance (factoring)", "Financing", "A lender pays most of an export invoice soon after shipment and collects from the overseas buyer on the due date. Also called invoice discounting."],
    ["Advance rate", "Financing", "The share of the invoice the lender pays upfront, commonly 80 to 90 percent. The rest follows when the buyer pays."],
    ["Recourse", "Financing", "Whether the lender can recover the money from the exporter if the buyer does not pay. With recourse it can; without recourse the lender bears that loss."],
    ["Collateral", "Financing", "An asset, such as property or a fixed deposit, pledged to a lender as security."],
    ["Applicant", "Parties", "The party that asks its bank to issue an LC or guarantee, normally the buyer."],
    ["Beneficiary", "Parties", "The party in whose favour an LC or guarantee is issued, normally the seller."],
    ["Issuing bank", "Parties", "The buyer's bank, which issues the LC or guarantee and carries the obligation to pay."],
    ["Advising bank", "Parties", "The bank, usually in the seller's country, that receives the LC, checks it is authentic and passes it to the seller."],
    ["Confirming bank", "Parties", "A second bank that adds its own promise to pay on top of the issuing bank's, used when the seller does not want to rely on the issuing bank alone."],
    ["Authorised Dealer (AD Category-I) bank", "Parties", "A bank licensed by the Reserve Bank of India to handle foreign exchange and trade transactions. Trade instruments used in India should come through such a bank."],
    ["Proforma invoice", "Documents", "A seller's quotation in invoice form, issued before shipment. An LC is usually opened against it."],
    ["Bill of lading", "Documents", "The shipping line's receipt for the goods and the document needed to collect them at the destination port."],
    ["Collection basis", "Payment terms", "Banks pass documents from seller to buyer and collect payment, but give no promise to pay themselves."],
    ["Partial shipment", "Payment terms", "Whether the seller may ship the order in more than one lot. The LC states if this is allowed."],
    ["Trans-shipment", "Payment terms", "Moving the goods from one vessel or mode of transport to another on the way. The LC states if this is allowed."],
    ["Transferable LC", "Instruments", "An LC that the first beneficiary, often a trader, can pass on in whole or part to the actual supplier."],
    ["FOB, CFR, CIF, DDP", "Payment terms", "Standard delivery terms that fix who pays for freight, insurance and duty. Under FOB the buyer arranges freight; under CFR the seller pays freight; under CIF the seller pays freight and insurance; under DDP the seller delivers with duty paid."],
    ["SWIFT", "SWIFT messages", "The secure messaging network banks use to send each other payment instructions and trade instruments."],
    ["MT700", "SWIFT messages", "The SWIFT message an issuing bank sends to the advising bank to issue a letter of credit, setting out its terms."],
    ["MT760", "SWIFT messages", "The SWIFT message used between banks to issue a guarantee or a standby letter of credit."],
    ["MT900", "SWIFT messages", "Confirmation of debit: tells an account holder that an amount has been taken from its account."],
    ["MT910", "SWIFT messages", "Confirmation of credit: tells an account holder that funds have been added to its account."],
    ["MT202", "SWIFT messages", "A bank-to-bank transfer instruction, telling each bank in the chain the amount, currency and receiving bank."],
    ["UCP 600", "Rules", "The International Chamber of Commerce rules that govern most letters of credit worldwide."],
    ["URDG 758", "Rules", "The International Chamber of Commerce rules that govern demand guarantees."]
  ];
  var cats = ["All"].concat(TERMS.map(function (t) { return t[1]; }).filter(function (c, i, a) { return a.indexOf(c) === i; }));
  var gCat = "All", gf = $("gf"), gl = $("gl"), gq = $("gq");
  cats.forEach(function (c) {
    var b = el("button", "chip", c); b.type = "button"; b.setAttribute("aria-pressed", c === gCat ? "true" : "false");
    b.addEventListener("click", function () {
      gCat = c;
      Array.prototype.forEach.call(gf.children, function (x) { x.setAttribute("aria-pressed", x.textContent === c ? "true" : "false"); });
      drawTerms();
    });
    gf.appendChild(b);
  });
  function drawTerms() {
    var q = gq.value.trim().toLowerCase(), n = 0;
    gl.textContent = "";
    TERMS.slice().sort(function (a, b) { return a[0].localeCompare(b[0]); }).forEach(function (t) {
      if (gCat !== "All" && t[1] !== gCat) return;
      if (q && (t[0] + " " + t[2]).toLowerCase().indexOf(q) < 0) return;
      var d = el("div", "term");
      d.appendChild(el("div", "tag", t[1]));
      d.appendChild(el("h3", null, t[0]));
      d.appendChild(el("p", null, t[2]));
      gl.appendChild(d); n++;
    });
    $("ge").hidden = n > 0;
  }
  gq.addEventListener("input", drawTerms);
  drawTerms();

  })();

  /* ---------- Red flags ---------- */
  if ($("flags")) (function () {
  var FLAGS = [
    ["Guarantees or standby LCs from banks nobody has heard of", "Instruments from unrated or offshore issuers are routinely refused by Indian banks and by banks in major trading countries. You pay the fee and the beneficiary's bank will not accept the paper."],
    ["\"Leased\" or \"monetised\" bank instruments", "Offers to rent a guarantee or standby LC, or to turn one into cash, are a long-running pattern of advance-fee fraud. Genuine banks issue against a customer's own sanctioned limit."],
    ["Proof of funds or blocked funds for hire", "A letter showing money that is not yours proves nothing and can amount to misrepresentation to whoever relies on it."],
    ["Safe keeping receipts (SKRs)", "A receipt saying an asset is held somewhere is not a payment promise and cannot be used as security in ordinary trade."],
    ["One-way or two-way MT103, \"MT103/202\", KTT, server-to-server transfers", "These labels are not real banking products. An MT103 is simply a payment message; nobody can sell one as an investment or a guarantee."],
    ["Historical bonds, treasury notes and similar \"assets\" offered as security", "Old or exotic bonds, promissory notes and international bills of exchange are common props in financing fraud and are not accepted by trade finance desks."],
    ["Guarantees that need the issuer's consent to claim", "If the wording says the issuer must first agree before the beneficiary can demand payment, the instrument gives the beneficiary no real protection."],
    ["Full fee upfront, non-refundable even if the bank rejects it", "If the contract says you owe the fee whether or not the beneficiary's bank accepts the instrument, the risk is entirely yours."]
  ];
  var fw = $("flags");
  FLAGS.forEach(function (f, i) {
    var d = document.createElement("details"); if (i === 0) d.open = true;
    d.appendChild(el("summary", null, f[0]));
    d.appendChild(el("p", null, f[1]));
    fw.appendChild(d);
  });

  })();
})();

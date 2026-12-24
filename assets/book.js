/* Booking & Reservation for every template (content.booking; settings in the Studio: src/schema/booking.ts).
   Shown on the booking page (a custom page of kind "booking": pages.js leaves a [data-site-book] box for it) and as a sheet
   that any link to #book, #book=<service id>, ?book or [data-book] opens. Steps: what → day → time → details → done.
   Bookings go to the site's own database (POST <api>/book/<site>), which holds the time so it can't be taken twice; a site
   without one sends the request by email or WhatsApp. The calendar and everything here are built in-house.
   window.SiteBook.mount(C, { preview, site, kind }) is safe to call again after every render. */
(function () {
  "use strict";
  var esc = function (s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); };
  var C = null, O = {}, HOST = null, TAKEN = {}, TAKEN_AT = {}, OPEN = null;
  var DAYK = ["sun", "mon", "tue", "wed", "thu", "fri", "sat"], DAYN = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
  var MON = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
  var CSS = [
    ".sb{--sb-acc:var(--c1,#2f5bea);--sb-on:var(--on-c1,#fff);--sb-text:var(--text,#16202e);--sb-line:var(--line,rgba(0,0,0,.14));--sb-soft:color-mix(in srgb,var(--text,#16202e) 6%,transparent);--sb-surface:var(--surface,#fff);--sb-r:var(--r,12px);color:var(--sb-text);font-family:var(--fb,inherit);max-width:760px}",
    ".sb *{box-sizing:border-box}.sb h2,.sb h3{font-family:var(--fd,inherit);margin:0}",
    ".sb-steps{display:flex;gap:6px;flex-wrap:wrap;margin:0 0 16px;padding:0;list-style:none;font-size:12.5px}.sb-steps li{padding:5px 11px;border-radius:99px;border:1px solid var(--sb-line);opacity:.65}.sb-steps li.on{opacity:1;border-color:var(--sb-acc);color:var(--sb-acc);font-weight:700}.sb-steps li.done{opacity:.9}",
    ".sb-card{border:1px solid var(--sb-line);border-radius:var(--sb-r);background:var(--sb-surface);padding:16px}",
    ".sb-svcs{display:grid;gap:10px;grid-template-columns:repeat(auto-fill,minmax(220px,1fr))}",
    ".sb-svc{display:flex;gap:12px;align-items:flex-start;text-align:left;font:inherit;color:inherit;background:var(--sb-surface);border:1px solid var(--sb-line);border-radius:var(--sb-r);padding:12px;cursor:pointer}",
    ".sb-svc:hover,.sb-svc[aria-pressed=true]{border-color:var(--sb-acc);box-shadow:inset 0 0 0 1px var(--sb-acc)}.sb-svc img{width:56px;height:56px;object-fit:cover;border-radius:calc(var(--sb-r) * .6);flex:none}",
    ".sb-svc b{display:block;font-size:15px}.sb-svc small{display:block;opacity:.75;font-size:12.5px;margin-top:2px}.sb-svc p{margin:6px 0 0;font-size:13px;opacity:.85}",
    ".sb-cal{user-select:none}.sb-cal-h{display:flex;align-items:center;justify-content:space-between;margin-bottom:8px}.sb-cal-h b{font-size:15px}",
    ".sb-nav{font:inherit;width:34px;height:34px;border-radius:99px;border:1px solid var(--sb-line);background:transparent;color:inherit;cursor:pointer}.sb-nav:disabled{opacity:.35;cursor:default}",
    ".sb-grid{display:grid;grid-template-columns:repeat(7,1fr);gap:4px}.sb-grid span{font-size:11px;opacity:.6;text-align:center;padding:4px 0}",
    ".sb-day{font:inherit;font-size:14px;height:42px;border-radius:calc(var(--sb-r) * .6);border:1px solid transparent;background:var(--sb-soft);color:inherit;cursor:pointer}",
    ".sb-day:disabled{background:transparent;opacity:.32;cursor:default;text-decoration:line-through}.sb-day.today{border-color:var(--sb-line)}.sb-day.on,.sb-day.in{background:var(--sb-acc);color:var(--sb-on)}.sb-day.in{opacity:.7}",
    ".sb-slots{display:grid;grid-template-columns:repeat(auto-fill,minmax(92px,1fr));gap:8px}",
    ".sb-slot{font:inherit;font-size:14px;padding:10px 6px;border-radius:calc(var(--sb-r) * .6);border:1px solid var(--sb-line);background:transparent;color:inherit;cursor:pointer}.sb-slot small{display:block;font-size:11px;opacity:.7}",
    ".sb-slot:hover{border-color:var(--sb-acc)}.sb-slot.on{background:var(--sb-acc);color:var(--sb-on);border-color:var(--sb-acc)}.sb-slot:disabled{opacity:.35;cursor:default;text-decoration:line-through}",
    ".sb-row{display:flex;gap:10px;flex-wrap:wrap;align-items:center;margin-top:14px}.sb-f{display:flex;flex-direction:column;gap:5px;font-size:13px;font-weight:600;margin-top:12px}",
    ".sb-in{font:inherit;font-weight:400;font-size:15px;padding:11px 12px;border-radius:calc(var(--sb-r) * .6);border:1px solid var(--sb-line);background:var(--sb-surface);color:inherit;width:100%}.sb-in:focus{outline:2px solid var(--sb-acc);outline-offset:0;border-color:transparent}",
    ".sb-ck{display:flex;gap:9px;align-items:flex-start;font-size:13.5px;margin-top:12px;line-height:1.4}.sb-ck input{margin-top:2px;width:17px;height:17px;accent-color:var(--sb-acc)}",
    ".sb-btn{font:inherit;font-weight:700;font-size:15px;padding:12px 20px;border-radius:var(--sb-r);border:1px solid var(--sb-acc);background:var(--sb-acc);color:var(--sb-on);cursor:pointer;text-decoration:none;display:inline-flex;align-items:center;gap:8px}",
    ".sb-btn.ghost{background:transparent;color:inherit;border-color:var(--sb-line)}.sb-btn:disabled{opacity:.55;cursor:default}",
    ".sb-step{display:inline-flex;align-items:center;border:1px solid var(--sb-line);border-radius:99px;overflow:hidden}.sb-step button{font:inherit;width:38px;height:38px;border:0;background:transparent;color:inherit;font-size:18px;cursor:pointer}.sb-step b{min-width:34px;text-align:center}",
    ".sb-sum{display:flex;flex-direction:column;gap:3px;font-size:14px;padding:12px 14px;border-radius:calc(var(--sb-r) * .6);background:var(--sb-soft);margin-top:12px}",
    ".sb-err{color:#b42318;background:#fef3f2;border:1px solid #fecdca;border-radius:calc(var(--sb-r) * .6);padding:9px 12px;font-size:13.5px;margin-top:12px}",
    ".sb-ok{font-size:15px;line-height:1.5}.sb-ok h3{font-size:22px;margin-bottom:6px}.sb-muted{opacity:.75;font-size:13.5px}.sb-empty{opacity:.75;font-size:14px;padding:6px 0}",
    ".sb-sheet{position:fixed;inset:0;z-index:2147483000;display:flex;align-items:flex-end;justify-content:center;background:rgba(10,14,22,.45)}",
    ".sb-sheet>.sb-panel{width:min(640px,100%);max-height:92dvh;overflow:auto;background:var(--bg,var(--surface,#fff));color:var(--text,#16202e);border-radius:18px 18px 0 0;padding:18px 18px calc(18px + env(safe-area-inset-bottom,0px));box-shadow:0 -10px 40px rgba(0,0,0,.25)}",
    "@media (min-width:700px){.sb-sheet{align-items:center}.sb-sheet>.sb-panel{border-radius:18px}}",
    ".sb-x{float:right;font:inherit;font-size:20px;width:36px;height:36px;border-radius:99px;border:1px solid var(--line,rgba(0,0,0,.14));background:transparent;color:inherit;cursor:pointer}",
    ".sb-who{display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin:0 0 12px}.sb-chip{font:inherit;font-size:13.5px;font-weight:600;padding:7px 13px;border-radius:999px;border:1px solid var(--line,rgba(0,0,0,.14));background:transparent;color:inherit;cursor:pointer}.sb-chip[aria-pressed=true]{background:var(--c1,#2b50e6);border-color:var(--c1,#2b50e6);color:var(--on-c1,#fff)}.sb-wait{margin-top:14px}.sb-wait p{margin:0 0 8px}",
    ".sb-pay{margin-top:14px;padding:14px;border:1px solid var(--line,rgba(0,0,0,.14));border-radius:var(--r,12px)}.sb-pay p{margin:0 0 6px}.sb-pay .sb-row{margin-top:10px}",
    ".sb-head{margin-bottom:14px}.sb-head h2{font-size:clamp(22px,3vw,30px)}.sb-head p{margin:6px 0 0;opacity:.8}",
  ].join("\n");
  function css() { if (document.getElementById("sb-css")) return; var s = document.createElement("style"); s.id = "sb-css"; s.textContent = CSS; document.head.appendChild(s); }
  function host() { if (HOST !== null) return HOST; try { var e = document.getElementById("site-host"); HOST = e ? JSON.parse(e.textContent) : false; } catch (x) { HOST = false; } return HOST; }
  function api() { var h = host(); return h && h.api && h.site ? { url: String(h.api).replace(/\/+$/, ""), site: h.site } : null; }
  /** The booking settings as the site's package allows (content.cms.hide): the same rule as the database's bkCfg. */
  var BC = null, BC_OF = null;
  function B() {
    var b = (C && C.booking) || {}; if (BC_OF === b) return BC;
    var hide = (C && C.cms && Array.isArray(C.cms.hide)) ? C.cms.hide : [], o = b;
    if (hide.some(function (h) { return /^x-booking-/.test(h); })) {
      o = {}; for (var k in b) o[k] = b[k];
      if (hide.indexOf("x-booking-pro") >= 0) { o.mode = "request"; o.services = (Array.isArray(b.services) ? b.services : []).slice(0, 1); }
      if (hide.indexOf("x-booking-pay") >= 0 && (o.pay === "online" || o.pay === "deposit")) o.pay = "venue";
      if (hide.indexOf("x-booking-staff") >= 0) { o.staff = []; o.waitlist = false; }
    }
    BC_OF = b; BC = o; return o;
  }
  function pad(n) { return (n < 10 ? "0" : "") + n; }
  function ymd(d) { return d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate()); }
  function parse(s) { var m = /^(\d{4})-(\d\d)-(\d\d)$/.exec(s || ""); return m ? new Date(+m[1], +m[2] - 1, +m[3]) : null; }
  function hm(s) { var m = /^(\d{1,2}):(\d{2})/.exec(String(s || "")); return m ? +m[1] * 60 + +m[2] : -1; }
  function t2(m) { var h = Math.floor(m / 60), mm = m % 60, ap = h >= 12 ? "pm" : "am", h12 = h % 12 || 12; return h12 + (mm ? ":" + pad(mm) : "") + " " + ap; }
  function t24(m) { return pad(Math.floor(m / 60)) + ":" + pad(m % 60); }
  function human(day) { var d = parse(day); return d ? DAYN[d.getDay()] + ", " + d.getDate() + " " + MON[d.getMonth()] : day; }
  function mode() { var m = B().mode; return /^(appointment|table|class|stay|request)$/.test(m) ? m : "appointment"; }
  function services() { return (Array.isArray(B().services) ? B().services : []).filter(function (s) { return s && s.name; }); }
  function img(v) { if (!v) return ""; if (typeof v === "string") return v; return v.url || v.src || ""; }
  function track(kind) { try { if (window.SiteAnalytics && window.SiteAnalytics.ev) window.SiteAnalytics.ev(kind); } catch (e) { /* analytics never blocks */ } }

  /* ---------- the days and times that can be booked ---------- */
  function rules() { var R = B().rules || {}; return { notice: Math.max(0, +R.notice || 0), ahead: Math.max(1, +R.ahead || 60), step: Math.max(5, +R.step || 30), auto: !!R.auto }; }
  function dayOpen(d) {
    var H = (B().hours || {})[DAYK[d.getDay()]] || {}, blocked = (B().blocked || []).map(String);
    if (H.open === false || blocked.indexOf(ymd(d)) >= 0) return false;
    var now = new Date(), t0 = new Date(now.getFullYear(), now.getMonth(), now.getDate()), last = new Date(t0.getTime() + rules().ahead * 864e5);
    return d >= t0 && d <= last;
  }
  /** Staff (appointments only): who takes a service, and whether they work at a time. */
  function staffFor(S) {
    if (mode() !== "appointment" || !S) return [];
    var nm = String(S.name || "").trim().toLowerCase();
    return (Array.isArray(B().staff) ? B().staff : []).filter(function (p) { return p && p.id && String(p.name || "").trim() && (!String(p.services || "").trim() || String(p.services).toLowerCase().split(/\s*,\s*/).indexOf(nm) >= 0); });
  }
  function works(p, d, m, len) {
    var k = DAYK[d.getDay()]; if (String(p.off || "").toLowerCase().split(/[\s,;]+/).some(function (w) { return w && w.slice(0, 3) === k; })) return false;
    var f = hm(p.from), t = hm(p.to); return !(f >= 0 && m < f) && !(t >= 0 && m + len > t);
  }
  function slotsOf(day, S, who) {
    var d = parse(day); if (!d || !S) return [];
    var H = (B().hours || {})[DAYK[d.getDay()]] || {}, from = hm(H.from), to = hm(H.to), bf = hm(H.breakFrom), bt = hm(H.breakTo);
    if (from < 0 || to <= from) return [];
    var R = rules(), len = Math.max(5, +S.duration || 60), blk = len + Math.max(0, +S.buffer || 0), cap = Math.max(1, Math.floor(+S.capacity || 1));
    var now = new Date(), isToday = ymd(now) === day, nowMin = now.getHours() * 60 + now.getMinutes() + R.notice * 60, out = [];
    for (var m = from; m + len <= to; m += R.step) {
      if (bf >= 0 && bt > bf && m < bt && m + len > bf) continue;
      if (isToday && m < nowMin) continue;
      var SL = staffFor(S);
      if (SL.length) {
        var ov = function (x) { return x.start < m + blk && x.start + x.dur > m; };
        var shut = (TAKEN[day] || []).some(function (x) { return x.blk && (x.svc === S.id || x.svc === "*") && ov(x); });
        var mine = SL.filter(function (p) { return !who || p.id === who; }), free = shut ? 0 : mine.filter(function (p) { return works(p, d, m, len) && !(TAKEN[day] || []).some(function (x) { return !x.blk && x.staff === p.id && ov(x); }); }).length;
        out.push({ m: m, left: free, cap: mine.length }); continue;
      }
      var used = (TAKEN[day] || []).filter(function (x) { return (x.svc === S.id || x.svc === "*") && x.start < m + blk && x.start + x.dur > m; }).reduce(function (a, x) { return a + (x.blk ? cap : +x.n || 1); }, 0);
      out.push({ m: m, left: cap - used, cap: cap });
    }
    return out;
  }
  /** The bookings already made around a month (from the site's database; none in the editor or without a database). */
  function loadTaken(first, done) {
    var A = api(), key = ymd(first).slice(0, 7);
    if (!A || O.preview || (TAKEN_AT[key] && Date.now() - TAKEN_AT[key] < 60000)) { done(); return; }
    var last = new Date(first.getFullYear(), first.getMonth() + 1, 0);
    fetch(A.url + "/book/" + encodeURIComponent(A.site) + "/taken?from=" + ymd(first) + "&to=" + ymd(last)).then(function (r) { return r.ok ? r.json() : { items: [] }; }).then(function (j) {
      Object.keys(TAKEN).forEach(function (k) { if (k.slice(0, 7) === key) delete TAKEN[k]; });
      (j.items || []).forEach(function (x) {
        if (x.day_to) { for (var d = parse(x.day); d && ymd(d) < x.day_to; d = new Date(d.getTime() + 864e5)) (TAKEN[ymd(d)] = TAKEN[ymd(d)] || []).push({ svc: x.svc, start: 0, dur: 1440, n: x.n, stay: 1 }); }
        else (TAKEN[x.day] = TAKEN[x.day] || []).push(x.blk ? { svc: x.svc, start: x.start, dur: x.dur, n: 1, blk: 1, stay: x.dur >= 1440 ? 1 : 0 } : x);
      });
      TAKEN_AT[key] = Date.now(); done();
    }).catch(function () { done(); });
  }

  /* ---------- paying online (a price or a deposit; the time is held while the guest pays) ---------- */
  var GWN = { rz: "Pay online (UPI, card, netbanking)", cf: "Pay with Cashfree", pe: "Pay with PhonePe", st: "Pay by card (Stripe)", pp: "Pay with PayPal" };
  function money(cur, minor) { return (cur === "INR" ? "₹" : cur + " ") + (minor / 100).toFixed(2).replace(/\.00$/, ""); }
  function script(src) { return new Promise(function (ok, no) { var s = document.createElement("script"); s.src = src; s.onload = ok; s.onerror = no; document.head.appendChild(s); }); }
  function post(path, body) { var A = api(); return fetch(A.url + path, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) }).then(function (r) { return r.json().catch(function () { return {}; }).then(function (j) { return { r: r, j: j }; }); }); }
  /** The pay buttons for a booking waiting for its payment. done(err) when Razorpay's checkout ends; the other gateways leave the page and come back to ?bk=…&paid=<gw>. */
  function payBox(P) { return '<div class="sb-pay"><p><b>' + esc(P.deposit ? "Pay a deposit of " + money(P.currency, P.amount) + " to confirm" : "Pay " + money(P.currency, P.amount) + " to confirm") + "</b></p>" + (P.deposit ? '<p class="sb-muted">The rest is paid at the visit.</p>' : "") + '<p class="sb-muted">We hold this time for you for ' + (P.left != null ? P.left : P.hold || 30) + ' minutes while you pay.</p><div class="sb-row">' + (P.pay || []).map(function (g, i) { return '<button type="button" class="sb-btn' + (i ? " ghost" : "") + '" data-gw="' + g + '">' + esc(GWN[g] || "Pay online") + "</button>"; }).join("") + "</div></div>"; }
  function payGo(g, P, who, done) {
    var A = api(); if (!A) return done("Online payment isn't available here.");
    post("/book/pay/" + g + "/" + encodeURIComponent(A.site), { r: P.ref, k: P.k, back: location.origin + location.pathname }).then(function (x) {
      var j = x.j; if (!x.r.ok || !(j.order_id || j.go || j.session)) return done((j && j.error) || "Online payment couldn't start. Please try again.");
      if (g === "cf") return (window.Cashfree ? Promise.resolve() : script("https://sdk.cashfree.com/js/v3/cashfree.js")).then(function () { window.Cashfree({ mode: j.mode }).checkout({ paymentSessionId: j.session, redirectTarget: window.__pcIn ? "_top" : "_self" }); });
      if (g !== "rz") { (window.__pcIn ? top : window).location.href = j.go; return; }
      return (window.Razorpay ? Promise.resolve() : script("https://checkout.razorpay.com/v1/checkout.js")).then(function () {
        new window.Razorpay({ key: j.key, order_id: j.order_id, amount: j.amount, currency: j.currency, name: j.name || "", description: "Booking " + P.ref, prefill: { name: who.name || (j.prefill && j.prefill.name) || "", email: who.email || (j.prefill && j.prefill.email) || undefined, contact: who.phone || (j.prefill && j.prefill.phone) || undefined },
          handler: function (resp) { post("/book/" + encodeURIComponent(A.site) + "/m", { r: P.ref, k: P.k, act: "paid", rz_order: resp.razorpay_order_id, rz_payment: resp.razorpay_payment_id, rz_sig: resp.razorpay_signature }).then(function (y) { done(y.r.ok && y.j.ok ? "" : (y.j && y.j.error) || "The payment went through but we couldn't confirm the booking. Please contact us with your booking number " + P.ref + ".", true); }).catch(function () { done("We couldn't confirm the payment just now. Please contact us with your booking number " + P.ref + "."); }); },
          modal: { ondismiss: function () { done("The payment wasn't completed. You can try again."); } } }).open();
      });
    }).catch(function () { done("We couldn't reach the payment service. Please check your connection and try again."); });
  }

  /* ---------- the GST invoice for what was paid online (assets/invoice.js, loaded when needed) ---------- */
  /** The invoice's settings: the site's own GST invoice details when it has them (a shop or a restaurant), else the booking's. */
  function gstCfg() {
    var bg = B().gst || {}; if (!bg.on) return null;
    var G = C && C.gst && C.gst.gstin ? C.gst : bg; if (!G.gstin && !G.legalName) return null;
    return { gst: { gstin: G.gstin, legalName: G.legalName, address: G.address, state: G.state, pan: G.pan, notes: G.notes, sign: G.sign, prefix: bg.prefix != null && String(bg.prefix) !== "" ? bg.prefix : "BK-", defaultRate: bg.rate != null && String(bg.rate) !== "" ? bg.rate : G.defaultRate, defaultHsn: bg.sac || "9983" },
      brand: (C && C.brand) || {}, invoice: (C && C.invoice) || {}, contact: (C && C.contact) || {}, settings: {}, products: services().map(function (s) { return { id: s.id, gstRate: s.gstRate, hsn: s.sac }; }) };
  }
  /** Opens the invoice: P = { ref, svc, service, amount (smallest unit), cur, at, deposit, name, email, phone, gstin }. */
  function invoice(P) {
    var X = gstCfg(); if (!X) return;
    X.settings.currency = P.cur || "INR";
    var go = function () { window.SiteInvoice.open({ id: P.ref, at: P.at, items: [{ id: P.svc, name: (P.service || "Booking") + (P.deposit ? " (deposit)" : "") + " · " + P.ref, qty: 1, price: P.amount / 100 }], t: { total: P.amount / 100 }, c: { name: P.name, email: P.email, phone: P.phone, gstin: P.gstin } }, X); };
    if (window.SiteInvoice) go(); else script("assets/invoice.js").then(go).catch(function () {});
  }
  function invBtn() { return gstCfg() ? '<button type="button" class="sb-btn ghost" data-inv>GST invoice</button>' : ""; }

  /* ---------- the booking itself ---------- */
  function Flow(box, preset, move) {
    var st = { step: 0, svc: null, day: "", dayTo: "", m: -1, n: 1, month: null, err: "", busy: false, done: null, t0: Date.now(), staff: "", wait: false };
    var list = services(), md = mode();
    if (preset) st.svc = list.filter(function (s) { return s.id === preset; })[0] || null;
    if (!st.svc && list.length === 1) st.svc = list[0];
    var P = B().party || {}; if (md === "table") st.n = Math.max(1, +P.min || 2);
    if (move) { st.n = Math.max(1, +move.n || 1); st.staff = move.staff || ""; }
    var now = new Date(); st.month = new Date(now.getFullYear(), now.getMonth(), 1);
    var STEPS = md === "request" ? ["What", "When", "Your details"] : md === "stay" ? ["What", "Dates", "Your details"] : ["What", "Day", "Time", "Your details"];
    if (list.length <= 1) STEPS = STEPS.slice(1);
    var startAt = list.length <= 1 ? 1 : 0; if (st.step < startAt) st.step = startAt;
    // a link that names the service ("#book=<id>") starts on the day
    function at(name) { var full = md === "request" ? ["What", "When", "Your details"] : md === "stay" ? ["What", "Dates", "Your details"] : ["What", "Day", "Time", "Your details"]; return full.indexOf(name); }
    function go(n) { st.step = n; st.err = ""; draw(); var top = box.getBoundingClientRect().top; if (top < 0 || top > innerHeight * .6) box.scrollIntoView({ block: "start", behavior: "smooth" }); }
    function steps() {
      var full = md === "request" ? ["What", "When", "Your details"] : md === "stay" ? ["What", "Dates", "Your details"] : ["What", "Day", "Time", "Your details"];
      if (move) full = full.slice(0, -1);
      return '<ol class="sb-steps" aria-label="Steps">' + full.map(function (s, i) { return i < startAt ? "" : '<li class="' + (i === st.step ? "on" : i < st.step ? "done" : "") + '"' + (i === st.step ? ' aria-current="step"' : "") + ">" + esc(s) + "</li>"; }).join("") + "</ol>";
    }
    function svcStep() {
      if (!list.length) return '<p class="sb-empty">Bookings open soon.</p>';
      return '<div class="sb-svcs">' + list.map(function (s) {
        var meta = [md !== "stay" && md !== "request" && s.duration ? s.duration + " min" : "", s.price || ""].filter(Boolean).join(" · ");
        return '<button type="button" class="sb-svc" data-svc="' + esc(s.id) + '" aria-pressed="' + (st.svc && st.svc.id === s.id) + '">' + (img(s.image) ? '<img src="' + esc(img(s.image)) + '" alt="">' : "") + "<span><b>" + esc(s.name) + "</b>" + (meta ? "<small>" + esc(meta) + "</small>" : "") + (s.desc ? "<p>" + esc(s.desc) + "</p>" : "") + "</span></button>";
      }).join("") + "</div>";
    }
    function cal() {
      var m0 = st.month, y = m0.getFullYear(), mo = m0.getMonth(), first = new Date(y, mo, 1), days = new Date(y, mo + 1, 0).getDate(), lead = (first.getDay() + 6) % 7;
      var now = new Date(), thisMonth = new Date(now.getFullYear(), now.getMonth(), 1), lastMonth = new Date(now.getTime() + rules().ahead * 864e5); lastMonth = new Date(lastMonth.getFullYear(), lastMonth.getMonth(), 1);
      var h = '<div class="sb-cal"><div class="sb-cal-h"><button type="button" class="sb-nav" data-mon="-1" aria-label="Previous month"' + (m0 <= thisMonth ? " disabled" : "") + ">‹</button><b>" + MON[mo] + " " + y + '</b><button type="button" class="sb-nav" data-mon="1" aria-label="Next month"' + (m0 >= lastMonth ? " disabled" : "") + '>›</button></div><div class="sb-grid" role="grid">';
      ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].forEach(function (d) { h += '<span aria-hidden="true">' + d + "</span>"; });
      for (var i = 0; i < lead; i++) h += "<i></i>";
      for (var dd = 1; dd <= days; dd++) {
        var d = new Date(y, mo, dd), k = ymd(d), ok = dayOpen(d);
        if (ok && md !== "stay" && md !== "request" && st.svc) ok = slotsOf(k, st.svc, st.staff).some(function (x) { return x.left >= (md === "class" ? st.n : 1); }) || (!!B().waitlist && !move && dayOpen(d));
        if (ok && md === "stay" && st.svc) ok = !(TAKEN[k] || []).some(function (x) { return x.blk && x.stay && (x.svc === "*" || x.svc === st.svc.id); }) && (!(TAKEN[k] || []).some(function (x) { return x.svc === st.svc.id && x.stay; }) || (TAKEN[k] || []).filter(function (x) { return x.svc === st.svc.id; }).reduce(function (a, x) { return a + (+x.n || 1); }, 0) < Math.max(1, +st.svc.capacity || 1));
        var on = k === st.day || (md === "stay" && k === st.dayTo), inR = md === "stay" && st.day && st.dayTo && k > st.day && k < st.dayTo;
        h += '<button type="button" class="sb-day' + (on ? " on" : inR ? " in" : "") + (k === ymd(now) ? " today" : "") + '" data-day="' + k + '"' + (ok ? "" : " disabled") + ' aria-label="' + esc(human(k)) + (ok ? "" : ", not available") + '"' + (on ? ' aria-pressed="true"' : "") + ">" + dd + "</button>";
      }
      return h + "</div></div>";
    }
    function whoPick() {
      var SL = staffFor(st.svc); if (!SL.length || B().pickStaff === false || move) return "";
      return '<div class="sb-who" role="group" aria-label="Who"><span class="sb-muted">With</span>' + [{ id: "", name: "Anyone" }].concat(SL).map(function (p) { return '<button type="button" class="sb-chip" data-who="' + esc(p.id) + '" aria-pressed="' + (st.staff === p.id) + '">' + esc(p.name) + "</button>"; }).join("") + "</div>";
    }
    function waitBtn() { return B().waitlist && !move ? '<div class="sb-wait"><p class="sb-muted">Can\'t find a time that suits you?</p><button type="button" class="sb-btn ghost" data-wait>Join the waitlist for ' + esc(human(st.day)) + "</button></div>" : ""; }
    function slotStep() {
      var sl = slotsOf(st.day, st.svc, st.staff), need = md === "class" ? st.n : 1;
      if (!sl.some(function (x) { return x.left >= need; })) return whoPick() + '<p class="sb-empty">No times left on ' + esc(human(st.day)) + "." + (B().waitlist && !move ? "" : " Please pick another day.") + "</p>" + waitBtn();
      return whoPick() + '<p class="sb-muted" style="margin:0 0 10px">' + esc(human(st.day)) + "</p>" + '<div class="sb-slots">' + sl.map(function (x) {
        var ok = x.left >= need;
        return '<button type="button" class="sb-slot' + (x.m === st.m ? " on" : "") + '" data-m="' + x.m + '"' + (ok ? "" : " disabled") + ">" + t2(x.m) + (md === "class" ? "<small>" + (x.left > 0 ? x.left + " left" : "Full") + "</small>" : "") + "</button>";
      }).join("") + "</div>" + (sl.some(function (x) { return x.left < need; }) ? waitBtn() : "");
    }
    function counter(label, min, max) { return '<div class="sb-row"><span style="font-weight:600;font-size:14px">' + esc(label) + '</span><span class="sb-step"><button type="button" data-n="-1" aria-label="Fewer">−</button><b aria-live="polite">' + st.n + '</b><button type="button" data-n="1" aria-label="More">+</button></span></div>'; }
    function summary() {
      var s = st.svc ? esc(st.svc.name) : "", when = md === "stay" ? esc(human(st.day)) + " to " + esc(human(st.dayTo)) : esc(human(st.day)) + (st.m >= 0 ? " at " + t2(st.m) : "");
      var who = st.staff ? (staffFor(st.svc).filter(function (p) { return p.id === st.staff; })[0] || {}).name : "";
      if (st.wait) when = esc(human(st.day)) + " · waitlist";
      return '<div class="sb-sum"><b>' + s + "</b><span>" + when + "</span>" + (who ? "<span>With " + esc(who) + "</span>" : "") + (md === "table" ? "<span>" + st.n + (st.n === 1 ? " person" : " people") + "</span>" : md === "class" ? "<span>" + st.n + (st.n === 1 ? " seat" : " seats") + "</span>" : "") + (st.svc && st.svc.price ? "<span>" + esc(st.svc.price) + (B().pay === "venue" ? " · paid at the visit" : "") + "</span>" : "") + "</div>";
    }
    function details() {
      var A = B().ask || {}, Q = Array.isArray(B().questions) ? B().questions : [];
      var h = summary() + '<form class="sb-form" novalidate>' +
        '<label class="sb-f">Your name<input class="sb-in" name="name" autocomplete="name" required></label>' +
        (A.phone !== false ? '<label class="sb-f">Phone<input class="sb-in" name="phone" type="tel" inputmode="tel" autocomplete="tel" required></label>' : "") +
        (A.email !== false ? '<label class="sb-f">Email<input class="sb-in" name="email" type="email" inputmode="email" autocomplete="email" required></label>' : "") +
        (md === "request" ? '<label class="sb-f">Preferred time (optional)<input class="sb-in" name="start" type="time"></label>' : "");
      Q.forEach(function (q, i) {
        if (!q || !q.label) return; var nm = "q" + i, rq = q.required ? " required" : "";
        if (q.kind === "long") h += '<label class="sb-f">' + esc(q.label) + '<textarea class="sb-in" rows="3" name="' + nm + '"' + rq + "></textarea></label>";
        else if (q.kind === "choice") h += '<label class="sb-f">' + esc(q.label) + '<select class="sb-in" name="' + nm + '"' + rq + '><option value="">Choose</option>' + String(q.options || "").split(",").map(function (o) { o = o.trim(); return o ? '<option>' + esc(o) + "</option>" : ""; }).join("") + "</select></label>";
        else if (q.kind === "yes") h += '<label class="sb-ck"><input type="checkbox" name="' + nm + '"' + rq + "><span>" + esc(q.label) + "</span></label>";
        else h += '<label class="sb-f">' + esc(q.label) + '<input class="sb-in" name="' + nm + '"' + rq + "></label>";
      });
      if (gstCfg() && (B().gst || {}).askGstin !== false && !st.wait) h += '<label class="sb-f">GSTIN (optional, for a business invoice)<input class="sb-in" name="gstin" autocomplete="off" maxlength="15" style="text-transform:uppercase"></label>';
      if (A.notes !== false) h += '<label class="sb-f">' + esc(A.notesLabel || "Anything we should know?") + '<textarea class="sb-in" rows="3" name="notes"></textarea></label>';
      if (B().consent) h += '<label class="sb-ck"><input type="checkbox" name="consent" required><span>' + esc(B().consent) + "</span></label>";
      h += '<input type="text" name="website" tabindex="-1" autocomplete="off" aria-hidden="true" style="position:absolute;left:-9999px;width:1px;height:1px">';
      h += (st.err ? '<p class="sb-err" role="alert">' + esc(st.err) + "</p>" : "") + '<div class="sb-row"><button type="submit" class="sb-btn"' + (st.busy ? " disabled" : "") + ">" + (st.busy ? "Sending…" : esc(st.wait ? "Join the waitlist" : md === "request" ? "Send request" : rules().auto ? "Confirm booking" : "Request booking")) + '</button><button type="button" class="sb-btn ghost" data-back>Back</button></div></form>';
      return h;
    }
    function ics() {
      var d = parse(st.day), s = st.svc || {}, st0, en;
      if (!d) return "";
      if (md === "stay") { st0 = st.day.replace(/-/g, ""); en = (st.dayTo || st.day).replace(/-/g, ""); }
      else { var mm = st.m >= 0 ? st.m : 600, len = Math.max(15, +s.duration || 60); st0 = st.day.replace(/-/g, "") + "T" + pad(Math.floor(mm / 60)) + pad(mm % 60) + "00"; var e2 = mm + len; en = st.day.replace(/-/g, "") + "T" + pad(Math.floor(e2 / 60) % 24) + pad(e2 % 60) + "00"; }
      var site = (O.site || document.title || "").replace(/[,;\n]/g, " ");
      var body = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Picaffectz//Booking//EN", "BEGIN:VEVENT", "UID:" + (st.done && st.done.ref || Date.now()) + "@" + location.host, "DTSTAMP:" + new Date().toISOString().replace(/[-:]/g, "").slice(0, 15) + "Z",
        (md === "stay" ? "DTSTART;VALUE=DATE:" : "DTSTART:") + st0, (md === "stay" ? "DTEND;VALUE=DATE:" : "DTEND:") + en, "SUMMARY:" + (s.name || "Booking") + (site ? " · " + site : ""), "URL:" + location.origin + location.pathname, "END:VEVENT", "END:VCALENDAR"].join("\r\n");
      return "data:text/calendar;charset=utf-8," + encodeURIComponent(body);
    }
    function contactNum() {
      var c = (C && C.contact) || {}, cands = [c.whatsapp, c.wa, c.phone, c.mobile, C && C.addons && C.addons.chat && C.addons.chat.kind === "whatsapp" ? C.addons.chat.value : ""];
      for (var i = 0; i < cands.length; i++) { var n = String(cands[i] || "").replace(/[^\d]/g, ""); if (n.length >= 10) return n.length === 10 ? "91" + n : n; }
      return "";
    }
    function contactMail() { var c = (C && C.contact) || {}; var e = String(c.email || c.mail || ""); return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e) ? e : ""; }
    function text() { var s = st.svc || {}; return "Booking request: " + (s.name || "") + "\n" + (md === "stay" ? human(st.day) + " to " + human(st.dayTo) : human(st.day) + (st.m >= 0 ? " at " + t2(st.m) : "")) + (md === "table" ? "\nPeople: " + st.n : md === "class" ? "\nSeats: " + st.n : ""); }
    function doneView() {
      var r = st.done, ok = r.status === "confirmed" || r.status === "moved", msg = r.status === "waitlist" ? "You're on the waitlist. We'll get in touch if a place opens." : r.status === "moved" ? "Your booking has its new time. If you gave us an email address, the details are on their way." : B().success || (ok ? "Thank you. Your booking is confirmed." : r.sent ? "Your request is ready to send. Send it and we'll confirm your booking." : "Thank you. Your booking is requested; we'll confirm it shortly.");
      var wa = contactNum(), h = '<div class="sb-ok" role="status"><h3>' + (r.status === "waitlist" ? "On the waitlist" : r.status === "moved" ? "Booking moved" : ok ? "Booked" : r.sent ? "Almost done" : "Request sent") + "</h3><p>" + esc(msg) + "</p>" + (r.paid ? "<p>Your payment is received.</p>" : "") + summary() + (r.ref ? '<p class="sb-muted">Booking number: <b>' + esc(r.ref) + "</b></p>" : "") + '<div class="sb-row">';
      if (r.sent && wa) h += '<a class="sb-btn" target="_blank" rel="noopener" href="https://wa.me/' + wa + "?text=" + encodeURIComponent(text() + "\nName: " + r.name) + '">Send on WhatsApp</a>';
      if (r.sent && contactMail()) h += '<a class="sb-btn' + (wa ? " ghost" : "") + '" href="mailto:' + contactMail() + "?subject=" + encodeURIComponent("Booking request") + "&body=" + encodeURIComponent(text() + "\nName: " + r.name) + '">Send by email</a>';
      if (r.inv) h += invBtn();
      if (!r.sent && r.status !== "waitlist") h += '<a class="sb-btn ghost" download="booking.ics" href="' + ics() + '">Add to calendar</a>' + (wa ? '<a class="sb-btn ghost" target="_blank" rel="noopener" href="https://wa.me/' + wa + "?text=" + encodeURIComponent("Hi! About my booking " + (r.ref || "") + ": ") + '">Message us on WhatsApp</a>' : "");
      return h + "</div></div>";
    }
    function draw() {
      var h = "";
      if (st.done) h = doneView();
      else if (st.pay) h = summary() + payBox(st.pay) + (st.err ? '<p class="sb-err" role="alert">' + esc(st.err) + "</p>" : "") + (st.busy ? '<p class="sb-muted">Opening the payment…</p>' : "");
      else {
        h = steps();
        var name = (md === "request" ? ["What", "When", "Your details"] : md === "stay" ? ["What", "Dates", "Your details"] : ["What", "Day", "Time", "Your details"])[st.step];
        if (name === "What") h += svcStep();
        else if (name === "Day" || name === "When" || name === "Dates") {
          if (md === "table" && !move) h += counter("How many people", 1, 99);
          if (md === "class" && !move) h += counter("Seats", 1, 99);
          if (st.err) h += '<p class="sb-err" role="alert">' + esc(st.err) + "</p>";
          h += '<div class="sb-card" style="margin-top:12px">' + cal() + "</div>";
          if (md === "stay") h += '<p class="sb-muted">' + (st.day && !st.dayTo ? "Now choose the day you leave." : st.day ? esc(human(st.day)) + " to " + esc(human(st.dayTo)) : "Choose the day you arrive.") + "</p>";
          h += '<div class="sb-row">' + (startAt === 0 ? '<button type="button" class="sb-btn ghost" data-back>Back</button>' : "") + (md === "stay" ? '<button type="button" class="sb-btn" data-next' + (st.day && st.dayTo ? "" : " disabled") + ">Continue</button>" : md === "request" ? '<button type="button" class="sb-btn" data-next' + (st.day ? "" : " disabled") + ">Continue</button>" : "") + "</div>";
        } else if (name === "Time") h += (st.err ? '<p class="sb-err" role="alert">' + esc(st.err) + "</p>" : "") + slotStep() + '<div class="sb-row"><button type="button" class="sb-btn ghost" data-back>Back</button>' + (st.busy ? '<span class="sb-muted">Saving…</span>' : "") + "</div>";
        else h += details();
      }
      box.innerHTML = h; bind();
    }
    function bind() {
      box.querySelectorAll("[data-svc]").forEach(function (b) { b.onclick = function () { st.svc = list.filter(function (s) { return s.id === b.getAttribute("data-svc"); })[0]; st.day = st.dayTo = ""; st.m = -1; track("booking_started"); go(at(md === "request" ? "When" : md === "stay" ? "Dates" : "Day")); }; });
      box.querySelectorAll("[data-mon]").forEach(function (b) { b.onclick = function () { st.month = new Date(st.month.getFullYear(), st.month.getMonth() + +b.getAttribute("data-mon"), 1); loadTaken(st.month, draw); }; });
      box.querySelectorAll("[data-day]").forEach(function (b) { b.onclick = function () {
        var k = b.getAttribute("data-day");
        if (md === "stay") { if (!st.day || st.dayTo || k <= st.day) { st.day = k; st.dayTo = ""; } else st.dayTo = k; draw(); return; }
        st.day = k; st.m = -1; if (md === "request") { draw(); return; } go(at("Time"));
      }; });
      box.querySelectorAll("[data-m]").forEach(function (b) { b.onclick = function () { st.m = +b.getAttribute("data-m"); st.wait = false; if (move) doMove(); else go(at("Your details")); }; });
      box.querySelectorAll("[data-n]").forEach(function (b) { b.onclick = function () { var P = B().party || {}, lo = md === "table" ? Math.max(1, +P.min || 1) : 1, hi = md === "table" ? Math.max(lo, +P.max || 10) : Math.max(1, +(st.svc && st.svc.capacity) || 1); st.n = Math.min(hi, Math.max(lo, st.n + +b.getAttribute("data-n"))); draw(); }; });
      box.querySelectorAll("[data-inv]").forEach(function (b) { b.onclick = function () { if (st.done && st.done.inv) invoice(st.done.inv); }; });
      box.querySelectorAll("[data-who]").forEach(function (b) { b.onclick = function () { st.staff = b.getAttribute("data-who"); st.m = -1; draw(); }; });
      box.querySelectorAll("[data-wait]").forEach(function (b) { b.onclick = function () { st.wait = true; st.m = -1; go(at("Your details")); }; });
      box.querySelectorAll("[data-next]").forEach(function (b) { b.onclick = function () { if (move) doMove(); else go(at("Your details")); }; });
      box.querySelectorAll("[data-back]").forEach(function (b) { b.onclick = function () { var to = st.step - 1; if (to < startAt) return; if (md !== "stay" && md !== "request" && to === at("Time") && st.step === at("Your details")) to = at("Time"); go(to); }; });
      var f = box.querySelector(".sb-form"); if (f) f.onsubmit = function (e) { e.preventDefault(); submit(f); };
      box.querySelectorAll("[data-gw]").forEach(function (b) { b.onclick = function () { if (st.busy) return; st.busy = true; st.err = ""; draw(); payGo(b.getAttribute("data-gw"), st.pay, st.who || {}, function (e, paid) { st.busy = false; if (!e && paid) { st.done = { status: "confirmed", ref: st.pay.ref, name: (st.who || {}).name, paid: 1, inv: { ref: st.pay.ref, svc: st.svc && st.svc.id, service: st.svc && st.svc.name, amount: st.pay.amount, cur: st.pay.currency, at: new Date().toISOString(), deposit: st.pay.deposit, name: (st.who || {}).name, email: (st.who || {}).email, phone: (st.who || {}).phone, gstin: (st.who || {}).gstin } }; st.pay = null; track("booking_completed"); } else st.err = e; draw(); }); }; });
    }
    function doMove() {
      var A2 = api(); if (!A2 || st.busy) return;
      st.busy = true; st.err = ""; draw();
      fetch(A2.url + "/book/" + encodeURIComponent(A2.site) + "/m", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ r: move.ref, k: move.k, act: "move", day: st.day, dayTo: st.dayTo, start: st.m >= 0 ? t24(st.m) : "" }) })
        .then(function (r) { return r.json().catch(function () { return {}; }).then(function (j) { return { r: r, j: j }; }); })
        .then(function (x) {
          st.busy = false;
          if (x.r.ok && x.j.ok) { st.done = { status: "moved", ref: move.ref }; draw(); return; }
          st.err = (x.j && x.j.error) || "The booking couldn't be moved. Please try again."; TAKEN_AT = {}; st.m = -1; loadTaken(st.month, draw);
        }).catch(function () { st.busy = false; st.err = "We couldn't reach the booking service. Please check your connection and try again."; draw(); });
    }
    function submit(f) {
      var fd = {}; Array.prototype.forEach.call(f.elements, function (el) { if (!el.name) return; fd[el.name] = el.type === "checkbox" ? el.checked : String(el.value || "").trim(); });
      var A = B().ask || {}, bad = "";
      if (!fd.name || fd.name.length < 2) bad = "Please enter your name.";
      else if (A.phone !== false && String(fd.phone || "").replace(/\D/g, "").length < 6) bad = "Please enter your phone number.";
      else if (A.email !== false && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(fd.email || "")) bad = "Please enter a valid email address.";
      else if (B().consent && !fd.consent) bad = "Please tick the box to agree.";
      else (B().questions || []).forEach(function (q, i) { if (!bad && q && q.required && !fd["q" + i]) bad = "Please answer: " + q.label; });
      if (bad) { st.err = bad; draw(); var bx = box.querySelector(".sb-form"); if (bx) Object.keys(fd).forEach(function (k) { var el = bx.elements[k]; if (el && el.type !== "checkbox") el.value = fd[k]; else if (el) el.checked = !!fd[k]; }); return; }
      var answers = {}; (B().questions || []).forEach(function (q, i) { if (q && q.label && fd["q" + i] !== undefined && fd["q" + i] !== "" && fd["q" + i] !== false) answers[q.label] = fd["q" + i] === true ? "Yes" : fd["q" + i]; });
      var body = { svc: st.svc && st.svc.id, day: st.day, dayTo: st.dayTo, start: md === "request" ? fd.start : st.m >= 0 ? t24(st.m) : "", n: st.n, name: fd.name, phone: fd.phone || "", email: fd.email || "", notes: fd.notes || "", answers: answers, consent: !!fd.consent, website: fd.website || "", took: Date.now() - st.t0, gstin: String(fd.gstin || "").toUpperCase(), staff: st.staff || "", waitlist: st.wait || undefined, page: location.origin + location.pathname };
      var A2 = api();
      if (O.preview) { st.done = { status: rules().auto ? "confirmed" : "requested", ref: "PREVIEW", name: fd.name }; draw(); return; }
      if (!A2) { st.done = { status: "requested", sent: true, name: fd.name }; track("booking_completed"); draw(); return; }
      st.busy = true; st.err = ""; draw();
      fetch(A2.url + "/book/" + encodeURIComponent(A2.site), { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) })
        .then(function (r) { return r.json().catch(function () { return {}; }).then(function (j) { return { r: r, j: j }; }); })
        .then(function (x) {
          st.busy = false;
          if (x.r.ok && x.j.ok && x.j.status === "unpaid") { st.pay = { ref: x.j.ref, k: x.j.k, pay: x.j.pay, amount: x.j.amount, currency: x.j.currency, deposit: x.j.deposit, hold: x.j.hold }; st.who = { name: fd.name, email: fd.email, phone: fd.phone, gstin: String(fd.gstin || "").toUpperCase() }; draw(); return; }
          if (x.r.ok && x.j.ok) { st.done = { status: x.j.status, ref: x.j.ref, name: fd.name }; track("booking_completed"); draw(); return; }
          st.err = (x.j && (x.j.error || x.j.message)) || "The booking couldn't be saved. Please try again.";
          if (x.r.status === 409) { TAKEN_AT = {}; st.m = -1; loadTaken(st.month, function () { go(md === "stay" || md === "request" ? at(md === "stay" ? "Dates" : "When") : at("Time")); st.err = (x.j && x.j.error) || "That time has just been taken. Please pick another."; draw(); }); return; }
          draw(); var bx = box.querySelector(".sb-form"); if (bx) Object.keys(fd).forEach(function (k) { var el = bx.elements[k]; if (el && el.type !== "checkbox") el.value = fd[k]; else if (el) el.checked = !!fd[k]; });
        }).catch(function () { st.busy = false; st.err = "We couldn't reach the booking service. Please check your connection and try again."; draw(); });
    }
    if (move && st.svc) startAt = at(md === "request" ? "When" : md === "stay" ? "Dates" : "Day");
    if (preset && st.svc) st.step = at(md === "request" ? "When" : md === "stay" ? "Dates" : "Day");
    loadTaken(st.month, draw); draw();
    return st;
  }

  function header(withClose) { var b = B(); return '<div class="sb-head">' + (withClose ? '<button type="button" class="sb-x" aria-label="Close">×</button>' : "") + "<h2>" + esc(b.title || "Book") + "</h2>" + (b.intro ? "<p>" + esc(b.intro) + "</p>" : "") + "</div>"; }
  /** The booking page's box (left by pages.js on the custom page of kind "booking"). */
  function mountPage() {
    document.querySelectorAll("[data-site-book]").forEach(function (el) {
      if (el.getAttribute("data-sb-on") === "1" && el.firstChild) return;
      el.setAttribute("data-sb-on", "1"); el.innerHTML = '<div class="sb" id="site-book"><div class="sb-flow"></div></div>';
      var pre = ""; try { pre = new URLSearchParams(location.search).get("service") || ""; } catch (e) {}
      Flow(el.querySelector(".sb-flow"), pre);
    });
  }
  /** The sheet any "Book now" link opens. */
  function openSheet(pre, fill) {
    if (OPEN) OPEN.remove();
    var back = document.activeElement, s = document.createElement("div"); s.className = "sb-sheet"; s.setAttribute("role", "dialog"); s.setAttribute("aria-modal", "true"); s.setAttribute("aria-label", B().title || "Book");
    s.innerHTML = '<div class="sb-panel"><div class="sb">' + header(true) + '<div class="sb-flow"></div></div></div>'; document.body.appendChild(s); OPEN = s;
    var close = function () { s.remove(); OPEN = null; document.removeEventListener("keydown", key); if (back && back.focus) back.focus(); if (/^#book/.test(location.hash)) history.replaceState(null, "", location.pathname + location.search); if (/[?&]bk=/.test(location.search)) history.replaceState(null, "", location.pathname + location.hash); };
    var key = function (e) { if (e.key === "Escape") close(); };
    s.addEventListener("click", function (e) { if (e.target === s) close(); }); s.querySelector(".sb-x").onclick = close; document.addEventListener("keydown", key);
    if (fill) fill(s.querySelector(".sb-flow"), s); else Flow(s.querySelector(".sb-flow"), pre || ""); setTimeout(function () { var f = s.querySelector("button,[href],input"); if (f) f.focus(); }, 30);
  }
  /** The guest's own link (?bk=REF.KEY, from their email): the booking, and changing or cancelling it. */
  function openManage(ref, k, paidGw) {
    var A = api(); if (!A) return;
    openSheet("", function (flow, sheet) {
      var info = null, ask = false, busy = false, err = "", gone = false, note = "";
      function when() { return info.dayTo ? human(info.day) + " to " + human(info.dayTo) : human(info.day) + (info.start >= 0 ? " at " + t2(info.start) : ""); }
      function draw() {
        if (!info) { flow.innerHTML = err ? '<p class="sb-err" role="alert">' + esc(err) + "</p>" : '<p class="sb-muted">Loading your booking…</p>'; return; }
        var stName = { requested: "Requested", confirmed: "Confirmed", cancelled: "Cancelled", completed: "Completed", noshow: "Missed", unpaid: "Waiting for payment", expired: "Not paid" }[info.status] || info.status;
        var h = '<div class="sb-ok"><h3>' + (gone ? "Booking cancelled" : "Your booking") + '</h3><div class="sb-sum"><b>' + esc(info.service) + "</b><span>" + esc(when()) + "</span>" + (info.with ? "<span>With " + esc(info.with) + "</span>" : "") + (info.n > 1 ? "<span>" + info.n + (mode() === "class" ? " seats" : " people") + "</span>" : "") + "<span>" + esc(stName) + '</span></div><p class="sb-muted">Booking number: <b>' + esc(info.ref) + "</b></p>";
        if (note) h += "<p>" + esc(note) + "</p>";
        if (info.status === "unpaid" && info.pay && info.pay.length) h += payBox(info) + (busy ? '<p class="sb-muted">Opening the payment…</p>' : "");
        else if (info.status === "expired") h += '<p class="sb-muted">The time held for this booking ran out before it was paid. Please book again.</p>';
        if (err) h += '<p class="sb-err" role="alert">' + esc(err) + "</p>";
        if (info.paid && gstCfg()) h += '<div class="sb-row">' + invBtn() + "</div>";
        if (gone) h += "<p>Your booking is cancelled. If you gave us an email address, we've sent a note to confirm it.</p>";
        else if (info.canChange) h += ask ? '<p>Cancel this booking? Its time goes to someone else.</p><div class="sb-row"><button type="button" class="sb-btn" data-yes' + (busy ? " disabled" : "") + ">" + (busy ? "Cancelling…" : "Yes, cancel it") + '</button><button type="button" class="sb-btn ghost" data-no>Keep it</button></div>'
          : '<div class="sb-row"><button type="button" class="sb-btn" data-move>Change the time</button><button type="button" class="sb-btn ghost" data-cancel>Cancel booking</button></div>';
        else if (info.status === "requested" || info.status === "confirmed") h += '<p class="sb-muted">' + esc(info.cut ? "Bookings can be changed or cancelled up to " + info.cut + " hour" + (info.cut === 1 ? "" : "s") + " before. Please get in touch with us instead." : "This booking can't be changed online any more. Please get in touch with us.") + "</p>";
        flow.innerHTML = h + "</div>";
        var q = function (s) { return flow.querySelector(s); };
        if (q("[data-inv]")) q("[data-inv]").onclick = function () { var p = info.paid; invoice({ ref: info.ref, svc: info.svc, service: info.service, amount: p.amount, cur: p.cur, at: p.at, deposit: p.deposit, name: p.name, email: p.email, phone: p.phone, gstin: p.gstin }); };
        if (q("[data-cancel]")) q("[data-cancel]").onclick = function () { ask = true; err = ""; draw(); };
        if (q("[data-no]")) q("[data-no]").onclick = function () { ask = false; draw(); };
        if (q("[data-move]")) q("[data-move]").onclick = function () { flow.innerHTML = ""; Flow(flow, info.svc, { ref: ref, k: k, n: info.n, staff: info.staff }); };
        flow.querySelectorAll("[data-gw]").forEach(function (b) { b.onclick = function () { if (busy) return; busy = true; err = ""; draw(); payGo(b.getAttribute("data-gw"), { ref: ref, k: k, amount: info.amount, currency: info.currency, deposit: info.deposit, pay: info.pay }, {}, function (e, paid) { busy = false; if (!e && paid) { info.status = "confirmed"; note = "Thank you. Your payment is received and your booking is confirmed."; if (load) load(); } else err = e; draw(); }); }; });
        if (q("[data-yes]")) q("[data-yes]").onclick = function () {
          busy = true; draw();
          fetch(A.url + "/book/" + encodeURIComponent(A.site) + "/m", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ r: ref, k: k, act: "cancel" }) })
            .then(function (r) { return r.json().catch(function () { return {}; }).then(function (j) { return { r: r, j: j }; }); })
            .then(function (x) { busy = false; ask = false; if (x.r.ok && x.j.ok) { gone = true; info.status = "cancelled"; info.canChange = false; } else err = (x.j && x.j.error) || "It couldn't be cancelled. Please try again."; draw(); })
            .catch(function () { busy = false; err = "We couldn't reach the booking service. Please check your connection and try again."; draw(); });
        };
      }
 draw();
      var load = function () { return fetch(A.url + "/book/" + encodeURIComponent(A.site) + "/m?r=" + encodeURIComponent(ref) + "&k=" + encodeURIComponent(k))
        .then(function (r) { return r.json().catch(function () { return {}; }).then(function (j) { return { r: r, j: j }; }); })
        .then(function (x) { if (x.r.ok && x.j.ref) info = x.j; else err = (x.j && x.j.error) || "This booking link isn't valid."; draw(); })
        .catch(function () { err = "We couldn't reach the booking service. Please check your connection and try again."; draw(); }); };
      // back from a payment page (?paid=<gw>): the database asks the gateway, then the booking shows as it now is
      if (paidGw) { flow.innerHTML = '<p class="sb-muted">Confirming your payment…</p>'; post("/book/" + encodeURIComponent(A.site) + "/m", { r: ref, k: k, act: "paid", gw: paidGw }).then(function (x) { if (x.r.ok && x.j.ok) note = "Thank you. Your payment is received and your booking is confirmed."; else err = (x.j && x.j.error) || ""; load(); }).catch(function () { load(); }); }
      else load();
    });
  }
  var bound = false;
  function bindLinks() {
    if (bound) return; bound = true;
    document.addEventListener("click", function (e) {
      if (!B().on) return;
      var a = e.target && e.target.closest ? e.target.closest('a[href^="#book"],a[href*="?book"],[data-book]') : null; if (!a) return;
      var h = a.getAttribute("href") || "", m = /#book=([\w-]+)/.exec(h) || /[?&]book=([\w-]+)/.exec(h), pre = a.getAttribute("data-book") || (m ? m[1] : "");
      e.preventDefault(); openSheet(pre);
    });
    var mk = /[?&]bk=(B[A-Z0-9]{4,12})\.([\w-]{10,40})/.exec(location.search); if (mk) { var pg = /[?&]paid=(rz|cf|pe|st|pp)\b/.exec(location.search); setTimeout(function () { if (B().on) openManage(mk[1], mk[2], pg ? pg[1] : ""); }, 400); return; }
    var hh = /^#book(?:=([\w-]+))?$/.exec(location.hash); if (hh) setTimeout(function () { if (B().on) openSheet(hh[1] || ""); }, 400);
  }
  function mount(c, o) { C = c; O = o || {}; if (!B().on) return; css(); mountPage(); bindLinks(); }
  window.SiteBook = { mount: mount, open: function (pre) { if (B().on) { css(); openSheet(pre); } },
    /** The booking inside another box (Picachat's chat): the same steps, in place. */
    inline: function (el, pre) { if (!B().on || !el || (C && C.cms && Array.isArray(C.cms.hide) && C.cms.hide.indexOf("x-booking-chat") >= 0)) return false; css(); el.classList.add("sb"); Flow(el, pre || ""); return true; } };
})();

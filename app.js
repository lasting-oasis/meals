/* A Year at the Table: the page itself.
   Holds what is on screen, loads the data files lazily, and turns taps into changes.
   Pure logic lives in logic.js, saving in store.js, HTML in views.js. */
(function (root) {
  "use strict";
  var L = root.YT.logic, S = root.YT.store, V = root.YT.views;
  var doc = root.document;
  var TABS = ["today", "calendar", "shopping", "recipes", "about"];
  var PAGE = 60;

  var now = L.fromJsDate(new Date());
  var m = {
    today: now,
    date: now,
    minDate: { y: now.y, m: 1, d: 1 },
    maxDate: { y: now.y + 1, m: 12, d: 31 },
    calYear: now.y,
    calMonth: 0,
    route: { view: "today", recipeId: null, ctx: null, backLabel: "", from: null },
    filters: { q: "", meal: "", main: "", tags: [], quick: false },
    shown: PAGE,
    swap: null,       /* {dateKey, meal, q} while the swap sheet is open */
    weekMealsOpen: false,
    copyText: null,   /* the list as text, when the clipboard refused it */
    meta: null, pantry: null, photos: null,
    art: null, monthArt: null,
    store: S,
    household: 2
  };
  var months = {};          /* month number -> {state: "loading" | "ready" | "error", data} */
  var metaState = "loading", pantryState = "idle";
  var recipeCache = null;
  var mainEl, sheetEl, sheetBody, toastEl, syncEl;
  var lastHtml = null, lastViewId = "", renderQueued = false, started = false;
  var toastTimer = null, toastUndo = null, sheetKind = "", lastSwapHtml = null, lastSyncHtml = null;

  /* ---------- the model the views read ---------- */

  m.monthInfo = function (n) {
    var out = { name: L.MONTHS[n - 1], status: "soon", recipes: 0, days: 0, theme: "", intro: "" };
    var info = m.meta && m.meta.months && m.meta.months[String(n)];
    if (info && typeof info === "object") {
      if (info.status === "draft" || info.status === "checked") out.status = info.status;
      out.recipes = Number(info.recipes) || 0;
      out.days = Number(info.days) || 0;
      if (typeof info.theme === "string") out.theme = info.theme;
      if (typeof info.intro === "string") out.intro = info.intro;
    }
    if (spanish()) { var th = I.theme(n); if (th) { out.theme = th[0]; out.intro = th[1]; } }
    return out;
  };

  /* Months whose days can be opened */
  m.readyMonths = function () {
    var out = [];
    for (var n = 1; n <= 12; n++) if (m.monthInfo(n).status !== "soon") out.push(n);
    return out;
  };

  /* Months that have a data file, even one that only holds recipes so far */
  function hasFile(n) { var info = m.monthInfo(n); return info.status !== "soon" || info.recipes > 0; }
  m.fileMonths = function () {
    var out = [];
    for (var n = 1; n <= 12; n++) if (hasFile(n)) out.push(n);
    return out;
  };

  /* soon | idle | loading | ready | error */
  m.monthState = function (n) {
    if (!m.meta) return "loading";
    if (!hasFile(n)) return "soon";
    var e = months[n];
    return e ? e.state : "idle";
  };

  var I = root.YT.i18n || null;
  function spanish() { return !!I && I.es(); }

  /* The English month with the Spanish text laid over it, built once. */
  function inSpanish(data, es) {
    var out = { month: data.month, theme: es.theme || data.theme, intro: es.intro || data.intro, status: data.status, recipes: {}, days: {} };
    Object.keys(data.recipes).forEach(function (id) {
      var r = data.recipes[id], t = es.recipes && es.recipes[id];
      if (!t) { out.recipes[id] = r; return; }
      var c = {};
      Object.keys(r).forEach(function (k) { c[k] = r[k]; });
      c.name = t.name; c.blurb = t.blurb; c.steps = t.steps; if (t.tip) c.tip = t.tip;
      if (t.ing && t.ing.length === r.ing.length) c.ing = r.ing.map(function (x, i) { return [x[0], x[1], t.ing[i][0], t.ing[i][1]]; });
      c.es = true;
      out.recipes[id] = c;
    });
    Object.keys(data.days).forEach(function (d) {
      var day = data.days[d], c = {};
      Object.keys(day).forEach(function (k) { c[k] = day[k]; });
      if (es.notes && es.notes[d]) c.note = es.notes[d];
      out.days[d] = c;
    });
    return out;
  }

  m.monthData = function (n) {
    var e = months[n];
    if (!e || !e.data) return null;
    if (!spanish()) return e.data;
    if (!e.es) { loadSpanish(n); return e.data; }
    if (!e.merged || e.mergedFrom !== e.data) { e.merged = inSpanish(e.data, e.es); e.mergedFrom = e.data; }
    return e.merged;
  };

  var esAsked = {};
  function loadSpanish(n) {
    var e = months[n];
    if (!e || !e.data || esAsked[n] === e.data) return;
    esAsked[n] = e.data;
    fetchJson("data/es-m" + L.pad(n) + ".json").then(function (es) {
      if (!es || !es.recipes || !months[n]) return;
      months[n].es = es; months[n].merged = null;
      recipeCache = null; lastHtml = null; lastSwapHtml = null; sheetKind = "";
      scheduleRender();
    }, function () { /* not translated yet: English stays */ });
  }

  var esNames = null;
  function spanishPantry() {
    if (!spanish() || !m.pantry) return;
    fetchJson("data/es-pantry.json").then(function (names) {
      esNames = names;
      usePantry();
      lastHtml = null; scheduleRender();
    }, function () { /* English names */ });
  }
  function usePantry() {
    if (!pantryEn) return;
    if (!spanish() || !esNames) { m.pantry = pantryEn; return; }
    var out = {};
    Object.keys(pantryEn).forEach(function (k) { out[k] = pantryEn[k].slice(); if (esNames[k]) out[k][0] = esNames[k]; });
    m.pantry = out;
  }
  var pantryEn = null;

  m.recipe = function (id) {
    var n = L.monthOfRecipe(id), d = n ? m.monthData(n) : null;
    return (d && d.recipes && d.recipes[id]) || null;
  };

  m.allRecipes = function () {
    if (recipeCache) return recipeCache;
    var list = [];
    for (var n = 1; n <= 12; n++) {
      var d = m.monthData(n);
      if (d && d.recipes) Object.keys(d.recipes).forEach(function (id) { var r = d.recipes[id]; if (r && r.id && L.MEAL_NAMES[r.meal]) list.push(r); });
    }
    recipeCache = L.sortRecipes(list);
    return recipeCache;
  };

  /* One date, resolved: its state, the four recipes after swaps, and what is cooked. */
  m.day = function (date) {
    var n = date.m, st = m.monthState(n), key = L.key(date);
    var out = { state: st, cooked: S.cooked(key), ids: null, planned: null, recipes: {}, swapped: {}, note: "", pending: false };
    if (st === "idle") { ensureMonth(n); out.state = "loading"; return out; }
    if (st !== "ready") return out;
    var ids = L.dayIds(m.monthData(n), date, S.swaps(key));
    if (!ids) { out.state = "unwritten"; return out; }
    out.state = "ready"; out.ids = ids.ids; out.planned = ids.planned; out.note = ids.note;
    L.MEALS.forEach(function (k) {
      var id = ids.ids[k], r = id ? m.recipe(id) : null;
      if (!r && id && id !== ids.planned[k]) {
        /* a swap whose month is not loaded yet, or whose recipe has gone */
        var sn = L.monthOfRecipe(id), sst = m.monthState(sn);
        if (sst === "idle") { ensureMonth(sn); sst = "loading"; }
        if (sst === "loading") out.pending = true;
        else { id = ids.planned[k]; out.ids[k] = id; r = id ? m.recipe(id) : null; }
      }
      out.recipes[k] = r;
      out.swapped[k] = !!r && id !== ids.planned[k];
    });
    return out;
  };

  /* The Sunday to Saturday week of the selected day, added up. */
  m.shopping = function (ascii) {
    var week = L.weekDates(m.date), loading = false, failed = false;
    L.monthsOf(week).forEach(function (n) {
      var st = m.monthState(n);
      if (st === "idle") { ensureMonth(n); loading = true; }
      else if (st === "loading") loading = true;
      else if (st === "error") failed = true;
    });
    if (!m.pantry && pantryState === "loading") loading = true;
    var days = week.map(function (dt) {
      var d = m.day(dt);
      if (d.pending) loading = true;
      return { date: dt, recipes: d.state === "ready" ? d.recipes : null };
    });
    if (loading) return { loading: true, days: days };
    var list = L.buildShopping(days.map(function (d) { return d.recipes; }), m.pantry || {}, m.household, !!ascii);
    return { loading: false, failed: failed, list: list, days: days };
  };

  /* ---------- loading the data files ---------- */

  function fetchJson(path) {
    var ctl = typeof root.AbortController === "function" ? new root.AbortController() : null;
    var timer = setTimeout(function () { if (ctl) ctl.abort(); }, 20000);
    var opts = { cache: "no-store" };
    if (ctl) opts.signal = ctl.signal;
    return root.fetch(path, opts).then(function (res) {
      if (!res.ok) throw new Error("HTTP " + res.status);
      return res.json();
    }).then(function (v) { clearTimeout(timer); return v; }, function (e) { clearTimeout(timer); throw e; });
  }

  function validMeta(o) { return !!o && typeof o === "object" && !!o.months && typeof o.months === "object"; }
  function validMonth(o) { return !!o && typeof o === "object" && !!o.recipes && typeof o.recipes === "object" && !Array.isArray(o.recipes); }

  function loadMeta() {
    return fetchJson("data/meta.json").then(function (meta) {
      if (!validMeta(meta)) throw new Error("meta.json is not a plan");
      var changed = !m.meta || m.meta.updated !== meta.updated;
      m.meta = meta; metaState = "ok";
      return changed;
    });
  }

  function loadPantry() {
    pantryState = "loading";
    return fetchJson("data/pantry.json").then(function (p) {
      if (p && typeof p === "object") { m.pantry = p; pantryEn = p; }
      pantryState = "ok";
      spanishPantry();
    }, function () { pantryState = "error"; }).then(scheduleRender);
  }

  /* Photos are optional: no file simply means drawings everywhere. */
  function loadPhotos() {
    return fetchJson("data/photos.json").then(function (p) {
      if (p && typeof p === "object" && !Array.isArray(p)) { m.photos = p; scheduleRender(); }
    }, function () { /* no photos yet */ });
  }

  function ensureMonth(n, force) {
    if (!(n >= 1 && n <= 12)) return;
    if (!m.meta || !hasFile(n)) return;
    var e = months[n];
    if (e && (e.busy || (!force && (e.data || e.state === "error")))) return;
    var keep = e && e.data ? e.data : null;       /* while a newer copy loads, keep showing the one we have */
    months[n] = { state: keep ? "ready" : "loading", data: keep, busy: true };
    fetchJson("data/m" + L.pad(n) + ".json").then(function (data) {
      if (!validMonth(data)) throw new Error("month file is not a month");
      if (!data.days || typeof data.days !== "object") data.days = {};
      months[n] = { state: "ready", data: data, busy: false };
      recipeCache = null;
    }, function () {
      months[n] = { state: keep ? "ready" : "error", data: keep, busy: false };
    }).then(scheduleRender);
  }

  function ensureAllMonths() { m.fileMonths().forEach(function (n) { ensureMonth(n); }); }

  /* Ask for the plan's index again. When it is newer, refresh what is already loaded. */
  var lastCheck = 0;
  function checkForUpdate() {
    if (!m.meta) return;
    lastCheck = Date.now();
    loadMeta().then(function (changed) {
      if (!changed) return;
      loadPantry();
      loadPhotos();
      Object.keys(months).forEach(function (k) { ensureMonth(+k, true); });
      if (m.route.view === "recipes") ensureAllMonths();
      scheduleRender();
    }, function () { /* keep what we have */ });
  }

  function bootData() {
    metaState = "loading";
    scheduleRender();
    loadMeta().then(function () {
      lastCheck = Date.now();
      loadPantry();
      loadPhotos();
      if (m.route.view === "recipes") ensureAllMonths();
      if (m.route.view === "recipe") ensureMonth(L.monthOfRecipe(m.route.recipeId));
      if (m.calMonth) ensureMonth(m.calMonth);
      scheduleRender();
    }, function () { metaState = "error"; scheduleRender(); });
  }

  /* ---------- drawing ---------- */

  function scheduleRender() {
    if (renderQueued) return;
    renderQueued = true;
    setTimeout(function () { renderQueued = false; render(); }, 0);
  }

  function viewHtml() {
    if (!m.meta) return metaState === "error" ? V.loadError() : V.boot();
    switch (m.route.view) {
      case "recipe": return V.recipe(m);
      case "calendar": return V.calendar(m);
      case "shopping": return V.shopping(m);
      case "recipes": return V.recipes(m);
      case "about": return V.about(m);
      default: return V.today(m);
    }
  }

  function currentTab() {
    var r = m.route;
    if (r.view !== "recipe") return r.view;
    return (r.from && TABS.indexOf(r.from.view) >= 0) ? r.from.view : "recipes";
  }

  function focusByKey(scope, key) {
    if (!key || /["\\\]]/.test(key[1])) return;
    var el = key[0] === "id" ? doc.getElementById(key[1]) : scope.querySelector('[data-key="' + key[1] + '"]');
    if (!el || el.disabled) return;
    try { el.focus({ preventScroll: true }); } catch (e) { /* older browsers */ }
  }

  function keyOf(el) {
    if (!el || !el.getAttribute) return null;
    var k = el.getAttribute("data-key");
    if (k) return ["data-key", k];
    return el.id ? ["id", el.id] : null;
  }

  function render() {
    if (!mainEl) return;
    m.household = S.household();
    m.art = root.ART || null;
    m.monthArt = root.MONTH_ART || null;
    var active = doc.activeElement;
    var typing = active && (active.id === "rq") && m.route.view === "recipes" && doc.getElementById("rresults");
    if (typing) {
      /* never rebuild a field someone is typing in: refresh the results under it */
      doc.getElementById("rresults").innerHTML = V.recipeResults(m);
      doc.getElementById("rcount").textContent = V.recipeCount(m);
      lastHtml = null;
    } else {
      var html;
      try { html = viewHtml(); }
      catch (e) { if (root.console) root.console.error(e); html = V.loadError(); }
      if (html !== lastHtml) {
        var key = active && mainEl.contains(active) ? keyOf(active) : null;
        var sel = null;
        try { if (key && typeof active.selectionStart === "number") sel = [active.selectionStart, active.selectionEnd]; } catch (e) { sel = null; }
        /* a row that scrolls sideways (the tag chips) keeps its place through the redraw */
        var rowEl = mainEl.querySelector(".chiprow-tags"), rowX = rowEl ? rowEl.scrollLeft : 0;
        mainEl.innerHTML = html;
        lastHtml = html;
        if (rowX) { var row2 = mainEl.querySelector(".chiprow-tags"); if (row2) row2.scrollLeft = rowX; }
        if (key) {
          focusByKey(mainEl, key);
          var again = doc.activeElement;
          try { if (sel && again && again.setSelectionRange) again.setSelectionRange(sel[0], sel[1]); } catch (e) { /* not a text field */ }
        }
      }
    }
    var r = m.route;
    var viewId = r.view + ":" + (r.view === "recipe" ? r.recipeId : r.view === "calendar" ? m.calMonth : "");
    if (viewId !== lastViewId) {
      var first = lastViewId === "";
      lastViewId = viewId;
      mainEl.classList.remove("enter");
      void mainEl.offsetWidth;
      mainEl.classList.add("enter");
      /* the thing that was tapped is gone: hand keyboard and screen-reader focus to the new view */
      if (!first && (!doc.activeElement || doc.activeElement === doc.body)) {
        try { mainEl.focus({ preventScroll: true }); } catch (e) { /* fine */ }
      }
    }
    updateChrome();
    renderSheet();
    saveUi();
  }

  function updateChrome() {
    var tab = currentTab();
    var btns = doc.querySelectorAll(".tab");
    for (var i = 0; i < btns.length; i++) {
      if (btns[i].getAttribute("data-to") === tab) btns[i].setAttribute("aria-current", "page");
      else btns[i].removeAttribute("aria-current");
    }
    if (syncEl) {
      var chip = V.syncChip(m);
      if (lastSyncHtml !== chip) { syncEl.innerHTML = chip; lastSyncHtml = chip; }
    }
  }

  /* ---------- the sheet (swap picker, copy fallback) ---------- */

  function openSheet() {
    if (sheetEl.open) return;
    try {
      if (typeof sheetEl.showModal === "function") sheetEl.showModal();
      else sheetEl.setAttribute("open", "");
    } catch (e) { sheetEl.setAttribute("open", ""); }
  }

  function closeSheet() {
    m.swap = null; m.copyText = null; sheetKind = "";
    if (!sheetEl) return;
    try { if (sheetEl.open && typeof sheetEl.close === "function") sheetEl.close(); else sheetEl.removeAttribute("open"); }
    catch (e) { sheetEl.removeAttribute("open"); }
  }

  function renderSheet() {
    if (!sheetEl) return;
    if (m.swap) {
      var kind = "swap:" + m.swap.dateKey + ":" + m.swap.meal;
      if (sheetKind !== kind) {
        sheetBody.innerHTML = V.swapSheet(m);
        sheetKind = kind;
        lastSwapHtml = null;
        openSheet();
      } else {
        var res = doc.getElementById("swap-results");
        var html = V.swapResults(m);
        if (res && lastSwapHtml !== html) {
          var key = sheetBody.contains(doc.activeElement) ? keyOf(doc.activeElement) : null;
          res.innerHTML = html;
          lastSwapHtml = html;
          if (key && key[0] === "data-key") focusByKey(sheetBody, key);
        }
      }
    } else if (m.copyText !== null) {
      if (sheetKind !== "copy") {
        sheetBody.innerHTML = V.copySheet(m.copyText);
        sheetKind = "copy";
        openSheet();
        var box = doc.getElementById("copy-text");
        try { box.focus(); box.select(); } catch (e) { /* fine */ }
      }
    } else if (sheetKind || sheetEl.open) {
      closeSheet();
    }
  }

  /* ---------- small messages ---------- */

  function toast(text, undo) {
    if (!toastEl) return;
    toastUndo = undo || null;
    toastEl.innerHTML = "<span>" + V.esc(text) + "</span>" + (undo ? '<button type="button" data-act="toast-undo">Undo</button>' : "");
    toastEl.classList.add("is-on");
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(hideToast, undo ? 8000 : 4000);
  }

  function hideToast() {
    if (toastTimer) { clearTimeout(toastTimer); toastTimer = null; }
    toastUndo = null;
    if (toastEl) toastEl.classList.remove("is-on");
  }

  /* ---------- where we are ---------- */

  function hashFor() {
    var r = m.route;
    if (r.view === "recipe" && r.recipeId) return "recipe-" + r.recipeId;
    if (r.view === "calendar") return m.calMonth ? "month-" + m.calYear + "-" + L.pad(m.calMonth) : "calendar";
    if (r.view === "today") return L.same(m.date, m.today) ? "today" : "day-" + L.key(m.date);
    return r.view;
  }

  function setHash() {
    var h = hashFor();
    try { if (root.location.hash.replace(/^#/, "") !== h) root.location.hash = h; } catch (e) { /* the frame may not allow it */ }
  }

  function inRange(date) { return L.cmp(date, m.minDate) >= 0 && L.cmp(date, m.maxDate) <= 0; }

  /* Read a plain #name. Gives true when it named a place we know. */
  function applyHash(h) {
    h = String(h || "").replace(/^#/, "");
    var x;
    if (TABS.indexOf(h) >= 0) {
      m.route = { view: h, recipeId: null, ctx: null, backLabel: "", from: null };
      if (h === "today") m.date = m.today;
      if (h === "calendar") m.calMonth = 0;
      return true;
    }
    if ((x = /^day-(\d{4}-\d{2}-\d{2})$/.exec(h))) {
      var d = L.parseKey(x[1]);
      if (!d || !inRange(d)) return false;
      m.date = d;
      m.route = { view: "today", recipeId: null, ctx: null, backLabel: "", from: null };
      return true;
    }
    if ((x = /^month-(\d{4})-(\d{2})$/.exec(h))) {
      var y = +x[1], mo = +x[2];
      if (mo < 1 || mo > 12 || y < m.minDate.y || y > m.maxDate.y) return false;
      m.calYear = y; m.calMonth = mo;
      m.route = { view: "calendar", recipeId: null, ctx: null, backLabel: "", from: null };
      return true;
    }
    if ((x = /^recipe-(\d{2}-[blds]\d{2,3})$/.exec(h))) {
      x[1] = L.currentId(x[1]);
      if (!L.monthOfRecipe(x[1])) return false;
      if (m.route.view === "recipe" && m.route.recipeId === x[1]) return true;
      m.route = { view: "recipe", recipeId: x[1], ctx: null, backLabel: "Recipes", from: { view: "recipes", scroll: 0 } };
      return true;
    }
    return false;
  }

  function afterNav(scrollTo) {
    if (m.route.view === "recipes") ensureAllMonths();
    if (m.route.view === "recipe") ensureMonth(L.monthOfRecipe(m.route.recipeId));
    if (m.route.view === "calendar" && m.calMonth) ensureMonth(m.calMonth);
    hideToast();
    setHash();
    render();
    try { root.scrollTo(0, scrollTo || 0); } catch (e) { /* fine */ }
  }

  function goTab(view) {
    if (view === "today" && m.route.view === "today") m.date = m.today;
    if (view === "calendar") {
      if (m.route.view === "calendar") m.calMonth = 0;
      else if (!m.calMonth) m.calYear = inYear(m.date.y);
    }
    m.route = { view: view, recipeId: null, ctx: null, backLabel: "", from: null };
    afterNav(0);
  }

  function inYear(y) { return Math.min(m.maxDate.y, Math.max(m.minDate.y, y)); }

  function backLabelFor(view) {
    if (view === "today") return L.fmtLong(m.date);
    if (view === "shopping") return "Shopping list";
    if (view === "calendar") return "Calendar";
    return "Recipes";
  }

  function openRecipe(id, dateKey, meal) {
    var prev = m.route;
    var from = prev.view === "recipe" ? prev.from : { view: prev.view, scroll: root.scrollY || 0 };
    var ctx = dateKey && L.parseKey(dateKey) && L.MEAL_NAMES[meal] ? { dateKey: dateKey, meal: meal } : null;
    m.route = { view: "recipe", recipeId: id, ctx: ctx, backLabel: backLabelFor(from ? from.view : "recipes"), from: from };
    afterNav(0);
  }

  function goBack() {
    var from = m.route.from || { view: "recipes", scroll: 0 };
    m.route = { view: TABS.indexOf(from.view) >= 0 ? from.view : "recipes", recipeId: null, ctx: null, backLabel: "", from: null };
    afterNav(from.scroll || 0);
  }

  function setDate(d) {
    m.date = L.clampDate(d, m.minDate, m.maxDate);
  }

  /* ---------- what a tap does ---------- */

  function mealWord(k) { return (L.MEAL_NAMES[k] || "Meal").toLowerCase(); }

  function doSwap(dateKey, meal, recipeId, quiet) {
    var date = L.parseKey(dateKey);
    if (!date || !L.MEAL_NAMES[meal]) return;
    var day = m.day(date);
    var planned = day.planned ? day.planned[meal] : null;
    var before = S.swaps(dateKey)[meal] || null;
    var next = recipeId && recipeId !== planned ? recipeId : null;
    S.setSwap(dateKey, meal, next);
    var shownId = next || planned;
    if (m.route.view === "recipe" && m.route.ctx && m.route.ctx.dateKey === dateKey && m.route.ctx.meal === meal && shownId) {
      m.route.recipeId = shownId;
      setHash();
    }
    if (quiet) return;
    var r = shownId ? m.recipe(shownId) : null;
    var text = next
      ? L.MEAL_NAMES[meal] + " on " + L.fmtShort(date) + " is now " + (r ? r.name : "your pick") + "."
      : "Back to the planned " + mealWord(meal) + " on " + L.fmtShort(date) + ".";
    toast(text, function () { doSwap(dateKey, meal, before, true); render(); toast("Swap undone."); });
  }

  function copyList() {
    var sh = m.shopping(true);
    if (sh.loading || !sh.list || !sh.list.meals) return;
    var week = L.weekDates(m.date);
    var ticks = S.shopTicks(L.key(week[0])), tickedIds = {};
    sh.list.aisles.forEach(function (a) { a.items.forEach(function (it) { if (S.isTicked(ticks, it.id)) tickedIds[it.id] = 1; }); });
    sh.list.staples.forEach(function (it) { if (S.isTicked(ticks, it.id)) tickedIds[it.id] = 1; });
    var title = "Shopping list, " + L.fmtRange(week[0], week[6]) + " (cooking for " + m.household + ")";
    var text = L.shoppingText(title, sh.list, tickedIds);
    if (spanish()) text = I.textBlock(text);
    var fallback = function () {
      var ok = false;
      try {
        var ta = doc.createElement("textarea");
        ta.value = text; ta.setAttribute("readonly", ""); ta.style.position = "fixed"; ta.style.opacity = "0"; ta.style.top = "0";
        doc.body.appendChild(ta); ta.select();
        ok = doc.execCommand && doc.execCommand("copy");
        doc.body.removeChild(ta);
      } catch (e) { ok = false; }
      if (ok) toast("List copied. Ticked items are left out.");
      else { m.copyText = text; renderSheet(); }
    };
    try {
      if (root.navigator && root.navigator.clipboard && root.navigator.clipboard.writeText) {
        root.navigator.clipboard.writeText(text).then(function () { toast("List copied. Ticked items are left out."); }, fallback);
      } else fallback();
    } catch (e) { fallback(); }
  }

  var ACTIONS = {
    "nav": function (d) { if (TABS.indexOf(d.to) >= 0) goTab(d.to); },
    "skip": function () { try { mainEl.focus(); } catch (e) { /* fine */ } },
    "day-step": function (d) { setDate(L.addDays(m.date, +d.step || 0)); setHash(); render(); },
    "week-step": function (d) { setDate(L.addDays(m.date, 7 * (+d.step || 0))); render(); },
    "go-today": function () { m.date = m.today; setHash(); render(); },
    "pick-day": function (d) {
      var dt = L.parseKey(d.date);
      if (!dt) return;
      setDate(dt);
      m.route = { view: "today", recipeId: null, ctx: null, backLabel: "", from: null };
      afterNav(0);
    },
    "open-recipe": function (d) { if (L.monthOfRecipe(d.id)) openRecipe(d.id, d.date, d.meal); },
    "back": goBack,
    "toggle-cooked": function (d) { if (L.parseKey(d.date) && L.MEAL_NAMES[d.meal]) S.toggleCooked(d.date, d.meal); },
    "toggle-day": function (d) {
      if (!L.parseKey(d.date)) return;
      var before = S.cooked(d.date), all = before.length === 4;
      S.setCooked(d.date, all ? "" : "blds");
      toast(all ? "Day cleared." : "Whole day marked as cooked.", function () { S.setCooked(d.date, before); });
    },
    "open-swap": function (d) {
      if (!L.parseKey(d.date) || !L.MEAL_NAMES[d.meal]) return;
      m.swap = { dateKey: d.date, meal: d.meal, q: "" };
      sheetKind = "";
      renderSheet();
    },
    "choose-swap": function (d) {
      if (!m.swap || !L.monthOfRecipe(d.id)) return;
      var sw = m.swap;
      closeSheet();
      doSwap(sw.dateKey, sw.meal, d.id);
      render();
    },
    "undo-swap": function (d) {
      closeSheet();
      doSwap(d.date, d.meal, null);
      render();
    },
    "use-recipe": function (d) { doSwap(d.date, d.meal, d.id); render(); },
    "close-sheet": function () { closeSheet(); },
    "household": function (d) { S.setHousehold(+d.value); },
    "copy-list": copyList,
    "retry-week": function () { L.monthsOf(L.weekDates(m.date)).forEach(function (n) { if (m.monthState(n) === "error") { delete months[n]; ensureMonth(n); } }); render(); },
    "retry-month": function (d) { var n = +d.month; delete months[n]; ensureMonth(n); render(); },
    "retry-boot": bootData,
    "cal-year": function (d) { m.calYear = inYear(+d.value || m.today.y); setHash(); render(); },
    "open-month": function (d) {
      var n = +d.month;
      if (!(n >= 1 && n <= 12)) return;
      /* opened from outside the calendar: a month that has already passed this year means next year's */
      if (m.route.view !== "calendar") m.calYear = n < m.today.m ? m.today.y + 1 : m.today.y;
      m.calMonth = n;
      m.route = { view: "calendar", recipeId: null, ctx: null, backLabel: "", from: null };
      afterNav(0);
    },
    "close-month": function () { m.calMonth = 0; afterNav(0); },
    "month-step": function (d) {
      var n = m.calMonth + (+d.step || 0), y = m.calYear;
      if (n < 1) { n = 12; y--; }
      if (n > 12) { n = 1; y++; }
      if (y < m.minDate.y || y > m.maxDate.y) return;
      m.calMonth = n; m.calYear = y;
      ensureMonth(n); setHash(); render();
    },
    "filter-meal": function (d) { m.filters.meal = L.MEAL_NAMES[d.value] ? d.value : ""; m.shown = PAGE; render(); },
    "filter-quick": function () { m.filters.quick = !m.filters.quick; m.shown = PAGE; render(); },
    "filter-tag": function (d) {
      var i = m.filters.tags.indexOf(d.value);
      if (i >= 0) m.filters.tags.splice(i, 1); else if (d.value) m.filters.tags.push(d.value);
      m.shown = PAGE; render();
    },
    "clear-filters": function () { m.filters = { q: "", meal: "", main: "", tags: [], quick: false }; m.shown = PAGE; lastHtml = null; render(); },
    "more-recipes": function () { m.shown += PAGE; render(); },
    "load-all": function () { ensureAllMonths(); render(); },
    "toast-undo": function () { var fn = toastUndo; hideToast(); if (fn) fn(); }
  };

  function act(name, data, el) {
    var fn = ACTIONS[name];
    if (fn) fn(data || {}, el);
  }

  function onClick(e) {
    var t = e.target;
    if (t === sheetEl) { closeSheet(); return; }           /* a tap on the dimmed backdrop */
    var el = t && t.closest ? t.closest("[data-act]") : null;
    if (!el || el.disabled) return;
    var tag = el.tagName;
    if (tag === "INPUT" || tag === "SELECT") return;       /* those report through change */
    act(el.getAttribute("data-act"), el.dataset, el);
  }

  function onChange(e) {
    var el = e.target;
    if (!el || !el.getAttribute) return;
    var a = el.getAttribute("data-act");
    if (a === "shop-tick") S.setShopTick(el.getAttribute("data-week"), el.getAttribute("data-id"), !!el.checked);
    else if (a === "filter-main") { m.filters.main = L.MAIN_NAMES[el.value] ? el.value : ""; m.shown = PAGE; render(); }
  }

  var typeTimer = null;
  function onInput(e) {
    var el = e.target;
    if (!el) return;
    if (el.id === "rq") {
      m.filters.q = el.value; m.shown = PAGE;
      if (typeTimer) clearTimeout(typeTimer);
      typeTimer = setTimeout(render, 120);
    } else if (el.id === "swap-q" && m.swap) {
      m.swap.q = el.value;
      if (typeTimer) clearTimeout(typeTimer);
      typeTimer = setTimeout(renderSheet, 120);
    }
  }

  function onKey(e) {
    if (e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey) return;
    var t = e.target, tag = t && t.tagName;
    if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT" || (sheetEl && sheetEl.open)) return;
    if (m.route.view === "today" && m.meta) {
      if (e.key === "ArrowLeft") act("day-step", { step: -1 });
      else if (e.key === "ArrowRight") act("day-step", { step: 1 });
    }
  }

  /* ---------- keeping your place across reloads ---------- */

  function uiState() {
    return {
      v: 1, at: Date.now(), view: m.route.view, recipeId: m.route.recipeId, ctx: m.route.ctx, backLabel: m.route.backLabel, from: m.route.from,
      date: L.key(m.date), wasToday: L.same(m.date, m.today), calYear: m.calYear, calMonth: m.calMonth,
      filters: m.filters, shown: m.shown, scroll: root.scrollY || 0
    };
  }

  var uiTimer = null;
  function saveUi() {
    if (uiTimer) return;
    uiTimer = setTimeout(function () {
      uiTimer = null;
      try { root.sessionStorage.setItem("year-at-the-table:ui", JSON.stringify(uiState())); } catch (e) { /* fine without it */ }
    }, 400);
  }

  function restoreUi(d) {
    if (!d || d.v !== 1 || typeof d.view !== "string") return false;
    var date = L.parseKey(d.date);
    if (date && inRange(date)) m.date = d.wasToday ? m.today : date;
    if (d.calYear >= m.minDate.y && d.calYear <= m.maxDate.y) m.calYear = d.calYear;
    if (d.calMonth >= 1 && d.calMonth <= 12) m.calMonth = d.calMonth;
    if (d.filters && typeof d.filters === "object") {
      m.filters = {
        q: typeof d.filters.q === "string" ? d.filters.q : "", meal: L.MEAL_NAMES[d.filters.meal] ? d.filters.meal : "",
        main: L.MAIN_NAMES[d.filters.main] ? d.filters.main : "", quick: !!d.filters.quick,
        tags: Array.isArray(d.filters.tags) ? d.filters.tags.filter(function (t) { return typeof t === "string"; }).slice(0, 20) : []
      };
    }
    if (d.shown > 0 && d.shown < 5000) m.shown = d.shown;
    if (d.view === "recipe" && L.monthOfRecipe(d.recipeId)) {
      var ctx = d.ctx && L.parseKey(d.ctx.dateKey) && L.MEAL_NAMES[d.ctx.meal] ? { dateKey: d.ctx.dateKey, meal: d.ctx.meal } : null;
      var from = d.from && TABS.indexOf(d.from.view) >= 0 ? { view: d.from.view, scroll: +d.from.scroll || 0 } : { view: "recipes", scroll: 0 };
      m.route = { view: "recipe", recipeId: d.recipeId, ctx: ctx, backLabel: typeof d.backLabel === "string" ? d.backLabel.slice(0, 60) : "Back", from: from };
    } else if (TABS.indexOf(d.view) >= 0) {
      m.route = { view: d.view, recipeId: null, ctx: null, backLabel: "", from: null };
    } else return false;
    return true;
  }

  function refreshToday() {
    var t = L.fromJsDate(new Date());
    if (L.same(t, m.today)) return;
    var follow = L.same(m.date, m.today);
    m.today = t;
    m.minDate = { y: t.y, m: 1, d: 1 };
    m.maxDate = { y: t.y + 1, m: 12, d: 31 };
    if (follow) m.date = t;
    m.date = L.clampDate(m.date, m.minDate, m.maxDate);
    m.calYear = inYear(m.calYear);
    render();
  }

  /* Everything in the recipe list, for the page's export (the list on screen shows the first rows only). */
  function onExport(e) {
    try {
      if (m.route.view !== "recipes" || !e.detail || typeof e.detail.setRows !== "function") return;
      var rows = L.filterRecipes(m.allRecipes(), m.filters, m.pantry).map(function (r) {
        var row = { Recipe: r.name, Meal: L.MEAL_NAMES[r.meal], Month: L.MONTHS[L.monthOfRecipe(r.id) - 1], Minutes: String(r.time || ""), Cuisine: r.cuisine || "", "Main protein": L.MAIN_NAMES[r.main] || "", Tags: (r.tags || []).join(", ") };
        if (typeof r.kcal === "number") row["Calories per serving (approximate)"] = String(r.kcal);
        if (typeof r.protein === "number") row["Protein per serving in grams (approximate)"] = String(r.protein);
        return row;
      });
      e.detail.setRows("#rlist", rows);
    } catch (err) { /* the export falls back to what is on screen */ }
  }

  /* ---------- start ---------- */

  function start(hot) {
    if (started) return;
    started = true;
    mainEl = doc.getElementById("main");
    sheetEl = doc.getElementById("sheet");
    sheetBody = doc.getElementById("sheet-body");
    toastEl = doc.getElementById("toast");
    syncEl = doc.getElementById("sync");

    /* Where were we? A new version of the page reloads it, so put the reader back in the same place:
       first from what the page handed over, then from this tab's own note, then from the #name. */
    var restored = false, scroll = 0;
    if (hot && hot.v === 1) { restored = restoreUi(hot); if (restored) scroll = +hot.scroll || 0; }
    if (!restored) {
      try {
        var saved = JSON.parse(root.sessionStorage.getItem("year-at-the-table:ui") || "null");
        if (saved && Date.now() - saved.at < 30 * 60 * 1000) { restored = restoreUi(saved); if (restored) scroll = +saved.scroll || 0; }
      } catch (e) { /* start fresh */ }
    }
    var hash = "";
    try { hash = (root.location.hash || "").replace(/^#/, ""); } catch (e) { hash = ""; }
    if (hash && hash !== hashFor() && applyHash(hash)) { restored = true; scroll = 0; }

    S.init();
    S.subscribe(scheduleRender);

    doc.addEventListener("click", onClick);
    doc.addEventListener("change", onChange);
    doc.addEventListener("input", onInput);
    doc.addEventListener("keydown", onKey);
    root.addEventListener("scroll", saveUi, { passive: true });
    /* remember whether "What this week cooks" is open, so ticking an item does not fold it shut */
    doc.addEventListener("toggle", function (e) {
      var t = e.target;
      if (t && t.classList && t.classList.contains("weekmeals")) m.weekMealsOpen = !!t.open;
    }, true);
    if (sheetEl) {
      sheetEl.addEventListener("close", function () { m.swap = null; m.copyText = null; sheetKind = ""; });
      sheetEl.addEventListener("cancel", function () { m.swap = null; m.copyText = null; sheetKind = ""; });
    }
    root.addEventListener("hashchange", function () {
      var h = "";
      try { h = root.location.hash.replace(/^#/, ""); } catch (e) { return; }
      if (h === hashFor()) return;
      if (applyHash(h)) { closeSheet(); afterNav(0); }
    });
    root.addEventListener("claude:export", onExport);
    doc.addEventListener("visibilitychange", function () {
      if (doc.visibilityState !== "visible") return;
      refreshToday();
      if (Date.now() - lastCheck > 60000) checkForUpdate();
    });
    setInterval(function () {
      refreshToday();
      if (doc.visibilityState !== "hidden") checkForUpdate();
    }, 90000);

    if (I) I.onChange(function () {
      recipeCache = null; lastHtml = null; lastSwapHtml = null; lastSyncHtml = null; sheetKind = "";
      usePantry();
      if (spanish()) { spanishPantry(); toast("Las recetas se traducen mes por mes; lo que falte aparece en ingl\u00e9s."); }
      render();
    });
    render();
    bootData();
    if (scroll) {
      /* after a new version reloads the page, put the reader back where they were */
      var tries = 0;
      var settle = setInterval(function () {
        tries++;
        if (m.meta && doc.documentElement.scrollHeight > scroll + 200 || tries > 20) {
          clearInterval(settle);
          try { root.scrollTo(0, scroll); } catch (e) { /* fine */ }
        }
      }, 150);
    }
  }

  var api = { model: m, act: act, render: render, start: start, _months: months, _applyHash: applyHash, _uiState: uiState };
  root.YT.app = api;
  if (typeof module !== "undefined" && module.exports) module.exports = api;

  if (doc && !root.YT_NO_BOOT) {
    var hotApi = root.claude && root.claude.hot;
    try { if (hotApi && typeof hotApi.snapshot === "function") hotApi.snapshot(uiState); } catch (e) { /* no hot state here */ }
    var begin = function (d) { start(d || {}); };
    if (hotApi && typeof hotApi.ready === "function") {
      try { hotApi.ready(begin); } catch (e) { begin({}); }
      setTimeout(function () { begin({}); }, 1500);      /* never wait on it for long */
    } else {
      begin((hotApi && hotApi.data) || {});
    }
  }
})(typeof window !== "undefined" ? window : globalThis);

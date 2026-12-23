/* A Year at the Table: views.
   Each function takes the page model and returns HTML text. No page access here,
   so node can render every view against the real data (see tests/smoke.test.js).
   Every string that comes from the data files goes through esc(). */
(function (root) {
  "use strict";
  var L = root.YT.logic;
  var V = {};

  function esc(s) {
    return String(s === undefined || s === null ? "" : s)
      .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#39;");
  }
  V.esc = esc;

  function num(n) { return Number(n).toLocaleString("en-US"); }

  /* ---------- icons (drawn inline, decorative) ---------- */
  var ICONS = {
    today: '<circle cx="12" cy="12" r="4"/><path d="M12 2.5v2M12 19.5v2M2.5 12h2M19.5 12h2M5.2 5.2l1.4 1.4M17.4 17.4l1.4 1.4M5.2 18.8l1.4-1.4M17.4 6.6l1.4-1.4"/>',
    calendar: '<rect x="3.5" y="5" width="17" height="15.5" rx="2.5"/><path d="M3.5 10h17M8 3v4M16 3v4"/>',
    shopping: '<path d="M4 9.5h16l-1.4 9.2a2 2 0 0 1-2 1.8H7.4a2 2 0 0 1-2-1.8L4 9.5z"/><path d="M8.5 9.5 12 4l3.5 5.5"/>',
    recipes: '<path d="M5 4.5A1.5 1.5 0 0 1 6.5 3H19v14.5H6.5A1.5 1.5 0 0 0 5 19V4.5z"/><path d="M5 19a1.5 1.5 0 0 0 1.5 1.5H19M9 7.5h6M9 11h4"/>',
    about: '<circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7.6v.1"/>',
    check: '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
    left: '<path d="M15 5l-7 7 7 7"/>',
    right: '<path d="M9 5l7 7-7 7"/>',
    clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
    swap: '<path d="M4 8h14l-3-3M20 16H6l3 3"/>',
    search: '<circle cx="11" cy="11" r="7"/><path d="M20 20l-3.6-3.6"/>',
    close: '<path d="M6 6l12 12M18 6L6 18"/>',
    copy: '<rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2"/>',
    people: '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20a6.5 6.5 0 0 1 13 0M16 4.7a3.5 3.5 0 0 1 0 6.6M18 14.6a6.5 6.5 0 0 1 3.5 5.4"/>',
    leaf: '<path d="M5 19C5 11 10 5 20 5c0 10-6 15-14 15"/><path d="M5 19c3-5 6-8 10-10"/>',
    undo: '<path d="M8 6 4 10l4 4"/><path d="M4 10h10a5 5 0 0 1 0 10h-3"/>',
    cloud: '<path d="M7 18.5a4.5 4.5 0 0 1-.6-9A6 6 0 0 1 18 10.6a4 4 0 0 1-.5 7.9H7z"/>',
    device: '<rect x="7" y="3" width="10" height="18" rx="2.2"/><path d="M11 17.5h2"/>',
    plate: '<circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="4.5"/>'
  };
  function icon(name, cls) {
    return '<svg class="ic' + (cls ? " " + cls : "") + '" viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">' + (ICONS[name] || "") + "</svg>";
  }
  V.icon = icon;

  /* ---------- art and photos ---------- */

  /* Shown when the drawings file has not arrived: a quiet plate. */
  var FALLBACK_ART = '<svg viewBox="0 0 160 120" xmlns="http://www.w3.org/2000/svg" role="presentation"><rect width="160" height="120" fill="var(--art-panel, #EDE3CC)"/><g fill="none" stroke="var(--accent, #23513B)" stroke-width="2.5" stroke-linecap="round" opacity=".7"><ellipse cx="80" cy="66" rx="42" ry="30"/><ellipse cx="80" cy="66" rx="26" ry="18"/><path d="M26 44v44M20 44v14a6 6 0 0 0 12 0V44M134 44v44M134 44c-6 4-8 12-8 22h8"/></g></svg>';
  var FALLBACK_BANNER = '<svg viewBox="0 0 480 160" xmlns="http://www.w3.org/2000/svg" preserveAspectRatio="xMidYMid slice" role="presentation"><rect width="480" height="160" fill="var(--art-panel, #EDE3CC)"/><g fill="none" stroke="var(--accent, #23513B)" stroke-width="2.5" stroke-linecap="round" opacity=".55"><path d="M0 120c60-30 120-30 180 0s120 30 180 0 80-22 120-10"/><path d="M0 138c60-30 120-30 180 0s120 30 180 0 80-22 120-10"/><circle cx="392" cy="52" r="22"/></g></svg>';

  function photoFor(m, keys) {
    var p = m.photos;
    if (!p) return null;
    for (var i = 0; i < keys.length; i++) {
      var hit = p[keys[i]];
      if (hit && typeof hit.src === "string" && /^img\/[A-Za-z0-9._\/-]+$/.test(hit.src) && hit.src.indexOf("..") < 0) return hit;
    }
    return null;
  }

  function creditLine(ph) {
    var parts = [];
    if (ph.credit) parts.push("Photo: " + ph.credit);
    if (ph.license) parts.push(ph.license);
    return parts.join(", ") || "Photo";
  }

  /* A recipe's picture: a photo when one exists (with its credit showing), otherwise the drawing. */
  function recipeArt(m, r, cls, big) {
    var ph = photoFor(m, [r.id, r.art]);
    if (ph) {
      return '<span class="art has-photo ' + cls + '"><img src="' + esc(ph.src) + '" alt="" loading="lazy" decoding="async"><span class="credit">' + esc(creditLine(ph)) + "</span></span>";
    }
    var svg = (m.art && m.art[r.art]) || FALLBACK_ART;
    return '<span class="art ' + cls + '" aria-hidden="true">' + svg + "</span>";
  }

  function monthArt(m, n) {
    var ph = photoFor(m, ["month-" + n]);
    if (ph) {
      return '<div class="banner-art has-photo"><img src="' + esc(ph.src) + '" alt="" decoding="async"><span class="credit">' + esc(creditLine(ph)) + "</span></div>";
    }
    var svg = (m.monthArt && m.monthArt[n]) || FALLBACK_BANNER;
    return '<div class="banner-art" aria-hidden="true">' + svg + "</div>";
  }

  /* ---------- small shared pieces ---------- */

  var STATUS_TEXT = { soon: "Coming soon", draft: "First draft", checked: "Checked" };
  function badge(status) {
    var s = STATUS_TEXT[status] ? status : "soon";
    return '<span class="badge badge-' + s + '">' + STATUS_TEXT[s] + "</span>";
  }

  function chips(tags, max) {
    tags = tags || [];
    if (!tags.length) return "";
    var show = max ? tags.slice(0, max) : tags;
    return '<span class="chips">' + show.map(function (t) { return '<span class="chip">' + esc(t) + "</span>"; }).join("") + "</span>";
  }

  function timeText(r) { return typeof r.time === "number" ? r.time + " min" : ""; }

  /* Calories and protein only when the data has them. Never a made-up number. */
  function nutrBits(r) {
    if (typeof r.kcal === "number" && typeof r.protein === "number") {
      return '<span class="fact">about ' + num(r.kcal) + ' kcal</span><span class="fact">' + num(r.protein) + " g protein</span>";
    }
    return '<span class="fact calc">calories being calculated</span>';
  }

  function seg(label, act, options, current, idBase) {
    return '<div class="seg" role="group" aria-label="' + esc(label) + '"><span class="seg-label">' + esc(label) + "</span>" +
      options.map(function (o) {
        var on = o.value === current;
        return '<button type="button" class="seg-btn' + (on ? " is-on" : "") + '" data-act="' + act + '" data-value="' + esc(o.value) + '" data-key="' + idBase + "-" + esc(o.value) + '" aria-pressed="' + (on ? "true" : "false") + '">' + esc(o.label) + "</button>";
      }).join("") + "</div>";
  }

  function householdSeg(m, label) {
    return seg(label, "household", [{ value: 1, label: "1" }, { value: 2, label: "2" }, { value: 4, label: "4" }], m.household, "hh");
  }

  function dots(cooked) {
    var out = '<span class="dots" aria-hidden="true">';
    L.MEALS.forEach(function (k) { out += '<i class="' + (cooked.indexOf(k) >= 0 ? "on" : "") + '"></i>'; });
    return out + "</span>";
  }

  function cookedWords(cooked) {
    var n = cooked.length;
    if (n === 4) return "all four meals cooked";
    if (n === 0) return "nothing cooked yet";
    return n + " of 4 meals cooked";
  }

  function planProgress(m) {
    if (!m.meta) return "";
    var ready = m.readyMonths().length;
    if (ready >= 12) return "";
    return '<p class="progress-note">' + icon("leaf") + "<span>The plan is being written right now. " +
      (ready ? ready + " of 12 months " + (ready === 1 ? "has" : "have") + " meals so far." : "The first months will appear here shortly.") + "</span></p>";
  }

  function emptyState(title, text, extra) {
    return '<div class="empty"><span class="art empty-art" aria-hidden="true">' + FALLBACK_ART + "</span><h2>" + esc(title) + "</h2><p>" + esc(text) + "</p>" + (extra || "") + "</div>";
  }

  function readyMonthButtons(m, skip) {
    var ready = m.readyMonths().filter(function (n) { return n !== skip; });
    if (!ready.length) return "";
    return '<div class="empty-actions"><p>Months you can open now:</p><div class="chiprow">' + ready.map(function (n) {
      return '<button type="button" class="chip chip-btn" data-act="open-month" data-month="' + n + '">' + L.MONTHS[n - 1] + "</button>";
    }).join("") + "</div></div>";
  }

  function skeletonMeals() {
    var out = '<div class="meals" aria-hidden="true">';
    for (var i = 0; i < 4; i++) out += '<div class="meal skeleton"><span class="sk sk-art"></span><span class="sk-lines"><span class="sk sk-s"></span><span class="sk sk-l"></span><span class="sk sk-m"></span></span></div>';
    return out + '</div><p class="vh" role="status">Loading the day\u2019s meals</p>';
  }

  /* ---------- Today ---------- */

  function weekStrip(m) {
    var out = '<div class="weekstrip" role="group" aria-label="Days of this week">';
    L.weekDates(m.date).forEach(function (dt) {
      var inRange = L.cmp(dt, m.minDate) >= 0 && L.cmp(dt, m.maxDate) <= 0;
      var key = L.key(dt), cooked = m.store.cooked(key);
      var cls = "wday" + (L.same(dt, m.date) ? " is-sel" : "") + (L.same(dt, m.today) ? " is-today" : "");
      out += '<button type="button" class="' + cls + '" data-act="pick-day" data-date="' + key + '" data-key="wd-' + key + '"' + (inRange ? "" : " disabled") +
        ' aria-label="' + esc(L.fmtLong(dt) + ", " + cookedWords(cooked)) + '"' + (L.same(dt, m.date) ? ' aria-current="date"' : "") + ">" +
        '<span class="wd">' + L.WEEKDAYS_SHORT[L.weekday(dt.y, dt.m, dt.d)] + '</span><span class="dn">' + dt.d + "</span>" + dots(cooked) + "</button>";
    });
    return out + "</div>";
  }

  function mealCard(m, day, k, dateKey) {
    var r = day.recipes[k], kind = L.MEAL_NAMES[k];
    if (!r) {
      return '<article class="meal meal-missing"><div class="meal-open"><span class="meal-head"><span class="meal-kind">' + kind + '</span><span class="meal-name">Still loading</span></span><span class="meal-rest"><span class="meal-blurb">This recipe is on its way.</span></span></div></article>';
    }
    var cooked = day.cooked.indexOf(k) >= 0, swapped = !!day.swapped[k];
    return '<article class="meal meal-' + k + (cooked ? " is-cooked" : "") + '">' +
      '<button type="button" class="meal-open" data-act="open-recipe" data-id="' + esc(r.id) + '" data-meal="' + k + '" data-date="' + dateKey + '" data-key="open-' + k + '" aria-label="' + esc(kind + ": " + r.name + ". Open the recipe") + '">' +
      recipeArt(m, r, "meal-art") +
      '<span class="meal-head"><span class="meal-kind">' + kind + (swapped ? ' <span class="swapped">' + icon("swap") + "Swapped</span>" : "") + (cooked ? ' <span class="cookedtag">' + icon("check") + "Cooked</span>" : "") + "</span>" +
      '<span class="meal-name">' + esc(r.name) + "</span></span>" +
      '<span class="meal-rest"><span class="meal-blurb">' + esc(r.blurb) + "</span>" +
      '<span class="meal-foot"><span class="facts">' + (timeText(r) ? '<span class="fact">' + icon("clock") + timeText(r) + "</span>" : "") + nutrBits(r) + "</span>" +
      chips(r.tags, 3) + "</span></span></button>" +
      '<button type="button" class="tick' + (cooked ? " is-on" : "") + '" data-act="toggle-cooked" data-meal="' + k + '" data-date="' + dateKey + '" data-key="tick-' + k + '" aria-pressed="' + (cooked ? "true" : "false") + '" aria-label="' + esc("Mark " + kind.toLowerCase() + " as cooked") + '" title="' + (cooked ? "Cooked. Tap to undo" : "Mark as cooked") + '">' + icon("check") + "</button>" +
      "</article>";
  }

  V.today = function (m) {
    var dt = m.date, key = L.key(dt), info = m.monthInfo(dt.m), day = m.day(dt);
    var isToday = L.same(dt, m.today);
    var atMin = L.cmp(dt, m.minDate) <= 0, atMax = L.cmp(dt, m.maxDate) >= 0;
    var h = '<section class="view view-today" aria-labelledby="day-title">';
    h += '<div class="daybar">' +
      '<button type="button" class="iconbtn" data-act="day-step" data-step="-1" data-key="day-prev" aria-label="Previous day"' + (atMin ? " disabled" : "") + ">" + icon("left") + "</button>" +
      '<div class="daybar-mid"><p class="kicker">' + (isToday ? "Today" : dt.y) + "</p>" +
      '<h1 id="day-title">' + esc(L.fmtLong(dt)) + "</h1>" + (info.theme ? '<p class="daytheme">' + esc(info.theme) + "</p>" : "") + "</div>" +
      '<button type="button" class="iconbtn" data-act="day-step" data-step="1" data-key="day-next" aria-label="Next day"' + (atMax ? " disabled" : "") + ">" + icon("right") + "</button></div>";
    h += weekStrip(m);
    if (!isToday) h += '<p class="jump"><button type="button" class="linkbtn" data-act="go-today" data-key="go-today">' + icon("today") + "Jump to today</button></p>";

    if (day.state === "ready") {
      if (day.note) h += '<p class="daynote">' + esc(day.note) + "</p>";
      h += '<div class="meals">';
      L.MEALS.forEach(function (k) { h += mealCard(m, day, k, key); });
      h += "</div>";
      var tot = L.dayTotals(day.recipes);
      if (tot) {
        h += '<p class="daytotals"><strong>About ' + num(tot.kcal) + " kcal and " + num(tot.protein) + ' g protein</strong> for the day, per person. Approximate, from USDA data.</p>';
      }
      var all = day.cooked.length === 4;
      h += '<div class="dayactions">' +
        '<button type="button" class="btn' + (all ? " is-done" : " primary") + '" data-act="toggle-day" data-date="' + key + '" data-key="toggle-day" aria-pressed="' + (all ? "true" : "false") + '">' + icon("check") + (all ? "Whole day cooked" : "Mark the whole day cooked") + "</button>" +
        '<button type="button" class="btn" data-act="nav" data-to="shopping" data-key="to-shop">' + icon("shopping") + "This week\u2019s shopping list</button></div>";
      if (info.status === "draft") h += '<p class="fineprint">' + esc(info.name) + " is a first draft. These recipes have not been cooked or tested.</p>";
    } else if (day.state === "loading") {
      h += skeletonMeals();
    } else if (day.state === "error") {
      h += emptyState(info.name + " didn\u2019t load", "The connection may have dropped. Your ticks and swaps are safe.",
        '<div class="empty-actions"><button type="button" class="btn primary" data-act="retry-month" data-month="' + dt.m + '">Try again</button></div>');
    } else if (day.state === "unwritten") {
      h += emptyState("This day isn\u2019t written yet", info.days ? info.name + " is still being filled in. " + info.days + " of its days are ready so far."
        : info.recipes ? info.name + " has " + info.recipes + " recipes written so far. Its day-by-day plan comes next."
        : info.name + " is still being written.", readyMonthButtons(m, 0) +
        (info.recipes ? '<div class="empty-actions"><button type="button" class="btn" data-act="nav" data-to="recipes">Browse the recipes written so far</button></div>' : ""));
      h += planProgress(m);
    } else {
      h += emptyState(info.name + " is still being written", "Its meals will show up here as soon as they are ready.", readyMonthButtons(m, dt.m));
      h += planProgress(m);
    }
    return h + "</section>";
  };

  /* ---------- Recipe ---------- */

  V.recipe = function (m) {
    var rt = m.route, r = m.recipe(rt.recipeId);
    var backLabel = rt.backLabel || "Back";
    var h = '<article class="view view-recipe" aria-labelledby="recipe-title">';
    h += '<p class="backrow"><button type="button" class="linkbtn back" data-act="back" data-key="back">' + icon("left") + esc(backLabel) + "</button></p>";
    if (!r) {
      var mo = L.monthOfRecipe(rt.recipeId), st = mo ? m.monthState(mo) : "none";
      if (st === "loading" || st === "idle") return h + '<div class="empty"><p role="status">Loading the recipe\u2026</p></div></article>';
      return h + emptyState("That recipe isn\u2019t here", "It may have been renamed while the plan was being checked. Head back and pick another.", "") + "</article>";
    }
    var kind = L.MEAL_NAMES[r.meal] || "Recipe";
    var ctx = rt.ctx;                       /* {dateKey, meal} when opened from a day */
    var f = m.household / (r.serves || 2);
    h += '<header class="rhero">' + recipeArt(m, r, "rhero-art", true) +
      '<div class="rhero-text"><p class="kicker">' + esc(kind) + (r.cuisine ? " \u00B7 " + esc(r.cuisine) : "") + "</p>" +
      '<h1 id="recipe-title">' + esc(r.name) + '</h1><p class="lede">' + esc(r.blurb) + "</p>" +
      '<p class="facts facts-lg">' + (timeText(r) ? '<span class="fact">' + icon("clock") + r.time + " minutes</span>" : "") +
      '<span class="fact">' + icon("people") + "Makes " + m.household + (m.household === 1 ? " serving" : " servings") + "</span>" +
      (r.main && r.main !== "none" && L.MAIN_NAMES[r.main] ? '<span class="fact">' + esc(L.MAIN_NAMES[r.main]) + "</span>" : "") + "</p>" +
      chips(r.tags) + '<div class="ractions">';
    if (ctx) {
      var cooked = m.store.cooked(ctx.dateKey).indexOf(ctx.meal) >= 0;
      var cdate = L.parseKey(ctx.dateKey);
      h += '<button type="button" class="btn' + (cooked ? " is-done" : " primary") + '" data-act="toggle-cooked" data-meal="' + ctx.meal + '" data-date="' + ctx.dateKey + '" data-key="r-cooked" aria-pressed="' + (cooked ? "true" : "false") + '">' + icon("check") + (cooked ? "Cooked on " + esc(L.fmtShort(cdate)) : "Mark as cooked") + "</button>" +
        '<button type="button" class="btn" data-act="open-swap" data-meal="' + ctx.meal + '" data-date="' + ctx.dateKey + '" data-key="r-swap">' + icon("swap") + "Swap this meal</button>";
    } else {
      var dkey = L.key(m.date), d2 = m.day(m.date);
      var already = d2.state === "ready" && d2.ids[r.meal] === r.id;
      if (already) h += '<p class="fineprint">This is ' + esc(kind.toLowerCase()) + " on " + esc(L.fmtShort(m.date)) + ".</p>";
      else if (d2.state === "ready") h += '<button type="button" class="btn primary" data-act="use-recipe" data-id="' + esc(r.id) + '" data-meal="' + r.meal + '" data-date="' + dkey + '" data-key="r-use">' + icon("swap") + "Swap this in for " + esc(kind.toLowerCase()) + " on " + esc(L.fmtShort(m.date)) + "</button>";
    }
    h += "</div></div></header>";
    var ph = photoFor(m, [r.id, r.art]);
    if (ph) {
      var cl = esc(creditLine(ph));
      h += '<p class="fineprint">' + (typeof ph.link === "string" && /^https:\/\//.test(ph.link) ? '<a href="' + esc(ph.link) + '" target="_blank" rel="noopener noreferrer">' + cl + "</a>" : cl) + "</p>";
    }

    h += '<div class="rcols"><section class="ringredients" aria-labelledby="ing-h"><div class="sechead"><h2 id="ing-h">Ingredients</h2>' + householdSeg(m, "Cooking for") + "</div><ul class=\"inglist\">";
    (r.ing || []).forEach(function (ing) {
      var line = L.scaleIngredient(ing[2], ing[3], f, false, !!r.es), amt = line.amount;
      h += "<li>" + (amt ? '<span class="amt">' + esc(amt) + "</span> " : '<span class="amt amt-none">to taste</span> ') + '<span class="ingtext">' + esc(line.text) + "</span></li>";
    });
    h += "</ul>";
    if (m.household !== (r.serves || 2)) h += '<p class="fineprint">Notes in brackets and the amounts in the method are written for ' + (r.serves || 2) + ". Go by the bold amounts in this list.</p>";
    h += '</section><section class="rsteps" aria-labelledby="steps-h"><h2 id="steps-h">Method</h2><ol class="steps">';
    (r.steps || []).forEach(function (s) { h += "<li>" + esc(s) + "</li>"; });
    h += "</ol>";
    if (r.tip) h += '<aside class="tip"><strong>Tip</strong> ' + esc(r.tip) + "</aside>";
    if (typeof r.kcal === "number" && typeof r.protein === "number") {
      h += '<p class="nutr"><strong>About ' + num(r.kcal) + " kcal and " + num(r.protein) + " g protein per serving.</strong> Approximate, from USDA data.</p>";
    } else {
      h += '<p class="nutr calc">Calories and protein for this recipe are still being calculated from USDA data.</p>';
    }
    return h + "</section></div></article>";
  };

  /* ---------- Swap sheet ---------- */

  function swapRow(m, r, label) {
    return '<li><button type="button" class="pickrow" data-act="choose-swap" data-id="' + esc(r.id) + '" data-key="pick-' + esc(r.id) + '">' + recipeArt(m, r, "pick-art") +
      '<span class="pick-body"><span class="pick-name">' + esc(r.name) + '</span><span class="facts">' +
      (label ? '<span class="fact">' + esc(label) + "</span>" : "") + (timeText(r) ? '<span class="fact">' + timeText(r) + "</span>" : "") +
      (r.main && r.main !== "none" && L.MAIN_NAMES[r.main] ? '<span class="fact">' + esc(L.MAIN_NAMES[r.main]) + "</span>" : "") + "</span></span></button></li>";
  }

  V.swapResults = function (m) {
    var sw = m.swap;
    if (!sw) return "";
    var date = L.parseKey(sw.dateKey), day = m.day(date), kind = L.MEAL_NAMES[sw.meal].toLowerCase();
    var currentId = day.state === "ready" ? day.ids[sw.meal] : null;
    var plannedId = day.state === "ready" ? day.planned[sw.meal] : null;
    var q = (sw.q || "").trim();
    var all = m.allRecipes().filter(function (r) { return r.meal === sw.meal && r.id !== currentId; });
    var found = L.filterRecipes(all, { q: q }, m.pantry);
    var same = found.filter(function (r) { return L.monthOfRecipe(r.id) === date.m; });
    var others = q ? found.filter(function (r) { return L.monthOfRecipe(r.id) !== date.m; }) : [];
    var h = "";
    if (plannedId && currentId !== plannedId) {
      var pr = m.recipe(plannedId);
      h += '<p class="sheet-undo"><button type="button" class="btn" data-act="undo-swap" data-meal="' + sw.meal + '" data-date="' + sw.dateKey + '" data-key="undo-swap">' + icon("undo") + "Go back to the planned " + kind + (pr ? ": " + esc(pr.name) : "") + "</button></p>";
    }
    if (same.length) {
      h += "<h3>From " + L.MONTHS[date.m - 1] + '</h3><ul class="picklist">' + same.map(function (r) { return swapRow(m, r, ""); }).join("") + "</ul>";
    }
    if (others.length) {
      h += '<h3>From other months</h3><ul class="picklist">' + others.slice(0, 40).map(function (r) { return swapRow(m, r, L.MONTHS[L.monthOfRecipe(r.id) - 1]); }).join("") + "</ul>";
      if (others.length > 40) h += '<p class="fineprint">Showing the first 40. Keep typing to narrow it down.</p>';
    }
    if (!same.length && !others.length) {
      h += '<p class="sheet-empty">' + (q ? "Nothing matches \u201C" + esc(q) + "\u201D in the months loaded so far." : "No other " + kind + " recipes are ready for this month yet.") + "</p>";
    }
    var unloaded = m.fileMonths().filter(function (n) { return m.monthState(n) !== "ready"; });
    if (unloaded.length) {
      var busy = unloaded.some(function (n) { return m.monthState(n) === "loading"; });
      h += '<p class="sheet-more">' + (busy ? '<span role="status">Loading more months\u2026</span>' :
        '<button type="button" class="linkbtn" data-act="load-all" data-key="load-all">Search every month (' + unloaded.length + " more to load)</button>") + "</p>";
    } else if (!q) {
      h += '<p class="fineprint">Type in the box to search every month.</p>';
    }
    return h;
  };

  V.swapSheet = function (m) {
    var sw = m.swap;
    if (!sw) return "";
    var date = L.parseKey(sw.dateKey), day = m.day(date), kind = L.MEAL_NAMES[sw.meal];
    var cur = day.state === "ready" ? day.recipes[sw.meal] : null;
    return '<div class="sheet-head"><div><p class="kicker">' + esc(L.fmtLong(date)) + '</p><h2 id="sheet-title">Swap this ' + kind.toLowerCase() + "</h2></div>" +
      '<button type="button" class="iconbtn" data-act="close-sheet" data-key="close-sheet" aria-label="Close">' + icon("close") + "</button></div>" +
      (cur ? '<p class="sheet-now">Now: <strong>' + esc(cur.name) + "</strong></p>" : "") +
      '<label class="search" for="swap-q">' + icon("search") + '<span class="vh">Search ' + kind.toLowerCase() + ' recipes</span><input id="swap-q" type="search" autocomplete="off" placeholder="Search ' + kind.toLowerCase() + ' recipes" value="' + esc(sw.q || "") + '"></label>' +
      '<div id="swap-results" class="sheet-results">' + V.swapResults(m) + "</div>";
  };

  V.copySheet = function (text) {
    return '<div class="sheet-head"><div><h2 id="sheet-title">Copy the list</h2></div><button type="button" class="iconbtn" data-act="close-sheet" data-key="close-sheet" aria-label="Close">' + icon("close") + "</button></div>" +
      '<p class="sheet-now">Copying didn\u2019t work here. Select the text below and copy it.</p>' +
      '<label class="vh" for="copy-text">Shopping list as text</label><textarea id="copy-text" class="copybox" rows="14" readonly>' + esc(text) + "</textarea>";
  };

  /* ---------- Calendar ---------- */

  function yearSeg(m) {
    return seg("Year", "cal-year", [{ value: m.today.y, label: String(m.today.y) }, { value: m.today.y + 1, label: String(m.today.y + 1) }], m.calYear, "yr");
  }

  function miniMonth(m, y, n, cookedAll) {
    var first = L.weekday(y, n, 1), days = L.daysInMonth(y, n), out = '<span class="mini" aria-hidden="true">';
    for (var i = 0; i < first; i++) out += "<i class=\"blank\"></i>";
    for (var d = 1; d <= days; d++) {
      var key = y + "-" + L.pad(n) + "-" + L.pad(d), c = (cookedAll[key] || "").length;
      var cls = c === 4 ? "full" : c > 0 ? "part" : "";
      if (m.today.y === y && m.today.m === n && m.today.d === d) cls += " now";
      out += '<i class="' + cls.trim() + '"></i>';
    }
    return out + "</span>";
  }

  V.calendar = function (m) {
    if (m.calMonth) return V.month(m);
    var y = m.calYear, cookedAll = m.store.allCooked(), st = L.cookedStats(cookedAll, y);
    var h = '<section class="view view-calendar" aria-labelledby="cal-title"><div class="viewhead"><div><p class="kicker">365 days, four meals a day</p><h1 id="cal-title">The year</h1></div>' + yearSeg(m) + "</div>";
    h += '<p class="stats"><span><strong>' + st.fullDays + "</strong> " + (st.fullDays === 1 ? "full day" : "full days") + " cooked</span><span><strong>" + st.meals + "</strong> " + (st.meals === 1 ? "meal" : "meals") + " cooked in " + y + "</span></p>";
    h += planProgress(m);
    h += '<div class="yeargrid">';
    for (var n = 1; n <= 12; n++) {
      var info = m.monthInfo(n);
      h += '<button type="button" class="mcard mcard-' + info.status + '" data-act="open-month" data-month="' + n + '" data-key="mcard-' + n + '" aria-label="' + esc(info.name + " " + y + ". " + STATUS_TEXT[info.status] + (info.theme ? ". " + info.theme : "")) + '">' +
        '<span class="mcard-top"><span class="mname">' + esc(info.name) + "</span>" + badge(info.status) + "</span>" +
        '<span class="mtheme">' + (info.theme ? esc(info.theme) : "Meals on the way") + "</span>" +
        (info.status === "soon" && info.recipes ? '<span class="mprog">' + info.recipes + (info.recipes === 1 ? " recipe" : " recipes") + " written so far</span>" : "") +
        miniMonth(m, y, n, cookedAll) + "</button>";
    }
    return h + "</div>" + '<p class="legend" aria-hidden="true"><span><i class="lg"></i>not cooked yet</span><span><i class="lg part"></i>some meals cooked</span><span><i class="lg full"></i>whole day cooked</span></p></section>';
  };

  V.month = function (m) {
    var y = m.calYear, n = m.calMonth, info = m.monthInfo(n), data = m.monthData(n), st = m.monthState(n);
    var seasons = (m.meta && m.meta.seasons && m.meta.seasons[String(n)]) || [];
    var canPrev = !(y === m.minDate.y && n === 1), canNext = !(y === m.maxDate.y && n === 12);
    var h = '<section class="view view-month" aria-labelledby="month-title">' +
      '<p class="backrow"><button type="button" class="linkbtn back" data-act="close-month" data-key="close-month">' + icon("left") + "The year</button></p>" +
      '<header class="mbanner">' + monthArt(m, n) + '<div class="mbanner-text"><p class="kicker">' + y + '</p><h1 id="month-title">' + esc(info.name) + "</h1>" + badge(info.status) + "</div></header>";
    if (info.theme) h += '<p class="mtheme-lg">' + esc(info.theme) + "</p>";
    if (info.intro) h += '<p class="lede">' + esc(info.intro) + "</p>";
    if (seasons.length) {
      h += '<div class="inseason"><h2>' + icon("leaf") + "In season in North Carolina</h2><ul class=\"chips chips-season\">" + seasons.map(function (s) { return '<li class="chip">' + esc(s) + "</li>"; }).join("") + "</ul></div>";
    }
    h += '<div class="monthnav"><button type="button" class="btn small" data-act="month-step" data-step="-1" data-key="month-prev"' + (canPrev ? "" : " disabled") + ">" + icon("left") + "Earlier</button>" +
      '<button type="button" class="btn small" data-act="month-step" data-step="1" data-key="month-next"' + (canNext ? "" : " disabled") + ">Later" + icon("right") + "</button></div>";
    if (st === "error") {
      h += emptyState(info.name + " didn\u2019t load", "The connection may have dropped.", '<div class="empty-actions"><button type="button" class="btn primary" data-act="retry-month" data-month="' + n + '">Try again</button></div>');
    }
    h += '<div class="mgrid' + (st === "loading" ? " is-loading" : "") + '"><div class="mgrid-head" aria-hidden="true">' + L.WEEKDAYS_SHORT.map(function (w) { return "<span>" + w + "</span>"; }).join("") + '</div><div class="mgrid-body">';
    var first = L.weekday(y, n, 1), days = L.daysInMonth(y, n);
    for (var i = 0; i < first; i++) h += '<span class="dcell blank"></span>';
    for (var d = 1; d <= days; d++) {
      var dt = { y: y, m: n, d: d }, key = L.key(dt), cooked = m.store.cooked(key);
      var ids = data ? L.dayIds(data, dt, m.store.swaps(key)) : null;
      var dinner = ids && ids.ids.d ? m.recipe(ids.ids.d) : null;
      var swapped = !!ids && L.MEALS.some(function (k) { return ids.ids[k] !== ids.planned[k]; });
      var cls = "dcell" + (L.same(dt, m.today) ? " is-today" : "") + (L.same(dt, m.date) ? " is-sel" : "") + (ids ? "" : " is-empty") + (cooked.length === 4 ? " is-full" : "");
      var label = L.fmtLong(dt) + (dinner ? ". Dinner: " + dinner.name : ids ? "" : ". Not written yet") + ". " + cookedWords(cooked) + (ids && ids.note ? ". " + ids.note : "");
      h += '<button type="button" class="' + cls + '" data-act="pick-day" data-date="' + key + '" data-key="dc-' + key + '" aria-label="' + esc(label) + '">' +
        '<span class="dn">' + d + "</span>" + (dinner ? '<span class="dname">' + esc(dinner.name) + "</span>" : '<span class="dname"></span>') +
        '<span class="dfoot">' + dots(cooked) + (swapped ? '<span class="dswap" title="Has a swap">' + icon("swap") + "</span>" : "") + (ids && ids.note ? '<span class="dstar" title="' + esc(ids.note) + '"></span>' : "") + "</span></button>";
    }
    h += "</div></div>";
    if (st === "soon") h += '<p class="fineprint">' + esc(info.name) + "\u2019s meals are still being written. The dates work already, so you can look ahead.</p>";
    else if (st === "loading") h += '<p class="fineprint" role="status">Loading ' + esc(info.name) + "\u2026</p>";
    else if (data) {
      var nr = Object.keys(data.recipes || {}).length, nd = Object.keys(data.days || {}).length;
      h += '<p class="fineprint">' + (nd ? nr + " recipes, " + nd + (nd === 1 ? " day" : " days") + " planned. Tap a day to open it."
        : nr + (nr === 1 ? " recipe" : " recipes") + " written so far. The day-by-day plan comes next.") + "</p>";
    }
    return h + "</section>";
  };

  /* ---------- Shopping ---------- */

  V.shopping = function (m) {
    var week = L.weekDates(m.date), wkKey = L.key(week[0]);
    var sh = m.shopping(), ticks = m.store.shopTicks(wkKey);
    var canPrev = L.cmp(week[0], m.minDate) > 0, canNext = L.cmp(week[6], m.maxDate) < 0;
    var h = '<section class="view view-shopping" aria-labelledby="shop-title">';
    h += '<div class="daybar">' +
      '<button type="button" class="iconbtn" data-act="week-step" data-step="-1" data-key="week-prev" aria-label="Previous week"' + (canPrev ? "" : " disabled") + ">" + icon("left") + "</button>" +
      '<div class="daybar-mid"><p class="kicker">Shopping list \u00B7 Sunday to Saturday</p><h1 id="shop-title">' + esc(L.fmtRange(week[0], week[6])) + "</h1></div>" +
      '<button type="button" class="iconbtn" data-act="week-step" data-step="1" data-key="week-next" aria-label="Next week"' + (canNext ? "" : " disabled") + ">" + icon("right") + "</button></div>";
    h += '<div class="shopbar">' + householdSeg(m, "Shopping for") +
      '<button type="button" class="btn" data-act="copy-list" data-key="copy-list"' + (sh.list && sh.list.meals ? "" : " disabled") + ">" + icon("copy") + "Copy list</button></div>";

    if (sh.loading) {
      h += '<div class="empty"><p role="status">Adding up the week\u2026</p></div>';
      return h + "</section>";
    }
    var list = sh.list;
    if (!list.meals) {
      h += emptyState("Nothing to shop for yet", "This week\u2019s meals are still being written. Try another week.", readyMonthButtons(m, 0));
      return h + "</section>";
    }
    if (sh.failed) h += '<p class="notice">Part of this week didn\u2019t load, so the list may be short. <button type="button" class="linkbtn" data-act="retry-week">Try again</button></p>';
    if (list.daysMissing) {
      h += '<p class="notice">' + list.daysMissing + (list.daysMissing === 1 ? " day of this week isn\u2019t" : " days of this week aren\u2019t") + " written yet, so this list covers " + list.daysCovered + (list.daysCovered === 1 ? " day." : " days.") + "</p>";
    }
    var total = 0, done = 0;
    list.aisles.forEach(function (a) { a.items.forEach(function (it) { total++; if (m.store.isTicked(ticks, it.id)) done++; }); });
    h += '<p class="shop-sum" id="shop-sum"><strong>' + total + "</strong> " + (total === 1 ? "thing" : "things") + " to buy for " + list.meals + " meals" + (done ? " \u00B7 <strong>" + done + "</strong> in the basket" : "") + "</p>";
    h += '<div class="aisles">';
    list.aisles.forEach(function (a) {
      h += '<section class="aisle" aria-labelledby="aisle-' + a.key + '"><h2 id="aisle-' + a.key + '">' + esc(a.name) + '</h2><ul class="shoplist">';
      a.items.forEach(function (it) {
        var on = m.store.isTicked(ticks, it.id), id = "shop-" + esc(it.id);
        h += '<li><label class="shopitem' + (on ? " is-done" : "") + '" for="' + id + '"><input type="checkbox" id="' + id + '" data-act="shop-tick" data-id="' + esc(it.id) + '" data-week="' + wkKey + '"' + (on ? " checked" : "") + '><span class="box" aria-hidden="true">' + icon("check") + "</span>" +
          '<span class="si-name">' + esc(it.name) + '</span><span class="si-qty">' + (it.qty ? esc(it.qty) : '<span class="si-none">a little</span>') + (it.showGrams && it.grams ? ' <span class="si-g">' + num(it.grams) + " g</span>" : "") + "</span></label></li>";
      });
      h += "</ul></section>";
    });
    if (list.staples.length) {
      h += '<section class="aisle aisle-staples" aria-labelledby="aisle-staples"><h2 id="aisle-staples">Check your pantry</h2><p class="fineprint">Staples this week\u2019s recipes use. No amounts here, just a quick look before you go.</p><ul class="shoplist staples">';
      list.staples.forEach(function (it) {
        var on = m.store.isTicked(ticks, it.id), id = "shop-" + esc(it.id);
        h += '<li><label class="shopitem' + (on ? " is-done" : "") + '" for="' + id + '"><input type="checkbox" id="' + id + '" data-act="shop-tick" data-id="' + esc(it.id) + '" data-week="' + wkKey + '"' + (on ? " checked" : "") + '><span class="box" aria-hidden="true">' + icon("check") + '</span><span class="si-name">' + esc(it.name) + "</span></label></li>";
      });
      h += "</ul></section>";
    }
    h += "</div>";
    h += '<details class="weekmeals"' + (m.weekMealsOpen ? " open" : "") + "><summary>What this week cooks</summary><ul>";
    sh.days.forEach(function (d) {
      h += "<li><button type=\"button\" class=\"linkbtn\" data-act=\"pick-day\" data-date=\"" + L.key(d.date) + '"><strong>' + esc(L.fmtShort(d.date)) + "</strong></button> " +
        (d.recipes ? L.MEALS.map(function (k) { return d.recipes[k] ? esc(d.recipes[k].name) : ""; }).filter(Boolean).join(" \u00B7 ") : '<span class="calc">not written yet</span>') + "</li>";
    });
    h += "</ul></details>";
    h += '<p class="fineprint">Amounts are rounded up to what a store sells, after your swaps. Fresh herbs and other seasonings used in small amounts show as \u201Ca little\u201D.</p>';
    return h + "</section>";
  };

  /* ---------- Recipes ---------- */

  function recipeCard(m, r) {
    return '<li><button type="button" class="rcard" data-act="open-recipe" data-id="' + esc(r.id) + '" data-key="rc-' + esc(r.id) + '">' + recipeArt(m, r, "rcard-art") +
      '<span class="rcard-body"><span class="meal-kind">' + L.MEAL_NAMES[r.meal] + " \u00B7 " + L.MONTHS[L.monthOfRecipe(r.id) - 1] + "</span>" +
      '<span class="rcard-name">' + esc(r.name) + '</span><span class="facts">' + (timeText(r) ? '<span class="fact">' + icon("clock") + timeText(r) + "</span>" : "") +
      (r.cuisine ? '<span class="fact">' + esc(r.cuisine) + "</span>" : "") + (typeof r.kcal === "number" ? '<span class="fact">about ' + num(r.kcal) + " kcal</span>" : "") + "</span></span></button></li>";
  }

  V.recipeCount = function (m) {
    var all = m.allRecipes(), found = L.filterRecipes(all, m.filters, m.pantry);
    var loaded = m.fileMonths().filter(function (n) { return m.monthState(n) === "ready"; }).length;
    var ready = m.fileMonths().length;
    var t = found.length === all.length ? num(all.length) + (all.length === 1 ? " recipe" : " recipes") : num(found.length) + " of " + num(all.length) + " recipes";
    t += " from " + loaded + (loaded === 1 ? " month" : " months");
    if (loaded < ready) t += " (loading " + (ready - loaded) + " more)";
    return t;
  };

  V.recipeResults = function (m) {
    var all = m.allRecipes();
    if (!all.length) {
      var loading = m.fileMonths().some(function (n) { var s = m.monthState(n); return s === "loading" || s === "idle"; });
      if (loading || !m.meta) return '<div class="empty"><p role="status">Loading recipes\u2026</p></div>';
      return emptyState("No recipes yet", "The first month is still being written. Recipes will fill in here as each month arrives.", "");
    }
    var found = L.filterRecipes(all, m.filters, m.pantry);
    if (!found.length) {
      return '<div class="empty"><h2>Nothing matches</h2><p>Try fewer filters or a different word.</p><div class="empty-actions"><button type="button" class="btn" data-act="clear-filters" data-key="clear-filters">Clear filters</button></div></div>';
    }
    var show = found.slice(0, m.shown);
    var h = '<ul class="rgrid" id="rlist">' + show.map(function (r) { return recipeCard(m, r); }).join("") + "</ul>";
    if (found.length > show.length) {
      h += '<p class="morerow"><button type="button" class="btn" data-act="more-recipes" data-key="more-recipes">Show ' + Math.min(60, found.length - show.length) + " more</button></p>";
    }
    return h;
  };

  V.recipes = function (m) {
    var f = m.filters, all = m.allRecipes();
    var mains = {}, tags = {};
    all.forEach(function (r) { if (r.main) mains[r.main] = 1; (r.tags || []).forEach(function (t) { tags[t] = (tags[t] || 0) + 1; }); });
    var mainKeys = Object.keys(L.MAIN_NAMES).filter(function (k) { return mains[k] || f.main === k; });
    var tagKeys = Object.keys(tags).sort();
    (f.tags || []).forEach(function (t) { if (tagKeys.indexOf(t) < 0) tagKeys.push(t); });
    var h = '<section class="view view-recipes" aria-labelledby="recipes-title"><div class="viewhead"><div><p class="kicker">Every recipe in the plan</p><h1 id="recipes-title">Recipes</h1></div></div>';
    h += '<div class="filters"><label class="search" for="rq">' + icon("search") + '<span class="vh">Search recipes</span><input id="rq" type="search" autocomplete="off" placeholder="Search by name, ingredient or cuisine" value="' + esc(f.q || "") + '"></label>';
    h += '<div class="chiprow" role="group" aria-label="Meal">' + [["", "All meals"], ["b", "Breakfast"], ["l", "Lunch"], ["d", "Dinner"], ["s", "Snack"]].map(function (o) {
      var on = (f.meal || "") === o[0];
      return '<button type="button" class="chip chip-btn' + (on ? " is-on" : "") + '" data-act="filter-meal" data-value="' + o[0] + '" data-key="fm-' + o[0] + '" aria-pressed="' + (on ? "true" : "false") + '">' + o[1] + "</button>";
    }).join("") + "</div>";
    h += '<div class="filterrow"><label class="selectwrap" for="rmain"><span>Main protein</span><select id="rmain" data-act="filter-main"><option value="">Any</option>' + mainKeys.map(function (k) {
      return '<option value="' + k + '"' + (f.main === k ? " selected" : "") + ">" + esc(L.MAIN_NAMES[k]) + "</option>";
    }).join("") + "</select></label>" +
      '<button type="button" class="chip chip-btn' + (f.quick ? " is-on" : "") + '" data-act="filter-quick" data-key="f-quick" aria-pressed="' + (f.quick ? "true" : "false") + '">' + icon("clock") + "30 minutes or less</button></div>";
    if (tagKeys.length) {
      h += '<div class="chiprow chiprow-tags" role="group" aria-label="Tags">' + tagKeys.map(function (t) {
        var on = (f.tags || []).indexOf(t) >= 0;
        return '<button type="button" class="chip chip-btn' + (on ? " is-on" : "") + '" data-act="filter-tag" data-value="' + esc(t) + '" data-key="ft-' + esc(t) + '" aria-pressed="' + (on ? "true" : "false") + '">' + esc(t) + "</button>";
      }).join("") + "</div>";
    }
    h += '</div><p class="count" id="rcount" role="status">' + esc(V.recipeCount(m)) + '</p><div id="rresults">' + V.recipeResults(m) + "</div></section>";
    return h;
  };

  /* ---------- About ---------- */

  var SOURCES = [
    ["USDA FoodData Central", "https://fdc.nal.usda.gov/", "The calorie and protein values for each ingredient."],
    ["FoodSafety.gov, Cook to a Safe Minimum Internal Temperature", "https://www.foodsafety.gov/print/pdf/node/10", "The safe cooking temperatures used in the recipe steps."]
  ];
  V.SOURCES = SOURCES;

  /* Where the ideas for 30 of the newer dishes came from. The recipes here are written for this plan. */
  var IDEAS = [
    [ "Lomo saltado", "Skinnytaste", "https://www.skinnytaste.com/lomo-saltado-peruvian-beef-stir-fry"],
    [ "Chicken peanut stew", "N.C. Cooperative Extension", "https://sampson.ces.ncsu.edu/2023/12/west-african-inspired-chicken-peanut-stew"],
    [ "Cuban picadillo", "A Sassy Spoon", "https://asassyspoon.com/cuban-picadillo"],
    [ "Mujaddara", "Budget Bytes", "https://www.budgetbytes.com/mujaddara/"],
    [ "Thai basil beef", "Tastes Better From Scratch", "https://tastesbetterfromscratch.com/thai-basil-beef-pad-gra-prow/"],
    [ "Gyudon", "Just One Cookbook", "https://www.justonecookbook.com/gyudon"],
    [ "Chicken shawarma", "Skinnytaste", "https://www.skinnytaste.com/chicken-shawarma-sheet-pan-dinner/"],
    [ "Pizza beans", "Cookie and Kate", "https://cookieandkate.com/pizza-beans/"],
    [ "Arayes", "RecipeTin Eats", "https://www.recipetineats.com/arayes-lebanese-meat-stuffed-pita/comment-page-7/"],
    [ "Shaking beef", "Skinnytaste", "https://www.skinnytaste.com/vietnamese-shaking-beef-bo-luc-lac/"],
    [ "Jerk chicken", "The Gingered Whisk", "https://thegingeredwhisk.com/fall-jamaican-jerk-chicken-sheet-pan/"],
    [ "Dense bean salad", "iFoodReal", "https://ifoodreal.com/dense-bean-salad/"],
    [ "Oklahoma onion burgers", "Atlas Obscura", "https://atlasobscura.com/foods/fried-onion-burger"],
    [ "Frita cubana", "Panning the Globe", "https://www.panningtheglobe.com/the-cuban-frita-burger-frita-cubana"],
    [ "Crunch wraps", "Damn Delicious", "https://damndelicious.net/2017/01/11/homemade-crunch-wrap-supreme/"],
    [ "Crispy rice salad", "Well Plated", "https://www.wellplated.com/crispy-rice-salad/"],
    [ "Okonomiyaki", "Budget Bytes", "https://www.budgetbytes.com/2016/08/savory-cabbage-pancakes-okonomiyaki/"],
    [ "Hot honey beef bowls", "Eating Bird Food", "https://www.eatingbirdfood.com/viral-beef-cottage-cheese-bowl/"],
    [ "Banh mi bowls", "Budget Bytes", "https://www.budgetbytes.com/banh-mi-bowls/"],
    [ "Moroccan chicken couscous", "Jo Cooks", "https://www.jocooks.com/recipes/moroccan-chicken-couscous/"],
    [ "Chicken Caesar smash tacos", "Pinch of Yum", "https://pinchofyum.com/chicken-caesar-smash-tacos"],
    [ "Arroz con pollo", "Budget Bytes", "https://www.budgetbytes.com/arroz-con-pollo/"],
    [ "Cincinnati chili", "Spend With Pennies", "https://www.spendwithpennies.com/cincinnati-chili/"],
    [ "Chicken adobo", "RecipeTin Eats", "https://www.recipetineats.com/filipino-chicken-adobo-flavour-kapow/"],
    [ "Savory oatmeal", "State of Tennessee", "https://tn.gov/wfhtn/resources/recipes/breakfast/bacon-cheddar-savory-oatmeal.html"],
    [ "Blended baked oats", "The Roasted Root", "https://www.theroastedroot.net/banana-blended-baked-oats/"],
    [ "Egg bites", "Love and Lemons", "https://www.loveandlemons.com/egg-bites/"],
    [ "Sheet pan pancakes", "Budget Bytes", "https://www.budgetbytes.com/sheet-pan-pancakes/"],
    [ "Turkish eggs", "The Mediterranean Dish", "https://www.themediterraneandish.com/cilbir-turkish-poached-eggs"],
    [ "Chilaquiles", "Budget Bytes", "https://www.budgetbytes.com/chilaquiles/"]
];

  var HOW = [
    ["Everyday food", "Chicken, ground beef and some steak, with eggs, beans, rice, pasta, potatoes and bread. Ingredients are ordinary grocery-store items. Store prices have not been checked."],
    ["A lead flavor each month", "About a third of a month\u2019s lunches and dinners share one flavor. The rest come from other kitchens, using mostly the same groceries."],
    ["The week", "Most weeks of dinners follow a simple pattern: three chicken nights, two ground beef, one steak and one other."],
    ["Practical", "Every recipe serves two and scales to one or four. There are 40 breakfasts, and each shows up in three months. Snacks come from one short list used all year."]
  ];

  function fmtUpdated(s) {
    var m = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})Z$/.exec(String(s || ""));
    if (!m) return "";
    var dt = new Date(Date.UTC(+m[1], +m[2] - 1, +m[3], +m[4], +m[5]));
    try { return dt.toLocaleString("en-US", { month: "long", day: "numeric", year: "numeric", hour: "numeric", minute: "2-digit" }); }
    catch (e) { return m[1] + "-" + m[2] + "-" + m[3]; }
  }

  var SYNC_TEXT = {
    synced: ["cloud", "Saved to your account", "Your ticks, swaps, shopping ticks and household size are saved privately to your account, so they follow you to your other devices."],
    connecting: ["cloud", "Connecting to your saved data", "Until it connects, changes are kept on this device."],
    waiting: ["cloud", "Waiting for your saved data", "Changes are kept on this device and sent once the connection is back."],
    device: ["device", "Saved on this device", "Your ticks, swaps, shopping ticks and household size are kept in this browser."]
  };
  V.syncChip = function (m) {
    var s = SYNC_TEXT[m.store.status] || SYNC_TEXT.device;
    return '<span class="sync sync-' + esc(m.store.status) + '" title="' + esc(s[1]) + '">' + icon(s[0]) + '<span class="sync-label">' + esc(s[1]) + "</span></span>";
  };

  V.about = function (m) {
    var s = SYNC_TEXT[m.store.status] || SYNC_TEXT.device;
    var ready = m.meta ? m.readyMonths().length : 0;
    var checked = m.meta ? m.readyMonths().filter(function (n) { return m.monthInfo(n).status === "checked"; }).length : 0;
    var h = '<section class="view view-about" aria-labelledby="about-title"><div class="viewhead"><div><p class="kicker">How it works</p><h1 id="about-title">About this plan</h1></div></div>';
    h += '<p class="lede">A year of breakfast, lunch, dinner and a snack from ordinary, low-cost groceries. Each month has a lead flavor, mixed with dishes from other kitchens.</p>';
    h += '<p class="disclaimer">This is general healthy eating for adults, not medical or weight-loss advice. If you have a health condition or a food allergy, check with a doctor or registered dietitian.</p>';
    if (m.meta) {
      h += '<p class="planstate">' + icon("leaf") + "<span>" + (ready >= 12 ? "All twelve months have meals" : ready + " of 12 months have meals so far") + (checked ? ", and " + checked + (checked === 1 ? " has" : " have") + " been double-checked" : "") + "." +
        (fmtUpdated(m.meta.updated) ? " Last updated " + esc(fmtUpdated(m.meta.updated)) + "." : "") + "</span></p>";
    }
    h += '<h2>How the plan is built</h2><p class="fineprint">How this plan is put together.</p><dl class="how">';
    HOW.forEach(function (x) { h += "<div><dt>" + x[0] + "</dt><dd>" + x[1] + "</dd></div>"; });
    h += "</dl>";
    h += '<h2>Calories and protein</h2><p>Calories and protein are approximate. They are calculated from USDA FoodData Central values per 100 g of each ingredient. Salt, spices, fresh herbs, vinegar, broth, lemon and lime juice and other small-amount seasonings are not counted. Sodium is not calculated.</p>' +
      '<p>While a recipe\u2019s numbers are still being worked out, the page says so and shows no number at all.</p>';
    h += '<h2>Sources</h2><ol class="sources">' + SOURCES.map(function (x) {
      return '<li><a href="' + x[1] + '" target="_blank" rel="noopener noreferrer">' + esc(x[0]) + "</a><span>" + esc(x[2]) + "</span></li>";
    }).join("") + "</ol>";
    h += '<h2>Where the newer ideas came from</h2><p>These pages inspired 30 of the dishes. The recipes in this plan are its own versions and have not been tested.</p><ul class="credits">' + IDEAS.map(function (x) {
      return '<li><a href="' + esc(x[2]) + '" target="_blank" rel="noopener noreferrer">' + esc(x[0] + ", " + x[1]) + "</a></li>";
    }).join("") + "</ul>";
    h += '<h2>Your ticks and swaps</h2><p class="syncline">' + icon(s[0]) + "<span><strong>" + esc(s[1]) + ".</strong> " + esc(m.store.note || s[2]) + "</span></p>";
    h += '<h2>Image credits</h2><p>The food and month illustrations were drawn for this page.</p>';
    var credits = [];
    if (m.photos) {
      var seen = {};
      Object.keys(m.photos).forEach(function (k) {
        var p = m.photos[k];
        if (!p || !p.credit) return;
        var line = p.credit + (p.license ? ", " + p.license : "");
        if (seen[line + "|" + (p.link || "")]) return;
        seen[line + "|" + (p.link || "")] = 1;
        credits.push(typeof p.link === "string" && /^https:\/\//.test(p.link) ? '<li><a href="' + esc(p.link) + '" target="_blank" rel="noopener noreferrer">' + esc(line) + "</a></li>" : "<li>" + esc(line) + "</li>");
      });
    }
    if (credits.length) h += '<p>Photographs:</p><ul class="credits">' + credits.join("") + "</ul>";
    return h + "</section>";
  };

  V.boot = function () {
    return '<section class="view view-today"><div class="daybar"><div class="daybar-mid"><p class="kicker">A Year at the Table</p><h1>Setting the table\u2026</h1></div></div>' + skeletonMeals() + "</section>";
  };

  V.loadError = function () {
    return '<section class="view">' + emptyState("The plan didn\u2019t load", "The connection may have dropped. Your ticks and swaps are safe.", '<div class="empty-actions"><button type="button" class="btn primary" data-act="retry-boot">Try again</button></div>') + "</section>";
  };

  root.YT.views = V;
  if (typeof module !== "undefined" && module.exports) module.exports = V;
})(typeof window !== "undefined" ? window : globalThis);

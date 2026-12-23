/* A Year at the Table: pure logic.
   Dates, week ranges, amount scaling, shopping maths and recipe filters.
   Nothing in this file touches the page, so plain node can test it:
     node tests/logic.test.js */
(function (root) {
  "use strict";
  var L = {};

  L.MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
  L.MONTHS_SHORT = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  L.WEEKDAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
  L.WEEKDAYS_SHORT = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
  L.MEALS = ["b", "l", "d", "s"];
  L.MEAL_NAMES = { b: "Breakfast", l: "Lunch", d: "Dinner", s: "Snack" };
  L.MAIN_NAMES = {
    poultry: "Poultry", fish: "Fish", shellfish: "Shellfish", beef: "Beef", pork: "Pork", lamb: "Lamb",
    eggs: "Eggs", legumes: "Beans and lentils", soy: "Tofu and soy", dairy: "Dairy", nuts: "Nuts", none: "No main protein"
  };

  /* ---------- dates: plain {y, m, d} objects, m runs 1 to 12 ---------- */

  L.isLeap = function (y) { return (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0; };

  L.daysInMonth = function (y, m) {
    if (m === 2) return L.isLeap(y) ? 29 : 28;
    return [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31][m - 1];
  };

  /* 0 is Sunday */
  L.weekday = function (y, m, d) { return new Date(Date.UTC(y, m - 1, d)).getUTCDay(); };

  L.addDays = function (date, n) {
    var t = new Date(Date.UTC(date.y, date.m - 1, date.d + n));
    return { y: t.getUTCFullYear(), m: t.getUTCMonth() + 1, d: t.getUTCDate() };
  };

  L.cmp = function (a, b) { return (a.y - b.y) || (a.m - b.m) || (a.d - b.d); };

  L.same = function (a, b) { return !!a && !!b && a.y === b.y && a.m === b.m && a.d === b.d; };

  function pad(n) { return (n < 10 ? "0" : "") + n; }
  L.pad = pad;

  L.key = function (date) { return date.y + "-" + pad(date.m) + "-" + pad(date.d); };

  L.parseKey = function (s) {
    var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(s || ""));
    if (!m) return null;
    var y = +m[1], mo = +m[2], d = +m[3];
    if (mo < 1 || mo > 12 || d < 1 || d > L.daysInMonth(y, mo)) return null;
    return { y: y, m: mo, d: d };
  };

  L.fromJsDate = function (dt) { return { y: dt.getFullYear(), m: dt.getMonth() + 1, d: dt.getDate() }; };

  L.clampDate = function (date, min, max) {
    if (L.cmp(date, min) < 0) return min;
    if (L.cmp(date, max) > 0) return max;
    return date;
  };

  /* The Sunday on or before the date */
  L.weekStart = function (date) { return L.addDays(date, -L.weekday(date.y, date.m, date.d)); };

  /* The seven dates, Sunday to Saturday, of the week that holds the date */
  L.weekDates = function (date) {
    var s = L.weekStart(date), out = [];
    for (var i = 0; i < 7; i++) out.push(L.addDays(s, i));
    return out;
  };

  /* The plan is keyed by month and day so it works in any year.
     February 29 reuses February 28. */
  L.planDay = function (date) {
    if (date.m === 2 && date.d === 29) return { m: 2, d: 28 };
    return { m: date.m, d: date.d };
  };

  /* The months (1 to 12) a list of dates touches, in order of first use */
  L.monthsOf = function (dates) {
    var seen = {}, out = [];
    dates.forEach(function (dt) { if (!seen[dt.m]) { seen[dt.m] = 1; out.push(dt.m); } });
    return out;
  };

  L.fmtLong = function (date) {
    return L.WEEKDAYS[L.weekday(date.y, date.m, date.d)] + ", " + L.MONTHS[date.m - 1] + " " + date.d;
  };

  L.fmtShort = function (date) {
    return L.WEEKDAYS_SHORT[L.weekday(date.y, date.m, date.d)] + ", " + L.MONTHS_SHORT[date.m - 1] + " " + date.d;
  };

  /* "Dec 13 to 19" or "Dec 27 to Jan 2" */
  L.fmtRange = function (a, b) {
    var left = L.MONTHS_SHORT[a.m - 1] + " " + a.d;
    var right = (a.m === b.m && a.y === b.y) ? String(b.d) : L.MONTHS_SHORT[b.m - 1] + " " + b.d;
    return left + " to " + right;
  };

  /* ---------- amounts ---------- */

  var GLYPH = {
    "1/2": "\u00BD", "1/3": "\u2153", "2/3": "\u2154", "1/4": "\u00BC", "3/4": "\u00BE",
    "1/8": "\u215B", "3/8": "\u215C", "5/8": "\u215D", "7/8": "\u215E", "1/6": "\u2159", "5/6": "\u215A"
  };
  var GLYPH_BACK = {};
  Object.keys(GLYPH).forEach(function (k) { GLYPH_BACK[GLYPH[k]] = k; });

  function gcd(a, b) { return b ? gcd(b, a % b) : a; }

  /* A cook-friendly number: whole numbers and tidy fractions.
     ascii true gives "1 1/2", otherwise "1½". */
  L.formatQty = function (v, ascii) {
    if (!(v > 0) || !isFinite(v)) return "0";
    var whole = Math.floor(v + 1e-9), frac = v - whole;
    if (frac < 0.02 && whole > 0) return String(whole);
    if (frac > 0.98) return String(whole + 1);
    if (!whole && frac < 0.09) return "1/16";
    var dens = [2, 3, 4, 8, 6], n = 0, d = 0, i;
    for (i = 0; i < dens.length; i++) {
      var k = Math.round(frac * dens[i]);
      if (k > 0 && k < dens[i] && Math.abs(frac - k / dens[i]) < 0.015) { n = k; d = dens[i]; break; }
    }
    if (!d) {
      n = Math.round(frac * 8); d = 8;
      if (n === 0) { if (whole > 0) return String(whole); n = 1; }
      if (n === 8) return String(whole + 1);
    }
    var g = gcd(n, d); n /= g; d /= g;
    var f = n + "/" + d;
    if (ascii || !GLYPH[f]) return (whole ? whole + " " : "") + f;
    return (whole ? String(whole) : "") + GLYPH[f];
  };

  function toNumber(s) {
    s = s.trim();
    var m = /^(\d+)\s+(\d+)\/(\d+)$/.exec(s);
    if (m) return +m[1] + (+m[2] / +m[3]);
    m = /^(\d+)\/(\d+)$/.exec(s);
    if (m) return +m[2] ? +m[1] / +m[2] : NaN;
    return parseFloat(s);
  }

  var NUM = "(\\d+\\s+\\d+\\/\\d+|\\d+\\/\\d+|\\d*\\.\\d+|\\d+)";
  var RANGE_RE = new RegExp("^" + NUM + "(\\s*(?:to|-|\\u2013)\\s*)" + NUM + "(?![\\d/.])([\\s\\S]*)$");
  var ONE_RE = new RegExp("^" + NUM + "(?![\\d/.])([\\s\\S]*)$");

  /* Turn "1½" or "½" at the start into "1 1/2" or "1/2" so one parser handles both */
  function normalizeLead(text) {
    return String(text).replace(/^(\d*)\s*([\u00BC-\u00BE\u2153-\u215E])/, function (all, w, g) {
      return (w ? w + " " : "") + (GLYPH_BACK[g] || g);
    });
  }

  /* {lo, hi (or null), sep, rest} or null when the text does not start with a number */
  L.parseAmount = function (text) {
    if (!text) return null;
    var t = normalizeLead(String(text).trim());
    var m = RANGE_RE.exec(t);
    if (m) {
      var lo = toNumber(m[1]), hi = toNumber(m[3]);
      if (isFinite(lo) && isFinite(hi) && hi > lo) return { lo: lo, hi: hi, sep: m[2], rest: m[4] };
    }
    m = ONE_RE.exec(t);
    if (!m) return null;
    var v = toNumber(m[1]);
    if (!isFinite(v)) return null;
    return { lo: v, hi: null, sep: "", rest: m[2] };
  };

  var UNIT_PLURAL = {
    can: "cans", cup: "cups", clove: "cloves", slice: "slices", bunch: "bunches", head: "heads", piece: "pieces",
    sprig: "sprigs", stalk: "stalks", ear: "ears", fillet: "fillets", pinch: "pinches", handful: "handfuls",
    bag: "bags", pack: "packs", package: "packages", jar: "jars", stick: "sticks", strip: "strips", sheet: "sheets",
    leaf: "leaves", loaf: "loaves", block: "blocks", bottle: "bottles", container: "containers", link: "links",
    pint: "pints", quart: "quarts", dash: "dashes", drop: "drops", rib: "ribs", wedge: "wedges", tin: "tins",
    carton: "cartons", box: "boxes", tub: "tubs", pouch: "pouches", patty: "patties", tortilla: "tortillas",
    scoop: "scoops", cube: "cubes", square: "squares", inch: "inches", crown: "crowns", melon: "melons",
    bar: "bars", canister: "canisters", sleeve: "sleeves", round: "rounds", knob: "knobs"
  };
  /* Spanish units, used by the translated recipes */
  var ES_UNITS = {
    taza: "tazas", lata: "latas", diente: "dientes", rebanada: "rebanadas", manojo: "manojos", paquete: "paquetes",
    bloque: "bloques", ramita: "ramitas", tallo: "tallos", mazorca: "mazorcas", pizca: "pizcas", bolsa: "bolsas",
    envase: "envases", cabeza: "cabezas", hoja: "hojas", trozo: "trozos", pinta: "pintas", "lámina": "láminas",
    caja: "cajas", cuadrito: "cuadritos", pieza: "piezas", pulgada: "pulgadas", frasco: "frascos", botella: "botellas",
    barra: "barras", melón: "melones", mitad: "mitades"
  };
  Object.keys(ES_UNITS).forEach(function (k) { UNIT_PLURAL[k] = ES_UNITS[k]; });
  var UNIT_SINGULAR = {};
  Object.keys(UNIT_PLURAL).forEach(function (k) { UNIT_SINGULAR[UNIT_PLURAL[k]] = k; });
  var METRIC = { g: 1, kg: 1, ml: 1, l: 1 };

  L.pluralUnit = function (word, qty) {
    var w = String(word);
    if (qty > 1 + 1e-9) return UNIT_PLURAL[w] || w;
    return UNIT_SINGULAR[w] || w;
  };

  function fixUnit(rest, qty) {
    var m = /^(\s*)([A-Za-z\u00C0-\u00FF]+)([\s\S]*)$/.exec(rest);
    if (!m) return rest;
    var low = m[2].toLowerCase();
    if (!UNIT_PLURAL[low] && !UNIT_SINGULAR[low]) return rest;
    return m[1] + L.pluralUnit(low, qty) + m[3];
  }

  function metricNumber(v) {
    if (v >= 10) return String(Math.round(v));
    var r = Math.round(v * 10) / 10;
    return String(r);
  }

  /* Multiply the leading number of an amount ("1 1/2 cups", "1 can (15 oz)", "2 to 3 tbsp").
     Text that does not start with a number comes back unchanged. */
  L.scaleAmount = function (text, factor, ascii) {
    if (!text) return "";
    var p = L.parseAmount(text);
    if (!p) return String(text);
    var f = factor > 0 ? factor : 1;
    var unit = (/^\s*([A-Za-z]+)/.exec(p.rest) || [])[1];
    var metric = unit && METRIC[unit.toLowerCase()];
    var fmt = function (v) { return metric ? metricNumber(v) : L.formatQty(v, ascii); };
    var lo = p.lo * f;
    /* "1 tbsp plus 2 tsp": the second amount scales too */
    var plus = /^(\s*[A-Za-z]+\.?\s+plus\s+)(\d[\s\S]*)$/.exec(p.rest);
    var tail = function (qty) {
      if (!plus) return fixUnit(p.rest, qty);
      return fixUnit(plus[1], qty) + L.scaleAmount(plus[2], f, ascii);
    };
    if (p.hi !== null) {
      var hi = p.hi * f;
      return fmt(lo) + p.sep + fmt(hi) + tail(hi);
    }
    return fmt(lo) + tail(lo);
  };

  /* Words whose form does not change with the count, or that are only ever plural */
  var SAME_WORD = {};
  ("zucchini squash fish shrimp salmon trout cod tuna corn garlic broccoli celery lettuce spinach kale fennel ginger okra bread rice tofu tempeh choy " +
   "romaine arugula cauliflower asparagus edamame chorizo bacon chicken pork beef lamb pasta quinoa yogurt cheese butter basil parsley cilantro dill " +
   "mint thyme rosemary sage nori sourdough hummus couscous molasses watercress citrus swiss oats grits greens sprouts chives peas beans lentils " +
   "chickpeas noodles halibut tilapia catfish flounder turkey ham water oil juice zest milk cream").split(" ").forEach(function (w) { SAME_WORD[w] = 1; });
  var WORD_PLURAL = { leaf: "leaves", loaf: "loaves", half: "halves", tomato: "tomatoes", potato: "potatoes", mango: "mangoes", cookie: "cookies", brownie: "brownies", smoothie: "smoothies" };
  var WORD_SINGULAR = {};
  Object.keys(WORD_PLURAL).forEach(function (k) { WORD_SINGULAR[WORD_PLURAL[k]] = k; });

  function keepCase(from, to) { return /^[A-Z]/.test(from) ? to.charAt(0).toUpperCase() + to.slice(1) : to; }

  L.pluralWord = function (w) {
    var low = w.toLowerCase();
    if (SAME_WORD[low] || /s$/.test(low) || !/[a-z\u00E0-\u00FF]$/.test(low)) return w;
    if (WORD_PLURAL[low]) return keepCase(w, WORD_PLURAL[low]);
    if (/(ch|sh|x|z)$/.test(low)) return w + "es";
    if (/[^aeiou]y$/.test(low)) return w.slice(0, -1) + "ies";
    return w + "s";
  };

  L.singularWord = function (w) {
    var low = w.toLowerCase();
    if (SAME_WORD[low] || !/s$/.test(low) || /(ss|us|is)$/.test(low)) return w;
    if (WORD_SINGULAR[low]) return keepCase(w, WORD_SINGULAR[low]);
    if (/[^aeiou]ies$/.test(low)) return w.slice(0, -3) + "y";
    if (/(ches|shes|xes|zes)$/.test(low)) return w.slice(0, -2);
    return w.slice(0, -1);
  };

  var SIZE_ONLY = /^(?:\s*(?:extra-large|large|medium|small|big|thin|thick|ripe|whole))*\s*$/i;
  var PHRASE_STOP = /\s(?:such as|like|for|with|from|in|to|plus|of|about|on|at)\s/i;

  /* Spanish count agreement: "cebolla morada pequeña" <-> "cebollas moradas pequeñas" */
  var ES_STOP = /\s(?:de|del|con|para|en|sin|por|o|y|a|al|tipo|como|que)\s/i;
  var ES_SAME = /^(kale|bok|choy|extra|jalape\u00f1os?x|nori|tofu|tempeh|ramen|naan|pita|hummus|kimchi)$/i;
  function esPlural(w) {
    if (ES_SAME.test(w) || /[sx]$/i.test(w)) return w;
    if (/z$/i.test(w)) return w.slice(0, -1) + "ces";
    var acc = { "\u00e1n": "anes", "\u00e9n": "enes", "\u00edn": "ines", "\u00f3n": "ones", "\u00fan": "unes" };
    var end = w.slice(-2).toLowerCase();
    if (acc[end]) return w.slice(0, -2) + acc[end];
    return /[aeiou\u00e1\u00e9\u00f3]$/i.test(w) ? w + "s" : w + "es";
  }
  function esSingular(w) {
    if (ES_SAME.test(w) || !/s$/i.test(w) || /(anís|res)$/i.test(w)) return w;
    if (/ces$/i.test(w) && !/(dulces)$/i.test(w)) return w.slice(0, -3) + "z";
    if (/ones$/i.test(w)) return w.slice(0, -4) + "\u00f3n";
    if (/(ines)$/i.test(w)) return w.slice(0, -4) + "\u00edn";
    if (/(les|res|des|jes)$/i.test(w) && !/(bles|tres|des_)$/i.test(w) && /[aeiou\u00e1\u00e9\u00ed\u00f3][lrdj]es$/i.test(w) && /(oles|ales|iles|ores|ares|eres|ades|edes)$/i.test(w)) return w.slice(0, -2);
    return w.slice(0, -1);
  }
  L.esAgree = function (text, toPlural) {
    var phrase = (/^[^,(:;]*/.exec(text) || [""])[0];
    var stop = phrase.search(ES_STOP);
    if (stop >= 0) phrase = phrase.slice(0, stop);
    var out = phrase.split(/(\s+)/).map(function (w) { return /\S/.test(w) ? (toPlural ? esPlural(w) : esSingular(w)) : w; }).join("");
    return out + String(text).slice(phrase.length);
  };

  /* Scale one ingredient line. The amount is multiplied, and when the amount is a bare count
     ("1" + "carrot, grated") the thing being counted is made to agree: "2 carrots, grated". */
  L.scaleIngredient = function (amountText, ingText, factor, ascii, spanish) {
    var out = { amount: L.scaleAmount(amountText, factor, ascii), text: String(ingText || "") };
    var p = L.parseAmount(amountText || "");
    if (!p || !SIZE_ONLY.test(p.rest)) return out;
    var f = factor > 0 ? factor : 1;
    var n0 = p.hi !== null ? p.hi : p.lo, n1 = n0 * f;
    var was = n0 > 1 + 1e-9, now = n1 > 1 + 1e-9;
    if (was === now) return out;
    if (spanish) { out.text = L.esAgree(out.text, now); return out; }
    var phrase = (/^[^,(:;]*/.exec(out.text) || [""])[0];
    var stop = phrase.search(PHRASE_STOP);
    if (stop >= 0) phrase = phrase.slice(0, stop);
    var parts = phrase.split(/(\s+)/), idx = [];
    parts.forEach(function (t, i) { if (/\S/.test(t)) idx.push(i); });
    if (!idx.length) return out;
    var first = parts[idx[0]].toLowerCase();
    var at = (UNIT_PLURAL[first] || UNIT_SINGULAR[first]) ? idx[0] : idx[idx.length - 1];
    var word = parts[at];
    var low = word.toLowerCase();
    var changed = (UNIT_PLURAL[low] || UNIT_SINGULAR[low]) ? keepCase(word, L.pluralUnit(low, n1)) : (now ? L.pluralWord(word) : L.singularWord(word));
    if (changed === word) return out;
    parts[at] = changed;
    out.text = parts.join("") + out.text.slice(phrase.length);
    return out;
  };

  /* ---------- the plan ---------- */

  /* Which month file a recipe id like "03-d07" lives in */
  L.monthOfRecipe = function (id) {
    var m = /^(\d{2})-[blds]\d+$/.exec(String(id || ""));
    if (!m) return 0;
    var n = +m[1];
    return n >= 1 && n <= 12 ? n : 0;
  };

  /* The four recipe ids for a date after swaps.
     monthData is the loaded month file for that date (or null), swaps is {b,l,d,s} of recipe ids (or missing).
     Gives null when the day is not written yet. */
  L.dayIds = function (monthData, date, swaps) {
    if (!monthData || !monthData.days) return null;
    var pd = L.planDay(date);
    var day = monthData.days[String(pd.d)];
    if (!day) return null;
    var out = { planned: {}, ids: {}, note: day.note || "" };
    L.MEALS.forEach(function (k) {
      out.planned[k] = day[k] || null;
      var sw = swaps && swaps[k];
      out.ids[k] = (sw && L.monthOfRecipe(sw)) ? sw : (day[k] || null);
    });
    return out;
  };

  /* Day totals only when every meal has both numbers */
  L.dayTotals = function (recipes) {
    var kcal = 0, protein = 0;
    for (var i = 0; i < L.MEALS.length; i++) {
      var r = recipes[L.MEALS[i]];
      if (!r || typeof r.kcal !== "number" || typeof r.protein !== "number") return null;
      kcal += r.kcal; protein += r.protein;
    }
    return { kcal: kcal, protein: protein };
  };

  /* ---------- shopping ---------- */

  L.AISLES = [
    ["produce", "Produce"], ["meat", "Meat"], ["seafood", "Seafood"], ["dairy", "Dairy and chilled"],
    ["bakery", "Bakery"], ["grains", "Grains and dry goods"], ["canned", "Canned and jarred"],
    ["frozen", "Frozen"], ["nuts", "Nuts and dried fruit"], ["pantry", "Pantry"], ["spices", "Spices"]
  ];

  function pluralLast(unit, qty) {
    var m = /^([\s\S]*?)([A-Za-z]+)$/.exec(unit);
    if (!m) return unit;
    return m[1] + L.pluralUnit(m[2], qty);
  }

  /* How much to buy for a gram total.
     lb rounds up to the next 1/4 lb, oz to whole oz, cup to 1/4 cup,
     anything else to whole units (rounded up) with the gram weight alongside. */
  L.buyQuantity = function (grams, unit, gramsPerUnit, ascii) {
    if (!(grams > 0)) return null;
    var g = Math.round(grams);
    if (!(gramsPerUnit > 0)) return { qty: g, text: g + " g", grams: g, showGrams: false };
    var u = grams / gramsPerUnit, q;
    var unitName = String(unit || "each");
    if (unitName === "lb") {
      q = Math.ceil(u * 4 - 1e-6) / 4;
      return { qty: q, text: L.formatQty(q, ascii) + " lb", grams: g, showGrams: false };
    }
    if (unitName === "oz") {
      q = Math.max(1, Math.ceil(u - 1e-6));
      return { qty: q, text: q + " oz", grams: g, showGrams: false };
    }
    if (unitName === "cup") {
      q = Math.ceil(u * 4 - 1e-6) / 4;
      return { qty: q, text: L.formatQty(q, ascii) + (q > 1 ? " cups" : " cup"), grams: g, showGrams: false };
    }
    q = Math.max(1, Math.ceil(u - 1e-6));
    var text;
    if (unitName === "each") text = String(q);
    else if (/^\d/.test(unitName)) text = q + " \u00D7 " + pluralLast(unitName, q);
    else text = q + " " + pluralLast(unitName, q);
    return { qty: q, text: text, grams: g, showGrams: true };
  };

  /* Add up a week.
     days: a list of {b,l,d,s: recipe or null} (null for a day that is not written yet)
     pantry: {id: [name, aisle, group, buyUnit, gramsPerBuyUnit, staple]}
     household: people to cook for (recipes serve 2)
     Gives {aisles: [{key, name, items}], staples: [{id, name}], daysCovered, daysMissing, meals}. */
  L.buildShopping = function (days, pantry, household, ascii) {
    pantry = pantry || {};
    var order = {}, idx = 0;
    Object.keys(pantry).forEach(function (k) { order[k] = idx++; });
    var totals = {}, seen = {}, covered = 0, missing = 0, meals = 0;
    (days || []).forEach(function (day) {
      if (!day) { missing++; return; }
      var any = false;
      L.MEALS.forEach(function (k) {
        var r = day[k];
        if (!r || !r.ing) return;
        any = true; meals++;
        var f = (household || 2) / (r.serves || 2);
        r.ing.forEach(function (ing) {
          var id = ing[0];
          if (!id || id === "water") return;
          seen[id] = 1;
          totals[id] = (totals[id] || 0) + (Number(ing[1]) || 0) * f;
        });
      });
      if (any) covered++; else missing++;
    });
    var byAisle = {}, staples = [];
    Object.keys(seen).forEach(function (id) {
      var p = pantry[id] || [id.replace(/-/g, " "), "pantry", "other", "each", 0, 0];
      if (p[5]) { staples.push({ id: id, name: p[0], aisle: p[1] }); return; }
      var buy = L.buyQuantity(totals[id], p[3], p[4], ascii);
      var item = { id: id, name: p[0], grams: buy ? buy.grams : 0, qty: buy ? buy.text : "", showGrams: !!(buy && buy.showGrams) };
      var aisle = p[1];
      (byAisle[aisle] = byAisle[aisle] || []).push(item);
    });
    var known = {}, aisles = [];
    var byOrder = function (a, b) {
      var oa = order[a.id], ob = order[b.id];
      if (oa === undefined) oa = 1e9; if (ob === undefined) ob = 1e9;
      return (oa - ob) || (a.name < b.name ? -1 : a.name > b.name ? 1 : 0);
    };
    L.AISLES.forEach(function (a) {
      known[a[0]] = 1;
      if (byAisle[a[0]]) aisles.push({ key: a[0], name: a[1], items: byAisle[a[0]].sort(byOrder) });
    });
    var other = [];
    Object.keys(byAisle).forEach(function (k) { if (!known[k]) other = other.concat(byAisle[k]); });
    if (other.length) aisles.push({ key: "other", name: "Other", items: other.sort(byOrder) });
    var aisleRank = {};
    L.AISLES.forEach(function (a, i) { aisleRank[a[0]] = i; });
    staples.sort(function (a, b) {
      var ra = aisleRank[a.aisle], rb = aisleRank[b.aisle];
      if (ra === undefined) ra = 99; if (rb === undefined) rb = 99;
      return (ra - rb) || byOrder(a, b);
    });
    return { aisles: aisles, staples: staples, daysCovered: covered, daysMissing: missing, meals: meals };
  };

  /* Plain text of a shopping list for the clipboard */
  L.shoppingText = function (title, list, ticked) {
    ticked = ticked || {};
    var lines = [title, ""];
    list.aisles.forEach(function (a) {
      var rows = a.items.filter(function (it) { return !ticked[it.id]; });
      if (!rows.length) return;
      lines.push(a.name.toUpperCase());
      rows.forEach(function (it) { lines.push("- " + it.name + (it.qty ? ": " + it.qty : "")); });
      lines.push("");
    });
    var st = list.staples.filter(function (s) { return !ticked[s.id]; });
    if (st.length) {
      lines.push("CHECK YOUR PANTRY");
      lines.push(st.map(function (s) { return s.name; }).join(", "));
      lines.push("");
    }
    return lines.join("\n").replace(/\n+$/, "\n");
  };

  /* ---------- recipes: search and filters ---------- */

  L.fold = function (s) {
    s = String(s || "").toLowerCase();
    if (s.normalize) s = s.normalize("NFD").replace(/[\u0300-\u036f]/g, "");
    return s;
  };

  /* One searchable string per recipe, built once */
  L.haystack = function (r, pantry) {
    if (r._hay) return r._hay;
    var parts = [r.name, r.blurb, r.cuisine, L.MEAL_NAMES[r.meal], r.main].concat(r.tags || []);
    (r.ing || []).forEach(function (ing) {
      parts.push(ing[3]);
      var p = pantry && pantry[ing[0]];
      if (p) parts.push(p[0]);
    });
    var hay = L.fold(parts.join(" \u00B7 "));
    try { Object.defineProperty(r, "_hay", { value: hay, enumerable: false }); } catch (e) { /* frozen: fine */ }
    return hay;
  };

  /* f: {q, meal, main, tags: [], quick} */
  L.filterRecipes = function (list, f, pantry) {
    f = f || {};
    var words = L.fold(f.q || "").split(/\s+/).filter(Boolean);
    var tags = f.tags || [];
    return list.filter(function (r) {
      if (f.meal && r.meal !== f.meal) return false;
      if (f.main && r.main !== f.main) return false;
      if (f.quick && !(r.time <= 30)) return false;
      for (var i = 0; i < tags.length; i++) if ((r.tags || []).indexOf(tags[i]) < 0) return false;
      if (words.length) {
        var hay = L.haystack(r, pantry);
        for (var j = 0; j < words.length; j++) if (hay.indexOf(words[j]) < 0) return false;
      }
      return true;
    });
  };

  var MEAL_RANK = { b: 0, l: 1, d: 2, s: 3 };
  L.sortRecipes = function (list) {
    return list.slice().sort(function (a, b) {
      return (L.monthOfRecipe(a.id) - L.monthOfRecipe(b.id)) || (MEAL_RANK[a.meal] - MEAL_RANK[b.meal]) || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0);
    });
  };

  /* ---------- cooked ticks ---------- */

  /* cooked is a string of meal letters, like "bd". Toggle one letter and keep them in b,l,d,s order. */
  L.toggleLetter = function (str, k) {
    var has = String(str || "").indexOf(k) >= 0, out = "";
    L.MEALS.forEach(function (m) {
      var on = String(str || "").indexOf(m) >= 0;
      if (m === k) on = !has;
      if (on) out += m;
    });
    return out;
  };

  /* days: {"YYYY-MM-DD": "bd"}; counts for one year (or all years when year is falsy) */
  L.cookedStats = function (days, year) {
    var meals = 0, full = 0, any = 0;
    Object.keys(days || {}).forEach(function (k) {
      if (year && k.slice(0, 4) !== String(year)) return;
      var n = 0, s = String(days[k] || "");
      L.MEALS.forEach(function (m) { if (s.indexOf(m) >= 0) n++; });
      if (!n) return;
      meals += n; any++;
      if (n === 4) full++;
    });
    return { meals: meals, fullDays: full, anyDays: any };
  };

  /* ---------- small helpers shared by the page ---------- */

  /* Nested merge with the same meaning as the data store's update():
     plain objects merge key by key, anything else replaces. Returns target. */
  L.merge = function (target, patch) {
    Object.keys(patch || {}).forEach(function (k) {
      var v = patch[k];
      if (v && typeof v === "object" && !Array.isArray(v)) {
        if (!target[k] || typeof target[k] !== "object" || Array.isArray(target[k])) target[k] = {};
        L.merge(target[k], v);
      } else {
        target[k] = v;
      }
    });
    return target;
  };

  L.clone = function (o) { return o === undefined ? undefined : JSON.parse(JSON.stringify(o)); };

  if (typeof module !== "undefined" && module.exports) module.exports = L;
  root.YT = root.YT || {};
  root.YT.logic = L;
})(typeof window !== "undefined" ? window : globalThis);

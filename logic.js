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

  /* Recipes that changed month when the flavors were mixed (December 2026): old id -> new id.
     Swaps saved before then still point at the old ids. An old id is never given to another recipe. */
  var MOVED = {"10-l01":"01-l15","11-l01":"02-l15","09-l01":"03-l15","02-l01":"06-l15","03-l01":"08-l15","08-l01":"09-l15","01-l01":"10-l15","06-l01":"11-l15","09-l02":"01-l16","11-l02":"02-l16","06-l02":"03-l16","07-l02":"06-l16","01-l02":"07-l15","03-l02":"09-l16","02-l02":"10-l16","10-l02":"11-l16","05-l03":"02-l17","02-l03":"03-l17","12-l03":"04-l15","11-l03":"05-l15","08-l03":"07-l16","10-l03":"08-l16","04-l03":"10-l17","07-l03":"11-l17","03-l03":"12-l15","09-l04":"01-l17","05-l04":"02-l18","07-l04":"03-l18","03-l04":"05-l16","12-l04":"06-l17","11-l04":"07-l17","01-l04":"09-l17","02-l04":"11-l18","06-l04":"12-l16","11-l05":"04-l16","04-l05":"05-l17","10-l05":"06-l18","09-l05":"08-l17","12-l05":"09-l18","06-l05":"10-l18","08-l05":"11-l19","05-l05":"12-l17","10-l06":"02-l19","02-l06":"03-l19","03-l06":"04-l17","08-l06":"05-l18","07-l06":"06-l19","06-l06":"07-l18","12-l06":"08-l18","05-l06":"10-l19","04-l06":"12-l18","03-l07":"01-l18","07-l07":"02-l20","11-l07":"03-l20","01-l07":"04-l18","02-l07":"05-l19","04-l07":"06-l20","05-l07":"07-l19","06-l07":"08-l19","08-l07":"11-l20","05-l08":"01-l19","12-l08":"02-l21","06-l08":"04-l19","10-l08":"05-l20","07-l08":"06-l21","04-l08":"07-l20","01-l08":"10-l20","02-l08":"12-l19","09-l09":"01-l20","10-l09":"03-l21","03-l09":"07-l21","11-l09":"08-l20","07-l09":"09-l19","08-l09":"10-l21","01-l09":"11-l21","09-l10":"03-l22","05-l10":"04-l20","12-l10":"05-l21","04-l10":"09-l20","03-l10":"11-l22","11-l10":"12-l20","10-l11":"02-l22","09-l11":"04-l21","04-l11":"05-l22","08-l11":"07-l22","07-l11":"08-l21","12-l11":"09-l21","02-l11":"10-l22","05-l11":"12-l21","04-l12":"01-l21","09-l12":"04-l22","08-l12":"05-l23","05-l12":"06-l22","01-l12":"08-l22","06-l12":"09-l22","12-l13":"02-l23","02-l13":"03-l23","03-l13":"06-l23","09-l13":"08-l23","06-l13":"09-l23","08-l13":"10-l23","10-l13":"12-l22","12-l14":"01-l22","11-l14":"04-l23","01-l14":"11-l23","04-l14":"12-l23","02-d01":"01-d21","04-d01":"02-d21","05-d01":"03-d21","01-d01":"04-d21","06-d01":"05-d21","03-d01":"06-d21","07-d02":"02-d22","11-d02":"03-d22","03-d02":"05-d22","08-d02":"06-d22","10-d02":"07-d21","09-d02":"08-d21","06-d02":"09-d21","02-d02":"10-d21","05-d02":"11-d21","11-d03":"01-d22","01-d03":"02-d23","02-d03":"11-d22","04-d04":"01-d23","06-d04":"02-d24","01-d04":"03-d23","07-d04":"04-d22","08-d04":"06-d23","03-d04":"07-d22","11-d04":"08-d22","02-d04":"09-d22","12-d04":"10-d22","10-d04":"11-d23","09-d04":"12-d21","11-d05":"01-d24","07-d05":"03-d24","12-d05":"05-d23","03-d05":"06-d24","06-d05":"07-d23","05-d05":"11-d24","01-d05":"12-d22","08-d06":"01-d25","04-d06":"02-d25","01-d06":"03-d25","10-d06":"04-d23","11-d06":"06-d25","06-d06":"07-d24","02-d06":"08-d23","07-d06":"09-d23","03-d06":"10-d23","12-d06":"11-d25","09-d06":"12-d23","07-d07":"06-d26","12-d07":"07-d25","06-d07":"08-d24","08-d07":"09-d24","09-d07":"12-d24","04-d08":"02-d26","02-d08":"04-d24","09-d08":"06-d27","11-d08":"09-d25","06-d08":"11-d26","10-d09":"01-d26","08-d09":"02-d27","11-d09":"03-d26","12-d09":"04-d25","02-d09":"06-d28","06-d09":"08-d25","03-d09":"09-d26","09-d09":"10-d24","04-d09":"11-d27","01-d09":"12-d25","08-d10":"03-d27","11-d10":"04-d26","09-d10":"05-d24","05-d10":"07-d26","07-d10":"08-d26","03-d10":"09-d27","04-d10":"11-d28","05-d11":"01-d27","03-d11":"02-d28","06-d11":"03-d28","08-d11":"04-d27","07-d11":"05-d25","10-d11":"06-d29","04-d11":"07-d27","02-d11":"08-d27","12-d11":"10-d25","01-d11":"12-d26","07-d13":"05-d26","05-d13":"07-d28","10-d13":"09-d28","09-d13":"10-d26","08-d14":"05-d27","12-d14":"06-d30","10-d14":"08-d28","05-d14":"10-d27","06-d14":"11-d29","11-d14":"12-d27","02-d15":"01-d28","09-d15":"02-d29","08-d15":"03-d29","03-d15":"04-d28","07-d15":"05-d28","12-d15":"06-d31","04-d15":"07-d29","10-d15":"08-d29","05-d15":"09-d29","01-d15":"10-d28","06-d15":"12-d28","12-d16":"02-d30","05-d16":"04-d29","11-d16":"05-d29","04-d16":"09-d30","09-d16":"11-d30","02-d16":"12-d29","11-d17":"01-d29","10-d17":"03-d30","12-d17":"04-d30","08-d17":"07-d30","03-d17":"08-d30","07-d17":"10-d29","04-d17":"11-d31","01-d17":"12-d30","02-d18":"01-d30","01-d18":"02-d31","05-d18":"03-d31","10-d18":"04-d31","04-d18":"05-d30","03-d18":"08-d31","08-d18":"10-d30","12-d19":"01-d31","09-d19":"02-d32","01-d19":"05-d31","05-d19":"06-d32","02-d19":"09-d31","06-d19":"10-d31","10-d19":"12-d31","08-d20":"01-d32","10-d20":"03-d32","01-d20":"04-d32","11-d20":"05-d32","09-d20":"07-d31","07-d20":"08-d32","05-d20":"09-d32","04-d20":"10-d32","12-d20":"11-d32","03-d20":"12-d32","01-b09":"03-b07","02-b02":"03-b07","05-b05":"06-b10","07-b03":"06-b10","09-b01":"08-b08","10-b06":"08-b08","12-b04":"08-b08","02-b04":"03-b09","04-b02":"05-b07","07-b05":"09-b03","08-b10":"09-b03","10-b08":"09-b03","11-b01":"09-b03","12-b06":"09-b03","01-b08":"05-b04","02-b01":"05-b04","03-b06":"05-b04","06-b09":"07-b02","08-b07":"07-b02","10-b05":"12-b03","11-b10":"12-b03","01-b10":"02-b03","03-b08":"04-b01","05-b06":"04-b01","07-b04":"10-b07","08-b09":"10-b07","09-b02":"10-b07","12-b05":"10-b07","03-b04":"01-b06","04-b09":"06-b07","05-b02":"06-b07","08-b05":"06-b07","09-b10":"11-b08","10-b03":"11-b08","12-b01":"11-b08","01-b05":"02-b10","03-b03":"02-b10","04-b08":"06-b06","05-b01":"06-b06","09-b09":"08-b04","10-b02":"08-b04","11-b07":"08-b04","02-b09":"01-b04","03-b02":"01-b04","04-b07":"01-b04","06-b05":"08-b03","07-b10":"08-b03","09-b08":"08-b03","11-b06":"10-b01","01-b07":"03-b05","04-b10":"05-b03","06-b08":"05-b03","07-b01":"05-b03","08-b06":"05-b03","10-b04":"12-b02","11-b09":"12-b02","01-b01":"06-b02","02-b06":"06-b02","04-b04":"06-b02","05-b09":"06-b02","07-b07":"06-b02","10-b10":"11-b03","12-b08":"11-b03","01-b02":"02-b07","04-b05":"02-b07","05-b10":"07-b08","06-b03":"07-b08","09-b06":"08-b01","11-b04":"08-b01","12-b09":"08-b01","02-b08":"01-b03","03-b01":"04-b06","06-b04":"04-b06","07-b09":"09-b07","08-b02":"09-b07","11-b05":"09-b07","12-b10":"09-b07","02-b05":"04-b03","03-b10":"04-b03","05-b08":"04-b03","06-b01":"07-b06","09-b04":"07-b06","10-b09":"11-b02","12-b07":"11-b02"};
  L.currentId = function (id) { return Object.prototype.hasOwnProperty.call(MOVED, id) ? MOVED[id] : id; };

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

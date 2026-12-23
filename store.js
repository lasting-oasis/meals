/* A Year at the Table: saving.
   Cooked ticks, swaps, shopping ticks and the household size.

   Where the page has its private per-person data store ("db" with "user"), everything is kept
   there under data/users/<your id>/ so it follows you across devices. A copy always stays in
   this browser too, which is the fallback when the store is missing or cannot be reached.

   Documents (all small):
     settings      {household: 1 | 2 | 4}
     p-YYYY-MM     {days: {"18": {c: "bd", r: {d: "12-d07" | null}}}}   c = meals cooked, r = swaps
                   (swaps saved as "s" belong to the older meals, whose ids named other dishes: ignored)
     w-YYYY-MM-DD  {t: {"carrot": true | false}}                        shopping ticks, keyed by that week's Sunday

   Nothing is ever written on load. Only a real tap writes, one small merge per document at a time. */
(function (root) {
  "use strict";
  var L = root.YT.logic;
  var LS_KEY = "year-at-the-table:v1";

  var S = {
    docs: {},        /* document id -> body: what the page shows */
    pending: {},     /* document id -> changes the store has not confirmed yet */
    status: "device" /* device | connecting | synced | waiting */,
    note: ""
  };
  var listeners = [];
  var inflight = {};  /* document id -> the change being written right now */
  var known = {};     /* document id -> true once the store has shown or accepted the document */
  var col = null, uid = null, savedUid = null;
  var definitive = false, busy = false, blocked = false;
  var loadTimer = null, flushTimer = null, retryTimer = null, resubscribed = false, unsubscribe = null;
  var asked = false, runId = 0;

  function isObj(v) { return !!v && typeof v === "object" && !Array.isArray(v); }

  /* ---------- this browser's copy ---------- */

  function readLocal() {
    try {
      var raw = root.localStorage.getItem(LS_KEY);
      if (!raw) return;
      var o = JSON.parse(raw);
      if (!isObj(o)) return;
      if (isObj(o.docs)) S.docs = o.docs;
      if (isObj(o.pending)) S.pending = o.pending;
      savedUid = typeof o.uid === "string" ? o.uid : null;
    } catch (e) { /* no storage here: the page still works for this visit */ }
  }

  function persist() {
    try {
      var out = L.clone(S.pending) || {};
      /* a write in flight is still unconfirmed: keep it so a reload cannot lose it */
      Object.keys(inflight).forEach(function (id) {
        var base = L.clone(inflight[id]);
        if (out[id]) L.merge(base, out[id]);
        out[id] = base;
      });
      root.localStorage.setItem(LS_KEY, JSON.stringify({ v: 1, uid: uid || savedUid || null, docs: S.docs, pending: out }));
    } catch (e) { /* storage full or blocked: carry on in memory */ }
  }

  function emit() {
    listeners.slice().forEach(function (fn) { try { fn(); } catch (e) { if (root.console) root.console.error(e); } });
  }

  function setStatus(status, note) {
    note = note || "";
    if (S.status === status && S.note === note) return;
    S.status = status; S.note = note;
    emit();
  }

  S.subscribe = function (fn) { listeners.push(fn); };

  /* ---------- reading ---------- */

  function monthDoc(dateKey) { return "p-" + dateKey.slice(0, 7); }
  function dayField(dateKey) { return dateKey.slice(8, 10); }

  function dayBody(dateKey) {
    var doc = S.docs[monthDoc(dateKey)];
    var days = doc && isObj(doc.days) ? doc.days : null;
    var day = days ? days[dayField(dateKey)] : null;
    return isObj(day) ? day : null;
  }

  S.household = function () {
    var h = S.docs.settings && S.docs.settings.household;
    return h === 1 || h === 4 ? h : 2;
  };

  /* Meals cooked on a date, as letters in b,l,d,s order */
  S.cooked = function (dateKey) {
    var day = dayBody(dateKey), c = day && typeof day.c === "string" ? day.c : "", out = "";
    L.MEALS.forEach(function (m) { if (c.indexOf(m) >= 0) out += m; });
    return out;
  };

  /* Swaps for a date: {d: "03-d07"} holds only the meals that were swapped */
  S.swaps = function (dateKey) {
    var day = dayBody(dateKey), s = day && isObj(day.r) ? day.r : {}, out = {};
    L.MEALS.forEach(function (m) { if (typeof s[m] === "string" && L.monthOfRecipe(s[m])) out[m] = L.currentId(s[m]); });
    return out;
  };

  /* {"YYYY-MM-DD": "bd"} for every date with something cooked */
  S.allCooked = function () {
    var out = {};
    Object.keys(S.docs).forEach(function (id) {
      var m = /^p-(\d{4}-\d{2})$/.exec(id);
      if (!m || !isObj(S.docs[id]) || !isObj(S.docs[id].days)) return;
      Object.keys(S.docs[id].days).forEach(function (dd) {
        if (!/^\d{2}$/.test(dd)) return;
        var c = S.cooked(m[1] + "-" + dd);
        if (c) out[m[1] + "-" + dd] = c;
      });
    });
    return out;
  };

  function safeKey(id) { return String(id).replace(/[^A-Za-z0-9_-]/g, "_"); }

  /* Ticked shopping lines for the week that starts on weekKey (a Sunday) */
  S.shopTicks = function (weekKey) {
    var doc = S.docs["w-" + weekKey], t = doc && isObj(doc.t) ? doc.t : {}, out = {};
    Object.keys(t).forEach(function (k) { if (t[k] === true) out[k] = true; });
    return out;
  };

  S.isTicked = function (ticks, itemId) { return ticks[safeKey(itemId)] === true; };

  /* ---------- changing ---------- */

  function change(docId, patch) {
    S.docs[docId] = isObj(S.docs[docId]) ? S.docs[docId] : {};
    L.merge(S.docs[docId], L.clone(patch));
    S.pending[docId] = isObj(S.pending[docId]) ? S.pending[docId] : {};
    L.merge(S.pending[docId], L.clone(patch));
    persist();
    emit();
    scheduleFlush(450);
  }

  S.setHousehold = function (n) {
    n = n === 1 || n === 4 ? n : 2;
    if (n === S.household()) return;
    change("settings", { household: n });
  };

  S.setCooked = function (dateKey, letters) {
    if (S.cooked(dateKey) === letters) return;
    var days = {}; days[dayField(dateKey)] = { c: letters };
    change(monthDoc(dateKey), { days: days });
  };

  S.toggleCooked = function (dateKey, meal) {
    S.setCooked(dateKey, L.toggleLetter(S.cooked(dateKey), meal));
  };

  /* recipeId null takes the swap away again */
  S.setSwap = function (dateKey, meal, recipeId) {
    var cur = S.swaps(dateKey)[meal] || null;
    if (cur === (recipeId || null)) return;
    var s = {}; s[meal] = recipeId || null;
    var days = {}; days[dayField(dateKey)] = { r: s };
    change(monthDoc(dateKey), { days: days });
  };

  S.setShopTick = function (weekKey, itemId, on) {
    var t = {}; t[safeKey(itemId)] = !!on;
    change("w-" + weekKey, { t: t });
  };

  /* ---------- the data store ---------- */

  function wait(ms) { return new Promise(function (res) { setTimeout(res, ms); }); }

  function scheduleFlush(ms) {
    if (flushTimer) clearTimeout(flushTimer);
    flushTimer = setTimeout(function () { flushTimer = null; flush(); }, ms);
  }

  function write(id, patch, attempt) {
    var ref = col.doc(id);
    var go = known[id]
      ? ref.update(patch)
      : ref.get().then(function (snap) { return snap && snap.exists ? ref.update(patch) : ref.set(patch); });
    return go.catch(function (err) {
      var code = err && err.code;
      if (code === "invalid_argument" && known[id] && attempt < 1) {
        /* the document may have gone: look again, then create it */
        known[id] = false;
        return write(id, patch, attempt + 1);
      }
      if ((code === "unavailable" || !code) && attempt < 1) {
        return wait(600 + Math.random() * 900).then(function () { return write(id, patch, attempt + 1); });
      }
      throw err;
    });
  }

  function flush() {
    if (busy || !col || !definitive || blocked) return;
    var ids = Object.keys(S.pending);
    if (!ids.length) return;
    var id = ids[0], patch = S.pending[id];
    delete S.pending[id];
    inflight[id] = patch;
    busy = true;
    write(id, patch, 0).then(function () {
      delete inflight[id];
      known[id] = true;
      busy = false;
      persist();
      if (Object.keys(S.pending).length) flush();
      else setStatus("synced");
    }, function (err) {
      /* put the change back, under anything newer */
      var newer = S.pending[id], back = L.clone(patch);
      if (newer) L.merge(back, newer);
      S.pending[id] = back;
      delete inflight[id];
      busy = false;
      persist();
      var code = err && err.code;
      if (code === "unavailable" || !code || code === "resource_exhausted") {
        setStatus("waiting", "Your saved data can't be reached right now. Changes are kept on this device and will be sent when it is back.");
        if (!retryTimer) retryTimer = setTimeout(function () { retryTimer = null; flush(); }, 20000);
        return;
      }
      blocked = true;
      if (code === "quota_exceeded") setStatus("device", "The saved data for this page is full, so new changes stay on this device.");
      else setStatus("device", "Changes can't be saved to your account from this view, so they stay on this device.");
    });
  }

  function onSnap(snap) {
    var fromCache = !!(snap && snap.metadata && snap.metadata.fromCache);
    var hasLocal = Object.keys(S.docs).length > 0;
    /* A cached copy is not proof of what is stored. Use it only when this browser has nothing better. */
    if (fromCache && (hasLocal || definitive)) return;
    var fresh = {};
    (snap && snap.docs || []).forEach(function (d) {
      if (!d || d.exists === false) return;
      var body = d.data();
      if (isObj(body)) { fresh[d.id] = L.clone(body); if (!fromCache) known[d.id] = true; }
    });
    [inflight, S.pending].forEach(function (set) {
      Object.keys(set).forEach(function (id) {
        fresh[id] = isObj(fresh[id]) ? fresh[id] : {};
        L.merge(fresh[id], L.clone(set[id]));
      });
    });
    var changed = JSON.stringify(fresh) !== JSON.stringify(S.docs);
    S.docs = fresh;
    if (!fromCache) {
      definitive = true;
      if (loadTimer) { clearTimeout(loadTimer); loadTimer = null; }
      persist();
      if (!blocked) {
        if (Object.keys(S.pending).length) scheduleFlush(50);
        else setStatus("synced");
      }
    }
    if (changed) emit();
  }

  function onError(err) {
    if (loadTimer) { clearTimeout(loadTimer); loadTimer = null; }
    unsubscribe = null;
    var code = err && err.code;
    if (code === "unavailable" && !resubscribed) {
      /* the one case where listening again is the way back */
      resubscribed = true;
      setStatus("waiting", "Your saved data can't be reached yet. This device's copy is shown.");
      setTimeout(listen, 8000);
      return;
    }
    blocked = true;
    setStatus("device", "");
  }

  function listen() {
    if (!col) return;
    if (loadTimer) clearTimeout(loadTimer);
    loadTimer = setTimeout(function () {
      loadTimer = null;
      if (!definitive) setStatus("waiting", "Your saved data can't be reached yet. This device's copy is shown and may be out of date.");
    }, 10000);
    try { unsubscribe = col.onSnapshot(onSnap, onError); }
    catch (e) { onError({ code: "invalid_argument" }); }
  }

  /* Start with this browser's copy, then light up the account copy when the page offers one. */
  S.init = function () {
    readLocal();
    S.status = "device";
    connect(0);
    if (root.addEventListener) root.addEventListener("online", function () { if (definitive && !blocked) scheduleFlush(200); });
  };

  function connect(tries, run) {
    if (run === undefined) run = runId;
    if (run !== runId || asked) return;
    var c = root.claude;
    if (!c || typeof c.use !== "function") {
      /* the page's helpers can arrive a moment after the page: look again for a few seconds */
      if (tries < 16) setTimeout(function () { connect(tries + 1, run); }, 500);
      return;
    }
    asked = true;
    setStatus("connecting");
    Promise.all([c.use("db"), c.use("user")]).then(function (r) {
      var db = r[0], user = r[1];
      if (run !== runId) return null;
      if (!db || !user || typeof user.id !== "function") { setStatus("device"); return null; }
      return Promise.resolve(user.id()).then(function (id) {
        if (run !== runId) return;
        if (!id) { setStatus("device"); return; }
        id = String(id);
        if (savedUid && savedUid !== id) {
          /* someone else used this browser before: their copy is not yours */
          S.docs = {}; S.pending = {};
          emit();
        }
        uid = id;
        persist();
        col = db.collection("data/users/" + id);
        listen();
      });
    }).catch(function () { setStatus("device"); });
  }

  /* for tests */
  S._reset = function () {
    S.docs = {}; S.pending = {}; S.status = "device"; S.note = "";
    listeners = []; inflight = {}; known = {}; col = null; uid = null; savedUid = null;
    definitive = false; busy = false; blocked = false; resubscribed = false;
    asked = false; runId++;
    [loadTimer, flushTimer, retryTimer].forEach(function (t) { if (t) clearTimeout(t); });
    loadTimer = flushTimer = retryTimer = null;
  };
  S._flush = flush;

  root.YT = root.YT || {};
  root.YT.store = S;
  if (typeof module !== "undefined" && module.exports) module.exports = S;
})(typeof window !== "undefined" ? window : globalThis);

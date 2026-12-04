/* Skee-Ball Live: the live connection between phones and the TV.
 *
 * - Firebase settings filled in (shared/config.js)  -> LIVE mode: scores sync
 *   across every phone and the TV through Firebase Realtime Database.
 * - Firebase settings blank                          -> TEST mode: scores sync
 *   between tabs/windows on this one computer only (great for building).
 *
 * Data layout:
 *   nights/<YYYY-MM-DD>/<team-slug> = { team, opp, players:[{name, games:[g1,g2,g3]}], status:"live"|"final", vibe, updated }
 *   nightList/<YYYY-MM-DD>          = true
 *   rosters/<team-slug>             = ["name", "name", ...]   (last names used, to pre-fill)
 */
(function () {
  "use strict";
  var C = window.SK_CONFIG || {};
  var fbc = C.firebase || {};
  var useFirebase = !!(fbc.apiKey && fbc.databaseURL);
  var FB_SDK = "https://www.gstatic.com/firebasejs/10.12.2/";

  /* ---------- the "night" (games after midnight still count as Thursday) ---------- */
  function nightOf(date) {
    var d = new Date((date || new Date()).getTime() - 6 * 3600 * 1000);
    return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
  }

  /* ---------- helpers shared by both pages ---------- */
  function cleanGames(g) {
    return [0, 1, 2].map(function (i) { var v = g && g[i]; return v === "" || v == null || isNaN(+v) || +v < 0 ? null : +v; });  // -1 = empty box
  }
  // Adds best/total and tidies Firebase's array quirks
  function plist(list) {
    return (Array.isArray(list) ? list : Object.keys(list || {}).sort().map(function (k) { return list[k]; }))
      .filter(Boolean).map(function (p) {
        var games = cleanGames(p.games);
        var nums = games.filter(function (v) { return v != null; });
        return { name: p.name || "Player", games: games, best: nums.length ? Math.max.apply(null, nums) : 0 };
      });
  }
  function card(c) {
    if (!c) return null;
    var players = plist(c.players);
    return {
      id: c.team, team: c.team, opp: c.opp || "", players: players,
      oppPlayers: plist(c.oppPlayers),   // this team's record of their opponent
      total: players.reduce(function (s, p) { return s + p.best; }, 0),
      status: c.status === "final" ? "final" : "live",
      vibe: c.vibe || {}, updated: c.updated || 0
    };
  }

  /* ---------- TEST mode: localStorage + BroadcastChannel ---------- */
  function TestDB() {
    var KEY = "skeeball-test-db", listeners = [], chan = null;
    try { chan = new BroadcastChannel("skeeball-test"); chan.onmessage = fire; } catch (e) {}
    window.addEventListener("storage", function (e) { if (e.key === KEY) fire(); });
    function load() { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { return {}; } }
    function at(obj, path) { return path.split("/").filter(Boolean).reduce(function (o, k) { return o == null ? undefined : o[k]; }, obj); }
    function fire() { var db = load(); listeners.forEach(function (l) { l.cb(copy(at(db, l.path))); }); }
    function copy(v) { return v === undefined ? null : JSON.parse(JSON.stringify(v)); }
    return {
      watch: function (path, cb) {
        var l = { path: path, cb: cb }; listeners.push(l);
        setTimeout(function () { cb(copy(at(load(), path))); }, 0);
        return function () { listeners = listeners.filter(function (x) { return x !== l; }); };
      },
      get: function (path) { return Promise.resolve(copy(at(load(), path))); },
      set: function (path, value) {
        var db = load(), keys = path.split("/").filter(Boolean), o = db;
        keys.slice(0, -1).forEach(function (k) { if (typeof o[k] !== "object" || o[k] === null) o[k] = {}; o = o[k]; });
        if (value === null) delete o[keys[keys.length - 1]]; else o[keys[keys.length - 1]] = copy(value);
        localStorage.setItem(KEY, JSON.stringify(db));
        if (chan) chan.postMessage("changed");
        fire();
        return Promise.resolve();
      },
      reset: function () { localStorage.removeItem(KEY); if (chan) chan.postMessage("changed"); fire(); }
    };
  }

  /* ---------- LIVE mode: Firebase Realtime Database ---------- */
  function FirebaseDB() {
    var ready = Promise.all([import(FB_SDK + "firebase-app.js"), import(FB_SDK + "firebase-database.js")])
      .then(function (m) {
        var app = m[0].initializeApp(fbc);
        return { db: m[1].getDatabase(app), f: m[1] };
      });
    var status = { online: true, cbs: [] };
    ready.then(function (x) {
      x.f.onValue(x.f.ref(x.db, ".info/connected"), function (s) {
        status.online = !!s.val(); status.cbs.forEach(function (cb) { cb(status.online); });
      });
    });
    return {
      ready: ready,
      watch: function (path, cb) {
        var off = null, stopped = false;
        ready.then(function (x) { if (!stopped) off = x.f.onValue(x.f.ref(x.db, path), function (s) { cb(s.val()); }); });
        return function () { stopped = true; if (off) off(); };
      },
      get: function (path) { return ready.then(function (x) { return x.f.get(x.f.ref(x.db, path)); }).then(function (s) { return s.val(); }); },
      set: function (path, value) { return ready.then(function (x) { return x.f.set(x.f.ref(x.db, path), value); }); },
      onConnection: function (cb) { status.cbs.push(cb); cb(status.online); }
    };
  }

  var db = useFirebase ? FirebaseDB() : TestDB();

  window.SkLive = {
    mode: useFirebase ? "live" : "test",
    tonight: nightOf,
    card: card,
    teams: C.teams || [],
    team: function (slug) { return (C.teams || []).filter(function (t) { return t.slug === slug; })[0] || null; },

    watchNight: function (night, cb) {
      return db.watch("nights/" + night, function (v) {
        var out = {}; Object.keys(v || {}).forEach(function (k) { var c = card(v[k]); if (c) out[k] = c; }); cb(out);
      });
    },
    watchNights: function (cb) {
      return db.watch("nightList", function (v) { cb(Object.keys(v || {}).sort().reverse()); });
    },
    saveCard: function (night, team, data) {
      var c = {
        team: team, opp: data.opp || "", status: data.status === "final" ? "final" : "live",
        vibe: data.vibe || {}, updated: Date.now(),
        players: (data.players || []).map(function (p) { return { name: p.name, games: cleanGames(p.games).map(function (v) { return v == null ? -1 : v; }) }; }),
        oppPlayers: (data.oppPlayers || []).map(function (p) { return { name: p.name, games: cleanGames(p.games).map(function (v) { return v == null ? -1 : v; }) }; })
      };
      // -1 = empty box (Firebase drops nulls inside lists)
      return Promise.all([db.set("nights/" + night + "/" + team, c), db.set("nightList/" + night, true)]);
    },
    // Compare two score sheets for the same team. Returns { "playerIndex|game": otherValue }
    // for every box where both sides typed a number and the numbers differ.
    // Players are matched by name first, then by position.
    diff: function (mine, other) {
      var out = {}; if (!mine || !other || !other.length) return out;
      mine.forEach(function (p, i) {
        var nm = String(p.name || "").trim().toLowerCase();
        var o = other.filter(function (x) { return String(x.name || "").trim().toLowerCase() === nm; })[0] || other[i];
        if (!o) return;
        [0, 1, 2].forEach(function (j) {
          var a = p.games[j], b = o.games[j];
          if (a != null && a !== "" && b != null && +a !== +b) out[i + "|" + j] = b;
        });
      });
      return out;
    },
    // Delete scores for a night: one team's card, or every team's (teams = list of slugs)
    clearNight: function (night, teams) {
      return Promise.all(teams.map(function (t) { return db.set("nights/" + night + "/" + t, null); }))
        .then(function () { return db.get("nights/" + night); })
        .then(function (left) { if (!left || !Object.keys(left).length) return db.set("nightList/" + night, null); });
    },
    getRoster: function (team) { return db.get("rosters/" + team).then(function (v) { return Array.isArray(v) ? v.filter(Boolean) : []; }); },
    saveRoster: function (team, names) { return db.set("rosters/" + team, names); },
    onConnection: function (cb) { if (db.onConnection) db.onConnection(cb); else cb(true); },
    resetTestData: db.reset || function () {}
  };

})();

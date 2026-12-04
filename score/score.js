/* Skee-Ball Live: team score tracker (phones)
 * Pick your team -> confirm tonight's players -> pick opponent -> type each game.
 * Every score goes straight to the TV board. Final -> Email Jason. */
(function () {
  "use strict";
  var root = document.getElementById("skeeball-tracker");
  var CFG = window.SK_CONFIG, L = window.SkLive;
  var TEAMS = {}; CFG.teams.forEach(function (t) { TEAMS[t.slug] = t; });
  var TEAM_KEY = "skeeball-team";
  var VFUN = [["😐", "Meh"], ["🙂", "Good"], ["😄", "Great"], ["🥳", "Best night ever"]];
  var VDRUNK = [["🥤", "Sober"], ["🍺", "Buzzed"], ["🍻", "Tipsy"], ["🥴", "Hammered"]];

  function blank() { return { team: null, roster: [], opp: "", games: [], oppRoster: [], oppGames: [], tab: "us", status: "live", vibe: {}, card: null, oppCard: null, cards: {}, night: L.tonight() }; }
  var S = blank();
  var saveTimer = null, dirty = false, unwatch = null, online = true, clearing = false;

  /* ---------- helpers ---------- */
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function label(slug) { var t = TEAMS[slug]; return t ? (t.icon ? t.icon + " " + t.name + " " + t.icon : t.name) : "Opponent"; }
  function plain(slug) { var t = TEAMS[slug]; return t ? t.name : "Opponent"; }
  function color(slug) { var t = TEAMS[slug]; return t ? t.color : "#8fa3c0"; }
  // Test mode remembers the team per tab, so two tabs can act as two phones
  var MEM = L.mode === "test" ? window.sessionStorage : window.localStorage;
  function store(k, v) { try { if (v === undefined) return JSON.parse(MEM.getItem(k)); if (v === null) MEM.removeItem(k); else MEM.setItem(k, JSON.stringify(v)); } catch (e) { return null; } }
  function best(g) { var n = g.filter(function (v) { return v !== "" && v != null; }).map(Number); return n.length ? Math.max.apply(null, n) : 0; }
  function myTotal() { return S.games.reduce(function (s, g) { return s + best(g); }, 0); }
  // What counts for the other team: their own phone if they're on the app, otherwise what we typed for them
  function myRecordOfThem() { return S.oppRoster.map(function (n, i) { var g = S.oppGames[i] || ["", "", ""]; return { name: n || "Player " + (i + 1), games: g.map(function (v) { return v === "" ? null : +v; }), best: best(g) }; }); }
  function themList() { return S.oppCard ? S.oppCard.players : myRecordOfThem(); }
  function oppTotal() { return themList().reduce(function (s, p) { return s + p.best; }, 0); }
  function ourList() { return S.roster.map(function (n, i) { var g = S.games[i] || ["", "", ""]; return { name: n, games: g.map(function (v) { return v === "" ? null : +v; }), best: best(g) }; }); }
  // Boxes where the two phones disagree: {us: {"i|j": theirValue}, them: {...}, n}
  function mismatches() {
    var out = { us: {}, them: {}, n: 0 };
    if (!S.oppCard || S.oppCard.opp !== S.team) return out;
    out.us = L.diff(ourList(), S.oppCard.oppPlayers);
    out.them = L.diff(myRecordOfThem(), S.oppCard.players);
    out.n = Object.keys(out.us).length + Object.keys(out.them).length;
    return out;
  }
  function loadOpp(cards) {
    // Fill in the other team's player names: their phone > what we saved > their last lineup > blanks
    var theirs = cards[S.opp];
    if (theirs && theirs.players.length) { setOppNames(theirs.players.map(function (p) { return p.name; })); return; }
    L.getRoster(S.opp).then(function (r) { if (!S.oppRoster.some(Boolean)) { setOppNames(r.length ? r : ["", "", "", ""]); drawPlayers(); } });
    if (!S.oppRoster.length) setOppNames(["", "", "", ""]);
  }
  function setOppNames(names) {
    var old = {}; S.oppRoster.forEach(function (n, i) { if (n) old[n.toLowerCase()] = S.oppGames[i]; });
    var prev = S.oppGames;
    S.oppRoster = names.slice();
    S.oppGames = names.map(function (n, i) { var g = (n && old[String(n).toLowerCase()]) || prev[i]; return g ? g.slice() : ["", "", ""]; });
  }
  function toast(m) { var t = document.createElement("div"); t.className = "sk-toast"; t.textContent = m; root.appendChild(t); setTimeout(function () { t.remove(); }, 2200); }
  function testBar() {
    var lines = [];
    if (L.mode === "test") lines.push("🧪 Not connected to Firebase: scores only reach tabs on this computer");
    if (CFG.testing) lines.push("🧪 TESTING: emails to Jason are off" + (S.team ? ' <button id="sk-clear">🧹 Clear my scores tonight</button>' : ""));
    return lines.length ? '<div class="sk-testbar">' + lines.join("<br>") + "</div>" : "";
  }
  function header() {
    var logo = CFG.logo ? '<img src="' + esc(CFG.logo) + '" alt="">' : "";
    return testBar() + (online ? "" : '<div class="sk-offline">📡 No connection. Scores will send when you’re back online.</div>') +
      '<div class="sk-head">' + logo + '<div class="sk-title">Skee-Ball Live</div></div>' +
      '<div class="sk-sub">Season ' + esc(CFG.season) + " · scores go to the TV as you play</div>";
  }
  function wireHeader() {
    var c = root.querySelector("#sk-clear");
    if (c) c.onclick = function () {
      if (!confirm("Clear tonight’s scores for " + plain(S.team) + " (both tabs)? Player names stay.")) return;
      clearTimeout(saveTimer); dirty = false; clearing = true;
      L.clearNight(S.night, [S.team]).then(function () {
        clearing = false;
        S.games = S.roster.map(function () { return ["", "", ""]; });
        S.oppGames = S.oppRoster.map(function () { return ["", "", ""]; });
        S.status = "live"; S.vibe = {}; S.card = null; S.tab = "us";
        showPlay(); toast("Cleared 🧹");
      });
    };
  }
  // New night: shuffle the lineup, and keep the team's "last" player (if any) at the end
  function lineup(names, shuffle) {
    var t = TEAMS[S.team] || {}, last = (t.last || "").toLowerCase();
    var rest = names.filter(function (n) { return n.toLowerCase() !== last; });
    var end = names.filter(function (n) { return last && n.toLowerCase() === last; });
    if (shuffle) for (var i = rest.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)); var x = rest[i]; rest[i] = rest[j]; rest[j] = x; }
    return rest.concat(end);
  }
  function setMe(slug) { root.style.setProperty("--me", slug ? color(slug) : "#FF6A13"); }
  function locked() { return S.status === "final"; }

  /* ---------- screens ---------- */
  function showTeams() {
    setMe(null);
    root.innerHTML = header() + '<h3 style="text-align:center;margin-bottom:10px">Which team are you?</h3><div class="sk-teams">' +
      CFG.teams.map(function (t) { return '<button class="sk-team" style="--c:' + esc(t.color) + '" data-team="' + esc(t.slug) + '">' + esc(label(t.slug)) + "</button>"; }).join("") + "</div>";
    wireHeader();
    root.querySelectorAll("[data-team]").forEach(function (b) { b.onclick = function () { pickTeam(b.dataset.team); }; });
  }

  function pickTeam(slug) {
    S = blank(); S.team = slug; store(TEAM_KEY, slug); setMe(slug);
    root.innerHTML = header() + '<p class="sk-hint">Loading ' + esc(plain(slug)) + "…</p>";
    var first = true;
    if (unwatch) unwatch();
    unwatch = L.watchNight(S.night, function (cards) {
      var mine = cards[S.team] || null;
      S.cards = cards;
      S.oppCard = S.opp && cards[S.opp] && cards[S.opp].opp === S.team ? cards[S.opp] : null;
      if (first) {
        first = false; S.card = mine;
        if (mine) {
          S.opp = mine.opp; S.status = mine.status; S.vibe = mine.vibe || {};
          S.roster = mine.players.map(function (p) { return p.name; });
          S.games = mine.players.map(function (p) { return p.games.map(function (v) { return v == null ? "" : String(v); }); });
          S.oppRoster = mine.oppPlayers.map(function (p) { return p.name; });
          S.oppGames = mine.oppPlayers.map(function (p) { return p.games.map(function (v) { return v == null ? "" : String(v); }); });
          S.oppCard = S.opp && cards[S.opp] && cards[S.opp].opp === S.team ? cards[S.opp] : null;
          if (S.opp && !S.oppRoster.length) loadOpp(cards);
          showPlay();
        } else {
          L.getRoster(S.team).then(function (r) {
            var t = TEAMS[S.team] || {};
            S.roster = lineup(r.length ? r : (t.players || []), true);
            showRoster(true);
          });
        }
        return;
      }
      // Our scores were cleared (🧹 on another page): start fresh, don't re-save old data
      if (!mine && S.card && !clearing) { clearTimeout(saveTimer); dirty = false; pickTeam(S.team); toast("Tonight’s scores were cleared 🧹"); return; }
      // Someone on another phone finalized or reopened our card
      if (mine && mine.status !== S.status && !dirty) { S.status = mine.status; S.vibe = mine.vibe || {}; S.card = mine; showPlay(); return; }
      if (S.oppCard && !S.oppRoster.some(Boolean)) { setOppNames(S.oppCard.players.map(function (p) { return p.name; })); drawPlayers(); }
      drawBoard(); drawFlags();
    });
  }

  function showRoster(first) {
    setMe(S.team);
    var names = S.roster.length ? S.roster.slice() : ["", "", "", ""];
    function draw(err) {
      root.innerHTML = header() + '<div class="sk-teamname">' + esc(label(S.team)) + '</div>' +
        '<div class="sk-card"><h3 style="text-align:center;margin-bottom:4px">Who’s playing tonight?</h3>' +
        '<p class="sk-hint">' + (first && S.roster.length ? "Last time’s names are filled in. Change anyone who’s swapped out." : "Everyone’s name is required before scoring starts.") + "</p>" +
        names.map(function (n, i) {
          return '<div class="sk-namerow"><input class="sk-input" data-i="' + i + '" value="' + esc(n) + '" placeholder="Player ' + (i + 1) + ' name" maxlength="30">' +
            '<button class="sk-x" data-del="' + i + '" aria-label="Remove">✕</button></div>';
        }).join("") +
        '<button class="sk-btn sk-ghost" id="sk-add" style="margin-bottom:10px">+ Add player</button>' +
        '<div class="sk-err">' + esc(err || "") + '</div>' +
        '<button class="sk-btn sk-primary" id="sk-ok">✅ These are tonight’s players</button></div>' +
        '<p style="text-align:center"><button class="sk-link" id="sk-out">Switch team</button></p>';
      wireHeader();
      root.querySelectorAll("[data-i]").forEach(function (inp) { inp.oninput = function () { names[+inp.dataset.i] = inp.value; }; });
      root.querySelectorAll("[data-del]").forEach(function (b) { b.onclick = function () { if (names.length > 1) { names.splice(+b.dataset.del, 1); draw(); } }; });
      root.querySelector("#sk-add").onclick = function () { if (names.length < 8) { names.push(""); draw(); } };
      root.querySelector("#sk-out").onclick = logout;
      root.querySelector("#sk-ok").onclick = function () {
        var clean = names.map(function (n) { return n.trim(); });
        if (clean.some(function (n) { return !n; })) { draw("Fill in every name, or remove the empty boxes."); return; }
        var lower = clean.map(function (n) { return n.toLowerCase(); });
        if (lower.some(function (n, i) { return lower.indexOf(n) !== i; })) { draw("Two players have the same name. Add a last initial."); return; }
        var old = {}; S.roster.forEach(function (n, i) { old[n] = S.games[i]; });
        clean = lineup(clean, false);
        S.roster = clean;
        S.games = clean.map(function (n) { return old[n] || ["", "", ""]; });
        L.saveRoster(S.team, clean).catch(function () {});
        if (S.opp && !locked()) queueSave(0);
        showPlay();
      };
    }
    draw();
  }

  function showPlay() {
    setMe(S.team);
    var opts = '<option value="">Pick tonight’s opponent…</option>' + CFG.teams.filter(function (t) { return t.slug !== S.team; })
      .map(function (t) { return '<option value="' + esc(t.slug) + '"' + (S.opp === t.slug ? " selected" : "") + ">" + esc(label(t.slug)) + "</option>"; }).join("");
    root.innerHTML = header() +
      '<div class="sk-teamname">' + esc(label(S.team)) + '</div>' +
      '<div class="sk-hint"><button class="sk-link" id="sk-names">✏️ tap here to swap/update players</button></div>' +
      '<div class="sk-card" style="padding:10px;display:flex;gap:8px;align-items:center"><b class="sk-muted">VS</b><select class="sk-select" id="sk-opp"' + (locked() ? " disabled" : "") + ">" + opts + "</select></div>" +
      '<div class="sk-board"><div class="sk-score" id="sk-me"></div><div class="sk-score" id="sk-them"></div></div>' +
      '<div class="sk-pill" id="sk-pill"></div>' +
      '<div id="sk-warn"></div>' +
      '<div class="sk-tabs" id="sk-tabs"></div>' +
      '<div id="sk-players"></div>' +
      (locked() ? doneBlock() : '<button class="sk-btn sk-primary" id="sk-final" style="margin-top:6px">🏁 Final &amp; send to Jason</button>') +
      '<p style="text-align:center;margin-top:12px"><button class="sk-link" id="sk-out">Switch team</button></p>';
    wireHeader();
    root.querySelector("#sk-out").onclick = logout;
    root.querySelector("#sk-names").onclick = function () { if (locked()) { toast("Reopen your scores first"); return; } showRoster(false); };
    root.querySelector("#sk-opp").onchange = function () {
      S.opp = this.value; S.oppRoster = []; S.oppGames = [];
      S.oppCard = S.opp && S.cards[S.opp] && S.cards[S.opp].opp === S.team ? S.cards[S.opp] : null;
      if (S.opp) loadOpp(S.cards);
      drawBoard(); drawTabs(); drawPlayers(); if (S.opp) queueSave(0);
    };
    if (!locked()) root.querySelector("#sk-final").onclick = confirmFinal;
    else wireDone();
    drawBoard(); drawTabs(); drawPlayers(); setPill(locked() ? "sent" : S.card ? "ok" : "idle");
  }

  function drawBoard() {
    var a = myTotal(), b = oppTotal();
    var me = root.querySelector("#sk-me"), th = root.querySelector("#sk-them");
    if (!me) return;
    me.style.setProperty("--c", color(S.team));
    th.style.setProperty("--c", color(S.opp));
    me.className = "sk-score" + (a > b ? " lead" : "");
    th.className = "sk-score" + (b > a ? " lead" : "");
    me.innerHTML = '<div class="nm">' + esc(plain(S.team)) + '</div><div class="tot">' + a + '</div><div class="st">' + (a > b ? "LEADING" : "&nbsp;") + "</div>";
    th.innerHTML = '<div class="nm">' + esc(S.opp ? plain(S.opp) : "Opponent") + '</div><div class="tot">' + b + '</div><div class="st">' +
      (!S.opp ? "pick opponent" : b > a ? "LEADING" : S.oppCard ? "live from their phone" : "scored on your phone") + "</div>";
  }

  function drawTabs() {
    var box = root.querySelector("#sk-tabs"); if (!box) return;
    if (!S.opp) { box.innerHTML = ""; S.tab = "us"; return; }
    box.innerHTML = [["us", S.team, myTotal()], ["them", S.opp, oppTotal()]].map(function (x) {
      return '<button data-tab="' + x[0] + '" class="' + (S.tab === x[0] ? "on" : "") + '" style="--c:' + color(x[1]) + '"><span class="t">' + x[2] + "</span>" + esc(plain(x[1])) + "</button>";
    }).join("");
    box.querySelectorAll("[data-tab]").forEach(function (b) { b.onclick = function () { S.tab = b.dataset.tab; drawTabs(); drawPlayers(); }; });
  }
  function drawFlags() {
    var mm = mismatches(), warn = root.querySelector("#sk-warn");
    if (warn) warn.innerHTML = mm.n ? '<div class="sk-warn">⚠️ ' + mm.n + " score" + (mm.n > 1 ? "s don’t" : " doesn’t") + " match what " + esc(plain(S.opp)) + " entered. Talk it over before the next roll! 🍻</div>" : "";
    var map = S.tab === "them" ? mm.them : mm.us;
    root.querySelectorAll("#sk-players [data-p]").forEach(function (card) {
      var i = card.dataset.p;
      card.querySelectorAll("input[data-g]").forEach(function (inp) {
        var k = i + "|" + inp.dataset.g, other = map[k], note = inp.parentNode.querySelector(".sk-other");
        inp.classList.toggle("sk-mm", other != null);
        if (note) note.textContent = other != null ? "their phone: " + other : "";
      });
    });
    var tabs = root.querySelectorAll("#sk-tabs [data-tab] .t");
    if (tabs.length === 2) { tabs[0].textContent = myTotal(); tabs[1].textContent = oppTotal(); }
  }

  function drawPlayers() {
    var box = root.querySelector("#sk-players"); if (!box) return;
    var dis = locked() || !S.opp, them = S.tab === "them" && S.opp;
    var names = them ? S.oppRoster : S.roster, games = them ? S.oppGames : S.games;
    var note = them ? '<p class="sk-note">' + (S.oppCard ? "📱 " + esc(plain(S.opp)) + " is scoring on their phone too. The TV uses their numbers; yours are the double-check." : "Type their names and scores here and they go to the TV. Names are remembered for next time; tap a name to change it.") + "</p>" : "";
    box.innerHTML = (!S.opp && !locked() ? '<p class="sk-hint" style="font-weight:700;color:var(--ink)">☝️ Pick your opponent to start scoring</p>' : "") + note +
      names.map(function (n, i) {
        var g = games[i] || ["", "", ""], b = best(g), top = -1;
        if (g.some(function (v) { return v !== ""; })) top = g.findIndex(function (v) { return v !== "" && Number(v) === b; });
        var nm = them ? '<input data-name="' + i + '" value="' + esc(n) + '" placeholder="Player ' + (i + 1) + ' name" maxlength="30"' + (dis ? " disabled" : "") + ">" +
          (!dis && names.length > 1 ? '<button class="sk-x sk-delopp" data-delopp="' + i + '" aria-label="Remove player">✕</button>' : "") : esc(n);
        return '<div class="sk-card sk-player" data-p="' + i + '" style="--c:' + color(them ? S.opp : S.team) + ";--me:" + color(them ? S.opp : S.team) + '"><div class="top"><div class="pn">' + nm + '</div><div class="best"><span>' + b + "</span><small>BEST</small></div></div>" +
          '<div class="sk-games">' + [0, 1, 2].map(function (j) {
            return '<div><label>Game ' + (j + 1) + '</label><input type="number" inputmode="numeric" pattern="[0-9]*" min="0" step="10" data-g="' + j + '" value="' + esc(g[j]) + '" class="' + (j === top ? "topg" : "") + '" placeholder="–"' + (dis ? " disabled" : "") + '><small class="sk-other"></small></div>';
          }).join("") + "</div></div>";
      }).join("") +
      (them && !dis ? '<button class="sk-btn sk-ghost" id="sk-addopp">+ Add their player</button>' : "");
    box.querySelectorAll("input[data-name]").forEach(function (inp) {
      inp.oninput = function () { S.oppRoster[+inp.dataset.name] = inp.value; queueSave(1200); };
    });
    box.querySelectorAll("[data-delopp]").forEach(function (b) {
      b.onclick = function () {
        var i = +b.dataset.delopp, who = S.oppRoster[i] || "this player";
        if (S.oppGames[i] && S.oppGames[i].some(function (v) { return v !== ""; }) && !confirm("Remove " + who + " and their scores?")) return;
        S.oppRoster.splice(i, 1); S.oppGames.splice(i, 1); drawPlayers(); queueSave(0);
      };
    });
    var add = box.querySelector("#sk-addopp");
    if (add) add.onclick = function () { if (S.oppRoster.length < 8) { S.oppRoster.push(""); S.oppGames.push(["", "", ""]); drawPlayers(); } };
    box.querySelectorAll("input[data-g]").forEach(function (inp) {
      inp.oninput = function () {
        var card = inp.closest("[data-p]"), i = +card.dataset.p, j = +inp.dataset.g;
        var v = inp.value.replace(/[^0-9]/g, ""); if (v.length > 3) v = v.slice(0, 3);
        if (v !== inp.value) inp.value = v;
        var list = S.tab === "them" ? S.oppGames : S.games;
        list[i][j] = v;
        var b = best(list[i]); card.querySelector(".best span").textContent = b;
        var top = list[i].some(function (x) { return x !== ""; }) ? list[i].findIndex(function (x) { return x !== "" && Number(x) === b; }) : -1;
        card.querySelectorAll("input[data-g]").forEach(function (x, k) { x.classList.toggle("topg", k === top); });
        drawBoard(); drawFlags(); queueSave(1200);
      };
    });
    drawFlags();
  }

  function setPill(state, msg) {
    var p = root.querySelector("#sk-pill"); if (!p) return;
    var m = {
      idle: ["busy", "Scores go to the TV as you type"],
      busy: ["busy", "Sending…"],
      ok: ["ok", "✓ Live on the TV"],
      bad: ["bad", "⚠️ " + (msg || "Not sent yet. Retrying…")],
      sent: ["ok", "🏁 Final. Don’t forget to email Jason!"]
    }[state];
    p.className = "sk-pill " + m[0]; p.textContent = m[1];
  }

  /* ---------- saving ---------- */
  function payload() {
    return {
      opp: S.opp, status: S.status, vibe: S.vibe,
      players: S.roster.map(function (n, i) { return { name: n, games: S.games[i] || [] }; }),
      oppPlayers: S.oppRoster.map(function (n, i) { return { name: (n || "").trim() || "Player " + (i + 1), games: S.oppGames[i] || [] }; })
    };
  }
  function queueSave(delay) {
    if (!S.opp || locked()) return;
    dirty = true; clearTimeout(saveTimer); saveTimer = setTimeout(save, delay);
  }
  // Remember the other team's names as their lineup for next time (only filled-in names)
  var lastOppRoster = "";
  function saveOppRoster() {
    if (!S.opp || S.oppCard) return;   // if they score on their own phone, their phone keeps their lineup
    var names = S.oppRoster.map(function (n) { return (n || "").trim(); }).filter(Boolean);
    var key = S.opp + ":" + JSON.stringify(names);
    if (!names.length || key === lastOppRoster) return;
    lastOppRoster = key;
    L.saveRoster(S.opp, names).catch(function () { lastOppRoster = ""; });
  }
  function save() {
    clearTimeout(saveTimer);
    dirty = false; setPill("busy");
    var done = false;
    var slow = setTimeout(function () { if (!done) setPill("bad", "Still sending… check your signal"); }, 6000);
    return L.saveCard(S.night, S.team, payload()).then(function () {
      done = true; clearTimeout(slow); S.card = S.card || { team: S.team };
      if (!dirty) setPill(locked() ? "sent" : "ok");
      saveOppRoster();
    }).catch(function () {
      done = true; clearTimeout(slow); dirty = true; setPill("bad");
      saveTimer = setTimeout(save, 5000);
    });
  }

  /* ---------- final ---------- */
  function confirmFinal() {
    if (!S.opp) { toast("Pick your opponent first ☝️"); return; }
    if (!S.games.some(function (g) { return g.some(function (v) { return v !== ""; }); })) { toast("No scores entered yet"); return; }
    S.tab = "us";
    var vibe = { fun: "", drunk: "" };
    var a = myTotal(), b = oppTotal();
    var rows = S.roster.map(function (n, i) { return '<div class="r"><span>' + esc(n) + "</span><b>" + best(S.games[i]) + "</b></div>"; }).join("");
    var tl = themList().filter(function (p) { return p.games.some(function (g) { return g != null; }); });
    var orows = tl.length ? tl.map(function (p) { return '<div class="r"><span>' + esc(p.name) + "</span><b>" + p.best + "</b></div>"; }).join("") : '<div class="r sk-muted">No scores for them yet</div>';
    var mm = mismatches();
    function vrow(k, q, list) { return '<div class="sk-vibe" data-k="' + k + '"><div class="q">' + q + '</div><div class="opts">' + list.map(function (x) { return '<button data-v="' + esc(x[0] + " " + x[1]) + '"><span>' + x[0] + "</span>" + esc(x[1]) + "</button>"; }).join("") + "</div></div>"; }
    var m = modal('<h3>🍻 Are you sure?</h3><p class="sk-muted" style="margin:0 0 6px">Double-check before it goes to Jason.</p>' +
      vrow("fun", "How much fun did you have?", VFUN) + vrow("drunk", "How drunk are you? 😜", VDRUNK) +
      '<div class="sk-finals"><div style="--c:' + color(S.team) + '"><div class="t">' + esc(plain(S.team)) + '</div><div class="v">' + a + '</div></div>' +
      '<div style="--c:' + color(S.opp) + '"><div class="t">' + esc(plain(S.opp)) + '</div><div class="v">' + b + "</div></div></div>" +
      '<div class="sk-list"><div class="h">' + esc(plain(S.team)) + " best games</div>" + rows + '<div class="h">' + esc(plain(S.opp)) + " best games" + (S.oppCard ? " (their phone)" : "") + "</div>" + orows + "</div>" +
      (mm.n ? '<div class="sk-warn">⚠️ ' + mm.n + " score" + (mm.n > 1 ? "s still don’t" : " still doesn’t") + " match their phone. Sort it out first?</div>" : "") +
      '<div class="sk-row" style="margin-top:12px"><button class="sk-btn sk-ghost" id="sk-back">✋ Wait, go back</button><button class="sk-btn sk-primary" id="sk-yes">✅ Yes, it’s final</button></div>');
    m.querySelectorAll(".sk-vibe button").forEach(function (btn) {
      btn.onclick = function () { var k = btn.closest(".sk-vibe").dataset.k; btn.parentNode.querySelectorAll("button").forEach(function (x) { x.classList.toggle("on", x === btn); }); vibe[k] = btn.dataset.v; };
    });
    m.querySelector("#sk-back").onclick = function () { m.remove(); };
    m.querySelector("#sk-yes").onclick = function () {
      var btn = this; btn.disabled = true; btn.textContent = "Saving…";
      S.status = "final"; S.vibe = vibe;
      L.saveCard(S.night, S.team, payload()).then(function () {
        m.remove(); showPlay(); toast("Final! 🎉 Now email Jason");
      }).catch(function () { S.status = "live"; btn.disabled = false; btn.textContent = "✅ Yes, it’s final"; toast("Couldn’t save. Check your signal and try again."); });
    };
  }

  function resultsText() {
    var a = myTotal(), b = oppTotal(), me = plain(S.team), them = plain(S.opp);
    var d = new Date().toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric", year: "numeric" });
    var lines = S.roster.map(function (n, i) { return "  " + n + ": " + best(S.games[i]) + "  (games " + S.games[i].map(function (v) { return v === "" ? "-" : v; }).join(" / ") + ")"; }).join("\n");
    var v = S.vibe || {};
    var tlines = themList().map(function (p) { return "  " + p.name + ": " + p.best + "  (games " + p.games.map(function (v) { return v == null ? "-" : v; }).join(" / ") + ")"; }).join("\n");
    return CFG.leagueName + " · Season " + CFG.season + "\n" + d + "\n\n" + me + ": " + a + "\n" + them + ": " + b + "\n\n" + me + " best games:\n" + lines + "\n\n" + them + " best games" + (S.oppCard ? " (from their phone)" : "") + ":\n" + tlines +
      (v.fun || v.drunk ? "\n\nVibe check 🍻\n  Fun level: " + (v.fun || "-") + "\n  Drunk level: " + (v.drunk || "-") : "") +
      "\n\nSent from Skee-Ball Live.";
  }

  function doneBlock() {
    return '<div class="sk-card sk-done"><div class="big">🎉</div><h3>Final!</h3>' +
      '<p class="sk-muted">Your scores are locked in on the TV. Last step: send them to Jason.</p>' +
      '<a class="sk-btn sk-primary" id="sk-mail" href="#" style="margin-top:8px">📧 Email Jason</a>' +
      '<button class="sk-btn sk-ghost" id="sk-copy" style="margin-top:8px">📋 Copy results</button>' +
      '<p class="sk-muted" style="font-size:.8rem;margin:8px 0 0">Send to: <b style="color:var(--ink)">' + esc(CFG.email) + "</b></p>" +
      '<p style="margin:10px 0 0"><button class="sk-link" id="sk-reopen">Oops, need to fix a score</button></p></div>';
  }
  function wireDone() {
    var mail = root.querySelector("#sk-mail");
    if (CFG.testing) {
      mail.textContent = "📧 Preview email (testing: not sent)";
      mail.onclick = function (e) {
        e.preventDefault();
        var subject = "Skee-Ball S" + CFG.season + " result: " + plain(S.team) + " " + myTotal() + " vs " + plain(S.opp) + " " + oppTotal();
        var m = modal('<h3>📧 Email preview</h3><p class="sk-muted" style="margin:0 0 8px">Testing mode is on, so nothing was sent. On league night this goes to <b style="color:var(--ink)">' + esc(CFG.email) + "</b>.</p>" +
          '<div class="sk-list"><div class="h">Subject</div><div class="r">' + esc(subject) + '</div><div class="h">Message</div><pre style="white-space:pre-wrap;margin:6px 0;font:inherit;font-size:.85rem">' + esc(resultsText()) + "</pre></div>" +
          '<button class="sk-btn sk-primary" id="sk-pclose" style="margin-top:10px">Got it</button>');
        m.querySelector("#sk-pclose").onclick = function () { m.remove(); };
      };
    }
    var subject = "Skee-Ball S" + CFG.season + " result: " + plain(S.team) + " " + myTotal() + " vs " + plain(S.opp) + " " + oppTotal();
    if (!CFG.testing) mail.href = "mailto:" + CFG.email + "?" + (CFG.bcc ? "bcc=" + encodeURIComponent(CFG.bcc) + "&" : "") + "subject=" + encodeURIComponent(subject) + "&body=" + encodeURIComponent(resultsText());
    root.querySelector("#sk-copy").onclick = function () {
      var txt = resultsText(), btn = this;
      (navigator.clipboard ? navigator.clipboard.writeText(txt) : Promise.reject()).then(function () { toast("Copied 📋"); })
        .catch(function () { var ta = document.createElement("textarea"); ta.className = "sk-copy"; ta.value = txt; btn.after(ta); ta.select(); toast("Press and hold to copy"); });
    };
    root.querySelector("#sk-reopen").onclick = function () {
      if (!confirm("Reopen your scores to fix something? The TV will show you as LIVE again until you hit Final.")) return;
      S.status = "live"; L.saveCard(S.night, S.team, payload()); showPlay();
    };
  }

  function modal(html) {
    var m = document.createElement("div"); m.className = "sk-modal skeeball"; m.style.cssText = "background:rgba(8,4,20,.8);border-radius:0;max-width:none;padding:14px;min-height:0";
    m.style.setProperty("--me", color(S.team));
    m.innerHTML = '<div class="sk-box">' + html + "</div>";
    m.addEventListener("click", function (e) { if (e.target === m) m.remove(); });
    document.body.appendChild(m); return m;
  }

  function logout() {
    if (dirty) save();
    if (unwatch) { unwatch(); unwatch = null; }
    store(TEAM_KEY, null); S = blank(); showTeams();
  }

  /* ---------- start ---------- */
  L.onConnection(function (on) {
    if (on === online) return; online = on;
    var bar = root.querySelector(".sk-offline");
    if (!on && !bar) { var d = document.createElement("div"); d.className = "sk-offline"; d.textContent = "📡 No connection. Scores will send when you’re back online."; root.prepend(d); }
    if (on && bar) bar.remove();
  });
  var saved = store(TEAM_KEY);
  if (saved && TEAMS[saved]) pickTeam(saved); else showTeams();
  window.addEventListener("beforeunload", function () { if (dirty) save(); });
  // Midnight-safe: if the phone stays open into a new league night, reload fresh
  setInterval(function () { if (S.night !== L.tonight() && !dirty) location.reload(); }, 60000);
})();

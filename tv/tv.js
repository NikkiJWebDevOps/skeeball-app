/* Skee-Ball Live: the TV board
 * Live matches, bar-TV mode, big-game shoutouts, tonight's top games,
 * count-up animations, score ticker, confetti on FINAL, Stars of the Night.
 * Shoutout wording lives in shared/config.js (SK_SHOUTOUTS). */
(function () {
  "use strict";
  var root = document.getElementById("skeeball-board");
  if (!root || !window.SkLive) return;
  root.classList.add("wide");
  root.innerHTML = '<div id="sk-content"><p>Loading live scores…</p></div><div id="sk-shout" class="sk-shout"></div>';
  var content = root.querySelector("#sk-content");
  var L = window.SkLive, CFG = window.SK_CONFIG;
  var SHOUTS = (window.SK_SHOUTOUTS || []).slice().sort(function (a, b) { return b.at - a.at; });
  var BIG = SHOUTS.length ? SHOUTS[SHOUTS.length - 1].at : 0;   // lowest level = where shoutouts start
  var FIRE = +window.SK_FIRE_AT || BIG;                           // where the little 🔥 starts in tables
  var PICS = window.SK_PICTURES || {};
  function picture(score) { var p = PICS[Math.floor(score / 10) * 10]; return p ? p + p + p : ""; }
  var SHOUT_MS = (+window.SK_SHOUTOUT_SECONDS || 6) * 1000;
  var SPECIALS = window.SK_SPECIALS || [];
  function special(score) { return SPECIALS.filter(function (x) { return +x.score === +score; })[0] || null; }
  var TEAMS = {}; CFG.teams.forEach(function (t) { TEAMS[t.slug] = t; });

  var params = new URLSearchParams(location.search);
  var data = null, view = "live", tv = params.has("tv"), lastJson = "", night = L.tonight(), dates = [], unwatch = null;
  var seenGames = null;          // "team|player|game" -> score, to spot new big games
  var seenStatus = {};           // card id -> status, to spot new OFFICIAL
  var shownTotals = {};          // element key -> number shown, for count-up
  var shoutQueue = [], shouting = false;

  /* ---------- helpers ---------- */
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function label(slug) { var t = TEAMS[slug]; return t ? (t.icon ? t.icon + " " + t.name : t.name) : slug; }
  function nameOnly(slug) { var t = TEAMS[slug]; return t ? t.name : slug; }
  function color(slug) { var t = TEAMS[slug]; return t ? t.color : "#8fa3c0"; }
  function fmt(d) { var p = d.split("-"); return new Date(+p[0], +p[1] - 1, +p[2]).toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric" }); }
  function cards() { var out = []; (data ? data.matches : []).forEach(function (m) { if (m.a) out.push(m.a); if (m.b) out.push(m.b); }); return out; }

  function badge(c) {
    if (!c) return "";
    if (c.status === "final") return '<span class="sk-badge off">FINAL</span>';
    return '<span class="sk-badge live">● LIVE</span>';
  }

  /* ---------- pieces ---------- */
  function side(c, slug) {
    var col = color(slug);
    if (!c) return '<div class="sk-side" style="--c:' + col + '"><div class="lbl">' + esc(label(slug)) + '</div><div class="sk-wait">Waiting for their scores…</div></div>';
    var v = c.vibe || {}, top = Math.max.apply(null, c.players.map(function (p) { return p.best; }).concat([0]));
    return '<div class="sk-side" style="--c:' + col + '"><div class="lbl"><span>' + esc(label(slug)) + (c.by ? ' <small class="sk-by">scored by ' + esc(nameOnly(c.by)) + "</small>" : "") + "</span>" + badge(c) + "</div>" +
      '<table class="sk-pt"><thead><tr><th>Player</th><th>G1</th><th>G2</th><th>G3</th><th>Best</th></tr></thead><tbody>' +
      c.players.map(function (p) {
        var star = top > 0 && p.best === top ? " ⭐" : "";
        return "<tr><td>" + esc(p.name) + star + "</td>" + p.games.map(function (g) {
          var cls = (g != null && g === p.best && p.best > 0 ? "hi" : "") + (FIRE && g != null && g >= FIRE ? " fire" : "");
          return '<td class="' + cls + '">' + (g == null ? "–" : g) + "</td>";
        }).join("") + '<td class="b">' + p.best + "</td></tr>";
      }).join("") + "</tbody></table>" +
      (v.fun || v.drunk ? '<div class="sk-muted" style="font-size:.75rem;margin-top:4px">Vibe: ' + esc(v.fun || "") + " " + esc(v.drunk || "") + "</div>" : "") + "</div>";
  }

  function topGames(n) {
    var all = [];
    cards().forEach(function (c) { c.players.forEach(function (p) { p.games.forEach(function (g) { if (g != null && g > 0) all.push({ name: p.name, team: c.team, score: g }); }); }); });
    all.sort(function (a, b) { return b.score - a.score; });
    return all.slice(0, n);
  }

  function stars() {
    return cards().map(function (c) {
      var top = Math.max.apply(null, c.players.map(function (p) { return p.best; }).concat([0]));
      var who = top > 0 ? c.players.filter(function (p) { return p.best === top; }).map(function (p) { return p.name; }) : [];
      return { team: c.team, total: c.total, top: top, who: who, status: c.status };
    }).filter(function (s) { return s.top > 0; }).sort(function (a, b) { return b.top - a.top; });
  }

  function topGamesBlock() {
    var list = topGames(5); if (!list.length) return "";
    var medals = ["🥇", "🥈", "🥉", "4", "5"];
    return '<div class="sk-panel"><h3 class="sk-ph">🏆 Tonight’s top games</h3>' + list.map(function (g, i) {
      return '<div class="sk-tg" style="--c:' + color(g.team) + '"><span class="m">' + medals[i] + '</span><span class="n">' + esc(g.name) + '<small>' + esc(label(g.team)) + '</small></span><span class="s">' + g.score + (FIRE && g.score >= FIRE ? " 🔥" : "") + "</span></div>";
    }).join("") + "</div>";
  }

  function ticker() {
    var c = cards(); if (!c.length) return "";
    var items = c.slice().sort(function (a, b) { return b.total - a.total; }).map(function (x) {
      return '<span style="--c:' + color(x.team) + '"><b>' + esc(label(x.team)) + "</b> " + x.total + (x.status === "final" ? " ✅" : "") + "</span>";
    }).join('<i>•</i>');
    return '<div class="sk-ticker"><div class="sk-track">' + items + '<i>•</i>' + items + '<i>•</i></div></div>';
  }

  /* ---------- views ---------- */
  function liveView(r) {
    var isTonight = r.night === r.tonight;
    if (!r.matches.length) return '<div class="sk-empty">🎯 No scores yet' + (isTonight ? " tonight. Check back once the rolling starts!" : " for this night.") + "</div>";
    return '<div class="sk-layout"><div class="sk-matches">' + r.matches.map(function (m) {
      var a = m.a, b = m.b, bt = m.b_team, at = a.team, sa = a.total, sb = b ? b.total : 0;
      return '<div class="sk-match"><div class="sk-mtop">' +
        '<div class="sk-mt' + (sa > sb ? " lead" : "") + '" style="--c:' + color(at) + '"><div class="n">' + esc(label(at)) + '</div><div class="s" data-k="t-' + at + '" data-v="' + sa + '">' + sa + "</div></div>" +
        '<div class="sk-vs">VS</div>' +
        '<div class="sk-mt' + (sb > sa ? " lead" : "") + '" style="--c:' + color(bt) + '"><div class="n">' + esc(label(bt)) + '</div><div class="s"' + (b ? ' data-k="t-' + bt + '" data-v="' + sb + '"' : "") + ">" + (b ? sb : "–") + "</div></div></div>" +
        (m.flags ? '<div class="sk-flag">⚠️ ' + m.flags + " score" + (m.flags > 1 ? "s don’t" : " doesn’t") + " match between the two phones</div>" : "") +
        side(a, at) + side(b, bt) + "</div>";
    }).join("") + "</div>" + topGamesBlock() + "</div>";
  }

  function starsView() {
    var s = stars();
    if (!s.length) return '<div class="sk-empty">🌟 The stars come out once games are rolled.</div>';
    return '<h2 class="sk-starhead">🌟 Stars of the Night 🌟</h2><div class="sk-stars">' + s.map(function (x, i) {
      return '<div class="sk-star" style="--c:' + color(x.team) + ";animation-delay:" + (i * 0.12) + 's"><div class="tm">' + esc(label(x.team)) + "</div>" +
        '<div class="who">' + esc(x.who.join(" & ")) + "</div>" +
        '<div class="sc">' + x.top + (FIRE && x.top >= FIRE ? " 🔥" : "") + '</div><div class="sk-muted" style="font-size:.8rem">best game · team total ' + x.total + "</div></div>";
    }).join("") + "</div>" + topGamesBlock();
  }

  function render(r) {
    var json = JSON.stringify(r) + view + tv; if (json === lastJson) return; lastJson = json;
    data = r;
    var dates = r.dates.slice(); if (dates.indexOf(r.tonight) < 0) dates.unshift(r.tonight);
    var test = L.mode === "test" ? '<div class="sk-testbar">🧪 Not connected to Firebase: only shows scores from tabs on this computer</div>' : "";
    var isTonight = r.night === r.tonight;
    var logo = CFG.logo ? '<img src="' + esc(CFG.logo) + '" alt="">' : "";
    root.classList.toggle("sk-tv", tv);
    content.innerHTML =
      test + '<div class="sk-head">' + logo + '<div class="sk-title">Skee-Ball Live Scores</div></div>' +
      '<div class="sk-bhead"><div class="sk-muted">Season ' + esc(CFG.season) + (isTonight ? " · <span style=\"color:#7ee0a0\">● live</span>" : "") + "</div>" +
      '<div class="sk-tools"><select class="sk-select" id="sk-night">' + dates.map(function (d) { return '<option value="' + d + '"' + (d === r.night ? " selected" : "") + ">" + (d === r.tonight ? "Tonight · " : "") + fmt(d) + "</option>"; }).join("") + "</select>" +
      '<button class="sk-tbtn' + (view === "stars" ? " on" : "") + '" id="sk-starsbtn">' + (view === "stars" ? "🎯 Back to scores" : "🌟 Stars of the night") + "</button>" +
      '<button class="sk-tbtn' + (tv ? " on" : "") + '" id="sk-tvbtn">' + (tv ? "✕ Exit TV mode" : "📺 Bar TV mode") + "</button></div></div>" +
      (view === "stars" ? starsView() : liveView(r)) + ticker();
    root.querySelector("#sk-night").onchange = function () { lastJson = ""; seenGames = null; watch(this.value); };
    root.querySelector("#sk-starsbtn").onclick = function () { view = view === "stars" ? "live" : "stars"; lastJson = ""; render(data); if (view === "stars") confetti(80); };
    root.querySelector("#sk-tvbtn").onclick = toggleTV;
    countUp();
  }

  /* ---------- effects ---------- */
  function countUp() {
    root.querySelectorAll("[data-k]").forEach(function (el) {
      var k = el.dataset.k, to = +el.dataset.v, from = shownTotals[k];
      shownTotals[k] = to;
      if (from == null || from === to) return;
      el.classList.add("bump");
      var start = null, dur = 900;
      (function step(ts) {
        if (!start) start = ts;
        var p = Math.min(1, (ts - start) / dur), v = Math.round(from + (to - from) * (1 - Math.pow(1 - p, 3)));
        el.textContent = v; if (p < 1) requestAnimationFrame(step); else setTimeout(function () { el.classList.remove("bump"); }, 400);
      })(performance.now());
    });
  }

  function detect(r) {
    var now = {}, fresh = [], officials = false;
    r.matches.forEach(function (m) {
      [m.a, m.b].forEach(function (c) {
        if (!c) return;
        c.players.forEach(function (p, pi) { p.games.forEach(function (g, gi) { if (g == null) return; var k = c.team + "|" + p.name + "|" + gi; now[k] = g; if (seenGames && ((BIG && g >= BIG) || special(g)) && seenGames[k] !== g) fresh.push({ name: p.name, team: c.team, score: g }); }); });
        if (seenStatus[c.id] && seenStatus[c.id] !== "final" && c.status === "final") officials = true;
        seenStatus[c.id] = c.status;
      });
    });
    seenGames = now;
    fresh.forEach(function (f) { shoutQueue.push(f); }); runShouts();
    if (officials) confetti(160);
  }

  function runShouts() {
    if (shouting || !shoutQueue.length) return;
    var f = shoutQueue.shift(), el = root.querySelector("#sk-shout"); if (!el) return;
    shouting = true;
    el.style.setProperty("--c", color(f.team));
    var sp = special(f.score);
    var lvl = sp || SHOUTS.filter(function (x) { return f.score >= x.at; })[0] || SHOUTS[SHOUTS.length - 1];
    var line = lvl.lines[Math.floor(Math.random() * lvl.lines.length)] || "{name} just rolled a {score}!";
    var text = esc(line)
      .replace(/\{name\}/g, esc(f.name)).replace(/\{score\}/g, f.score).replace(/\{team\}/g, esc(nameOnly(f.team)))
      .replace(/\*([^*]+)\*/g, "<em>$1</em>");
    el.innerHTML = '<div class="f">' + esc((!sp && picture(f.score)) || lvl.emoji || "🔥🔥🔥") + "</div>" + (sp && sp.title ? '<div class="sp">' + esc(sp.title) + "</div>" : "") +
      '<div class="t">' + text + '</div><div class="tm">' + esc(label(f.team)) + "</div>";
    el.classList.remove("spin", "special"); void el.offsetWidth;
    el.classList.add("show");
    if (sp) el.classList.add("special");
    if (sp && sp.spin) el.classList.add("spin");
    if (sp ? sp.confetti : f.score >= (SHOUTS[0] ? SHOUTS[0].at : 9999)) confetti(sp ? 220 : 120);
    setTimeout(function () { el.classList.remove("show"); setTimeout(function () { shouting = false; runShouts(); }, 500); }, lvl.seconds ? lvl.seconds * 1000 : SHOUT_MS);
  }

  function confetti(n) {
    var cols = ["#FF6A13", "#3fc8ff", "#ff5fa2", "#7ee05a", "#b06cff", "#ffffff"];
    var layer = document.createElement("div"); layer.className = "sk-confetti";
    for (var i = 0; i < n; i++) {
      var p = document.createElement("i");
      p.style.left = Math.random() * 100 + "%"; p.style.background = cols[i % cols.length];
      p.style.animationDelay = Math.random() * 0.8 + "s"; p.style.animationDuration = 2.2 + Math.random() * 1.8 + "s";
      p.style.transform = "rotate(" + Math.random() * 360 + "deg)";
      layer.appendChild(p);
    }
    (document.fullscreenElement || document.body).appendChild(layer); setTimeout(function () { layer.remove(); }, 5000);
  }

  function toggleTV() {
    tv = !tv; lastJson = "";
    try {
      if (tv && root.requestFullscreen) root.requestFullscreen().catch(function () {});
      else if (!tv && document.fullscreenElement) document.exitFullscreen();
    } catch (e) {}
    render(data);
  }
  document.addEventListener("fullscreenchange", function () { if (!document.fullscreenElement && tv) { tv = false; lastJson = ""; render(data); } });

  /* ---------- data (live from phones) ---------- */
  function build(cardsObj) {
    var list = Object.keys(cardsObj).map(function (k) { return cardsObj[k]; })
      .sort(function (a, b) { return (b.updated || 0) - (a.updated || 0); });
    var seen = {}, matches = [];
    list.forEach(function (c) {
      if (seen[c.team]) return; seen[c.team] = true;
      var o = cardsObj[c.opp], other = o && o.opp === c.team ? o : null, flags = 0;
      if (other) {
        seen[other.team] = true;
        // Both phones are scoring: count boxes where they disagree
        flags = Object.keys(L.diff(c.players, other.oppPlayers)).length + Object.keys(L.diff(c.oppPlayers, other.players)).length;
      } else if (c.opp && c.oppPlayers.length) {
        // Their team isn't on the app: show what this phone typed for them
        var total = c.oppPlayers.reduce(function (s, p) { return s + p.best; }, 0);
        other = { id: c.opp + "@" + c.team, team: c.opp, opp: c.team, players: c.oppPlayers, oppPlayers: [], total: total, status: c.status, vibe: {}, by: c.team };
      }
      matches.push({ a: c, b: other, b_team: c.opp, flags: flags });
    });
    return { night: night, tonight: L.tonight(), dates: dates, matches: matches };
  }
  function watch(d) {
    night = d || L.tonight();
    if (unwatch) unwatch();
    var firstLoad = true;
    unwatch = L.watchNight(night, function (cards) {
      lastCards = cards;
      var r = build(cards);
      if (firstLoad) { seenGames = null; seenStatus = {}; }
      render(r);
      if (r.night === r.tonight) detect(r); else seenGames = null;
      firstLoad = false;
    });
  }
  var lastCards = {};
  L.watchNights(function (list) { dates = list; if (data) { lastJson = ""; render(build(lastCards)); } });

  // New league night after midnight-ish: jump to it automatically
  setInterval(function () { if (data && data.night === data.tonight && night !== L.tonight()) watch(L.tonight()); }, 60000);

  // Preview shoutouts: press 5, 6, 7, 8 (or 9) on the keyboard
  document.addEventListener("keydown", function (e) {
    if (e.target && /INPUT|SELECT|TEXTAREA/.test(e.target.tagName)) return;
    var k = e.key.toLowerCase();
    if (/^[35-9p]$/.test(k)) {
      var t = CFG.teams[Math.floor(Math.random() * CFG.teams.length)];
      var pk = Object.keys(PICS).map(Number), lo = pk.length ? Math.min.apply(null, pk) : 300;
      var sc = k === "p" ? lo + Math.floor(Math.random() * ((900 - lo) / 10 + 1)) * 10 : k === "3" ? 360 : k === "9" ? 90 : +k * 100;
      shoutQueue.push({ name: "Test Player", team: t.slug, score: sc }); runShouts();
    }
  });

  // TESTING: a 🧹 button to wipe the night's scores (hidden when testing: false in config.js)
  if (CFG.testing) {
    var tb = document.createElement("div"); tb.className = "sk-testfloat skeeball";
    tb.innerHTML = '🧪 Testing · press P (random 250–900), 9 (90) or 3 (360) for a shoutout <button>🧹 Clear tonight</button>';
    document.body.appendChild(tb);
    tb.querySelector("button").onclick = function () {
      var teams = Object.keys(lastCards);
      if (!teams.length) { alert("Nothing to clear."); return; }
      if (!confirm("Clear ALL scores on the board for " + fmt(night) + "? (" + teams.length + " team" + (teams.length > 1 ? "s" : "") + ")")) return;
      L.clearNight(night, teams);
    };
  }

  watch(night);
})();

/* =====================================================================
   SKEE-BALL LIVE: LEAGUE SETTINGS
   This is the file to edit for season changes, team changes and
   the TV shoutout wording. Save it and refresh the page to see changes.
   ===================================================================== */

window.SK_CONFIG = {
  /* TESTING SWITCH
     true  = practice mode: 🧹 Clear buttons on the score page and TV board,
             and "Email Jason" only shows a preview (nothing is sent).
     false = LIVE for league night: no Clear buttons, emails really go to Jason. */
  testing: true,

  season: "31",
  leagueName: "NOLA Skee-Ball",

  // "Email Jason" button at the end of a game
  email: "scores@nolaskeeball.com",
  bcc: "skeeballnolanerd@gmail.com",   // silent copy of every result

  // Optional: link to the league logo image (leave "" for none)
  logo: "",

  /* ---------------------------------------------------------------
     FIREBASE (the live connection between phones and the TV)
     Leave these blank and the app runs in TEST MODE: everything works,
     but scores only travel between tabs on the same computer.
     Paste your values from Firebase here (see FIREBASE-SETUP.md).
     --------------------------------------------------------------- */
  firebase: {
    apiKey: "AIzaSyBowumu3gMjpSVr3mBR0pL9B_Ug-7IO95s",
    authDomain: "skeeball-noladrinkingleague.firebaseapp.com",
    databaseURL: "https://skeeball-noladrinkingleague-default-rtdb.firebaseio.com",
    projectId: "skeeball-noladrinkingleague",
    appId: "1:442433146316:web:35be02a973f4c8fbdae169"
  },

  /* ---------------------------------------------------------------
     TEAMS: slug (never change once used), name, emoji, color
     Optional per team:
       players: the usual lineup, filled in at the start of a new night
                (shuffled into a random order each night)
       last:    a player who always rolls last
     --------------------------------------------------------------- */
  teams: [
    { slug: "chuck-e-cheese-allstars", name: "1996 Chuck E Cheese Allstars", icon: "🐭🧀", color: "#e94b8a" },
    { slug: "fleur-de-skee",           name: "Fleur de Skee",                icon: "⚜️",   color: "#8a7bff" },
    { slug: "moskeetoes",              name: "Moskeetoes",                   icon: "🦟",   color: "#4fd18b" },
    { slug: "no-pantskees",            name: "No Pantskees",                 icon: "🩲",   color: "#3fc8ff" },
    { slug: "big-skeedia",             name: "Big Skeedia",                  icon: "🎤👑", color: "#ff5a5f" },
    { slug: "helm-high-rollers",       name: "Helm High Rollers",            icon: "🎲",   color: "#4a90e2" },
    { slug: "ticklers",                name: "The Ticklers",                 icon: "🤭⭐🤘", color: "#FF6A13",
      players: ["Jenn", "Joe", "Spooky", "Nikki"], last: "Nikki" },
    { slug: "skee-letons",             name: "Skee-letons",                  icon: "💀",   color: "#c9c9d9" },
    { slug: "thats-what-skee-said",    name: "That’s What Skee Said",        icon: "😏",   color: "#ff7ad9" },
    { slug: "big-skeezy",              name: "Big Skeezy",                   icon: "🎺",   color: "#2fe0c8" },
    { slug: "skee-ball-bandits",       name: "Skee- Ball Bandits",           icon: "🦝",   color: "#b06cff" },
    { slug: "skee-yee",                name: "Skee Yee",                     icon: "🤠",   color: "#7ee05a" }
  ]
};

/* =====================================================================
   TV SHOUTOUTS  🔥
   When someone rolls a big game, the TV pops up a shoutout.
   - "at":     the lowest score for that level (the highest matching level wins)
   - "emoji":  the big emoji line on top
   - "lines":  one is picked at random each time. Add as many as you like!
   Fill-ins you can use in a line:
     {name}  = player's name     {score} = their score     {team} = team name
   Wrap words in *stars* to make them glow in the team's color.
   The lowest "at" is also where the little 🔥 shows up in the score tables.

   TRY IT: on the TV page press 5, 6, 7 or 8 on the keyboard to preview
   a fake 500 / 600 / 700 / 800 shoutout.
   ===================================================================== */

window.SK_SHOUTOUTS = [
  {
    at: 800,
    emoji: "🚨👑🚨",
    lines: [
      "Somebody call the Fire Department! *{name}* just put up a *{score}*!",
      "*{score}*?! *{name}*, that is LEGENDARY behavior.",
      "Stop the music. *{name}* just rolled *{score}*. Bow down."
    ]
  },
  {
    at: 700,
    emoji: "🎺🔥🎺",
    lines: [
      "Cue the brass band! *{name}* just rolled a *{score}*!",
      "*{name}* is NOT playing around: *{score}*!",
      "Who dat?! *{name}* with a *{score}*!"
    ]
  },
  {
    at: 600,
    emoji: "🔥🔥🔥🔥",
    lines: [
      "*{name}* is ON FIRE with a *{score}*!",
      "Big roll alert! *{name}* just dropped a *{score}*!",
      "Laissez les bons temps rouler! *{name}*: *{score}*!"
    ]
  },
  {
    at: 500,
    emoji: "🔥🔥🔥",
    lines: [
      "*{name}* just rolled a *{score}*!",
      "Look out! *{name}* with a *{score}*!",
      "*{score}* for *{name}*! Somebody buy them a drink 🍻"
    ]
  }
];

// How long each shoutout stays on the TV (seconds)
window.SK_SHOUTOUT_SECONDS = 6;

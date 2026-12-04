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
   - "seconds": how long it stays on the TV (optional)
   Fill-ins you can use in a line:
     {name}  = player's name     {score} = their score     {team} = team name
   Wrap words in *stars* to make them glow in the team's color.

   TRY IT: on the TV page press P to preview a random score from 250 to 900,
   or 9 = 90 Perfect Game, 3 = 360 Around the World.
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
  },
  {
    at: 400,
    emoji: "🎉🎉🎉",
    seconds: 5,
    lines: [
      "*{name}* is heating up: *{score}*!",
      "Ooh! *{name}* with a *{score}*!",
      "*{score}* for *{name}*! Keep ’em coming!",
      "Throw me something, *{name}*! *{score}*!",
      "*{name}* is rolling like a second line: *{score}*!"
    ]
  },
  {
    at: 250,
    emoji: "🎳🎳🎳",
    seconds: 4,
    lines: [
      "*{name}* rolls a *{score}*! Nice!",
      "Solid roll! *{name}*: *{score}*!",
      "*{name}* puts up a *{score}*! 👏",
      "Ça c’est bon! *{name}*: *{score}*!",
      "Yeah you right! *{name}* with a *{score}*!"
    ]
  }
];

/* =====================================================================
   SHOUTOUT PICTURES 🖼️  (a different one for every 10 points, 250 to 900)
   The TV shows the picture 3 times across the top of the shoutout.
   Swap any emoji for one you like. Special scores (90, 360) use their own.
   NOLA edition ⚜️ — what each one is:
   250 🍺 Abita (it IS a drinking league) · 260 🦪 oysters · 270 🌭 Lucky Dog · 280 🍧 sno-ball · 290 🍗 Popeyes
   300 🎺 trumpet · 310 🦞 crawfish boil · 320 🍤 shrimp · 330 🫘 red beans & rice · 340 🍲 gumbo
   350 🥪 po'boy · 360 🌀 (360 = Around the World special) · 370 🐊 gator · 380 🦩 flamingo · 390 🍩 beignet
   400 ☕ café au lait · 410 🚋 streetcar · 420 🛶 bayou · 430 🌙 Crescent City · 440 🎷 sax
   450 ☂️ second line umbrella · 460 🥁 drumline · 470 🪶 Mardi Gras Indians · 480 🎭 Mardi Gras masks · 490 💜 purple
   500 💛 gold · 510 💚 green · 520 🍹 Hurricane · 530 🌶️ hot sauce · 540 🪇 maracas
   550 🎶 jazz · 560 🕺 dancing · 570 💃 dancing · 580 🛳️ riverboat · 590 🏛️ French Quarter
   600 🔮 voodoo · 610 🐸 bayou frog · 620 🦀 crab · 630 🍰 king cake · 640 👶 found the king cake baby!
   650 🎉 party · 660 🪩 disco ball · 670 🍾 celebrate · 680 🥳 party · 690 🎊 confetti
   700 👑 king of carnival · 710 🐻 a Bears one for Nikki · 720 🎸 music · 730 🎻 fiddle · 740 🌳 live oak
   750 ⛪ St. Louis Cathedral · 760 🌉 Crescent City Connection · 770 🌊 the Mississippi · 780 🎆 fireworks on the river · 790 🔥 on fire
   800 ⚜️ fleur-de-lis · 810 🥂 cheers · 820 🐎 parade float horses · 830 🎇 sparkler · 840 🌟 star
   850 💎 diamond · 860 🏆 trophy · 870 🚨 alert · 880 💥 boom · 890 🐐 GOAT
   900 💯 perfect 900
   ===================================================================== */

window.SK_PICTURES = {
  250: "🍺",  260: "🦪",  270: "🌭",  280: "🍧",  290: "🍗",
  300: "🎺",  310: "🦞",  320: "🍤",  330: "🫘",  340: "🍲",
  350: "🥪",  360: "🌀",  370: "🐊",  380: "🦩",  390: "🍩",
  400: "☕",  410: "🚋",  420: "🛶",  430: "🌙",  440: "🎷",
  450: "☂️",  460: "🥁",  470: "🪶",  480: "🎭",  490: "💜",
  500: "💛",  510: "💚",  520: "🍹",  530: "🌶️",  540: "🪇",
  550: "🎶",  560: "🕺",  570: "💃",  580: "🛳️",  590: "🏛️",
  600: "🔮",  610: "🐸",  620: "🦀",  630: "🍰",  640: "👶",
  650: "🎉",  660: "🪩",  670: "🍾",  680: "🥳",  690: "🎊",
  700: "👑",  710: "🐻",  720: "🎸",  730: "🎻",  740: "🌳",
  750: "⛪",  760: "🌉",  770: "🌊",  780: "🎆",  790: "🔥",
  800: "⚜️",  810: "🥂",  820: "🐎",  830: "🎇",  840: "🌟",
  850: "💎",  860: "🏆",  870: "🚨",  880: "💥",  890: "🐐",
  900: "💯"
};

// The little 🔥 next to big games in the score tables starts here
window.SK_FIRE_AT = 500;

/* =====================================================================
   SPECIAL SCORES 🎯  (exact scores that get their own shoutout)
   These win over the levels above. Same fill-ins: {name} {score} {team}
   - "confetti": true  -> confetti shower
   - "spin": true      -> the shoutout does a full 360° spin
   TRY IT: on the TV page press 9 for 90 or 3 for 360.
   ===================================================================== */

window.SK_SPECIALS = [
  {
    score: 90,          // the 10 ring with all 9 balls
    emoji: "🤡🎯🤡",
    title: "PERFECT GAME",
    lines: [
      "*{name}* hit ALL NINE balls: *90*!",
      "Nine for nine!! *{name}*: *90*!",
      "Consistency is key! *{name}* rolls a flawless *90*!",
      "Somebody get *{name}* a red nose: *90*! 🎈"
    ],
    confetti: true
  },
  {
    score: 360,
    emoji: "🌍🌀🌍",
    title: "AROUND THE WORLD",
    lines: [
      "*{name}* takes it all the way around: *360°*!",
      "Full spin! *{name}* rolls a *360*!",
      "*{name}* went *360°* around the world!"
    ],
    spin: true
  }
];

// How long each shoutout stays on the TV (seconds)
window.SK_SHOUTOUT_SECONDS = 6;

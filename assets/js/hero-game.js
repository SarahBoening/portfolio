/* Mini-Spiel im Hero: Endlos-Läufer mit Sarahs Pixelfigur und ihren Hunden.
   Vier Welten (Garten, Code, Forschung, Design), eine Taste: kurz drücken = kleiner Sprung,
   halten = hoher Sprung. Startet nur über den Button „Mitspielen“, Esc beendet.
   Alle Grafiken sind hier als Pixel-Raster hinterlegt: keine Dateien, keine externen Requests,
   nichts wird gespeichert (der Rekord gilt nur, solange die Seite offen ist). */
(function () {
  "use strict";

  var playBtn = document.querySelector(".hero__play");
  var hero = document.querySelector(".hero");
  if (!playBtn || !hero || !window.requestAnimationFrame || !document.createElement("canvas").getContext) return;

  var EN = (document.documentElement.lang || "").indexOf("en") === 0;
  var T = EN ? {
    region: "Mini-game",
    canvas: "Mini-game: Sarah runs through garden, code, research and design. Space, arrow up or tap to jump, hold for a higher jump. Escape ends the game.",
    start: "Press space or tap to start",
    startSmall: "Hold to jump higher · Esc ends",
    over: "Ouch!",
    again: "Space or tap: play again · Esc: end",
    paused: "Paused · Space or tap to continue",
    close: "End game",
    score: "Score",
    best: "Best",
    adopted: "A pet found a home! ♥",
    started: "Game started. Space or arrow up jumps, hold for a higher jump.",
    gameOver: function (s, b) { return "Game over. Score " + s + ". Best " + b + ". Press space to play again or Escape to end."; },
    worlds: ["Garden", "Code", "Research", "Design"],
    hits: { puddle: "a puddle", pot: "a flower pot", bug: "a bug", merge: "a merge conflict", paper: "a paper stack", table: "a data table", deadline: "a deadline", cup: "a coffee cup" }
  } : {
    region: "Mini-Spiel",
    canvas: "Mini-Spiel: Sarah läuft durch Garten, Code, Forschung und Design. Leertaste, Pfeil nach oben oder Tippen zum Springen, halten für einen hohen Sprung. Escape beendet das Spiel.",
    start: "Leertaste oder Tippen zum Starten",
    startSmall: "Halten = höher springen · Esc beendet",
    over: "Autsch!",
    again: "Leertaste oder Tippen: nochmal · Esc: beenden",
    paused: "Pause · Leertaste oder Tippen zum Weiterspielen",
    close: "Spiel beenden",
    score: "Punkte",
    best: "Rekord",
    adopted: "Ein Tier ist vermittelt! ♥",
    started: "Spiel gestartet. Leertaste oder Pfeil nach oben springt, halten springt höher.",
    gameOver: function (s, b) { return "Spiel vorbei. " + s + " Punkte. Rekord " + b + ". Leertaste für eine neue Runde, Escape beendet."; },
    worlds: ["Garten", "Code", "Forschung", "Design"],
    hits: { puddle: "eine Pfütze", pot: "ein Blumentopf", bug: "ein Bug", merge: "ein Merge-Konflikt", paper: "ein Papierstapel", table: "eine Datentabelle", deadline: "eine Deadline", cup: "eine Kaffeetasse" }
  };

  var reduced = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ---------- Pixel-Raster ---------- */
  /* Sarah und die Hunde: aus den Sprite-Dateien der Seite übernommen (sarah-pixel-sheet.svg, sarah-garten-sheet.svg) */
  var PAL = ["#c98a2b", "#f9d783", "#f0b44c", "#f7cdb0", "#9a6420", "#262a36", "#eaf4fb", "#7b9ab3", "#3f5870", "#f0a39a", "#e0a98a", "#c25a57", "#2d8fd5", "#1f6ca6", "#5cb0ea", "#f3e3c8", "#8a5a3a", "#1b2438", "#28344d", "#3a4a68", "#b8bfcc", "#f6f7fa", "#23252c", "#bdb4a4", "#6a707e", "#454955", "#f4f1ea", "#d9a45a", "#d6cfc1", "#5f4630", "#9a7448", "#6f5236"];
  var SPR = {
    sarahTop: ["................................", "...........aaaaaaaaaa...........", ".........aabbbcccccccaa.........", "........acbbccbcccccccca........", ".......accccbbbccccccccca.......", "......acccccccccccccccccca......", "......accccaaaaaaaaaacccca......", ".....accccaddddddddddacccca.....", ".....acccceeeddddddeeecccca.....", ".....acccffffffddffffffccca.....", ".....accffgghgffffgghgffcca.....", ".....acccfghigfddfghigfccca.....", ".....acccffffffddffffffccca.....", ".....accadjjdddkkdddjjdacca.....", ".....accaddddddddddddddacca.....", "......accadddlddddldddacca......", "......accaddddllllddddacca......", ".......accaaddddddddaacca.......", ".....aacccccaddddddacccccaa.....", ".....aacacaamnkkkknmaacacaa.....", ".....aaacccamnkkkknmacccaaa.....", ".....ammacaammnnnnmmaacamma.....", ".....ammaccammmmmmmmaccamma.....", ".....ammacaommmmmmppcacamma.....", ".....annacaommmmmnppcccanna.....", ".....addacaommmmmnqqaacadda.....", ".....addaamommmmmnqqmmaadda.....", ".....addk.nommmmmnnnmn.kdda.....", "......kdk.nommmmmmmmmn.kdk......", "......kkk.nommmmmmmmmn.kkk......", "......kkk.nommmmmmmmmn.kkk......", "......kkk.nnnnnnnnnnnn.kkk......", "..........nnnnnnnnnnnn.........."],
    sarahBlink: ["................................", "...........aaaaaaaaaa...........", ".........aabbbcccccccaa.........", "........acbbccbcccccccca........", ".......accccbbbccccccccca.......", "......acccccccccccccccccca......", "......accccaaaaaaaaaacccca......", ".....accccaddddddddddacccca.....", ".....acccceeeddddddeeecccca.....", ".....acccffffffddffffffccca.....", ".....accffddddffffddddffcca.....", ".....acccfdffdfddfdffdfccca.....", ".....acccffffffddffffffccca.....", ".....accadjjdddkkdddjjdacca.....", ".....accaddddddddddddddacca.....", "......accadddlddddldddacca......", "......accaddddllllddddacca......", ".......accaaddddddddaacca.......", ".....aacccccaddddddacccccaa.....", ".....aacacaamnkkkknmaacacaa.....", ".....aaacccamnkkkknmacccaaa.....", ".....ammacaammnnnnmmaacamma.....", ".....ammaccammmmmmmmaccamma.....", ".....ammacaommmmmmppcacamma.....", ".....annacaommmmmnppcccanna.....", ".....addacaommmmmnqqaacadda.....", ".....addaamommmmmnqqmmaadda.....", ".....addk.nommmmmnnnmn.kdda.....", "......kdk.nommmmmmmmmn.kdk......", "......kkk.nommmmmmmmmn.kkk......", "......kkk.nommmmmmmmmn.kkk......", "......kkk.nnnnnnnnnnnn.kkk......", "..........nnnnnnnnnnnn.........."],
    legL: [".rsssss", ".rssssr", ".rssssr", ".rtsssr", ".rtsssr", ".rssssr", ".rssssr", ".rssssr", "uvvvvu.", "uvvvvu.", "uuuuuu."],
    legR: ["sssssr.", "rssssr.", "rssssr.", "rssstr.", "rssstr.", "rssssr.", "rssssr.", "rssssr.", ".uvvvvu", ".uvvvvu", ".uuuuuu"],
    dogA1: [".............wwwxw...", "y............wwzAw...", "yy..........xwwzBx...", ".yy.wwwwwwwwAwwzzAAf.", "..ywzzzzzzzzAzzzzAAf.", "...wzzzzzzAAAzzwwAAA.", "...wzAAAAAAAAAx......", "...wzAAAAAAAAxx......", "....xxAAxAAxx........", "...AA.CC.CC.AA.......", "...AA.CC.CC.AA.......", "...AA.CC.CC.AA.......", "...AA.CC.CC.AA.......", "...AA.CC.CC.AA......."],
    dogA2: [".y...........wwwxw...", ".yy..........wwzAw...", "..y.........xwwzBx...", "..y.wwwwwwwwAwwzzAAf.", "..ywzzzzzzzzAzzzzAAf.", "...wzzzzzzAAAzzwwAAA.", "...wzAAAAAAAAAx......", "...wzAAAAAAAAxx......", "....xxAAxAAxx........", "...AA.CC.CC.AA.......", "...AA.CC.CC.AA.......", "...AA.CC.CC.AA.......", "...AA.CC.CC.AA.......", "...AA.CC.CC.AA......."],
    dogB1: [".............DDDDD...", "xw...........DDEED...", "ww..........DDDEfD...", "wzw.DDDDDDDDEDDEEwwf.", ".wzDEDEDEDEDEEEEEwwf.", "..wEEDEDEDEDAAEDDwww.", "...DEDEDEDEDAAD......", "...DEDEDEDEDAAD......", "....DDEEDEEDAx.......", "...EE.FF.FF.EE.......", "...EE.FF.FF.EE.......", "...EE.FF.FF.EE.......", "...AA.CC.CC.AA.......", "...AA.CC.CC.AA......."],
    dogB2: [".x...........DDDDD...", ".ww..........DDEED...", ".ww.........DDDEfD...", ".zw.DDDDDDDDEDDEEwwf.", ".wzDEDEDEDEDEEEEEwwf.", "..wEEDEDEDEDAAEDDwww.", "...DEDEDEDEDAAD......", "...DEDEDEDEDAAD......", "....DDEEDEEDAx.......", "...EE.FF.FF.EE.......", "...EE.FF.FF.EE.......", "...EE.FF.FF.EE.......", "...AA.CC.CC.AA.......", "...AA.CC.CC.AA......."]
  };

  // Eigene Pixel-Art für Hindernisse, Sammelobjekte und Kulissen
  var P = {
    k: "#232b3d", o: "#e8833a", O: "#f2a65e", y: "#f2c84b", Y: "#fbe58a", g: "#5fae57", G: "#3f7f3a",
    b: "#2f5d8a", B: "#6fa8dc", w: "#ffffff", r: "#d9534f", R: "#a33b38", p: "#e86a8f", P: "#f6b3c8",
    n: "#8a5a3b", N: "#b07a52", s: "#9aa6b8", S: "#5b6b85", c: "#cfe0ee", l: "#c3e88d", v: "#c792ea",
    e: "#eef2f4", d: "#1d2230", m: "#2a3448", u: "#f78c6c", q: "#89ddff"
  };
  var ART = {
    paw: [".o...o.", "ooo.ooo", ".o...o.", "...o...", "..ooo..", ".ooooo.", "..ooo.."],
    puddle: ["....BBBBBBBBBB....", "..BBcBBBBBBBcBBB..", ".BBBBBBBBBBBBBBBBB.", "BBBBBBBBBBBBBBBBBBB"],
    pot: ["..g...g..", "..gG.gg..", ".pPp.Gg..", "pPYPp.G..", ".pPp.G...", "..GgG....", "nnnnnnnnn", "NNNNNNNNN", ".nnnnnnn.", ".nNnnnnn.", ".nNnnnnn.", ".nnnnnnn.", "..nnnnn..", "..nnnnn.."],
    house: ["........rr........", ".......rrrr.......", "......rrRRrr......", ".....rrrrrrrr.....", "....rrrrrrrrrr....", "...rrrrRRrrrrrr...", "..rrrrrrrrrrrrrr..", ".rrrrrrrrrrrrrrrr.", "rrrrrrrrrrrrrrrrrr", "..eeeeeeeeeeeeee..", "..eeeeeeeeeeeeee..", "..eepPepPeeekkkee..", "..eePPPPPeeekkkee.", "..eeePPPeeeekkkee.", "..eeeePeeeeekkkee.", "..eeeeeeeeeekkkee.", "..eeeeeeeeeekkkee.", "..eeeeeeeeeekkkee."],
    bug: ["..k..k..", "...kk...", "..kkkk..", ".rrkkrr.", "rkrkkrkr", "rrrkkrrr", "rkrkkrkr", ".rrkkrr.", "k.k..k.k"],
    merge: ["kkkkkkkkkk", "krrrrrrrrk", "kr.r.r.rrk", "krrrrrrrrk", "kkkkkkkkkk", "kSSSSSSSSk", "kS.S.S.SSk", "kkkkkkkkkk", "kggggggggk", "kg.g.g.ggk", "kggggggggk", "kkkkkkkkkk"],
    check: ["......l", ".....ll", "l...ll.", "ll.ll..", ".lll...", "..l...."],
    paper: [".eeeeeeeeee.", ".essssssse.", "eeeeeeeeeeee", "esssssssssse", "eeeeeeeeeeee", ".essssssse..", "eeeeeeeeeee.", "essssssssse.", "eeeeeeeeeee.", ".esssssssse.", "eeeeeeeeeeee", "esssssssssse", "eeeeeeeeeeee"],
    table: ["bbbbbbbbbbbbbbb", "bwwwbwwwwbwwwwb", "bbbbbbbbbbbbbbb", "bwwwbwgwwbwwgwb", "bwwwbwwwwbwwwwb", "bbbbbbbbbbbbbbb", "bwwwbwgwwbwrwwb", "bwwwbwwwwbwwwwb", "bbbbbbbbbbbbbbb", "bwwwbwrwwbwgwwb", "bwwwbwwwwbwwwwb", "bbbbbbbbbbbbbbb", "..k.........k..", "..k.........k.."],
    dot: ["...b...", "..bBb..", ".bBwBb.", "bBBBBBb", ".bBBBb.", "..bBb..", "...b..."],
    sat: ["BBB...s...BBB", "BbB..sss..BbB", "BBBBsssssBBBB", "BbB..sss..BbB", "BBB...s...BBB", "......s......", ".....sws....."],
    deadline: ["r.r...r.r", "rrrrrrrrr", "rwwwwwwwr", "rwkwkwkwr", "rwwwwwwwr", "rwkwrrrwr", "rwwwrrrwr", "rwkwkwkwr", "rwwwwwwwr", "rrrrrrrrr"],
    cup: ["..s.s...", ".s.s....", "........", "wwwwww..", "wnnnnwww", "wwwwww.w", "wwwwwwww", "wwwwww..", ".wwww...", "kkkkkkkk"],
    postit: ["yyyyyyyyyyyy", "yYYYYYYYYYYy", "ykkkkkkkkYYy", "yYYYYYYYYYYy", "ykkkkkkYYYYy", "yYYYYYYYYYYy", "ykkkkkkkYYYy", "yYYYYYYYYYYy", "yYYYYYYYYYYy", "yYYYYYYYYYYy", "yYYYYYYYYYYy", "yyyyyyyyyyyy"],
    bulb: ["..yyy..", ".yYYYy.", "yYYwYYy", "yYYYYYy", "yYYYYYy", ".yYYYy.", "..sss..", "..SSS..", "...k..."],
    cloud: ["......wwww..........", "...wwwwwwwwww.......", "..wwwwwwwwwwwwww....", "wwwwwwwwwwwwwwwwwwww"],
    sun: ["...yy...", ".yyyyyy.", ".yyYYyy.", "yyYYYYyy", "yyYYYYyy", ".yyYYyy.", ".yyyyyy.", "...yy..."],
    heart: [".pp.pp.", "pPpppPp", "ppppppp", ".ppppp.", "..ppp..", "...p..."]
  };

  function makeSprite(rows, pal) {
    var w = 0, h = rows.length;
    rows.forEach(function (r) { w = Math.max(w, r.length); });
    var c = document.createElement("canvas");
    c.width = w; c.height = h;
    var x = c.getContext("2d");
    rows.forEach(function (r, yy) {
      for (var xx = 0; xx < r.length; xx++) {
        var col = pal(r.charAt(xx));
        if (col) { x.fillStyle = col; x.fillRect(xx, yy, 1, 1); }
      }
    });
    return c;
  }
  var KEYS = "abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";
  var palSheet = function (ch) { var i = KEYS.indexOf(ch); return i < 0 ? null : PAL[i]; };
  var palArt = function (ch) { return P[ch] || null; };

  var IMG = {};
  var built = false;
  function build() {
    if (built) return;
    built = true;
    Object.keys(ART).forEach(function (k) { IMG[k] = makeSprite(ART[k], palArt); });
    // Hunde: Beine abwechselnd anheben = Laufen
    ["dogA1", "dogA2", "dogB1", "dogB2"].forEach(function (k) {
      IMG[k] = makeSprite(SPR[k], palSheet);
      // Variante mit angehobenen Beinen: jedes zweite Beinpaar um zwei Pixel kürzen
      var rows = SPR[k].map(function (r) { return r; });
      var n = rows.length;
      for (var y = n - 2; y < n; y++) {
        rows[y] = rows[y].split("").map(function (ch, x) { return (x >= 3 && x <= 4) || (x >= 9 && x <= 10) ? "." : ch; }).join("");
      }
      IMG[k + "s"] = makeSprite(rows, palSheet);
    });
    IMG.top = makeSprite(SPR.sarahTop, palSheet);
    IMG.blink = makeSprite(SPR.sarahBlink, palSheet);
    IMG.legL = makeSprite(SPR.legL, palSheet);
    IMG.legR = makeSprite(SPR.legR, palSheet);
  }

  /* ---------- Welten ---------- */
  var WORLDS = [
    { sky: "#cfe6f5", far: "#e9f3d9", ground: "#7bbf5a", edge: "#4f8f3a", obst: ["puddle", "pot", "pot"], item: "paw" },
    { sky: "#1d2230", far: "#232a39", ground: "#2a3448", edge: "#a8c8e6", obst: ["bug", "bug", "merge"], item: "check" },
    { sky: "#e7eef6", far: "#dfe8f2", ground: "#2f5d8a", edge: "#6fa8dc", obst: ["paper", "table"], item: "dot" },
    { sky: "#fdf3e3", far: "#f8e6c8", ground: "#854836", edge: "#c98a5a", obst: ["deadline", "cup"], item: null }
  ];
  var WORLD_LEN = 3600; // Strecke je Welt in Spiel-Pixeln

  function hexToRgb(h) { var n = parseInt(h.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; }
  function mix(a, b, t) {
    var x = hexToRgb(a), y = hexToRgb(b);
    return "rgb(" + Math.round(x[0] + (y[0] - x[0]) * t) + "," + Math.round(x[1] + (y[1] - x[1]) * t) + "," + Math.round(x[2] + (y[2] - x[2]) * t) + ")";
  }

  /* ---------- DOM ---------- */
  var box, canvas, ctx, hudWorld, hudScore, msg, msgBig, msgSmall, live, closeBtn, note;
  function makeDom() {
    box = document.createElement("div");
    box.className = "hero-game";
    box.setAttribute("role", "region");
    box.setAttribute("aria-label", T.region);
    box.hidden = true;
    box.innerHTML =
      '<canvas class="hero-game__canvas" tabindex="0" role="application"></canvas>' +
      '<div class="hero-game__hud" aria-hidden="true"><span class="hero-game__world"></span><span class="hero-game__score"></span></div>' +
      '<div class="hero-game__msg" aria-hidden="true"><strong></strong><span></span></div>' +
      '<p class="visually-hidden" role="status"></p>' +
      '<button type="button" class="btn btn--soft hero-game__close">' +
        '<svg class="icon icon--20" viewBox="0 0 20 20" aria-hidden="true"><path d="M5 5l10 10M15 5L5 15"/></svg>' + T.close +
      "</button>";
    hero.appendChild(box);
    canvas = box.querySelector("canvas");
    canvas.setAttribute("aria-label", T.canvas);
    ctx = canvas.getContext("2d");
    hudWorld = box.querySelector(".hero-game__world");
    hudScore = box.querySelector(".hero-game__score");
    msg = box.querySelector(".hero-game__msg");
    msgBig = msg.querySelector("strong");
    msgSmall = msg.querySelector("span");
    live = box.querySelector("[role=status]");
    closeBtn = box.querySelector(".hero-game__close");
    closeBtn.addEventListener("click", close);
    canvas.addEventListener("pointerdown", function (e) { e.preventDefault(); canvas.focus({ preventScroll: true }); press(); });
    canvas.addEventListener("pointerup", release);
    canvas.addEventListener("pointercancel", release);
    canvas.addEventListener("pointerleave", release);
  }

  /* ---------- Zustand ---------- */
  var H = 152, GROUND = 136, W = 400, scale = 1;
  var state = "off"; // off | ready | run | over | pause
  var S;             // Spielrunde
  var best = 0;
  var held = false;
  var last = 0, raf = 0, overAt = 0;
  var X0 = 72;       // Sarahs Position

  function newRound() {
    var v0 = Math.min(reduced ? 140 : 175, W / 1.7);
    S = {
      t: 0, dist: 0, speed: v0, vmin: v0, vmax: reduced ? 250 : 340,
      y: GROUND - 44, vy: 0, ground: true, holdT: 0,
      dogs: [{ x: X0 - 32, y: 0, vy: 0, img: "dogB" }, { x: X0 - 58, y: 0, vy: 0, img: "dogA" }],
      obst: [], items: [], decos: [], pops: [], next: 260, nextItem: 160,
      items_n: 0, paws: 0, world: 0, prevWorld: 0, blend: 1, banner: 0, bannerText: "",
      far: [], score: 0, hit: ""
    };
    for (var i = 0; i < 6; i++) S.far.push(farObj(Math.random() * W * 1.4));
    updateHud();
  }

  function farObj(x) {
    return { x: x, y: 14 + Math.random() * 60, k: Math.random(), w: 8 + Math.floor(Math.random() * 30), h: 10 + Math.floor(Math.random() * 40) };
  }

  /* ---------- Steuerung ---------- */
  function press() {
    held = true;
    if (state === "ready" || state === "pause") { setState("run"); jump(); return; }
    if (state === "over") { if (performance.now() - overAt > 450) { newRound(); setState("run"); jump(); } return; }
    if (state === "run") jump();
  }
  function release() { held = false; }
  function jump() {
    if (!S.ground) return;
    S.vy = -330; S.ground = false; S.holdT = 0;
  }

  function onKey(e) {
    if (state === "off") return;
    var k = e.key;
    if (k === "Escape") { e.preventDefault(); close(); return; }
    // Springen nur, solange der Fokus im Spiel liegt (Leertaste auf dem Beenden-Button bleibt ein Klick)
    if (document.activeElement !== canvas && document.activeElement !== document.body) return;
    if (k === " " || k === "Spacebar" || k === "ArrowUp" || k === "w" || k === "W") {
      e.preventDefault();
      if (e.type === "keydown") { if (!e.repeat) press(); } else release();
    }
  }

  /* ---------- Ablauf ---------- */
  function setState(s) {
    state = s;
    if (s === "ready") showMsg(T.start, T.startSmall);
    else if (s === "pause") showMsg(T.paused, "");
    else if (s === "over") {
      best = Math.max(best, S.score);
      overAt = performance.now();
      showMsg(T.over + (S.hit ? " " + (EN ? "That was " : "Das war ") + T.hits[S.hit] + "." : ""), T.again);
      say(T.gameOver(S.score, best));
      updateHud();
    } else showMsg("", "");
    if (s === "run") { last = 0; loop(0); }
  }
  function showMsg(big, small) {
    msgBig.textContent = big; msgSmall.textContent = small;
    msg.hidden = !big;
  }
  function say(text) { live.textContent = ""; setTimeout(function () { live.textContent = text; }, 60); }
  function pad(n) { return ("00000" + n).slice(-5); }
  function updateHud() {
    hudWorld.textContent = (S.world + 1) + " · " + T.worlds[S.world];
    hudScore.textContent = T.score + " " + pad(S.score) + (best ? "  ·  " + T.best + " " + pad(best) : "");
  }

  function loop(now) {
    if (state !== "run") { raf = 0; return; }
    var dt = last ? Math.min(0.05, (now - last) / 1000) : 0;
    last = now;
    step(dt);
    draw();
    raf = requestAnimationFrame(loop);
  }

  function rand(a, b) { return a + Math.random() * (b - a); }
  function pick(a) { return a[Math.floor(Math.random() * a.length)]; }

  function step(dt) {
    S.t += dt;
    S.speed = Math.min(S.vmax, S.speed + dt * (reduced ? 2.5 : 4.5));
    var dx = S.speed * dt;
    S.dist += dx;

    // Welt wechseln
    var w = Math.floor(S.dist / WORLD_LEN) % WORLDS.length;
    if (w !== S.world) {
      S.prevWorld = S.world; S.world = w; S.blend = 0;
      S.bannerText = (w + 1) + " · " + T.worlds[w]; S.banner = 2.2;
      if (w === 0) S.vmax += 30; // neue Runde durch alle Welten: etwas schneller
      say(S.bannerText);
      updateHud();
    }
    S.blend = Math.min(1, S.blend + dt * 1.2);
    if (S.banner > 0) S.banner -= dt;

    // Sarah: Schwerkraft, halten = höher (bis 0,18 s nach dem Absprung)
    if (!S.ground) {
      var g = 1250;
      if (held && S.vy < 0 && S.holdT < 0.18) { g = 380; S.holdT += dt; }
      S.vy += g * dt; S.y += S.vy * dt;
      if (S.y >= GROUND - 44) { S.y = GROUND - 44; S.vy = 0; S.ground = true; }
    }

    // Hunde springen von selbst, kurz bevor ein Hindernis sie erreicht
    S.dogs.forEach(function (d) {
      if (d.y === 0 && d.vy === 0) {
        for (var i = 0; i < S.obst.length; i++) {
          var o = S.obst[i];
          var gap = o.x - (d.x + 21);
          if (gap > 0 && gap < S.speed * 0.16 + 4) { d.vy = -230; break; }
        }
      }
      if (d.vy !== 0 || d.y < 0) {
        d.vy += 1250 * dt; d.y += d.vy * dt;
        if (d.y >= 0) { d.y = 0; d.vy = 0; }
      }
    });

    // Hintergrund
    S.far.forEach(function (f) { f.x -= dx * (reduced ? 0 : 0.25); if (f.x < -60) { var n = farObj(W + rand(0, 80)); f.x = n.x; f.y = n.y; f.k = n.k; f.w = n.w; f.h = n.h; } });

    // Hindernisse erzeugen
    S.next -= dx;
    if (S.next <= 0) {
      var kind = pick(WORLDS[S.world].obst);
      var img = IMG[kind];
      S.obst.push({ kind: kind, x: W + 10, y: GROUND - img.height + (kind === "puddle" ? 2 : 0), w: img.width, h: img.height });
      var minGap = S.speed * 0.62 + 70;
      S.next = rand(minGap, minGap + 200);
      // Im Design schweben Post-its, die man von unten anstößt
      if (S.world === 3 && Math.random() < 0.7) {
        S.items.push({ kind: "postit", x: W + 10 + rand(70, 140), y: 24, hit: false });
      }
    }
    // Sammelobjekte
    S.nextItem -= dx;
    if (S.nextItem <= 0) {
      var it = WORLDS[S.world].item;
      if (it) {
        var high = Math.random() < 0.5;
        var nItems = 1 + Math.floor(Math.random() * 3);
        for (var j = 0; j < nItems; j++) S.items.push({ kind: it, x: W + 10 + j * 12, y: high ? GROUND - 70 - j % 2 * 6 : GROUND - 30, hit: false });
      }
      S.nextItem = rand(220, 420);
    }

    S.obst.forEach(function (o) { o.x -= dx; });
    S.obst = S.obst.filter(function (o) { return o.x > -40; });
    S.items.forEach(function (o) { o.x -= dx; });
    S.items = S.items.filter(function (o) { return o.x > -30 && !(o.hit && o.kind !== "postit"); });
    S.decos.forEach(function (o) { o.x -= dx * 0.6; });
    S.decos = S.decos.filter(function (o) { return o.x > -40; });
    S.pops.forEach(function (p) { p.y += p.vy * dt; p.vy += 260 * dt; p.x -= dx; p.t -= dt; });
    S.pops = S.pops.filter(function (p) { return p.t > 0; });

    // Kollisionen (Körper schmaler als das Bild, damit es fair bleibt)
    var bx = X0 + 11, bw = 11, by = S.y + 6, bh = 37;
    for (var i = 0; i < S.obst.length; i++) {
      var o = S.obst[i];
      var inset = o.kind === "puddle" ? 3 : 1;
      if (bx < o.x + o.w - inset && bx + bw > o.x + inset && by + bh > o.y + inset && by < o.y + o.h) {
        S.hit = o.kind;
        draw();
        setState("over");
        return;
      }
    }
    S.items.forEach(function (o) {
      if (o.hit) return;
      if (o.kind === "postit") {
        // von unten anstoßen: Kopf trifft die Unterkante, während Sarah steigt
        if (S.vy < 0 && bx < o.x + 12 && bx + bw > o.x && S.y + 2 <= o.y + 12 && S.y + 2 > o.y) {
          o.hit = true; o.bump = 0.15; S.vy = 40;
          S.pops.push({ kind: "bulb", x: o.x + 2, y: o.y - 10, vy: -90, t: 0.8 });
          collect(3);
        }
        return;
      }
      var img = IMG[o.kind];
      if (bx < o.x + img.width && bx + bw > o.x && by < o.y + img.height && by + bh > o.y) {
        o.hit = true;
        collect(1);
        if (o.kind === "paw") {
          S.paws++;
          if (S.paws % 5 === 0) {
            S.decos.push({ kind: "house", x: W + 20 });
            S.bannerText = T.adopted; S.banner = 2.2;
            S.pops.push({ kind: "heart", x: X0 + 12, y: S.y - 8, vy: -60, t: 1 });
          }
        }
      }
    });
    S.items.forEach(function (o) { if (o.bump) o.bump = Math.max(0, o.bump - dt); });

    var sc = Math.floor(S.dist / 10) + S.items_n * 25;
    if (sc !== S.score) { S.score = sc; updateHud(); }
  }
  function collect(n) { S.items_n += n; }

  /* ---------- Zeichnen ---------- */
  function colorOf(key) {
    var a = WORLDS[S.prevWorld][key], b = WORLDS[S.world][key];
    return S.blend >= 1 ? b : mix(a, b, S.blend);
  }
  function put(img, x, y) { ctx.drawImage(img, Math.round(x), Math.round(y)); }

  function drawBackground() {
    ctx.fillStyle = colorOf("sky");
    ctx.fillRect(0, 0, W, H);
    var w = S.world;
    var fade = S.blend;
    ctx.globalAlpha = fade;
    S.far.forEach(function (f, i) {
      if (w === 0) {
        if (i === 0) put(IMG.sun, W - 70, 30);
        else put(IMG.cloud, f.x, f.y * 0.6 + 8);
      } else if (w === 1) {
        // Code-Zeilen wie in einer IDE
        var cols = ["#a8c8e6", "#c3e88d", "#f78c6c", "#c792ea", "#5b6b85"];
        for (var r = 0; r < 5; r++) {
          ctx.fillStyle = cols[(i + r) % cols.length];
          ctx.globalAlpha = fade * 0.45;
          ctx.fillRect(Math.round(f.x + (r % 3) * 6), Math.round(f.y + r * 6), Math.round(f.w * (0.5 + ((r * 7 + i) % 5) / 6)), 2);
        }
        ctx.globalAlpha = fade;
      } else if (w === 2) {
        // Balkendiagramme und ein Satellit
        if (i === 0) put(IMG.sat, f.x, 22);
        else {
          ctx.fillStyle = "#c4d6e8";
          for (var bI = 0; bI < 4; bI++) {
            var bh = Math.round(8 + ((i * 13 + bI * 7) % 26));
            ctx.fillRect(Math.round(f.x + bI * 7), GROUND - bh - 1, 5, bh);
          }
        }
      } else {
        // Design: Rahmenecken und Raster
        ctx.fillStyle = i % 2 ? "#e86a8f" : "#6fa8dc";
        var fx = Math.round(f.x), fy = Math.round(f.y * 0.8 + 10), fw = f.w + 14, fh = f.h * 0.6 + 10;
        ctx.fillRect(fx, fy, 5, 1); ctx.fillRect(fx, fy, 1, 5);
        ctx.fillRect(fx + fw - 5, fy, 5, 1); ctx.fillRect(fx + fw - 1, fy, 1, 5);
        ctx.fillRect(fx, fy + fh - 1, 5, 1); ctx.fillRect(fx, fy + fh - 5, 1, 5);
        ctx.fillRect(fx + fw - 5, fy + fh - 1, 5, 1); ctx.fillRect(fx + fw - 1, fy + fh - 5, 1, 5);
      }
    });
    ctx.globalAlpha = 1;
    // Garten-Zaun
    if (w === 0) {
      ctx.globalAlpha = fade;
      ctx.fillStyle = "#e9dcc4";
      var off = Math.round((S.dist * 0.6) % 12);
      for (var x = -off; x < W; x += 12) ctx.fillRect(x, GROUND - 22, 6, 22);
      ctx.fillRect(0, GROUND - 16, W, 2); ctx.fillRect(0, GROUND - 8, W, 2);
      ctx.globalAlpha = 1;
    }
    // Boden
    ctx.fillStyle = colorOf("ground");
    ctx.fillRect(0, GROUND, W, H - GROUND);
    ctx.fillStyle = colorOf("edge");
    ctx.fillRect(0, GROUND, W, 2);
    var o2 = Math.round(S.dist % 16);
    ctx.globalAlpha = 0.35;
    for (var gx = -o2; gx < W; gx += 16) ctx.fillRect(gx, GROUND + 6 + (gx & 8 ? 4 : 0), 3, 1);
    ctx.globalAlpha = 1;
  }

  function drawSarah() {
    var x = X0, y = Math.round(S.y);
    var frame = Math.floor(S.dist / 18) % 2;
    var top = state === "over" ? IMG.blink : IMG.top;
    put(top, x, y);
    if (!S.ground) {
      put(IMG.legL, x + 9, y + 33 - 2); put(IMG.legR, x + 16, y + 33);
    } else if (state !== "run") {
      put(IMG.legL, x + 9, y + 33); put(IMG.legR, x + 16, y + 33);
    } else {
      // abwechselnd ein Bein anheben
      ctx.drawImage(IMG.legL, 0, frame ? 3 : 0, 7, 11 - (frame ? 3 : 0), x + 9, y + 33, 7, 11 - (frame ? 3 : 0));
      ctx.drawImage(IMG.legR, 0, frame ? 0 : 3, 7, 11 - (frame ? 0 : 3), x + 16, y + 33, 7, 11 - (frame ? 0 : 3));
    }
  }

  function drawDogs() {
    var tail = Math.floor(S.t * 7) % 2 ? "2" : "1";
    var legs = state === "run" && Math.floor(S.dist / 9) % 2 ? "s" : "";
    S.dogs.forEach(function (d) {
      var img = IMG[d.img + tail + (d.y < 0 ? "s" : legs)];
      put(img, d.x, GROUND - img.height + d.y + 1);
    });
  }

  function draw() {
    ctx.setTransform(scale, 0, 0, scale, 0, 0);
    ctx.imageSmoothingEnabled = false;
    drawBackground();
    S.decos.forEach(function (o) { put(IMG[o.kind], o.x, GROUND - IMG[o.kind].height); });
    S.items.forEach(function (o) {
      var bob = o.kind === "postit" ? (o.bump ? -3 : 0) : Math.round(Math.sin((S.t * 4) + o.x / 20) * (reduced ? 0 : 1.5));
      if (o.kind === "postit" && o.hit) { ctx.globalAlpha = 0.45; put(IMG.postit, o.x, o.y + bob); ctx.globalAlpha = 1; }
      else put(IMG[o.kind], o.x, o.y + bob);
    });
    S.obst.forEach(function (o) { put(IMG[o.kind], o.x, o.y); });
    drawDogs();
    drawSarah();
    S.pops.forEach(function (p) { ctx.globalAlpha = Math.min(1, p.t * 2); put(IMG[p.kind], p.x, p.y); ctx.globalAlpha = 1; });
    if (S.banner > 0 && state === "run") {
      ctx.font = "700 10px " + getComputedStyle(document.body).fontFamily;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      var tw = Math.ceil(ctx.measureText(S.bannerText).width) + 16;
      var bx = Math.round(W / 2 - tw / 2);
      ctx.fillStyle = "#232b3d"; ctx.fillRect(bx + 2, 34, tw, 16);
      ctx.fillStyle = "#f8f6f2"; ctx.fillRect(bx, 32, tw, 16);
      ctx.fillStyle = "#232b3d"; ctx.fillText(S.bannerText, W / 2, 40.5);
    }
  }

  /* ---------- Größe ---------- */
  function resize() {
    var r = canvas.getBoundingClientRect();
    if (!r.width || !r.height) return;
    var dpr = window.devicePixelRatio || 1;
    canvas.width = Math.round(r.width * dpr);
    canvas.height = Math.round(r.height * dpr);
    scale = canvas.height / H;
    W = Math.round(canvas.width / scale);
    if (S) draw();
  }

  /* ---------- Öffnen und Schließen ---------- */
  var io = null;
  function open() {
    build();
    if (!box) makeDom();
    // gestapeltes Layout (Handy): Spiel ersetzt nur das Bild, sonst den ganzen Hero
    var text = hero.querySelector(".hero__text"), vis = hero.querySelector(".hero__visual");
    hero.classList.toggle("is-stacked", vis.offsetTop > text.offsetTop + 20);
    hero.classList.add("is-playing");
    box.hidden = false;
    resize();
    newRound();
    draw();
    setState("ready");
    canvas.focus({ preventScroll: true });
    // ganz sichtbar machen (auch unter der klebenden Kopfzeile hervor)
    var rb = box.getBoundingClientRect();
    if (rb.top < 90 || rb.bottom > window.innerHeight - 70) box.scrollIntoView({ block: "center", behavior: reduced ? "auto" : "smooth" });
    say(T.started);
    document.addEventListener("keydown", onKey);
    document.addEventListener("keyup", onKey);
    window.addEventListener("resize", resize);
    document.addEventListener("visibilitychange", onHidden);
    if ("IntersectionObserver" in window) {
      io = new IntersectionObserver(function (en) { if (!en[0].isIntersecting) onHidden(true); });
      io.observe(box);
    }
  }
  function onHidden(force) {
    if ((force === true || document.hidden) && state === "run") { setState("pause"); draw(); }
  }
  function close() {
    state = "off";
    if (raf) cancelAnimationFrame(raf);
    raf = 0;
    document.removeEventListener("keydown", onKey);
    document.removeEventListener("keyup", onKey);
    window.removeEventListener("resize", resize);
    document.removeEventListener("visibilitychange", onHidden);
    if (io) { io.disconnect(); io = null; }
    box.hidden = true;
    hero.classList.remove("is-playing", "is-stacked");
    playBtn.focus();
  }

  playBtn.addEventListener("click", open);
  playBtn.hidden = false;
  note = document.querySelector(".hero__note");
  if (note) note.hidden = false;
})();

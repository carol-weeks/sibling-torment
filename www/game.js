// SPDX-License-Identifier: AGPL-3.0-or-later
// Tormentt: the heart of the game. Players and sign-in, the 150 levels, walking through the
// mansion, searching, the science lab, the library, real-time pranks by sound, tease-offs,
// daily goals and saving. The Linux, Windows and Android apps all use this same file, and
// draw its pages the same way: every page is a list of items (see view()).
// Copyright (C) 2026 Carol and Josh (jhdrummer3).
//
// The apps call:
//   TM.newGame(store, platform)  -> G         store is the saved JSON (or null)
//   TM.start(G)                  -> events
//   TM.view(G)                   -> the page: { id, title, lines, items, back, live, scene }
//   TM.act(G, act, value, values)-> events    a button, a choice or a check box
//   TM.key(G, key)               -> events or null (a key the page does not use)
//   TM.tick(G, seconds, busy)    -> events    only while view(G).live; busy: voices still talking
// Events: { sound, pan, vol }  { tone }  { say, who, urgent }  { amb, level }  { music }  { hush }  { quit }
// G.pv changes whenever the page changes. G.dirty is true when the store should be saved.
"use strict";
var TM = (function () {
var D = TMD, VERSION = "1.2.0", NAME = "Tormentt", LEVELS = 150;
var ROOM = {}; D.ROOMS.forEach(function (r) { ROOM[r.id] = r; });
var HOL = {}; D.HOLIDAYS.forEach(function (h) { HOL[h.id] = h; });

function makeRng(seed) {
  var a = (seed >>> 0) || 1;
  var r = function () { a = (a + 0x6D2B79F5) >>> 0; var t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  r.pick = function (l) { return l[Math.floor(r() * l.length)]; };
  r.shuffle = function (l) { l = l.slice(); for (var i = l.length - 1; i > 0; i--) { var j = Math.floor(r() * (i + 1)), x = l[i]; l[i] = l[j]; l[j] = x; } return l; };
  return r;
}
var rng = makeRng((Date.now() & 0x7fffffff) || 7);
function clamp(x, lo, hi) { return Math.max(lo, Math.min(hi, x)); }
function cap(s) { return s ? s.charAt(0).toUpperCase() + s.slice(1) : s; }
function say(t, who, urgent) { return { say: t, who: who || "narrator", urgent: !!urgent }; }
function help(t, urgent) { return { say: t, who: "help", urgent: urgent !== false }; }
function snd(n, pan, vol) { return { sound: n, pan: pan || 0, vol: vol === undefined ? 1 : vol }; }
function list(a) { return a.length <= 1 ? (a[0] || "") : a.slice(0, -1).join(", ") + " and " + a[a.length - 1]; }
function pad(n) { return (n < 10 ? "0" : "") + n; }
function dayOf(d) { return d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate()); }
function hash(s) { var h = 2166136261; for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
function item(id) { return D.TOOLS[id] || D.RECIPES[id] || null; }
function itemName(id) { var t = D.TOOLS[id]; return t ? t.short : D.RECIPES[id] ? D.RECIPES[id].name : id; }
function itemFull(id) { var t = D.TOOLS[id]; return t ? t.name : D.RECIPES[id] ? "the " + D.RECIPES[id].name : id; }
var STYLE_WORDS = { timing: "timing: Space at the top of the tone", tap: "tapping: Space, fast", aim: "aiming: arrow keys for the beeps", hold: "holding: hold Space, let go at the ding" };
var CAT_WORDS = { cold: "cold", messy: "messy", tickle: "tickly", sneaky: "sneaky", colorful: "colorful", loud: "loud" };

// ---- Settings and players --------------------------------------------------------------------------------------
var DEFAULTS = { level: "normal", speech: true, speakMenus: null, voicesOn: true, piper: true, voices: {}, phoneVoices: {}, voiceRate: 1, rate: 1,
  describe: true, sounds: true, volume: 85, ambience: true, ambVolume: 40, music: true, pictures: true, large: false, contrast: false };
var DIFF = { easy: { name: "Easy: they notice less, and you have more time", susp: 0.6, speed: 0.85, pts: 0.8 },
  normal: { name: "Normal", susp: 1, speed: 1, pts: 1 }, hard: { name: "Hard: sharp ears, quick eyes and fast timing", susp: 1.35, speed: 1.15, pts: 1.3 } };
function fillSettings(s) {
  s = s && typeof s === "object" ? s : {};
  for (var k in DEFAULTS) if (!(k in s) || (DEFAULTS[k] !== null && typeof s[k] !== typeof DEFAULTS[k])) s[k] = JSON.parse(JSON.stringify(DEFAULTS[k]));
  if (!DIFF[s.level]) s.level = "normal";
  D.ROLES.forEach(function (r) { if (!s.voices[r.id]) s.voices[r.id] = r.voice; });
  return s;
}
function newPlayer(name, pin, as, holiday) {
  return { id: "p" + Date.now().toString(36) + Math.floor(rng() * 1e6).toString(36), name: name, pin: pin || "", as: D.CHARS[as] ? as : "alice", holiday: HOL[holiday] ? holiday : "none",
    unlocked: 1, stars: {}, best: {}, points: 0, bag: {}, known: {}, read: {}, visited: {}, stats: { pranks: 0, teases: 0, made: 0, caught: 0, levels: 0 },
    daily: null, streak: 0, lastAll: "", lv: null, momHoliday: "", lessons: {}, lessonsVersion: 2, videos: [], license: {} };
}
function fixPlayer(p) {
  if (p.lessonsVersion !== 2) { p.lessons = {}; p.lessonsVersion = 2; }
  if (!p.license) p.license = (p.unlocked > 1 || p.lv || (p.stars && Object.keys(p.stars).length)) ? { twins: "before lessons", samual: "before lessons" } : {};
  var d = newPlayer(p.name || "Player", p.pin, p.as, p.holiday);
  for (var k in d) if (!(k in p) || typeof p[k] !== typeof d[k]) p[k] = d[k];
  if (p.lv && (!ROOM[p.lv.room] || !ROOM[p.lv.tRoom])) p.lv = null;
  p.unlocked = clamp(p.unlocked | 0, 1, LEVELS);
  return p;
}
function newGame(store, plat) {
  store = store && typeof store === "object" ? store : {};
  store.settings = fillSettings(store.settings);
  store.players = store.players && typeof store.players === "object" ? store.players : {};
  for (var id in store.players) store.players[id] = fixPlayer(store.players[id]);
  plat = plat || {};
  if (store.settings.speakMenus === null) store.settings.speakMenus = !!plat.speakMenus;
  return { store: store, S: store.settings, plat: plat, P: null, page: { id: "signin" }, pv: 1, live: null, dirty: false, tease: null };
}
function today(G) { return G.plat.today ? G.plat.today() : dayOf(new Date()); }
function side(P) { return P.as === "samual" ? "samual" : "twins"; }
function holiday(G) { return HOL[(G.P && G.P.holiday) || "none"] || HOL.none; }
function rank(points) { var r = D.RANKS[0][1]; D.RANKS.forEach(function (x) { if (points >= x[0]) r = x[1]; }); return r; }
function nextRank(points) { for (var i = 0; i < D.RANKS.length; i++) if (points < D.RANKS[i][0]) return D.RANKS[i]; return null; }
function totalStars(P) { var n = 0; for (var k in P.stars) n += P.stars[k]; return n; }

// ---- The levels: ten chapters of fifteen ----------------------------------------------------------------------
var PATTERN = ["tool", "tool", "cat", "lab", "tease", "tool", "book", "combo", "cat", "lab", "tool", "score", "tease", "lab", "boss"];
var TOOL_ORDER = ["feather", "whipped", "shaving", "coloring", "water", "ice", "makeup", "shampoo", "mice", "salt", "powder", "alarm", "glitter", "sticky",
  "spider", "googly", "wrap", "whoopee", "kazoo", "string"];
var RECIPE_ORDER = ["rainbowfoam", "arctic", "bluecream", "rainbowice", "colorshampoo", "shampoomice", "saltysundae", "clownkit", "snowpillow", "tickleturbo",
  "glittercard", "spiderparade", "stickydoor", "whoopeedeluxe", "kazooalarm", "foamcannon"];
var ACT_ORDER = ["sleep", "cook", "tv", "music", "nap", "homework", "porch", "snack", "read", "lab", "phone", "games"];
function toolsFor(c) { return TOOL_ORDER.slice(0, Math.min(TOOL_ORDER.length, 6 + 2 * c)); }
function recipesFor(c) { var t = toolsFor(c); return RECIPE_ORDER.filter(function (r) { return t.indexOf(D.RECIPES[r].a) >= 0 && t.indexOf(D.RECIPES[r].b) >= 0; }); }
function catsFor(c) { var seen = {}; toolsFor(c).forEach(function (t) { D.TOOLS[t].cats.forEach(function (k) { if (CAT_WORDS[k]) seen[k] = 1; }); }); return Object.keys(seen); }
function levelDef(n) {
  n = clamp(n | 0, 1, LEVELS);
  var c = Math.floor((n - 1) / 15), k = (n - 1) % 15, r = makeRng(n * 7919 + 101), type = PATTERN[k];
  var tools = toolsFor(c), recipes = recipesFor(c), fresh = tools.slice(-2), goal = { type: type };
  if (type === "tool") goal.tool = n === 1 ? "feather" : n === 2 ? "whipped" : k === 0 ? fresh[0] : k === 1 ? fresh[1] : r.pick(tools);
  else if (type === "cat") goal.cat = r.pick(catsFor(c));
  else if (type === "lab" || type === "book" || type === "boss") {
    var newer = recipes.filter(function (x) { return recipesFor(c - 1).indexOf(x) < 0; });
    goal.recipe = (k === 3 && newer.length) ? newer[0] : (k === 9 && newer.length > 1) ? newer[1] : r.pick(recipes);
    if (type === "book") goal.book = D.BOOKS.filter(function (b) { return b.teaches === goal.recipe; })[0].id;
  } else if (type === "tease") goal.wins = 1;
  else if (type === "combo") goal.count = c >= 5 ? 3 : 2;
  else if (type === "score") goal.pts = 150 + n * 6;
  var act = ACT_ORDER[(n * 3 + c) % ACT_ORDER.length];
  if (n === 1) act = "nap";
  return { n: n, chapter: c, part: k + 1, type: type, goal: goal, act: act, steps: Math.min(10, 4 + Math.floor(n / 20)), alert: 0.85 + n / LEVELS * 0.8,
    speed: 1 + n / LEVELS * 0.6, twin: type === "boss" && c >= 1 ? "twins" : (n % 2 ? "alice" : "amy"), title: "Level " + n + ": " + D.CHAPTERS[c] + ", part " + (k + 1) };
}
function targetFor(P, def) { return P.as === "samual" ? def.twin : "samual"; }
function T(G) { return D.CHARS[G.P.lv.target]; }
function fill(text, tid) {
  var c = D.CHARS[tid];
  return text.replace(/\{T\}/g, c.name).replace(/\{he\}/g, c.he).replace(/\{his\}/g, c.his).replace(/\{him\}/g, c.him)
    .replace(/\{He\}/g, cap(c.he)).replace(/\{His\}/g, cap(c.his))
    .replace(/\{love\}/g, tid === "samual" ? "I love my little sisters" : "I love my big brother");
}
function actRoom(actId, tid) { var a = D.ACTS[actId]; return a.room === "own" ? D.CHARS[tid].room : a.room; }
function actText(actId, tid) { var a = D.ACTS[actId], c = D.CHARS[tid]; return c.name + " " + (c.both ? a.both : tid === "samual" ? a.sam : a.twin); }
// Where they are, unless the words already say it: "on the porch", "in the kitchen".
function whereText(actId, tid) { var t = actText(actId, tid), r = ROOM[actRoom(actId, tid)], w = r.type === "bedroom" || r.type === "bathroom" ? r.short || r.name : r.name.replace(/^the /, "");
  if (t.toLowerCase().indexOf(w.toLowerCase()) >= 0 || (r.type === "music" && /piano|violin/.test(t))) return t; return (r.type === "porch" ? "On " : "In ") + r.name + ", " + t; }
function actSound(actId, tid) { var a = D.ACTS[actId]; return tid === "samual" ? a.sound : (a.twinSound || a.sound); }
function startLevel(G, n, free) {
  var P = G.P, def = levelDef(n), tid = targetFor(P, def);
  if (free) { tid = P.as === "samual" ? rng.pick(["alice", "amy"]) : "samual"; def = levelDef(Math.max(1, P.unlocked)); def.act = rng.pick(ACT_ORDER); }
  var tRoom = actRoom(def.act, tid);
  var me = D.CHARS[P.as].room;
  P.lv = { n: free ? 0 : def.n, free: !!free, room: me === tRoom ? "living" : me, target: tid, tAct: def.act, tRoom: tRoom, searched: {}, pranks: [], teaseWins: 0,
    read: {}, made: {}, points: 0, caught: 0, moves: 0 };
  G.dirty = true;
  var ev = [{ hush: true }];
  var h = holiday(G);
  if (h.jingle) ev.push({ music: h.jingle });
  ev.push(say((free ? "Free play. No mission, no rules. Prank as much as you like. " : def.title + ". ") + whereText(def.act, tid) + ". " + (free ? "" : "Your mission: " + goalText(G) + " " + hintText(G))));
  if (h.mom && (P.momHoliday !== h.id || rng() < 0.3)) { P.momHoliday = h.id; ev.push(say(h.mom, "mom")); ev.push(say(rng.pick(["Of course, there would be pranks anyway.", "They nodded. They smiled. They were already planning.", "Nobody listened. Nobody ever listens."]))); }
  ev.push(say(rng.pick(START_LINES[P.as]), P.as));
  return ev.concat(goRoom(G, P.lv.room, true));
}
var START_LINES = {
  alice: ["I have a plan. I always have a plan.", "Step one: find the stuff. Step two: torment Samual. Step three: giggle.", "This will be scientifically perfect."],
  amy: ["Oh, this is gonna be so good!", "Samual won't know what hit him!", "Let's go, let's go, let's go!"],
  samual: ["Time for some big brother payback.", "My sisters think they're sneaky. I can hear them giggling from here.", "Two sisters. One brother. Bring it on."]
};
var CAUGHT_LINES = {
  samual: ["Nice try! I heard you coming a mile away.", "I can hear you breathing. Caught you!", "Your shoes squeak. Busted!", "Ha! You can't sneak up on these ears."],
  twin: ["Samual! I saw you!", "Busted! Mom! Samual is pranking me again!", "Don't even think about it, mister!", "I knew you were there! I could see your shadow!"]
};

// ---- Goals --------------------------------------------------------------------------------------------------------
function goalText(G) {
  var lv = G.P.lv; if (lv.free) return "Free play: no mission.";
  var g = levelDef(lv.n).goal, t = T(G).name;
  switch (g.type) {
    case "tool": return "Prank " + t + " with " + D.TOOLS[g.tool].name + ".";
    case "cat": return "Prank " + t + " with something " + CAT_WORDS[g.cat] + ".";
    case "lab": return "Make " + D.RECIPES[g.recipe].name + " in the science lab, and prank " + t + " with it.";
    case "book": return "Read the book " + bookById(g.book).title + " in the library, then make what it teaches and prank " + t + " with it.";
    case "tease": return "Win a tease-off against " + t + ".";
    case "combo": return "Pull off " + g.count + " different pranks on " + t + ".";
    case "score": return "Earn " + g.pts + " mischief points in this level.";
    case "boss": return "The chapter finale! Make " + D.RECIPES[g.recipe].name + " in the lab, pull off two pranks on " + t + " with it as one of them, and win a tease-off.";
  }
  return "";
}
function where(itemId) {
  var out = [];
  D.ROOMS.forEach(function (r) { r.spots.forEach(function (s) { if (s.items.indexOf(itemId) >= 0) out.push(s.name + " in " + r.name); }); });
  return out;
}
function hintText(G) {
  var lv = G.P.lv; if (lv.free) return "";
  var g = levelDef(lv.n).goal, P = G.P;
  var have = function (id) { return (P.bag[id] || 0) > 0; };
  var findIt = function (id) { if (have(id)) return "You have " + itemName(id) + " in your bag."; var w = where(id); return "Look for " + itemName(id) + " in " + (w.length ? w[0] : "the house") + "."; };
  if (g.type === "tool") return "Hint: " + findIt(g.tool);
  if (g.type === "cat") { var opts = TOOL_ORDER.filter(function (x) { return D.TOOLS[x].cats.indexOf(g.cat) >= 0; }).map(itemName); return "Hint: " + CAT_WORDS[g.cat] + " things include " + list(opts.slice(0, 4)) + "."; }
  if (g.type === "lab" || g.type === "boss" || g.type === "book") {
    var R = D.RECIPES[g.recipe];
    return "Hint: " + R.name + " is " + itemName(R.a) + " mixed with " + itemName(R.b) + ". " + findIt(R.a) + " " + findIt(R.b) + " The lab is in the basement.";
  }
  if (g.type === "tease") return "Hint: find " + T(G).name + ", then choose Tease. The best comebacks turn the tease right around.";
  if (g.type === "combo") return "Hint: after each prank, " + T(G).name + " goes somewhere else. Follow, and use a different tool each time.";
  if (g.type === "score") return "Hint: lab creations and sneaky, perfect pranks score the most.";
  return "";
}
function goalProgress(G) {
  var lv = G.P.lv; if (lv.free) return "";
  var g = levelDef(lv.n).goal, used = {}; lv.pranks.forEach(function (p) { used[p.item] = 1; });
  if (g.type === "combo") return "Different pranks so far: " + Object.keys(used).length + " of " + g.count + ".";
  if (g.type === "score") return "Points so far: " + lv.points + " of " + g.pts + ".";
  if (g.type === "book") return (lv.read[g.book] ? "You read the book. " : "You have not read the book yet. ") + (used[g.recipe] ? "Done!" : "");
  if (g.type === "boss") return "Lab creation used: " + (used[g.recipe] ? "yes" : "not yet") + ". Pranks: " + lv.pranks.length + " of 2. Tease-off won: " + (lv.teaseWins ? "yes" : "not yet") + ".";
  return goalDone(G) ? "Done!" : "Not done yet.";
}
function goalDone(G) {
  var lv = G.P.lv; if (!lv || lv.free) return false;
  var g = levelDef(lv.n).goal, has = function (f) { return lv.pranks.some(f); };
  switch (g.type) {
    case "tool": return has(function (p) { return p.item === g.tool; });
    case "cat": return has(function (p) { return p.cats.indexOf(g.cat) >= 0; });
    case "lab": return has(function (p) { return p.item === g.recipe; });
    case "book": return !!lv.read[g.book] && has(function (p) { return p.item === g.recipe; });
    case "tease": return lv.teaseWins >= g.wins;
    case "combo": var u = {}; lv.pranks.forEach(function (p) { u[p.item] = 1; }); return Object.keys(u).length >= g.count;
    case "score": return lv.points >= g.pts;
    case "boss": return has(function (p) { return p.item === g.recipe; }) && lv.pranks.length >= 2 && lv.teaseWins >= 1;
  }
  return false;
}
function bookById(id) { return D.BOOKS.filter(function (b) { return b.id === id; })[0]; }

// ---- Daily goals ------------------------------------------------------------------------------------------------------
function ensureDaily(G) {
  var P = G.P, d = today(G); if (!P || (P.daily && P.daily.date === d)) return;
  var r = makeRng(hash(d + P.id)), c = Math.floor((P.unlocked - 1) / 15), tool = r.pick(toolsFor(c));
  var pool = [["levels", "Finish 2 levels", 2], ["pranks", "Pull off 3 pranks", 3], ["tool:" + tool, "Prank someone with " + D.TOOLS[tool].name, 1],
    ["lab", "Make 2 things in the science lab", 2], ["tease", "Win a tease-off", 1], ["books", "Read 2 books in the library", 2], ["rooms", "Visit 12 different rooms", 12],
    ["points", "Earn 600 mischief points", 600], ["stealth", "Finish a prank before anyone gets even a little suspicious", 1], ["lesson", "Pass a lesson with " + D.TEACHERS[side(P)].name, 1]];
  if (P.holiday !== "none") pool.push(["holiday", "Use a holiday surprise from the decorations", 1]);
  P.daily = { date: d, rooms: {}, goals: r.shuffle(pool).slice(0, 3).map(function (x) { return { id: x[0], text: x[1], need: x[2], have: 0, done: false }; }), all: false };
  G.dirty = true;
}
function bump(G, id, amount) {
  ensureDaily(G); var P = G.P, ev = [];
  P.daily.goals.forEach(function (g) {
    if (g.done || g.id !== id) return;
    g.have = Math.min(g.need, g.have + (amount || 1));
    if (g.have >= g.need) { g.done = true; P.points += 100; ev.push(snd("star")); ev.push(say("Daily goal done: " + g.text + ". 100 bonus points!")); }
  });
  if (!P.daily.all && P.daily.goals.every(function (g) { return g.done; })) {
    P.daily.all = true; var y = new Date(); y.setDate(y.getDate() - 1);
    P.streak = P.lastAll === dayOf(y) ? P.streak + 1 : 1; P.lastAll = P.daily.date; P.points += 250;
    ev.push({ music: "win" }); ev.push(say("All three daily goals done! 250 more bonus points. Your streak is " + P.streak + (P.streak === 1 ? " day." : " days in a row.")));
  }
  G.dirty = true;
  return ev;
}
function dailyLines(G) {
  ensureDaily(G); var P = G.P;
  return P.daily.goals.map(function (g, i) { return (i + 1) + ". " + g.text + ": " + (g.done ? "done!" : g.have + " of " + g.need + "."); })
    .concat(["Streak: " + P.streak + (P.streak === 1 ? " day." : " days.") + " Each goal gives 100 points, and all three give 250 more."]);
}

// ---- Pages ---------------------------------------------------------------------------------------------------------------
function go(G, id, extra) { G.page = Object.assign({ id: id }, extra || {}); G.pv++; G.live = null; return []; }
function start(G) {
  var cur = G.store.current && G.store.players[G.store.current];
  if (cur && !cur.pin) { G.P = cur; return home(G, "Welcome back, " + cur.name + "."); }
  return signin(G);
}
function signin(G, note) {
  G.P = null; go(G, "signin", { note: note || "" });
  var n = Object.keys(G.store.players).length;
  return [{ amb: null }, help((note ? note + " " : "") + "Welcome to Tormentt! " + (n ? "Who's playing? Choose your name, or make a new player." : "Make a new player to start."))];
}
function home(G, note) {
  var P = G.P; ensureDaily(G); go(G, "home", { note: note || "" });
  var h = holiday(G), ev = [{ amb: null }];
  if (h.jingle) ev.push({ music: h.jingle });
  var c = D.CHARS[P.as], lv = P.lv;
  ev.push(help((note ? note + " " : "") + P.name + ", playing as " + c.name + ". " + rank(P.points) + ", " + P.points + " points. " + (!licensed(P) ? licenseLine(P) + " Press 1 for your next lesson." : lv ? "You are in the middle of " + (lv.free ? "free play" : "level " + lv.n) + ". Press 1 to go back to it." : "Press 1 to play level " + P.unlocked + ".")));
  return ev;
}
function view(G) {
  var p = G.page, P = G.P, S = G.S, b = function (label, act, key, main) { return { t: "button", label: label, act: act, key: key || null, main: !!main }; };
  var text = function (s) { return { t: "text", text: s }; };
  switch (p.id) {
    case "signin": {
      var items = Object.keys(G.store.players).map(function (id) { var x = G.store.players[id]; return b("Sign in as " + x.name + ": playing as " + D.CHARS[x.as].name + ", level " + x.unlocked + (x.pin ? ", with a PIN" : ""), "signin:" + id); });
      items.push(b("Make a new player", "newplayer", null, !items.length));
      if (items.length > 1) items.push(b("Remove a player", "removeplayers"));
      if (G.plat.canQuit) items.push(b("Quit", "quit"));
      return { id: "signin", title: "Tormentt: who's playing?", lines: [p.note || "", "Twin sisters Alice and Amy, and their big brother Samual, live in a mansion. They torment each other every single day. Sign in to play, and your progress is saved for you."].filter(Boolean), items: items };
    }
    case "pin": { var x = G.store.players[p.who];
      return { id: "pin", title: "Sign in as " + x.name, lines: [p.note || "Type your PIN, then press Enter."], items: [{ t: "entry", id: "pin", label: "PIN", secret: true, submit: "pinok" }, b("Sign in", "pinok", null, true), b("Back", "signinpage")], back: "signinpage" }; }
    case "newplayer":
      return { id: "newplayer", title: "New player", lines: [p.note || "Type your name. A PIN is not needed, but with one, nobody else can play as you."],
        items: [{ t: "entry", id: "name", label: "Your name", submit: "create" }, { t: "entry", id: "pin", label: "PIN (you may leave it empty)", secret: true, submit: "create" },
          { t: "choose", label: "Play as", options: [["alice", "Alice, a twin sister"], ["amy", "Amy, the other twin sister"], ["samual", "Samual, the big brother, who is blind"]], value: p.as || "alice", act: "newas" },
          { t: "choose", label: "Mansion decorations", options: D.HOLIDAYS.map(function (h) { return [h.id, h.name]; }), value: p.holiday || "none", act: "newhol" },
          b("Start playing", "create", null, true), b("Back", "signinpage")], back: "signinpage" };
    case "remove": return { id: "remove", title: "Remove a player", lines: ["Choose who to remove. Their progress is deleted."], items: Object.keys(G.store.players).map(function (id) { return b("Remove " + G.store.players[id].name, "removeask:" + id); }).concat([b("Back", "signinpage")]), back: "signinpage" };
    case "removeask": return { id: "removeask", title: "Remove " + G.store.players[p.who].name + "?", lines: ["All of " + G.store.players[p.who].name + "'s levels, stars and points will be deleted. This cannot be undone."], items: [b("No, keep them", "signinpage", null, true), b("Yes, remove " + G.store.players[p.who].name, "removeyes:" + p.who)], back: "signinpage" };
    case "home": {
      var c = D.CHARS[P.as], lv = P.lv, nr = nextRank(P.points);
      return { id: "home", title: P.name + " in Tormentt", lines: [p.note || "", "Playing as " + c.name + ". " + rank(P.points) + ": " + P.points + " mischief points" + (nr ? ", " + (nr[0] - P.points) + " to " + nr[1] : "") + ". Stars: " + totalStars(P) + " of " + LEVELS * 3 + ". Levels unlocked: " + P.unlocked + " of " + LEVELS + ".", licensed(P) ? "" : licenseLine(P)].filter(Boolean),
        items: [!licensed(P) ? b("1. Earn your Tormenting License: " + (lessonsPassed(P) >= 40 ? "take the exam with Mom" : "lesson " + (nextLesson(P) + 1) + " of 40, with " + D.TEACHERS[side(P)].name), lessonsPassed(P) >= 40 ? "exam" : "lesson:" + nextLesson(P), "1", true)
            : lv ? b("1. Back to " + (lv.free ? "free play" : "level " + lv.n), "resume", "1", true) : b("1. Play level " + P.unlocked + ": " + levelDef(P.unlocked).title.replace(/^Level \d+: /, ""), "play:" + P.unlocked, "1", true),
          b("2. Choose a level", "chapters", "2"),
          { t: "choose", label: "Play as", options: [["alice", "Alice"], ["amy", "Amy"], ["samual", "Samual"]], value: P.as, act: "as" },
          { t: "choose", label: "Mansion decorations", options: D.HOLIDAYS.map(function (h) { return [h.id, h.name]; }), value: P.holiday, act: "holiday" },
          b("3. Daily goals: " + P.daily.goals.filter(function (g) { return g.done; }).length + " of 3 done", "daily", "3"),
          b("4. Free play: explore the mansion, no mission", "free", "4"), b("5. My bag, creations and recipes", "bag", "5"), b("6. Meet the family", "family", "6"),
          b("7. Settings", "settings", "7"), b("8. Help: how to play", "help", "8"),
          b("9. Lessons with " + D.TEACHERS[side(P)].name + ": " + lessonsPassed(P) + " of 40 passed" + (licensed(P) ? ", licensed" : ""), "lessons", "9"), b("0. The Media Center: the jukebox, the sound library and prank replays", "media", "0"), b("Sign out", "signout"), G.plat.canQuit ? b("Quit", "quit") : null].filter(Boolean) };
    }
    case "chapters": return { id: "chapters", title: "Choose a level", lines: ["Ten chapters of fifteen levels. Finish a level to open the next."],
      items: D.CHAPTERS.map(function (name, i) { var from = i * 15 + 1, st = 0; for (var n = from; n < from + 15; n++) st += P.stars[n] || 0; return b("Chapter " + (i + 1) + ": " + name + ", levels " + from + " to " + (from + 14) + (from > P.unlocked ? ", locked" : ", " + st + " of 45 stars"), "chapter:" + i); }).concat([b("Back", "home")]), back: "home" };
    case "chapter": { var from = p.ch * 15 + 1, its = [];
      for (var n = from; n < from + 15; n++) { var d = levelDef(n); its.push(b(n > P.unlocked ? "Level " + n + ", locked" : "Level " + n + ", part " + d.part + ": " + shortGoal(d) + ". " + starWords(P.stars[n] || 0), n > P.unlocked ? "locked" : "play:" + n)); }
      return { id: "chapter", title: "Chapter " + (p.ch + 1) + ": " + D.CHAPTERS[p.ch], lines: [], items: its.concat([b("Back", "chapters")]), back: "chapters" }; }
    case "daily": return { id: "daily", title: "Daily goals for today", lines: dailyLines(G), items: [b("Back", "home", null, true)], back: "home" };
    case "bag": return { id: "bag", title: "My bag", lines: bagLines(P), items: [b("Back", P.lv && p.from === "room" ? "room" : "home", null, true)], back: P.lv && p.from === "room" ? "room" : "home" };
    case "family": return { id: "family", title: "Meet the family", lines: [D.CHARS.alice.about, D.CHARS.amy.about, D.CHARS.samual.about, "Mom, who has given up on asking for one day without pranks.", D.TEACHERS.twins.about, D.TEACHERS.samual.about, "And Wiggins, the butler, who tells the story and has seen everything."], items: [b("Back", "home", null, true)], back: "home" };
    case "help": return { id: "help", title: "How to play Tormentt", lines: D.HELP.split("\n\n").concat(soundGuide()), items: [b("Back", P ? (P.lv && p.from === "room" ? "room" : "home") : "signinpage", null, true)], back: P ? (P.lv && p.from === "room" ? "room" : "home") : "signinpage" };
    case "settings": return settingsView(G, b);
    case "room": return roomView(G, b, text);
    case "walk": return walkView(G, b);
    case "mission": return { id: "mission", title: P.lv.free ? "Free play" : levelDef(P.lv.n).title, lines: [goalText(G), goalProgress(G), hintText(G), whereText(P.lv.tAct, P.lv.target) + "."].filter(Boolean), items: [b("Back", "room", null, true)], back: "room" };
    case "pick": return pickView(G, b);
    case "lab": return labView(G, b);
    case "mix": return mixView(G, b);
    case "books": return { id: "books", title: "The library's books", lines: [P.as === "samual" ? "Your braille shelf has a copy of every book, and you know where each one is." : "Shelves and shelves of books. These ones look useful."],
      items: D.BOOKS.map(function (bk) { return b(bk.title + ", by " + bk.by + (bk.teaches ? ": a lab recipe" : ": tips") + (P.read[bk.id] ? ", read" : ""), "read:" + bk.id); }).concat([b("Back", "room")]), back: "room" };
    case "book": { var bk = bookById(p.book);
      return { id: "book", title: bk.title, lines: [(P.as === "samual" ? "Your fingers read the braille: " : "") + bk.title + ", by " + bk.by + ".", bk.text || bk.tip, bk.teaches ? "You learned the recipe for " + D.RECIPES[bk.teaches].name + "." : ""].filter(Boolean),
        items: [b("Back to the shelves", "books", null, true), b("Back to the library", "room")], back: "books" }; }
    case "tease": return teaseView(G, b);
    case "caught": return { id: "caught", title: "Caught!", lines: [p.text], items: [b("Talk your way out: a tease-off. Win, and you keep " + itemFull(p.item), "teasecaught", null, true), b("Run away, and drop " + itemFull(p.item), "run")], back: "run" };
    case "done": return { id: "done", title: p.title, lines: p.lines, items: [b("Continue", "afterprank", null, true)], back: "afterprank" };
    case "complete": return { id: "complete", title: p.title, lines: p.lines, items: [p.next ? b("Next: level " + p.next, "play:" + p.next, null, true) : null, b("Play this level again", "play:" + p.n), b("Home", "home", null, !p.next)].filter(Boolean), back: "home" };
    case "leave": return { id: "leave", title: "Leave the level?", lines: ["Your bag stays with you. You can come back to this level from the home page, right where you left it, or start it again."], items: [b("Go home, and keep my place", "home", null, true), b("Give up this level", "giveup"), b("Stay", "room")], back: "room" };
    case "prank": case "labwork": case "lesson": return liveView(G);
    case "lessons": return lessonsView(G, b);
    case "quiz": return quizView(G, b);
    case "lessondone": return { id: "lessondone", title: p.title, lines: p.lines, items: [p.exam && p.passed ? b("Home: start tormenting!", "home", null, true) : null, p.next !== undefined ? b("Next: lesson " + (p.next + 1), "lesson:" + p.next, null, true) : null,
      p.exam && !p.passed ? b("Take the exam again", "exam") : null, p.again !== undefined ? b("Try this lesson again", "lesson:" + p.again) : null, b("Back to the lessons", "lessons", null, p.next === undefined && !p.exam)].filter(Boolean), back: "lessons" };
    case "unit": return unitView(G, b);
    case "quizstart": return { id: "quizstart", title: "Questions next", lines: [], items: [b("Start the questions", "quizgo", null, true)], back: "lessons" };
    case "media": return mediaView(G, b);
    case "jukebox": return { id: "jukebox", title: "The jukebox", lines: ["Every tune in the mansion. Choose one to play it."], items: JUKEBOX.map(function (j) { return b(j[1], "tune:" + j[0]); }).concat([b("Back", "media")]), back: "media" };
    case "soundlib": return { id: "soundlib", title: "The sound library", lines: ["Every sound you need to know. Choose one to hear it."], items: D.SOUND_LIBRARY.map(function (x) { return b(x[1], "hear:" + x[0]); }).concat([b("Back", "media")]), back: "media" };
    case "replays": return { id: "replays", title: "Prank replays", lines: [P.videos.length ? "Your latest pranks, newest first. Choose one to watch it again." : "No replays yet. Pull off a prank, and it shows up here."],
      items: P.videos.map(function (v, i) { return b((i + 1) + ". " + D.CHARS[v.as].name + " pranks " + D.CHARS[v.tid].name + " with " + itemName(v.item) + ", " + v.pts + " points", "replay:" + i); }).concat([b("Back", "media")]), back: "media" };
  }
  return { id: "x", title: NAME, lines: [], items: [b("Home", "home")] };
}
// ---- The Media Center ------------------------------------------------------------------------------------------------
var JUKEBOX = D.HOLIDAYS.filter(function (h) { return h.jingle; }).map(function (h) { return [h.jingle, "The " + h.name + " tune"]; }).concat([["win", "The level complete fanfare"], ["tease_win", "The tease-off winner's tune"], ["lose", "The sad trombone"], ["musicbox", "The music box"]]);
function mediaView(G, b) {
  var P = G.P, from = G.page.from === "room" && P.lv ? "room" : "home";
  return { id: "media", title: "The Media Center", lines: [P.as === "samual" ? "You settle into the soft leather seat. The surround speakers hum, ready." : "The giant screen glows. The popcorn machine pops.", "Everything here is for fun. Nothing gets used up."],
    items: [b("1. The jukebox: every tune in the mansion", "jukebox", "1", true), b("2. The sound library: hear every sound and what it means", "soundlib", "2"), b("3. Prank replays: " + P.videos.length + " saved", "replays", "3"), b("Back", from)], back: from };
}
// ---- Lessons, the exam and the Tormenting License -------------------------------------------------------------
// Each side (the twins, or Samual) takes 40 lessons in order, then Mom's Tormenting Sibling Exam. Passing it gives
// that side its Tormenting License, and only then may it play the levels.
var MOM_SAYS = { pass: ["Hm. Good.", "Not bad. Not bad at all.", "Fine. That was good."], fail: ["Hmm. Sloppy.", "That would never fool anyone.", "I've seen better. From your father."] };
function lessonsPassed(P) { var n = 0, l = P.lessons[side(P)] || {}; for (var k in l) if (l[k] >= 0.6) n++; return n; }
function licensed(P) { return !!(P.license && P.license[side(P)]); }
function lessonOpen(P, i) { var l = P.lessons[side(P)] || {}; return i === 0 || l[i - 1] >= 0.6; }
function nextLesson(P) { var l = P.lessons[side(P)] || {}; for (var i = 0; i < 40; i++) if (!(l[i] >= 0.6)) return i; return -1; }
function lessonsFrom(G) { var P = G.P, te = D.TEACHERS[side(P)]; return G.page.from || (P.lv && P.lv.room === te.room ? "room" : "home"); }
function licenseLine(P) { var n = lessonsPassed(P); return licensed(P) ? "You have your official Tormenting License." : n >= 40 ? "All 40 lessons passed! Now take the Tormenting Sibling Exam with Mom to get your Tormenting License." : "You need your Tormenting License before you may torment anyone: pass all 40 lessons, then Mom's Tormenting Sibling Exam. Lessons passed: " + n + " of 40."; }
function lessonsView(G, b) {
  var P = G.P, sd = side(P), te = D.TEACHERS[sd], best = P.lessons[sd] || {}, from = lessonsFrom(G), items = [];
  G.page.from = from;
  D.UNITS.forEach(function (u, ui) { var n = 0; for (var i = ui * 5; i < ui * 5 + 5; i++) if (best[i] >= 0.6) n++;
    items.push(b((ui + 1) + ". " + u.name + ": " + n + " of 5 passed" + (lessonOpen(P, ui * 5) ? "" : ", locked"), "unit:" + ui, String(ui + 1), !licensed(P) && nextLesson(P) >= ui * 5 && nextLesson(P) < ui * 5 + 5)); });
  items.push(b("9. The Tormenting Sibling Exam with Mom" + (licensed(P) ? ", passed: you have your license" : lessonsPassed(P) >= 40 ? "" : ", opens after all 40 lessons"), "exam", "9", lessonsPassed(P) >= 40 && !licensed(P)));
  items.push(b("Back", from === "room" ? "room" : "home"));
  return { id: "lessons", title: "Lessons with " + te.name, lines: [te.about, licenseLine(P), "Forty lessons in eight units of five. Each one opens when you pass the one before it, with a score of 60 or more. Each first pass gives 100 points and a gift."], items: items, back: from === "room" ? "room" : "home" };
}
function unitView(G, b) {
  var P = G.P, sd = side(P), ui = G.page.unit, best = P.lessons[sd] || {}, u = D.UNITS[ui], items = [];
  for (var i = ui * 5; i < ui * 5 + 5; i++) { var l = D.LESSONS[sd][i], sc = best[i];
    items.push(b((i - ui * 5 + 1) + ". Lesson " + (i + 1) + ", " + l.name + (sc === undefined ? (lessonOpen(P, i) ? "" : ", locked") : sc >= 0.6 ? ", passed with " + Math.round(sc * 100) : ", best so far " + Math.round(sc * 100)), "lesson:" + i, String(i - ui * 5 + 1), i === nextLesson(P))); }
  items.push(b("Back", "lessons"));
  return { id: "unit", title: "Unit " + (ui + 1) + ": " + u.name, lines: [], items: items, back: "lessons" };
}
function teacher(P) { return D.TEACHERS[side(P)]; }
function startLesson(G, i) {
  var P = G.P, sd = side(P), les = D.LESSONS[sd][i]; if (!les) return [];
  if (!lessonOpen(P, i)) return [snd("buzzer"), help("That lesson is locked. Pass lesson " + i + " first.")];
  var te = teacher(P), ev = [{ hush: true }, { amb: ROOM[te.room].amb, level: 0.5 }], from = lessonsFrom(G);
  if (!P.lessons[sd]) ev.push(say(te.hello, te.role));
  ev.push(say("Lesson " + (i + 1) + ". " + les.name + ". " + les.say, te.role));
  if (les.quiz && !les.quiz.after) { startQuiz(G, { lesson: i, from: from }, quizItems(G, les.quiz)); return ev.concat(quizRound(G)); }
  return ev.concat(startDrills(G, { lesson: i, drills: les.drills, from: from }));
}
function startExam(G) {
  var P = G.P, sd = side(P);
  if (lessonsPassed(P) < 40) return [snd("buzzer"), help("The exam opens after all 40 lessons. You have passed " + lessonsPassed(P) + ".")];
  var drills = D.EXAM.drills.map(function (d) { return d.t === "sneak" ? Object.assign({}, d, { mode: sd === "twins" ? "ears" : "eyes" }) : d; });
  return [{ hush: true }, { amb: "amb_clock", level: 0.5 }, snd("tease_start", 0, 0.6), say(D.EXAM.hello[sd], "mom"), say("The Tormenting Sibling Exam. First, eight drills: a sneak, then every kind of prank, then the lab. Then comebacks, and the Prank Rules. You need seventy to pass.")]
    .concat(startDrills(G, { exam: true, drills: drills, from: lessonsFrom(G) }));
}
function startDrills(G, o) {
  var L = { kind: "lesson", lesson: o.lesson, exam: !!o.exam, drills: o.drills, i: -1, qs: [], phase: "intro", t: 0, rng: makeRng((Date.now() & 0x7fffffff) || 9), speed: DIFF[G.S.level].speed, alert: DIFF[G.S.level].susp, from: o.from };
  go(G, "lesson", { from: o.from }); G.live = L;
  return nextDrill(G, L);
}
function quizItems(G, q) {
  var sd = side(G.P), items = [], bank = D.TEASES[sd === "twins" ? "atTwin" : "atSam"], rs = D.rulesFor(sd);
  if (q.teases !== undefined) { var idx = q.exam ? rng.shuffle(bank.map(function (_, k) { return k; })).slice(0, q.teases) : [0, 1, 2].map(function (k) { return (q.from + k) % bank.length; });
    idx.forEach(function (k) { items.push({ kind: "tease", tz: bank[k] }); }); }
  if (q.rules !== undefined) (q.exam ? rng.shuffle(rs).slice(0, q.rules) : rs.slice(q.rules, q.rules + (q.n || 5))).forEach(function (r) { items.push({ kind: "rule", r: r }); });
  return items;
}
function startQuiz(G, o, items) { G.quiz = { lesson: o.lesson, exam: !!o.exam, from: o.from, items: items, round: 0, good: 0, last: "", drillScore: o.drillScore === undefined ? null : o.drillScore }; go(G, "quiz", { from: o.from }); }
function examiner(G) { return G.quiz && G.quiz.exam || (G.live && G.live.exam) ? "mom" : teacher(G.P).role; }
function examinerName(G) { return examiner(G) === "mom" ? "Mom" : teacher(G.P).name; }
function drillInstr(G, L) {
  var d = L.drills[L.i]; if (!d) return "";
  if (d.t === "sneak") return (d.mode === "ears" ? "Sneak " + d.steps + " steps with Up arrow. Move only while he snores. Freeze in the quiet." : "Sneak " + d.steps + " steps with Up arrow. Freeze when you hear the chair creak and the hm.") + (d.creaks ? " Step around squeaky boards with the opposite arrow." : "");
  return (d.name ? d.name + ". " : "") + (d.lr ? INSTR.aimLR : INSTR[d.style]);
}
function nextDrill(G, L) {
  L.i++; var d = L.drills[L.i];
  if (!d) return endDrills(G, L);
  L.phase = "intro"; L.t = 0; L.strike = null; L.d = d;
  var sp = L.speed * (d.speed || 1);
  if (d.t === "sneak") { Object.assign(L, { mode: d.mode, need: d.steps, done: 0, susp: 0, cover: false, coverAt: 0.5, look: false, lookAt: 2.5, creak: null, creaks: d.creaks || 0, sound: d.mode === "ears" ? "snore" : "chatter", loud: d.mode === "ears" ? 1.8 : 2.4, speed: sp }); }
  else L.strike = newStrike(d.style, { speed: sp, rng: L.rng, lr: d.lr, len: d.lr ? 6 : d.len });
  return [say((L.drills.length > 1 ? "Drill " + (L.i + 1) + " of " + L.drills.length + ". " : "") + drillInstr(G, L), "narrator")];
}
function lessonTick(G, L, dt, busy) {
  if (L.phase === "intro") { if (!busy && L.t > 0.5) { L.phase = L.d.t === "sneak" ? "sneak" : "strike"; L.t = 0; } return []; }
  if (L.phase === "sneak") { var ev = sneakTick(L, dt); return L.susp >= 100 ? ev.concat(drillDone(G, L, 0, "They would have caught you!")) : ev; }
  if (L.phase === "strike") { var e2 = strikeTick(L.strike, dt); return L.strike.done ? e2.concat(drillDone(G, L, L.strike.q)) : e2; }
  if (L.phase === "between") { if (!busy && L.t > 0.6) return nextDrill(G, L); return []; }
  if (L.phase === "over") { if (!busy && L.t > 0.8) { var p = L.after; G.live = null;
    if (p.id === "quizstart") { startQuiz(G, p, quizItems(G, p.exam ? Object.assign({ exam: true }, D.EXAM.quiz) : D.LESSONS[side(G.P)][p.lesson].quiz)); return quizRound(G); }
    go(G, p.id, p); return [{ amb: G.P.lv ? ROOM[G.P.lv.room].amb : null, level: 1 }].concat(p.ev || []); } }
  return [];
}
function drillDone(G, L, q, why) {
  var who = L.exam ? "mom" : teacher(G.P).role, lines = L.exam ? MOM_SAYS : teacher(G.P);
  L.qs.push(clamp(q, 0, 1)); L.phase = "between"; L.t = 0;
  return [snd(q >= 0.6 ? "good" : "bad"), say((why ? why + " " : "") + "You scored " + Math.round(q * 100) + ". " + rng.pick(q >= 0.6 ? lines.pass : lines.fail), who)];
}
function lessonKey(G, L, k) {
  if (L.phase === "over") return [];
  if (k === "escape") { G.live = null; go(G, "lessons", { from: L.from }); return [{ hush: true }, help(L.exam ? "You leave the exam. Come back any time." : "You leave the lesson. Come back any time.")]; }
  if (k === "r") return [{ hush: true }, say(drillInstr(G, L), "narrator", true)];
  if (k === "s") return [help((L.exam ? "The exam" : "Lesson " + (L.lesson + 1)) + ", drill " + (L.i + 1) + " of " + L.drills.length + ". " + (L.phase === "sneak" ? (L.need - L.done) + " steps to go, " + suspWord(L.susp) + "." : ""))];
  if (L.phase === "sneak") {
    if (k === "up") { var ev = stepCore(G, L); if (L.susp >= 100) return ev.concat(drillDone(G, L, 0, "They would have caught you!")); if (L.done >= L.need) return ev.concat(snd("arrive", 0, 0.6), drillDone(G, L, 1 - L.susp / 100)); return ev.concat(maybeCreak(L)); }
    if (k === "left" || k === "right") { var e3 = sideKey(L, k); return L.susp >= 100 ? e3.concat(drillDone(G, L, 0, "They would have caught you!")) : e3; }
    return [];
  }
  if (L.phase === "strike") { var e4 = strikeKey(L.strike, k); return L.strike.done ? e4.concat(drillDone(G, L, L.strike.q)) : e4; }
  return [];
}
// The drills are over: on to the quiz part, or the result.
function endDrills(G, L) {
  var avg = L.qs.reduce(function (a, b) { return a + b; }, 0) / Math.max(1, L.qs.length);
  var les = L.exam ? null : D.LESSONS[side(G.P)][L.lesson], q = L.exam ? Object.assign({ exam: true }, D.EXAM.quiz) : les && les.quiz;
  L.phase = "over"; L.t = 0;
  if (q) { L.after = { id: "quizstart", drillScore: avg, lesson: L.lesson, exam: L.exam, from: L.from }; return [say("The drills are done: " + Math.round(avg * 100) + ". Now the questions.", L.exam ? "mom" : teacher(G.P).role)]; }
  var r = lessonResult(G, L.lesson, avg); L.after = r; return r.ev;
}
function lessonResult(G, i, score) {
  var P = G.P, sd = side(P), les = D.LESSONS[sd][i], te = teacher(P), best = P.lessons[sd] = P.lessons[sd] || {}, was = best[i], ev = [], lines = [];
  var passed = score >= 0.6, firstPass = passed && !(was >= 0.6);
  best[i] = Math.max(was || 0, score); G.dirty = true;
  lines.push("You scored " + Math.round(score * 100) + ". " + (passed ? "You passed!" : "You need 60 to pass. Try again!"));
  if (firstPass) {
    var gift = D.LESSON_GIFTS[i % D.LESSON_GIFTS.length]; P.points += 100; P.bag[gift] = Math.min(9, (P.bag[gift] || 0) + 1);
    lines.push("Plus 100 mischief points, and " + te.name + " gives you " + D.TOOLS[gift].name + " for your bag.");
    if (i < 39) lines.push("Lesson " + (i + 2) + " is open.");
  }
  if (passed) ev = ev.concat(bump(G, "lesson"));
  if (firstPass && lessonsPassed(P) >= 40) lines.push("You passed all forty lessons! " + te.name + " hands you a diploma. Now take the Tormenting Sibling Exam with Mom, to get your Tormenting License.");
  ev.unshift({ music: passed ? "tease_win" : null }, say(lines.join(" "), te.role));
  return { id: "lessondone", title: "Lesson " + (i + 1) + ", " + les.name + (passed ? ": passed!" : ": not yet"), lines: lines, again: i, next: passed && i < 39 ? i + 1 : undefined, ev: ev };
}
function examResult(G, score) {
  var P = G.P, sd = side(P), passed = score >= 0.7, ev = [], lines = ["Your exam score: " + Math.round(score * 100) + ". " + (passed ? "You passed!" : "You need 70.")];
  if (passed) {
    var first = !P.license[sd]; P.license[sd] = today(G); G.dirty = true;
    if (first) { P.points += 500; lines.push("Plus 500 mischief points."); }
    lines.push(D.EXAM.pass[sd]);
    ev.push({ music: "win" }, snd("stars3"), say(lines[0], "narrator"), say(D.EXAM.pass[sd], "mom"), say(sd === "twins" ? "We did it! We're official!" : "Official. Licensed. Look out, sisters.", sd === "twins" ? "alice" : "samual"));
    if (sd === "twins") ev.push(say("Samual, watch your back!", "amy"));
  } else { lines.push(D.EXAM.fail); ev.push(snd("lose"), say(lines[0] + " " + D.EXAM.fail, "mom")); }
  return { id: "lessondone", title: passed ? "You have your Tormenting License!" : "The exam: not yet", lines: lines, exam: true, passed: passed, ev: ev };
}
function quizRound(G) {
  var x = G.quiz, it = x.items[x.round], who = examiner(G); G.pv++;
  if (it.kind === "tease") { x.cur = { kind: "tease", t: it.tz.t, opts: rng.shuffle([["good", it.tz.good], ["ok", it.tz.ok], ["bad", it.tz.bad]]) }; return [say(it.tz.t, who)]; }
  x.cur = { kind: "rule", r: it.r, t: "Is this okay? " + it.r.q, opts: [["yes", "Yes, that's safe and fun"], ["no", "No, that's not okay"]] };
  return [say(x.cur.t, who)];
}
function quizView(G, b) {
  var x = G.quiz, from = x.exam ? "The exam" : "Lesson " + (x.lesson + 1);
  return { id: "quiz", title: from + ": question " + (x.round + 1) + " of " + x.items.length, lines: [x.last, x.cur.kind === "tease" ? examinerName(G) + " says: " + x.cur.t : examinerName(G) + " asks: " + x.cur.t, x.cur.kind === "tease" ? "Choose the best comeback." : "Choose yes or no."].filter(Boolean),
    items: x.cur.opts.map(function (o, i) { return b((i + 1) + ". " + o[1], "quizpick:" + i, String(i + 1)); }).concat([b("Leave", "lessons")]), back: "lessons" };
}
function quizPick(G, i) {
  var x = G.quiz, o = x.cur.opts[i], who = examiner(G); if (!o) return [];
  var ev = [{ hush: true }];
  if (x.cur.kind === "tease") {
    ev.push(say(o[1], G.P.as));
    if (o[0] === "good") { x.good++; x.last = "Yes! You turned it right around."; ev.push(snd("crowd_ooh"), say(rng.pick(["Yes! You turned it right around.", "Ooh, that's the one. Right back at them."]), who)); }
    else if (o[0] === "ok") { x.last = "Fine, but it doesn't bite back."; ev.push(snd("shrug"), say("That's fine, but it doesn't bite back. Turn their words around.", who)); }
    else { x.last = "Never just say no!"; ev.push(snd("buzzer"), say("Never just say no. That's the weakest comeback of all.", who)); }
  } else {
    var right = (o[0] === "yes") === x.cur.r.ok;
    if (right) x.good++;
    x.last = (right ? "Right. " : "Not quite. ") + x.cur.r.why;
    ev.push(snd(right ? "good" : "bad"), say(x.last, who));
  }
  x.round++;
  if (x.round < x.items.length) return ev.concat(quizRound(G));
  var qs = x.good / x.items.length, score = x.drillScore === null ? qs : (x.exam ? x.drillScore * 0.6 + qs * 0.4 : (x.drillScore + qs) / 2);
  var r = x.exam ? examResult(G, score) : lessonResult(G, x.lesson, score); G.quiz = null; go(G, "lessondone", r);
  return ev.concat(r.ev);
}
function starWords(n) { return n ? n + (n === 1 ? " star." : " stars.") : "Not done yet."; }
function shortGoal(d) {
  var g = d.goal;
  switch (g.type) {
    case "tool": return "use " + D.TOOLS[g.tool].short; case "cat": return "something " + CAT_WORDS[g.cat]; case "lab": return "make " + D.RECIPES[g.recipe].name;
    case "book": return "read and make " + D.RECIPES[g.recipe].name; case "tease": return "a tease-off"; case "combo": return g.count + " different pranks";
    case "score": return g.pts + " points"; case "boss": return "the chapter finale";
  }
  return "";
}
function soundGuide() { var g = typeof TS !== "undefined" ? TS.GUIDE : null; if (!g) return []; return ["The sounds: " + Object.keys(g).map(function (k) { return g[k]; }).join("; ") + "."]; }
function bagLines(P) {
  var tools = Object.keys(P.bag).filter(function (k) { return P.bag[k] > 0 && D.TOOLS[k]; }), made = Object.keys(P.bag).filter(function (k) { return P.bag[k] > 0 && D.RECIPES[k]; });
  var known = Object.keys(P.known).filter(function (k) { return D.RECIPES[k]; });
  return [tools.length ? "Tools: " + tools.map(function (k) { return itemName(k) + (P.bag[k] > 1 ? ", " + P.bag[k] : ""); }).join("; ") + "." : "No tools yet. Search the rooms!",
    made.length ? "Lab creations: " + made.map(function (k) { return D.RECIPES[k].name + (P.bag[k] > 1 ? ", " + P.bag[k] : ""); }).join("; ") + "." : "No lab creations yet.",
    known.length ? "Recipes you know: " + known.map(function (k) { var R = D.RECIPES[k]; return R.name + " (" + itemName(R.a) + " and " + itemName(R.b) + ")"; }).join("; ") + "." : "You don't know any recipes yet. The library's books have them, and some rooms give you ideas.",
    "Pranks pulled: " + P.stats.pranks + ". Tease-offs won: " + P.stats.teases + ". Lab creations made: " + P.stats.made + ". Times caught: " + P.stats.caught + "."];
}
function settingsView(G, b) {
  var S = G.S, pl = G.plat, items = [
    { t: "choose", label: "How hard", options: Object.keys(DIFF).map(function (k) { return [k, DIFF[k].name]; }), value: S.level, act: "set:level" },
    { t: "check", label: "Characters and the narrator speak", value: S.voicesOn, act: "set:voicesOn" },
    { t: "check", label: "The narrator describes each room you walk into", value: S.describe, act: "set:describe" }];
  if (pl.piper) items.push({ t: "check", label: "Use the natural AI voices (Piper). Each one downloads the first time, about 60 MB.", value: S.piper, act: "set:piper" });
  else if (pl.piperMissing) items.push({ t: "text", text: "The natural AI voices (Piper) are not installed, so your computer's voices are used. Run the Linux installer again to add them." });
  D.ROLES.forEach(function (r) {
    if (pl.piper) items.push({ t: "choose", label: r.name + ": voice", options: D.PIPER_VOICES, value: S.voices[r.id], act: "voice:" + r.id });
    else if (pl.phoneVoices && pl.phoneVoices.length) items.push({ t: "choose", label: r.name + ": voice", options: [["", "The phone's own voice"]].concat(pl.phoneVoices), value: S.phoneVoices[r.id] || "", act: "phonevoice:" + r.id });
  });
  items.push({ t: "choose", label: "How fast the characters talk", options: [["0.85", "Slow"], ["1", "Normal"], ["1.15", "Fast"], ["1.3", "Very fast"]], value: String(S.voiceRate), act: "setn:voiceRate" },
    { t: "check", label: "Sound effects", value: S.sounds, act: "set:sounds" },
    { t: "choose", label: "Sound volume", options: [["50", "Quiet"], ["70", "Medium"], ["85", "Loud"], ["100", "Loudest"]], value: String(S.volume), act: "setn:volume" },
    { t: "check", label: "Room sounds: the fire, the fridge, the crickets", value: S.ambience, act: "set:ambience" },
    { t: "choose", label: "Room sound volume", options: [["20", "Quiet"], ["40", "Medium"], ["60", "Loud"]], value: String(S.ambVolume), act: "setn:ambVolume" },
    { t: "check", label: "Holiday music", value: S.music, act: "set:music" },
    { t: "check", label: "App voice reads help and menus (turn off if your screen reader does)", value: S.speech, act: "set:speech" });
  if (pl.speakMenusOption) items.push({ t: "check", label: "Read buttons aloud as I move", value: S.speakMenus, act: "set:speakMenus" });
  items.push({ t: "check", label: "Show the pictures", value: S.pictures, act: "set:pictures" }, { t: "check", label: "Large text", value: S.large, act: "set:large" },
    { t: "check", label: "High contrast", value: S.contrast, act: "set:contrast" }, b("Back", G.P ? "home" : "signinpage"));
  return { id: "settings", title: "Settings", lines: ["Changes are saved by themselves."], items: items, back: G.P ? "home" : "signinpage" };
}

// ---- Rooms --------------------------------------------------------------------------------------------------------------
function decor(G, room) {
  var h = holiday(G); if (h.id === "none") return "";
  var arr = G.P.as === "samual" ? h.sense : h.sight, i = hash(room.id) % arr.length;
  return cap(h.short) + " decorations: " + arr[i] + ".";
}
function spotsOf(G, room) {
  var sp = room.spots.slice(), h = holiday(G);
  if (h.spot && h.spot.room === room.id) sp.push({ name: h.spot.name, items: [h.spot.item], holiday: true });
  return sp;
}
function peopleLine(G, room) {
  var lv = G.P.lv; if (lv.tRoom !== room.id) return "";
  return actText(lv.tAct, lv.target) + ".";
}
function roomDesc(G, room) { return (G.P.as === "samual" ? room.sense : room.sight); }
function goRoom(G, id, first) {
  var P = G.P, lv = P.lv, room = ROOM[id], from = ROOM[lv.room], ev = [];
  if (!first) {
    lv.moves++;
    ev.push(snd("door", 0, 0.7));
    if (from.floor !== room.floor) ev.push(snd(P.as === "samual" ? "stairs_cane" : "stairs"));
    ev.push(snd((P.as === "samual" ? "cane_" : "step_") + room.step));
  }
  lv.room = id; P.visited[id] = 1; ensureDaily(G);
  if (!P.daily.rooms[id]) { P.daily.rooms[id] = 1; ev = ev.concat(bump(G, "rooms")); }
  go(G, "room");
  ev.push({ amb: room.amb, level: 1 });
  var h = holiday(G); if (h.sfx && rng() < 0.5) ev.push(snd(h.sfx, rng() * 1.2 - 0.6, 0.6));
  var words = [cap(room.name) + "."]; if (G.S.describe) { words.push(roomDesc(G, room)); var dc = decor(G, room); if (dc) words.push(dc); }
  var pl = peopleLine(G, room); if (pl) words.push(pl);
  ev.push(say(words.join(" ")));
  G.dirty = true;
  return ev;
}
function roomView(G, b, text) {
  var P = G.P, lv = P.lv, room = ROOM[lv.room], here = lv.tRoom === room.id, t = T(G).name, items = [], spots = spotsOf(G, room);
  if (here) { items.push(b("P. Prank " + t, "pick", "p", true)); items.push(b("T. Tease " + t + ": a tease-off", "teasestart", "t")); }
  if (room.lab) items.push(b("L. Use the lab bench: mix two things", "lab", "l", !here));
  if (room.books) items.push(b("L. Browse the bookshelves", "books", "l", !here));
  if (room.media) items.push(b("L. Use the Media Center: the jukebox, the sound library and prank replays", "mediaroom", "l", !here));
  if (room.school && room.school === side(P)) items.push(b("L. Take a lesson with " + D.TEACHERS[room.school].name, "lessonsroom", "l", !here));
  spots.forEach(function (s, i) { var done = lv.searched[room.id + ":" + i]; items.push(b((i + 1) + ". " + (P.as === "samual" ? "Feel around " : "Search ") + s.name + (done ? ", searched" : ""), "search:" + i, String(i + 1))); });
  items.push(b("W. Walk to another room", "walk", "w", !here && !room.lab && !room.books), b("B. My bag", "bagroom", "b"), b("M. Mission: " + (lv.free ? "free play" : shortGoal(levelDef(lv.n))), "mission", "m"),
    b("Help", "helproom"), b("Leave the level", "leave"));
  var lines = [roomDesc(G, room), room.school && room.school !== side(P) ? (room.school === "twins" ? "Grandma Rose looks up from her knitting. Only the twins take lessons here, young man. Shoo!" : "Uncle Rex waves at you. Sorry, girls. Only Samual takes lessons here. Big brother business.") : "", decor(G, room), here ? peopleLine(G, room) : (T(G).name + " is in " + ROOM[lv.tRoom].name + ".")].filter(Boolean);
  return { id: "room", title: cap(room.name) + ", " + D.FLOORS.filter(function (f) { return f.n === room.floor; })[0].name, lines: lines, items: items, back: "leave", scene: scene(G) };
}
function walkView(G, b) {
  var P = G.P, lv = P.lv, here = ROOM[lv.room], floor = G.page.floor === undefined ? here.floor : G.page.floor, items = [];
  D.ROOMS.forEach(function (r) { if (r.floor === floor && r.id !== here.id) items.push(b(cap(r.name) + (lv.tRoom === r.id ? ", " + T(G).name + " is here" : ""), "go:" + r.id, null, lv.tRoom === r.id)); });
  D.FLOORS.forEach(function (f) { if (f.n !== floor) items.push(b("Take the stairs to " + f.name + (lv.tRoom && ROOM[lv.tRoom].floor === f.n ? ", where " + T(G).name + " is" : ""), "floor:" + f.n)); });
  items.push(b("Stay here", "room"));
  return { id: "walk", title: "Walk: " + D.FLOORS.filter(function (f) { return f.n === floor; })[0].name, lines: [T(G).name + " is in " + ROOM[lv.tRoom].name + "."], items: items, back: "room" };
}
function search(G, i) {
  var P = G.P, lv = P.lv, room = ROOM[lv.room], s = spotsOf(G, room)[i]; if (!s) return [];
  var key = room.id + ":" + i, sam = P.as === "samual", ev = [];
  if (lv.searched[key]) return [snd("rummage", 0, 0.4), say("You already searched " + s.name + ". Things come back for the next level.")];
  lv.searched[key] = 1; G.dirty = true;
  ev.push(snd(/fridge|freezer|cooler/.test(s.name) ? "fridge_open" : /drawer|cabinet|desk|dresser|chest|case/.test(s.name) ? "drawer" : "rummage"));
  var found = s.items.filter(function (id) { return item(id); });
  var words = [(sam ? "You feel around " : "You search ") + s.name + "."];
  if (found.length) {
    found.forEach(function (id) { P.bag[id] = Math.min(9, (P.bag[id] || 0) + 1); });
    words.push("You found " + list(found.map(function (id) { return D.TOOLS[id].name; })) + "!" + (s.holiday ? " A holiday surprise!" : ""));
    ev.push(snd("found"));
  } else words.push(s.empty || "Nothing useful here.");
  if (s.idea && !P.known[s.idea]) { P.known[s.idea] = 1; var R = D.RECIPES[s.idea]; words.push("And you get an idea! " + cap(itemName(R.a)) + " mixed with " + itemName(R.b) + " in the lab would make " + R.name + "!"); ev.push(snd("idea")); }
  ev.push(say(words.join(" ")));
  return ev;
}

// ---- Choosing a prank -------------------------------------------------------------------------------------------------------
function usable(P) { return Object.keys(P.bag).filter(function (k) { return P.bag[k] > 0 && item(k); }).sort(function (a, b) { return (D.RECIPES[b] ? 1 : 0) - (D.RECIPES[a] ? 1 : 0); }); }
function pickView(G, b) {
  var P = G.P, ids = usable(P), t = T(G).name, its = ids.map(function (id) { var x = item(id); return b(cap(itemName(id)) + (P.bag[id] > 1 ? ", " + P.bag[id] + " in your bag" : "") + ": " + STYLE_WORDS[x.style], "prank:" + id); });
  return { id: "pick", title: "Prank " + t + " with what?", lines: [ids.length ? "Choose what to use. It gets used up." : "Your bag is empty! Search the rooms for tools first."], items: its.concat([b("Back", "room", null, !ids.length)]), back: "room" };
}

// ---- The real-time parts: sneaking, and doing it -------------------------------------------------------------------------------
var INSTR = {
  timing: "Listen to the rising tone, and press Space right at the top, when you hear the ding.",
  tap: "When you hear go, press Space as fast as you can, until the bell.",
  aim: "Press the arrow key for each beep: Left arrow for a beep on the left, Right arrow for a beep on the right, and Up arrow for a high beep in the middle.",
  aimLR: "Press Left arrow for a beep on the left, and Right arrow for a beep on the right.",
  hold: "Hold Space down, and let go right when you hear the ding. On a touch screen, press Do it once to start and once to stop."
};
function newStrike(style, o) {
  var s = { style: style, t: 0, q: 0, done: false, pen: 0, speed: o.speed, lr: !!o.lr };
  if (style === "timing") { s.T = 1.7 / o.speed; s.win = 0.5 / Math.sqrt(o.speed); s.tone = -1; s.dinged = false; s.wait = 0.4; }
  if (style === "tap") { s.T = 3.2; s.need = Math.round(10 * o.speed); s.taps = 0; s.go = false; s.wait = 0.5; }
  if (style === "aim") { s.len = o.len || Math.min(6, 3 + Math.floor(o.speed * 1.5 - 1)); s.seq = []; for (var i = 0; i < s.len; i++) s.seq.push(o.lr ? (i % 2 ? 1 : -1) : o.rng.pick([-1, 0, 1])); s.i = 0; s.hits = 0; s.cueAt = 0.5; s.win = 1.5 / o.speed; s.cue = null; }
  if (style === "hold") { s.fill = 1.3 + o.rng() * 0.9; s.holding = false; s.h0 = 0; s.dinged = false; s.tone = -1; }
  return s;
}
function finish(s, q) { s.q = clamp(q, 0, 1); s.done = true; }
function strikeTick(s, dt) {
  var ev = []; if (s.done) return ev; s.t += dt;
  if (s.style === "timing") {
    var t = s.t - s.wait; if (t < 0) return ev;
    var pos = t / s.T, step = Math.floor(pos * 12);
    if (pos < 1 && step > s.tone) { s.tone = step; ev.push({ tone: pos }); }
    if (pos >= 1 && !s.dinged) { s.dinged = true; ev.push(snd("ding")); }
    if (t > s.T + s.win) { s.pen += 15; finish(s, 0.1); ev.push(snd("miss")); }
  } else if (s.style === "tap") {
    if (!s.go && s.t >= s.wait) { s.go = true; s.t0 = s.t; ev.push(snd("go")); }
    if (s.go && s.t - s.t0 >= s.T) { finish(s, s.taps / s.need); ev.push(snd("bell_end")); }
  } else if (s.style === "aim") {
    if (!s.cue && s.t >= s.cueAt) { s.cue = { dir: s.seq[s.i], at: s.t }; ev.push(snd(s.cue.dir === 0 ? "beep_mid" : "beep", s.cue.dir * 0.9)); }
    if (s.cue && s.t - s.cue.at > s.win) { ev.push(snd("miss")); nextCue(s); }
  } else if (s.style === "hold") {
    if (!s.holding) { if (s.t > 8) { finish(s, 0); ev.push(snd("miss")); } return ev; }
    var h = s.t - s.h0, st = Math.floor(h / s.fill * 12);
    if (h < s.fill && st > s.tone) { s.tone = st; ev.push({ tone: h / s.fill }); }
    if (h >= s.fill && !s.dinged) { s.dinged = true; ev.push(snd("ding")); }
    if (h > s.fill + 0.9) { s.pen += 10; finish(s, 0.1); ev.push(snd("overflow")); }
  }
  return ev;
}
function nextCue(s) { s.i++; s.cue = null; s.cueAt = s.t + 0.5 / s.speed; if (s.i >= s.len) finish(s, s.hits / s.len); }
function strikeKey(s, k) {
  var ev = []; if (s.done) return ev;
  if (s.style === "timing" && k === "space") {
    var t = s.t - s.wait; if (t < 0) return ev;
    finish(s, t < s.T ? 1 - (s.T - t) / (s.T * 0.5) : 1 - (t - s.T) / s.win * 0.5);
  } else if (s.style === "tap" && k === "space") { if (s.go) { s.taps++; ev.push(snd("tap", rng() * 0.6 - 0.3, 0.7)); } }
  else if (s.style === "aim" && (k === "left" || k === "right" || k === "up")) {
    if (!s.cue) return ev;
    var dir = k === "left" ? -1 : k === "right" ? 1 : 0;
    if (dir === s.cue.dir) { s.hits++; ev.push(snd("good", dir * 0.6)); } else { s.pen += 8; ev.push(snd("bad")); }
    nextCue(s);
  } else if (s.style === "hold") {
    if (k === "space" && !s.holding) { s.holding = true; s.h0 = s.t; ev.push(snd("hold_start", 0, 0.5)); }
    else if ((k === "spaceUp" || k === "space") && s.holding) { var d = Math.abs(s.t - s.h0 - s.fill); finish(s, 1 - d / 0.7); }
  }
  return ev;
}
function quality(q) { return q >= 0.85 ? "Perfect!" : q >= 0.6 ? "Nicely done." : q >= 0.3 ? "Sloppy, but it works." : "Oops. That barely worked."; }

function startPrank(G, id) {
  var P = G.P, lv = P.lv, x = item(id); if (!x || !(P.bag[id] > 0)) return [];
  P.bag[id]--; G.dirty = true;
  var tid = lv.target, d = levelDef(lv.n || P.unlocked), df = DIFF[G.S.level];
  var L = { kind: "prank", item: id, mode: tid === "samual" ? "ears" : "eyes", phase: "intro", t: 0, need: d.steps, done: 0, susp: 0, alert: d.alert * df.susp * (tid === "twins" ? 1.2 : 1),
    speed: d.speed * df.speed, cover: false, coverAt: 0.8, look: false, lookAt: 3, creak: null, strike: null, ev: [], said50: false, said75: false, rng: makeRng((Date.now() & 0x7fffffff) || 3), level: d.n, tname: T(G).name, sound: actSound(lv.tAct, tid), loud: D.ACTS[lv.tAct].loud, creaks: d.n >= 3 ? 0.3 : 0 };
  go(G, "prank"); G.live = L;
  var ev = [{ hush: true }, { amb: ROOM[lv.room].amb, level: 0.45 }, say(rng.pick(SNEAK_LINES[P.as]), P.as)];
  ev.push(say(sneakInstr(G, L, d.n <= 3)));
  return ev;
}
var SNEAK_LINES = { alice: ["Shh. Tiptoe time.", "Quiet as a mouse. A very sneaky mouse."], amy: ["Shh shh shh. Okay. Okay. Going.", "Sneaky Amy, activate."], samual: ["Cane folded. Ears open. Let's do this.", "They'll never hear me coming."] };
function sneakInstr(G, L, full) {
  var t = T(G).name;
  if (L.mode === "ears") return "Sneak up on " + t + ": " + L.need + " steps. " + (full ? "Samual has amazing ears. Press Up arrow to step only while he is making noise. When it goes quiet, freeze. If a floorboard creaks on one side, step around it with the opposite arrow. " : "Move while he's noisy, freeze when it's quiet. ") + "Press R to hear this again.";
  return "Sneak up on " + t + ": " + L.need + " steps. " + (full ? "Your sisters can see you. When you hear a chair creak and someone say hm, they are looking around: freeze until they go back to what they were doing. Press Up arrow to step. If a floorboard creaks on one side, step around it with the opposite arrow. " : "Step with Up arrow, and freeze when they look around. ") + "Press R to hear this again.";
}
function suspWord(s) { return s < 25 ? "not suspicious at all" : s < 50 ? "a little suspicious" : s < 75 ? "very suspicious" : "about to catch you"; }
function liveTick(G, dt, busy) {
  var L = G.live; if (!L) return [];
  L.t += dt; var ev = [];
  if (L.kind === "lab") return labTick(G, L, dt, busy);
  if (L.kind === "lesson") return lessonTick(G, L, dt, busy);
  if (L.phase === "intro") { if (!busy && L.t > 0.6) { L.phase = "sneak"; L.t = 0; L.coverAt = 0.5; } return ev; }
  if (L.phase === "sneak") return sneakTick(L, dt).concat(checkSusp(G, L));
  if (L.phase === "strikeIntro") { if (!busy && L.t > 0.3) { L.phase = "strike"; L.t = 0; } return ev; }
  if (L.phase === "strike") {
    ev = ev.concat(strikeTick(L.strike, dt));
    if (L.strike.done) ev = ev.concat(prankResult(G, L));
    return ev;
  }
  if (L.phase === "over") { if (!busy && L.t > 1.2) { var p = L.after; G.live = null; go(G, p.id, p); return [{ amb: G.P.lv ? ROOM[G.P.lv.room].amb : null, level: 1 }].concat(p.ev || []); } }
  return ev;
}
// Sneaking, the same for pranks and lessons. ears: move only in the noise. eyes: freeze while they look.
function sneakTick(L, dt) {
  var ev = [];
  if (L.mode === "ears") {
    if (!L.cover && L.t >= L.coverAt) { L.cover = true; L.coverEnd = L.t + L.loud; ev.push(snd(L.sound, 0, 0.9)); }
    if (L.cover && L.t >= L.coverEnd) { L.cover = false; L.coverAt = L.t + (0.9 + L.rng() * 1.5) / L.speed; }
  } else {
    if (L.t >= L.coverAt) { L.coverAt = L.t + L.loud + 0.2; ev.push(snd(L.sound, 0, 0.55)); }
    if (!L.look && L.t >= L.lookAt) { L.look = true; L.lookEnd = L.t + 1.5; ev.push(snd("look", L.rng() * 0.8 - 0.4)); }
    if (L.look && L.t >= L.lookEnd) { L.look = false; L.lookAt = L.t + (2.2 + L.rng() * 3) / L.speed; }
  }
  L.susp = Math.max(0, L.susp - 4 * dt);
  return ev;
}
function stepCore(G, L) {
  var ev = [];
  if (L.creak) { L.creak = null; L.susp += 28 * L.alert; ev.push(snd("creak", 0, 1)); }
  else if (L.mode === "ears") L.susp += L.cover ? 3 : 34 * L.alert;
  else L.susp += L.look ? 40 * L.alert : 3;
  L.done++;
  ev.push(snd(G.P.as === "samual" ? "tiptoe_sam" : "tiptoe", 0, 0.5)); ev.push({ tone: L.done / L.need });
  return ev;
}
function maybeCreak(L) { if (L.creaks && L.done < L.need - 1 && L.rng() < L.creaks) { L.creak = L.rng() < 0.5 ? -1 : 1; return [snd("creak_warn", L.creak * 0.9, 0.7)]; } return []; }
// Left or Right while sneaking: around a squeaky board, or onto it.
function sideKey(L, k) {
  if (L.creak && ((L.creak < 0 && k === "right") || (L.creak > 0 && k === "left"))) { L.creak = null; return [snd("sidestep", k === "left" ? -0.5 : 0.5, 0.6)]; }
  if (L.creak) { L.creak = null; L.susp += 28 * L.alert; return [snd("creak", 0, 1)]; }
  return [snd("sidestep", k === "left" ? -0.5 : 0.5, 0.5)];
}
function checkSusp(G, L) {
  var ev = [], who = L.mode === "ears" ? "samual" : (G.P.lv.target === "twins" ? "alice" : G.P.lv.target);
  if (L.susp >= 50 && !L.said50) { L.said50 = true; ev.push(say(rng.pick(["Hm? Is someone there?", "What was that?", "Hello?"]), who, true)); ev.push(snd("heartbeat", 0, 0.6)); }
  if (L.susp >= 75 && !L.said75) { L.said75 = true; ev.push(say(rng.pick(["I know someone's there.", "I'm warning you!", "Whoever that is, stop right there."]), who, true)); }
  if (L.susp >= 100) ev = ev.concat(caught(G, L));
  return ev;
}
function caught(G, L) {
  var P = G.P, lv = P.lv, tid = lv.target, who = tid === "twins" ? "amy" : tid;
  lv.caught++; P.stats.caught++; G.dirty = true;
  var line = rng.pick(CAUGHT_LINES[tid === "samual" ? "samual" : "twin"]);
  L.phase = "over"; L.t = 0;
  L.after = { id: "caught", item: L.item, text: T(G).name + " caught you! " + T(G).name + " says: " + line };
  var ev = [{ hush: true }, snd("caught"), say(line, who, true)];
  if (rng() < 0.35) ev.push(say("Kids! What is going on in there?", "mom"));
  return ev;
}
function liveKey(G, k) {
  var L = G.live; if (!L) return null;
  if (L.kind === "lesson") return lessonKey(G, L, k);
  if (!G.P.lv || L.phase === "over") return [];
  if (k === "r") return [{ hush: true }, say(L.kind === "lab" ? labInstr(L) : L.phase === "sneak" || L.phase === "intro" ? sneakInstr(G, L, true) : strikeInstr(L), "narrator", true)];
  if (k === "s") return [help(L.kind === "lab" ? "Lab step " + (L.i + 1) + " of 3: " + LAB_STEPS[L.i].name + "." : L.phase === "sneak" || L.phase === "intro" ? (L.need - L.done) + " steps to go. " + T(G).name + " is " + suspWord(L.susp) + "." : "Do it now! " + T(G).name + " is " + suspWord(L.susp) + ".")];
  if (k === "escape") { var it = L.item; G.live = null; if (L.kind === "prank") { G.P.bag[it] = (G.P.bag[it] || 0) + 1; } else labRefund(G, L); G.dirty = true; go(G, L.kind === "lab" ? "lab" : "room"); return [{ hush: true }, { amb: ROOM[G.P.lv.room].amb, level: 1 }, help(L.kind === "lab" ? "You stop the experiment. Your things are back in your bag." : "You tiptoe away. " + cap(itemFull(it)) + " is back in your bag.")]; }
  if (L.kind === "lab") return labKey(G, L, k);
  if (L.phase === "sneak") {
    if (k === "up") return step(G, L);
    if (k === "left" || k === "right") return sideKey(L, k).concat(checkSusp(G, L));
    return [];
  }
  if (L.phase === "strike") { var ev = strikeKey(L.strike, k); if (L.strike.done) ev = ev.concat(prankResult(G, L)); return ev; }
  return [];
}
function step(G, L) {
  var ev = stepCore(G, L);
  ev = ev.concat(checkSusp(G, L)); if (L.phase !== "sneak") return ev;
  if (L.done >= L.need) {
    L.phase = "strikeIntro"; L.t = 0;
    var x = item(L.item);
    L.strike = newStrike(x.style, { speed: L.speed, rng: L.rng });
    ev.push(snd("arrive", 0, 0.6)); ev.push(say("You made it! " + strikeInstr(L), "narrator"));
  } else ev = ev.concat(maybeCreak(L));
  return ev;
}
function strikeInstr(L) { var x = item(L.item); return "Now, " + itemName(L.item) + ". " + INSTR[x.style]; }
function prankResult(G, L) {
  var P = G.P, lv = P.lv, x = item(L.item), tid = lv.target, s = L.strike, df = DIFF[G.S.level];
  L.susp += s.pen; if (L.susp >= 100) return caught(G, L);
  var hol = x.holiday ? 1.3 : 1, stealth = 1 - clamp(L.susp, 0, 100) / 100;
  var pts = Math.round(x.power * (0.5 + s.q) * (1 + 0.5 * stealth) * hol * df.pts);
  var does = (P.as === "samual" && x.doesSam) ? x.doesSam : x.does;
  var ev = [{ hush: true }, snd(x.sound), say(quality(s.q) + " " + fill(does, tid))];
  if (tid === "twins") { ev.push(say(x.twin, "alice")); ev.push(say(rng.pick(["What she said! Samual!", "Samual! You are so dead!", "Mom! Samual pranked us again!"]), "amy")); }
  else ev.push(say(tid === "samual" ? x.sam : x.twin, tid));
  ev.push(snd("laugh_" + (P.as === "samual" ? "sam" : "twin"), 0, 0.8));
  lv.pranks.push({ item: L.item, cats: x.cats, pts: pts, q: s.q, susp: L.susp });
  P.videos.unshift({ as: P.as, tid: tid, item: L.item, pts: pts, does: fill(does, tid), react: tid === "samual" ? x.sam : x.twin, sound: x.sound, day: today(G) }); if (P.videos.length > 12) P.videos.length = 12; lv.points += pts; P.points += pts; P.stats.pranks++; G.dirty = true;
  ev = ev.concat(bump(G, "pranks"), bump(G, "points", pts), bump(G, "tool:" + L.item));
  if (x.holiday) ev = ev.concat(bump(G, "holiday"));
  if (L.susp < 25) ev = ev.concat(bump(G, "stealth"));
  // Off they go, to clean up.
  var acts = ACT_ORDER.filter(function (a) { return actRoom(a, tid) !== lv.tRoom; }), na = rng.pick(acts);
  lv.tAct = na; lv.tRoom = actRoom(na, tid);
  var lines = [quality(s.q) + " " + fill(does, tid), "Plus " + pts + " mischief points. " + (L.susp < 25 ? "Super sneaky!" : ""), T(G).name + " " + (T(G).both ? "storm" : "storms") + " off to " + ROOM[lv.tRoom].name + " to clean up."];
  L.phase = "over"; L.t = 0;
  if (goalDone(G)) L.after = completeLevel(G);
  else L.after = { id: "done", title: "Gotcha! " + pts + " points", lines: lines.concat(lv.free ? [] : [goalProgress(G)]), ev: [say(lines[2])] };
  return ev;
}
function completeLevel(G) {
  var P = G.P, lv = P.lv, n = lv.n, ev = [];
  var qs = lv.pranks.map(function (p) { return p.q; }), avg = qs.length ? qs.reduce(function (a, b) { return a + b; }, 0) / qs.length : 1;
  var stars = 1 + (lv.caught === 0 ? 1 : 0) + (avg >= 0.7 ? 1 : 0), bonus = 100 + 25 * stars;
  P.points += bonus; P.stars[n] = Math.max(P.stars[n] || 0, stars); P.stats.levels++;
  var next = n < LEVELS ? n + 1 : null; if (next) P.unlocked = Math.max(P.unlocked, next);
  P.lv = null; G.dirty = true;
  ev.push({ music: "win" }, snd("stars" + stars));
  var lines = ["You earned " + stars + (stars === 1 ? " star" : " stars") + ". One for finishing" + (lv.caught === 0 ? ", one for never getting caught" : "") + (avg >= 0.7 ? ", one for pranking really well" : "") + ".",
    "Level points: " + (lv.points + bonus) + ", with " + bonus + " for finishing. You have " + P.points + " mischief points: " + rank(P.points) + ".",
    next ? "Level " + next + " is open." : "You finished all 150 levels! You are a true Master of Mischief. Wiggins the butler bows."];
  ev = ev.concat(bump(G, "levels"));
  ev.push(say("Level " + n + " complete! " + lines[0] + " " + (next ? "" : lines[2])));
  return { id: "complete", title: "Level " + n + " complete!", lines: lines, n: n, next: next, ev: ev };
}

// ---- The science lab ------------------------------------------------------------------------------------------------
var LAB_STEPS = [{ name: "Measure", style: "hold", say: "Step one: measure. Pour it in." }, { name: "Stir", style: "aim", lr: true, say: "Step two: stir it. Left, right, left, right." }, { name: "Heat", style: "timing", say: "Step three: heat it up!" }];
function labView(G, b) {
  var P = G.P, its = [];
  Object.keys(P.known).forEach(function (r) { var R = D.RECIPES[r]; if (!R) return; var ok = P.bag[R.a] > 0 && P.bag[R.b] > 0;
    its.push(b("Make " + R.name + " from " + itemName(R.a) + " and " + itemName(R.b) + (ok ? "" : ", you need " + list([R.a, R.b].filter(function (x) { return !(P.bag[x] > 0); }).map(itemName))), ok ? "make:" + r : "need:" + r, null, ok && !its.length)); });
  its.push(b("Experiment: mix any two things", "mix"), b("Back", "room"));
  return { id: "lab", title: "The lab bench", lines: [Object.keys(P.known).length ? "Recipes you know are first. Or experiment, and maybe discover something!" : "You don't know any recipes yet. Read books in the library, or experiment."], items: its, back: "room" };
}
function mixView(G, b) {
  var P = G.P, tools = Object.keys(P.bag).filter(function (k) { return P.bag[k] > 0 && D.TOOLS[k] && !D.TOOLS[k].holiday; }), opts = tools.map(function (k) { return [k, cap(itemName(k))]; });
  if (tools.length < 2) return { id: "mix", title: "Experiment", lines: ["You need at least two different tools in your bag to experiment. Go search some rooms."], items: [b("Back", "lab", null, true)], back: "lab" };
  var a = tools.indexOf(G.page.a) >= 0 ? G.page.a : tools[0], c = tools.indexOf(G.page.c) >= 0 ? G.page.c : tools[1]; G.page.a = a; G.page.c = c;
  return { id: "mix", title: "Experiment", lines: ["Choose two things to mix. Both get used up, so choose wisely."],
    items: [{ t: "choose", label: "First thing", options: opts, value: a, act: "mixa" }, { t: "choose", label: "Second thing", options: opts, value: c, act: "mixc" }, b("Mix them!", "mixgo", null, true), b("Back", "lab")], back: "lab" };
}
function findRecipe(a, c) { for (var r in D.RECIPES) { var R = D.RECIPES[r]; if ((R.a === a && R.b === c) || (R.a === c && R.b === a)) return r; } return null; }
function startLab(G, r, a, c) {
  var P = G.P; P.bag[a]--; P.bag[c]--; G.dirty = true;
  var L = { kind: "lab", recipe: r, used: [a, c], i: 0, phase: "intro", t: 0, q: [], strike: null, rng: makeRng((Date.now() & 0x7fffffff) || 5), speed: DIFF[G.S.level].speed };
  go(G, "labwork"); G.live = L;
  return [{ hush: true }, { amb: "amb_lab", level: 0.5 }, snd("beaker"), say("You put on your safety goggles. " + (P.known[r] ? "Time to make " + D.RECIPES[r].name + "." : "Let's see what happens when you mix " + itemName(a) + " and " + itemName(c) + "!") + " " + LAB_STEPS[0].say + " " + INSTR.hold)];
}
function labInstr(L) { var st = LAB_STEPS[L.i] || LAB_STEPS[2]; return st.say + " " + (st.lr ? INSTR.aimLR : INSTR[st.style]); }
function labRefund(G, L) { L.used.forEach(function (k) { G.P.bag[k] = (G.P.bag[k] || 0) + 1; }); }
function labTick(G, L, dt, busy) {
  var ev = [];
  if (L.phase === "intro") { if (!busy && L.t > 0.4) { var st = LAB_STEPS[L.i]; L.strike = newStrike(st.style, { speed: L.speed, rng: L.rng, lr: st.lr, len: 6 }); L.phase = "step"; L.t = 0; } return ev; }
  if (L.phase === "step") { ev = strikeTick(L.strike, dt); if (L.strike.done) ev = ev.concat(labNext(G, L)); return ev; }
  if (L.phase === "over") { if (!busy && L.t > 1.0) { var p = L.after; G.live = null; go(G, p.id, p); return [{ amb: "amb_lab", level: 1 }]; } }
  return ev;
}
function labKey(G, L, k) { if (L.phase !== "step") return []; var ev = strikeKey(L.strike, k); if (L.strike.done) ev = ev.concat(labNext(G, L)); return ev; }
function labNext(G, L) {
  L.q.push(L.strike.q); L.i++;
  var ev = [snd(["pour", "stir", "bubble"][L.i - 1] || "bubble", 0, 0.8)];
  if (L.i < 3) { L.phase = "intro"; L.t = 0; ev.push(say(quality(L.strike.q) + " " + labInstr(L))); return ev; }
  var P = G.P, avg = (L.q[0] + L.q[1] + L.q[2]) / 3, r = L.recipe, R = D.RECIPES[r];
  L.phase = "over"; L.t = 0;
  if (avg >= 0.4) {
    var discovered = !P.known[r]; P.known[r] = 1; P.bag[r] = Math.min(9, (P.bag[r] || 0) + 1); P.stats.made++; if (P.lv) P.lv.made[r] = 1; G.dirty = true;
    ev.push(snd("lab_success"), say((discovered ? "A discovery! " : "It worked! ") + "You made " + R.name + "! It's in your bag. " + (P.as === "samual" ? "Ha ha! Big brother science." : "Mwa ha ha ha!")));
    ev = ev.concat(bump(G, "lab"));
    L.after = { id: "lab" };
  } else {
    ev.push(snd("fizzle"), say("Fizzle! It turned into gray goo that smells like old socks. Your steps were too sloppy. Find more " + itemName(R.a) + " and " + itemName(R.b) + " and try again."));
    L.after = { id: "lab" };
  }
  return ev;
}
function liveView(G) {
  var L = G.live, b = function (label, act) { return { t: "button", label: label, act: act }; };
  if (!L) return { id: "x", title: NAME, lines: [], items: [b("Home", "home")] };
  if (L.kind === "lesson") return { id: "lesson", title: L.exam ? "The Tormenting Sibling Exam" : "Lesson " + (L.lesson + 1) + ": " + D.LESSONS[side(G.P)][L.lesson].name, lines: ["Listen to " + (L.exam ? "Mom" : teacher(G.P).name) + " and Wiggins, and use the keys they ask for."],
    items: [b("Up arrow: step forward", "key:up"), b("Left arrow", "key:left"), b("Right arrow", "key:right"), b("Space: do it", "key:space"), b("R: repeat", "key:r"), b("S: status", "key:s"), b("Leave the lesson (Escape)", "key:escape")], live: true, back: "key:escape", scene: scene(G) };
  var items = L.kind === "lab" ? [b("Space: do it", "key:space"), b("Left arrow", "key:left"), b("Right arrow", "key:right"), b("R: repeat", "key:r"), b("S: status", "key:s"), b("Stop (Escape)", "key:escape")]
    : [b("Up arrow: step forward", "key:up"), b("Left arrow: step around left", "key:left"), b("Right arrow: step around right", "key:right"), b("Space: do it", "key:space"), b("R: repeat", "key:r"), b("S: status", "key:s"), b("Sneak away (Escape)", "key:escape")];
  return { id: G.page.id, title: L.kind === "lab" ? "The lab: " + (G.P.known[L.recipe] ? D.RECIPES[L.recipe].name : "an experiment") : "Pranking " + L.tname + " with " + itemName(L.item), lines: [L.kind === "lab" ? "Listen to Wiggins, and use the keys he asks for." : "Listen, sneak, then do it."], items: items, live: true, back: "key:escape", scene: scene(G) };
}

// ---- Tease-offs -----------------------------------------------------------------------------------------------------
function startTease(G, from, itemId) {
  // atSam: a sister teases Samual (you play Samual). atTwin: Samual teases a sister (you play a twin).
  var P = G.P, tid = P.lv.target, key = tid === "samual" ? "atTwin" : "atSam", bank = D.TEASES[key];
  G.tease = { from: from, item: itemId || null, order: rng.shuffle(bank.map(function (_, i) { return i; })), round: 0, me: 0, them: 0, bank: key, last: "" };
  go(G, "tease");
  return [{ hush: true }, snd("tease_start"), say(T(G).name + " and " + D.CHARS[P.as].name + ", face to face. It's a tease-off! First to two points wins.")].concat(teaseRound(G));
}
function teaser(G) { var tid = G.P.lv.target; return tid === "twins" ? (G.tease.round % 2 ? "amy" : "alice") : tid; }
function teaseRound(G) {
  var x = G.tease, tz = D.TEASES[x.bank][x.order[x.round % x.order.length]];
  x.cur = { t: tz.t, opts: rng.shuffle([["good", tz.good], ["ok", tz.ok], ["bad", tz.bad]]) };
  G.pv++;
  return [say(tz.t, teaser(G))];
}
function teaseView(G, b) {
  var x = G.tease, who = D.CHARS[teaser(G)].name;
  return { id: "tease", title: "Tease-off: you " + x.me + ", " + T(G).name + " " + x.them, lines: [x.last, who + " says: " + x.cur.t, "Choose your comeback."].filter(Boolean),
    items: x.cur.opts.map(function (o, i) { return b((i + 1) + ". " + o[1], "comeback:" + i, String(i + 1)); }).concat([b("Walk away", "teasequit")]), back: "teasequit" };
}
function comeback(G, i) {
  var x = G.tease, o = x.cur.opts[i]; if (!o) return [];
  var P = G.P, ev = [{ hush: true }, say(o[1], P.as)];
  if (o[0] === "good") { x.me++; x.last = "Ooh, burn! A point for you."; ev.push(snd("crowd_ooh"), say(rng.pick(["Ooh! Burn!", "Oh, snap! A point for " + D.CHARS[P.as].name + ".", "Wiggins raises an eyebrow. Well played."]))); }
  else if (o[0] === "ok") { x.last = "Not bad, but not great. Nobody scores."; ev.push(snd("shrug"), say(rng.pick(["Meh. Nobody scores.", "Not bad. Not great. No points."]))); }
  else { x.them++; x.last = "Weak! A point for " + T(G).name + "."; ev.push(snd("buzzer"), say(rng.pick(["Weak! A point for " + T(G).name + ".", "Oof. That was not a comeback. A point for " + T(G).name + "."]))); }
  x.round++;
  if (x.me >= 2 || x.them >= 2 || x.round >= 5) return ev.concat(endTease(G));
  return ev.concat(teaseRound(G));
}
function endTease(G) {
  var x = G.tease, P = G.P, lv = P.lv, win = x.me > x.them, ev = [], after;
  if (win) {
    lv.teaseWins++; P.stats.teases++; var pts = Math.round(60 * DIFF[G.S.level].pts); lv.points += pts; P.points += pts; G.dirty = true;
    ev.push({ music: "tease_win" }, say("You win the tease-off, " + x.me + " to " + x.them + "! Plus " + pts + " points."), say(rng.pick(["Fine. You win. This time.", "Hmph. Lucky.", "I'll get you next time."]), teaser(G)));
    ev = ev.concat(bump(G, "tease"), bump(G, "points", pts));
    if (x.from === "caught" && x.item) { P.bag[x.item] = (P.bag[x.item] || 0) + 1; ev.push(say("You talked your way out, and you keep " + itemFull(x.item) + ".")); }
  } else {
    ev.push(snd("lose"), say((x.me === x.them ? "It's a draw, " : "You lose the tease-off, ") + x.me + " to " + x.them + "."), say(rng.pick(["Ha! Better luck next time!", "Too easy.", "Don't quit your day job."]), teaser(G)));
    if (x.from === "caught" && x.item) ev.push(say(cap(itemFull(x.item)) + " gets taken away. Oh well. You can find another one."));
  }
  G.tease = null;
  if (goalDone(G)) { after = completeLevel(G); go(G, "complete", after); return ev.concat(after.ev); }
  go(G, "room");
  return ev;
}

// ---- Acts: what every button, choice and check box does ----------------------------------------------------------------
function act(G, a, value, values) {
  values = values || {};
  var i = a.indexOf(":"), name = i >= 0 ? a.slice(0, i) : a, arg = i >= 0 ? a.slice(i + 1) : "", P = G.P, S = G.S;
  switch (name) {
    case "key": return key(G, arg) || [];
    case "signinpage": return signin(G);
    case "signin": { var x = G.store.players[arg]; if (!x) return signin(G); if (x.pin) { go(G, "pin", { who: arg }); return [help("Type your PIN, " + x.name + ".")]; } return signedIn(G, x); }
    case "pinok": { var y = G.store.players[G.page.who]; if (!y) return signin(G); if (String(values.pin || "").trim() === y.pin) return signedIn(G, y); go(G, "pin", { who: G.page.who, note: "That PIN is not right. Try again." }); return [snd("buzzer"), help("That PIN is not right. Try again.")]; }
    case "newplayer": go(G, "newplayer", { as: "alice", holiday: "none" }); return [help("New player. Type your name. Then choose who to play as, and the decorations.")];
    case "newas": G.page.as = value; return [help(D.CHARS[value].about, true)];
    case "newhol": G.page.holiday = value; return [];
    case "create": {
      var nm = String(values.name || "").trim().slice(0, 30);
      if (!nm) { G.page.note = "Please type your name first."; G.pv++; return [snd("buzzer"), help("Please type your name first.")]; }
      var pin = String(values.pin || "").trim().slice(0, 12), p = newPlayer(nm, pin, G.page.as, G.page.holiday);
      G.store.players[p.id] = p; G.dirty = true;
      return signedIn(G, p, "Welcome to the mansion, " + nm + "!");
    }
    case "removeplayers": go(G, "remove"); return [help("Remove a player. Choose who.")];
    case "removeask": go(G, "removeask", { who: arg }); return [help("Remove " + G.store.players[arg].name + "? This deletes their progress.")];
    case "removeyes": delete G.store.players[arg]; if (G.store.current === arg) G.store.current = null; G.dirty = true; return signin(G, "Removed.");
    case "signout": G.store.current = null; G.dirty = true; return signin(G, "Signed out. Your progress is saved.");
    case "quit": G.dirty = true; return [{ quit: true }];
    case "home": return home(G);
    case "resume": if (!P.lv) return home(G); return [{ hush: true }].concat(goRoom(G, P.lv.room, true));
    case "play": { if (!licensed(P)) return noLicense(G); var n = +arg; if (!(n >= 1 && n <= P.unlocked)) return [snd("buzzer"), help("That level is locked. Finish the one before it first.")]; return startLevel(G, n); }
    case "free": if (!licensed(P)) return noLicense(G); return startLevel(G, 0, true);
    case "locked": return [snd("buzzer"), help("That level is locked. Finish the one before it first.")];
    case "chapters": go(G, "chapters"); return [help("Choose a chapter.")];
    case "chapter": { var ch = +arg; if (ch * 15 + 1 > P.unlocked) return [snd("buzzer"), help("That chapter is locked.")]; go(G, "chapter", { ch: ch }); return [help("Chapter " + (ch + 1) + ": " + D.CHAPTERS[ch] + ". Choose a level.")]; }
    case "as": P.as = D.CHARS[value] ? value : "alice"; if (P.lv) P.lv = null; G.dirty = true; G.pv++; return [help("You are playing as " + D.CHARS[P.as].name + ".", true), say(rng.pick(START_LINES[P.as]), P.as)];
    case "holiday": { P.holiday = HOL[value] ? value : "none"; G.dirty = true; G.pv++; var h = holiday(G);
      return [h.jingle ? { music: h.jingle } : { hush: true }, say(h.id === "none" ? "The decorations come down. Just an ordinary day in the mansion. They will still torment each other." : "Wiggins decorates the whole mansion for " + h.short + ". But no matter the day, they will torment each other.")]; }
    case "daily": go(G, "daily"); return [help("Daily goals. " + dailyLines(G).join(" "))];
    case "bag": go(G, "bag"); return [help("Your bag. " + bagLines(P).slice(0, 2).join(" "))];
    case "bagroom": go(G, "bag", { from: "room" }); return [help("Your bag. " + bagLines(P).slice(0, 3).join(" "))];
    case "family": go(G, "family"); return [help("Meet the family.")];
    case "help": go(G, "help"); return [help("Help. Read on with Tab or your screen reader. Escape goes back.")];
    case "helproom": go(G, "help", { from: "room" }); return [help("Help. Escape goes back.")];
    case "settings": go(G, "settings"); return [help("Settings. Changes are saved by themselves.")];
    case "set": S[arg] = !!value; G.dirty = true; return arg === "speech" && !value ? [{ hush: true }] : arg === "voicesOn" && value ? [say("Hello! I'm Wiggins, the butler.")] : [];
    case "setn": S[arg] = +value; G.dirty = true; return arg === "volume" ? [snd("splash")] : arg === "voiceRate" ? [say("This is how fast I talk now.")] : [];
    case "voice": S.voices[arg] = value; G.dirty = true; return [say(voiceSample(arg), arg)];
    case "phonevoice": S.phoneVoices[arg] = value; G.dirty = true; return [say(voiceSample(arg), arg)];
    case "room": if (!P.lv) return home(G); go(G, "room"); return [help(cap(ROOM[P.lv.room].name) + ".")];
    case "walk": go(G, "walk"); return [help("Where to? " + T(G).name + " is in " + ROOM[P.lv.tRoom].name + ".")];
    case "floor": go(G, "walk", { floor: +arg }); return [snd(P.as === "samual" ? "stairs_cane" : "stairs", 0, 0.5), help("Rooms on " + D.FLOORS.filter(function (f) { return f.n === +arg; })[0].name + ".")];
    case "go": if (!ROOM[arg]) return []; return goRoom(G, arg);
    case "search": return search(G, +arg);
    case "mission": go(G, "mission"); return [say(goalText(G) + " " + goalProgress(G) + " " + hintText(G))];
    case "pick": if (P.lv.tRoom !== P.lv.room) return [help(T(G).name + " isn't here.")]; go(G, "pick"); return [help(usable(P).length ? "What will you use?" : "Your bag is empty. Search the rooms first.")];
    case "prank": return startPrank(G, arg);
    case "teasestart": if (P.lv.tRoom !== P.lv.room) return [help(T(G).name + " isn't here.")]; return startTease(G, "room");
    case "teasecaught": return startTease(G, "caught", G.page.item);
    case "run": go(G, "room"); return [snd("run"), say("You run for it! " + cap(itemFull(G.page.item || "")) + " is gone, but you got away.")];
    case "comeback": return comeback(G, +arg);
    case "teasequit": G.tease = null; go(G, "room"); return [say(rng.pick(["You walk away. " + T(G).name + " calls after you: Chicken!", "You walk away with your head held high. Mostly."]))];
    case "afterprank": if (!P.lv) return home(G); return goRoom(G, P.lv.room, true);
    case "lab": go(G, "lab"); return [help("The lab bench. " + (Object.keys(P.known).length ? "Your recipes are listed first." : "Experiment, or read the library's books for recipes."))];
    case "need": { var R0 = D.RECIPES[arg]; return [snd("buzzer"), help("You need " + list([R0.a, R0.b].filter(function (k) { return !(P.bag[k] > 0); }).map(function (k) { var w = where(k); return itemName(k) + (w.length ? ", try " + w[0] : ""); })) + ".")]; }
    case "make": { var R = D.RECIPES[arg]; if (!(P.bag[R.a] > 0 && P.bag[R.b] > 0)) return act(G, "need:" + arg); return startLab(G, arg, R.a, R.b); }
    case "mix": go(G, "mix", { a: null, c: null }); return [help("Experiment. Choose two things.")];
    case "mixa": G.page.a = value; return [];
    case "mixc": G.page.c = value; return [];
    case "mixgo": {
      var a1 = G.page.a, c1 = G.page.c;
      if (!a1 || !c1 || a1 === c1) return [snd("buzzer"), help("Choose two different things.")];
      if (!(P.bag[a1] > 0 && P.bag[c1] > 0)) return [snd("buzzer"), help("You don't have those.")];
      var rc = findRecipe(a1, c1); if (rc) return startLab(G, rc, a1, c1);
      P.bag[a1]--; P.bag[c1]--; G.dirty = true; go(G, "lab");
      return [snd("fizzle"), say(rng.pick(["Fizzle! " + cap(itemName(a1)) + " and " + itemName(c1) + " make a gray goo that smells like old socks.", "Bloop. " + cap(itemName(a1)) + " and " + itemName(c1) + " just sit there, looking sad. That's not a recipe.", "Poof! A small cloud of purple smoke, and nothing else. Not a recipe."]) + " Both are used up.")];
    }
    case "books": go(G, "books"); return [help("The bookshelves. Choose a book to read.")];
    case "read": {
      var bk = bookById(arg); if (!bk) return [];
      var first = !P.read[arg]; P.read[arg] = 1; if (P.lv) P.lv.read[arg] = 1; if (bk.teaches) P.known[bk.teaches] = 1; G.dirty = true;
      go(G, "book", { book: arg });
      var ev = [snd(P.as === "samual" ? "braille" : "page"), say((P.as === "samual" ? "You read the braille. " : "You read. ") + bk.title + ", by " + bk.by + ". " + (bk.text || bk.tip) + (bk.teaches ? " You learned the recipe for " + D.RECIPES[bk.teaches].name + "!" : ""))];
      if (first) ev = ev.concat(bump(G, "books"));
      if (goalDone(G)) { var cpl = completeLevel(G); go(G, "complete", cpl); ev = ev.concat(cpl.ev); }
      return ev;
    }
    case "lessons": go(G, "lessons", { from: G.page.id === "room" ? "room" : G.page.from || (G.page.id === "home" ? "home" : undefined) }); return [help("Lessons with " + teacher(P).name + ". Choose one.")];
    case "lessonsroom": go(G, "lessons", { from: "room" }); return [help("Lessons with " + teacher(P).name + ". Choose one."), say(side(P) === "twins" ? "Pull up a beanbag, my darlings." : "Grab a chair, kid.", teacher(P).role)];
    case "lesson": return startLesson(G, +arg);
    case "unit": { var u = +arg; if (!D.UNITS[u]) return []; go(G, "unit", { unit: u, from: lessonsFrom(G) }); return [help("Unit " + (u + 1) + ": " + D.UNITS[u].name + ". Five lessons.")]; }
    case "exam": return startExam(G);
    case "quizgo": { var pg = G.page; startQuiz(G, pg, quizItems(G, pg.exam ? Object.assign({ exam: true }, D.EXAM.quiz) : D.LESSONS[side(P)][pg.lesson].quiz)); return quizRound(G); }
    case "quizpick": return quizPick(G, +arg);
    case "media": go(G, "media", { from: "home" }); return [{ amb: "amb_media", level: 1 }, help("The Media Center. The jukebox, the sound library, and prank replays.")];
    case "mediaroom": go(G, "media", { from: "room" }); return [help("The Media Center. The jukebox, the sound library, and prank replays.")];
    case "jukebox": go(G, "jukebox"); return [help("The jukebox. Choose a tune.")];
    case "soundlib": go(G, "soundlib"); return [help("The sound library. Choose a sound to hear it.")];
    case "replays": go(G, "replays"); return [help(P.videos.length ? "Prank replays. Choose one." : "No replays yet.")];
    case "tune": { var j = JUKEBOX.filter(function (x) { return x[0] === arg; })[0]; return j ? [{ hush: true }, { music: arg, force: true }, help(j[1] + ".")] : []; }
    case "hear": { var h2 = D.SOUND_LIBRARY.filter(function (x) { return x[0] === arg; })[0]; return h2 ? [help(h2[1]), { sound: arg, pan: 0, vol: 1, force: true }] : []; }
    case "replay": { var v = P.videos[+arg]; if (!v) return [];
      var who = v.tid === "twins" ? "alice" : v.tid;
      return [{ hush: true }, snd("tease_start", 0, 0.5), say("Replay. " + D.CHARS[v.as].name + " against " + D.CHARS[v.tid].name + ". " + v.does), snd(v.sound), say(v.react, who), snd("laugh_" + (v.as === "samual" ? "sam" : "twin"), 0, 0.8)]; }
    case "leave": go(G, "leave"); return [help("Leave the level? Go home and keep your place, give up, or stay.")];
    case "giveup": P.lv = null; G.dirty = true; return home(G, "You gave up the level. You can play it again any time.");
  }
  return [];
}
function noLicense(G) { return [snd("buzzer"), say(side(G.P) === "twins" ? "Not so fast, girls. No tormenting your brother without a Tormenting License. Lessons first." : "Not so fast, Samual. No tormenting your sisters without a Tormenting License. Lessons first.", "mom"), help(licenseLine(G.P))]; }
function voiceSample(role) { return { grandma: "Hello, my darlings. I'm Grandma Rose.", uncle: "Hey, kid. Uncle Rex here.", narrator: "Good evening. I am Wiggins, the butler. I have seen every prank in this house.", alice: "Hi, I'm Alice. I have a plan.", amy: "Hi! I'm Amy! Let's prank Samual!", samual: "Hey, I'm Samual. I can hear you sneaking.", mom: "Kids! No pranks today, please!" }[role] || "Hello."; }
function signedIn(G, p, note) {
  G.P = p; G.store.current = p.id; G.dirty = true; ensureDaily(G);
  var ev = home(G, note || "Hi, " + p.name + "!");
  ev.push(say(rng.pick(START_LINES[p.as]), p.as));
  return ev;
}

// ---- Keys ------------------------------------------------------------------------------------------------------------------------
function key(G, k) {
  var S = G.S;
  if (k === "f1") { if (G.live) return []; go(G, "help", { from: G.P && G.P.lv ? "room" : "" }); return [help("Help. Escape goes back.")]; }
  if (k === "f2") { S.speech = !S.speech; G.dirty = true; return [{ say: S.speech ? "App voice on." : "App voice off.", who: "help", urgent: true, force: true }]; }
  if (k === "f3") { S.sounds = !S.sounds; G.dirty = true; return [help(S.sounds ? "Sounds on." : "Sounds off.")]; }
  if (k === "f4") { S.ambience = !S.ambience; G.dirty = true; return [help(S.ambience ? "Room sounds on." : "Room sounds off."), { amb: S.ambience && G.P && G.P.lv ? ROOM[G.P.lv.room].amb : null, level: 1 }]; }
  if (G.live) return liveKey(G, k);
  var v = view(G);
  if (k === "escape") return v.back ? act(G, v.back) : null;
  for (var i = 0; i < v.items.length; i++) { var it = v.items[i]; if (it.t === "button" && it.key && it.key === k) return act(G, it.act); }
  return null;
}

// ---- The picture: what draw.js shows --------------------------------------------------------------------------------------------------
function scene(G) {
  var P = G.P, lv = P && P.lv, L = G.live;
  if (L && L.kind === "lesson") { var te = teacher(P), rm = L.exam ? ROOM.dining : ROOM[te.room], sl = { type: rm.type, name: cap(rm.name), holiday: holiday(G).id, people: [{ id: P.as, x: 0.2 }, { id: L.exam ? "mom" : te.role, x: 0.8 }] };
    if (L.d && L.d.t === "sneak") { sl.people[0].x = 0.2 + 0.5 * (L.done / L.need); sl.live = { susp: clamp(L.susp, 0, 100) / 100, steps: L.done, need: L.need, look: L.look, cover: L.cover, creak: L.creak }; } else sl.live = { lesson: true };
    if (L.strike && !L.strike.done) { var s1 = L.strike; sl.live.meter = s1.style === "timing" ? clamp((s1.t - s1.wait) / s1.T, 0, 1.3) : s1.style === "hold" ? (s1.holding ? clamp((s1.t - s1.h0) / s1.fill, 0, 1.4) : 0) : s1.style === "tap" ? clamp(s1.taps / s1.need, 0, 1) : s1.i / s1.len; sl.live.style = s1.style; }
    return sl; }
  if (!lv) return null;
  var room = ROOM[lv.room], people = [{ id: P.as, x: 0.2 }];
  if (lv.tRoom === room.id) { if (lv.target === "twins") people.push({ id: "alice", x: 0.72 }, { id: "amy", x: 0.84 }); else people.push({ id: lv.target, x: 0.78 }); }
  var sc = { type: room.type, name: cap(room.name), holiday: holiday(G).id, people: people, lab: !!room.lab };
  if (L && L.kind === "prank") { people[0].x = 0.2 + 0.5 * (L.done / L.need); sc.live = { susp: clamp(L.susp, 0, 100) / 100, steps: L.done, need: L.need, phase: L.phase, look: L.look, cover: L.cover, creak: L.creak }; }
  if (L && L.kind === "lab") { sc.type = "lab"; sc.lab = true; sc.live = { lab: true, step: L.i, q: L.q }; }
  if (L && L.strike && !L.strike.done) { var s = L.strike; sc.live.meter = s.style === "timing" ? clamp((s.t - s.wait) / s.T, 0, 1.3) : s.style === "hold" ? (s.holding ? clamp((s.t - s.h0) / s.fill, 0, 1.4) : 0) : s.style === "tap" ? clamp(s.taps / s.need, 0, 1) : s.i / s.len; sc.live.style = s.style; }
  return sc;
}

return { VERSION: VERSION, NAME: NAME, LEVELS: LEVELS, ROLES: D.ROLES, PIPER_VOICES: D.PIPER_VOICES, newGame: newGame, start: start, view: view, act: act, key: key,
  tick: liveTick, LESSONS: D.LESSONS, levelDef: levelDef, goalDone: goalDone, makeRng: makeRng, where: where, findRecipe: findRecipe, ROOM: ROOM, DIFF: DIFF,
  _test: { startLevel: startLevel, toolsFor: toolsFor, recipesFor: recipesFor, item: item } };
})();
if (typeof module !== "undefined") module.exports = TM;

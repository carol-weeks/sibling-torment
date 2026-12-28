// SPDX-License-Identifier: AGPL-3.0-or-later
// Tormentt. Copyright (C) 2026 Carol and Josh (jhdrummer3).
// Plays every one of the 150 levels through the game's own buttons and keys, as each
// character, and checks that each can be finished: searching, walking, the library, the lab,
// sneaking, every kind of prank, tease-offs, daily goals, sign-in with a PIN, and saving.
// Run: node tests/test_game.js
"use strict";
global.TMD = require("../www/data.js");
global.TS = require("../www/sounds.js");
const TM = require("../www/game.js");
const D = global.TMD;
let fails = 0;
const must = (ok, what) => { if (!ok) { fails++; console.log("FAIL " + what); } };
let day = "2026-12-27";
const G = TM.newGame(null, { today: () => day, canQuit: true });
const allEv = [];
const run = evs => { (evs || []).forEach(e => allEv.push(e)); return evs; };
run(TM.start(G));
must(G.page.id === "signin", "starts at sign-in");
run(TM.act(G, "newplayer"));
run(TM.act(G, "create", null, { name: "", pin: "" }));
must(G.page.id === "newplayer", "a name is needed");
run(TM.act(G, "newas", "alice")); run(TM.act(G, "newhol", "halloween"));
run(TM.act(G, "create", null, { name: "Tester", pin: "4321" }));
must(G.P && G.P.name === "Tester" && G.page.id === "home", "player made, at home");

function view() { return TM.view(G); }
function findSpot(itemId, skip) {
  const lv = G.P.lv;
  for (const r of D.ROOMS) {
    const spots = r.spots.slice(); const h = D.HOLIDAYS.find(x => x.id === G.P.holiday); if (h.spot && h.spot.room === r.id) spots.push({ items: [h.spot.item] });
    for (let i = 0; i < spots.length; i++) if (spots[i].items.indexOf(itemId) >= 0 && !lv.searched[r.id + ":" + i] && !(skip && skip[r.id + ":" + i])) return [r.id, i];
  }
  return null;
}
function goTo(room) { if (G.P.lv.room !== room) run(TM.act(G, "go:" + room)); must(G.P.lv.room === room, "walked to " + room); }
function get(itemId) {
  if ((G.P.bag[itemId] || 0) > 0) return true;
  const s = findSpot(itemId); if (!s) return false;
  goTo(s[0]); run(TM.act(G, "search:" + s[1]));
  return (G.P.bag[itemId] || 0) > 0;
}
// Plays the live page like a careful player: steps only in the noise, never while they look.
function playLive(sloppy) {
  let last = -1;
  for (let i = 0; i < 4000 && G.live; i++) {
    const L = G.live;
    run(TM.tick(G, 0.05, false));
    if (!G.live || G.live !== L) break;
    if ((L.kind === "prank" || L.kind === "lesson") && L.phase === "sneak") {
      const safe = L.mode === "ears" ? L.cover : !L.look;
      if (sloppy) { if (L.t - last > 0.3) { last = L.t; run(TM.key(G, "up")); } continue; }
      if (L.creak) { run(TM.key(G, L.creak < 0 ? "right" : "left")); continue; }
      if (safe && L.t - last > 0.3 && !(L.mode === "ears" && L.coverEnd - L.t < 0.1) && !(L.mode === "eyes" && L.lookAt - L.t < 0.15)) { last = L.t; run(TM.key(G, "up")); }
    }
    const s = L.strike;
    if (s && !s.done && (L.phase === "strike" || L.phase === "step")) {
      if (s.style === "timing" && s.t - s.wait >= s.T) run(TM.key(G, "space"));
      if (s.style === "tap" && s.go) run(TM.key(G, "space"));
      if (s.style === "aim" && s.cue && s.t - s.cue.at > 0.1) run(TM.key(G, s.cue.dir < 0 ? "left" : s.cue.dir > 0 ? "right" : "up"));
      if (s.style === "hold") { if (!s.holding) run(TM.key(G, "space")); else if (s.t - s.h0 >= s.fill) run(TM.key(G, "spaceUp")); }
    }
  }
  must(!G.live, "the live page ended");
}
function prank(itemId) {
  goTo(G.P.lv.tRoom);
  run(TM.act(G, "pick")); must(G.page.id === "pick", "pick page");
  must(view().items.some(it => it.act === "prank:" + itemId), "can choose " + itemId);
  run(TM.act(G, "prank:" + itemId)); must(G.page.id === "prank" && view().live, "prank page is live");
  playLive();
  if (G.page.id === "caught") { run(TM.act(G, "run")); return false; }
  if (G.page.id === "done") run(TM.act(G, "afterprank"));
  return true;
}
function make(recipe) {
  const R = D.RECIPES[recipe];
  for (let tries = 0; tries < 3 && !(G.P.bag[recipe] > 0); tries++) {
    if (!get(R.a) || !get(R.b)) return false;
    goTo("lab"); run(TM.act(G, "lab"));
    run(TM.act(G, G.P.known[recipe] ? "make:" + recipe : "mix"));
    if (G.page.id === "mix") { run(TM.act(G, "mixa", R.a)); run(TM.act(G, "mixc", R.b)); run(TM.act(G, "mixgo")); }
    must(G.page.id === "labwork", "lab work starts for " + recipe);
    playLive();
    run(TM.act(G, "room"));
  }
  return G.P.bag[recipe] > 0;
}
function tease() {
  goTo(G.P.lv.tRoom); run(TM.act(G, "teasestart")); must(G.page.id === "tease", "tease page");
  // You answer teases aimed at you: Samual answers his sisters, a twin answers Samual.
  must(G.tease.bank === (G.P.as === "samual" ? "atSam" : "atTwin"), "the right teases for " + G.P.as + ": " + G.tease.bank);
  for (let i = 0; i < 6 && G.page.id === "tease"; i++) { const k = G.tease.cur.opts.findIndex(o => o[0] === "good"); run(TM.act(G, "comeback:" + k)); }
}
const usedTools = ["feather", "whipped", "shaving", "coloring", "water", "ice", "makeup", "shampoo", "mice", "salt", "powder", "alarm"];
function playLevel(n) {
  run(TM.act(G, "play:" + n)); must(G.page.id === "room", "level " + n + " starts in a room");
  const d = TM.levelDef(n), g = d.goal;
  for (let guard = 0; guard < 30 && G.page.id !== "complete"; guard++) {
    if (G.page.id === "home") break;
    if (g.type === "tool") { if (get(g.tool)) prank(g.tool); }
    else if (g.type === "cat") { const t = TM._test.toolsFor(d.chapter).find(x => D.TOOLS[x].cats.indexOf(g.cat) >= 0 && findSpot(x)); if (get(t)) prank(t); }
    else if (g.type === "lab") { if (make(g.recipe)) prank(g.recipe); }
    else if (g.type === "book") { goTo("library"); run(TM.act(G, "books")); run(TM.act(G, "read:" + g.book)); if (G.page.id === "complete") break; run(TM.act(G, "room")); if (make(g.recipe)) prank(g.recipe); }
    else if (g.type === "tease") tease();
    else if (g.type === "combo" || g.type === "score") { const used = new Set(G.P.lv.pranks.map(p => p.item)); const t = usedTools.find(x => !used.has(x) && ((G.P.bag[x] || 0) > 0 || findSpot(x))); if (get(t)) prank(t); }
    else if (g.type === "boss") {
      if (!G.P.lv.pranks.some(p => p.item === g.recipe)) { if (make(g.recipe)) prank(g.recipe); }
      else if (G.P.lv.pranks.length < 2) { const t = usedTools.find(x => (G.P.bag[x] || 0) > 0 || findSpot(x)); if (get(t)) prank(t); }
      else tease();
    }
  }
  must(G.page.id === "complete", "level " + n + " (" + g.type + ") was finished, page " + G.page.id);
  if (G.page.id !== "complete") { run(TM.act(G, "leave")); run(TM.act(G, "giveup")); }
}
// The Tormenting License: 40 lessons in order, then Mom's exam, played by a careful player.
function quizAll() { for (let r = 0; r < 12 && G.page.id === "quiz"; r++) { const c = G.quiz.cur; run(TM.act(G, "quizpick:" + (c.kind === "tease" ? c.opts.findIndex(o => o[0] === "good") : (c.r.ok ? 0 : 1)))); } }
function takeLesson(act) {
  run(TM.act(G, act));
  if (G.live) playLive();
  if (G.page.id === "quiz") quizAll();
}
function license(side) {
  run(TM.act(G, "home")); run(TM.act(G, "play:1")); must(!G.P.lv && G.page.id === "home", side + ": no levels without a license");
  must(TM.act(G, "lesson:5").some(e => e.sound === "buzzer"), side + ": lessons open in order");
  for (let i = 0; i < 40; i++) {
    takeLesson("lesson:" + i);
    must(G.page.id === "lessondone", side + " lesson " + (i + 1) + " ended: " + G.page.id);
    must((G.P.lessons[side] || {})[i] >= 0.6, side + " lesson " + (i + 1) + " passed: " + (G.P.lessons[side] || {})[i]);
  }
  run(TM.act(G, "unit:7")); must(TM.view(G).items.length === 6, "a unit has five lessons");
  takeLesson("exam"); must(G.page.id === "lessondone" && G.P.license[side], side + ": passed the exam: " + TM.view(G).title);
  const sc = Object.values(G.P.lessons[side]);
  console.log(side + ": 40 lessons passed, lowest " + Math.round(Math.min(...sc) * 100) + ", exam: " + TM.view(G).lines[0]);
}
license("twins");
// Every level, switching who plays every fifteen levels.
const order = ["alice", "samual", "amy"];
for (let n = 1; n <= TM.LEVELS; n++) {
  if ((n - 1) % 15 === 0) { run(TM.act(G, "as", order[((n - 1) / 15) % 3])); if (G.P.as === "samual" && !G.P.license.samual) license("samual"); }
  if (n === 40) { run(TM.act(G, "holiday", "christmas")); }
  if (n % 25 === 0) day = "2026-12-" + (27 + n / 25 > 31 ? 31 : 27 + n / 25);
  playLevel(n);
}
must(G.P.unlocked === 150, "all levels unlocked: " + G.P.unlocked);
const stars = Object.values(G.P.stars).reduce((a, b) => a + b, 0);
console.log("Stars: " + stars + " of 450. Points: " + G.P.points + ". Pranks: " + G.P.stats.pranks + ". Made: " + G.P.stats.made + ". Teases: " + G.P.stats.teases + ". Caught: " + G.P.stats.caught + ".");
must(stars >= 400, "a careful player gets most stars");

// Getting caught, and talking your way out.
run(TM.act(G, "free")); must(G.page.id === "room" && G.P.lv.free, "free play");
get("feather"); goTo(G.P.lv.tRoom); run(TM.act(G, "pick")); run(TM.act(G, "prank:feather"));
for (let i = 0; i < 2000 && G.live; i++) { run(TM.tick(G, 0.05, false)); if (G.live && G.live.phase === "sneak" && i % 2 === 0) run(TM.key(G, "up")); if (G.live && G.live.strike && G.live.phase === "strike") run(TM.key(G, "space")); }
must(G.page.id === "caught" || G.page.id === "done", "rushing gets you caught (or lucky): " + G.page.id);
if (G.page.id === "caught") { run(TM.act(G, "teasecaught")); for (let i = 0; i < 6 && G.page.id === "tease"; i++) run(TM.act(G, "comeback:" + G.tease.cur.opts.findIndex(o => o[0] === "good"))); must(G.page.id === "room" && G.P.bag.feather > 0, "won the tease-off and kept the feather"); }

// Every page draws, every holiday decorates.
for (const h of D.HOLIDAYS) { run(TM.act(G, "holiday", h.id)); for (const r of D.ROOMS) { run(TM.act(G, "go:" + r.id)); const v = view(); must(v.items.length > 3 && v.title, "room page " + r.id); } }
["home", "chapters", "chapter:3", "daily", "bag", "family", "help", "settings"].forEach(a => { run(TM.act(G, a)); const v = view(); must(v.items.length >= 1, "page " + a); });
must(allEv.every(e => !e.say || typeof e.say === "string" && !/undefined|\{|\}/.test(e.say)), "no broken words in speech: " + (allEv.find(e => e.say && /undefined|\{|\}/.test(e.say)) || {}).say);
const sounds = new Set(TS.SOUND_NAMES), missing = new Set();
allEv.forEach(e => { if (e.sound && !sounds.has(e.sound)) missing.add(e.sound); if (e.amb && !sounds.has(e.amb)) missing.add(e.amb); if (e.music && !sounds.has(e.music)) missing.add(e.music); });
Object.values(D.ACTS).forEach(a => { [a.sound, a.twinSound].forEach(s => { if (s && !sounds.has(s)) missing.add(s); }); });
D.HOLIDAYS.forEach(h => { [h.jingle, h.sfx].forEach(s => { if (s && !sounds.has(s)) missing.add(s); }); });
must(missing.size === 0, "every sound exists: missing " + [...missing].join(", "));
const roles = new Set(D.ROLES.map(r => r.id).concat(["help"]));
must(allEv.every(e => !e.say || roles.has(e.who)), "every line has a voice: " + (allEv.find(e => e.say && !roles.has(e.who)) || {}).who);

// The Prank Rules: wrong answers fail a rules lesson.
run(TM.act(G, "as", "amy")); run(TM.act(G, "lesson:35"));
for (let r = 0; r < 6 && G.page.id === "quiz"; r++) run(TM.act(G, "quizpick:" + (G.quiz.cur.r.ok ? 1 : 0)));
console.log("All the rules answered wrong: " + TM.view(G).lines[0]);
must(/need 60/.test(TM.view(G).lines[0]), "wrong answers fail the rules lesson");
must(D.RULES.some(r => /cane/.test(r.q) && !r.ok) && D.RULES.some(r => /blind/.test(r.q) && !r.ok), "the rules protect Samual's cane, and forbid teasing him for being blind");
// A sloppy sneak fails the first lesson.
run(TM.act(G, "as", "alice")); run(TM.act(G, "lesson:0")); playLive(true);
console.log("A sloppy first lesson: " + TM.view(G).lines[0]);
must(G.page.id === "lessondone", "sloppy lesson ended");
// The lesson rooms: only the right side takes lessons there.
run(TM.act(G, "free"));
run(TM.act(G, "go:clubhouse")); must(TM.view(G).items.some(it => it.act === "lessonsroom"), "the twins take lessons in the clubhouse");
run(TM.act(G, "go:academy")); must(!TM.view(G).items.some(it => it.act === "lessonsroom"), "no lessons for a twin in the academy");
must(TM.view(G).lines.some(l => /Only Samual/.test(l)), "Uncle Rex sends the twins away");
run(TM.act(G, "go:media")); must(TM.view(G).items.some(it => it.act === "mediaroom"), "the Media Center is in the mansion");
run(TM.act(G, "mediaroom")); must(G.page.id === "media", "media page");
run(TM.act(G, "jukebox")); for (const it of TM.view(G).items.filter(x => /^tune:/.test(x.act))) { const ev = run(TM.act(G, it.act)); must(ev.some(e => e.music && TS.SOUND_NAMES.includes(e.music)), "tune plays: " + it.act); }
run(TM.act(G, "soundlib")); const libs = TM.view(G).items.filter(x => /^hear:/.test(x.act)); must(libs.length > 40, "sound library");
for (const it of libs) { const ev = run(TM.act(G, it.act)); must(ev.some(e => e.sound && TS.SOUND_NAMES.includes(e.sound)), "sound plays: " + it.act); }
run(TM.act(G, "replays")); must(G.P.videos.length === 12, "12 replays kept"); const rp = run(TM.act(G, "replay:0")); must(rp.some(e => e.say) && rp.some(e => e.sound), "a replay plays");
run(TM.act(G, "media")); must(TM.view(G).back === "home", "media from home goes back home");

// Saving, signing out, and the PIN.
const saved = JSON.parse(JSON.stringify(G.store));
const G2 = TM.newGame(saved, { today: () => day });
TM.start(G2); must(G2.page.id === "signin", "a PIN player is asked to sign in");
TM.act(G2, "signin:" + Object.keys(saved.players)[0]); must(G2.page.id === "pin", "PIN page");
TM.act(G2, "pinok", null, { pin: "0000" }); must(G2.page.id === "pin", "a wrong PIN is refused");
TM.act(G2, "pinok", null, { pin: "4321" }); must(G2.page.id === "home" && G2.P.unlocked === 150, "signed in with the PIN, progress kept");
must(G2.P.daily && G2.P.daily.goals.length === 3, "three daily goals");
console.log("Daily goals: " + G2.P.daily.goals.map(g => g.text + " " + g.have + "/" + g.need).join("; ") + ". Streak " + G2.P.streak + ".");
console.log(fails ? fails + " checks failed" : "All checks passed.");
process.exitCode = fails ? 1 : 0;

// SPDX-License-Identifier: AGPL-3.0-or-later
// Tormentt: everything in the mansion. The family, the rooms, the tools, the science lab's
// recipes, the library's books, the teases and the holiday decorations.
// The Linux, Windows and Android apps all use this same file.
// Copyright (C) 2026 Carol and Josh (jhdrummer3). Every character, book and joke is made up.
"use strict";
var TMD = (function () {

// ---- The family --------------------------------------------------------------------------------------
// he/his/him are filled into lines like "You pour cold water down {T}'s back".
var CHARS = {
  alice: { id: "alice", name: "Alice", he: "she", his: "her", him: "her", isTwin: true, color: [0.62, 0.36, 0.86], room: "bed2",
    about: "Alice, one of the twins. Four minutes older than Amy, and she never lets anyone forget it. A planner who loves chemistry sets and lists." },
  amy: { id: "amy", name: "Amy", he: "she", his: "her", him: "her", isTwin: true, color: [0.1, 0.68, 0.66], room: "bed3",
    about: "Amy, the other twin. Loud, fast and fearless. She loves music, drama and anything that squeaks." },
  samual: { id: "samual", name: "Samual", he: "he", his: "his", him: "him", isTwin: false, color: [0.95, 0.55, 0.15], room: "bed1",
    about: "Samual, the big brother. He is blind, so he gets around with his white cane and the sharpest ears in the house. He plays piano, cooks very spicy chili and tells terrible puns. Sneaking up on him is almost impossible, and he can find anyone by sound." },
  twins: { id: "twins", name: "Alice and Amy", he: "they", his: "their", him: "them", isTwin: true, both: true, color: [0.4, 0.5, 0.8], room: "bed2" }
};

// The voices: one for each character, and the narrator.
var ROLES = [
  { id: "narrator", name: "Wiggins the butler, who tells the story", voice: "en_GB-alan-medium", pitch: 1, rate: 1 },
  { id: "alice", name: "Alice", voice: "en_US-kristin-medium", pitch: 1.25, rate: 1.05 },
  { id: "amy", name: "Amy", voice: "en_US-amy-medium", pitch: 1.35, rate: 1.1 },
  { id: "samual", name: "Samual", voice: "en_US-ryan-high", pitch: 0.85, rate: 1 },
  { id: "mom", name: "Mom", voice: "en_US-hfc_female-medium", pitch: 1.05, rate: 1 },
  { id: "grandma", name: "Grandma Rose, the twins' teacher", voice: "en_US-lessac-medium", pitch: 0.95, rate: 0.95 },
  { id: "uncle", name: "Uncle Rex, Samual's teacher", voice: "en_US-norman-medium", pitch: 0.8, rate: 1 }
];
var PIPER_VOICES = [["en_GB-alan-medium", "Alan, England"], ["en_US-kristin-medium", "Kristin, United States"], ["en_US-amy-medium", "Amy, United States"],
  ["en_US-ryan-high", "Ryan, United States"], ["en_US-hfc_female-medium", "Faith, United States"], ["en_US-lessac-medium", "Lessac, United States"],
  ["en_US-joe-medium", "Joe, United States"], ["en_US-hfc_male-medium", "Hal, United States"], ["en_GB-cori-high", "Cori, England"],
  ["en_GB-jenny_dioco-medium", "Jenny, England"], ["en_GB-northern_english_male-medium", "Northern English man"], ["en_US-ljspeech-high", "Linda, United States"],
  ["en_US-norman-medium", "Norman, United States"], ["en_US-john-medium", "John, United States"], ["en_US-bryce-medium", "Bryce, United States"]];

// ---- The holidays: the mansion's decorations ----------------------------------------------------------
// sight: what a sister sees. sense: what Samual hears, smells and feels. spot: where the holiday surprise hides.
var HOLIDAYS = [
  { id: "none", name: "Every day: no decorations", short: "an ordinary day", sight: [], sense: [], jingle: null },
  { id: "newyear", name: "New Year's", short: "New Year's", jingle: "j_newyear", sfx: "popper",
    sight: ["silver and gold balloons bob against the ceiling", "streamers hang in loops from every lamp", "a glittery banner says Happy New Year", "party hats wait on every chair", "a big countdown clock blinks on the wall"],
    sense: ["balloons squeak when your cane brushes them", "noisemakers crinkle under your feet", "the air smells like sparkling apple cider", "a countdown clock ticks loudly somewhere", "a streamer tickles your face as you walk in"],
    spot: { room: "living", name: "the party table", item: "popper" }, mom: "Happy New Year, kids! New year, new rule: no pranks!" },
  { id: "valentine", name: "Valentine's Day", short: "Valentine's Day", jingle: "j_valentine", sfx: "musicbox",
    sight: ["pink and red paper hearts cover the walls", "rose petals are scattered on the floor", "a heart-shaped box of chocolates sits open", "little cupid cutouts hang in the windows", "a red ribbon is tied around every door handle"],
    sense: ["the sweet smell of roses fills the room", "paper hearts crinkle when you touch the wall", "it smells like chocolate in here", "a tiny music box plays a soft tune", "rose petals feel silky under your shoes"],
    spot: { room: "dining", name: "the box of valentines", item: "hearts" }, mom: "Happy Valentine's Day, my sweethearts! Be kind to each other today." },
  { id: "stpatrick", name: "Saint Patrick's Day", short: "Saint Patrick's Day", jingle: "j_stpatrick", sfx: "coins",
    sight: ["green shamrocks are taped to every window", "a pot of gold coins shines in the corner", "rainbow streamers hang from the ceiling", "a little leprechaun statue grins from a shelf", "everything that can be green is green"],
    sense: ["a cheerful fiddle tune plays from a speaker", "chocolate coins clink in a bowl", "it smells like fresh soda bread", "paper shamrocks rustle on the door", "someone left a squishy foam leprechaun hat on the chair"],
    spot: { room: "kitchen", name: "the pot of gold", item: "greenglitter" }, mom: "Happy Saint Patrick's Day! Wear green, and please, no tricks!" },
  { id: "aprilfools", name: "April Fools' Day", short: "April Fools' Day", jingle: "j_aprilfools", sfx: "boing",
    sight: ["rubber chickens hang from the light", "the paintings all have fake mustaches", "a sign says Nothing to see here", "a whoopee cushion waits on every chair", "the clocks are all set to the wrong time"],
    sense: ["something squeaks inside every cushion", "a spring goes boing when you open the door", "a rubber chicken squawks when you bump it", "the doorknob is covered in tape. April Fools!", "a joke book fell open on the floor"],
    spot: { room: "den", name: "the joke box", item: "snake" }, mom: "It's April Fools' Day. I am locking up the whoopee cushions." },
  { id: "easter", name: "Easter", short: "Easter", jingle: "j_easter", sfx: "birds",
    sight: ["pastel eggs are tucked in every corner", "a big bunny statue guards the door", "baskets of green plastic grass sit on the tables", "tulips bloom in glass vases", "paper chicks hang in the window"],
    sense: ["plastic grass crinkles when you touch the basket", "chocolate bunnies smell delicious", "birds sing outside the open window", "a plastic egg rattles when your cane taps it", "fresh tulips smell like spring"],
    spot: { room: "porch", name: "the egg basket", item: "slimeegg" }, mom: "Happy Easter! The egg hunt is at noon. No funny business!" },
  { id: "mothers", name: "Mother's Day", short: "Mother's Day", jingle: "j_mothers", sfx: "birds",
    sight: ["flowers fill every vase", "handmade cards stand on the shelves", "a banner says Best Mom Ever", "a breakfast tray waits with a single rose", "paper butterflies hang from the ceiling"],
    sense: ["fresh flowers smell sweet", "Mom is humming happily somewhere", "a stack of handmade cards crinkles", "it smells like pancakes and syrup", "the soft petals of a rose brush your hand"],
    spot: { room: "living", name: "the flower vase", item: "flower" }, mom: "It's Mother's Day. All I want is one day without a prank. Just one." },
  { id: "fathers", name: "Father's Day", short: "Father's Day", jingle: "j_fathers", sfx: "sizzle",
    sight: ["neckties hang like streamers", "a World's Best Dad mug sits on the table", "fishing poles lean in the corner", "a banner says Number One Dad", "a toolbox is wrapped with a bow"],
    sense: ["it smells like barbecue from the porch", "Dad's old records play in the distance", "a stiff new necktie hangs on the doorknob", "a fishing reel clicks when you bump it", "the grill sizzles outside"],
    spot: { room: "porch", name: "the barbecue grill", item: "bbq" }, mom: "Happy Father's Day! Your father wants peace and quiet. Can you do that?" },
  { id: "halloween", name: "Halloween", short: "Halloween", jingle: "j_halloween", sfx: "owl",
    sight: ["carved pumpkins glow with candles", "fake cobwebs stretch across the corners", "paper bats hang from the ceiling", "a grinning skeleton sits in a chair", "buckets of candy wait by the door"],
    sense: ["spooky organ music drifts through the house", "sticky fake cobwebs catch your fingers", "it smells like candy corn and pumpkin", "an owl hoots outside the window", "a plastic skeleton rattles when you brush past"],
    spot: { room: "porch", name: "the pumpkin pile", item: "skeleton" }, mom: "Happy Halloween! Trick or treat is outside, not inside. Got it?" },
  { id: "thanksgiving", name: "Thanksgiving", short: "Thanksgiving", jingle: "j_thanksgiving", sfx: "timer",
    sight: ["paper turkeys march across the walls", "a horn of plenty spills fruit on the table", "orange and red leaves are scattered everywhere", "pumpkin pies cool on the counter", "a banner says Give Thanks"],
    sense: ["the smell of roasting turkey fills the house", "dry leaves crunch under your feet", "an oven timer ticks in the kitchen", "it smells like cinnamon and pumpkin pie", "a basket of apples sits right where you can bump it"],
    spot: { room: "dining", name: "the harvest centerpiece", item: "cranberry" }, mom: "Happy Thanksgiving! I'm thankful for you. Please don't prank Grandma." },
  { id: "christmas", name: "Christmas", short: "Christmas", jingle: "j_christmas", sfx: "sleigh",
    sight: ["a giant tree twinkles with colored lights", "stockings hang in a row", "garland wraps the stair rail", "a gingerbread house sits on the table", "snowflakes are painted on the windows"],
    sense: ["the house smells like pine and cinnamon cookies", "jingle bells ring on the door", "the fire crackles and pops", "soft garland tickles your hand on the rail", "a snow globe plays a tune when you bump it"],
    spot: { room: "living", name: "under the Christmas tree", item: "bells" }, mom: "Merry Christmas! Santa is watching, so no pranks!" }
];

// ---- What people do, and where. sound: the noise they make. ------------------------------------------------
// loud: how long that noise lasts. For Samual, you may only move while he is noisy.
var ACTS = {
  sleep: { room: "own", sound: "snore", loud: 1.8, sam: "is fast asleep, snoring like a tuba", twin: "is fast asleep, hugging a stuffed unicorn", both: "are fast asleep in a giant pillow fort" },
  nap: { room: "den", sound: "snore", loud: 1.8, sam: "is napping on the den couch, snoring away", twin: "is napping on the den couch", both: "are napping on the den couch, head to toe" },
  music: { room: "music", sound: "piano", twinSound: "violin", loud: 2.0, sam: "is practicing piano, playing the same tricky song over and over", twin: "is practicing the violin, squeak by squeak", both: "are practicing a violin duet, very loudly" },
  tv: { room: "living", sound: "tv", loud: 2.2, sam: "is listening to a ball game on the big TV", twin: "is watching cartoons on the big TV", both: "are watching a movie on the big TV" },
  cook: { room: "kitchen", sound: "sizzle", loud: 2.2, sam: "is cooking his famous five-alarm chili", twin: "is making pancakes", both: "are baking cookies, very badly" },
  homework: { room: "office", sound: "typing", loud: 2.0, sam: "is typing an essay, his screen reader chattering at top speed", twin: "is doing homework at the big desk", both: "are doing homework together, mostly arguing" },
  read: { room: "library", sound: "pages", loud: 1.0, sam: "is reading a braille book, fingers gliding over the dots", twin: "is curled up with a mystery book", both: "are reading the same book, fighting over the page" },
  porch: { room: "porch", sound: "swing", loud: 1.6, sam: "is rocking on the porch swing, listening to the birds", twin: "is rocking on the porch swing", both: "are swinging on the porch swing, giggling" },
  snack: { room: "dining", sound: "clink_eat", loud: 1.4, sam: "is eating a giant sandwich at the dining table", twin: "is eating cereal at the dining table", both: "are eating ice cream at the dining table" },
  lab: { room: "lab", sound: "bubble", loud: 2.0, sam: "is doing a science experiment of his own", twin: "is mixing something fizzy in the lab", both: "are mixing something purple in the lab" },
  games: { room: "media", sound: "videogame", twinSound: "dancegame", loud: 2.2, sam: "is playing an audio game on the surround speakers, totally focused", twin: "is playing a dance game, stomping on the mat", both: "are singing karaoke on the stage, very badly" },
  phone: { room: "own", sound: "headphones", twinSound: "chatter", loud: 2.4, sam: "is listening to music on his headphones", twin: "is chatting on the phone and giggling", both: "are on a video call, giggling" }
};

// ---- The tools --------------------------------------------------------------------------------------------
// style: how you do it. timing: press Space at the top of the rising tone. tap: press Space fast.
// aim: press the arrow for each beep. hold: hold Space and let go at the ding.
// does: what you do. sam: Samual's reaction. twin: a sister's reaction. {T} is the target's name.
var TOOLS = {
  feather: { name: "a feather", short: "feather", cats: ["tickle"], style: "tap", power: 60, sound: "feather",
    does: "You tickle {T}'s nose with the feather, light as air.",
    sam: "Ah, ah, ah-choo! Who is tickling me? I can hear you breathing, you know!", twin: "Hee hee, stop, stop! That tickles! I'm telling Mom!" },
  whipped: { name: "a can of whipped cream", short: "whipped cream", cats: ["messy", "sneaky"], style: "hold", power: 80, sound: "whip",
    does: "You fill {T}'s hand with a fluffy mountain of whipped cream, then tickle {his} nose. Splat! Right in the face.",
    sam: "Mmm, is that... whipped cream? On my face? Oh, you two are in so much trouble.", twin: "Ew! Whipped cream all over my face! You are so dead, Samual!" },
  shaving: { name: "a can of shaving cream", short: "shaving cream", cats: ["messy"], style: "hold", power: 80, sound: "hiss",
    does: "You fill {T}'s slippers right to the top with shaving cream.",
    sam: "Why are my slippers squishy? And minty? Shaving cream! Real mature!", twin: "Squish! My fuzzy slippers! They're full of foam!" },
  water: { name: "a bottle of ice-cold water", short: "cold bottled water", cats: ["cold"], style: "timing", power: 75, sound: "splash",
    does: "You pour the ice-cold water right down the back of {T}'s shirt.",
    sam: "Yaaah! Cold! Cold! Cold! That's freezing!", twin: "Eeeek! That's so cold! Samual!" },
  coloring: { name: "a bottle of food coloring", short: "food coloring", cats: ["colorful", "sneaky"], style: "aim", power: 70, sound: "drip",
    does: "You drip food coloring into {T}'s glass of milk. Plip, plip, plip. It turns bright blue.",
    sam: "My milk tastes normal, but you two are laughing way too hard. What color is it?", twin: "My milk is blue! Blue! Who does that?" },
  makeup: { name: "a makeup kit", short: "makeup", cats: ["colorful", "sneaky"], style: "aim", power: 90, sound: "brush",
    does: "You paint {T}'s face with bright red lipstick, rosy cheeks and big curly eyebrows.",
    doesSam: "Working by touch, you dab lipstick on {T}'s nose and draw curly whiskers on {his} cheeks.",
    sam: "Why does my face feel waxy? Did you put makeup on me? Do I at least look fabulous?", twin: "Samual! You drew whiskers on me! In purple eyeliner!" },
  shampoo: { name: "a bottle of shampoo", short: "shampoo", cats: ["messy", "sneaky"], style: "tap", power: 60, sound: "squirt",
    does: "You swap {T}'s hand soap for super-bubbly shampoo. One wash, and bubbles pour out everywhere.",
    sam: "Bubbles! Bubbles everywhere! They're up my nose!", twin: "Bubbles! I can't stop the bubbles! They're in my ears!" },
  mice: { name: "a box of wind-up toy mice", short: "toy mice", cats: ["loud", "sneaky"], style: "tap", power: 85, sound: "squeak",
    does: "You wind up the toy mice and let them loose around {T}'s feet.",
    sam: "Aaah! Something tiny is running over my feet! Wait. Squeaky gears. Wind-up mice. Very funny.", twin: "Mice! Mice! Get them off! Oh. They're toys. I hate you." },
  ice: { name: "a bag of ice cubes", short: "ice cubes", cats: ["cold"], style: "aim", power: 70, sound: "clink",
    does: "You drop ice cubes down the back of {T}'s collar. One, two, three.",
    sam: "Ooh! Ah! Ice! Down my back! Wiggle, wiggle!", twin: "Aaah! Ice! Ice down my back!" },
  whoopee: { name: "a whoopee cushion", short: "whoopee cushion", cats: ["loud"], style: "timing", power: 55, sound: "whoopee",
    does: "You slip the whoopee cushion under {T} just as {he} sits down.",
    sam: "Pfffbt! Excuse me! Wait, that wasn't me! Whoopee cushion!", twin: "That wasn't me! That was the cushion! Stop laughing!" },
  spider: { name: "a rubber spider", short: "rubber spider", cats: ["sneaky"], style: "timing", power: 60, sound: "scuttle",
    does: "You dangle the rubber spider on a string, so it lands right on {T}'s arm.",
    sam: "Something fuzzy with eight legs just landed on my arm. Rubber. I knew it. Mostly.", twin: "Spider! Spider! Spiiiider! It's rubber. I knew that." },
  glitter: { name: "a jar of glitter", short: "glitter", cats: ["colorful", "messy"], style: "tap", power: 70, sound: "sparkle",
    does: "You sprinkle glitter all over {T}'s hair. It will be there for weeks.",
    sam: "Everything feels gritty and sparkly. Glitter! That stuff never comes out!", twin: "Glitter! In my hair! In my ears! It never comes out!" },
  sticky: { name: "a pad of sticky notes", short: "sticky notes", cats: ["sneaky"], style: "aim", power: 55, sound: "rustle",
    does: "You stick sticky notes all over {T}'s back. Every one says {love}.",
    sam: "Why is everyone giggling? There's paper on my back. What does it say? Hey!", twin: "Why is my back crinkling? These say I love my big brother! Gross!" },
  wrap: { name: "a roll of plastic wrap", short: "plastic wrap", cats: ["sneaky"], style: "hold", power: 65, sound: "crinkle",
    does: "You stretch plastic wrap across {T}'s doorway, tight as a drum.",
    sam: "Boing! I walked right into plastic wrap! My cane went right under it. Sneaky.", twin: "Ack! What is this? Plastic wrap? I'm a burrito!" },
  salt: { name: "a salt shaker", short: "salt", cats: ["sneaky"], style: "aim", power: 60, sound: "shake",
    does: "You swap the sugar in {T}'s lemonade for salt.",
    sam: "Pthhh! Salty lemonade! Bleh!", twin: "Bleh! This lemonade is salty! Who did this?" },
  powder: { name: "a bottle of baby powder", short: "baby powder", cats: ["messy"], style: "timing", power: 70, sound: "puff",
    does: "You puff baby powder into {T}'s pillowcase. One flop, and poof!",
    sam: "Cough! Poof! Why does my pillow smell like a baby? Powder!", twin: "Poof! I'm a ghost! Cough, cough! Samual!" },
  alarm: { name: "a loud alarm clock", short: "alarm clock", cats: ["loud"], style: "hold", power: 65, sound: "alarm",
    does: "You hide the alarm clock right under {T}'s chair and set it to ring.",
    sam: "Brrrring! Where is it? I'll find you, little clock. I have excellent ears!", twin: "Brrrring! Ahh! Where is that coming from?" },
  kazoo: { name: "a kazoo", short: "kazoo", cats: ["loud"], style: "tap", power: 50, sound: "kazoo",
    does: "You sneak up and play a kazoo song right in {T}'s ear.",
    sam: "Bzzzz! Okay, that was in tune, I'll give you that. Still annoying!", twin: "Bzzzz! My ear! Samual, you're so annoying!" },
  googly: { name: "a bag of googly eyes", short: "googly eyes", cats: ["sneaky", "colorful"], style: "aim", power: 55, sound: "pop",
    does: "You stick googly eyes on everything near {T}: the lamp, the cup, even {his} shoes.",
    sam: "My cup has little bumpy things on it. Googly eyes? Now my stuff is watching me. You two are weird.", twin: "Everything is staring at me! My shoes have eyes!" },
  string: { name: "a can of silly string", short: "silly string", cats: ["messy", "loud"], style: "hold", power: 80, sound: "string",
    does: "You spray silly string all over {T}, like a one-person party.",
    sam: "Psssst! What is this? Sticky spaghetti? Silly string!", twin: "Psssst! Silly string! It's all over me!" },
  // The holiday surprises: found only in the decorations.
  popper: { name: "a party popper", short: "party popper", holiday: "newyear", cats: ["loud", "colorful", "holiday"], style: "timing", power: 75, sound: "popper",
    does: "You pull the party popper right behind {T}. Bang! Confetti everywhere!",
    sam: "Bang! Happy New Year to you too! There's confetti in my ears!", twin: "Ahh! Confetti! It's not even midnight!" },
  hearts: { name: "a bag of heart confetti", short: "heart confetti", holiday: "valentine", cats: ["colorful", "messy", "holiday"], style: "tap", power: 75, sound: "sparkle",
    does: "You shower {T} in a thousand tiny paper hearts.",
    sam: "Paper hearts? Down my shirt? This is the most loving prank ever.", twin: "Hearts! In my hair! Gross, mushy, love stuff!" },
  greenglitter: { name: "a jar of leprechaun glitter", short: "leprechaun glitter", holiday: "stpatrick", cats: ["colorful", "messy", "holiday"], style: "tap", power: 80, sound: "sparkle",
    does: "You sprinkle green leprechaun glitter all over {T}.",
    sam: "Gritty again! And now you're telling me I'm green? Everyone's calling me Lucky.", twin: "I'm green! I'm all green! I look like a pickle!" },
  snake: { name: "a snake in a can", short: "snake in a can", holiday: "aprilfools", cats: ["loud", "sneaky", "holiday"], style: "timing", power: 85, sound: "boing",
    does: "You hand {T} a can of peanuts. Out springs a giant cloth snake!",
    sam: "Boing! A snake! A fake snake! April Fools, I get it!", twin: "Aaaah! Snake! Oh. April Fools. Very funny." },
  slimeegg: { name: "a plastic egg full of slime", short: "slime egg", holiday: "easter", cats: ["messy", "sneaky", "holiday"], style: "timing", power: 80, sound: "squish",
    does: "You hide a slime-filled plastic egg in {T}'s basket. {He} opens it, and squish!",
    sam: "Squish! This egg is full of goo! That's not chocolate!", twin: "Ew! Slime! My Easter egg is full of slime!" },
  flower: { name: "a squirting flower", short: "squirting flower", holiday: "mothers", cats: ["cold", "sneaky", "holiday"], style: "timing", power: 70, sound: "squirt",
    does: "You offer {T} a flower to smell. It squirts water right in {his} face.",
    sam: "Smells like roses and... water up my nose! A squirting flower!", twin: "Aww, a flower for me? Pssh! Water in my face! Not cool!" },
  bbq: { name: "a bottle of barbecue sauce", short: "barbecue sauce", holiday: "fathers", cats: ["messy", "holiday"], style: "hold", power: 80, sound: "squish",
    does: "You squirt barbecue sauce into {T}'s favorite slippers.",
    sam: "Squelch! My slippers are full of barbecue sauce! Now I smell like a picnic.", twin: "Squelch! Barbecue sauce in my slippers! Ew, ew, ew!" },
  skeleton: { name: "a rubber skeleton hand", short: "skeleton hand", holiday: "halloween", cats: ["sneaky", "loud", "holiday"], style: "timing", power: 90, sound: "creepy",
    does: "You reach out with the rubber skeleton hand and tap {T} on the shoulder. Tap, tap.",
    sam: "A bony hand on my shoulder! Ha! Plastic. Nice one, for Halloween.", twin: "Aaaah! A skeleton hand! Happy Halloween, my foot!" },
  cranberry: { name: "a can of wobbly cranberry sauce", short: "cranberry sauce", holiday: "thanksgiving", cats: ["messy", "cold", "holiday"], style: "timing", power: 80, sound: "squish",
    does: "You slide cold, wobbly cranberry sauce into {T}'s slipper.",
    sam: "Wobble, wobble, squish! Cold cranberry sauce in my slipper!", twin: "It's wobbling on my foot! Cranberry sauce! Why?" },
  bells: { name: "a string of jingle bells", short: "jingle bells", holiday: "christmas", cats: ["loud", "sneaky", "holiday"], style: "aim", power: 75, sound: "jingle",
    does: "You sew jingle bells onto {T}'s slippers. Now everywhere {he} goes, jingle, jingle.",
    sam: "Jingle, jingle! Now I sound like a reindeer! At least I'll hear you two laughing.", twin: "Jingle, jingle! I can't sneak anywhere now! Samual!" }
};

// ---- The science lab: two things mixed make something much better ------------------------------------------
var RECIPES = {
  rainbowfoam: { name: "Rainbow Foam", a: "shaving", b: "coloring", cats: ["messy", "colorful", "lab"], style: "hold", power: 140, sound: "hiss",
    does: "You fill {T}'s slippers with Rainbow Foam. {His} feet turn seven colors.",
    sam: "My feet feel like a squishy cloud! And you say they're rainbow colored? I believe you.", twin: "My feet are rainbow! Every color! It won't wash off!" },
  arctic: { name: "Arctic Splash", a: "water", b: "ice", cats: ["cold", "lab"], style: "timing", power: 140, sound: "splash",
    does: "You tip the Arctic Splash over {T}'s head. It's colder than a penguin's toes.",
    sam: "Brrrrr! That's colder than the North Pole! My teeth are chattering!", twin: "Brrrrr! Arctic Splash! I'm a popsicle!" },
  shampoomice: { name: "Shampoo Mice", a: "shampoo", b: "mice", cats: ["loud", "messy", "lab"], style: "tap", power: 150, sound: "squeak",
    does: "You set loose the Shampoo Mice. They squeak, skitter and blow bubbles all around {T}.",
    sam: "Squeaking! Bubbles! Squeaking bubbles! The shampoo mice are attacking!", twin: "Bubbly mice! Squeaking everywhere! Make them stop!" },
  colorshampoo: { name: "Color-Pop Shampoo", a: "shampoo", b: "coloring", cats: ["colorful", "sneaky", "lab"], style: "aim", power: 150, sound: "squirt",
    does: "You swap {T}'s shampoo for Color-Pop Shampoo. One wash, and {his} hair is bright green.",
    sam: "My hair feels normal, but you two keep calling me Broccoli Head. Is it green? It's green, isn't it.", twin: "My hair is green! Green! I'm a broccoli!" },
  saltysundae: { name: "Sneaky Salty Sundae", a: "whipped", b: "salt", cats: ["sneaky", "messy", "lab"], style: "aim", power: 130, sound: "whip",
    does: "You hand {T} a beautiful sundae, topped with sneaky salty cream.",
    sam: "Mmm, a sundae... Blech! It's salty! That's the worst ice cream ever!", twin: "Yum, a sundae! Bleh! It's salty! A seawater sundae!" },
  tickleturbo: { name: "Tickle Turbo 3000", a: "feather", b: "alarm", cats: ["tickle", "loud", "lab"], style: "tap", power: 150, sound: "feather",
    does: "You switch on the Tickle Turbo 3000. Spinning feathers tickle {T} from every side.",
    sam: "Ha ha ha! Stop! It's a tickle robot! I surrender!", twin: "Ha ha ha! Make it stop! The feathers are spinning!" },
  glittercard: { name: "Glitter Surprise Card", a: "glitter", b: "sticky", cats: ["colorful", "messy", "sneaky", "lab"], style: "timing", power: 140, sound: "sparkle",
    does: "You give {T} a card. When {he} opens it, poof! A cloud of glitter.",
    sam: "A card for me? Aww. Poof! Glitter! I trusted you!", twin: "A card? Poof! Glitter everywhere! You're the worst brother ever!" },
  clownkit: { name: "Instant Clown Kit", a: "makeup", b: "powder", cats: ["colorful", "sneaky", "lab"], style: "aim", power: 150, sound: "brush",
    does: "You give {T} the full clown look: a white face, a red nose and rosy cheeks.",
    doesSam: "Working by touch, you give {T} the full clown look: a white face, a red nose and rosy cheeks.",
    sam: "I feel powdery and waxy. Please tell me I make a handsome clown.", twin: "I look like a clown! Who honked my nose? Samual!" },
  spiderparade: { name: "Spider Parade", a: "spider", b: "googly", cats: ["sneaky", "lab"], style: "timing", power: 140, sound: "scuttle",
    does: "You send the Spider Parade marching across {T}'s pillow, googly eyes wobbling.",
    sam: "Lots of tiny legs on my pillow! Rubber spiders with googly eyes? I can feel them wobbling!", twin: "A whole parade of spiders! With googly eyes! Why are they staring?" },
  bluecream: { name: "Blue Whipped Wonder", a: "whipped", b: "coloring", cats: ["colorful", "messy", "lab"], style: "hold", power: 140, sound: "whip",
    does: "You top {T}'s pancakes with Blue Whipped Wonder. {His} tongue turns blue.",
    sam: "Delicious pancakes. They say my tongue is blue now. I'll take their word for it.", twin: "My tongue is blue! Totally blue! I look like a blueberry!" },
  snowpillow: { name: "Snowstorm Pillow", a: "powder", b: "feather", cats: ["messy", "tickle", "lab"], style: "timing", power: 140, sound: "puff",
    does: "You swap {T}'s pillow for the Snowstorm Pillow. One flop, and feathers and powder fly everywhere.",
    sam: "Flop. Poof! Feathers and powder! It's snowing indoors!", twin: "Poof! It's snowing feathers! In my room!" },
  stickydoor: { name: "Super Sticky Doorway", a: "wrap", b: "sticky", cats: ["sneaky", "lab"], style: "hold", power: 130, sound: "crinkle",
    does: "You fill {T}'s doorway with sticky wrap and notes. {He} walks right into it.",
    sam: "Stuck! I'm stuck in a web of tape and notes! I'll get you for this!", twin: "I'm stuck! It's like a spider web of sticky notes!" },
  whoopeedeluxe: { name: "Whoopee Deluxe", a: "whoopee", b: "powder", cats: ["loud", "messy", "lab"], style: "timing", power: 150, sound: "whoopee",
    does: "You slide the Whoopee Deluxe onto {T}'s chair. Pfffbt! And a puff of powder!",
    sam: "Pfffbt! Poof! That was loud and dusty! Not me! Not me!", twin: "Pfffbt! Poof! That wasn't me! And now I'm all powdery!" },
  kazooalarm: { name: "Kazoo Alarm Clock", a: "alarm", b: "kazoo", cats: ["loud", "lab"], style: "hold", power: 130, sound: "kazoo",
    does: "You hide the Kazoo Alarm Clock under {T}'s chair. It plays a kazoo song at full blast.",
    sam: "Bzzz bzzz bzzz! A kazoo alarm! You two are doomed!", twin: "Bzzzz! A kazoo alarm clock? Why would anyone make that?" },
  foamcannon: { name: "Foam Cannon", a: "string", b: "shaving", cats: ["messy", "loud", "lab"], style: "hold", power: 160, sound: "string",
    does: "You fire the Foam Cannon. A wave of foamy silly string covers {T} from head to toe.",
    sam: "Splooosh! I'm a foam snowman! You two will pay!", twin: "Splooosh! A foam cannon! I'm covered! Samual!" },
  rainbowice: { name: "Rainbow Ice Cubes", a: "ice", b: "coloring", cats: ["cold", "colorful", "sneaky", "lab"], style: "aim", power: 130, sound: "clink",
    does: "You drop Rainbow Ice Cubes into {T}'s lemonade. It turns purple, then green, then muddy brown.",
    sam: "My lemonade tastes fine, but you two keep shrieking about colors. What is in my drink?", twin: "My lemonade is changing colors! Purple! Green! Brown! Ew!" }
};

// ---- The library -----------------------------------------------------------------------------------------
var BOOKS = [
  { id: "foam", title: "The Foam Files", by: "Professor Bubbles", teaches: "rainbowfoam", text: "Shaving cream holds color beautifully. Mix shaving cream with food coloring in the science lab, and you get Rainbow Foam. It is perfect for filling slippers." },
  { id: "brr", title: "Brrr! A Guide to Cold Things", by: "Ima Shiver", teaches: "arctic", text: "Cold water is good. Cold water with ice cubes is better. Mix bottled water and ice cubes in the lab, and the experts call it an Arctic Splash." },
  { id: "squeaks", title: "Bubbles and Squeaks", by: "Minnie Mouseworth", teaches: "shampoomice", text: "Wind-up toy mice love a bubble bath. Soak them in shampoo in the lab, wind them up, and they squeak and blow bubbles everywhere. Shampoo Mice!" },
  { id: "hair", title: "The Hair Color Handbook", by: "Dye Anne Rainbow", teaches: "colorshampoo", text: "A few drops of food coloring in a bottle of shampoo makes Color-Pop Shampoo. Hair turns green after one wash. It washes out. Eventually." },
  { id: "desserts", title: "Desserts of Doom", by: "Chef Sal T. Pepper", teaches: "saltysundae", text: "Whip salt into whipped cream, and it looks exactly the same. Serve a Sneaky Salty Sundae and watch the face they make." },
  { id: "robots", title: "Robots That Tickle", by: "Doctor Gigglesworth", teaches: "tickleturbo", text: "An alarm clock's spinning gears plus a feather equals the Tickle Turbo 3000. Nobody can resist it. Nobody." },
  { id: "sparkle", title: "The Sparkle Book", by: "Glenda Glitterton", teaches: "glittercard", text: "Fold a sticky note into a card, fill it with glitter, and you have a Glitter Surprise Card. Friendship, plus chaos." },
  { id: "circus", title: "Circus Faces", by: "Honk McNose", teaches: "clownkit", text: "Baby powder for a white face and makeup for a red nose make an Instant Clown Kit. Practice on a sleeping sibling." },
  { id: "crawly", title: "Creepy Crawly Crafts", by: "Ann T. Legs", teaches: "spiderparade", text: "Glue googly eyes onto rubber spiders and you have a Spider Parade. They wobble when they walk. Brr." },
  { id: "pancakes", title: "Pancake Pranks", by: "Sue Preme", teaches: "bluecream", text: "Whipped cream mixed with food coloring makes Blue Whipped Wonder. It turns tongues blue for an hour." },
  { id: "weather", title: "Indoor Weather", by: "Stormy Knight", teaches: "snowpillow", text: "Stuff a pillow with feathers and baby powder, and you get the Snowstorm Pillow. One flop, and it snows indoors." },
  { id: "tape", title: "Tape Tricks", by: "Stella Stickler", teaches: "stickydoor", text: "Plastic wrap and sticky notes make the Super Sticky Doorway. Your victim walks right into a web of paper." },
  { id: "sounds", title: "The Science of Silly Sounds", by: "Professor Pfffbt", teaches: "whoopeedeluxe", text: "Fill a whoopee cushion with baby powder, and you get the Whoopee Deluxe: a rude noise and a puff of smoke, together at last." },
  { id: "wakeup", title: "Wake Up, Sleepyhead!", by: "Rooster McCrow", teaches: "kazooalarm", text: "Tape a kazoo to an alarm clock's bell, and you have the Kazoo Alarm Clock. It wakes the whole street." },
  { id: "engineering", title: "Foam Engineering", by: "Ima Squirt", teaches: "foamcannon", text: "Silly string and shaving cream, mixed under pressure, make the Foam Cannon. Stand back. Way back." },
  { id: "kitchen", title: "Kitchen Chemistry for Kids", by: "Chef Fizzy", teaches: "rainbowice", text: "Freeze food coloring into ice cubes and you get Rainbow Ice Cubes. Drop them in a drink and watch it change color." },
  { id: "sneak", title: "Sneaking for Beginners", by: "Tippy Toes", tip: "When your target is making noise, move. When it goes quiet, freeze. Big brothers with sharp ears hear every footstep in the quiet. And if a floorboard creaks on one side, step around it the other way." },
  { id: "ears", title: "Ears Like an Owl", by: "Doctor Echo", tip: "People who are blind often learn to notice every sound: footsteps, breathing, the swish of a sleeve, even the way a room echoes. That makes them very hard to sneak up on, and very good at finding you by sound. When you sneak up on sighted people, listen for when they turn to look, and freeze." },
  { id: "comeback", title: "The Comeback Kid", by: "Wise Crack", tip: "In a tease-off, the best comeback turns the tease right back around, about the very same thing. A comeback that only says no is the weakest of all." },
  { id: "map", title: "The Mansion Map", by: "Wiggins the Butler", tip: "The ground floor has the porch, the living room, the dining room, the kitchen, the den, the office, the library, the music room, the Media Center and the half bath. The science lab and the Big Brother Academy are in the basement. Twenty bedrooms, each with its own bathroom, fill the second and third floors, and the Twins' Secret Clubhouse hides behind a bookcase on the third floor." }
];

// ---- Teases ----------------------------------------------------------------------------------------------
// atSam: a sister teases Samual, and Samual answers. atTwin: Samual teases a sister, and she answers.
// good turns it around; ok is fine; bad is weak.
var TEASES = {
  atSam: [
    { t: "Samual, your singing in the shower made the pipes ask for earplugs.", good: "Those pipes were harmonizing. You just don't know talent when you hear it.", ok: "At least I sing in tune. Sometimes.", bad: "No they didn't." },
    { t: "Your cologne walks into a room ten minutes before you do.", good: "That's called making an entrance. You two just make a racket.", ok: "It's a nice smell, okay?", bad: "I don't wear cologne. Much." },
    { t: "You snore so loud, the neighbors think we have a pet bear.", good: "Then be nice to the bear, or he eats your dessert.", ok: "Bears are cool.", bad: "I don't snore!" },
    { t: "Your famous five-alarm chili set off all five smoke alarms. For real.", good: "Those alarms were cheering. Nobody else in this house can cook.", ok: "It was only four alarms.", bad: "Spicy is a flavor, okay?" },
    { t: "Your sock pile is so tall, it has its own zip code.", good: "And I can find any sock in it by touch. Can you find your other shoe?", ok: "I'll do laundry. Someday.", bad: "Those are clean. Probably." },
    { t: "We beat you at the talking chess game. Three times.", good: "I let you win. Twins need confidence.", ok: "Best of seven?", bad: "The game was broken." },
    { t: "Your puns are so bad, the dog left the room.", good: "That dog just couldn't handle my pun-derful talent.", ok: "The dog loves my puns.", bad: "We don't even have a dog." },
    { t: "You practice the same piano song so much, the piano learned it by itself.", good: "Practice makes perfect. Which explains your violin.", ok: "It's a hard song!", bad: "It's the only song I know." },
    { t: "You take longer to pick a playlist than we take to pick outfits.", good: "Impossible. Nothing takes longer than you two. Not even glaciers.", ok: "Music is important.", bad: "That's not true. Is it?" },
    { t: "Mom says you ate the whole pie and blamed the cat.", good: "The cat and I have an agreement. You two weren't invited.", ok: "It was a small pie.", bad: "We don't have a cat. Oh." },
    { t: "Your dance moves sound like a herd of elephants falling down the stairs.", good: "I can hear your dance moves too, and they sound like two confused penguins.", ok: "Elephants are great dancers.", bad: "I wasn't dancing. I was exercising." },
    { t: "You laugh at your own jokes before you even finish them.", good: "Somebody has to. Your jokes never even get that far.", ok: "My jokes are worth it.", bad: "No I don't. Ha ha ha." },
    { t: "You hum so loud while you cook, the soup asked you to stop.", good: "That soup was singing along. Your cooking just screams for help.", ok: "Humming makes it taste better.", bad: "Soup can't talk." },
    { t: "Your room smells like old pizza and gym socks.", good: "And my nose is so good, I know you hid your broccoli under the couch.", ok: "It's a manly smell.", bad: "That's air freshener." }
  ],
  atTwin: [
    { t: "You two take so long in the bathroom, the mirror asked for a vacation.", good: "Beauty takes time. Your hair takes a miracle.", ok: "We were only in there an hour!", bad: "Mirrors can't ask for things." },
    { t: "I can hear you giggling from three floors away. You sound like a pair of squeaky hamsters.", good: "Better than sounding like a foghorn with a cold, like you.", ok: "Hamsters are adorable.", bad: "We don't giggle! Hee hee." },
    { t: "Your favorite band sounds like a blender full of kazoos.", good: "And your favorite band sounds like a grandpa sneezing into a tuba.", ok: "They're number one this week!", bad: "You just don't get music." },
    { t: "You two dress the same, so nobody can tell which one is in trouble.", good: "Exactly. And it works. Who put salt in your lemonade? Nobody knows.", ok: "It's called twin style.", bad: "We don't always match." },
    { t: "Your nail polish smells like a paint factory exploded.", good: "Says the guy whose gym bag could knock out a skunk.", ok: "It's called Strawberry Sparkle.", bad: "It smells like strawberries. Kind of." },
    { t: "You talk on the phone so much, the phone needs a nap.", good: "The phone loves us. Yours only rings when Mom asks where you are.", ok: "We had a lot to talk about!", bad: "It was only three hours." },
    { t: "You burned the cookies so badly, the smoke alarm sang a solo.", good: "The smoke alarm sings every time you make chili, so we're even.", ok: "They were extra crispy on purpose.", bad: "The oven was broken." },
    { t: "You practice the violin like you're trying to scare away cats.", good: "It worked. The cat is hiding in your room, under your smelly socks.", ok: "I'm still learning!", bad: "Cats like violins." },
    { t: "You two finish each other's sentences because you share one brain.", good: "One brain between us is still bigger than yours, brother dear.", ok: "Twin powers are real.", bad: "That's not how brains work." },
    { t: "Your secret diary isn't so secret. You read it out loud to yourself.", good: "Then you heard the part about the whipped cream. Sleep lightly tonight.", ok: "That's private!", bad: "I don't have a diary." },
    { t: "You screamed at a moth last week. A moth.", good: "That moth was the size of a pancake, and you hid behind us.", ok: "It flew right at my face!", bad: "That was my sister." },
    { t: "You take pictures of your cereal.", good: "Our cereal is better looking than your bedhead.", ok: "It was really good cereal.", bad: "Only on weekends." },
    { t: "You spent an hour choosing which sparkly hair clip to wear.", good: "And you spent an hour choosing which sock smelled the least.", ok: "Sparkles matter.", bad: "It was more like fifty minutes." },
    { t: "You lost a staring contest to a goldfish.", good: "That goldfish is a champion. You lost a hide-and-seek game to a lamp.", ok: "Goldfish don't blink. It's not fair.", bad: "I wasn't ready." }
  ]
};

// ---- Lessons: Grandma Rose teaches the twins, Uncle Rex teaches Samual ---------------------------------------
// Each drill is played for real, with no one to catch you. sneak: ears (move in the noise) or eyes (freeze
// when they look). creaks: squeaky floorboards. strike: one of the four prank styles. quiz: comebacks.
var TEACHERS = {
  twins: { role: "grandma", name: "Grandma Rose", room: "clubhouse", place: "the Twins' Secret Clubhouse",
    about: "Grandma Rose, Mom's mother, who was the greatest prankster of her day. She teaches the twins in their secret clubhouse.",
    hello: "Come in, my darlings, come in. Close the bookcase behind you. Your grandmother pranked her brothers for sixty years, and now it's your turn to learn.",
    pass: ["That's my girl!", "Wonderful! You get that from me, you know.", "Perfect. Your brother doesn't stand a chance."],
    fail: ["Oh, sweetie. Let's try that again.", "Not quite, dear. Practice makes perfect.", "Hmm. Your brother would have heard that a mile away."] },
  samual: { role: "uncle", name: "Uncle Rex", room: "academy", place: "the Big Brother Academy",
    about: "Uncle Rex, Mom's big brother, who has tormented her for thirty years and still does. He teaches Samual in the basement.",
    hello: "Samual, my boy! Welcome to the Big Brother Academy. Your mom is my little sister, and I have pranked her every single day since nineteen ninety-six. Let's get to work.",
    pass: ["Ha! That's my nephew!", "Beautiful. Your mother will be so annoyed.", "Excellent work, kid."],
    fail: ["Whoa, whoa. Again.", "Not bad, but your sisters would have spotted that.", "Hmm. Let's run that one more time."] }
};
// The units: eight of five lessons, 40 in all, for each side. Each lesson gets a little harder.
// Drills: sneak (mode, steps, creaks), strike (style, speed), lab (the three lab steps), quiz (teases or rules).
var UNITS = [
  { key: "sneak", name: "Sneaking",
    say: { twins: "Your brother hears everything, dears. So we hide our footsteps inside his noise. Move while he snores, and freeze in the quiet.",
      samual: "Your sisters have sharp eyes, but you have sharp ears, and that's better. When you hear a chair creak and one of them goes hm, she's looking around. Freeze. When she goes back to giggling, move." },
    lessons: [["first steps", "Four steps. Nice and easy.", { steps: 4 }], ["longer sneaks", "Six steps this time.", { steps: 6 }],
      ["squeaky floorboards", "This old house creaks. A little creak on one side means a squeaky board ahead: step around it the other way.", { steps: 6, creaks: 0.5 }],
      ["a creaky old house", "More squeaky boards. Listen for which side.", { steps: 7, creaks: 0.6 }], ["sneaking fast", "Eight steps, and the noise comes and goes faster.", { steps: 8, creaks: 0.4, speed: 1.25 }]] },
  { key: "timing", name: "Timing", style: "timing",
    say: { twins: "Cold water, whoopee cushions, rubber spiders: it's all timing. Press Space right at the top of the tone, at the ding.", samual: "The whoopee cushion is an art, Samual. It's all timing. Press Space right at the top of the tone, at the ding." },
    lessons: [["the rising tone", "Three tones.", { n: 3 }], ["a little faster", "The tone rises a bit faster now.", { n: 3, speed: 1.15 }], ["five in a row", "Five in a row. Stay sharp.", { n: 5, speed: 1.1 }],
      ["fast tones", "Fast ones now.", { n: 4, speed: 1.3 }], ["the whoopee master", "The fastest tones of all. A true whoopee master.", { n: 4, speed: 1.45 }]] },
  { key: "tap", name: "Quick fingers", style: "tap",
    say: { twins: "Feathers and glitter need quick fingers. When you hear go, tap Space as fast as you can until the bell.", samual: "Wind-up mice need winding. Fast. When you hear go, tap Space as fast as you can until the bell." },
    lessons: [["first taps", "Two rounds.", { n: 2 }], ["faster fingers", "You need more taps now.", { n: 2, speed: 1.15 }], ["three rounds", "Three rounds in a row.", { n: 3, speed: 1.15 }],
      ["lightning fingers", "Lots of taps, very fast.", { n: 2, speed: 1.3 }], ["the tickle champion", "The tickle champion's test.", { n: 3, speed: 1.4 }]] },
  { key: "aim", name: "Aiming by ear", style: "aim",
    say: { twins: "Makeup and food coloring go exactly where they belong. Press the arrow for each beep: left, right, or Up for the high one in the middle.", samual: "You'll do this by ear, which is how the pros do it anyway. Press the arrow for each beep: left, right, or Up for the high one in the middle." },
    lessons: [["three beeps", "Three beeps a round.", { n: 2, len: 3 }], ["four beeps", "Four beeps now.", { n: 2, len: 4 }], ["five beeps", "Five beeps.", { n: 2, len: 5, speed: 1.1 }],
      ["quick beeps", "Six beeps, and quicker.", { n: 2, len: 6, speed: 1.2 }], ["the makeup artist", "Seven quick beeps. A true artist.", { n: 2, len: 7, speed: 1.3 }]] },
  { key: "hold", name: "Steady hands", style: "hold",
    say: { twins: "Whipped cream and shaving cream take steady hands. Hold Space down, and let go right at the ding.", samual: "Shaving cream in the slippers. Classic. I did it to your mother in nineteen ninety-eight. Hold Space down, and let go right at the ding." },
    lessons: [["the first squirt", "Three holds.", { n: 3 }], ["steadier", "A little quicker.", { n: 3, speed: 1.15 }], ["five holds", "Five in a row.", { n: 5, speed: 1.1 }],
      ["quick holds", "Quicker still.", { n: 4, speed: 1.3 }], ["the shaving cream master", "The master's test.", { n: 4, speed: 1.45 }]] },
  { key: "lab", name: "Lab work",
    say: { twins: "Goggles on, girls. Every lab creation takes three steps: measure, stir and heat. We practice with plain water. Nothing explodes. Probably.", samual: "Every great creation takes three steps: measure, stir and heat. We practice with plain water first." },
    lessons: [["measure, stir, heat", "One whole creation.", { n: 1 }], ["a faster mix", "A little faster.", { n: 1, speed: 1.15 }], ["two batches", "Two creations in a row.", { n: 2, speed: 1.1 }],
      ["a rush order", "Fast, please.", { n: 2, speed: 1.3 }], ["the mad scientist", "The mad scientist's test.", { n: 2, speed: 1.45 }]] },
  { key: "tease", name: "Comebacks",
    say: { twins: "When your brother teases you, never just say no. Take what he said, and turn it right back around on him. I'll pretend to be Samual. Ahem.", samual: "Your sisters will tease you, two against one. Never just deny it. Take what they said, and flip it right back. I'll be your sister. Ahem." },
    lessons: [["the first comeback", "Three teases.", { from: 0 }], ["turn it around", "Three more.", { from: 3 }], ["quick wit", "Three more.", { from: 6 }], ["the snappy reply", "Three more.", { from: 9 }], ["the comeback king", "The hardest three.", { from: 11 }]] },
  { key: "rules", name: "The Prank Rules",
    say: { twins: "Now the most important lessons of all, my darlings. A good prank is safe and never cruel. Everybody laughs at the end, even your brother. I'll describe a prank. You tell me: is it okay, or not?",
      samual: "Now listen up, kid, because this matters most. A good prank is safe and never cruel. Everybody laughs at the end, even your sisters. I'll describe a prank. You tell me: okay, or not okay?" },
    lessons: [["safe and silly", "Five pranks to judge.", { rules: 0 }], ["never cruel", "Five more.", { rules: 5 }], ["things people need", "Five more.", { rules: 10 }], ["when to stop", "Five more.", { rules: 15 }],
      ["ready for the exam", "Now put it all together: a sneak, two pranks, and five rules.", { steps: 7, creaks: 0.4, mixed: true, rules: 20 }]] }
];
// The Prank Rules. ok: true if it's a safe, fun prank. side: only asked of that side.
var RULES = [
  { q: "Filling your sleeping brother's hand with whipped cream, then tickling his nose with a feather.", ok: true, why: "Safe and silly. It's messy, it washes off, and everyone laughs.", side: "twins" },
  { q: "Filling your sister's slippers with whipped cream.", ok: true, why: "Safe and silly. It washes right off.", side: "samual" },
  { q: "Sticking notes on someone's back that say I love my sister.", ok: true, why: "Harmless. Paper peels right off." },
  { q: "Putting a whoopee cushion on someone's chair.", ok: true, why: "A classic. Nobody gets hurt, and it's very, very funny." },
  { q: "Pulling a chair away just as someone sits down.", ok: false, why: "Never. They can fall and really get hurt. A whoopee cushion is the safe way to do a chair prank." },
  { q: "Dropping a few ice cubes down someone's back.", ok: true, why: "Cold, surprising and harmless." },
  { q: "Teasing someone about how they look.", ok: false, why: "That's cruel, not funny. Tease about silly things, like snoring or bad singing, never about who someone is." },
  { q: "Making fun of Samual for being blind.", ok: false, why: "Never. That's cruel. Being blind is part of who he is, and his ears and his cane make him the hardest one in the house to prank anyway." , side: "twins" },
  { q: "Making fun of your sisters for being twins.", ok: false, why: "Not okay. Tease about silly things they do, never about who they are.", side: "samual" },
  { q: "Turning someone's milk blue with food coloring.", ok: true, why: "Food coloring is food. It's safe, and blue milk is hilarious." },
  { q: "Hiding Samual's white cane.", ok: false, why: "Never. His cane is how he gets around safely. Never touch anything someone needs to be safe: a cane, glasses, hearing aids, a wheelchair or medicine.", side: "twins" },
  { q: "Hiding your sister's inhaler or her glasses.", ok: false, why: "Never. Nobody touches the things someone needs to be safe or healthy: glasses, medicine, an inhaler, a cane.", side: "samual" },
  { q: "Moving the furniture into Samual's path while he walks.", ok: false, why: "Never. Samual knows where everything is, and moving things into his way can make him fall. Put things back where they belong.", side: "twins" },
  { q: "Leaving toys on the stairs so someone trips.", ok: false, why: "Never. Falls on the stairs hurt. No pranks on the stairs, ever." },
  { q: "Putting soap in someone's drink.", ok: false, why: "No. Never put anything that isn't food into food or drinks. Salt and food coloring are fine, because they are food." },
  { q: "Swapping the sugar in someone's lemonade for salt.", ok: true, why: "Okay. Salt is food. One salty sip, a funny face, and that's it." },
  { q: "Spraying shaving cream into someone's eyes.", ok: false, why: "Never. Nothing near the eyes, ever. Shaving cream goes in slippers, not faces." },
  { q: "Shouting fire to scare someone.", ok: false, why: "Never fake an emergency. It's scary and dangerous, and nobody would trust a real warning." },
  { q: "Blowing an air horn right in someone's ear.", ok: false, why: "No. Loud noises close to the ears can hurt hearing, and Samual depends on his ears. A kazoo from across the room is plenty." },
  { q: "Putting googly eyes on everything in the fridge.", ok: true, why: "Perfect. Harmless, they peel off, and the fridge is watching." },
  { q: "Pranking your sibling after they've said, for real, please stop.", ok: false, why: "When someone really says stop, you stop. Pranks are only fun when everyone is having fun." },
  { q: "Pranking someone who is sick or sad.", ok: false, why: "Not okay. Wait until they feel better. Then cheer them up first, and prank them next week." },
  { q: "Breaking someone's things for a prank.", ok: false, why: "No. A good prank washes off, peels off or cleans up. Nothing gets broken or ruined." },
  { q: "Wind-up toy mice running around someone's feet.", ok: true, why: "Safe and squeaky. Toys can't hurt anyone." },
  { q: "Locking someone in a room.", ok: false, why: "Never. Nobody gets trapped. Ever." },
  { q: "Putting something someone is allergic to in their food.", ok: false, why: "Never, ever. Allergies can make people very sick." },
  { q: "Making a video of a prank to embarrass someone in front of the whole school.", ok: false, why: "Not okay. Pranks stay in the family, and everybody laughs together." },
  { q: "Messing with Samual's screen reader or braille display.", ok: false, why: "No. Those are tools he needs to read and do his homework. Prank him, never his tools.", side: "twins" },
  { q: "Unplugging your sister's laptop while she's writing her homework.", ok: false, why: "No. Ruining someone's work isn't a prank. Prank her, not her homework.", side: "samual" },
  { q: "Filling someone's slippers with shaving cream.", ok: true, why: "Squishy and harmless. It washes right out." },
  { q: "Stretching plastic wrap across a doorway at chest height, so nobody trips.", ok: true, why: "Okay. Funny and soft, and at chest height nobody can trip over it." },
  { q: "Sprinkling glitter in someone's hair.", ok: true, why: "Safe. Very sparkly. Very annoying. It washes out, eventually." }
];
function rulesFor(side) { return RULES.filter(function (r) { return !r.side || r.side === side; }); }
function buildLessons(side) {
  var out = [];
  UNITS.forEach(function (u, ui) {
    u.lessons.forEach(function (l, li) {
      var o = l[2], drills = [], name = u.name + " " + (li + 1) + ": " + l[0];
      var sp = o.speed || 1;
      var sneak = function () { return { t: "sneak", mode: side === "twins" ? "ears" : "eyes", steps: o.steps, creaks: o.creaks || 0, speed: sp }; };
      if (u.key === "sneak") drills.push(sneak());
      else if (u.style) for (var k = 0; k < o.n; k++) drills.push({ t: "strike", style: u.style, speed: sp, len: o.len });
      else if (u.key === "lab") for (var j = 0; j < o.n; j++) drills.push({ t: "strike", style: "hold", name: "Measure", speed: sp }, { t: "strike", style: "aim", lr: true, name: "Stir", speed: sp }, { t: "strike", style: "timing", name: "Heat", speed: sp });
      var les = { unit: ui, name: name, say: (li === 0 ? u.say[side] + " " : "") + l[1], drills: drills };
      if (u.key === "tease") les.quiz = { teases: side === "twins" ? "atTwin" : "atSam", from: o.from, n: 3 };
      if (u.key === "rules" && !o.mixed) les.quiz = { rules: o.rules, n: 5 };
      if (o.mixed) { les.drills = [sneak(), { t: "strike", style: "timing", speed: 1.2 }, { t: "strike", style: "hold", speed: 1.2 }]; les.quiz = { rules: o.rules, n: 5, after: true }; }
      out.push(les);
    });
  });
  return out;
}
var LESSONS = { twins: buildLessons("twins"), samual: buildLessons("samual") };
// The Tormenting Sibling Exam, given by Mom once all 40 lessons are passed.
var EXAM = {
  name: "The Tormenting Sibling Exam",
  hello: { twins: "So. Grandma Rose says you've finished all forty lessons. Fine. If you two are going to torment your brother, you'll do it properly. Safely, and never cruelly. This is the Tormenting Sibling Exam. Pass it, and you get your official Tormenting License.",
    samual: "So. Uncle Rex says you've finished all forty lessons. Of course he does. Fine. If you're going to torment your sisters, you'll do it properly. Safely, and never cruelly. This is the Tormenting Sibling Exam. Pass it, and you get your official Tormenting License." },
  drills: [{ t: "sneak", steps: 8, creaks: 0.4, speed: 1.2 }, { t: "strike", style: "timing", speed: 1.25 }, { t: "strike", style: "tap", speed: 1.25 }, { t: "strike", style: "aim", len: 5, speed: 1.2 },
    { t: "strike", style: "hold", speed: 1.25 }, { t: "strike", style: "hold", name: "Measure", speed: 1.2 }, { t: "strike", style: "aim", lr: true, name: "Stir", speed: 1.2 }, { t: "strike", style: "timing", name: "Heat", speed: 1.2 }],
  quiz: { teases: 3, rules: 6 },
  pass: { twins: "Well. I'm a little impressed. Here is your official Tormenting License, girls. Safe pranks only, nothing cruel, and you stop when someone really says stop. Now go. Your brother is somewhere in this house. And I didn't say that.",
    samual: "Well. I'm a little impressed. Here is your official Tormenting License, Samual. Safe pranks only, nothing cruel, and you stop when someone really says stop. Now go. Your sisters are giggling upstairs. And I didn't say that." },
  fail: "Not yet. You need seventy to pass. Practice with your teacher, and come back. I'm not handing out licenses to just anybody."
};
var LESSON_GIFTS = ["feather", "whipped", "water", "glitter", "makeup", "shaving", "coloring", "mice", "string", "ice", "googly", "sticky", "kazoo", "whoopee", "spider", "powder"];

// ---- The Media Center's sound library: every sound you need to know -----------------------------------------
var SOUND_LIBRARY = [
  ["snore", "Snoring. While Samual snores, you can move."], ["piano", "Samual's piano. Another good time to move."], ["videogame", "Samual's audio game in the Media Center."],
  ["look", "A chair creaks and someone says hm: a sister is looking around. Freeze."], ["chatter", "The twins chatting and giggling."], ["dancegame", "A twin on the dance game."],
  ["creak_warn", "A little creak on one side: a squeaky floorboard ahead. Step around it the other way."], ["creak", "A loud creak: you stepped on the squeaky board."],
  ["heartbeat", "A heartbeat: they're getting suspicious."], ["caught", "Caught!"], ["tiptoe", "A tiptoe step."], ["cane_wood", "Samual's cane on a wooden floor."], ["cane_tile", "Samual's cane on tile."],
  ["step_wood", "Footsteps on wood."], ["step_tile", "Footsteps on tile."], ["step_carpet", "Footsteps on carpet."], ["step_stone", "Footsteps on the stone porch."], ["door", "A door."], ["stairs", "The stairs."],
  ["beep", "A beep: press the arrow for its side."], ["beep_mid", "A high beep in the middle: press Up arrow."], ["ding", "The ding: press Space, or let go of it."], ["go", "Go: start tapping."], ["bell_end", "Time's up."],
  ["good", "A right answer."], ["bad", "A wrong answer."], ["miss", "Too late."], ["found", "You found something."], ["idea", "You got an idea for the lab."],
  ["feather", "A feather."], ["whip", "Whipped cream."], ["hiss", "Shaving cream."], ["splash", "Cold water."], ["drip", "Food coloring."], ["brush", "Makeup."], ["squirt", "Shampoo."], ["squeak", "Wind-up toy mice."],
  ["clink", "Ice cubes."], ["whoopee", "A whoopee cushion."], ["scuttle", "A rubber spider."], ["sparkle", "Glitter."], ["rustle", "Sticky notes."], ["crinkle", "Plastic wrap."], ["shake", "Salt."],
  ["puff", "Baby powder."], ["alarm", "An alarm clock."], ["kazoo", "A kazoo."], ["pop", "Googly eyes."], ["string", "Silly string."],
  ["pour", "Lab step one: pouring."], ["stir", "Lab step two: stirring."], ["bubble", "Lab step three: bubbling."], ["lab_success", "A lab creation worked."], ["fizzle", "A lab mix fizzled."],
  ["laugh_twin", "The twins giggling."], ["laugh_sam", "Samual laughing."], ["crowd_ooh", "Ooh! A great comeback."], ["buzzer", "A weak comeback."]
];

// Levels come in ten chapters of fifteen.
var CHAPTERS = ["Feathers and Foam", "Kitchen Chaos", "Bathroom Business", "Mad Science", "The Library of Mischief", "Upstairs, Downstairs",
  "Sneaky Siblings", "Holiday Havoc", "Master Pranksters", "The Ultimate Torment"];
var RANKS = [[0, "Tiny Troublemaker"], [500, "Junior Joker"], [1500, "Prank Apprentice"], [3500, "Mischief Maker"], [7000, "Chief of Chaos"],
  [12000, "Torment Expert"], [20000, "Prank Professor"], [32000, "Legend of the Mansion"], [50000, "Master of Mischief"]];

// ---- The mansion -----------------------------------------------------------------------------------------
// floor: -1 basement, 0 ground, 1 second, 2 third. floorSound: what your feet sound like there.
// spots: places to search. items: what is found there. idea: a lab recipe you think of there.
var FLOORS = [{ n: -1, name: "the basement" }, { n: 0, name: "the ground floor" }, { n: 1, name: "the second floor" }, { n: 2, name: "the third floor" }];
var ROOMS = [
  { id: "porch", name: "the porch", floor: 0, type: "porch", step: "stone", amb: "amb_porch",
    sight: "A wide wooden porch wraps around the front of the mansion, with a swing, rocking chairs and big flower pots.",
    sense: "A breeze moves past you. Crickets chirp, the porch swing creaks on its chains, and the boards are warm from the sun.",
    spots: [{ name: "the cooler", items: ["water"], idea: "arctic" }, { name: "the storage bench", items: ["string", "spider"] }, { name: "the flower pots", items: [], empty: "Just dirt and one very surprised worm." }] },
  { id: "living", name: "the living room", floor: 0, type: "living", step: "wood", amb: "amb_fire",
    sight: "A huge living room with soft couches, a crackling fireplace and a TV as big as a wall.",
    sense: "The fireplace crackles to your left. The couches are deep and soft, and the room echoes a little, it's so big.",
    spots: [{ name: "the couch cushions", items: ["feather"], idea: "snowpillow" }, { name: "the coffee table drawer", items: ["sticky"] }, { name: "behind the TV", items: [], empty: "Only cables and a lost remote. You put the remote back. You're not a monster." }] },
  { id: "dining", name: "the dining room", floor: 0, type: "dining", step: "wood", amb: "amb_clock",
    sight: "A long dining table with twenty-four chairs, a sparkly chandelier and a cabinet full of fancy plates.",
    sense: "Your cane taps chair after chair along the very long table. A grandfather clock ticks in the corner.",
    spots: [{ name: "the salt and pepper tray", items: ["salt"] }, { name: "the sideboard drawer", items: ["googly"] }, { name: "under the table", items: [], empty: "Crumbs. A lot of crumbs. Somebody eats like a raccoon." }] },
  { id: "kitchen", name: "the kitchen", floor: 0, type: "kitchen", step: "tile", amb: "amb_fridge",
    sight: "A shiny kitchen with two fridges, a giant stove, and a pantry as big as a bedroom.",
    sense: "The fridges hum. The floor tiles are cool and smooth, and it smells like toast and Samual's last batch of chili.",
    spots: [{ name: "the fridge", items: ["whipped", "water"] }, { name: "the freezer", items: ["ice"] }, { name: "the pantry", items: ["coloring", "salt"] }, { name: "the drawer by the sink", items: ["wrap"] }, { name: "the dessert counter", items: [], idea: "saltysundae", empty: "Sundae glasses, all in a row." }] },
  { id: "den", name: "the den", floor: 0, type: "den", step: "carpet", amb: "amb_fire",
    sight: "A cozy den with a big squishy couch, a toy chest and a small fireplace.",
    sense: "Thick carpet muffles your steps. A small fire pops, and the old couch sighs when anyone sits on it.",
    spots: [{ name: "the toy chest", items: ["mice"], idea: "shampoomice" }, { name: "under the couch cushion", items: ["whoopee"] }, { name: "the fireplace mantel", items: ["feather"] }] },
  { id: "office", name: "the office", floor: 0, type: "office", step: "carpet", amb: "amb_clock",
    sight: "Dad's office, with a big desk, two computers, shelves of binders and a supply closet.",
    sense: "A desk clock ticks. The computer fans whir, and the swivel chair squeaks when you bump it.",
    spots: [{ name: "the desk drawer", items: ["sticky", "googly"] }, { name: "the supply closet", items: ["glitter"], idea: "glittercard" }, { name: "the bookshelf", items: ["alarm"] }] },
  { id: "library", name: "the library", floor: 0, type: "library", step: "carpet", amb: "amb_clock",
    sight: "Two stories of books, with a rolling ladder, a reading nook and a fireplace. One whole shelf is braille books, just for Samual.",
    sense: "It's very quiet. The air smells like old paper. Your hand finds the braille shelf, right where it always is.",
    spots: [{ name: "the reading nook", items: ["feather"] }, { name: "the librarian's desk", items: ["sticky"] }], books: true },
  { id: "music", name: "the music room", floor: 0, type: "music", step: "wood", amb: "amb_quiet",
    sight: "A grand piano, a drum set, two violins on stands, and a wall of guitars.",
    sense: "The room rings a little when you walk in. You know every key on that piano by heart.",
    spots: [{ name: "the instrument case", items: ["kazoo"], idea: "kazooalarm" }, { name: "the music closet", items: ["whoopee"] }, { name: "the piano bench", items: [], empty: "Sheet music, and a note in Amy's writing: Samual plays too loud." }] },
  { id: "halfbath", name: "the half bath", floor: 0, type: "bathroom", step: "tile", amb: "amb_drip",
    sight: "A small half bathroom by the den, with a fancy sink and little soaps shaped like seashells.",
    sense: "A faucet drips. The little soaps are shaped like seashells. It echoes in here.",
    spots: [{ name: "the cabinet under the sink", items: ["powder", "shaving"] }, { name: "the mirror shelf", items: ["shampoo"], idea: "colorshampoo" }] },
  { id: "media", name: "the Media Center", floor: 0, type: "media", step: "carpet", amb: "amb_media",
    sight: "A home theater with a giant screen, rows of reclining seats, game consoles, a popcorn machine, a record player and a little karaoke stage.",
    sense: "Speakers all around you: sound comes from every side, perfect for audio games. The seats are soft leather and hum when they recline. It smells like popcorn.",
    spots: [{ name: "the popcorn machine", items: ["salt"] }, { name: "the game console drawer", items: ["mice", "alarm"] }, { name: "the karaoke closet", items: ["kazoo", "string"] }], media: true },
  { id: "academy", name: "the Big Brother Academy", floor: -1, type: "academy", step: "wood", amb: "amb_quiet",
    sight: "A basement workshop turned into a training room, with a chalkboard of prank diagrams and a trophy that says World's Most Annoying Brother. Uncle Rex sits in a folding chair, grinning.",
    sense: "It smells like sawdust and old popcorn. Your hand finds the trophy on the shelf. Its plate says, in braille, World's Most Annoying Brother. Uncle Rex chuckles from his creaky folding chair.",
    spots: [{ name: "Uncle Rex's toolbox", items: ["wrap", "whoopee"] }, { name: "the trophy shelf", items: [], empty: "Trophies for Most Annoying Brother, three years running. Uncle Rex's, all of them." }], school: "samual" },
  { id: "clubhouse", name: "the Twins' Secret Clubhouse", floor: 2, type: "clubhouse", step: "wood", amb: "amb_house",
    sight: "A secret room behind a sliding bookcase, with beanbags, fairy lights, a chalkboard full of prank plans, and a sign: No Brothers Allowed. Grandma Rose sits in a rocking chair, knitting.",
    sense: "The giggling stops the moment you walk in. Your cane bumps a sign. Someone has stuck dots on it that spell, in braille: No Brothers Allowed. A rocking chair creaks, and knitting needles click.",
    spots: [{ name: "the beanbags", items: ["feather", "glitter"] }, { name: "the prank plan box", items: ["sticky", "googly"] }], school: "twins" },
  { id: "lab", name: "the science lab", floor: -1, type: "lab", step: "tile", amb: "amb_lab",
    sight: "A real science lab in the basement, with bubbling beakers, a lab bench, safety goggles and a big red Do Not Touch button.",
    sense: "Beakers bubble and fizz. It smells like vinegar and adventure. The lab bench is cool and smooth, and everything has a braille label.",
    spots: [{ name: "the supply shelves", items: ["coloring", "powder"] }, { name: "the lab fridge", items: ["ice", "water"] }], lab: true }
];
// The bedrooms: the family's own on the second floor, and sixteen guest rooms.
var THEMES = [
  ["Samual's room", "Samual's room has a keyboard, big speakers, a shelf of braille books and a perfectly made bed.", "Everything in your room is exactly where you left it. Your keyboard, your speakers, your braille books."],
  ["Alice's room", "Alice's room is neat and purple, with a chemistry set and a list of lists on the wall.", "It smells like lavender. The floor is clear: Alice never leaves anything out. Suspicious."],
  ["Amy's room", "Amy's room is a happy mess of posters, stuffed animals and a karaoke machine.", "Stuffed animals everywhere. You trip over a karaoke microphone. It squeals."],
  ["Mom and Dad's room", "Mom and Dad's room, with a huge bed and a vanity covered in perfume bottles.", "It smells like Mom's perfume and Dad's coffee. The carpet is extra soft."],
  ["the Rocket Room", "A guest room with glow-in-the-dark stars and a bed shaped like a rocket.", "A guest room. The bed has fins. A rocket bed!"],
  ["the Seashell Room", "A guest room painted like the beach, with seashells on every shelf.", "Seashells click under your fingers on the shelf. It smells like sunscreen."],
  ["the Jungle Room", "A guest room full of plants and a toy monkey hanging from the lamp.", "Leaves brush your face. A speaker plays soft jungle birds."],
  ["the Castle Room", "A guest room with a canopy bed, a suit of armor and a tiny drawbridge rug.", "Your cane clanks against a suit of armor. Very fancy."],
  ["the Snowflake Room", "A white and blue guest room with paper snowflakes and a fuzzy rug.", "It's cool in here. The rug is so fuzzy, it's like walking on a cloud."],
  ["the Dinosaur Room", "A guest room with a giant dinosaur poster and a bed with claws.", "A rubber dinosaur squeaks when you step on it. Rawr."],
  ["the Garden Room", "A sunny guest room with flowery wallpaper and a window box of herbs.", "It smells like mint and basil from the window box."],
  ["the Racecar Room", "A guest room with a racecar bed and checkered flags.", "The bed has a steering wheel. Vroom."],
  ["the Starry Night Room", "A dark blue guest room with a telescope and stars painted on the ceiling.", "A telescope stands on three legs by the window. The room is quiet and cool."],
  ["the Cowboy Room", "A guest room with a saddle chair, a cowboy hat collection and a rope lamp.", "You find a saddle where a chair should be. Yee-haw."],
  ["the Candy Room", "A pink guest room with a candy jar lamp and lollipop pillows.", "It smells like bubblegum. The pillows are shaped like lollipops."],
  ["the Pirate Room", "A guest room like a ship's cabin, with a treasure chest and a parrot statue.", "The floor creaks like a ship. A treasure chest has a big iron lock."],
  ["the Teddy Bear Room", "A guest room with a hundred teddy bears watching from the shelves.", "Fuzzy bears everywhere. A hundred of them, at least."],
  ["the Rainforest Room", "A green guest room with a rain sound machine and hanging vines.", "A sound machine plays soft rain. Vines tickle your arm."],
  ["the Lighthouse Room", "A round guest room in the tower, with a lighthouse lamp and ocean pictures.", "The walls curve all the way around. You hear the wind outside the tower."],
  ["the Attic Room", "The highest guest room, with a slanted ceiling, old trunks and a round window.", "Mind your head: the ceiling slopes down. Old trunks smell like dust and mothballs."]
];
var ROTATE = ["glitter", "mice", "spider", "sticky", "googly", "feather", "kazoo", "string", "alarm", "whoopee", "wrap", "makeup"];
var BATH_ITEMS = [["shaving", "shampoo"], ["makeup", "shampoo"], ["powder", "shampoo"], ["shaving", "powder"], ["makeup", "coloring"]];
(function () {
  for (var i = 1; i <= 20; i++) {
    var th = THEMES[i - 1], floor = i <= 10 ? 1 : 2, own = i <= 4;
    var spots = [];
    if (i === 1) spots = [{ name: "the desk", items: ["alarm"] }, { name: "the closet", items: ["string", "kazoo"] }, { name: "the braille bookshelf", items: [], empty: "Samual's braille books, all in order. Nothing to borrow for a prank." }];
    else if (i === 2) spots = [{ name: "the vanity", items: ["makeup", "glitter"], idea: "clownkit" }, { name: "the closet", items: ["feather"] }, { name: "the chemistry set", items: ["coloring"] }];
    else if (i === 3) spots = [{ name: "the vanity", items: ["makeup"] }, { name: "the toy shelf", items: ["mice", "spider"], idea: "spiderparade" }, { name: "under the bed", items: ["whoopee"] }];
    else if (i === 4) spots = [{ name: "the vanity", items: ["makeup", "powder"] }, { name: "Dad's dresser", items: ["shaving"] }, { name: "the closet", items: [], empty: "Mom's shoes. Hundreds of them. You back away slowly." }];
    else spots = [{ name: "the pillows", items: ["feather"] }, { name: "the dresser", items: [ROTATE[i % ROTATE.length]] }, { name: "the closet", items: [ROTATE[(i * 5 + 3) % ROTATE.length]] }];
    var short = th[0].replace(/^the /, "");
    ROOMS.push({ id: "bed" + i, name: (own ? th[0] : "Bedroom " + i + ", " + th[0]), floor: floor, type: "bedroom", step: "carpet", amb: "amb_house", own: own,
      sight: th[1], sense: th[2], spots: spots, num: i, short: short });
    var b = BATH_ITEMS[i % BATH_ITEMS.length];
    ROOMS.push({ id: "bath" + i, name: "Bathroom " + i + ", next to " + (own ? th[0] : "the " + short.replace(/^the /, "")).replace(/^the the /, "the "), floor: floor, type: "bathroom", step: "tile", amb: "amb_drip", num: i,
      sight: "A bathroom with a big mirror, a bathtub with clawed feet and fluffy towels.", sense: "Tiles click under your cane. A faucet drips, and the towels are fluffy.",
      spots: [{ name: "the medicine cabinet", items: [b[0]] }, { name: "the shower caddy", items: [b[1]] }, { name: "under the sink", items: [], empty: "Spare toilet paper. A mountain of it." }] });
  }
})();

var HELP = "Tormentt is a game about twin sisters, Alice and Amy, and their big brother Samual, who live in a huge mansion and never, ever stop pranking each other. Play as one of the twins and torment Samual, or play as Samual and torment his sisters.\n\n" +
  "Each level gives you a mission. Walk from room to room, search every spot for tools like feathers, whipped cream, shaving cream, cold bottled water, food coloring, makeup, shampoo and toy mice. Read the books in the library for ideas, and mix two tools in the science lab in the basement to make something much better, like Rainbow Foam or Shampoo Mice.\n\n" +
  "When you find your target, choose Prank, and pick what to use. First you sneak up. Samual is blind and has amazing ears, so when you play a sister, step forward with the Up arrow only while he is making noise: snoring, playing piano, cooking. When it goes quiet, freeze. When you play Samual, you sneak up on your sisters by ear: when you hear a chair creak and someone say hm, they are looking around, so freeze until they go back to what they were doing. If you hear a floorboard creak on one side, step around it with the opposite arrow key: Left or Right.\n\n" +
  "Then do the prank. Each tool works its own way. Timing: press Space at the top of the rising tone. Tapping: press Space as fast as you can. Aiming: press the arrow key for each beep: left, right, or Up for the middle. Holding: hold Space down and let go when you hear the ding. On a touch screen, tap once to start and once to stop. R repeats the instructions, and S tells you how close you are and how suspicious they are.\n\n" +
  "If they get too suspicious, you're caught. Then you can talk your way out with a tease-off. You can also start a tease-off any time you're in the same room: they tease you, and you choose a comeback. The best comebacks turn the tease right back around.\n\n" +
  "Before anyone may torment anyone, they need a Tormenting License. The twins learn from Grandma Rose in the Twins' Secret Clubhouse on the third floor, and Samual learns from Uncle Rex in the Big Brother Academy in the basement. Each side takes 40 lessons in eight units: sneaking, timing, quick fingers, aiming by ear, steady hands, lab work, comebacks and the Prank Rules. The Prank Rules say a good prank is safe and never cruel: it washes off, peels off or is just silly; nobody touches a cane, glasses or medicine; nothing goes on the stairs or near the eyes; nothing that is not food goes in food; no faking an emergency; no teasing about who someone is; and when someone really says stop, you stop. Each lesson is played for real, opens when you pass the one before it, and gives points and a gift the first time. After all 40, Mom gives the Tormenting Sibling Exam. Pass it with 70 or more, and you get your license and may play the levels. Choose Lessons on the home page, or walk there.\n\n" +
  "The Media Center on the ground floor has a jukebox with every holiday tune, a sound library where you can hear every sound in the game and learn what it means, and replays of your best pranks.\n\n" +
  "Every level earns up to three stars: one for finishing, one for never getting caught, and one for doing your pranks really well. There are 150 levels in ten chapters. Daily goals give bonus points every day. Your progress is saved by itself, for each player who signs in.\n\n" +
  "Choose the mansion's decorations in the Decorations box: New Year's, Valentine's Day, Saint Patrick's Day, April Fools' Day, Easter, Mother's Day, Father's Day, Halloween, Thanksgiving, Christmas, or none. Each holiday hides a special surprise somewhere in its decorations. But no matter the day, they will torment each other.\n\n" +
  "Keys: Escape goes back. F1 is this help. F2 turns the app voice for menus on or off. F3 turns sound effects on or off. F4 turns the room sounds on or off. On the home page, number keys choose: 9 is lessons and 0 is the Media Center. In a room: W to walk, L for the lab, the bookshelves, the Media Center or a lesson, B for your bag, M for the mission, P to prank, T to tease. In a prank: Up arrow steps, Left and Right step around, Space does it, R repeats, S is the status.";

return { TEACHERS: TEACHERS, LESSONS: LESSONS, LESSON_GIFTS: LESSON_GIFTS, UNITS: UNITS, RULES: RULES, rulesFor: rulesFor, EXAM: EXAM, SOUND_LIBRARY: SOUND_LIBRARY, CHARS: CHARS, ROLES: ROLES, PIPER_VOICES: PIPER_VOICES, HOLIDAYS: HOLIDAYS, ACTS: ACTS, TOOLS: TOOLS, RECIPES: RECIPES, BOOKS: BOOKS, TEASES: TEASES,
  CHAPTERS: CHAPTERS, RANKS: RANKS, FLOORS: FLOORS, ROOMS: ROOMS, HELP: HELP };
})();
if (typeof module !== "undefined") module.exports = TMD;

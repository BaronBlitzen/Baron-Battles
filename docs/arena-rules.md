# Biologists Arena – rules

**⚠ means it is a suggestion that has not been approved.** Approve or change it before building.
Everything without ⚠ is decided.

**Status:** the design below is complete and **all 4 build steps are done** (Dec 2026): all 12 animals, all
5 modes and all 5 maps. Next is tuning numbers after real games. See the build order at the end.

## The game in one paragraph

A goofy cartoon game show run by the Biologists. Each player keeps **one monster** all game, built from a
head, a body and legs taken from different animals. Every round the players vote on a map and a game mode,
rebuild their monster from new random parts, then watch it fight on its own. **Most points after 5 rounds wins.**

- 4–8 players, one TV, one phone each
- About 20 minutes
- Pixel art, goofy cartoon tone
- No betting, no money, no store. The only way to score is through your monster.

## Game flow

1. Join and name your monster (typed or random).
2. Play **5 rounds**. **Round 5 counts double.**
3. Each round has three stages: **Voting → Creature making → Battle**, then a scoreboard.
4. Most points wins. Tiebreak: most knockouts, then a shared win.

## Stage 1: Voting

- The game picks **2 random maps** (from Desert, Arctic, Forest, Island, Lava) and **2 random game modes**
  (from Brawl, King of the Hill, Race, Boss Fight, Team Battle).
- Each player gets **1 vote for the map** and **1 vote for the mode**, on their phone.
- ⚠ About 15 seconds. A tie is broken at random.

## Stage 2: Creature making

- **Round 1:** you get **1 random head, 1 random body and 1 random legs**, so everyone starts with a complete monster.
- **Rounds 2–5: Pass-the-pack draft.** Parts are drafted, not just handed out:
  - Everyone gets a **pack of 4 random parts** (any slot) on their phone. **Keep 1, pass the rest** to the next
    player. Pick from 4, then 3, then 2, and the last part is yours automatically. So everyone ends with **4 parts**.
  - Everyone picks **at the same time**, about **10 seconds per pick**; if time runs out, a random part is picked for you.
  - Passing goes in **scoreboard order**: 1st passes to 2nd, 2nd to 3rd, and so on, and last place passes to 1st.
    Players tied on points keep their order from the last round (⚠ in round 2, ties are random).
  - While drafting, the phone shows your current monster and storage, so you can plan.
  - Then the normal building time (placing, merging, storage): **30 seconds** (60 in a Zoologists Test
    Duel), or less if everyone taps the **Ready** button pinned to the bottom of the phone.
- **Levels:** a part from the same animal as one you already have (equipped or stored) can be **merged**
  to level it up, up to **level 3**. Shown as stars ★★☆, and the part looks bigger.
- **Storage:** 2 slots that hold any part (with its level) for later rounds. Stored parts can also be merged.
- **What's thrown away:** any new part not placed, stored or merged when time runs out goes back to the lab.
  A part you swap off your monster goes to storage if there's room, otherwise it's thrown away.
- **Mythic parts (switched off for now, Dec 2026: `MYTHICS_ON` in `data.js`):** Dragon and Phoenix parts are **Mythic**. Each appears **1/3 as often** as a common part
  (about 7% of parts), and Mythic part cards have a **purple outline**.
- **Catch-up:** from round 2, the lowest players (**1–5 players: the lowest 1; 6–8 players: the lowest 2**;
  everyone tied for that spot counts) get **1 extra part**, and it is **twice as likely to be Mythic**
  (2/3 as often as a common part). ⚠ With the draft: after the passing is done, they get a private
  **Lab Bonus** pick: choose 1 of 3 parts that nobody else sees, each twice as likely to be Mythic.
- **Phone screen:** your monster picture at the top (head, body, legs slots), the new parts below it,
  then the 2 storage slots. **Tap a part, then tap where it goes.** Each part card shows the animal, its slot,
  its stars and one line on what it does. The monster's stats show as bars. A **Ready** button.
- **Time:** 45 seconds, or less if everyone taps Ready.
- **TV:** shows who is ready, but monsters stay hidden. Before the battle, a **monster reveal** shows each
  finished monster with its name.
- Being knocked out **never** removes a part.

## Stage 3: Battle

- **Hands-off:** players don't control their monsters; they fight on their own. No cheer button.
- Each game mode gives the monsters a **brain**: where to walk, whom to attack, and how to score. Walking,
  attacking and knockback are shared, and **any mode can run on any map**.
- Each monster shows its player's color and name. At zero health a monster pops into rubbery pieces.
  The host adds silly captions.

### Brawl
- Everyone fights until **one is left**. **No sudden death** and no time limit, and no respawn.
- If it is still going after **2 minutes**, the battle plays at **2× speed**, then **3× speed at 2:30**, with a
  "⏩ FAST FORWARD" caption on the TV. Only the playback speeds up; the fight itself is unchanged.
- **Brain:** attack the nearest monster (with a little randomness so they don't all pile on one).

### King of the Hill
- A glowing hill zone that **stays in one place**. **Everyone standing on the hill scores** each second.
- **Brain:** monsters off the hill walk to it (only fighting what blocks them); monsters on the hill
  **attack each other to push them off**. No "hunter" monsters.
- Lasts **75 seconds**. Knocked-out monsters **respawn at the edge of the map after 3 seconds**.

### Race
- **Track:** a wide loop that fits on one TV screen; every map has its own track shape. **3 laps**, about
  60–75 s for a fast monster.
- **Brain:** run to the next checkpoint, picking a lane so monsters spread out. Swipe at anyone in reach
  without stopping. Knockback shoves monsters off the racing line or into hazards.
- **Knocked out:** respawn **2 checkpoints back** from the last one passed, after 3 seconds.
- **Lapping:** slow monsters get lapped, and the leaders have to fight their way past them.
- **Obstacles, no shortcuts** (changed Dec 2026): everyone runs the same track. Each map puts 5 obstacles on
  it (a random mix from that map's list), and each one suits certain legs better: Leaping, Climbing, Swimming,
  Fireproof or light monsters get through faster, everyone else slows down or takes the safe lane (stepping
  stones, the gap in a wall, a bridge).
- **End:** when the winner finishes, everyone else gets **15 more seconds**. Anyone still racing is placed by
  how far along they got.

### Boss Fight
- **The boss:** the Head Biologist's latest experiment, a giant monstrosity with **4 heads, 4 bodies and
  4 legs**, each picked at random from all the animals (repeats allowed). Shown on the TV before the fight.
  Looks like four monsters fused into a cross, a head pointing out each way, legs underneath.
  The boss art needs a concept page for the user's OK before building.
- **4 heads:** each attacks on its own, hitting the nearest monster on its side. No side is safe.
  Each head keeps its ability.
- **4 bodies = 4 health bars.** A hit damages the body nearest the attacker, using that body's armor. When a
  body breaks, **its head goes limp** and stops attacking. The boss is defeated when all 4 bodies are broken.
- **4 legs:** speed is the average of its legs, and leg abilities add up. Each broken body makes it **slower**.
- **Boss health** grows with the number of players, so a fight takes about the same time with 4 or 8.
- **Boss brain:** it chases whoever has done the **most damage** to it so far. Every ~8 seconds it does a
  **stomp** that knocks back everyone close by.
- **Player brain:** walk to the boss, spread out around it, and attack. Monsters **ignore each other**.
- **Knocked out:** respawn at the edge of the map after 3 seconds.
- **Length:** up to **75 seconds**, or until the boss is defeated.

### Team Battle
- **Two teams:** Team Petri 🧫 vs Team Beaker 🧪. Each monster gets a team-colored ring under it on the TV.
- **Picking teams:** split by the scoreboard so it's fair: 1st and 4th vs 2nd and 3rd, and so on
  (round 1: random). Teams are shown on the TV and phones before the fight.
  **Zoologists Test Duel:** each player's 2 monsters are always on the same team (each monster carries a
  `team` value, the player's id, for this).
- **Odd number of players:** the smaller team gets a **Lab Specimen**, a monster the game builds from
  3 random parts. It fights like anyone else but scores for no one.
- **Brain:** like Brawl: attack the nearest enemy. No ganging up on purpose.
  **No friendly fire**: teammates can bump but never hurt each other.
- **Rules like Brawl:** no respawn; fight until one team is left. Same fast-forward (2× at 2:00, 3× at 2:30).

## Points

- **Place points:** 1st **5**, 2nd **3**, 3rd **1**. Everyone else 0 for place.
- **How each mode ranks:** Brawl – last one standing is 1st, then reverse order of knockout.
  King of the Hill – most time on the hill. Race – finishing order, then distance. Boss Fight – most damage.
  Team Battle – no places: everyone on the **winning team gets 3**.
- **Ties** (same time or damage) share the higher place.
- **Achievements:** bonus points for things your monster does. Each is +1 unless it says otherwise; one
  monster can earn several. Shown on the TV with an icon after the battle.
  - **Brawl:** 💥 Knockout (+1 each) · 🩸 First Blood (first knockout of the fight) · 🫣 Close Call (finish top 3 with under 10% health) · 🎯 Giant Slayer (knock out the monster leading the scoreboard)
  - **King of the Hill:** 💥 Knockout (+1 each) · 👑 Royal Guard (longest single stay on the hill) · 🚪 Bouncer (shove the most monsters off the hill) · 🔔 At the Bell (on the hill when time runs out)
  - **Race:** 💥 Knockout (+1 each) · ⏱️ Fastest Lap · 🔁 Lapper (+1 for each monster you lap) · 🔄 Comeback (in last place at some point, then finish in the top half; 3+ racers)
  - **Boss Fight:** 🔨 Body Breaker (+1 each boss body you break) · 🗡️ Final Blow (+2; not given if the boss survives) · 🛡️ Iron Will (never knocked out) · 😤 Bait (the boss chased you the longest)
  - **Team Battle:** 💥 Knockout (+1 each) · ⭐ MVP (most damage in the fight, either team) · 🧍 Last Stand (you were the only one left on your team, and your team still won) · 🛡️ Survivor (never knocked out)
- **Round 5 counts double.**
- The TV shows a **scoreboard** after every round.

## Creatures

### Stats
Every monster has these stats. **Any part can change any stat** (most parts change only a few). A monster's
stat is the total from its head, body and legs.

| Stat | What it does |
|---|---|
| **Attack Damage** | Damage per hit |
| **Attack Speed** | How often it attacks |
| **Knockback** | How far its hits push the target |
| **Reach** | How far away its attack can hit (short = bite, medium = long beak, long = tongue, web or flame) |
| **Health** | How much damage it can take before it's knocked out |
| **Armor** | Cuts a share off every hit it takes |
| **Weight** | Heavier monsters get pushed less by knockback (and wind) |
| **Movement Speed** | How fast it walks |
| **Dodge** | Chance that a hit misses it completely |
| **Special Abilities** | Unique tricks on certain parts |

### Labels
Yes/no, checked by maps and modes. A monster has a label if any of its parts gives it.

| Label | Meaning |
|---|---|
| **Swimming** | Moves well in water (each part says how fast) and fights better there (see Water and lava) |
| **Flying** | Flies over gaps, water, lava and sinkholes at full speed; no fall damage |
| **Leaping** | Hops over gaps, logs, snowdrifts, narrow lava cracks and stepping stones |
| **Fireproof** | No damage from lava or burning; moves and fights well in lava (see Water and lava) |
| **Warm** | No cold slowdown or cold damage on the Arctic, but hurt by Desert heat |
| **Climbing** | Walks up trees, rock walls and cliffs |

### Combos
Some parts change other parts:
1. **A part boosts another part**, e.g. Chicken body makes Flying faster; a heavy Turtle body makes Goat hoof kicks push harder.
2. **Parts that work together**, e.g. Frog head (pull in) + Goat legs (kick away).

**No matching-animal bonus.** There is no Purebred or same-animal bonus: mixing animals is the point.

### Water and lava (Dec 2026)
All water is **deep** (there is no shallow water any more). Lava works the same way as water, plus heavy damage.
- **Wading** (in water without Swimming, or in lava without Fireproof): **45% speed** (Walrus head: 80% in
  water) and **attacks do 30% less damage**.
- **At home** (Swimming in water, Fireproof in lava): **+15% damage** and **+10% dodge**.
- **Lava** also does heavy damage every second and sets monsters burning (Fireproof is immune).
- **Freezing water (Arctic):** monsters without Swimming that aren't Warm take damage every second in it.
- **Looks:** monsters sit lower in water and lava, with the surface lapping round them (waders sink deeper than
  swimmers).
- Non-swimmers step round a pond when a small turn does it, but wade straight in when there's no other way.

### Effects
- **Burning:** small damage over a few seconds. Fireproof monsters don't burn.
- **Poison:** damage over a few seconds (Snake's stacks; Spider's is weaker but also slows).
- **Slam damage:** a monster knocked back hard into a wall, tree, rock or another monster takes damage. The faster
  it was flying, the more it hurts. Small pushes never slam. Only the flying monster is hurt. A slam that knocks a
  monster out counts as a knockout for whoever hit it.
- **Fall damage:** falling into a gap, hole or sinkhole hurts. The monster is **stunned for 1 second, then climbs
  out** (Race: at the gap's far side or last checkpoint). Frog and Chicken bodies take **no** fall damage; Frog
  bodies also take no slam damage.

## Part sheet

Stat changes: +1 a little better, +2 clearly better, +3 a lot better (minus = worse). Not listed = no change.
Starting values, to be tuned after watching real battles. Some parts are meant to be better than others.

**🦈 Shark**
- **Head – Huge Chomp:** Attack Damage +2, Attack Speed −1, Knockback +1, Reach short.
  *Frenzy:* attack speed goes up 15% each time it hits the **same target in a row**, up to **7 times** (resets when it switches target).
- **Body – Fish Skin:** Health +2, Armor +1, Weight +2. In water: a little faster and attacks slightly faster.
  Head attaches in front.
- **Legs – Tail Fin:** Movement Speed −2 on land, +4 in water; attacks slightly faster in water. Label **Swimming**.
  *Flop:* moves in bursts on land.

**🐢 Turtle**
- **Head – Snapping Beak:** Attack Damage +1, Knockback −1, Reach short.
  *Lock Jaw:* every few seconds it bites and holds on; the held monster can't move for about 1 second.
- **Body – Shell:** Health +2, Armor +3, Weight +3, Movement Speed −1, Dodge −1, and **10% slower** everywhere. Head attaches in front.
  *Hide in Shell:* once per battle, below 25% health, it pulls in for 3 s: can't move or attack, takes almost no damage.
- **Legs – Stumpy Feet:** Movement Speed −3 on land, Weight +2. Label **Swimming** (slower than Shark).
  *Planted:* knockback against it is cut by **50%**.

**🐔 Chicken**
- **Head – Pecker:** Attack Damage −1, Attack Speed +3, Knockback −1, Reach short.
  *Eye Poke:* each peck has about a 10% chance to make the target miss its next attack.
  *Running Around Like a Headless Chicken:* when the monster reaches 0 health it **runs around wildly for
  3 seconds, then is knocked out**. During those 3 s its head does no damage, it **still scores** (hill time,
  race progress), and other monsters keep attacking it but do no damage. The knockout goes to whoever brought it to 0.
- **Body – Feathers:** Health −2, Weight −2, Movement Speed +1, Attack Speed +1, Dodge +1.
  *Flutter:* no fall damage. Combo *Feathered Flight:* with **Flying**, it flies faster and dodges more.
- **Legs – Runner Legs:** Movement Speed +3, Dodge +2, Weight −1. *Zigzag:* harder to hit while moving.

**🐸 Frog**
- **Head – Sticky Tongue:** Attack Damage −1, Knockback −1, Reach **long**.
  *Yank:* every few seconds the tongue grabs a monster from far away and pulls it up close.
- **Body – Rubbery Body:** Health +1, Weight −1, Dodge +1. *Bouncy:* no damage from falls or slams.
  Takes **50% more knockback**.
- **Legs – Springy Legs:** Movement Speed +1. Labels **Leaping** and **Swimming** (faster than Turtle, slower
  than Shark). *Hop:* moves in big hops over gaps, hazards and even other monsters.

**🐐 Goat**
- **Head – Battering Horns:** Knockback +3, Reach short.
  *Ram:* every few seconds, a short running start and a headbutt with **double knockback**.
- **Body – Woolly Coat:** Health +1, Weight +1. Label **Warm**. *Wool:* soaks a fixed amount off every hit.
  *Flammable:* burning lasts twice as long.
- **Legs – Hooves:** Movement Speed +2, Knockback +1. Label **Climbing**. *Hoof Kick:* an extra kick every few
  seconds that does a small amount of damage and knocks back. *Sure-Footed:* doesn't slide on ice.

**🦌 Stag**
- **Head – Antlers:** Attack Damage +1, Knockback +1. *Antler Guard:* every hit it takes does a little damage back to the attacker.
- **Body:** Health +1, Movement Speed +1. Label **Warm**.
- **Legs – Hooves:** Movement Speed +3 (faster than Goat). *Hoof Kick* like Goat's. **Can't climb.**

**🕷️ Spider**
- **Head – Fangs:** Attack Damage +1. *Venom:* poison (less than Snake's) that also **slows** the target.
- **Body:** Health −1, Weight −1. *Web Shot:* every **10 s** it wraps an enemy in range (near or far, the one it's fighting first) in a web. The stuck monster **can't move, attack, dodge or be pushed** until it bites the web to pieces (the web has **35 health**; its normal bite damage counts). After breaking free it can't be webbed again for **3 s**. Doesn't work on the boss. On the TV the web is drawn over the stuck monster with a bar for the web left.
- **Legs:** Movement Speed −1. Label **Climbing**.

**🐍 Snake**
- **Head – Fangs:** Attack Damage +1. *Poison Bite:* poison that stacks if it bites again.
- **Body – Scales:** Armor +2, Dodge +1.
- **Legs – Slither:** no legs; the body lies along the ground. Label **Swimming**. *Low and Slippery:* harder to
  knock back. *Sidewinder:* faster on Desert sand.

**🐧 Penguin**
- **Head – Pointy Beak:** Reach **medium** (no damage bonus: the reach is its strength). **Piercing:** its bites ignore armor and crack a hiding Shell (full damage).
- **Body:** Labels **Warm** and **Swimming**. *Belly Slide:* faster on ice.
- **Legs – Waddle:** Movement Speed −2 on land, +4 on ice. (Body and legs ice boosts stack.)

**🦭 Walrus**
- **Head – Tusks:** Attack Damage **+4** (most in the game), Attack Speed −3 (very slow). **Piercing:** its bites ignore armor and crack a hiding Shell (full damage).
  *Haul Out:* climbs out of water and holes instantly.
- **Body – Blubber:** Health **+4** (most in the game), Dodge −2, Weight +3, no armor, **10% slower** everywhere. Label **Warm**.
  Heavy, so it almost always cracks thin ice.
- **Legs – Flippers:** Movement Speed −2 on land (steady, faster than Shark's flop); in water about as fast as
  Frog. Label **Swimming**. *Belly Flop:* when it gets out of the water, it flops onto the nearest monster for a small hit.

**🐉 Dragon (Mythic)**
- **Head – Dragon Maw:** Attack Damage +2, Knockback +1, Reach short (bite) plus long (flame).
  *Flame Breath:* about every 5 s, a cone of fire hits every monster in front of it and sets them **burning**.
- **Body – Dragon Scales:** Health +3, Armor +2, Weight +3, Movement Speed −1. Label **Fireproof**.
- **Legs – Dragon Wings:** Movement Speed +2, Weight −1. Label **Flying**. *Claw Swipe:* extra claw attack every few seconds.

**🔥 Phoenix (Mythic)**
- **Head – Fire Beak:** fast pecks that set targets **burning**.
- **Body – Rebirth:** Health −1. Label **Fireproof**. *Rebirth:* once per battle, when knocked out, it bursts into
  flames (damaging everyone nearby) and comes back with half health. The knockout point still counts.
- **Legs – Fire Wings:** Label **Flying**. *Fire Trail:* leaves a trail of fire that burns monsters who walk
  through it (small damage only).

**Animal count:** 10 common (Shark, Turtle, Chicken, Frog, Goat, Stag, Spider, Snake, Penguin, Walrus) and
2 Mythic (Dragon, Phoenix).

## Maps

Every map works with every mode. Each lists its features, then its layout per mode.

**🏜️ Desert**
- **Wind gusts:** about every 10 s, a gust blows across the map from a random direction (the TV shows a warning
  arrow first). Heavier monsters are pushed less.
- **Sinkholes:** sandy pits that slowly pull in nearby monsters. Falling in = fall damage, 1 s stun, climb out.
  Flying floats over, Leaping hops across.
- **Cacti:** slamming into one does extra slam damage (Frog body still takes none).
- **Rock walls:** Climbing monsters walk over them; everyone else goes around.
- **Heat:** Warm monsters are a little slower and take a very small amount of heat-exhaustion damage over time.
- **The whole TV screen is the arena** (a rectangle walled in by canyon), in every mode.
- **Brawl / Team Battle:** open sand, cacti, rock walls and 3–5 sinkholes spread over the whole screen.
- **King of the Hill:** the hill is on top of a **mesa** in the middle, with ramps on two sides; Climbers go up the
  walls. Gusts blow monsters off the top.
- **Race:** a loop round a canyon rock. Obstacles on the track: sinkholes in a zigzag (Leaping hops over), a rock
  wall most of the way across (Climbing goes over, others use the gap), cactus slaloms (everyone weaves).
- **Boss Fight:** open sand with sinkholes; the boss is too heavy for the wind.

**❄️ Arctic**
- **1–3 jagged chunks of land close together, in freezing water** (Brawl, Team, Hill, Boss). Freezing water:
  Swimmers move well; everyone else wades, and takes damage unless Warm. Crossing between chunks is a risk.
- **Cold:** monsters that aren't Warm are a little slower and take a very small amount of cold damage over time.
- **Ice patches:** monsters slide, so knockback sends them much farther. Goat legs don't slide; Penguin parts are faster.
- **Thin ice:** heavy monsters crack through into the water.
- **Snowdrifts:** slow everyone walking through; Leaping and Flying go over.
- **Ice cliffs:** Climbing monsters go over; everyone else goes around.
- **Brawl / Team Battle:** an ice patch on the biggest chunk with thin ice in it; snowdrifts, ice cliffs and a
  water crack on the land.
- **King of the Hill:** the hill sits on an ice patch in the middle of the biggest chunk.
- **Race:** a loop round a frozen lake, ocean outside. Obstacles: snowdrifts (Leaping), thin ice (heavy monsters
  crack through), slippery ice patches, freezing water cracks (Swimming), ice cliffs (Climbing goes over).
- **Boss Fight:** a big chunk (sometimes with a small one beside it); the boss cracks the ice as it moves, leaving water holes.

**🌲 Forest**
- **Trees:** block movement; knockback into one = slam damage. **Climbing** monsters can go up a tree: only
  long-reach attacks and Flying monsters can reach them there, and they can **drop onto enemies** for a bonus hit.
- **Bushes:** monsters inside are **hidden** and can only be attacked from close range.
- **Burning bushes:** Dragon or Phoenix fire sets a bush alight for a few seconds, burning anyone inside.
- **Fallen logs:** Leaping hops over; everyone else climbs over slowly.
- **The whole TV screen is the arena** (walled in by thick woods), in every mode.
- **Streams and ponds:** 1–2 streams run right across the screen (each with a small bridge) and there are 1–3
  ponds. Swimmers glide; others wade or use the bridge.
- **Brawl / Team Battle:** trees, bushes and logs everywhere; streams and ponds kept away from the middle.
- **King of the Hill:** the hill is a **giant tree stump** in a clearing, with trees close by for climbers to drop from.
- **Race:** a winding trail between trees. Obstacles: fallen logs (Leaping hops over), a stream (Swimming glides,
  others use the narrow bridge), a tree on one side (Climbing goes over).
- **Boss Fight:** the boss **knocks trees over** as it moves; falling trees hit monsters underneath.

**🏝️ Island**
- **2 to 5 islands of different sizes**, laid out at random over the whole screen each battle, with deep ocean
  around and between them. The biggest island always has room for everyone.
- **Ocean:** swimmers move freely (and fight better from the water); everyone else wades slowly and hits softer.
- **Tide:** about every 20 s it comes in and the islands shrink (small ones may go under), then goes back out.
- **Palm trees:** Climbing monsters can go up them. Slamming into a palm drops a **coconut** that bonks anyone underneath.
- **Rocky points:** Climbing monsters go over; everyone else goes around.
- **Brawl / Team Battle:** monsters start spread across the islands; non-swimmers have to wade over to fight.
- **King of the Hill:** the hill is on one of the smaller islands. At high tide, only swimmers get there easily.
- **Race:** the loop goes from island to island through deep water. Swimmers are quick in the sea; everyone else wades.
- **Boss Fight:** the boss starts on the biggest island; its **stomp makes a wave** that washes nearby monsters toward the sea.

**🌋 Lava**
- **Lava:** like deep water (wading is slow and weakens attacks), but it also does heavy damage and sets monsters
  **burning**. Fireproof is at home in it; Flying crosses over.
- **Eruptions:** about every 15 s the volcano spits **lava blobs** (a shadow shows where each lands). Each leaves a
  small burning puddle for a few seconds.
- **Stepping stones:** paths across lava streams. Leaping hops across quickly; everyone else is slow and careful.
- **Obsidian rocks:** Climbing monsters go over; everyone else goes around.
- **Shape:** a **round** rock platform with lava all around it (Brawl, Team, Hill, Boss).
- **Brawl / Team Battle:** the round platform with a few lava cracks inside.
- **King of the Hill:** the hill is a rock island in the middle of a lava lake, reached by stepping stones.
- **Race:** a wide rock loop round the volcano. Obstacles: narrow lava cracks (Leaping hops, Fireproof walks
  through, others take the stones), wide lava streams (Fireproof only; others take the stones), a big obsidian
  boulder on one side (Climbing goes over).
- **Boss Fight:** the boss's stomps **crack the floor**, opening new lava cracks.

## Art

- **Flat cartoon style** (chosen Dec 2026, replacing pixel art): bold dark outlines, flat colors, no image
  files. Every part is a few shapes drawn in code (`sprites.js`); maps use the same look (rock platform with
  a cliff edge over bubbling lava; Desert, Arctic, Forest and Island were sketched the same way).
- **Side view**, monsters face right. Each monster is a head, a body and legs drawn separately.
- Motion: legs have 2 walking frames, monsters bob while walking and breathe while standing, squash and flash
  white when hit, and burst into pieces when knocked out.
- **Attach points:** each **body** has its own neck spot (`BODY_NECK` in `sprites.js`; Penguin's is up top,
  Walrus and Dragon's far forward) and each pair of **legs** has its own height (`LEG_HEIGHT`): Penguin and
  Walrus sit low, Snake has almost none so the body lies along the ground, and Dragon and Phoenix wings hover.
  Wings draw the far wing behind the body and the near wing in front.
- **Preview page:** `docs/arena-creatures.html` shows all 12 animals walking, random mixes with levels, and
  every head on every body and every body on every pair of legs.
- **The boss:** `docs/arena-boss-concept.html` shows random bosses: four monsters fused into a cross around a
  lumpy middle (left and right face outwards, one behind, one in front). A broken body turns grey and loses its head.
- Mythic part cards have a purple outline. Higher-level parts are drawn bigger.

## Ideas for later (not part of the first version)

- More modes: Tournament (1v1 bracket), Survival, Treasure Grab.
- More animals: Slime, Bat, Cockroach, Crab, Porcupine, Skunk, Gorilla; Mythic: Kraken, Unicorn.
- Hats, weapons and pets; scars and trophies.

## Build order

Build in steps; the user tries each one before the next.

1. ✅ **New game flow on one map:** remove store, money, betting and cheer; add voting, creature making
   (parts, merging, storage, Mythic, catch-up), points and achievements, and the new stats. Brawl on Lava,
   with the current 4 animals moved to the new stat system.
2. ✅ **All 12 animals:** their parts, specials, labels and sprites, with the new attach points (preview page first).
3. ✅ **The other modes:** King of the Hill, Race, Team Battle, then Boss Fight (boss concept page first).
4. ✅ **The other maps:** Desert, Arctic, Forest, Island, plus the full Lava features.

### Choices made while building (⚠ change any of these if they feel wrong in play)

Numbers live in `js/games/arena/data.js` (`PARTS`, `EFFECTS`, `HILL`, `RACE`, `BOSS`) and `battle.js` (gusts, eruptions, tide).
- ⚠ **Effects:** burning 4 damage/s for 3 s; lava 22/s; fall 18 damage; heat 0.8/s and cold 0.6/s; Desert gust
  every 9–12 s (1.5 s warning, 2.5 s of wind); Lava eruption every 13–17 s (3–4 blobs, 14 damage, puddle 5 s);
  Island tide every 20 s (islands shrink to 72% for about 5 s); a coconut does 12.
- ⚠ **Water and lava:** wading 45% speed (Walrus head 80% in water) and 70% damage; at home +15% damage and
  +10% dodge; freezing water 5/s. Walrus and Turtle bodies 10% slower.
- ⚠ **Moving:** snowdrifts 50%; logs 40%;
  stepping stones 50% (Leaping 120%). Thin ice cracks under monsters with Weight 4 or more. On ice, knockback slides
  about 3× farther.
- ⚠ **Abilities:** Yank every 4 s; Flame Breath every 5 s, 7 damage plus burning; Web Shot every 10 s (web 35 health, 3 s before the same monster can be webbed again); Claw Swipe every
  3 s, 6 damage; Antler Guard 3 damage back; Snake poison 3/s for 4 s, up to 4 stacks; Spider venom 2.5/s for 3 s and
  70% speed for 2 s; Phoenix Rebirth burst 14 damage; Fire Trail 5/s; Belly Flop 7 damage. A monster up a tree hits
  50% harder when it drops on someone (once every 4 s).
- ⚠ **Race:** a loop of 24 checkpoints, about 60–75 s for the winner (tested: 59–71 s). No shortcuts: one
  obstacle at checkpoints 4, 8, 12, 16 and 20, picked at random from the map's list (see each map). Knocked out =
  back 2 checkpoints. Flying does **not** go over rock walls or cliffs. Tested edge per obstacle set: Island
  Swimming ~1.8×, other maps' labels 1.0–1.13× (tune after real play). Comeback replaces Shortcut.
- ⚠ **Boss:** each body's health = its body part's health × 0.36 × number of players; heads bite for 1.3× damage;
  speed = 75% of its legs' average. Stomp every 8 s. On Island the stomp is a bigger wave. The boss beats about half
  the groups in 75 s.
- ⚠ **King of the Hill:** off the hill, monsters only swipe at whoever is in reach. On the Lava hill, monsters that
  aren't Fireproof or Flying use the stepping stones; on the Desert mesa, the ramps (Climbing and Flying go straight up).
  Being shoved off the mesa top is a fall.
- ⚠ **Team Battle:** the Lab Specimen is grey and built from 3 random parts.

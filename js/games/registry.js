// The list of games on the home screen.
// To add a game: make a folder in js/games/ with host.js and controller.js,
// then add one entry here.
export const games = [
  {
    id: 'labyrinth',
    name: 'Labyrinth',
    icon: '🐂',
    minPlayers: 2,
    maxPlayers: 5,
    description: 'One Minotaur hunts. Everyone else races for the exits.',
    host: () => import('./labyrinth/host.js'),
    controller: () => import('./labyrinth/controller.js'),
    // Shown in the phone's "?" help menu. Each item is one short paragraph (HTML allowed).
    rules: [
      'One player is secretly picked as the <b>Minotaur</b>. Everyone else is an <b>Escapee</b>.',
      '<b>Escapees:</b> find your way through the maze to a <b>green exit</b> on the left or right edge.',
      '<b>Minotaur:</b> tag Escapees before they get out. The Minotaur is a little faster, but can\'t leave the maze.',
      '<b>Controls:</b> hold your thumb on the pad and slide toward where you want to go. Lift to stop. Watch the TV to see the maze.',
      '<b>Winning:</b> if at least half the Escapees get out before the timer runs out, the Escapees win. Otherwise the Minotaur wins.',
    ],
  },
  {
    id: 'space-battles',
    name: 'Space Battles',
    icon: '🚀',
    minPlayers: 2,
    maxPlayers: 8, // 5 ships per side, so up to 5 players per team
    description: 'Plan fleet moves in secret, then watch the battle unfold.',
    host: () => import('./space-battles/host.js'),
    controller: () => import('./space-battles/controller.js'),
    rules: [
      'Two teams fight with fleets of starships. Pick a faction, then spend your points on ships (and Captains) on your phone.',
      '<b>Each round has 4 steps:</b>',
      '<b>1. Plan Movement</b> (secret): for each ship pick a <b>stance</b>, its <b>speed</b> and its <b>turns</b>. Carriers also give each squadron an order.',
      '<b>2. Move:</b> every ship moves at the same time. Hitting asteroids, the map edge or enemy ships does damage.',
      '<b>3. Plan Fire</b> (secret): pick which weapons to power and a target for each one. Weapons cost <b>Power</b>, and each ship only has so much, so choose wisely.',
      '<b>4. Roll dice:</b> tap <b>Fire!</b> on your phone to roll a d10 for every shot (each weapon has its own dice color). The top of each row shows the number you need. Then all shots fly on the TV at once: hits strike the ship, misses streak past, and crits flash big. Point-defense and squadrons roll here too.',
      '<b>Point-defense</b> (free, automatic) shoots first at enemy squadrons and missiles attacking its ship, splitting its shots between them: whatever it shoots down never fires. <b>Missiles</b> (Pirate Free Trader, 5 per battle) always hit for 2 damage through shields unless point-defense stops them; a target more than 16 u away takes a round or more to reach. <b>Bombers</b> only attack ships and get one bombing run, then must fly back and dock to re-arm.',
      '<b>Hitting:</b> each shot rolls a 10-sided die. It hits on a 4 or higher (small, nimble ships are harder to hit). A 10 is a critical hit.',
      '<b>Damage:</b> hits take down the shield on the side facing the attacker first, then the hull. A critical that gets past the shields breaks one of the ship\'s systems.',
      '<b>Timer:</b> each planning step lasts up to 2 minutes and ends early when everyone taps Ready. If you run out of time, whatever you had set up so far is used (squadron orders too); ships you never touched fly straight and fire on their own.',
      '<b>Winning:</b> destroy the enemy fleet or make them surrender. After 9 rounds, the team with the most hull left wins.',
    ],
    // Extra pages in the help menu. They open inside the phone page, so you stay in the room.
    extras: [
      { label: '📇 Ship cards', href: 'docs/ship-cards.html' },
      { label: '🎖 Captains', href: 'docs/ship-cards.html#captains' },
    ],
  },
  {
    id: 'delve',
    name: 'Delve the Black Labyrinth',
    icon: '🕯️',
    minPlayers: 1,
    maxPlayers: 1, // 2–4 players (split screen) comes later
    description: 'A dark-fantasy dungeon crawl. Enter rooms, survive what waits inside, find the Black Gate.',
    host: () => import('./delve/host.js'),
    controller: () => import('./delve/controller.js'),
    rules: [
      'Pick a <b>background</b> (Deserter, Noble\'s Heir, Pilgrim, Aspirant or Grave Robber), roll your stats (one free re-roll), and enter the Labyrinth.',
      'The Labyrinth is a grid of <b>rooms</b>. Pick a door on your phone. When you enter a room, something happens: a monster, a trap, treasure, a stranger, a shrine or a merchant.',
      '<b>Checks:</b> a d20 + your stat bonus against a target number. A 20 always succeeds and a 1 always fails.',
      '<b>Fights</b> are turn-based: Attack, Skill, Item or Flee. Skills have cooldowns (in rounds). <i>Riposte</i> is a reaction: tap it when a monster hits you.',
      '<b>Items make your character.</b> Weapons, shields and trinkets give skills while worn. Tomes and scrolls teach skills for good. Potions and scrolls go in your bag (the starting pouch holds 1).',
      '<b>Win</b> by defeating the Warden of the Black Gate. If your HP reaches 0, you die and the run is over.',
    ],
    extras: [
      { label: '📜 Full rules', href: 'docs/delve-rules.md' },
      { label: '🎨 Art concept', href: 'docs/delve-art-concept.html' },
    ],
  },
  {
    id: 'arena',
    name: 'Biologists Arena',
    icon: '🧬',
    minPlayers: 2, // designed for 4–8; 2 allowed while testing
    maxPlayers: 8,
    description: 'Build a mix-and-match monster and watch it fight for points.',
    host: () => import('./arena/host.js'),
    controller: () => import('./arena/controller.js'),
    rules: [
      'Everyone keeps one <b>monster</b> made of a head, a body and legs from different animals. Name it!',
      '<b>Vote:</b> each round, pick a map and a game mode.',
      '<b>Draft:</b> from round 2, take one part from your pack and pass the rest. 1st passes to 2nd… and last passes to 1st. You end with 4 new parts.',
      '<b>Build:</b> tap a part, then tap where it goes. Same animal and slot <b>levels it up</b> (up to 3). Keep spares in your 2 storage slots.',
      '<b>Fight:</b> monsters battle on their own. Points: 1st 5, 2nd 3, 3rd 1, plus achievements like 💥 Knockout. Round 5 counts double!',
      'Last place gets a secret <b>Lab Bonus</b> part each round.',
    ],
  },
  {
    id: 'arena-test',
    name: 'Zoologists Test',
    icon: '🧪',
    minPlayers: 0, // Free for all needs no phones; Duel needs exactly 2
    maxPlayers: 8,
    description: 'Test Biologists Arena: Free for all (pick 6 monsters on the laptop) or Duel (2 phones, 2 monsters each).',
    host: () => import('./arena-test/host.js'),
    controller: () => import('./arena-test/controller.js'),
    rules: [
      '<b>Free for all:</b> on the laptop, pick the head, body and legs (and their levels) of 6 monsters, then press Fight!',
      '<b>Duel:</b> 2 phones, 2 monsters each. It plays the full Biologists Arena game as if there were 4 players.',
      'In a Duel, use the <b>tabs at the top</b> of your phone to switch between your 2 monsters. Your monsters always share a team in Team Battles.',
      'You get extra time to build, and <b>Ready</b> ends a step early once every monster is done.',
    ],
  },
];

// Every rude thing the shooter page can say. Add lines freely: each list takes turns, so nothing repeats back to back.
export const TABS = {
  home: ['Back to standing around. Your best position.', 'The lobby. Where you peak.'],
  mute: ['Muted. Now you can miss in silence.', "Sound off. The bots can't hear you cry either."],
  unmute: ['Sound on. Listen to all that missing.', "That noise? It's the wall. Again."],
  tune: ["It was never the sensitivity.", 'Raise it. Lower it. Still you holding the mouse.', 'Ah, the settings. Where bad aim goes to pray.'],
  power: ['The first thing you have shut down all day.', 'Go on, pull the plug. Everyone wins.', 'Running home? Nobody even shot you.'],
  inventory: ['Things I finished. You should try finishing something.', 'Look, don\'t touch. You\'d miss anyway.', 'My inventory. Yours is one bent spoon.'],
  loadout: ['Pick a gun. It won\'t help, but pick one.', 'New skin, same results.', 'Dressing up for the scoreboard. Cute.'],
  play: ['The bots asked for you by name. They wanted a break.', 'A 30-second tour of your limits.', 'You bring the mouse. The wall brings the sympathy.'],
  store: ["You can't buy aim. I checked for you.", 'Browsing? So is everyone who misses.'],
  news: ['Breaking: you still can\'t aim. More at eleven.', 'Reading the patch notes? They did not nerf the wall.'],
  email: ['Hiring me is easier than hitting anything in here.', "Write to me. It's the one shot you can't miss. Probably."],
  ranked: ['Ranked? There is no rank that low. We checked.', 'We put you in Ranked. The other team asked for a refund.', 'Your rank is loading. It is buried quite deep.'],
  friends: ['Searching for friends... 0 found. Same as yesterday.', 'They are all online. They said to say they are not.', 'Play with friends? With whose?'],
  real: ["Locked. It's not finished, and neither are you.", 'Soon. The word has no legal meaning.'],
};
// The lobby. The squad and the friends list are all bugs, and none of them respect you.
export const SQUAD = {
  lead: ['You', ['stop poking yourself', 'that is you. sorry you had to find out', 'you look better with the mask on']],
  bored: ['Friday Deploy', ['are we playing or posing', 'i shipped something. do not check it', 'my hand is stuck like this', 'i have been standing here since the last commit']],
  waver: ['Null', ['hi. i am not here', 'waving at your last braincell', 'i do not exist and i still have better stats', 'is it my turn to carry']],
  shades: ['Works On My Machine', ['worked when i tested it', 'the sunglasses are so i can\'t see your score', 'cap stays on during prod']],
};
export const FRIENDS = [
  ['Race Condition', 'Online. Twice.', '#c4533a', ['joined', 'left before joining', 'joined']],
  ['Memory Leak', 'Never leaves', '#4b7bbf', ['sure, let me bring everything i own', 'i am still in your last lobby']],
  ['CSS', 'Blocked you', '#7b52ab', ['i would, but i am 3px to the left', 'display: none']],
  ['Timezone', 'Away since tomorrow', '#3f8f6b', ['ok, 9pm. mine', 'i already played this match tomorrow']],
  ['Merge Conflict', 'In two matches', '#b9862c', ['<<<<<<< yes', 'accept both? no? then no']],
  ['Legacy Code', 'Do not touch', '#6b6b63', ['no.', 'if i move, the whole server goes down']],
];
export const BANTER = [['Null', 'who picked this team'], ['Friday Deploy', 'its friday somewhere'], ['Works On My Machine', 'his aim works on my machine'], ['Null', 'he is still in the menu lol'], ['Friday Deploy', 'the ferns have more kills than him'], ['Works On My Machine', 'ready when you are. so never'], ['Null', 'my k/d is undefined and i am still ahead'], ['Friday Deploy', 'nice gun. who is going to use it for you'], ['Works On My Machine', 'can we kick the one in front']];
export const REPLIES = [
  [/\b(hi|hey|hello|yo|sup|namaste)\b/i, ['no', 'hi. mute yourself', 'oh good, it talks']],
  [/\b(gg|wp|ez)\b/i, ['gg? you have not played yet', 'ez for who']],
  [/\b(hire|job|work|cv|resume|email)\b/i, ['finally, someone with taste. it is in the store', 'store. top item. go before he gets modest']],
  [/duck/i, ['we do not talk about the duck. it is on a crate. i said nothing', 'shoot it and it puts on sunglasses. allegedly']],
  [/\b(noob|bad|trash|suck|bot)\b/i, ['i am literally a bot. what is your excuse', 'big words for someone in the menu']],
  [/\b(sorry|please|thanks|thank)\b/i, ['manners. in this lobby. disgusting', 'you are welcome. we are still going to lose']],
  [/\?/, ['good question. wrong lobby', 'ask the wall. you two are close', 'yes. no. whichever hurts more']],
];
export const REPLY = ['typing is not going to raise your score', 'cool. can you aim with that keyboard', 'reported for having opinions', 'nobody asked, but i did save it', 'read that back slowly', 'this is why the match is taking so long'];
export const DECLINE = ['You declined. The bots are pretending to be sad.', '7-day cooldown. For your confidence.'];
export const LATE = ['You failed to accept. A button. You lost to a button.', "Ten seconds. It's one button. It's green."];
export const LEAVE = ['Are you sure? The bots were just starting to pity you.', 'Your team will replace you with a crate. It\'s an upgrade.', 'The ferns will miss you. You would miss them too, from this range.'];
export const KIT = [
  ['Rifles', [['C++', 'Main weapon. Heavy, fast, and it kicks if you hold it wrong. I wrote a video engine with it.'], ['C#', "Unity's favourite. Clean, reliable, garbage collected. Like a good teammate."]]],
  ['SMGs', [['TypeScript', 'Strict fire discipline. Refuses to shoot until you describe the bullet.'], ['JavaScript', 'Fires at anything, including undefined. This whole lobby runs on it.'], ['Python', 'Cheap, light, and still top of the scoreboard. It does this every round.']]],
  ['Pistol', [['C', 'No safety. It never had one. That is the appeal.']]],
  ['Grenade', [['Rust', 'Still learning it. The pin is out and the borrow checker will not let me throw.']]],
  ['Kit', [['Unity', 'For the real game. In progress, like my sleep schedule.'], ['Unreal Engine', 'For when the shadows need to be more expensive than the PC.'], ['three.js', 'For lobbies where strangers get insulted.']]],
];
export const JUNK = [['Exposure', 'You won exposure. Pay your rent with it.', 'consumer'], ['A merge conflict', 'A merge conflict. Untradable. Nobody wants yours.', 'consumer'], ['Air', 'Air. Slightly used.', 'consumer'], ['Your K/D ratio', 'Your own K/D. We are so sorry.', 'milspec'], ['One (1) semicolon', 'The missing semicolon. So that is where it was.', 'restricted'], ['Better aim', 'Better aim! Just kidding, it is a sticker of better aim.', 'classified']];
export const RANKS = [
  [0, 'Screensaver', 'Zero kills. A screensaver moves more and dies less.'],
  [1, 'Furniture', 'The crates gave more resistance. One of them is up for promotion.'],
  [4, 'Decoy', "You weren't playing. You were scenery with a pulse."],
  [8, 'Silver', 'Participation, but shinier. Your parents would be polite about it.'],
  [13, 'Gold', 'Aggressively average. Frame it, this is your peak.'],
  [19, 'Sharp', 'Not bad. Who was holding the mouse?'],
  [26, 'Suspicious', "Either you're cheating or unemployed. I'd rather it was cheating."],
  [34, 'Overwatch case', 'Go outside. Grass is also something you can touch.'],
];
export const QUIT = [['Rage quit?', 'You lost to a bug called "CSS". Everyone does, but still.'], ['Leaving already?', 'The bots are high-fiving. I had to give them hands for it.'], ['Coward.', 'Alt+F4 is faster. Next time, commit.'], ['Uninstalled', 'Your dignity was removed. 0 MB freed.']];
export const FIRST = ["No best yet. Nobody's surprised.", 'No best yet. The bar is on the floor. Bring a shovel.'];
export const RECORD = ['New best. The bar was low, but you did step over it.', 'New best. Quick, screenshot it before you play again.'];
export const MISS = ['are you aiming or waving', "i'm standing still btw", 'bro is redecorating the wall', 'the sky surrendered. try us', 'nice crosshair. shame about the owner', 'is your monitor on', 'my sister is a toaster and she hits more', 'reported for littering', 'the wall has a family', "take your time. i've got nowhere to be"];
export const EMPTY = ['30 bullets. 30 opinions. 0 facts.', 'reloading your excuses too?', 'out of bullets. still full of confidence. why'];
export const DEAD = ['lag', 'lucky', 'i was looking at my phone', 'ok who gave the monkey a typewriter', 'my dad works at the compiler', "do that again. you can't"];
export const HEAD = ['...ok that one was rude', 'i needed that', 'reported', 'even a broken mouse is right twice a day'];

const turn = new Map();
/** The next line from a list. Starts somewhere random, then goes in order. */
export const next = (list) => { const i = turn.get(list) ?? Math.floor(Math.random() * list.length); turn.set(list, i + 1); return list[i % list.length]; };

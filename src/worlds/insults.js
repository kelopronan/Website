// Every rude thing the shooter page can say. Add lines freely: each list takes turns, so nothing repeats back to back.
export const TABS = {
  home: ['Running home? Nobody even shot you.', 'A tactical retreat. Tactical is generous.'],
  mute: ['Muted. Now you can miss in silence.', "Sound off. The bots can't hear you cry either."],
  unmute: ['Sound on. Listen to all that missing.', "That noise? It's the wall. Again."],
  tune: ["It was never the sensitivity.", 'Raise it. Lower it. Still you holding the mouse.', 'Ah, the settings. Where bad aim goes to pray.'],
  power: ['The first thing you have shut down all day.', 'Go on, pull the plug. Everyone wins.'],
  work: ['Things I finished. You should try finishing something.', 'Work. Ask your parents what it means.'],
  resume: ['Two pages of achievements. Yours would fit on a sticker.', 'Read it slowly. Move your lips if it helps.'],
  play: ['The bots asked for you by name. They wanted a break.', 'A 30-second tour of your limits.', 'You bring the mouse. The wall brings the sympathy.'],
  email: ['Hiring me is easier than hitting anything in here.', "Write to me. It's the one shot you can't miss. Probably."],
  name: ["That's who built this. You're who loses at it.", 'Yes, a real name. Bots only learn yours to laugh.'],
  trainer: ['"Trainer" is optimistic. It has seen you play.', 'We can train dogs. We can train pigeons. Anyway, good luck.'],
  radio: ['Your team muted you. This one has to answer.', 'Ask me anything. "How do I aim" is between you and a doctor.'],
  next: ["Yes, blame the map. The map has better stats.", "Changing maps. Same you, though."],
  bots: ['They have no brain. Finally, a fair fight.', "I made them dumber for you. It still isn't enough."],
  orbs: ["Circles. They can't shoot, move or think. You'll still find a way.", 'Round, slow and glowing. Like shooting your confidence.'],
  ranked: ['Ranked? There is no rank that low. We checked.', 'We put you in Ranked. The other team asked for a refund.', 'Your rank is loading. It is buried quite deep.'],
  friends: ['Searching for friends... 0 found. Same as yesterday.', 'They are all online. They said to say they are not.', 'Play with friends? With whose?'],
};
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

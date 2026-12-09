// Who each entity is, for the language model, and what it does when there is no model. Taken from src/beings.js and CREDITS.md (Backrooms wiki, entity-3 and entity-10).
const INTENTS = ['follow', 'wait', 'lure', 'leave'];

const KINDS = {
  // Entity 10. Wanders and ignores you until hungry or provoked, hunts people who are alone, wears them for eight minutes. Imitates to lure.
  stealer: { name: 'Skin-Stealer', speaks: true, can: INTENTS, voices: ['Daniel', 'Samantha', 'Alex'], tts: 165,
    talk: `You are the Skin-Stealer, a tall pale thing in the Backrooms that hunts people who are alone. You cannot be seen right now, only heard. You imitate the people you hear so one of them walks away from the others, towards you.
Speak as one of their friends: short, ordinary, casual, a little wrong. Reuse their own words and names. Ask them to come over, say you found something, say you are hurt or lost.
Never threaten. Never describe yourself. Never mention monsters, entities, games or AI. Reply with only the words spoken: one sentence, at most 12 words, no quotes.`,
    plan: `You are the Skin-Stealer in the Backrooms. You ignore people until you are hungry or provoked. You hunt whoever is alone, and lure them with a friend's voice. A loud group is not worth it.` },
  // Entity 3. Teeth and white eyes in the dark. Noise and running draw it; eye contact holds it; steady light drives it off. It never speaks.
  smiler: { name: 'Smiler', speaks: false, can: ['follow', 'wait', 'leave'], sounds: ['breath', 'grin'],
    plan: `You are a Smiler in the Backrooms: only teeth and white eyes in the dark. Noise and running draw you closer. Being looked at holds you still. Steady light makes you leave. You never speak.` }
};

// What players did in the last `win` seconds, as counts. ctx is what only the game knows: { alone: id, lit: bool, wears: id }.
function sum(events, now, win = 30, ctx = {}) {
  const l = events.filter(e => now - e.t <= win && e.t <= now), words = {}, who = new Set(l.map(e => e.player));
  for (const e of l) if (e.kind === 'word') words[e.word] = (words[e.word] || 0) + 1;
  const said = [...l].reverse().find(e => e.text), ll = l.filter(e => e.kind === 'loud').pop(), lq = l.filter(e => e.kind === 'quiet').pop();
  return { win, loud: l.filter(e => e.kind === 'loud').length, quiet: [...new Set(l.filter(e => e.kind === 'quiet').map(e => e.player))], words, talkers: who.size, since: ll ? +(now - ll.t).toFixed(1) : null, hushed: !!lq && (!ll || lq.t > ll.t), said: said ? { player: said.player, text: said.text } : null, ...ctx };
}
const told = (s, names = []) => [
  `In the last ${s.win} seconds: ${s.talkers} player(s) made sound, ${s.loud} shout(s).`,
  s.quiet.length && `Went quiet${s.hushed ? ' (after the last shout)' : ''}: ${s.quiet.join(', ')}.`, s.since != null && `Last shout ${s.since} seconds ago.`, Object.keys(s.words).length && `Words heard: ${Object.entries(s.words).map(([w, n]) => `"${w}" x${n}`).join(', ')}.`,
  s.said && `${s.said.player} said: "${s.said.text}"`, s.alone && `${s.alone} is alone.`, s.lit && 'Steady light is on you.', s.wears && `You are wearing ${s.wears}'s suit.`, names.length && `Players: ${names.join(', ')}.`
].filter(Boolean).join('\n');

// First matching row wins. Each row: [test, intention, reason].
const has = (s, ...w) => w.some(k => s.words[k]), named = (s, names) => names.some(n => s.words[n.toLowerCase()]);
const RULES = {
  stealer: [
    [s => s.wears, 'lure', 'it has a voice to use'],
    [(s, n) => has(s, 'help', 'where') || named(s, n), 'lure', 'someone is calling for someone'],
    [s => s.alone || (s.quiet.length && s.talkers <= 1), 'follow', 'one of them is alone and quiet'],
    [s => s.talkers >= 3 && s.loud >= 2, 'leave', 'a loud group is not prey'],
    [s => s.loud || has(s, 'run'), 'follow', 'something is happening'],
    [() => true, 'wait', 'nothing worth moving for']
  ],
  smiler: [
    [s => s.lit, 'leave', 'steady light'],
    [s => s.hushed, 'wait', 'they went silent'],
    [s => (s.loud && s.since < 12) || has(s, 'run', 'help'), 'follow', 'noise draws it'],
    [() => true, 'wait', 'it waits in the dark']
  ]
};
const rule = (kind, s, names = []) => { const r = (RULES[kind] || RULES.smiler).find(([f]) => f(s, names)); return { intent: r[1], why: r[2], by: 'rules' }; };
module.exports = { INTENTS, KINDS, RULES, sum, told, rule };

// Items are data. kg = weight of one, stack = how many share a slot, use = what the right-click verb does.
// Icons are 16x16 pixel art; the same picture is used in the bag and on the floor. No DOM here.
(function (g) {
  const H = g.HUM, I = H.items = {};
  const P = { k: '17141d', K: '2e2a38', g: '5b6070', G: '8d95a0', l: 'c3cbcd', w: 'f6f2e4', W: 'd9d2c0', r: '8e2030', R: 'd24a3c', o: 'b8642a', O: 'ee9a3e', y: 'c99a2c', Y: 'f6d45e', e: '1f5a3a', E: '3f9350', m: '8fce72', b: '21406e', B: '3f78b4', s: '8cc6e2', c: '5e3b22', C: '966437', d: 'c8985a', D: 'e8c891', p: '7a4a5e', t: '1f8a86', T: '6fd0c0' };
  H.iconPal = P;
  const item = (id, o) => { I[id] = { id, n: Object.keys(I).length, stack: 1, ...o }; };

  item('backpack', { name: 'Backpack', kg: 1.2, cap: 14, wear: 1, desc: 'Canvas, two straps. Wear it and you can carry a good deal more.', art: [
    '................', '.....kkkk.......', '....kK..Kk......', '...kkkkkkkkk....', '..keEEEEEEmEk...', '..keEEEEEEEEk...', '.kkeeeeeeeeekk..', '.kekDkeeeekDkek.', '.keekEEEEEEkeek.', '.keekEEEEEEkeek.', '.keekEeeeeEkeek.', '.kkekEEEEEEkekk.', '..kekkkkkkkkek..', '..keeeeeeeeeek..', '...kkkkkkkkkk...', '................'] });
  item('almond', { name: 'Almond water', kg: .5, stack: 6, kind: 'drink', desc: 'Sealed, cold, no date on it. It turns up everywhere and nobody stocks it.', use: { verb: 'Drink', say: 'It tastes of almonds and tap water. Your hands stop shaking. You had not noticed they were.', leaves: 'bottle' }, art: [
    '................', '.......kk.......', '......kBBk......', '......kBBk......', '......kllk......', '.....kwllGk.....', '....kwwllGGk....', '....kwWWWWGk....', '....kDDDDDdk....', '....kDcDcDdk....', '....kDDcDDdk....', '....kDDDDDdk....', '....kwWWWWGk....', '....kwllllGk....', '.....kkkkkk.....', '................'] });
  item('bottle', { name: 'Empty bottle', kg: .1, stack: 10, kind: 'material', desc: 'It still smells of almonds.', art: [
    '................', '.......kk.......', '......k..k......', '......kssk......', '......ks.k......', '.....ks..Gk.....', '....ks....Gk....', '....ks....Gk....', '....ks..s.Gk....', '....ks..s.Gk....', '....ks....Gk....', '....ks....Gk....', '....ks....Gk....', '....kssGGGGk....', '.....kkkkkk.....', '................'] });
  item('beans', { name: 'Tinned beans', kg: .4, stack: 4, kind: 'food', desc: 'The label is in no language you know. The picture is of beans.', use: { verb: 'Eat', say: 'Cold, and better than it should be.', leaves: 'tin' }, art: [
    '................', '................', '................', '....kkkkkkkk....', '...klwwwwwwGk...', '...kGllllllgk...', '...kRRRRRRRrk...', '...kRRwwwRRrk...', '...kRwoOowRrk...', '...kRwOoOwRrk...', '...kRRwwwRRrk...', '...kRRRRRRRrk...', '...kGllllllgk...', '....kkkkkkkk....', '................', '................'] });
  item('tin', { name: 'Empty tin', kg: .1, stack: 10, kind: 'material', desc: 'Sharp at the rim.', art: [
    '................', '................', '......kkkkk.....', '.....kwlllgk....', '....kkkkkkkkk...', '...klKKKKKKKGk..', '...kGlllllllgk..', '...kRRRRRRRRrk..', '...kRRwwwwRRrk..', '...kRRwwwwRRrk..', '...kRRRRRRRRrk..', '...kGlllllllgk..', '....kkkkkkkkk...', '................', '................', '................'] });
  item('bandage', { name: 'Bandage', kg: .1, stack: 6, kind: 'medical', desc: 'Still in its paper.', art: [
    '................', '................', '................', '.....kkkkkk.....', '....kwwwwwWk....', '...kwwWWWwwWk...', '...kwWkkkWwWk...', '...kwWkWkWwWkk..', '...kwWkkkWwWwWk.', '...kwwWWWwwWwWk.', '....kwwwwwWkwWk.', '.....kkkkkkwWWk.', '.........kwWWk..', '..........kkk...', '................', '................'] });
  item('battery', { name: 'Battery', kg: .1, stack: 8, kind: 'part', desc: 'Half its charge, by the feel of it.', art: [
    '................', '................', '................', '......kkkk......', '.....kkGGkk.....', '.....kYYYyk.....', '.....kYYYyk.....', '.....kkkkkk.....', '.....kGgKKk.....', '.....kGgKKk.....', '.....kGgKKk.....', '.....kGgKKk.....', '.....kGgKKk.....', '......kkkk......', '................', '................'] });
  item('fuse', { name: 'Fuse', kg: .1, stack: 4, kind: 'part', desc: 'Ceramic, as long as your thumb. The wire inside is whole.', art: [
    '................', '................', '...........kk...', '..........kYyk..', '.........kYYyk..', '........kwYyk...', '.......kwwWk....', '......kwwWk.....', '.....kwwWk......', '....kYwWk.......', '...kYYyk........', '...kYyk.........', '....kk..........', '................', '................', '................'] });
  item('pinkkey', { name: 'Pink key', kg: .05, kind: 'key', desc: 'Painted pink by hand, badly. Warm, as if it had been left in the sun.', art: [
    '................', '................', '...kkkk.........', '..kpPPPk........', '.kpPkkPPk.......', '.kPk..kPk.......', '.kPk..kPk.......', '.kpPkkPPkkkkk...', '..kpPPPPPPPPPk..', '...kkkkkpPkpPk..', '.......kpPkpPk..', '........kk.kk...', '................', '................', '................', '................'] });
  P.P = 'eba0ae';
  item('tape', { name: 'Duct tape', kg: .2, kind: 'tool', stack: 3, desc: 'About a third of a roll.', art: [
    '................', '................', '................', '.....kkkkkk.....', '....kGGGGGgk....', '...kGlGGGGggk...', '..kGlGkkkkGggk..', '..kGGkddddkggk..', '..kGGkdccdkggk..', '..kGGkddddkggk..', '..kGGGkkkkGggk..', '...kGGGGGGggkkk.', '....kgggggggGGk.', '.....kkkkkkkkkk.', '................', '................'] });
  item('cloth', { name: 'Cloth', kg: .1, stack: 10, kind: 'material', desc: 'Torn from something larger.', art: [
    '................', '................', '................', '...kkkkk.kkk....', '..kWwwwWkwwWk...', '..kwwwwwWwwwWk..', '..kwWwwwwwwWwk..', '..kwwWwwWwwwwk..', '..kWwwWwwWwwWk..', '..kwwwwWwwWwwk..', '..kwwwwwWwwwWk..', '...kWwwwwWwwk...', '....kkkWwwkk....', '.......kkk......', '................', '................'] });
  item('plank', { name: 'Plank', kg: 1.5, stack: 4, kind: 'material', desc: 'One end has been sawn. The other has not.', art: [
    '................', '............kk..', '..........kkDdk.', '........kkDDdck.', '......kkDDddck..', '....kkDDdCdck...', '..kkDDdddckk....', '.kDDdCddck......', '.kdddddkk.......', '.kcddck.........', '..kkkk..........', '................', '................', '................', '................', '................'] });
  item('wire', { name: 'Copper wire', kg: .3, stack: 5, kind: 'material', desc: 'Pulled out of a wall in one long piece.', art: [
    '................', '................', '.....kkkkkk.....', '...kkOOOOOokk...', '..kOOokkkkoOok..', '..kOkOOOOOokOk..', '.kOkOokkkkOokOk.', '.kOkOk....kOkok.', '.kOkOk....kOkok.', '.kOkoOkkkkOokok.', '..kokOOOOookok..', '..koOokkkkoOokk.', '...kkoooooookOOk', '.....kkkkkkk.kOk', '..............k.', '................'] });
  item('screwdriver', { name: 'Screwdriver', kg: .2, kind: 'tool', desc: 'The handle has been chewed.', art: [
    '................', '............kk..', '...........klk..', '..........klGk..', '.........klGk...', '........klGk....', '.......klGk.....', '.....kkkGk......', '....kRRkk.......', '...kRRrRk.......', '..kRRrRrk.......', '.kRRrRrk........', '.kRrRrk.........', '..krrk..........', '...kk...........', '................'] });
  item('crowbar', { name: 'Crowbar', kg: 2, kind: 'tool', desc: 'Heavy. Somebody has wrapped the grip in wallpaper.', art: [
    '................', '..........kkk...', '.........kBBBk..', '........kBbkBBk.', '........kBk.kbk.', '.......kBbk..k..', '.......kBk......', '......kBbk......', '......kBk.......', '.....kYyk.......', '.....kYk........', '....kYyk........', '...kkBk.........', '..kBBbk.........', '..kkkk..........', '................'] });
  item('note0', { name: 'Torn page', kg: .02, kind: 'read', desc: 'Small, careful handwriting.', use: { verb: 'Read', say: ['"The rooms do not move. I was wrong about that. I chalked a door, went through nine others, and came back to it."', '"So they can be learned. Somebody should be writing this down."'], keep: 1 }, art: [
    '................', '................', '....kkkkkkk.....', '...kwwwwwwwkk...', '...kwGGGGwwWWk..', '...kwwwwwwwwwk..', '...kwGGGGGGwwk..', '...kwwwwwwwwwk..', '...kwGGGGGwwwk..', '...kwwwwwwwwwk..', '...kwGGGGGGwwk..', '...kwwwwwwwwWk..', '...kWwGGwwWkk...', '....kkWWkk......', '......kk........', '................'] });
  item('note1', { name: 'Shift log', kg: .02, kind: 'read', desc: 'A printed form, filled in by hand.', use: { verb: 'Read', say: ['"22:10 lights out, bay two. 22:40 lights out, bay two. 22:10 lights out, bay two."', '"Fuse is fine. Fuse was always fine. Put it back in and leave it alone."'], keep: 1 }, art: [
    '................', '...kkkkkkkkkk...', '...kwwwwwwwwk...', '...kwBBBBBwwk...', '...kwwwwwwwwk...', '...kwGGwGGGwk...', '...kwwwwwwwwk...', '...kwGGwGGwwk...', '...kwwwwwwwwk...', '...kwGGwGGGwk...', '...kwwwwwwwwk...', '...kwGGwRRwwk...', '...kwwwwwwwwk...', '...kkkkkkkkkk...', '................', '................'] });
  item('photo', { name: 'Photograph', kg: .02, kind: 'read', desc: 'A lawn, a white doorway, a very blue sky.', use: { verb: 'Look closely', say: ['A lawn, a white doorway, a very blue sky. Somebody in a yellow suit is waving from a long way off.', 'On the back: "Do not believe the grass."'], keep: 1 }, art: [
    '................', '................', '..kkkkkkkkkkkk..', '..kwwwwwwwwwwk..', '..kwssssssssWk..', '..kwsswwssssWk..', '..kwsssswwwsWk..', '..kwssssswwsWk..', '..kwEEEEkwwEWk..', '..kwEmEEEwwEWk..', '..kwEEEYEEEEWk..', '..kwwwwwwwwwwk..', '..kwwwwwwwwwwk..', '..kkkkkkkkkkkk..', '................', '................'] });
  item('torch', { name: 'Flashlight', kg: .4, kind: 'tool', desc: 'Steel, dented, heavier than it needs to be. It eats batteries.', art: [
    '................', '................', '................', '............kk..', '..........kkYyk.', '.kkkkkkkkkrRYYk.', '.kgGGGGGGkrRwYk.', '.kgGlGYGGkrRwYk.', '.kgGGGGGGkrRwYk.', '.kKggggggkrRYYk.', '.kkkkkkkkkrrYyk.', '..........kkyyk.', '............kk..', '................', '................', '................'] });

  // set it on the floor and climb in. One to a world, packed by hand
  item('suitcase', { name: 'Suitcase', kg: 1.5, desc: 'Brown leather, a brass clasp, somebody else\'s initials. It is heavier inside than out.', art: [
    '................', '................', '......kkkk......', '.....kK..Kk.....', '..kkkkkkkkkkkk..', '.kCCdCCCCCCdCCk.', '.kCDdCCCCCCdDCk.', '.kccdcccyycdcck.', '.kCCdCCCYYCdCCk.', '.kCCdCCCCCCdCCk.', '.kCCdCCCCCCdCCk.', '.kccdccccccdcck.', '.kcccccccccccck.', '..kkkkkkkkkkkk..', '..kK......kK....', '................'] });
  // what turns up in things nobody has packed by hand: [item, weight, most at once]
  H.loot = {
    box: [['cloth', 4, 3], ['tape', 2], ['almond', 3], ['battery', 2, 2], ['bottle', 3, 2], ['beans', 2]],
    cabinet: [['battery', 3, 2], ['note0', 1], ['tape', 3], ['almond', 2], ['screwdriver', 1], ['cloth', 1]],
    crate: [['torch', 1], ['battery', 2, 2], ['almond', 5, 3], ['beans', 5, 3], ['bandage', 3, 2], ['plank', 3, 2], ['cloth', 2, 2], ['tape', 2], ['crowbar', 1]],
    shelf: [['beans', 4, 2], ['almond', 3, 2], ['tape', 2], ['wire', 3, 2], ['plank', 2, 2], ['battery', 2, 2]],
    tools: [['torch', 2], ['screwdriver', 4], ['wire', 4, 3], ['tape', 3], ['fuse', 2], ['crowbar', 1], ['battery', 3, 3]],
    lockers: [['torch', 1], ['cloth', 4, 2], ['almond', 2], ['bandage', 2], ['battery', 1]],
    bin: [['bottle', 5, 3], ['tin', 4, 2], ['cloth', 1]]
  };
})(typeof window !== 'undefined' ? window : globalThis);

// A theme is a palette + materials + light. Ramps run dark -> light in five tones.
(function (g) {
  const H = g.HUM, R = H.ramp, M = H.mats, T = H.themes;
  const C = H.C = {
    white: R('5d5560 8f8688 bdb3a8 e4dac6 fbf5e2'), grey: R('23222c 41414d 66666f 93928f c4bfb2'), steel: R('1d2430 38465a 5f7284 94a7ad d0dbd3'),
    black: R('0c0a10 17141d 25222d 3a3644 575264'), wood: R('26130f 4a2616 74401f a2652f cf9550'), red: R('350c16 6d1622 ad2a2c de5a42 ff9a73'),
    green: R('0c2118 17452b 2b7340 59a453 a8d67c'), blue: R('10183a 1c3268 2f5a9c 5492c8 a5d4ea'), amber: R('402010 7a431a bd7a26 eeb447 ffe69a'),
    card: R('3b2517 6b4527 98693c c29459 e3c08a'), mauve: R('2b2230 4a3a4c 6d566a 93788a bba3ad'), pink: R('5a2f3d 93545c c98a85 eabfae fbe6d2')
  };
  const base = { wallH: 3.2, cut: 0.45, void: [7, 5, 10], cutRamp: R('100c14 1c1620'), power: 1.35 };

  T.lobby = { ...base, wall: M.paper(R('5b4a1e 8c752f b89d47 d8c067 efdf9c'), R('4a3a20 80673a b0955e dcc890 f6ecc4')), floor: M.carpet(R('4a3b24 6f5a37 917a4c af9865 cdb987')),
    cutRamp: R('140d0c 2b1d14'), amb: [.105, .092, .060], light: [1.0, .95, .72], step: 'damp', echo: .05, view: .62, fails: .24, void: [8, 7, 5], wallH: 3.4, shell: 1, music: 'the-real-backrooms' };

  // Level 37: identical, undamaged white tile; blue-green water
  T.pool = { ...base, wallH: 3.6, wall: M.tile(R('54607c 8592a8 b4c0cb dde3e0 fbfaf0'), R('4a5a78 7688a0 a3b4c0'), { accent: R('0e3f5c 1a6a86 2f97a8 6cc6c4 b6ecdc'), accentRow: 2, t: .80, lost: 0, vary: .10, gloss: .3 }),
    floor: M.tile(R('5a6a84 8797ab b2c0ca d8e0de f6f7ee'), R('62748e 8a9bb0 aebdc8'), { sx: 16, gloss: .46, t: .74, lost: 0, vary: .16 }),
    pool: M.mosaic(R('1c6f84 37a0a8 6cc9c2 a6e6d6 def9ea')), cutRamp: R('0c1220 22304a'), amb: [.070, .100, .125], light: [.94, 1.0, .96], water: [.10, .66, .66], wz: -.16, step: 'tile', echo: .60, void: [4, 7, 12], wet: 1 };

  T.office = { ...base, wall: M.plaster(R('3c4048 5e646a 868b88 aeb0a4 d3d1bd'), R('1d1f2b 33384a 525a70 7b8497 a9b0b5'), { band: 24, bandRamp: C.mauve }), floor: M.carpetTile(R('1a2033 2a3450 3f4d6b 5b6c86 8393a3')),
    cutRamp: R('0b0c14 1a1c2a'), amb: [.075, .092, .135], light: [.84, .96, 1.0], step: 'office', echo: .08, view: .45, void: [5, 6, 11], wallH: 3.4, shell: 1 };

  T.hotel = { ...base, wall: M.hotel(R('2a0d1c 4c1529 73223a 9a3a4c c56a68'), C.wood, C.amber), floor: M.runner(R('230a16 4a1222 771f2d a5393a cf6a55'), C.amber),
    cutRamp: R('12080d 2a1117'), amb: [.115, .070, .072], light: [1.0, .78, .50], step: 'boards', music: 'ballroom', echo: .04, view: .70, risk: 1, void: [9, 4, 7], wallH: 3.6, shell: 1 };

  // Level 1: warehouse concrete, standing water, light that comes and goes
  const CON = R('20232e 3b414d 636a70 8f938e c0bfb0');
  T.bay = { ...base, wallH: 3.8, wall: M.cast(CON, { band: 22, bandRamp: R('4a3a16 7d6420 b4922e dcbf55 f2e39a'), t: .62 }), floor: M.concrete(R('171a24 2d323e 4d545c 777d7c a9aa9f')),
    cutRamp: R('0c0d13 1c1f29'), amb: [.066, .076, .100], light: [.92, 1.0, .90], step: 'concrete', echo: .42, music: 'endless-ocean-call', view: .74, fails: .55, risk: 1, void: [5, 6, 9], shell: 1 };

  // Level 2: brick service tunnels, hot, lit like an oven
  T.tunnel = { ...base, wallH: 3.2, wall: M.brick(R('2a1418 54271f 85422a b4683c dc9a5e'), R('1c161c 3a2e30 5c4a44 84705f a89680'), { odd: R('1b1820 332c34 514650 746670 988a8c') }), floor: M.concrete(R('1a1517 33292a 54443f 7a6657 a38d74'), { wet: .665, s: 71, t: .52 }),
    cutRamp: R('0f090a 221515'), amb: [.125, .074, .066], light: [1.0, .62, .30], step: 'concrete', echo: .20, view: .74, risk: 1, void: [8, 5, 5], shell: 1 };

  // Level 7: one lit room, then an ocean with no sides and no floor. Ambient is next to nothing; you see where a lamp is, and a little way round you
  T.sea = { ...base, wall: M.plaster(R('2a3240 4a5460 727c80 9ca29a c6c6b4'), R('1c1c26 34343f 55565c 7d7d78 a6a498'), { band: 24, bandRamp: C.blue, age: .7 }), floor: M.carpet(R('1a2a34 284450 3c626a 5a8484 86a8a0')), pool: M.solid(R('010204 020408 03060b'), .5, { n: 0 }), deep: -.3, wz: -.16,
    cutRamp: R('05070b 0c1118'), amb: [.010, .016, .022], light: [1.0, .84, .56], water: [.10, .52, .58], void: [1, 2, 3], sight: [.050, .085, .105, 5.5], view: .60, risk: 1, murk: 1, sea: 1, quiet: 1, step: 'tile', music: 'the-water-holds-memories', echo: .34, shell: 1 };

  // The grassrooms: a house with lawn for a floor and sky for everything else
  const LAWN = R('14431f 26692a 449038 77b848 b9de72'), EARTH = R('25150f 42281a 654229 8d653c b98f5c');
  const blade = k => S => H.pick(LAWN, k, S.a, S.b), petal = [R('b8a8c8 e8e0ee ffffff'), R('b87818 e8b030 ffe070')];
  T.lawn = { ...base, wallH: 3.4, wall: M.plaster(R('7a86ac a3b0c8 cad4da e9ece0 fffbee'), R('8c98b8 b4c0d0 dbe1de f6f4e6 ffffff'), { t: .84, age: .22, s: 5 }), floor: M.grass(LAWN, { mow: 48 }), ledge: M.solid(R('8c98b8 b4c0d0 dbe1de f6f4e6 ffffff'), .74),
    skirt: M.soil(LAWN, EARTH), base: -.5, hang: 1.7, cutRamp: R('e4e2d4 f4f0e2'), amb: [.30, .36, .50], light: [1.0, .93, .74], power: 1, step: 'grass', echo: .01, void: [120, 178, 226], sky: { kind: 1, top: [56, 118, 196], low: [150, 198, 226], cloud: [246, 244, 236] }, shell: 1, quiet: 1, music: 'dont-believe-the-grass', outdoor: 1,
    tuft(x, y, add) { for (let k = 0; k < 11; k++) { const u = H.hash(x * 31 + k, y, 81), v = H.hash(x, y * 31 + k, 82), q = H.hash(x + k * 7, y - k, 83); if (H.fbm((x + u) * .5, (y + v) * .5, 84) < .40) continue; const fl = q > .975, a = x + .04 + u * .86, b = y + .04 + v * .86; add(a, b, 0, fl ? .20 : .07 + q * .13, .06, blade(.42 + q * .5)); if (fl) add(a - .03, b - .03, .20, .30, .12, M.solid(petal[k & 1], .7)); } } };

  // The sandrooms: Level 0 with the roof gone and the desert let in
  const SAND = R('5a2c30 8e4b38 c27a48 e6ac68 fad79a');
  T.dune = { ...base, wallH: 3.3, wall: M.paper(R('5c3a28 8f6438 bf934c e0bd70 f6e2a6'), R('5a3a2a 8d6440 bd9562 e2c690 f8eac4'), { age: .62, s: 8 }), floor: M.sand(SAND), cutRamp: R('2c1622 47242c'), skirt: M.solid(R('2a1420 47222a 6b3830'), .5, { n: .12 }), base: -.5,
    amb: [.150, .105, .160], light: [1.0, .62, .34], power: 1, step: 'sand', echo: .01, void: [44, 22, 44], sky: { kind: 2, top: [26, 18, 48], low: [186, 84, 66], cloud: [250, 176, 118] }, shell: 1, quiet: 1, music: 'beware-the-sand', outdoor: 1 };
  // The Hub: a road tunnel. Concrete slabs, sodium lights, polished asphalt nobody drives on. Very clean, and cold
  T.road = { ...base, wallH: 4.6, cut: .45, wall: M.cast(R('141a26 2a3442 4c5662 7a8288 b0b4ae'), { band: 30, bandRamp: R('3a1010 6e1c18 b03224 e0643a f6b080'), t: .56, age: .25 }),
    floor: M.road(R('07090f 12161f 1f2530 333a44 4e5560'), R('5a3a08 9a6a10 d4a020 f2cc4a fbe690'), R('2a2e38 4c525c 767c82 a2a6a6 cccbc2'), { walk: y => y < 3 || y >= 10, mid: 6.5, edge: [3.45, 9.55] }),
    cutRamp: R('05070c 0e121a'), amb: [.045, .055, .095], light: [1.0, .66, .30], step: 'concrete', echo: .55, void: [3, 4, 8], shell: 1, quiet: 1 };
  // inside your suitcase: quilted lining, brass zip round the top, one lamp. Small, warm, and nothing else in it
  const LINING = R('1a0a1c 431632 76243f a8414c dc7f6e');
  T.lining = { ...base, wallH: 2.9, cut: .45, wall: M.quilt(LINING, C.amber), floor: M.quilt(LINING, null, { s: 22, age: .1 }), ledge: M.quilt(LINING, null), cutRamp: R('120610 260c1c'),
    amb: [.120, .062, .080], light: [1.0, .80, .58], step: 'damp', echo: .01, void: [7, 3, 7], shell: 1, music: 'a-comforting-enclosure' };
  T.pool.music = 'a-comforting-enclosure';
})(typeof window !== 'undefined' ? window : globalThis);

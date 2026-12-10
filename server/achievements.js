(function (make) {
  const ACH = make();
  if (typeof module !== 'undefined' && module.exports) {
    const source = require('fs').readFileSync(__filename);
    ACH.serve = (req, res) => {
      if (req.url.split('?')[0] !== '/server/achievements.js') return false;
      res.writeHead(200, { 'content-type': 'text/javascript; charset=utf-8', 'cache-control': 'no-cache' });
      res.end(source); return true;
    };
    module.exports = ACH;
  } else window.ACH = ACH;
})(function () {
  const ITEMS = { cone: 'hat', lampshade: 'hat', hardhat: 'hat', propeller: 'hat', santa: 'hat', earmuffs: 'hat', party: 'hat', flippers: 'feet', duck: 'kit', suit_orange: 'suit', suit_white: 'suit', suit_pink: 'suit', suit_camo: 'suit' };
  const FREE = ['suit_orange', 'suit_white'];
  const list = [
    { id: 'noclip', name: 'Noclip', line: 'Go through a soft wall.', gives: 'cone', claim: 'server' },
    { id: 'smiler_dark', name: 'Lights Out', line: 'Get away from a Smiler with your flashlight off.', gives: 'lampshade', claim: 'client' },
    { id: 'held_lever', name: 'Hold Steady', line: 'Hold a lever until another player makes it across.', gives: 'hardhat', claim: 'server' },
    { id: 'in_tune', name: 'In Tune', line: 'Open a rhythm lock with every part played by a different player.', gives: 'party', claim: 'server' },
    { id: 'clean_raft', name: 'Smooth Landing', line: 'Take a raft down the Lazy River dock channel without hitting anything.', gives: 'flippers', claim: 'server' },
    { id: 'found_hub', name: 'Found the Hub', line: 'Reach the Hub.', gives: 'earmuffs', claim: 'server' },
    { id: 'december', name: 'December', line: 'Sign in during December.', gives: 'santa', claim: 'server' },
    { id: 'five_levels', name: 'Five Levels', line: 'Find five levels in one session.', gives: 'suit_pink', claim: 'server' },
    { id: 'slide_hall', name: 'Slide Hall', line: 'Ride every slide in the slide hall.', gives: 'propeller', claim: 'server' }
  ];
  const get = id => list.find(a => a.id === id);
  const clean = (outfit, owned) => {
    if (!outfit || typeof outfit !== 'object' || Array.isArray(outfit)) return null;
    const next = {};
    for (const [slot, item] of Object.entries(outfit)) {
      if (!['hat', 'feet', 'kit', 'suit'].includes(slot)) return null;
      if (item == null || item === '') continue;
      if (typeof item !== 'string' || ITEMS[item] !== slot || !(FREE.includes(item) || list.some(a => a.gives === item && owned.includes(a.id)))) return null;
      next[slot] = item;
    }
    return next;
  };
  return { list, ITEMS, FREE, get, clean };
});

// Phone pace. The follower listens every 0.25 s (as on the desktop) while the phone keeps up, then
// every 0.5 s, then every 1 s. A second of sound costs 1.56 passes for its finished 0.64 s pieces and
// one early look at the newest piece each time the follower listens; together they may take 60% of the
// time. The follower scales its dwells to the step it is given, so they keep their meaning in seconds.
const HOPS = [0.25, 0.5, 1.0];
const PIECES_PER_S = 1 / 0.64;
let passMs = null; // running average of model pass time

const fits = (hop) => passMs === null || (1 / hop + PIECES_PER_S) * passMs < 600;

module.exports = {
  current: () => ({ name: "phone", aligned: false }),
  windowS: (kind, own) => own,
  hopS: (kind, own) => HOPS.find((h) => h >= own && fits(h)) || 1.0,
  onBeat: () => false,
  notePass: (ms) => {
    passMs = passMs === null ? ms : 0.8 * passMs + 0.2 * ms;
  },
};

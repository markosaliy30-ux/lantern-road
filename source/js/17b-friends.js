// ---------- Playing with friends: shared state ----------
// One player's game is the host. It runs the villagers, robbers and the Warden; everybody else mirrors it.
const net = { on: false, host: false, guest: false, code: '', id: 0, peer: null, conns: new Map(), clock: 0, tick: 0, quiet: 0, duel: false, hearing: false, own: 0, away: false, busy: '' };
const friends = [];                                  // the other players' bodies, as seen here

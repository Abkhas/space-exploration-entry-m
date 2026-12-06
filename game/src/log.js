// The discovery log: timestamped entries the ship writes as the run unfolds.
// Every entry is fixed text — no clock reads — so the log is identical every render.
export function seedLog(state) {
  state.log = [
    { sol: 11, time: '18:02', text: 'MUSTER: convoy formed. 300 souls aboard the ark.' },
    { sol: 11, time: '20:15', text: 'CASK chart: Crown fragment 1 lies past the rings.' },
    { sol: 11, time: '22:40', text: 'Boarded ISV CALLOW: conduit 2/3 lit, airlock holds 03:12.' },
    { sol: 12, time: '06:30', text: 'The Rust took HUSK at 02:47. PALE falls in 3 days.' },
  ];
  return state.log;
}

export function addLog(state, sol, time, text) {
  state.log.push({ sol, time, text });
  return state.log;
}

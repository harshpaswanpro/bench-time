// Half a year at the bench: ten motors, three rigs. You choose, and time jumps to the next decision.
import { designs, risk, made } from './model.js'
export const mini = c => ({ ...c, designs: 10, rigs: 3, arrive_weeks: 0, weeks: 30 })
// choose(state) gets { type: 'next', rig, now, ready } or { type: 'look', rig, now, d, t } and returns an id, or true to stop the test. Undefined leaves the shift waiting there.
export function shift(c, w, seed, choose) {
  const wait = designs(c, seed).map(d => [0, d]), rigs = Array(c.rigs).fill(null), log = []; let now = 0
  const state = () => ({ now, log, wait, rigs, made: made(c, log, now) })
  for (;;) {
    for (let r = 0; r < c.rigs; r++) if (!rigs[r]) { const ready = wait.filter(q => q[0] <= now + 1e-9).map(q => q[1]); if (!ready.length || now >= c.weeks) continue; const id = choose({ type: 'next', rig: r, now, ready }); if (id === undefined) return { ...state(), ask: { type: 'next', rig: r, ready } }; const i = wait.findIndex(q => q[1].id === id), d = wait.splice(i, 1)[0][1], t = d.tries[Math.min(d.k, 3)]; rigs[r] = { d, t, start: now, seen: false, look: now + d.weeks * c.look_at, end: now + d.weeks * (t.bad ? t.dies : 1) } }
    let at = 1e9, what = null; rigs.forEach((g, r) => { if (!g) return; const a = g.seen ? g.end : g.look; if (a < at) { at = a; what = r } }); for (const q of wait) if (q[0] > now + 1e-9 && q[0] < at && rigs.some(g => !g)) { at = q[0]; what = null } if (at >= c.weeks) { now = c.weeks; return { ...state(), done: true } }
    now = at; if (what === null) continue; const g = rigs[what], close = how => { log.push({ id: g.d.id, rig: what, start: g.start, end: now, how, order: g.d.order, try: g.d.k }); if (how !== 'pass') { g.d.k++; wait.push([now + c.redesign_weeks, g.d]) } rigs[what] = null }
    if (g.seen) close(g.t.bad ? 'fail' : 'pass'); else { g.seen = true; if (risk(w, g.t) > .35) { const s = choose({ type: 'look', rig: what, now, d: g.d, t: g.t }); if (s === undefined) { g.seen = false; return { ...state(), ask: { type: 'look', rig: what, d: g.d, t: g.t } } } if (s) close('stop') } }
  }
}
export const byRule = (c, w, seed, rule, cut) => shift(c, w, seed, a => a.type === 'look' ? rule === 'early' && risk(w, a.t) > cut : a.ready.slice().sort((x, y) => rule === 'first' ? x.id - y.id : rule === 'big' ? y.order - x.order : y.order / y.weeks - x.order / x.weeks)[0].id)

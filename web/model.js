// The same model as src/bench/model.py. tests/test_bench.py checks that both give the same year.
export const RULES = ['first', 'big', 'weekly', 'early']
export function luck(seed) { let s = Number(BigInt(seed) * 2654435761n & 0xFFFFFFFFn) >>> 0; const u = () => { s = s + 0x6D2B79F5 >>> 0; let t = Math.imul(s ^ s >>> 15, s | 1) >>> 0; t = (t ^ t + Math.imul(t ^ t >>> 7, t | 61)) >>> 0; return ((t ^ t >>> 14) >>> 0) / 4294967296 }; return { u, n: () => { const a = u(), b = u(); return Math.sqrt(-2 * Math.log(1 - a)) * Math.cos(2 * Math.PI * b) } } }
export function designs(c, seed) {
  const r = luck(seed), out = []
  for (let i = 0; i < c.designs; i++) { const at = i < c.rigs ? 0 : c.arrive_weeks * r.u(), order = c.order_lakh[0] * Math.exp(c.order_lakh[1] * r.n()), weeks = c.test_weeks[Math.floor(r.u() * c.test_weeks.length)], tries = []; for (let k = 0; k < 4; k++) { const bad = r.u() < c.fail * c.fail_again ** k; tries.push({ bad, dies: .3 + .7 * r.u(), heat: c.signal[0] * bad + r.n(), shake: c.signal[1] * bad + r.n() }) } out.push({ id: i, at, order, weeks, tries, k: 0 }) }
  return out
}
export const risk = (w, t) => 1 / (1 + Math.exp(-(w[0] + w[1] * t.heat + w[2] * t.shake)))
const value = { first: q => q[0], big: q => -q[1].order, weekly: q => -q[1].order / q[1].weeks, early: q => -q[1].order / q[1].weeks }
export function play(c, w, cut, rule, seed) {
  const free = Array(c.rigs).fill(0), log = [], wait = designs(c, seed).map(d => [d.at, d])
  while (wait.length) {
    let rig = 0; for (let k = 1; k < free.length; k++) if (free[k] < free[rig]) rig = k; const now = Math.max(free[rig], Math.min(...wait.map(q => q[0]))); if (now >= c.weeks) break
    let q = null; for (const x of wait) if (x[0] <= now) { const a = value[rule](x), b = q && value[rule](q); if (!q || a < b || a === b && x[1].id < q[1].id) q = x } wait.splice(wait.indexOf(q), 1)
    const d = q[1], t = d.tries[Math.min(d.k, 3)]; let end = now + d.weeks, how = 'pass'; if (t.bad) { end = now + d.weeks * t.dies; how = 'fail' } if (rule === 'early' && risk(w, t) > cut) { end = now + d.weeks * c.look_at; how = 'stop' }
    free[rig] = end; log.push({ id: d.id, rig, start: now, end, how, order: d.order, try: d.k }); if (how !== 'pass') { d.k++; wait.push([end + c.redesign_weeks, d]) }
  }
  return { log, made: made(c, log) }
}
export const made = (c, log, till = c.weeks) => log.reduce((s, g) => s + (g.how === 'pass' ? g.order / 52 * Math.max(0, till - g.end - c.ramp_weeks) : 0), 0)

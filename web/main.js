import { $, calm, makeStage, makeSound, veil } from './stage.js'
import { makeChamber, BAND } from './chamber.js'
import D from './data.json'
import { RULES, play, designs } from './model.js'
import { mini, shift, byRule } from './shift.js'

const C = D.config, W = D.score, CUT = C.stop_above, MC = mini(C), SEEDS = [96, 57, 44], NAME = { first: 'First come, first tested', big: 'Biggest order first', weekly: 'Most motors per test week', early: 'Same, and stop bad tests early' }
const st = makeStage($('gl'), 'chamber.jpg'), snd = makeSound($('sound')); let H = null, mode = 'intro', round = 0, seed = 0, moves = [], now = null, S = { rule: 'weekly', rigs: 3 }, year = null, week = 0, spinT = 0, key = ''
const tall = () => innerWidth < innerHeight, one = x => x.toFixed(1), num = i => String(i + 1), VIEW = { intro: () => tall() ? [[0, 1.9, 6.2], [0, .3, -1.5], 60] : [[-1.6, 1.8, 3.3], [-1.75, 1.45, -1.6], 60], play: () => tall() ? [[0, 2.6, 9.2], [0, -1.1, -.6], 58] : [[-1.3, 2.45, 5.7], [-1.55, 1.15, -.8], 60], cmp: () => tall() ? [[0, 2.7, 9.4], [0, -.95, -1], 58] : [[0, 2.05, 4.3], [0, .68, -1.5], 62] }
const show = m => { for (const k of ['intro', 'play', 'cmp']) $(k).hidden = k !== m; $('fade').hidden = m !== 'intro'; st.pins([]) }, goto = (v, t = 1.7) => { mode = v; st.fly(...VIEW[v](), t, .1) }

// ---------- half a year at the bench ----------
function begin() { seed = SEEDS[round++ % SEEDS.length]; moves = []; H?.rigs(3); show('play'); goto('play', mode === 'intro' ? 1.7 : .7); snd.room(.03, 240); step() }
function step() { let n = 0; now = shift(MC, W, seed, () => moves[n++]); stage(); now.done ? finish() : ask() }
const act = v => { moves.push(v); step() }, passed = () => now.log.filter(g => g.how === 'pass')
function stage() {
  if (!H) return; const ok = passed(), pins = [], used = new Set(); now.rigs.forEach((g, r) => { const a = now.ask, look = a?.type === 'look' && a.rig === r; H.lamp(r, look ? 'bad' : g ? 'run' : ''); if (!g) { H.screen(r, 'free', 0); return } used.add(g.d.id); const f = Math.min(1, (now.now - g.start) / g.d.weeks); H.put(g.d.id, H.rigAt(3, r), { v: look ? 26 : 17, hot: look, s: 1.75 }); H.screen(r, `week ${Math.floor(now.now - g.start)} of ${g.d.weeks}`, f, look ? '#ff5a35' : '#ffc23d'); pins.push({ at: [H.rigAt(3, r)[0], 2.36, -1.8], html: `Motor ${num(g.d.id)}<span>${one(g.d.order)} lakh a year</span>`, cls: `tag ${look ? 'warm' : ''}` }) })
  ok.forEach((g, i) => { used.add(g.id); H.put(g.id, [5.3, .8 + .7 * Math.floor(i / 3), -.5 + .65 * (i % 3)], { s: .9 }) })
  for (const [t, d] of now.wait) { used.add(d.id); const away = t > now.now + 1e-9; H.put(d.id, H.rest[d.id], { show: !away }); if (!away && now.ask?.type === 'next') pins.push({ at: [H.rest[d.id][0], tall() ? 1.32 + .26 * (d.id % 2) : 1.36, 1.3], html: tall() ? num(d.id) : `${one(d.order)} L<span>${d.weeks} wk</span>`, cls: 'tag', go: () => act(d.id) }) }
  for (let i = 0; i < 16; i++) if (!used.has(i)) H.put(i, H.rest[i % 10], { show: false }); st.pins(pins); st.shadows()
}
function ask() {
  const a = now.ask, last = now.log.filter(g => g.end === now.now).at(-1), news = last ? `Motor ${num(last.id)} ${last.how === 'pass' ? 'passed, and the plant can start to make it' : last.how === 'fail' ? 'failed. It comes back after a four-week redesign' : 'was stopped. It comes back after a four-week redesign'}. ` : ''
  if (last && last.how !== 'pass') snd.bad(); else if (last) snd.good(); $('end').innerHTML = ''; $('nums').innerHTML = `<div><b>${Math.floor(now.now)}</b><span>week of 30</span></div><div><b>${one(now.made)}</b><span>lakh motors made</span></div><div><b>${passed().length}</b><span>designs passed</span></div>`
  if (a.type === 'next') { $('who').textContent = `Rig ${a.rig + 1} is free`; $('msg').textContent = news + (now.now ? 'Which motor is next?' : 'Each motor shows its yearly order in lakh, and how many weeks the customer’s test takes.'); $('list').innerHTML = a.ready.map(d => `<button data-i="${d.id}"><i style="background:${BAND[d.id % 10]}"></i><span>Motor ${num(d.id)}, ${one(d.order)} lakh</span><span>${d.weeks} weeks</span></button>`).join(''); $('acts').innerHTML = ''; $('list').querySelectorAll('button').forEach(b => b.onclick = () => act(+b.dataset.i)); $('list').firstChild.focus({ preventScroll: true }) }
  else { $('who').textContent = `Motor ${num(a.d.id)} is getting hot`; $('msg').textContent = `${news}The early look shows ${a.t.heat > 1.2 ? 'high' : 'some'} heat and ${a.t.shake > 1.2 ? 'high' : 'some'} vibration. ${one(a.d.weeks * (1 - C.look_at))} weeks of testing are left. Stop now and redesign it, or let it run? It may still pass.`; $('list').innerHTML = ''; $('acts').innerHTML = '<button class="go" id="yes">Stop the test</button><button id="no">Let it run</button>'; $('yes').onclick = () => act(true); $('no').onclick = () => act(false); $('yes').focus({ preventScroll: true }) }
}
function finish() {
  const r = Object.fromEntries(RULES.map(k => [k, byRule(MC, W, seed, k, CUT).made])), rows = [['You', now.made, 1], ['Most per test week, stop early', r.early], ['Biggest order first', r.big], ['First come, first tested', r.first]].sort((a, b) => b[1] - a[1]); now.made >= r.big ? snd.good() : snd.tone([392, 330])
  $('who').textContent = 'Half a year is over'; $('msg').textContent = now.made >= r.early - .05 ? 'You did at least as well as the best rule. Well chosen.' : `Before you choose, divide the order by the test weeks. The highest number fills the plant fastest.`; $('nums').innerHTML = `<div><b>${one(now.made)}</b><span>lakh motors made for customers</span></div>`; $('list').innerHTML = ''; $('end').innerHTML = `<table>${rows.map(q => `<tr class="${q[2] ? 'me' : ''}"><td>${q[0]}</td><td>${one(q[1])}</td></tr>`).join('')}</table>`
  $('acts').innerHTML = '<button class="go" id="more">Compare a whole year</button><button id="again">Ten other motors</button>'; $('more').onclick = compare; $('again').onclick = begin; $('more').focus({ preventScroll: true })
}
st.click = r => { if (!H || mode !== 'play' || now?.ask?.type !== 'next') return; const i = H.pick(r); if (now.ask.ready.some(d => d.id === i)) act(i) }; st.hover = r => { if (H) $('gl').style.cursor = mode === 'play' && now?.ask?.type === 'next' && now.ask.ready.some(d => d.id === H.pick(r)) ? 'pointer' : '' }

// ---------- a whole year ----------
const row = (r, n = S.rigs) => D.table[`${r}-${n}`].made, rnd = Math.round
function compare() { veil(() => { show('cmp'); goto('cmp', 0); snd.room(.06, 300); week = calm ? 20 : 0; table() }) }
function table() {
  const v = row(S.rule), f = row('first'); $('tabs').innerHTML = RULES.map(r => `<button data-r="${r}" aria-pressed="${r === S.rule}"><span>${NAME[r]}</span><b>${rnd(row(r))} lakh</b><span>motors in the first year</span></button>`).join(''); $('tabs').querySelectorAll('button').forEach(b => b.onclick = () => { S.rule = b.dataset.r; week = calm ? 20 : 0; table(); $('tabs').querySelector(`[data-r=${S.rule}]`).focus() })
  let same = 0; for (let n = S.rigs; n <= 6; n++) if (row('first', n) <= v * 1.02) same = n - S.rigs
  $('say').textContent = { first: 'Designs are tested in the order they arrive. A small order with a long test can block a rig for weeks.', big: `The biggest customer goes first. That is ${rnd((v / f - 1) * 100)}% more motors than testing in order of arrival.`, weekly: `The yearly order divided by the test weeks decides. ${same > 0 ? `This is worth about as much as ${same} more ${same === 1 ? 'rig' : 'rigs'}, without buying a machine.` : `That is ${rnd((v / f - 1) * 100)}% more motors than testing in order of arrival.`}`, early: `A learned score also stops tests that will probably fail. It adds only ${one(v - row('weekly'))} lakh. The order matters far more.` }[S.rule]
  $('knob').innerHTML = `<span>Test rigs</span><button data-d="-1" aria-label="One rig less" ${S.rigs > 1 ? '' : 'disabled'}>−</button><b>${S.rigs}</b><button data-d="1" aria-label="One rig more" ${S.rigs < 6 ? '' : 'disabled'}>+</button><button id="back">Play again</button>`; $('back').onclick = begin; $('knob').querySelectorAll('[data-d]').forEach(b => b.onclick = () => { S.rigs += +b.dataset.d; table(); ($('knob').querySelector(`[data-d="${b.dataset.d}"]:not(:disabled)`) ?? $('knob').querySelector('[data-d]:not(:disabled)')).focus() })
  if (H) { H.rigs(S.rigs); year = play({ ...C, rigs: S.rigs }, W, CUT, S.rule, 12); key = ''; replay() }
}
// the same year again and again on the rigs; 16 motors stand in for all designs
function replay() {
  const run = year.log.filter(g => g.start <= week && g.end > week), k = run.map(g => g.id + '-' + g.start).join() + S.rigs; for (const g of run) { const f = (week - g.start) / (g.end - g.start), bad = g.how !== 'pass' && f > .6; H.screen(g.rig, `week ${Math.floor(week)}`, f, bad ? '#ff5a35' : '#ffc23d'); H.lamp(g.rig, bad ? 'bad' : 'run') } if (k === key) return; key = k; const used = new Set(), pins = []
  for (let r = 0; r < S.rigs; r++) { const g = run.find(x => x.rig === r); if (!g) { H.lamp(r, ''); H.screen(r, 'free', 0); continue } let m = g.id % 16; while (used.has(m)) m = (m + 1) % 16; used.add(m); const p = H.rigAt(S.rigs, r); H.put(m, p, { v: 17, s: S.rigs > 3 ? 1.5 : 1.75 }); pins.push({ at: [p[0], p[1] + .72, p[2] - .3], html: `${one(g.order)} lakh${tall() ? '' : ' a year'}`, cls: 'tag' }) }
  let q = 0; for (let i = 0; i < 16; i++) if (!used.has(i)) H.put(i, H.rest[q % 10], { show: q++ < 7 }); st.pins(pins); st.shadows()
}
let t = 0; st.frame = (n, dt) => { if (!H) return; const mv = H.frame(n, dt, calm); if (mv && ++t % 3 === 0) st.shadows(); if (mode === 'cmp' && year && !calm) { week += dt * 1.1; if (week > 51) week = 0; replay() } }
st.resized = () => { if (!H || !st.home) return; st.fly(...VIEW[mode](), 0, .1); if (mode === 'play') stage(); if (mode === 'cmp') { key = ''; replay() } }
$('start').onclick = begin; $('skip').onclick = compare; $('about').onclick = () => $('info').showModal(); $('shut').onclick = () => $('info').close(); st.free = .55
document.fonts.load('750 40px Head').finally(() => { if (st.gl) { H = makeChamber(); H.rigs(3); [0, 3, 6].forEach((m, r) => { H.put(m, H.rigAt(3, r), { v: 15, s: 1.75, now: true }); H.lamp(r, r === 1 ? 'ok' : 'run'); H.screen(r, `week ${[2, 6, 3][r]} of ${[6, 6, 8][r]}`, [.33, 1, .38][r]) }); st.scene(H.scene, { exposure: .95, bloom: .25, threshold: 1.1, vignette: .8 }) } st.start(); st.fly(...VIEW.intro(), 0, .25); if (H) { st.bake(H.scene, H.room, [0, 1.8, 1], .55); st.shadows() } })
window.__go = { act, get now() { return now } }

const KEY = 'blinkbreak-v1';
const CRIT = ['Market demand', 'Profit potential', 'Feasibility', 'Low cost', 'Originality'];
const STAGES = ['Idea generation', 'Screening', 'Concept development', 'Commercial feasibility', 'Product development', 'Test marketing', 'Commercialization'];
const FACTORS = {
  Internal: ['Marketing objectives', 'Production and overhead costs', 'Marketing mix strategy', 'Who in the business sets price'],
  External: ['Customer demand', 'Competitor prices', 'Economic conditions and inflation', 'Government taxes and import duties', 'Reseller margins']
};
const DIST = {
  Direct: 'Sell to customers yourself (website, Instagram, campus stall).',
  Indirect: 'Sell through retailers, wholesalers or marketplaces.',
  Dual: 'Use both direct and indirect channels.'
};
const SAMPLE = {
  ideas: [
    { id: 1, name: 'BlinkBreak light', desc: 'Camera-free desk light that signals when it is time for an eye break', s: [8, 8, 9, 8, 7] },
    { id: 2, name: 'StepSafe Light', desc: 'Motion-sensing night light strip from bed to bathroom', s: [7, 7, 7, 6, 5] },
    { id: 3, name: 'FreshCheck Lunchbox', desc: 'Lunchbox that warns when food has been kept too warm', s: [7, 6, 5, 4, 7] }
  ],
  weights: [30, 25, 20, 15, 10],
  stages: STAGES.map((_, i) => ({ done: i < 4, note: [
    'Listed health problems linked to long study and work hours', 'Ranked three ideas with the scorecard',
    'Desk light with a timed break signal for students and freelancers', 'Estimated costs, price and break-even',
    'Planned: build an LED and timer prototype', 'Planned: sell 30 units to students and collect feedback',
    'Planned: launch online and in stationery shops'][i] })),
  vc: 700, markup: 60, compName: 'Digital desk timer (assumed)', compPrice: 1500,
  fixed: 80000, units: 300, factors: {}, dist: 'Dual',
  distWhy: 'Online direct sales keep margin high and give feedback; stationery shops add reach.'
};
const copy = () => JSON.parse(JSON.stringify(SAMPLE));
let data, editing = null;
try { data = JSON.parse(localStorage.getItem(KEY)) || copy(); } catch { data = copy(); }

const $ = q => document.querySelector(q);
const esc = v => String(v).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const rs = n => 'Rs ' + Math.round(n).toLocaleString('en-US');
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(data)); } catch {} };
const score = idea => {
  const total = data.weights.reduce((a, b) => a + b, 0) || 1;
  return idea.s.reduce((a, v, i) => a + v * data.weights[i], 0) / total;
};
const ranked = () => [...data.ideas].sort((a, b) => score(b) - score(a));
function calc() {
  const price = data.vc * (1 + data.markup / 100), margin = price - data.vc;
  return { price, margin, be: margin > 0 ? Math.ceil(data.fixed / margin) : null, profit: margin * data.units - data.fixed };
}

function renderIdeas() {
  $('#ideaList').innerHTML = data.ideas.map(i => `<li><b>${esc(i.name)}</b>: ${esc(i.desc)}
    <button class="plain" data-edit="${i.id}">Edit</button><button class="plain" data-del="${i.id}">Delete</button></li>`).join('') || '<li>No ideas yet. Add your first one above.</li>';
}
function renderScores() {
  $('#scores').innerHTML = `<tr><th>Rank</th><th>Idea</th>${CRIT.map(c => `<th>${c}</th>`).join('')}<th>Score</th></tr>` +
    ranked().map((i, r) => `<tr><td>${r + 1}</td><td>${esc(i.name)}</td>${i.s.map((v, c) =>
      `<td><input type="number" min="1" max="10" value="${v}" data-id="${i.id}" data-c="${c}" aria-label="${CRIT[c]} score"></td>`).join('')}<td><b>${score(i).toFixed(2)}</b></td></tr>`).join('');
}
function renderChart() {
  const { price, be } = calc();
  const max = Math.max(data.units, be ? be * 1.6 : 0, 10);
  const top = Math.max(price * max, data.fixed + data.vc * max, 1);
  const x = u => 80 + u / max * 500, y = v => 300 - v / top * 270;
  const line = (a, b, color) => `<line x1="${x(0)}" y1="${y(a)}" x2="${x(max)}" y2="${y(b)}" stroke="${color}" stroke-width="3"/>`;
  const text = (tx, ty, t, extra = '') => `<text x="${tx}" y="${ty}" font-size="13" ${extra}>${t}</text>`;
  return `<svg viewBox="0 0 600 370" role="img" aria-label="Break-even chart">
    <path d="M80 20V300H585" fill="none" stroke="#333"/>
    ${[0, .5, 1].map(f => text(74, y(top * f) + 4, Math.round(top * f / 1000) + 'k', 'text-anchor="end"') + text(x(max * f), 318, Math.round(max * f), 'text-anchor="middle"')).join('')}
    ${line(data.fixed, data.fixed, '#8a94a8')}${line(data.fixed, data.fixed + data.vc * max, '#c2410c')}${line(0, price * max, '#17725a')}
    ${be ? `<circle cx="${x(be)}" cy="${y(price * be)}" r="6" fill="#14213d"/>${text(x(be) - 8, y(price * be) - 10, `Break-even: ${be} units`, 'text-anchor="end"')}` : ''}
    ${text(330, 338, 'Units sold', 'text-anchor="middle"')}${text(10, 14, 'Rupees')}
    ${text(100, 360, '■ Revenue', 'fill="#17725a"')}${text(250, 360, '■ Total cost', 'fill="#c2410c"')}${text(400, 360, '■ Fixed cost', 'fill="#8a94a8"')}</svg>`;
}
function renderResults() {
  const { price, be, profit } = calc(), diff = price - data.compPrice;
  const pct = data.compPrice ? Math.abs(diff / data.compPrice * 100).toFixed(1) + '% ' : '';
  const compare = !data.compPrice ? 'Enter a competitor price to compare.' :
    diff === 0 ? 'Same as the competitor.' : `${pct}${diff > 0 ? 'higher' : 'lower'} than ${esc(data.compName)} at ${rs(data.compPrice)}.`;
  $('#priceOut').innerHTML = `Your price: <b>${rs(price)}</b>. ${compare}`;
  const even = be === null ? 'No break-even: price must be above variable cost. Raise the markup.' :
    `Break-even: <b>${be} units</b> (${rs(be * price)}). At ${data.units} units, ${profit >= 0 ? 'profit' : 'loss'} is <b>${rs(Math.abs(profit))}</b>.`;
  $('#evenOut').innerHTML = even;
  $('#chart').innerHTML = renderChart();
  const best = ranked()[0], done = data.stages.filter(s => s.done).length;
  const next = STAGES[data.stages.findIndex(s => !s.done)] || 'All stages complete';
  const picked = Object.values(FACTORS).flat().filter(f => data.factors[f]);
  $('#sum').innerHTML = `<h3>${best ? esc(best.name) : 'No idea yet'}</h3>
    <p>${best ? esc(best.desc) + ` (top score ${score(best).toFixed(2)}/10)` : ''}</p>
    <p><b>Ranking:</b> ${ranked().map((i, r) => `${r + 1}. ${esc(i.name)} (${score(i).toFixed(2)})`).join(', ')}</p>
    <p><b>Progress:</b> ${done} of 7 stages. Next: ${next}.</p>
    <p><b>Price:</b> ${rs(price)}. ${compare}</p><p>${even}</p>
    <p><b>Pricing factors considered:</b> ${picked.join(', ') || 'none yet'}</p>
    <p><b>Distribution:</b> ${data.dist}. ${esc(data.distWhy)}</p>${renderChart().replace('<svg', '<svg style="max-width:480px"')}`;
}
function renderAll() {
  renderIdeas(); renderScores();
  $('#weights').innerHTML = CRIT.map((c, i) => `<label>${c} weight<input type="number" min="0" value="${data.weights[i]}" data-w="${i}"></label>`).join('');
  $('#stageList').innerHTML = STAGES.map((s, i) => `<li><label><input type="checkbox" data-stage="${i}" ${data.stages[i].done ? 'checked' : ''}> ${s}</label>
    <input type="text" data-note="${i}" value="${esc(data.stages[i].note)}" aria-label="${s} notes"></li>`).join('');
  $('#factorList').innerHTML = Object.entries(FACTORS).map(([g, list]) => `<div><h3>${g}</h3>${list.map(f =>
    `<label><input type="checkbox" data-f="${f}" ${data.factors[f] ? 'checked' : ''}> ${f}</label>`).join('')}</div>`).join('');
  $('#distList').innerHTML = Object.entries(DIST).map(([d, t]) => `<label><input type="radio" name="dist" value="${d}" ${data.dist === d ? 'checked' : ''}> <b>${d}</b>: ${t}</label>`).join('');
  document.querySelectorAll('[data-k]').forEach(el => el.value = data[el.dataset.k]);
  renderResults();
}

document.addEventListener('input', e => {
  const t = e.target, d = t.dataset, n = Math.max(0, +t.value || 0);
  if (d.k) data[d.k] = t.type === 'number' ? n : t.value;
  else if (d.w) data.weights[d.w] = n;
  else if (d.c) data.ideas.find(i => i.id == d.id).s[d.c] = Math.min(10, Math.max(1, n));
  else if (d.stage) data.stages[d.stage].done = t.checked;
  else if (d.note) data.stages[d.note].note = t.value;
  else if (d.f) data.factors[d.f] = t.checked;
  else if (t.name === 'dist') data.dist = t.value;
  else return;
  save(); renderResults();
});
// Re-rank after a score or weight is committed, so typing is not interrupted
document.addEventListener('change', e => { if (e.target.dataset.w || e.target.dataset.c) setTimeout(renderScores); });
$('#ideaForm').addEventListener('submit', e => {
  e.preventDefault();
  const name = $('#iName').value.trim(), desc = $('#iDesc').value.trim();
  if (!name) return;
  const old = data.ideas.find(i => i.id === editing);
  if (old) Object.assign(old, { name, desc });
  else data.ideas.push({ id: Date.now(), name, desc, s: [5, 5, 5, 5, 5] });
  editing = null; e.target.reset(); $('#iBtn').textContent = 'Add idea';
  save(); renderAll();
});
$('#ideaList').addEventListener('click', e => {
  const { edit, del } = e.target.dataset;
  if (edit) {
    const i = data.ideas.find(i => i.id == edit);
    editing = i.id; $('#iName').value = i.name; $('#iDesc').value = i.desc;
    $('#iBtn').textContent = 'Save idea'; $('#iName').focus();
  }
  if (del && confirm('Delete this idea?')) {
    data.ideas = data.ideas.filter(i => i.id != del);
    editing = null; $('#ideaForm').reset(); $('#iBtn').textContent = 'Add idea';
    save(); renderAll();
  }
});
$('#printBtn').onclick = () => window.print();
$('#exportBtn').onclick = () => {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' }));
  a.download = 'blinkbreak-plan.json'; a.click(); URL.revokeObjectURL(a.href);
};
$('#resetBtn').onclick = () => { if (confirm('Replace your data with the sample?')) { data = copy(); save(); renderAll(); } };
renderAll();

import { workflows, incident, summary, count, time, rate } from './platform-data.js';

const root = document.querySelector('#preview');
const display = document.querySelector('#display');
const nav = root.querySelector('nav');
const paths = {
  overview: 'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z',
  workflows: 'M8 5h4q5 0 5 5M6 7v12h9M4 3h4v4H4zM15 10h4v4h-4zM15 17h4v4h-4z',
  impact: 'M3 20h18M5 16v-4h3v4m3 0V8h3v8m3 0V4h3v12',
  activity: 'M2 12h5l3-8 4 16 3-8h5',
  report: 'M5 2h9l5 5v15H5zM14 2v6h5M9 12h6m-6 5h6',
  email: 'M3 5h18v14H3zM3 6l9 7 9-7',
  invoices: 'M5 3h14v18l-3-2-4 2-4-2-3 2zM9 8h6m-6 4h4',
  orders: 'M3 7l9-5 9 5v10l-9 5-9-5zM3 7l9 5 9-5m-9 5v10M8 4l9 5',
  check: 'M5 12l5 5L20 7',
  arrow: 'M4 12h16m-6-6 6 6-6 6',
  clock: 'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M12 6v6l4 2',
  print: 'M6 9V3h12v6M6 17H3V9h18v8h-3M6 14h12v7H6z',
};
const icon = (key) =>
  `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${paths[key]}"/></svg>`;
for (const a of nav.querySelectorAll('a')) a.insertAdjacentHTML('afterbegin', icon(a.hash.slice(1)));

// An echo of the homepage's Linear Horizon, drawn once with the introduction.
document.querySelector('.preview-horizon').innerHTML = Array.from(
  { length: 34 },
  (_, i) =>
    `<path d="M0 ${172 + i} C220 ${210 - i * 4.2} 289 ${-110 + i * 7} 529 ${95 + i * 2} S780 ${83 - i * 2} 900 10" />`,
).join('');

let days = 30;
const span = (data) => `Nov ${data.first}–30`;
const link = (hash, text) => `<a class="drill" href="#${hash}">${text} ${icon('arrow')}</a>`;
const title = (text) => `<h2 class="visually-hidden" id="view-title">${text}</h2>`;
const period = () =>
  `<div class="period" role="group" aria-label="Reporting period">${[7, 30]
    .map((d) => `<button type="button" aria-pressed="${d === days}" data-days="${d}">${d} days</button>`)
    .join('')}</div>`;

function chart(data) {
  const points = data.series;
  const step = Math.max(1, Math.ceil(Math.max(...points.map((p) => p.runs)) / 20)) * 5;
  const positions = points.map((p, i) => [
    (i / (points.length - 1)) * 720,
    180 - (p.runs / (4 * step)) * 180,
  ]);
  // Horizontal tangents keep the curve inside each pair of observed values.
  const line = positions.reduce((d, [x, y], i) => {
    if (!i) return 'M0 ' + y;
    const [px, py] = positions[i - 1];
    const offset = (x - px) * 0.34;
    return d + ` C${px + offset} ${py},${x - offset} ${y},${x} ${y}`;
  }, '');
  const ticks = [0, 1, 2, 3, 4, 5, 6].map((i) => Math.round((i * (points.length - 1)) / 6));
  return `<section class="plot-panel">
    <div class="panel-heading"><h3>Workflow runs</h3>${period()}</div>
    <div class="plot-stats" aria-live="polite"><strong>${count(data.runs)}</strong><span>${rate(data)} success rate</span></div>
    <div class="plot" role="group" aria-label="Daily runs, ${span(data)}">
      ${[0, 1, 2, 3, 4].map((i) => `<div class="gridline" style="bottom:${i * 25}%"><span>${step * i}</span></div>`).join('')}
      <svg class="series" preserveAspectRatio="none" viewBox="0 0 720 180" aria-hidden="true">
        <defs><linearGradient id="area" x1="0" x2="0" y1="0" y2="1">
          <stop stop-color="#37e9c9" stop-opacity=".37"/><stop offset="1" stop-color="#27bda6" stop-opacity=".015"/>
        </linearGradient></defs>
        <path d="${line} L720 180 H0Z" fill="url(#area)"/>
        <path d="${line}" class="trace" pathLength="1" fill="none" stroke="currentColor" stroke-width="2.2" vector-effect="non-scaling-stroke"/>
      </svg>
      ${ticks.map((i) => `<span class="tick" style="left:${positions[i][0] / 7.2}%">Nov ${points[i].day}</span>`).join('')}
      <i class="last-point" style="top:${positions.at(-1)[1] / 1.8}%"></i>
      ${points.map((p, i) => (p.failed ? `<a class="alert-point" style="left:${positions[i][0] / 7.2}%;top:${positions[i][1] / 1.8}%" href="#activity" aria-label="Nov ${p.day}, ${p.failed} failed runs. View issue"></a>` : '')).join('')}
      <input type="range" min="0" max="${points.length - 1}" value="${points.length - 1}" aria-label="Explore daily runs" step="1">
      <div class="crosshair" hidden></div><div class="reading" aria-hidden="true" hidden></div>
    </div>
    <div class="chart-legend"><span>Total runs</span>${data.failed ? link('activity', data.failed + ' failed runs') : '<span>No failed runs</span>'}</div>
  </section>`;
}

function connectChart(data) {
  const plot = display.querySelector('.plot');
  if (!plot) return;
  const slider = plot.querySelector('input');
  const line = plot.querySelector('.crosshair');
  const tip = plot.querySelector('.reading');
  function inspect(index, show = true) {
    slider.value = index;
    const p = data.series[index];
    const left = (index / (data.series.length - 1)) * 100;
    slider.setAttribute('aria-valuetext', `November ${p.day}, ${p.runs} runs, ${p.failed} failed`);
    line.hidden = tip.hidden = !show;
    if (!show) return;
    line.style.left = left + '%';
    tip.style.left = `clamp(0px, calc(${left}% - 68px), 100% - 136px)`;
    tip.innerHTML = `<b>Nov ${p.day}</b><span>${p.runs} runs</span><span>${p.runs - p.failed} successful</span><span>${p.failed} failed</span>`;
  }
  inspect(data.series.length - 1, false);
  const hide = () => {
    line.hidden = tip.hidden = true;
  };
  function follow(e) {
    const rect = plot.getBoundingClientRect();
    const f = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
    inspect(Math.round(f * (data.series.length - 1)));
  }
  plot.addEventListener('pointermove', follow);
  plot.addEventListener('pointerdown', follow);
  plot.addEventListener('pointerleave', (e) => {
    if (e.pointerType === 'mouse') hide();
  });
  for (const event of ['input', 'focus']) slider.addEventListener(event, () => inspect(+slider.value));
  slider.addEventListener('blur', hide);
  slider.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') hide();
  });
}

function ring(data) {
  let offset = 0;
  const segments = data.rows.map((r) => {
    const share = (r.saved / data.saved) * 100;
    const stroke = `<circle class="tone-${r.id}" cx="90" cy="90" r="78" stroke="currentColor" stroke-width="13" fill="none" pathLength="100" stroke-dasharray="${share - 0.55} 100" stroke-dashoffset="${-offset}"/>`;
    offset += share;
    return stroke;
  });
  return `<section class="allocation">
    <div class="panel-heading"><h3>Estimated time saved</h3>${link('impact', 'Calculation')}</div>
    <div class="allocation-body"><div class="ring">
      <svg viewBox="0 0 180 180" aria-hidden="true">${segments.join('')}</svg>
      <div><strong>${time(data.saved)}</strong><small>${span(data)}</small></div>
    </div>
    <div class="shares">${data.rows.map((r) => `<a href="#${r.id}"><i class="tone-${r.id}"></i>${r.name}<b>${time(r.saved)}</b></a>`).join('')}</div></div>
  </section>`;
}

function table(data) {
  return `<div class="flow-list">
  <div class="flow-grid flow-keys"><span>Workflow</span><span>Runs</span><span>Success rate</span><span>Est. time saved</span></div>
  ${data.rows
    .map(
      (r) => `<a href="#${r.id}" class="flow-grid">
    <div class="name"><span class="flow-icon">${icon(r.id)}</span><div><b>${r.name}</b><small>${r.task}</small></div></div>
    <span>${count(r.runs)}<small>runs</small></span>
    <span>${rate(r)}<small>success rate</small></span>
    <span>${time(r.saved)}<small>est. saved</small></span>${icon('arrow')}
  </a>`,
    )
    .join('')}</div>`;
}
function issueLink() {
  return `<a class="resolved" href="#activity"><span>${icon('check')} Resolved</span><b>Invoice checks resumed after a supplier changed its file format.</b><span>View timeline ${icon('arrow')}</span></a>`;
}
function overview(data) {
  return (
    title('Overview') +
    `<div class="overview-pair">${chart(data)}${ring(data)}</div>${table(data)}${issueLink()}`
  );
}

function workflow(data) {
  const r = data.rows[0];
  return (
    title('Workflow detail') +
    `
 <nav class="choices" aria-label="Select a workflow">${workflows.map((f) => `<a href="#${f.id}" ${f.id === r.id ? 'aria-current="true"' : ''}>${icon(f.id)}${f.name}</a>`).join('')}</nav>
 <div class="overview-pair">${chart(data)}
  <section class="flow-math"><h3>Estimated time saved</h3><strong>${time(r.saved)}</strong>
  <p>${r.runs} runs × ${r.minutes} minutes per run</p><p>${r.basis}</p>${link('impact', 'Compare calculations')}</section>
 </div>
 <ol class="steps">${r.steps.map((s, i) => `<li><small>${['What starts it', 'What the workflow does', 'Who decides'][i]}</small>${s}</li>`).join('')}</ol>
 ${r.failed ? issueLink() : ''}`
  );
}

function impact(data) {
  return `<div class="summary-view">
  <div class="panel-heading"><h2 id="view-title">Estimated time saved</h2>${period()}</div>
  <strong>${time(data.saved)}</strong><p>${span(data)} · ${count(data.runs)} runs across three workflows</p>
  <div class="formulas">${data.rows
    .map(
      (r) => `<section>
    ${link(r.id, r.name)}
    <div>${r.runs} runs × ${r.minutes} min = <b>${time(r.saved)}</b></div>
    <p>${r.basis}</p></section>`,
    )
    .join('')}</div>
  <p>Each estimate uses the difference between manual work and review time. The calculation counts every run, including the two failed checks. Time spent fixing issues can reduce the actual savings.</p>
  <p>A time estimate alone doesn’t establish cash savings. This example has no verified financial result.</p>
  ${link('report', 'Open monthly report')}</div>`;
}

function activity() {
  return `<div class="summary-view activity-view"><div><p class="issue-state">${icon('check')} Resolved · Nov ${incident.day}</p>
  <h2 id="view-title">Invoice checks resumed</h2>
  <p>Two checks failed when a supplier changed its file format. The accounts team kept payments under review while Delaro corrected the workflow.</p>
  ${link('invoices', 'See invoice checks')}</div>
  <ol>${incident.events.map(([at, event, note]) => `<li><time>${at}</time><div><h3>${event}</h3><p>${note}</p></div></li>`).join('')}</ol></div>`;
}

function report() {
  const data = summary();
  return `<div class="summary-view report-sheet">
 <div class="panel-heading"><div><p>Delaro Systems · Illustrative data</p><h2 id="view-title">November 2026 report</h2></div>
 <button type="button" data-print>${icon('print')} Print or save PDF</button></div>
 <p>Three workflows recorded ${count(data.runs)} runs. Of those, ${count(data.runs - data.failed)} succeeded and ${data.failed} failed.</p>
 <div class="report-figures"><div><small>Runs</small>${count(data.runs)}</div><div><small>Success rate</small>${rate(data)}</div><div><small>Est. time saved</small>${time(data.saved)}</div></div>
 ${table(data)}
 <section><h3>Financial impact</h3><p>No verified financial results. Time estimates use 5 minutes per email draft, 8 per invoice check and 3 per order, across all attempts. Additional work to correct errors can reduce savings.</p></section>
 <section><h3>One issue opened and resolved</h3><p>On November ${incident.day}, two invoices needed manual review. Delaro updated the workflow to recognize both versions of the supplier’s file.</p></section>
 <section><h3>Recommended next step</h3><p>Ask the accounts team to time a sample of invoice checks next month, including exceptions, to test the eight-minute estimate.</p></section></div>`;
}

function render(focus = false) {
  const hash = location.hash.slice(1);
  const selected = workflows.find((f) => f.id === hash);
  const section = selected
    ? 'workflows'
    : ['overview', 'workflows', 'impact', 'activity', 'report'].includes(hash)
      ? hash
      : 'overview';
  for (const a of nav.querySelectorAll('a')) {
    if (a.hash === '#' + section) a.setAttribute('aria-current', 'page');
    else a.removeAttribute('aria-current');
  }
  const data = summary(days, section === 'workflows' ? [selected || workflows[0]] : workflows);
  display.innerHTML = { overview, workflows: workflow, impact, activity, report }[section](data);
  display.dataset.view = section;
  connectChart(data);
  if (focus) {
    display.focus({ preventScroll: true });
    if (root.getBoundingClientRect().top < document.querySelector('header').offsetHeight)
      root.scrollIntoView({ block: 'start' });
  }
}
root.addEventListener('click', (e) => {
  const control = e.target.closest('[data-days]');
  if (control) {
    const next = Number(control.dataset.days);
    if (next === days) return;
    days = next;
    render();
    display.querySelector('[aria-pressed=true]').focus({ preventScroll: true });
  } else if (e.target.closest('[data-print]')) window.print();
  else {
    const a = e.target.closest('a');
    if (!a || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    if (location.hash !== a.hash) history.pushState(null, '', a.hash);
    render(true);
  }
});
addEventListener('hashchange', () => {
  if (location.hash !== '#top' && location.hash !== '#main') render();
});
render();

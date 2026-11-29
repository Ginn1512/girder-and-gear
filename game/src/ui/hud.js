// The DOM around the yard: the parts toolbar (left), the job bar (top: job name, brief, budget
// meter, Test / Reset / Undo), the live readout while testing (bottom right), the job board and
// the result card. It only shows state and forwards clicks; the game loop owns the rules.
import { MATERIALS, PARTS } from '../config.js';
import { paintIcon } from './icons.js';

const TOOL_INFO = {
  road: { name: 'Road', price: () => `$${MATERIALS.road.cost}/px` },
  wood: { name: 'Timber', price: () => `$${MATERIALS.wood.cost}/px` },
  steel: { name: 'Steel', price: () => `$${MATERIALS.steel.cost}/px` },
  rope: { name: 'Rope', price: () => `$${MATERIALS.rope.cost}/px` },
  spring: { name: 'Spring', price: () => `$${MATERIALS.spring.cost}/px` },
  rocket: { name: 'Rocket', price: () => `$${MATERIALS.rocket.cost}/px` },
  wheel: { name: 'Wheel', price: () => `$${PARTS.wheel.cost}` },
  motor: { name: 'Motor', price: () => `$${PARTS.wheel.cost + 60}` },
  boulder: { name: 'Boulder', price: () => `$${PARTS.boulder.cost}` },
  anchor: { name: 'Bolt', price: () => 'free' },
  erase: { name: 'Erase', price: () => '' },
};

const $ = (id) => document.getElementById(id);

export function createHud(handlers) {
  const toolbar = $('toolbar');
  let buttons = new Map();

  function setTools(tools, active) {
    toolbar.innerHTML = '';
    toolbar.classList.toggle('many', tools.length > 8);
    buttons = new Map();
    tools.forEach((tool, i) => {
      const b = document.createElement('button');
      b.className = 'tool';
      b.title = `${TOOL_INFO[tool].name} (${i + 1})`;
      b.appendChild(paintIcon(tool));
      const label = document.createElement('span');
      label.className = 'tool-name';
      label.innerHTML = `<kbd>${i + 1}</kbd>${TOOL_INFO[tool].name}`;
      const price = document.createElement('span');
      price.className = 'tool-price';
      price.textContent = TOOL_INFO[tool].price();
      b.append(label, price);
      b.addEventListener('click', () => handlers.pickTool(tool));
      toolbar.appendChild(b);
      buttons.set(tool, b);
    });
    setActive(active);
  }

  function setActive(tool) {
    for (const [t, b] of buttons) b.classList.toggle('active', t === tool);
  }

  function setJob(level, index, total) {
    $('job-name').textContent = level.name;
    $('job-step').textContent = level.budget === Infinity ? 'Sandbox' : `Job ${index + 1} of ${total}`;
    $('job-brief').textContent = level.brief;
  }

  function setBudget(cost, level) {
    const meter = $('budget');
    if (level.budget === Infinity) { meter.hidden = true; return; }
    meter.hidden = false;
    $('budget-text').textContent = `$${cost.toLocaleString('en-US')} / $${level.budget.toLocaleString('en-US')}`;
    const k = Math.min(1, cost / level.budget);
    const bar = $('budget-fill');
    bar.style.width = `${k * 100}%`;
    bar.className = cost > level.budget ? 'over' : cost <= level.par ? 'par' : '';
    $('budget-par').style.left = `${(level.par / level.budget) * 100}%`;
  }

  function setMode(running, paused, slow) {
    document.body.classList.toggle('running', running);
    $('btn-test').innerHTML = running ? '<b>■</b> Stop <kbd>Space</kbd>' : '<b>▶</b> Test <kbd>Space</kbd>';
    $('readout').hidden = !running;
    $('mode-tag').textContent = running ? (paused ? 'PAUSED' : slow ? 'SLOW-MO' : 'TESTING') : 'BUILDING';
  }

  function setReadout(sim, progress, level) {
    $('ro-time').textContent = `${sim.stats.time.toFixed(1)} s${level.timeLimit !== Infinity ? ` / ${level.timeLimit} s` : ''}`;
    $('ro-snapped').textContent = String(sim.stats.snapped);
    $('ro-peak').textContent = `${Math.round(Math.min(1, sim.stats.maxLoad) * 100)}%`;
    $('ro-goal').style.width = `${Math.round(progress * 100)}%`;
  }

  function showResult(card) {
    const box = $('result');
    if (card === null) { box.hidden = true; return; }
    box.hidden = false;
    box.classList.toggle('won', card.won);
    $('result-title').textContent = card.won ? 'JOB DONE' : 'JOB FAILED';
    $('result-stars').innerHTML = [0, 1, 2].map((i) => `<span class="${i < card.stars ? 'on' : ''}">★</span>`).join('');
    $('result-why').textContent = card.won ? card.line : card.why;
    $('result-stats').innerHTML = card.stats.map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join('');
    $('btn-next').hidden = !card.won || !card.hasNext;
  }

  function showBoard(levels, progress, open) {
    const board = $('board');
    board.hidden = !open;
    if (!open) return;
    const list = $('board-list');
    list.innerHTML = '';
    levels.forEach((lv, i) => {
      const b = document.createElement('button');
      b.className = 'job-card';
      const stars = progress[lv.key] ?? 0;
      b.innerHTML = `<span class="job-no">${lv.budget === Infinity ? '∞' : i + 1}</span><span class="job-title">${lv.name}</span><span class="job-text">${lv.brief}</span><span class="job-stars">${lv.budget === Infinity ? 'sandbox' : [0, 1, 2].map((k) => (k < stars ? '★' : '☆')).join('')}</span>`;
      b.addEventListener('click', () => handlers.pickLevel(i));
      list.appendChild(b);
    });
  }

  $('btn-test').addEventListener('click', () => handlers.toggleTest());
  $('btn-reset').addEventListener('click', () => handlers.clear());
  $('btn-undo').addEventListener('click', () => handlers.undo());
  $('btn-jobs').addEventListener('click', () => handlers.openBoard());
  $('btn-stress').addEventListener('click', () => handlers.toggleStress());
  $('btn-retry').addEventListener('click', () => handlers.retry());
  $('btn-next').addEventListener('click', () => handlers.next());
  $('btn-keep').addEventListener('click', () => handlers.keepBuilding());

  return { setTools, setActive, setJob, setBudget, setMode, setReadout, showResult, showBoard, toast };

  function toast(text) {
    const t = $('toast');
    t.textContent = text;
    t.classList.remove('show');
    void t.offsetWidth;
    t.classList.add('show');
  }
}

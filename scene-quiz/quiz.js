'use strict';

const $ = id => document.getElementById(id);
const options = document.querySelectorAll('[data-pick]');
let spec, scenes, storageKey, state;
let canSave = true;

async function load(file) {
  const response = await fetch(file);
  if (!response.ok) throw Error();
  return response.json();
}

function draw(limit) {
  const n = new Uint32Array(1);
  do crypto.getRandomValues(n);
  while (n[0] >= 2 ** 32 - (2 ** 32 % limit));
  return n[0] % limit;
}

function fresh() {
  const order = scenes.map(({ref}) => ({ref, side:draw(2)+1, pick:'x', why:''}));
  for (let i = order.length - 1; i > 0; i--) {
    const j = draw(i + 1);
    [order[i], order[j]] = [order[j], order[i]];
  }
  return {order, index:0, name:'', locked:false};
}

function unavailable() {
  canSave = false;
  $('storage').textContent = 'Storage is blocked. Keep this page open to keep your place.';
  $('notice').textContent = 'This device can’t save progress. Keep this page open.';
}

function readSaved() {
  try {
    const saved = JSON.parse(localStorage.getItem(storageKey));
    if (saved && saved.order.length === scenes.length &&
        new Set(saved.order.map(s => s.ref)).size === scenes.length &&
        saved.order.every(s => sceneFor(s) && [1,2].includes(s.side) &&
          ['A','B','T','x'].includes(s.pick) && typeof s.why === 'string') &&
        saved.order[saved.index] && typeof saved.name === 'string') return saved;
  } catch {
    unavailable();
  }
}

function save() {
  if (!canSave) return;
  const previous = readSaved();
  if (previous?.locked) {
    state = previous;
    finish();
    return;
  }
  try {
    localStorage.setItem(storageKey, JSON.stringify(state));
  } catch {
    unavailable();
  }
}

function syncLock() {
  if (canSave && state && !state.locked) {
    const saved = readSaved();
    if (saved?.locked) {
      state = saved;
      document.querySelectorAll('dialog[open]').forEach(d => d.close());
      finish();
    }
  }
}
window.addEventListener('storage', syncLock);
window.addEventListener('pageshow', syncLock);

function sceneFor(item) {
  return scenes.find(scene => scene.ref === item.ref);
}

function show(view) {
  for (const id of ['start','reader','finish']) $(id).hidden = id !== view;
  const reading = view === 'reader';
  document.body.classList.toggle('reading', reading);
  $('stop').hidden = $('progress').hidden = !reading;
  $('notice').hidden = canSave || view === 'start';
  window.scrollTo(0,0);
  $(view).querySelector('h1').focus({preventScroll:true});
}

function welcome(saved) {
  state = saved || fresh();
  if (state.locked) return finish();
  $('name').value = state.name;
  $('begin').textContent = saved ? 'Continue' : 'Start';
  $('begin').disabled = false;
  $('restart').hidden = !saved;
  show('start');
}

$('start').querySelector('form').onsubmit = event => {
  event.preventDefault();
  if (state.locked) return;
  state.name = $('name').value.trim();
  move(state.index);
};
const dialog = document.querySelector('dialog');
$('restart').onclick = () => dialog.showModal();
dialog.onclose = () => {
  if (dialog.returnValue !== 'clear' || state.locked) return;
  dialog.returnValue = '';
  welcome();
  save();
};

// Only paired emphasis markers have meaning. Every other character is text.
function prose(target, text) {
  target.replaceChildren();
  for (const block of text.split(/\r?\n(?:[ \t]*\r?\n)+/)) {
    const p = document.createElement('p');
    let end = 0;
    for (const m of block.matchAll(/(\*\*|\*)([^*]+?)\1/g)) {
      const span = document.createElement(m[1] === '**' ? 'strong' : 'em');
      span.textContent = m[2];
      p.append(block.slice(end, m.index), span);
      end = m.index + m[0].length;
    }
    p.append(block.slice(end));
    target.append(p);
  }
}

function current() {
  return state.order[state.index];
}

function updatePick() {
  for (const b of options) b.setAttribute('aria-pressed', b.dataset.pick === current().pick);
}

const headings = document.querySelectorAll('article h2');
document.querySelectorAll('.jump').forEach((button,i) => {
  button.onclick = () => {
    headings[1-i].scrollIntoView({block:'start'});
    headings[1-i].focus({preventScroll:true});
  };
});

function remaining() {
  const left = $('why').maxLength - $('why').value.length;
  $('left').textContent = left <= 20 ? String(left) : '';
}

function nextIndex() {
  if (!state.pending) return state.index + 1;
  return state.pending[state.pending.indexOf(state.index)+1] ?? scenes.length;
}

function move(index) {
  if (state.locked) return;
  if (index === scenes.length) return finish();
  state.index = index;
  const item = current();
  const scene = sceneFor(item);
  $('progress').textContent = (index+1) + ' of ' + scenes.length;
  $('bot').textContent = scene.bot;
  $('title').textContent = scene.title;
  $('intro').textContent = scene.intro;
  prose($('a'), scene.versions[item.side-1].text);
  prose($('b'), scene.versions[2-item.side].text);
  $('why').value = item.why;
  remaining();
  $('prev').disabled = index === 0;
  $('next').textContent = nextIndex() === scenes.length ? 'Finish' : 'Next';
  updatePick();
  show('reader');
  $('scroll').scrollTop = 0;
  save();
}

for (const b of options) b.onclick = () => {
  if (state.locked) return;
  current().pick = b.dataset.pick;
  updatePick();
  save();
};
$('why').oninput = () => {
  if (state.locked) return;
  current().why = $('why').value;
  remaining();
  save();
};
$('prev').onclick = () => {
  state.pending = null;
  move(state.index - 1);
};
$('next').onclick = () => move(nextIndex());
$('stop').onclick = finish;
$('resume').onclick = () => {
  const missing = state.order.map((s,i) => i).filter(i => state.order[i].pick === 'x');
  state.pending = missing.length ? missing : null;
  move(missing[0] ?? 0);
};

async function check(code) {
  const bytes = new TextEncoder().encode(code);
  if (crypto.subtle) {
    const hash = await crypto.subtle.digest('SHA-256', bytes);
    return new DataView(hash).getUint16(0).toString(16).padStart(4,'0');
  }
  let sum = 0;
  for (const byte of bytes) sum = (sum * 31 + byte) & 65535;
  return 'z' + sum.toString(16).padStart(4,'0');
}

async function receipt(run, picked) {
  const body = run.order.map(s => s.ref + s.side + s.pick).join('');
  const code = 'R' + spec.id + '-' + body;
  const lines = [
    'Scene quiz picks',
    'From: ' + (run.name || 'anonymous'),
    'Picked: ' + picked.length + ' of ' + scenes.length,
    'Code: ' + code + '-' + await check(code)
  ];
  const reasons = run.order.filter(s => s.why.trim());
  if (reasons.length) lines.push('Why:');
  for (const s of reasons) lines.push('- ' + sceneFor(s).title + ': ' + s.why.trim());
  return lines.join('\n');
}

async function finish() {
  const run = state;
  const picked = run.order.filter(s => s.pick !== 'x');
  const count = picked.length;
  const text = run.text || await receipt(run, picked);
  if (state !== run) return;
  $('count').textContent = 'You picked ' + count + ' of ' + scenes.length;
  $('results').hidden = $('after').hidden = !count;
  $('resume').disabled = false;
  $('resume').hidden = run.locked;
  $('resume').textContent = count === scenes.length ? 'Review picks' : 'Keep going';
  $('receipt').value = text;
  $('status').textContent = '';
  const left = scenes.length - count;
  $('warning').textContent = 'Opening the key locks your picks for this round.' +
    (left ? ' You’ll leave ' + left + (left === 1 ? ' scene' : ' scenes') + ' unanswered.' : '');
  $('summary').replaceChildren();
  $('reveal').hidden = false;
  $('reveal').disabled = false;
  $('send').textContent = navigator.share ? 'Send picks' : 'Copy to send';
  $('copy').hidden = !navigator.share;
  show('finish');
}

async function copy() {
  try {
    await navigator.clipboard.writeText($('receipt').value);
    $('status').textContent = 'Copied. Paste your picks into your message to Vid.';
  } catch {
    $('receipt').focus();
    $('receipt').select();
    $('status').textContent = 'Copy the selected text and send it to Vid.';
  }
}
$('copy').onclick = copy;
$('send').onclick = async () => {
  if (!navigator.share) return copy();
  try {
    await navigator.share({text:$('receipt').value});
  } catch (error) {
    if (error.name !== 'AbortError') await copy();
  }
};

$('reveal').onclick = () => {
  if (state.locked) return openKey();
  $('confirm').returnValue = '';
  $('confirm').showModal();
};
$('confirm').onclose = () => {
  if ($('confirm').returnValue === 'open') openKey();
};

async function openKey() {
  const run = state;
  $('reveal').disabled = true;
  $('resume').disabled = true;
  const summary = $('summary');
  summary.textContent = 'Loading…';
  try {
    const encoded = await load(spec.key);
    const names = JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(encoded), c => c.charCodeAt(0))));
    if (run !== state) return;
    const counts = new Map();
    const list = document.createElement('ul');
    let ties = 0;
    for (const item of run.order) {
      if (item.pick === 'x') continue;
      const scene = sceneFor(item);
      const pair = scene.versions.map(v => names[v.id]);
      for (const name of pair) {
        if (!name) throw Error();
        if (!counts.has(name)) counts.set(name, 0);
      }
      const li = document.createElement('li');
      if (item.pick === 'T') {
        ties++;
        li.textContent = scene.title + ' · Can’t choose';
      } else {
        const writer = pair[item.pick === 'A' ? item.side-1 : 2-item.side];
        counts.set(writer,counts.get(writer)+1);
        li.textContent = scene.title + ' · ' + item.pick + ' · ' + writer;
      }
      list.append(li);
    }
    if (!run.locked) {
      run.locked = true;
      run.text = $('receipt').value;
      save();
      if (state !== run) return;
    }
    $('resume').hidden = $('reveal').hidden = true;
    const title = document.createElement('h2');
    title.textContent = 'Your picks';
    const totals = document.createElement('p');
    totals.textContent = [...counts].map(([name,n]) => name + ' ' + n).join(' · ') + ' · Can’t choose ' + ties;
    summary.replaceChildren(title,totals,list);
    summary.focus();
  } catch {
    summary.textContent = 'Couldn’t open the key. Please try again.';
    $('resume').disabled = false;
    $('reveal').disabled = false;
  }
}

async function init() {
  try {
    const rounds = await load('rounds.json');
    const round = new URLSearchParams(location.search).get('round') || String(rounds[0].id);
    spec = rounds.find(r => String(r.id) === round);
    if (!spec) {
      $('loading').textContent = 'This round isn’t available. Check the link.';
      return;
    }
    scenes = (await load(spec.data)).scenes;
    storageKey = 'scene-quiz:' + spec.id;
    $('round').textContent = 'Round ' + spec.id + '  ·  ' + scenes.length + ' scenes';
    const words = scenes.flatMap(s => s.versions).reduce((sum,v) => sum + v.text.split(/\s+/).length, 0);
    $('length').textContent = 'Allow about ' + Math.max(5, Math.round(words/1100)*5) + ' minutes for all of them.';
    $('loading').hidden = true;
    welcome(readSaved());
  } catch {
    $('loading').hidden = false;
    $('loading').textContent = 'Couldn’t load the scenes. Please reload the page.';
  }
}
init();

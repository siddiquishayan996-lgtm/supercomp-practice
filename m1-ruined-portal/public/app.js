const list = document.getElementById('jobs');
const form = document.getElementById('new-job');
const errorBox = document.getElementById('error');

// Build list items with textContent so job titles can never inject HTML.
function renderJob(j) {
  const li = document.createElement('li');
  li.className = j.done ? 'done' : '';
  li.textContent = `${j.title} (${j.district}) - ${j.reward} cr `;
  if (!j.done) {
    const btn = document.createElement('button');
    btn.textContent = 'Done';
    btn.dataset.id = j.id;
    li.append(btn);
  }
  return li;
}

async function refresh() {
  const data = await (await fetch('/api/jobs?size=50')).json();
  list.replaceChildren(...data.items.map(renderJob));
  const s = await (await fetch('/api/stats')).json();
  document.getElementById('stats').textContent = `${s.open} open, ${s.done} done, ${s.totalReward} cr on offer`;
}

list.addEventListener('click', async (e) => {
  if (!e.target.dataset.id) return;
  await fetch(`/api/jobs/${e.target.dataset.id}/complete`, { method: 'POST' });
  refresh();
});

form.addEventListener('submit', async (e) => {
  e.preventDefault();
  const body = Object.fromEntries(new FormData(form));
  const res = await fetch('/api/jobs', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  if (!res.ok) {
    errorBox.textContent = (await res.json()).error;
    return;
  }
  errorBox.textContent = '';
  form.reset();
  refresh();
});

refresh().catch((err) => (errorBox.textContent = `Could not load jobs: ${err.message}`));

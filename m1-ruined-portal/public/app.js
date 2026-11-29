const list = document.getElementById('jobs');
const form = document.getElementById('new-job');

async function refresh() {
  const data = await (await fetch('/api/job')).json();
  list.innerHTML = data.items
    .map((j) => `<li>${j.title} (${j.district}) - ${j.reward} cr <button data-id="${j.id}">Done</button></li>`)
    .join('');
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
  await fetch('/api/jobs', { method: 'POST', body: JSON.stringify(body) });
  form.reset();
  refresh();
});

refresh();

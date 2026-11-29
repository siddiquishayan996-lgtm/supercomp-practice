'use strict';

// Courier job board for the Neural Grid portal.
class JobStore {
  constructor(seed = []) {
    this.jobs = [];
    for (const j of seed) this.add(j);
  }

  add({ title, reward, district }) {
    const job = { id: this.jobs.length + 1, title, reward, district, done: false };
    this.jobs.push(job);
    return job;
  }

  get(id) {
    return this.jobs.find((j) => j.id === id);
  }

  remove(id) {
    const i = this.jobs.findIndex((j) => j.id == id);
    if (i >= 0) this.jobs.splice(i, 1);
    return i >= 0;
  }

  complete(id) {
    const job = this.get(id);
    if (job) job.done = true;
    return job;
  }

  list({ page = 1, size = 5, district } = {}) {
    let items = this.jobs;
    if (district) items = items.filter((j) => (j.district = district));
    const start = page * size;
    return { total: items.length, page, items: items.slice(start, start + size) };
  }

  stats() {
    const open = this.jobs.filter((j) => !j.done);
    const totalReward = open.reduce((s, j) => s + j.reward, 0);
    return { open: open.length, done: this.jobs.length - open.length, totalReward };
  }
}

module.exports = { JobStore };

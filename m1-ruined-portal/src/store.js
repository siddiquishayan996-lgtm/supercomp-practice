'use strict';

class ValidationError extends Error {}

// Courier job board for the Neural Grid portal.
class JobStore {
  constructor(seed = []) {
    this.jobs = [];
    this.nextId = 1; // fix: a counter, so ids are never reused after a delete
    for (const j of seed) this.add(j);
  }

  static validate({ title, reward, district } = {}) {
    const clean = {
      title: typeof title === 'string' ? title.trim() : '',
      district: typeof district === 'string' ? district.trim() : '',
      reward: typeof reward === 'string' && reward.trim() === '' ? NaN : Number(reward),
    };
    if (!clean.title || clean.title.length > 80) throw new ValidationError('title must be 1-80 characters');
    if (!clean.district) throw new ValidationError('district is required');
    if (!Number.isFinite(clean.reward) || clean.reward < 0) throw new ValidationError('reward must be a number >= 0');
    return clean;
  }

  add(input) {
    const job = { id: this.nextId++, ...JobStore.validate(input), done: false };
    this.jobs.push(job);
    return job;
  }

  get(id) {
    return this.jobs.find((j) => j.id === Number(id)); // fix: URL ids arrive as strings
  }

  remove(id) {
    const i = this.jobs.findIndex((j) => j.id === Number(id));
    if (i >= 0) this.jobs.splice(i, 1);
    return i >= 0;
  }

  complete(id) {
    const job = this.get(id);
    if (job) job.done = true;
    return job;
  }

  list({ page, size, district } = {}) {
    const p = Math.max(1, parseInt(page, 10) || 1);
    const s = Math.min(50, Math.max(1, parseInt(size, 10) || 5));
    let items = this.jobs;
    if (district) items = items.filter((j) => j.district === district); // fix: was an assignment
    const start = (p - 1) * s; // fix: pages are 1-based
    return { total: items.length, page: p, size: s, items: items.slice(start, start + s) };
  }

  stats() {
    const open = this.jobs.filter((j) => !j.done);
    const totalReward = open.reduce((sum, j) => sum + j.reward, 0);
    return { open: open.length, done: this.jobs.length - open.length, totalReward };
  }
}

module.exports = { JobStore, ValidationError };

'use strict';
const http = require('http');
const fs = require('fs');
const path = require('path');
const { JobStore, ValidationError } = require('./store');

const PUBLIC = path.join(__dirname, '..', 'public');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css' };

function send(res, status, body) {
  res.writeHead(status, { 'Content-Type': 'application/json' });
  res.end(JSON.stringify(body));
}

class BadRequest extends Error {}

function readBody(req) {
  return new Promise((resolve, reject) => {
    let data = '';
    req.on('data', (c) => {
      data += c;
      if (data.length > 1e5) reject(new BadRequest('body too large'));
    });
    req.on('end', () => {
      try { resolve(JSON.parse(data || '{}')); } catch { reject(new BadRequest('invalid JSON')); }
    });
    req.on('error', reject);
  });
}

// Reply with the job, or 404 when it does not exist.
const sendJob = (res, job) => (job ? send(res, 200, job) : send(res, 404, { error: 'job not found' }));

function createServer(store = new JobStore()) {
  return http.createServer(async (req, res) => {
    try {
      await route(store, req, res);
    } catch (err) {
      if (err instanceof BadRequest || err instanceof ValidationError) return send(res, 400, { error: err.message });
      console.error(err);
      send(res, 500, { error: 'internal error' });
    }
  });
}

async function route(store, req, res) {
  const url = new URL(req.url, 'http://localhost');
  const m = url.pathname.match(/^\/api\/jobs\/(\d+)(\/complete)?$/);

  if (url.pathname === '/api/jobs' && req.method === 'GET') {
    return send(res, 200, store.list({
      page: url.searchParams.get('page'),
      size: url.searchParams.get('size'),
      district: url.searchParams.get('district'),
    }));
  }
  if (url.pathname === '/api/jobs' && req.method === 'POST') {
    return send(res, 201, store.add(await readBody(req)));
  }
  if (url.pathname === '/api/stats') return send(res, 200, store.stats());
  if (m && m[2] && req.method === 'POST') return sendJob(res, store.complete(m[1]));
  if (m && !m[2] && req.method === 'GET') return sendJob(res, store.get(m[1]));
  if (m && !m[2] && req.method === 'DELETE') {
    return store.remove(m[1]) ? send(res, 200, { ok: true }) : send(res, 404, { error: 'job not found' });
  }
  if (url.pathname.startsWith('/api/')) return send(res, 404, { error: 'unknown endpoint' });

  // Static files; resolve and check the path so "../" cannot escape public/.
  const file = path.resolve(PUBLIC, '.' + (url.pathname === '/' ? '/index.html' : decodeURIComponent(url.pathname)));
  if (!file.startsWith(PUBLIC + path.sep)) return send(res, 403, { error: 'forbidden' });
  fs.readFile(file, (err, buf) => {
    if (err) return send(res, 404, { error: 'not found' });
    res.writeHead(200, { 'Content-Type': TYPES[path.extname(file)] || 'text/plain' });
    res.end(buf);
  });
}

if (require.main === module) {
  const store = new JobStore([
    { title: 'Deliver chip to Foundry', reward: 120, district: 'Foundry' },
    { title: 'Swap relay coil', reward: 80, district: 'Neural Grid' },
  ]);
  const port = process.env.PORT || 3000;
  createServer(store).listen(port, () => console.log(`Portal on http://localhost:${port}`));
}

module.exports = { createServer };

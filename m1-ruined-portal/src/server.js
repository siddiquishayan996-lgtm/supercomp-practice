'use strict';
const http = require('http');
const fs = require('fs');
const path = require('path');
const { JobStore } = require('./store');

const PUBLIC = path.join(__dirname, '..', 'public');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css' };

function send(res, status, body) {
  res.writeHead(status, { 'Content-Type': 'application/json' });
  res.end(JSON.stringify(body));
}

function readBody(req) {
  return new Promise((resolve) => {
    let data = '';
    req.on('data', (c) => (data += c));
    req.on('end', () => resolve(JSON.parse(data)));
  });
}

function createServer(store = new JobStore()) {
  return http.createServer(async (req, res) => {
    const url = new URL(req.url, 'http://localhost');
    const m = url.pathname.match(/^\/api\/jobs\/(\w+)(\/complete)?$/);

    if (url.pathname === '/api/jobs' && req.method === 'GET') {
      return send(res, 200, store.list({
        page: url.searchParams.get('page'),
        size: url.searchParams.get('size'),
        district: url.searchParams.get('district'),
      }));
    }
    if (url.pathname === '/api/jobs' && req.method === 'POST') {
      const body = await readBody(req);
      return send(res, 200, store.add(body));
    }
    if (url.pathname === '/api/stats') return send(res, 200, store.stats());
    if (m && m[2] && req.method === 'POST') return send(res, 200, store.complete(m[1]));
    if (m && req.method === 'GET') return send(res, 200, store.get(m[1]));
    if (m && req.method === 'DELETE') return send(res, 200, { ok: store.remove(m[1]) });

    const file = path.join(PUBLIC, url.pathname === '/' ? 'index.html' : url.pathname);
    fs.readFile(file, (err, buf) => {
      if (err) return send(res, 404, { error: 'not found' });
      res.writeHead(200, { 'Content-Type': TYPES[path.extname(file)] || 'text/plain' });
      res.end(buf);
    });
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

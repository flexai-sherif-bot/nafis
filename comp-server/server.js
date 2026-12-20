'use strict';
/* سيرفر المسابقة الصفية — خدمة مستقلة صغيرة (خطة Render المجانية) */
const http = require('http');
const fs = require('fs');
const path = require('path');
const comp = require('./competition');

const PORT = process.env.PORT || 3000;
const PUBLIC = path.join(__dirname, 'public');
const TYPES = {
  '.html': 'text/html; charset=utf-8', '.js': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8', '.json': 'application/json; charset=utf-8',
  '.png': 'image/png', '.svg': 'image/svg+xml', '.ico': 'image/x-icon'
};

const server = http.createServer(async function (req, res) {
  const url = new URL(req.url, 'http://localhost');
  if (req.method === 'OPTIONS') {
    res.writeHead(204, {
      'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'Content-Type',
      'Access-Control-Allow-Methods': 'GET,POST,OPTIONS'
    });
    return res.end();
  }
  if (url.pathname.startsWith('/api/comp')) {
    try { return await comp.handleCompetition(req, res, url); }
    catch (e) {
      console.error('comp error', e);
      if (!res.headersSent) { res.writeHead(500, { 'Content-Type': 'application/json; charset=utf-8', 'Access-Control-Allow-Origin': '*' }); res.end(JSON.stringify({ error: 'خطأ في السيرفر' })); }
      return;
    }
  }
  if (url.pathname === '/health') {
    res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' });
    return res.end(JSON.stringify({ ok: true }));
  }
  let file = decodeURIComponent(url.pathname);
  if (file === '/' || file === '') file = '/comp/index.html';
  if (file === '/comp' || file === '/comp/') file = '/comp/index.html';
  const resolved = path.join(PUBLIC, path.normalize(file).replace(/^([/\\])+/, ''));
  if (!resolved.startsWith(PUBLIC)) { res.writeHead(403); return res.end('forbidden'); }
  fs.readFile(resolved, function (err, data) {
    if (err) { res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' }); return res.end('not found'); }
    res.writeHead(200, { 'Content-Type': TYPES[path.extname(resolved).toLowerCase()] || 'application/octet-stream', 'Cache-Control': 'no-cache' });
    res.end(data);
  });
});

server.listen(PORT, function () { console.log('class competition on ' + PORT); });

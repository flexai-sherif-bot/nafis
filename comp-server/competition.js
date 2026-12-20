/* ===== المسابقة الصفية — جلسات لحظية بكود قصير =====
   لا قاعدة بيانات: الجلسات في الذاكرة وتنتهي بعد ساعتين من آخر نشاط.
   النقل لحظي عبر Server-Sent Events (SSE) — بدون أي مكتبات إضافية. */
'use strict';

const SESSIONS = new Map();
const TTL = 2 * 60 * 60 * 1000;
const CODE_CHARS = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ';

function send(res, code, obj) {
  const body = JSON.stringify(obj);
  res.writeHead(code, {
    'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store',
    'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'Content-Type', 'Access-Control-Allow-Methods': 'GET,POST,OPTIONS'
  });
  res.end(body);
}

function readBody(req) {
  return new Promise(function (resolve) {
    let data = '';
    req.on('data', function (c) { data += c; if (data.length > 2e6) req.destroy(); });
    req.on('end', function () { try { resolve(JSON.parse(data || '{}')); } catch (e) { resolve({}); } });
    req.on('error', function () { resolve({}); });
  });
}

function newCode() {
  let code;
  do {
    code = '';
    for (let i = 0; i < 5; i++) code += CODE_CHARS[Math.floor(Math.random() * CODE_CHARS.length)];
  } while (SESSIONS.has(code));
  return code;
}

function clean() {
  const t = Date.now();
  SESSIONS.forEach(function (s, k) { if (t - s.touched > TTL) SESSIONS.delete(k); });
}

function pub(s) {
  const players = Object.keys(s.players).map(function (id) {
    const p = s.players[id];
    return { id: id, name: p.name, pts: p.pts, answered: p.answered, lastMs: p.lastMs };
  }).sort(function (a, b) { return b.pts - a.pts || a.name.localeCompare(b.name, 'ar'); });
  return {
    code: s.code, title: s.title, status: s.status, qi: s.qi, total: s.questions.length,
    question: s.status === 'live' && s.questions[s.qi] ? {
      q: s.questions[s.qi].q,
      options: s.questions[s.qi].options
    } : null,
    players: players, updatedAt: Date.now()
  };
}

function broadcast(s) {
  const payload = 'data: ' + JSON.stringify(pub(s)) + '\n\n';
  s.listeners.forEach(function (res) {
    try { res.write(payload); } catch (e) { s.listeners.delete(res); }
  });
}

async function handleCompetition(req, res, url) {
  clean();
  const route = url.pathname.replace(/^\/api\/comp/, '');
  const method = req.method;

  if (route === '/create' && method === 'POST') {
    const body = await readBody(req);
    const list = Array.isArray(body.questions) ? body.questions.slice(0, 200) : [];
    if (!list.length) return send(res, 400, { error: 'لا توجد أسئلة' });
    const questions = list.map(function (q) {
      const correct = String(q.correct || '');
      const wrong = (Array.isArray(q.wrong) ? q.wrong : []).map(String).slice(0, 4);
      const options = [correct].concat(wrong).filter(function (v, i, a) { return v && a.indexOf(v) === i; });
      for (let i = options.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); const t = options[i]; options[i] = options[j]; options[j] = t; }
      return { q: String(q.q || ''), correct: correct, options: options, why: String(q.why || '') };
    });
    const code = newCode();
    const s = {
      code: code, title: String(body.title || 'مسابقة صفية').slice(0, 120),
      hostKey: Math.random().toString(36).slice(2) + Math.random().toString(36).slice(2),
      questions: questions, qi: 0, status: 'waiting', players: {}, listeners: new Set(),
      createdAt: Date.now(), touched: Date.now()
    };
    SESSIONS.set(code, s);
    return send(res, 200, { code: code, hostKey: s.hostKey, total: questions.length });
  }

  const code = String(url.searchParams.get('code') || '').toUpperCase();
  const s = SESSIONS.get(code);

  if (route === '/join' && method === 'POST') {
    const body = await readBody(req);
    if (!s) return send(res, 404, { error: 'الكود غير صحيح أو الجلسة انتهت' });
    const name = String(body.name || '').trim().slice(0, 30);
    if (name.length < 2) return send(res, 400, { error: 'اكتب اسمك' });
    const dup = Object.values(s.players).some(function (p) { return p.name === name; });
    if (dup) return send(res, 409, { error: 'الاسم موجود، اكتب اسمًا آخر' });
    const pid = 'p' + Math.random().toString(36).slice(2, 9);
    s.players[pid] = { name: name, pts: 0, answered: {}, lastMs: 0 };
    s.touched = Date.now();
    broadcast(s);
    return send(res, 200, { pid: pid, code: code, title: s.title });
  }

  if (route === '/answer' && method === 'POST') {
    const body = await readBody(req);
    if (!s) return send(res, 404, { error: 'الجلسة انتهت' });
    const p = s.players[String(body.pid || '')];
    if (!p) return send(res, 403, { error: 'لست في هذه الجلسة' });
    if (s.status !== 'live') return send(res, 409, { error: 'السؤال لم يبدأ بعد' });
    const qi = s.qi;
    if (p.answered[qi]) return send(res, 409, { error: 'أجبت بالفعل' });
    const choice = String(body.choice || '');
    const q = s.questions[qi];
    const ok = choice === q.correct;
    const ms = Math.max(0, Number(body.ms) || 0);
    let pts = 0;
    if (ok) { pts = 10 + (ms > 0 && ms < 8000 ? Math.max(0, Math.round((8000 - ms) / 800)) : 0); p.pts += pts; }
    p.answered[qi] = { choice: choice, ok: ok, pts: pts };
    s.touched = Date.now();
    broadcast(s);
    return send(res, 200, { ok: ok, pts: pts, correct: q.correct, why: q.why });
  }

  if (route === '/state' && method === 'GET') {
    if (!s) return send(res, 404, { error: 'الجلسة غير موجودة' });
    return send(res, 200, pub(s));
  }

  if (route === '/stream' && method === 'GET') {
    if (!s) return send(res, 404, { error: 'الجلسة غير موجودة' });
    res.writeHead(200, {
      'Access-Control-Allow-Origin': '*',
      'Content-Type': 'text/event-stream; charset=utf-8',
      'Cache-Control': 'no-store', Connection: 'keep-alive', 'X-Accel-Buffering': 'no'
    });
    res.write('retry: 3000\n\n');
    res.write('data: ' + JSON.stringify(pub(s)) + '\n\n');
    s.listeners.add(res);
    const ping = setInterval(function () { try { res.write(': ping\n\n'); } catch (e) {} }, 20000);
    req.on('close', function () { clearInterval(ping); s.listeners.delete(res); });
    return;
  }

  if (route === '/control' && method === 'POST') {
    const body = await readBody(req);
    if (!s) return send(res, 404, { error: 'الجلسة غير موجودة' });
    if (String(body.hostKey || '') !== s.hostKey) return send(res, 403, { error: 'مفتاح المعلم غير صحيح' });
    const action = String(body.action || '');
    if (action === 'start') { s.status = 'live'; s.qi = 0; }
    else if (action === 'next') { if (s.qi < s.questions.length - 1) s.qi++; else s.status = 'done'; }
    else if (action === 'prev') { if (s.qi > 0) s.qi--; }
    else if (action === 'end') s.status = 'done';
    else if (action === 'reveal') s.revealed = true;
    else return send(res, 400, { error: 'أمر غير معروف' });
    s.touched = Date.now();
    broadcast(s);
    return send(res, 200, pub(s));
  }

  return send(res, 404, { error: 'مسار غير معروف' });
}

module.exports = { handleCompetition: handleCompetition };

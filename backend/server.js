/*
 * CashFlow Bridge — minimal viable backend (prototype)
 * Zero dependencies: Node 18+ built-in http module, JSON file storage.
 *
 *   node backend/server.js        → http://localhost:8080
 *
 * Serves the built app with data-backend="on" and exposes:
 *   GET  /api/health
 *   GET  /api/catalogue                    fictional offer catalogue (versioned)
 *   POST /api/evaluate                     body: {asOf, profile, need, invoices, flows} → engine output
 *   GET  /api/referrals                    stored referrals
 *   POST /api/referrals                    store a referral + consent record created by the client
 *   POST /api/referrals/:ref/withdraw      record consent withdrawal
 *   GET  /api/audit  |  POST /api/audit    append-only audit log
 *
 * Not production code: no authentication, encryption at rest or rate limiting.
 * See artefacts/09_Limitations_Log.md.
 */
'use strict';
const http = require('http');
const fs = require('fs');
const path = require('path');
const E = require('../src/engine');
const D = require('../src/data');

const PORT = +process.env.PORT || 8080;
const DATA_DIR = path.join(__dirname, 'data');
const DB = path.join(DATA_DIR, 'db.json');
fs.mkdirSync(DATA_DIR, { recursive: true });
const load = () => { try { return JSON.parse(fs.readFileSync(DB, 'utf8')); } catch (e) { return { referrals: [], audit: [] }; } };
const save = (db) => fs.writeFileSync(DB, JSON.stringify(db, null, 2));

function send(res, code, body, type) {
  res.writeHead(code, { 'Content-Type': type || 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
  res.end(typeof body === 'string' ? body : JSON.stringify(body));
}
function readBody(req) {
  return new Promise((ok, fail) => {
    let b = '';
    req.on('data', (c) => { b += c; if (b.length > 1e6) { fail(new Error('Body too large')); req.destroy(); } });
    req.on('end', () => { try { ok(b ? JSON.parse(b) : {}); } catch (e) { fail(new Error('Invalid JSON')); } });
  });
}

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, 'http://localhost');
  const p = url.pathname;
  try {
    if (req.method === 'GET' && (p === '/' || p === '/index.html')) {
      const f = path.join(__dirname, '..', 'dist', 'index.html');
      if (!fs.existsSync(f)) return send(res, 500, 'Run "node build.js" first.', 'text/plain');
      return send(res, 200, fs.readFileSync(f, 'utf8').replace('data-backend="off"', 'data-backend="on"'), 'text/html; charset=utf-8');
    }
    if (p === '/api/health') return send(res, 200, { ok: true, ruleVersion: E.RULE_VERSION, catalogue: D.catalogue.version });
    if (p === '/api/catalogue') return send(res, 200, D.catalogue);
    if (p === '/api/evaluate' && req.method === 'POST') {
      const st = await readBody(req);
      if (!st.asOf || !st.profile || !st.need) return send(res, 400, { error: 'asOf, profile and need are required' });
      st.invoices = st.invoices || []; st.flows = st.flows || [];
      return send(res, 200, E.evaluate(st, D.catalogue));
    }
    if (p === '/api/referrals' && req.method === 'GET') return send(res, 200, load().referrals);
    if (p === '/api/referrals' && req.method === 'POST') {
      const ref = await readBody(req);
      if (!ref.ref || !ref.consent || !Array.isArray(ref.shared)) return send(res, 400, { error: 'Referral must include ref, consent and shared fields' });
      const db = load();
      db.referrals.push({ ...ref, receivedAt: new Date().toISOString() });
      db.audit.push({ at: new Date().toISOString(), event: 'server_referral_stored', detail: ref.ref });
      save(db);
      return send(res, 201, { stored: ref.ref });
    }
    const m = /^\/api\/referrals\/([^/]+)\/withdraw$/.exec(p);
    if (m && req.method === 'POST') {
      const db = load();
      const i = db.referrals.findIndex((x) => x.ref === decodeURIComponent(m[1]));
      if (i < 0) return send(res, 404, { error: 'Unknown referral' });
      db.referrals[i] = E.withdrawConsent(db.referrals[i]);
      db.audit.push({ at: new Date().toISOString(), event: 'server_consent_withdrawn', detail: db.referrals[i].ref });
      save(db);
      return send(res, 200, db.referrals[i]);
    }
    if (p === '/api/audit' && req.method === 'GET') return send(res, 200, load().audit);
    if (p === '/api/audit' && req.method === 'POST') {
      const a = await readBody(req);
      const db = load(); db.audit.push({ ...a, receivedAt: new Date().toISOString() }); save(db);
      return send(res, 201, { ok: true });
    }
    send(res, 404, { error: 'Not found' });
  } catch (e) {
    send(res, 400, { error: e.message });
  }
});

server.listen(PORT, () => console.log('CashFlow Bridge prototype on http://localhost:' + PORT + '  (' + E.RULE_VERSION + ')'));

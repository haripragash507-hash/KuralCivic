'use strict';
// KuralCivic API + static host for the built React app. Boots with zero configuration (no keys required).
try { require('dotenv').config(); } catch { /* dotenv optional */ }
const express = require('express');
const cors = require('cors');
const fs = require('fs');
const path = require('path');

const { extractGrievance, refineWithAI, isSpecificLocation } = require('./lib/grievance');
const { matchSchemes } = require('./lib/schemes');
const store = require('./lib/store');

const PORT = parseInt(process.env.PORT, 10) || 3000;
const SEVERITIES = ['High', 'Medium', 'Low'];
const keyStatus = (k) => (process.env[k] && process.env[k].trim() ? 'configured' : 'key not set');

store.seedIfEmpty(extractGrievance);

const app = express();
app.use(cors());
app.use(express.json({ limit: '200kb' }));

const wrap = (fn) => (req, res) => Promise.resolve(fn(req, res)).catch((err) => {
  res.status(err.status || 500).json({ error: err.message || 'Something went wrong' });
});

app.get('/api/health', (req, res) => {
  res.json({
    status: 'ok', app: 'KuralCivic', time: new Date().toISOString(),
    ai: {
      openai: keyStatus('OPENAI_API_KEY'), gemini: keyStatus('GEMINI_API_KEY'),
      note: 'Local deterministic extraction, scheme matching and ticketing always work without any key.',
    },
  });
});

app.post('/api/grievances/extract', wrap(async (req, res) => {
  const base = extractGrievance(req.body.text, req.body.location);
  res.json(await refineWithAI(base));
}));

app.get('/api/grievances', (req, res) => {
  const items = store.list({ status: req.query.status, q: req.query.q, category: req.query.category });
  const all = store.list();
  res.json({
    tickets: items,
    counts: { All: all.length, Open: all.filter((t) => t.status === 'Open').length, 'In Progress': all.filter((t) => t.status === 'In Progress').length, Resolved: all.filter((t) => t.status === 'Resolved').length },
    categories: [...new Set(all.map((t) => t.category))],
  });
});

app.post('/api/grievances', wrap((req, res) => {
  const b = req.body || {};
  const required = ['category', 'department', 'severity', 'location', 'summaryEn', 'formalLetterEn'];
  const missing = required.filter((k) => !String(b[k] || '').trim());
  if (missing.length) return res.status(400).json({ error: `Missing fields: ${missing.join(', ')}` });
  if (!SEVERITIES.includes(b.severity)) return res.status(400).json({ error: 'severity must be High, Medium or Low' });
  if (!isSpecificLocation(b.location)) return res.status(400).json({ error: 'Please give a specific ward or landmark before submitting.', needsLocation: true });
  res.status(201).json(store.create(b));
}));

app.patch('/api/grievances/:id/status', wrap((req, res) => {
  const { status } = req.body || {};
  if (!store.STATUSES.includes(status)) return res.status(400).json({ error: `status must be one of ${store.STATUSES.join(', ')}` });
  const t = store.updateStatus(req.params.id, status);
  if (!t) return res.status(404).json({ error: 'Ticket not found' });
  res.json(t);
}));

app.post('/api/schemes/match', wrap((req, res) => res.json(matchSchemes(req.body.text))));

// ---- Serve the built React bundle (production / Docker) ----
const dist = path.join(__dirname, '..', 'client', 'dist');
if (fs.existsSync(path.join(dist, 'index.html'))) {
  app.use(express.static(dist));
  app.get(/^\/(?!api\/).*/, (req, res) => res.sendFile(path.join(dist, 'index.html')));
} else {
  app.get('/', (req, res) => res.type('text').send('KuralCivic API running. Build the client (cd client && npm run build) or run it with Vite on :5173.'));
}

app.use('/api', (req, res) => res.status(404).json({ error: 'Not found' }));
app.listen(PORT, () => console.log(`KuralCivic listening on http://localhost:${PORT}`));

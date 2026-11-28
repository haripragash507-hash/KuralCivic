'use strict';
// Tiny JSON-file backed ticket store (no database needed to boot). Falls back to memory if the disk is read-only.
const fs = require('fs');
const path = require('path');

const FILE = process.env.DATA_FILE || path.join(__dirname, '..', 'data', 'grievances.json');
const STATUSES = ['Open', 'In Progress', 'Resolved'];
let tickets = [];
let seq = 1000;

function load() {
  try { tickets = JSON.parse(fs.readFileSync(FILE, 'utf8')); } catch { tickets = []; }
  for (const t of tickets) seq = Math.max(seq, parseInt(String(t.id).split('-')[2], 10) || seq);
}
function save() {
  try { fs.mkdirSync(path.dirname(FILE), { recursive: true }); fs.writeFileSync(FILE, JSON.stringify(tickets, null, 2)); } catch { /* memory-only */ }
}

function create(data) {
  seq += 1;
  const now = new Date().toISOString();
  const ticket = {
    id: `KC-2026-${String(seq).padStart(4, '0')}`,
    status: 'Open', createdAt: now, updatedAt: now,
    transcript: data.transcript || '', category: data.category, categoryTa: data.categoryTa || '',
    department: data.department, departmentTa: data.departmentTa || '', severity: data.severity, location: data.location,
    summaryEn: data.summaryEn, summaryTa: data.summaryTa || '', formalLetterEn: data.formalLetterEn, formalLetterTa: data.formalLetterTa || '',
  };
  tickets.unshift(ticket);
  save();
  return ticket;
}

function list({ status, q, category } = {}) {
  const needle = String(q || '').trim().toLowerCase();
  return tickets.filter((t) => {
    if (status && status !== 'All' && t.status !== status) return false;
    if (category && category !== 'All' && t.category !== category) return false;
    if (!needle) return true;
    return [t.id, t.summaryEn, t.location, t.category, t.department, t.transcript].join(' ').toLowerCase().includes(needle);
  });
}

function updateStatus(id, status) {
  const t = tickets.find((x) => x.id === id);
  if (!t) return null;
  t.status = status; t.updatedAt = new Date().toISOString();
  save();
  return t;
}

// Seed a few realistic tickets so the Municipal Triage Board is never empty on first launch.
function seedIfEmpty(extract) {
  if (tickets.length) return;
  const seeds = [
    ['Garbage has not been collected for a week near Periyar Bus Stand in Ward 12.', 'Resolved'],
    ['எங்கள் தெருவில் தெருவிளக்கு எரியவில்லை. வார்டு 9, காந்தி நகர்.', 'In Progress'],
    ['Open manhole near Gandhi Market, Ward 4. Very dangerous for children.', 'Open'],
  ];
  for (const [text, status] of seeds) { const t = create(extract(text)); updateStatus(t.id, status); }
}

load();
module.exports = { create, list, updateStatus, seedIfEmpty, STATUSES };

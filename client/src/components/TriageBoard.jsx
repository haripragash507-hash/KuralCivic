import { useCallback, useEffect, useState } from 'react';
import { api } from '../api';

const STATUSES = ['All', 'Open', 'In Progress', 'Resolved'];
const EDITABLE = ['Open', 'In Progress', 'Resolved'];

// Municipal Triage Board: filter, search, update status, and inspect bilingual formal letters.
export default function TriageBoard({ refreshKey }) {
  const [status, setStatus] = useState('All');
  const [q, setQ] = useState('');
  const [category, setCategory] = useState('All');
  const [data, setData] = useState({ tickets: [], counts: {}, categories: [] });
  const [err, setErr] = useState('');
  const [open, setOpen] = useState(null);
  const [letter, setLetter] = useState('en');

  const load = useCallback(() => {
    api.listTickets({ status, q, category }).then(setData).catch((e) => setErr(e.message));
  }, [status, q, category]);
  useEffect(() => { load(); }, [load, refreshKey]);

  async function changeStatus(id, next) {
    try { await api.setStatus(id, next); load(); } catch (e) { setErr(e.message); }
  }

  return (
    <section>
      <div className="tabs small wrapx">
        {STATUSES.map((s) => (
          <button key={s} className={status === s ? 'on' : ''} onClick={() => setStatus(s)}>{s} ({data.counts[s] ?? 0})</button>
        ))}
      </div>
      <div className="row wrap filters">
        <input className="grow" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search ticket ID, ward, issue…" />
        <select value={category} onChange={(e) => setCategory(e.target.value)} aria-label="Category filter">
          <option value="All">All categories</option>
          {data.categories.map((c) => <option key={c}>{c}</option>)}
        </select>
      </div>
      {err && <p className="note error">{err}</p>}
      {!data.tickets.length && <p className="card muted">No tickets match these filters.</p>}

      {data.tickets.map((t) => (
        <article key={t.id} className="card ticket">
          <div className="row wrap between">
            <strong className="ticket-id">{t.id}</strong>
            <span className={`badge sev-${t.severity}`}>{t.severity}</span>
          </div>
          <div className="row wrap">
            <span className="badge cat">{t.category}</span>
            <span className="muted">📍 {t.location}</span>
          </div>
          <p>{t.summaryEn}</p>
          <p className="muted small">{t.department} · {new Date(t.createdAt).toLocaleString('en-IN')}</p>
          <div className="row wrap">
            <label className="inline">Status
              <select value={t.status} onChange={(e) => changeStatus(t.id, e.target.value)} className={`st-${t.status.replace(' ', '')}`}>
                {EDITABLE.map((s) => <option key={s}>{s}</option>)}
              </select>
            </label>
            <button className="secondary" onClick={() => setOpen(open === t.id ? null : t.id)}>{open === t.id ? 'Hide letter' : 'View letter'}</button>
          </div>
          {open === t.id && (
            <div>
              <div className="tabs small">
                <button className={letter === 'en' ? 'on' : ''} onClick={() => setLetter('en')}>English</button>
                <button className={letter === 'ta' ? 'on' : ''} onClick={() => setLetter('ta')}>தமிழ்</button>
              </div>
              <pre className="letter">{letter === 'en' ? t.formalLetterEn : t.formalLetterTa}</pre>
              <button className="link" onClick={() => navigator.clipboard?.writeText(letter === 'en' ? t.formalLetterEn : t.formalLetterTa)}>Copy letter</button>
            </div>
          )}
        </article>
      ))}
    </section>
  );
}

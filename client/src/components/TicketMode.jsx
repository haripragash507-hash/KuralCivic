import { useState } from 'react';
import { api } from '../api';
import { speak } from '../hooks/useSpeech';

// Mode 1: turn a spoken complaint into a structured ticket, ask for a missing location, then submit.
export default function TicketMode({ transcript, onSubmitted }) {
  const [draft, setDraft] = useState(null);
  const [loc, setLoc] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const [done, setDone] = useState(null);
  const [voiceNote, setVoiceNote] = useState('');
  const [letter, setLetter] = useState('en');

  async function analyze(location) {
    setBusy(true); setErr(''); setDone(null);
    try { const d = await api.extract(transcript, location); setDraft(d); setLoc(d.location || ''); }
    catch (e) { setErr(e.message); } finally { setBusy(false); }
  }

  async function submit() {
    setBusy(true); setErr('');
    try {
      let d = draft;
      if (loc.trim() !== draft.location) d = await api.extract(transcript, loc.trim()); // regenerate letters with the new location
      if (d.needsLocation) { setDraft(d); setLoc(''); throw new Error('Please enter a specific ward or landmark.'); }
      const ticket = await api.createTicket(d);
      setDone(ticket); setDraft(null); onSubmitted();
    } catch (e) { setErr(e.message); } finally { setBusy(false); }
  }

  function read(lang) {
    const ok = lang === 'ta-IN' ? speak(draft.summaryTa, 'ta-IN') : speak(draft.summaryEn, 'en-IN');
    setVoiceNote(ok ? '' : 'No matching voice installed on this device — using the default voice.');
  }

  return (
    <section>
      <button className="primary big" disabled={busy || !transcript.trim()} onClick={() => analyze(undefined)}>
        {busy && !draft ? 'Analysing…' : 'Analyse my issue / புகாரைப் பகுப்பாய்வு செய்'}
      </button>
      {err && <p className="note error" role="alert">{err}</p>}

      {done && (
        <div className="card success">
          <h3>✅ Ticket submitted</h3>
          <p className="ticket-id">{done.id}</p>
          <p>{done.summaryEn}</p>
          <p className="muted">It is now visible on the Municipal Triage Board.</p>
        </div>
      )}

      {draft && (
        <div className="card draft">
          <div className="row wrap">
            <span className="badge cat">{draft.category}</span>
            <span className={`badge sev-${draft.severity}`}>{draft.severity} severity</span>
            {draft.engine === 'openai' && <span className="badge ai">AI polished</span>}
          </div>
          <p className="dept">🏛 {draft.department}<br /><span className="muted">{draft.departmentTa}</span></p>

          <label className={`field ${draft.needsLocation && !loc.trim() ? 'need' : ''}`}>
            📍 Ward / landmark (required)
            <input value={loc} onChange={(e) => setLoc(e.target.value)} placeholder="e.g. Ward 12, Anna Nagar bus stop" />
          </label>
          {draft.needsLocation && !loc.trim() && (
            <p className="note warn">{draft.locationPromptEn}<br />{draft.locationPromptTa}</p>
          )}

          <h4>Summary</h4>
          <p>{draft.summaryEn}</p>
          <p lang="ta">{draft.summaryTa}</p>
          <div className="row wrap">
            <button className="secondary" onClick={() => read('en-IN')}>🔊 Read (English)</button>
            <button className="secondary" onClick={() => read('ta-IN')}>🔊 படி (தமிழ்)</button>
          </div>
          {voiceNote && <p className="note">{voiceNote}</p>}

          <details>
            <summary>View formal complaint letter</summary>
            <div className="tabs small">
              <button className={letter === 'en' ? 'on' : ''} onClick={() => setLetter('en')}>English</button>
              <button className={letter === 'ta' ? 'on' : ''} onClick={() => setLetter('ta')}>தமிழ்</button>
            </div>
            <pre className="letter">{letter === 'en' ? draft.formalLetterEn : draft.formalLetterTa}</pre>
          </details>

          <button className="primary big" disabled={busy || loc.trim().length < 3} onClick={submit}>
            {busy ? 'Submitting…' : 'Confirm & Submit / உறுதிசெய்து சமர்ப்பி'}
          </button>
        </div>
      )}
    </section>
  );
}

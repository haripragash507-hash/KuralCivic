import { useState } from 'react';
import { api } from '../api';
import { speak } from '../hooks/useSpeech';

// Mode 2: match spoken household context against the built-in welfare scheme dataset.
export default function SchemeMode({ transcript, onAppend }) {
  const [res, setRes] = useState(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const [answer, setAnswer] = useState('');
  const [voiceNote, setVoiceNote] = useState('');

  async function run(text) {
    setBusy(true); setErr('');
    try { setRes(await api.matchSchemes(text)); } catch (e) { setErr(e.message); } finally { setBusy(false); }
  }
  function addAnswer() {
    const text = `${transcript}. ${answer}`;
    onAppend(text); setAnswer(''); run(text);
  }
  function read(lang) {
    const ok = lang === 'ta-IN' ? speak(res.summaryTa, 'ta-IN') : speak(res.summaryEn, 'en-IN');
    setVoiceNote(ok ? '' : 'No matching voice installed on this device — using the default voice.');
  }

  return (
    <section>
      <button className="primary big" disabled={busy || !transcript.trim()} onClick={() => run(transcript)}>
        {busy ? 'Matching…' : 'Check schemes / திட்டங்களைச் சரிபார்'}
      </button>
      {err && <p className="note error" role="alert">{err}</p>}

      {res && (
        <>
          <div className="card">
            <p>{res.summaryEn}</p>
            <p lang="ta">{res.summaryTa}</p>
            <div className="row wrap">
              <button className="secondary" onClick={() => read('en-IN')}>🔊 Read (English)</button>
              <button className="secondary" onClick={() => read('ta-IN')}>🔊 படி (தமிழ்)</button>
            </div>
            {voiceNote && <p className="note">{voiceNote}</p>}
            <p className="note warn">⚠ {res.disclaimerEn}<br />{res.disclaimerTa}</p>
          </div>

          {res.followUp && (
            <div className="card follow">
              <h4>One more detail would help</h4>
              <p>{res.followUp.en}<br /><span lang="ta">{res.followUp.ta}</span></p>
              <div className="row">
                <input className="grow" value={answer} onChange={(e) => setAnswer(e.target.value)} placeholder="Type your answer / பதிலை எழுதுங்கள்" />
                <button className="primary" disabled={!answer.trim() || busy} onClick={addAnswer}>Re-check</button>
              </div>
            </div>
          )}

          {res.schemes.map((s) => (
            <article key={s.id} className="card scheme">
              <div className="row wrap">
                <span className="badge cat">{s.category}</span>
                <span className={`badge ${s.fit === 'Strong fit' ? 'sev-Low' : 'sev-Medium'}`}>{s.fit} · {s.fitTa}</span>
              </div>
              <h3>{s.nameEn}</h3>
              <p className="muted" lang="ta">{s.nameTa}</p>
              <p>{s.benefitEn}</p>
              <p lang="ta">{s.benefitTa}</p>
              <p className="why">{s.whyEn} · <span lang="ta">{s.whyTa}</span></p>
              <h4>Documents checklist / ஆவணங்கள்</h4>
              <ul className="checklist">
                {s.documents.map((d) => (
                  <li key={d.en}><label><input type="checkbox" /> {d.en} <span className="muted" lang="ta">· {d.ta}</span></label></li>
                ))}
              </ul>
              <a className="link" href={s.verifyAt} target="_blank" rel="noreferrer">Verify on official portal ↗</a>
            </article>
          ))}
        </>
      )}
    </section>
  );
}

import { useSpeechRecognition } from '../hooks/useSpeech';

const LANGS = [['ta-IN', 'தமிழ் (Tamil)'], ['en-IN', 'English / Tanglish'], ['hi-IN', 'हिंदी (Hindi)']];

// Mic button + live interim transcript + editable textarea (so users can fix misheard words or dictate via Wispr Flow).
export default function VoiceInput({ value, onChange, lang, setLang }) {
  const append = (t) => onChange((value ? value + ' ' : '') + t);
  const { supported, listening, interim, error, start, stop } = useSpeechRecognition({ lang, onFinal: append });

  return (
    <section className="card voice">
      <div className="voice-top">
        <button className={`mic ${listening ? 'live' : ''}`} onClick={listening ? stop : start} aria-label={listening ? 'Stop listening' : 'Start speaking'}>
          {listening ? '■' : '🎤'}
        </button>
        <div className="grow">
          <div className="mic-label">{listening ? 'Listening… tap to stop' : 'Tap the mic and speak'}</div>
          <select value={lang} onChange={(e) => setLang(e.target.value)} aria-label="Speech language">
            {LANGS.map(([code, name]) => <option key={code} value={code}>{name}</option>)}
          </select>
        </div>
      </div>
      {listening && <div className="interim" aria-live="polite">{interim || '…'}</div>}
      {!supported && <p className="note warn">Voice capture is not available in this browser — type here or dictate with Wispr Flow.</p>}
      {error && <p className="note warn">{error}</p>}
      <textarea rows={4} value={value} onChange={(e) => onChange(e.target.value)}
        placeholder="Your words appear here — edit freely. / உங்கள் சொற்கள் இங்கே தோன்றும் — திருத்தலாம்." />
      {value && <button className="link" onClick={() => onChange('')}>Clear</button>}
    </section>
  );
}

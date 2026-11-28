import { useEffect, useState } from 'react';
import { api } from './api';
import VoiceInput from './components/VoiceInput';
import SamplePrompts from './components/SamplePrompts';
import TicketMode from './components/TicketMode';
import SchemeMode from './components/SchemeMode';
import TriageBoard from './components/TriageBoard';

const TABS = [
  { id: 'ticket', label: 'Issue Ticket', ta: 'புகார்' },
  { id: 'scheme', label: 'Scheme Match', ta: 'திட்டம்' },
  { id: 'board', label: 'Triage Board', ta: 'பலகை' },
];

export default function App() {
  const [mode, setMode] = useState('ticket');
  const [transcript, setTranscript] = useState('');
  const [lang, setLang] = useState('ta-IN');
  const [health, setHealth] = useState(null);
  const [refreshKey, setRefreshKey] = useState(0);

  useEffect(() => { api.health().then(setHealth).catch(() => setHealth({ status: 'offline' })); }, []);

  const pick = (s) => { setTranscript(s.text); setLang(s.lang); };
  const openAi = health?.ai?.openai;

  return (
    <div className="app">
      <header className="top">
        <div>
          <h1>KuralCivic <span lang="ta">குரல்சிவிக்</span></h1>
          <p>Speak in Tamil, Tanglish, Hindi or English — report issues & find welfare schemes.</p>
        </div>
        <div className="status">
          <span className={`dot ${health?.status === 'ok' ? 'ok' : 'bad'}`} />
          {health?.status === 'ok' ? 'API online' : 'API offline'}
          {openAi && <span className="keybadge" title="Optional AI polish. Local extraction works without any key.">AI: {openAi === 'configured' ? 'key set' : 'key not set'}</span>}
        </div>
      </header>

      <nav className="tabs main" role="tablist">
        {TABS.map((t) => (
          <button key={t.id} role="tab" aria-selected={mode === t.id} className={mode === t.id ? 'on' : ''} onClick={() => setMode(t.id)}>
            {t.label}<small lang="ta">{t.ta}</small>
          </button>
        ))}
      </nav>

      <main>
        {mode !== 'board' && (
          <>
            <VoiceInput value={transcript} onChange={setTranscript} lang={lang} setLang={setLang} />
            <SamplePrompts mode={mode} onPick={pick} />
          </>
        )}
        {mode === 'ticket' && <TicketMode transcript={transcript} onSubmitted={() => setRefreshKey((k) => k + 1)} />}
        {mode === 'scheme' && <SchemeMode transcript={transcript} onAppend={setTranscript} />}
        {mode === 'board' && <TriageBoard refreshKey={refreshKey} />}
      </main>

      <footer>Prototype for the Scaler × Wispr Flow hackathon. Scheme data is indicative — verify with official portals.</footer>
    </div>
  );
}

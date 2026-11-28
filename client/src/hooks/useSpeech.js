import { useCallback, useEffect, useRef, useState } from 'react';

const SR = typeof window !== 'undefined' ? window.SpeechRecognition || window.webkitSpeechRecognition : null;

// Browser SpeechRecognition with live interim results. onFinal receives each finalised phrase.
export function useSpeechRecognition({ lang, onFinal }) {
  const recRef = useRef(null);
  const finalRef = useRef(onFinal);
  finalRef.current = onFinal;
  const [listening, setListening] = useState(false);
  const [interim, setInterim] = useState('');
  const [error, setError] = useState('');

  const stop = useCallback(() => recRef.current?.stop(), []);
  const start = useCallback(() => {
    if (!SR) { setError('Speech recognition is not supported in this browser. Use Chrome/Edge, or type / dictate with Wispr Flow.'); return; }
    setError('');
    const rec = new SR();
    rec.lang = lang; rec.continuous = true; rec.interimResults = true;
    rec.onresult = (e) => {
      let live = '';
      for (let i = e.resultIndex; i < e.results.length; i++) {
        const r = e.results[i];
        if (r.isFinal) finalRef.current(r[0].transcript.trim()); else live += r[0].transcript;
      }
      setInterim(live);
    };
    rec.onerror = (e) => { setError(e.error === 'not-allowed' ? 'Microphone permission denied.' : `Mic error: ${e.error}`); setListening(false); };
    rec.onend = () => { setListening(false); setInterim(''); };
    recRef.current = rec;
    rec.start();
    setListening(true);
  }, [lang]);

  useEffect(() => () => recRef.current?.abort?.(), []);
  return { supported: !!SR, listening, interim, error, start, stop };
}

// Read text aloud. Returns false when the device has no matching voice (it still tries the default voice).
export function speak(text, lang) {
  if (!('speechSynthesis' in window) || !text) return false;
  window.speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(text);
  u.lang = lang; u.rate = 0.95;
  const voice = window.speechSynthesis.getVoices().find((v) => v.lang.toLowerCase().startsWith(lang.slice(0, 2).toLowerCase()));
  if (voice) u.voice = voice;
  window.speechSynthesis.speak(u);
  return !!voice;
}

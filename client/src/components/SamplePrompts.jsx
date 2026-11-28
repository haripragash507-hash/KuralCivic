import { SAMPLES } from '../samples';

export default function SamplePrompts({ mode, onPick }) {
  return (
    <div className="samples">
      <span className="samples-title">Try a sample voice prompt:</span>
      <div className="chips">
        {SAMPLES[mode].map((s) => (
          <button key={s.label} className="chip" onClick={() => onPick(s)}>{s.label}</button>
        ))}
      </div>
    </div>
  );
}

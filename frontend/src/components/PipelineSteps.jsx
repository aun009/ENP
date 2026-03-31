const LABELS = [
  { key: 'grayscale',      n: '1', label: 'Grayscale' },
  { key: 'denoised',       n: '2', label: 'Denoise' },
  { key: 'sharpened',      n: '3', label: 'Sharpen' },
  { key: 'clahe',          n: '4', label: 'CLAHE' },
  { key: 'plate_detected', n: '5', label: 'Detected' },
];

export default function PipelineSteps({ steps }) {
  if (!steps) return null;
  return (
    <div className="panel p-3">
      <p className="text-xs font-bold uppercase tracking-widest mb-2.5" style={{ color: 'var(--text2)' }}>Enhancement Pipeline</p>
      <div className="grid grid-cols-5 gap-2">
        {LABELS.map(({ key, n, label }) => (
          <div key={key} className="flex flex-col gap-1">
            <div className="relative overflow-hidden rounded-lg bg-black" style={{ border: '1px solid var(--border)' }}>
              <img src={`data:image/jpeg;base64,${steps[key]}`} alt={label} className="w-full object-cover aspect-square" />
              <div className="absolute top-1 left-1 w-4 h-4 rounded flex items-center justify-center text-white font-black" style={{ background: 'rgba(0,212,255,0.7)', fontSize: '0.5rem' }}>{n}</div>
            </div>
            <p className="text-center text-xs uppercase tracking-wide" style={{ color: 'var(--text2)', fontSize: '0.6rem' }}>{label}</p>
          </div>
        ))}
      </div>
    </div>
  );
}

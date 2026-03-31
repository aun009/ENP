import { useState } from 'react';

// Confidence badge: green ≥90%, yellow 70–89%, red <70%
function ConfBadge({ label, confidence }) {
  if (confidence == null) return (
    <span className="text-[9px] uppercase tracking-widest px-2 py-1 rounded"
      style={{ background: 'rgba(100,116,139,0.15)', color: '#64748b', border: '1px solid #64748b33' }}>
      N/A
    </span>
  );
  const pct = typeof confidence === 'number' ? confidence : parseFloat(confidence);
  const color = pct >= 90 ? '#00ff88' : pct >= 70 ? '#fbbf24' : '#ff3d5a';
  return (
    <div className="flex flex-col items-center gap-1">
      {label && <span className="text-[8px] uppercase tracking-widest" style={{ color: '#64748b' }}>{label}</span>}
      <span className="font-mono font-black text-xs px-2 py-0.5 rounded"
        style={{ background: `${color}18`, color, border: `1px solid ${color}44` }}>
        {pct.toFixed(1)}%
      </span>
    </div>
  );
}


// Single image panel with numbered label
function Panel({ num, title, imageSrc, imageAlt, children, unavailable }) {
  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-center gap-2 mb-1">
        <span className="w-5 h-5 rounded flex items-center justify-center text-[9px] font-black text-black shrink-0"
          style={{ background: 'var(--cyan)' }}>{num}</span>
        <span className="text-[9px] font-bold uppercase tracking-widest leading-tight" style={{ color: 'var(--text2)' }}>{title}</span>
      </div>
      <div className="relative overflow-hidden rounded-lg bg-black"
        style={{ border: '1px solid var(--border)', aspectRatio: '16/6', minHeight: '70px' }}>
        {unavailable ? (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 px-2 text-center"
            style={{ background: 'rgba(15,23,42,0.95)' }}>
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#64748b" strokeWidth="1.5">
              <circle cx="12" cy="12" r="10" /><path d="m15 9-6 6" /><path d="m9 9 6 6" />
            </svg>
            <p className="text-[8px] uppercase tracking-widest" style={{ color: '#64748b' }}>
              AI Model Not Installed
            </p>
          </div>
        ) : imageSrc ? (
          <img src={imageSrc} alt={imageAlt}
            className="w-full h-full object-contain" />
        ) : (
          <div className="absolute inset-0 flex items-center justify-center">
            <div className="w-5 h-5 rounded-full border-2 border-t-transparent animate-spin"
              style={{ borderColor: 'var(--cyan)', borderTopColor: 'transparent' }} />
          </div>
        )}
      </div>
      {children && <div className="flex justify-center mt-1">{children}</div>}
    </div>
  );
}

// OCR text overlay panel (panel 4)
function OcrOutputPanel({ num, title, imageSrc, ocrText }) {
  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-center gap-2 mb-1">
        <span className="w-5 h-5 rounded flex items-center justify-center text-[9px] font-black text-black shrink-0"
          style={{ background: 'var(--cyan)' }}>{num}</span>
        <span className="text-[9px] font-bold uppercase tracking-widest leading-tight" style={{ color: 'var(--text2)' }}>{title}</span>
      </div>
      <div className="relative overflow-hidden rounded-lg bg-black"
        style={{ border: '1px solid var(--border)', aspectRatio: '16/6', minHeight: '70px' }}>
        {imageSrc && (
          <img src={imageSrc} alt="OCR base" className="w-full h-full object-contain opacity-40" />
        )}
        <div className="absolute inset-0 flex flex-col items-center justify-center gap-1 px-2"
          style={{ background: imageSrc ? 'rgba(6,11,20,0.65)' : 'rgba(6,11,20,0.9)' }}>
          <p className="font-mono font-black text-center text-white leading-tight"
            style={{ textShadow: '0 0 20px rgba(0,212,255,0.8)', fontSize: 'clamp(9px, 2vw, 16px)' }}>
            {ocrText || '—'}
          </p>
          <p className="text-[7px] uppercase tracking-[0.3em]" style={{ color: 'var(--cyan)' }}>
            OCR RESULT
          </p>
        </div>
      </div>
    </div>
  );
}

export default function EnhancementComparison({ result, capturedImage }) {
  const [sliderPos, setSliderPos] = useState(50);

  if (!result) return null;

  const { steps, enhanced_plate, ocr_standard, ocr_enhanced, ocr } = result;
  const hasAI = !!enhanced_plate;

  const inputSrc = capturedImage || null;
  const classicalSrc = steps?.clahe ? `data:image/jpeg;base64,${steps.clahe}` : null;
  const aiSrc = hasAI ? `data:image/jpeg;base64,${enhanced_plate}` : null;
  const ocrBase = aiSrc || classicalSrc;
  const ocrText = ocr?.text || ocr_standard?.text || '';

  return (
    <div className="panel p-4 w-full max-w-4xl mx-auto animate-fade-in"
      style={{ background: '#0a101d', border: '1px solid #1a2d4a' }}>

      {/* Section header */}
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2 flex-wrap">
          <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="var(--cyan)" strokeWidth="2">
            <rect x="2" y="3" width="20" height="14" rx="2" />
            <path d="M8 21h8M12 17v4" />
          </svg>
          <p className="text-[10px] font-bold uppercase tracking-widest text-white">
            Enhancement Comparison
          </p>
          <span className="text-[8px] px-2 py-0.5 rounded uppercase tracking-widest"
            style={{
              background: hasAI ? 'rgba(0,255,136,0.1)' : 'rgba(100,116,139,0.1)',
              color: hasAI ? '#00ff88' : '#64748b',
              border: `1px solid ${hasAI ? 'rgba(0,255,136,0.3)' : '#64748b33'}`
            }}>
            {hasAI ? 'AI Active' : 'Model Not Installed'}
          </span>
        </div>
        <span className="text-[8px] uppercase tracking-widest hidden sm:block" style={{ color: '#64748b' }}>
          Academic Demo Grid
        </span>
      </div>

      {/* 4-Panel Academic Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mb-4">
        <Panel num="1" title="Input (Blurred)" imageSrc={inputSrc} imageAlt="Original input" />

        <Panel num="2" title="Classical Enhancement" imageSrc={classicalSrc} imageAlt="CLAHE output">
          {ocr_standard?.confidence != null && (
            <ConfBadge label="Standard OCR" confidence={ocr_standard.confidence} />
          )}
        </Panel>

        <Panel
          num="3"
          title="AI Deblurring"
          imageSrc={aiSrc}
          imageAlt="AI enhanced"
          unavailable={!hasAI}
        >
          {hasAI && ocr_enhanced?.confidence != null && (
            <ConfBadge label="AI OCR" confidence={ocr_enhanced.confidence} />
          )}
        </Panel>

        <OcrOutputPanel num="4" title="OCR Output" imageSrc={ocrBase} ocrText={ocrText} />
      </div>

      {/* Drag Slider — only when both images are available */}
      {hasAI && classicalSrc && aiSrc && (
        <div className="mt-1">
          {/* Labels */}
          <div className="flex items-center justify-between mb-2 px-1">
            <span className="text-[8px] uppercase tracking-widest" style={{ color: '#64748b' }}>◀ Classical</span>
            <p className="text-[9px] uppercase tracking-widest font-bold" style={{ color: 'var(--text2)' }}>
              Drag to Compare
            </p>
            <span className="text-[8px] uppercase tracking-widest" style={{ color: 'var(--cyan)' }}>AI Enhanced ▶</span>
          </div>

          {/* Slider comparison widget */}
          <div
            className="relative overflow-hidden rounded-lg select-none"
            style={{ border: '1px solid var(--border)', aspectRatio: '21/5', background: '#000', minHeight: '60px' }}
          >
            {/* Background: Classical (CLAHE) */}
            <img src={classicalSrc} alt="Classical before"
              className="absolute inset-0 w-full h-full object-contain"
              draggable={false} />

            {/* Foreground: AI Enhanced — clipped from the left */}
            <img src={aiSrc} alt="AI Enhanced after"
              className="absolute inset-0 w-full h-full object-contain"
              style={{ clipPath: `inset(0 ${100 - sliderPos}% 0 0)` }}
              draggable={false} />

            {/* Divider line with handle */}
            <div
              className="absolute top-0 bottom-0 w-0.5 pointer-events-none"
              style={{
                left: `${sliderPos}%`,
                background: 'var(--cyan)',
                boxShadow: '0 0 8px rgba(0,212,255,0.8)',
                transform: 'translateX(-50%)',
              }}
            >
              <div
                className="absolute top-1/2 left-1/2 w-6 h-6 rounded-full flex items-center justify-center -translate-x-1/2 -translate-y-1/2"
                style={{ background: 'var(--cyan)', boxShadow: '0 0 12px rgba(0,212,255,0.9)' }}
              >
                <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="#000" strokeWidth="3">
                  <path d="M8 3 3 12l5 9M16 3l5 9-5 9" />
                </svg>
              </div>
            </div>

            {/* Invisible range input — provides drag interaction */}
            <input
              id="enhancement-comparison-slider"
              type="range"
              min={0}
              max={100}
              value={sliderPos}
              onChange={e => setSliderPos(Number(e.target.value))}
              className="absolute inset-0 w-full h-full opacity-0"
              style={{ cursor: 'ew-resize' }}
              aria-label="Compare classical vs AI enhanced image"
            />
          </div>

          {/* OCR comparison row */}
          <div className="flex justify-around mt-3 pt-3 border-t" style={{ borderColor: 'var(--border)' }}>
            <div className="flex flex-col items-center gap-1">
              <span className="text-[8px] uppercase tracking-widest" style={{ color: '#64748b' }}>Standard OCR</span>
              <span className="font-mono text-xs font-bold text-white">{ocr_standard?.text || '—'}</span>
              <ConfBadge confidence={ocr_standard?.confidence} />
            </div>
            <div className="w-px self-stretch" style={{ background: 'var(--border)' }} />
            <div className="flex flex-col items-center gap-1">
              <span className="text-[8px] uppercase tracking-widest flex items-center gap-1" style={{ color: 'var(--cyan)' }}>
                AI OCR
                <span className="px-1 rounded text-[7px]"
                  style={{ background: 'rgba(0,212,255,0.1)', border: '1px solid rgba(0,212,255,0.2)' }}>
                  ENHANCED
                </span>
              </span>
              <span className="font-mono text-xs font-bold text-white">{ocr_enhanced?.text || '—'}</span>
              <ConfBadge confidence={ocr_enhanced?.confidence} />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

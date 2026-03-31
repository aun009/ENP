/* Indian Number Plate renderer */
export default function PlateRender({ text, isYellow = true }) {
  const display = text || '── ── ── ────';
  return (
    <div className="relative inline-flex items-center rounded-xl overflow-hidden shadow-2xl" 
         style={{ border: '4px solid #1a1a1a', height: '120px', minWidth: '400px', boxShadow: '0 10px 40px rgba(0,0,0,0.8), inset 0 2px 5px rgba(255,255,255,0.2)' }}>
      
      {/* IND strip */}
      <div className="flex flex-col items-center justify-center text-white h-full" 
           style={{ background: '#1c1c7a', width: '56px', flexShrink: 0 }}>
        <span className="text-white font-black opacity-80" style={{ fontSize: '1.2rem', marginBottom: '4px' }}>IND</span>
        <div style={{ position: 'relative', width: '28px', height: '16px', borderRadius: '2px', overflow: 'hidden' }}>
          <div style={{ height: '33.3%', background: '#FF9933' }} />
          <div style={{ height: '33.4%', background: '#fff', position: 'relative' }}>
            <div style={{ position: 'absolute', top: '50%', left: '50%', transform: 'translate(-50%, -50%)', width: '6px', height: '6px', borderRadius: '50%', border: '1px solid #000080' }} />
          </div>
          <div style={{ height: '33.3%', background: '#138808' }} />
        </div>
      </div>

      {/* Plate number */}
      <div className="relative flex items-center justify-center h-full w-full px-8" 
           style={{ background: isYellow ? '#D8E222' : '#ffffff', color: '#111' }}>
        
        {/* Screw bolts */}
        <div className="absolute top-3 left-4 w-2 h-2 rounded-full border border-black/30" style={{ background: 'rgba(0,0,0,0.1)' }} />
        <div className="absolute bottom-3 left-4 w-2 h-2 rounded-full border border-black/30" style={{ background: 'rgba(0,0,0,0.1)' }} />
        <div className="absolute top-3 right-4 w-2 h-2 rounded-full border border-black/30" style={{ background: 'rgba(0,0,0,0.1)' }} />
        <div className="absolute bottom-3 right-4 w-2 h-2 rounded-full border border-black/30" style={{ background: 'rgba(0,0,0,0.1)' }} />

        <span style={{ fontFamily: '"JetBrains Mono", monospace', fontSize: '4.5rem', fontWeight: 700, letterSpacing: '-0.02em', textShadow: '0 2px 4px rgba(0,0,0,0.15)' }}>
          {display}
        </span>
      </div>
    </div>
  );
}

import { useStore } from '../store/useStore';

function timeAgo(ts) {
  const s = Math.floor((Date.now() - new Date(ts)) / 1000);
  if (s < 60) return `${s}s ago`;
  if (s < 3600) return `${Math.floor(s / 60)}m ago`;
  return `${Math.floor(s / 3600)}h ago`;
}

export default function LeftSidebar() {
  const { history, setScanResult, scanResult } = useStore();

  return (
    <aside className="w-56 shrink-0 flex flex-col border-r overflow-hidden" style={{ background: 'var(--bg2)', borderColor: 'var(--border)' }}>
      {/* Header */}
      <div className="px-4 py-3 border-b" style={{ borderColor: 'var(--border)' }}>
        <div className="flex items-center justify-between mb-3">
          <span className="text-xs font-bold uppercase tracking-widest" style={{ color: 'var(--text2)' }}>Scan History</span>
          {history.length > 0 && (
            <span className="text-xs font-bold px-2 py-0.5 rounded" style={{ background: 'rgba(0,212,255,0.12)', color: 'var(--cyan)', border: '1px solid rgba(0,212,255,0.25)' }}>
              {history.length} total
            </span>
          )}
        </div>
        <input
          className="cyber-input text-xs"
          placeholder="Search plate..."
          style={{ fontSize: '0.7rem' }}
        />
      </div>

      {/* Items */}
      <div className="flex-1 overflow-y-auto py-2">
        {history.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-full gap-2 px-4 text-center">
            <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="var(--border)" strokeWidth="1.5">
              <circle cx="11" cy="11" r="8"/><path d="m21 21-4.35-4.35"/>
            </svg>
            <p className="text-xs uppercase tracking-wider leading-relaxed" style={{ color: 'var(--text2)', fontSize: '0.6rem' }}>
              No scans captured<br />in current session
            </p>
          </div>
        ) : (
          history.map((entry, i) => {
            const flags = entry.db?.flags ?? {};
            const isFlagged = Object.values(flags).some(Boolean) && !flags.not_found;
            const isNotFound = flags.not_found;
            const isActive = scanResult === entry;

            return (
              <button
                key={i}
                onClick={() => setScanResult(entry)}
                className="w-full text-left px-4 py-3 border-b transition-all duration-150"
                style={{
                  borderColor: 'var(--border2)',
                  background: isActive ? 'rgba(0,212,255,0.07)' : 'transparent',
                  borderLeft: isActive ? '2px solid var(--cyan)' : '2px solid transparent',
                }}
              >
                <div className="flex items-center justify-between mb-1">
                  <span className="font-mono text-xs font-bold" style={{ color: isFlagged ? 'var(--red)' : isNotFound ? 'var(--text)' : 'var(--green)' }}>
                    {entry.ocr?.text || '—'}
                  </span>
                  <span className="text-xs" style={{ color: 'var(--text2)', fontSize: '0.6rem' }}>
                    {timeAgo(entry.timestamp)}
                  </span>
                </div>
                <div className="flex items-center gap-1.5">
                  <span className="w-1.5 h-1.5 rounded-full shrink-0" style={{ background: isFlagged ? 'var(--red)' : isNotFound ? 'var(--text2)' : 'var(--green)' }} />
                  <span className="text-xs truncate" style={{ color: 'var(--text2)', fontSize: '0.65rem' }}>
                    {entry.db?.owner?.name ?? (isNotFound ? 'Not registered' : 'Unknown')}
                  </span>
                </div>
              </button>
            );
          })
        )}
      </div>
    </aside>
  );
}

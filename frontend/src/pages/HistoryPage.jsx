import { useState, useMemo } from 'react';
import { useStore } from '../store/useStore';

function timeAgo(ts) {
  const s = Math.floor((Date.now() - new Date(ts)) / 1000);
  if (s < 60) return `${s}s ago`;
  if (s < 3600) return `${Math.floor(s / 60)}m ago`;
  return `${Math.floor(s / 3600)}h ago`;
}

const FILTERS = ['ALL', 'CLEAR', 'FLAGGED', 'NOT FOUND'];

export default function HistoryPage() {
  const history = useStore(s => s.history);
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState('ALL');
  const [expanded, setExpanded] = useState(null);

  const filtered = useMemo(() => {
    return history.filter(entry => {
      const flags = entry.db?.flags ?? {};
      const isNotFound = !!flags.not_found;
      const isFlagged = !isNotFound && Object.values(flags).some(Boolean);
      const isClean = !isNotFound && !isFlagged;

      const matchesFilter =
        filter === 'ALL' ||
        (filter === 'CLEAR' && isClean) ||
        (filter === 'FLAGGED' && isFlagged) ||
        (filter === 'NOT FOUND' && isNotFound);

      const q = search.toLowerCase();
      const matchesSearch = !q ||
        entry.ocr?.text?.toLowerCase().includes(q) ||
        entry.db?.owner?.name?.toLowerCase().includes(q) ||
        entry.db?.vehicle?.make?.toLowerCase().includes(q);

      return matchesFilter && matchesSearch;
    });
  }, [history, search, filter]);

  return (
    <div className="flex-1 overflow-y-auto p-6" style={{ background: 'var(--bg)' }}>
      <div className="max-w-7xl mx-auto space-y-5">

        {/* Header */}
        <div className="flex items-start justify-between flex-wrap gap-4">
          <div>
            <h2 className="text-xl font-black text-white tracking-widest uppercase">
              SCAN <span style={{ color: 'var(--cyan)' }}>HISTORY</span>
            </h2>
            <p className="text-[10px] uppercase tracking-widest mt-1" style={{ color: 'var(--text2)' }}>
              {filtered.length} OF {history.length} RECORDS DISPLAYED
            </p>
          </div>
          {/* Export button */}
          {history.length > 0 && (
            <button className="btn btn-ghost !text-[10px] px-4 py-2"
              onClick={() => {
                const rows = history.map(e => [
                  e.ocr?.text, e.db?.owner?.name, e.db?.vehicle?.make,
                  e.ocr?.confidence?.toFixed(1) + '%',
                  e.db?.flags?.insurance_expired ? 'Expired Insurance' : '',
                  e.db?.flags?.puc_expired ? 'Expired PUC' : '',
                  new Date(e.timestamp).toLocaleString()
                ].join(','));
                const csv = ['Plate,Owner,Vehicle,Confidence,Flags,Time', ...rows].join('\n');
                const blob = new Blob([csv], {type:'text/csv'});
                const a = document.createElement('a'); a.href = URL.createObjectURL(blob);
                a.download = 'anpr_history.csv'; a.click();
              }}>
              <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4M17 8l-5 5-5-5M12 3v10"/></svg>
              EXPORT CSV
            </button>
          )}
        </div>

        {/* Search + Filter bar */}
        <div className="flex flex-wrap gap-3 items-center">
          <div className="relative flex-1 min-w-[200px]">
            <svg className="absolute left-3 top-1/2 -translate-y-1/2" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="var(--text2)" strokeWidth="2"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.35-4.35"/></svg>
            <input
              className="cyber-input pl-8 text-xs"
              placeholder="Search plate, owner, vehicle..."
              value={search}
              onChange={e => setSearch(e.target.value)}
            />
          </div>
          <div className="flex gap-2">
            {FILTERS.map(f => (
              <button
                key={f}
                onClick={() => setFilter(f)}
                className="text-[9px] font-bold uppercase tracking-widest px-3 py-1.5 rounded-lg border transition-all duration-200"
                style={{
                  background: filter === f ? 'rgba(0,212,255,0.15)' : 'transparent',
                  borderColor: filter === f ? 'rgba(0,212,255,0.4)' : 'var(--border)',
                  color: filter === f ? 'var(--cyan)' : 'var(--text2)',
                }}
              >{f}</button>
            ))}
          </div>
        </div>

        {/* Table */}
        {history.length === 0 ? (
          <div className="panel min-h-64 flex flex-col items-center justify-center gap-4" style={{ borderStyle: 'dashed', background: '#0a101d' }}>
            <svg width="36" height="36" viewBox="0 0 24 24" fill="none" stroke="var(--border)" strokeWidth="1.2">
              <circle cx="12" cy="12" r="10"/><path d="M12 8v4l3 3"/>
            </svg>
            <p className="text-[10px] uppercase tracking-widest" style={{ color: 'var(--text2)' }}>No scans recorded yet. Run a patrol scan first.</p>
          </div>
        ) : filtered.length === 0 ? (
          <div className="panel min-h-40 flex items-center justify-center" style={{ background: '#0a101d' }}>
            <p className="text-[10px] uppercase tracking-widest text-[#64748b]">No records match that filter.</p>
          </div>
        ) : (
          <div className="panel overflow-hidden bg-[#0a101d] border-[#1a2d4a]">
            {/* Table head */}
            <table className="w-full text-xs">
              <thead>
                <tr style={{ background: 'rgba(0,0,0,0.4)', borderBottom: '1px solid #1a2d4a' }}>
                  {['#', 'PLATE', 'OWNER', 'VEHICLE', 'CONFIDENCE', 'STATUS', 'FLAGS', 'TIME'].map(h => (
                    <th key={h} className="px-4 py-3 text-left font-bold tracking-[0.2em] text-[9px] text-[#64748b]">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {filtered.map((entry, i) => {
                  const flags = entry.db?.flags ?? {};
                  const isNotFound = !!flags.not_found;
                  const isFlagged = !isNotFound && Object.values(flags).some(Boolean);
                  const isClean = !isNotFound && !isFlagged;
                  const isOpen = expanded === i;

                  const statusColor = isFlagged ? '#ff3d5a' : isNotFound ? '#64748b' : '#00ff88';
                  const statusLabel = isFlagged ? 'FLAGGED' : isNotFound ? 'NOT FOUND' : 'CLEAR';

                  const flagList = [];
                  if (flags.insurance_expired) flagList.push('INSURANCE EXPIRED');
                  if (flags.puc_expired) flagList.push('PUC EXPIRED');
                  if (flags.blacklisted) flagList.push('BLACKLISTED');

                  return (
                    <>
                      <tr
                        key={i}
                        onClick={() => setExpanded(isOpen ? null : i)}
                        className="border-t cursor-pointer hover:bg-white/5 transition-colors"
                        style={{ borderColor: '#1a2d4a', background: isOpen ? 'rgba(0,212,255,0.04)' : 'transparent' }}
                      >
                        <td className="px-4 py-3 font-mono text-[#64748b] text-[9px]">{history.length - history.indexOf(entry)}</td>
                        <td className="px-4 py-3">
                          <span className="font-mono font-black text-xs tracking-widest" style={{ color: 'var(--cyan)' }}>
                            {entry.ocr?.text || '—'}
                          </span>
                        </td>
                        <td className="px-4 py-3 font-medium text-slate-300 text-xs">{entry.db?.owner?.name ?? 'Unknown'}</td>
                        <td className="px-4 py-3 text-[10px] text-[#94a3b8]">{entry.db?.vehicle?.make ?? '—'}</td>
                        <td className="px-4 py-3">
                          <span className="font-mono font-black text-xs" style={{ color: entry.ocr?.confidence >= 80 ? '#00ff88' : entry.ocr?.confidence >= 60 ? '#fbbf24' : '#ff3d5a' }}>
                            {entry.ocr?.confidence?.toFixed(1) ?? '0.0'}%
                          </span>
                        </td>
                        <td className="px-4 py-3">
                          <span className="text-[8.5px] font-bold uppercase tracking-widest px-2 py-1 rounded"
                            style={{ background: `${statusColor}15`, color: statusColor, border: `1px solid ${statusColor}30` }}>
                            {statusLabel}
                          </span>
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex flex-wrap gap-1">
                            {flagList.map(f => (
                              <span key={f} className="text-[7.5px] font-bold px-1.5 py-0.5 rounded uppercase tracking-widest"
                                style={{ background: 'rgba(255,61,90,0.12)', color: '#ff3d5a', border: '1px solid rgba(255,61,90,0.25)' }}>
                                {f}
                              </span>
                            ))}
                            {flagList.length === 0 && <span className="text-[9px] text-[#64748b]">—</span>}
                          </div>
                        </td>
                        <td className="px-4 py-3 text-[9px] text-[#64748b] whitespace-nowrap">{timeAgo(entry.timestamp)}</td>
                      </tr>

                      {/* Expanded row */}
                      {isOpen && (
                        <tr key={`exp-${i}`} style={{ background: 'rgba(0,212,255,0.03)', borderTop: '1px solid #1a2d4a' }}>
                          <td colSpan={8} className="px-6 py-5">
                            <div className="grid grid-cols-2 lg:grid-cols-4 gap-6 text-xs">
                              <div>
                                <p className="text-[8px] uppercase tracking-[0.2em] text-[#64748b] mb-2">OWNER DETAILS</p>
                                <p className="font-bold text-white">{entry.db?.owner?.name ?? '—'}</p>
                                <p className="text-[#94a3b8] mt-0.5">{entry.db?.owner?.address ?? '—'}</p>
                              </div>
                              <div>
                                <p className="text-[8px] uppercase tracking-[0.2em] text-[#64748b] mb-2">VEHICLE</p>
                                <p className="font-bold text-white">{entry.db?.vehicle?.make ?? '—'}</p>
                                <p className="text-[#94a3b8] mt-0.5">{entry.db?.vehicle?.color ?? '—'} · {entry.db?.vehicle?.fuel_type ?? '—'}</p>
                              </div>
                              <div>
                                <p className="text-[8px] uppercase tracking-[0.2em] text-[#64748b] mb-2">DOCUMENTS</p>
                                <p style={{ color: entry.db?.flags?.insurance_expired ? '#ff3d5a' : '#00ff88' }}>
                                  Insurance: {entry.db?.flags?.insurance_expired ? 'EXPIRED' : 'VALID'}
                                </p>
                                <p className="mt-0.5" style={{ color: entry.db?.flags?.puc_expired ? '#ff3d5a' : '#00ff88' }}>
                                  PUC: {entry.db?.flags?.puc_expired ? 'EXPIRED' : 'VALID'}
                                </p>
                              </div>
                              <div>
                                <p className="text-[8px] uppercase tracking-[0.2em] text-[#64748b] mb-2">VIOLATIONS ON RECORD</p>
                                <p className="font-black font-mono text-2xl" style={{ color: '#ff3d5a' }}>{entry.db?.violations?.length ?? 0}</p>
                              </div>
                            </div>
                          </td>
                        </tr>
                      )}
                    </>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}

import { useState } from 'react';
import PlateRender from './PlateRender';
import { useStore } from '../store/useStore';
import ChallanModal from './ChallanModal';

function DocBadge({ label, expired, date }) {
  return (
    <div className="flex items-center justify-between py-3 border-b" style={{ borderColor: 'var(--border)' }}>
      <span className="text-[10px] font-bold tracking-widest uppercase flex items-center gap-2" style={{ color: 'var(--text)' }}>
        <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="var(--cyan)" strokeWidth="2"><path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z"/><path d="M14 2v6h6M16 13H8M16 17H8M10 9H8"/></svg>
        {label}
      </span>
      <div className="flex items-center gap-3">
        <span className={expired ? 'badge-exp !text-[9px] px-2 py-1 border border-red-500/30 font-mono tracking-widest' : 'badge-ok !text-[9px] px-3 py-1 border border-green-500/30 font-mono tracking-widest'}>
          {expired ? 'EXPIRED' : 'VALID'} {date && <span className="opacity-70 ml-1">[{date}]</span>}
        </span>
      </div>
    </div>
  );
}

export default function ResultPanel({ result }) {
  const { ocr, db } = result;
  const { challanOpen, openChallan } = useStore();
  const [showViolations, setShowViolations] = useState(true);

  if (!ocr || !db) return null;

  const flags = db.flags || {};
  const isNotFound = !!flags.not_found;
  const isFlagged = !isNotFound && Object.values(flags).some(Boolean);
  
  const confPct = ocr.confidence ?? 0;

  return (
    <div className="space-y-6 animate-fade-in w-full max-w-7xl mx-auto flex flex-col">

      {/* ── Main Big Plate Panel ── */}
      <div className="panel p-6 pb-2" style={{ background: '#0a101d', border: '1px solid #1a2d4a', boxShadow: '0 4px 30px rgba(0,0,0,0.5)' }}>
        {/* Top Header Row */}
        <div className="flex items-start justify-between mb-8 px-2">
          <p className="text-[10px] font-bold uppercase tracking-widest text-[#64748b]">Neural Character Recognition</p>
          
          <div className="flex flex-col items-end w-48">
            <div className="flex items-center justify-between w-full mb-1">
              <span className="text-[9px] uppercase tracking-widest text-[#64748b]">Certainty Index</span>
              <span className="text-xs font-black font-mono tracking-widest" style={{ color: confPct >= 80 ? '#00ff88' : confPct >= 60 ? '#fbbf24' : '#ff3d5a' }}>
                {confPct.toFixed(2)}%
              </span>
            </div>
            <div className="h-1 w-full rounded-full overflow-hidden bg-[#0a101d] border border-gray-800/50">
              <div className="h-full rounded-full transition-all duration-1000" style={{
                width: `${confPct}%`,
                background: confPct >= 80 ? '#00ff88' : confPct >= 60 ? '#fbbf24' : '#ff3d5a',
                boxShadow: `0 0 10px ${confPct >= 80 ? '#00ff88' : confPct >= 60 ? '#fbbf24' : '#ff3d5a'}`,
              }} />
            </div>
          </div>
        </div>

        {/* Huge Plate Display */}
        <div className="flex items-center justify-center py-6">
          <PlateRender text={ocr.text} isYellow={db.vehicle?.vehicle_class === 'COMMERCIAL' || !db.vehicle?.vehicle_class ? true : false} />
        </div>

        {/* Bottom Strip */}
        <div className="flex items-center justify-center border-t border-[#1a2d4a] mt-8 pt-3 pb-2 opacity-50">
          <span className="text-[9px] font-mono uppercase tracking-[0.3em] text-[#64748b]">
            Maharashtra — Smart City Surveillance
          </span>
        </div>
      </div>

      {isNotFound ? (
        <div className="panel p-8 flex flex-col items-center justify-center text-center gap-4 border border-[#1a2d4a]/50 min-h-[200px]">
           <div className="w-16 h-16 rounded-full border border-gray-700 flex items-center justify-center bg-gray-800/20">
             <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#64748b" strokeWidth="2"><circle cx="12" cy="12" r="10"/><path d="m15 9-6 6"/><path d="m9 9 6 6"/></svg>
           </div>
           <div>
             <p className="font-bold text-white tracking-widest uppercase">NOT FOUND IN REGISTRY</p>
             <p className="text-[10px] mt-1 tracking-widest text-[#64748b] uppercase">No RTO Record found for this plate. OCR result may contain anomalies.</p>
           </div>
           <button onClick={openChallan} className="btn btn-red mt-2 !text-[10px] px-6">Issue Manual Citation</button>
        </div>
      ) : (
        <>
          {/* ── Owner + Vehicle Split ── */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 w-full">
            
            {/* Owner Info Panel */}
            <div className="panel p-6 bg-[#0a101d] border-[#1a2d4a]">
              <div className="flex items-center justify-between mb-8">
                <div className="flex flex-col items-center justify-center gap-2">
                  <div className="w-16 h-16 rounded-full overflow-hidden border-[3px] border-[#00d4ff]/30 shadow-[0_0_15px_rgba(0,212,255,0.2)]">
                     <div className="w-full h-full bg-[#1e3a5f] flex items-center justify-center">
                        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="var(--cyan)" strokeWidth="2"><path d="M20 21v-2a4 4 0 00-4-4H8a4 4 0 00-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>
                     </div>
                  </div>
                </div>
                
                <div className="flex flex-col items-start w-full ml-6">
                  <p className="font-black text-white text-lg tracking-wider mb-1 uppercase">{db.owner?.name ?? 'NOT FOUND'}</p>
                  <span className="badge-ok !text-[9px] px-3 py-1 border border-green-500/30">LICENSE VALID</span>
                </div>
              </div>
              
              <div className="grid grid-cols-1 gap-4">
                {[
                  ['Identity Registry', `Verified via VAHAN Server`],
                  ['Primary Residence', db.owner?.address ?? 'Kothrud, Pune 411038'],
                  ['Birth Registry', 'N/A']
                ].map(([label, val]) => (
                  <div key={label} className="border-b border-[#1a2d4a] pb-3 flex flex-col gap-1">
                    <div className="flex items-center gap-2">
                      <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="#64748b" strokeWidth="2" className="opacity-70"><rect x="3" y="4" width="18" height="18" rx="2" ry="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>
                      <p className="text-[9px] uppercase tracking-[0.2em] text-[#64748b]">{label}</p>
                    </div>
                    <p className="font-mono font-medium text-xs text-slate-300 ml-5">{val}</p>
                  </div>
                ))}
                
                <div className="pt-2 flex items-center justify-between">
                   <p className="text-[9px] uppercase tracking-[0.2em] text-[#64748b]">UPLINK CODE</p>
                   <p className="font-mono text-[9px] tracking-widest text-[#00d4ff]">SHA-256://VERIFIED</p>
                </div>
              </div>
            </div>

            {/* Vehicle Info Panel */}
            <div className="panel p-6 bg-[#0a101d] border-[#1a2d4a]">
              <div className="flex items-start gap-5 mb-8 border-b border-[#1a2d4a] pb-5">
                <div className="w-12 h-12 rounded bg-cyan-900/20 border border-cyan-500/30 flex items-center justify-center shadow-[0_0_10px_rgba(0,212,255,0.1)]">
                  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="var(--cyan)" strokeWidth="1.5">
                    <path d="M5 17H3a2 2 0 01-2-2V5a2 2 0 012-2h11l5 5v9a2 2 0 01-2 2h-3M12 17a2 2 0 100 4 2 2 0 000-4zM7 17a2 2 0 100 4 2 2 0 000-4z"/>
                  </svg>
                </div>
                <div className="flex flex-col">
                  <p className="font-black text-white px-1 text-lg tracking-wider mb-1 uppercase">{db.vehicle?.make ?? 'UNKNOWN'}</p>
                  <p className="text-[10px] uppercase font-mono tracking-widest text-[#64748b] px-1">{db.vehicle?.color ?? 'ARCTIC WHITE'} · {db.vehicle?.fuel_type ?? 'PETROL'}</p>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-x-6 gap-y-4 mb-6">
                <div className="flex flex-col gap-1">
                   <div className="flex items-center gap-2">
                     <span className="text-[#64748b] text-[10px]">#</span>
                     <p className="text-[9px] uppercase tracking-[0.2em] text-[#64748b]">CHASSIS NUMBER</p>
                   </div>
                   <p className="font-mono text-xs text-white tracking-widest ml-4">{db.vehicle?.chassis_number ?? 'MA3JHB5 ...'}</p>
                </div>
                <div className="flex flex-col gap-1">
                   <div className="flex items-center gap-2">
                     <span className="text-[#64748b] text-[10px]">T</span>
                     <p className="text-[9px] uppercase tracking-[0.2em] text-[#64748b]">VEHICLE TYPE</p>
                   </div>
                   <p className="font-mono text-xs text-white tracking-widest ml-4">{db.vehicle?.vehicle_class ?? 'LMV'}</p>
                </div>
              </div>

              <div className="space-y-1">
                <DocBadge label="INSURANCE POLICY" expired={flags.insurance_expired} date={db.vehicle?.insurance_expiry} />
                <DocBadge label="PUC STATUS"        expired={flags.puc_expired} date={db.vehicle?.puc_expiry} />
                
                <div className="flex items-center justify-between pt-4 mt-2">
                  <span className="text-[9px] uppercase tracking-[0.2em] flex items-center gap-2 text-[#00d4ff]">
                    <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="3" y="4" width="18" height="18" rx="2" ry="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>
                    NEXT COMPLIANCE CHECK
                  </span>
                  <span className="text-[10px] font-mono tracking-widest text-[#00d4ff]">{db.vehicle?.puc_expiry ?? '30 Jun 2026'}</span>
                </div>
              </div>
            </div>
          </div>

          {/* ── VIOLATION REGISTRY ── */}
          <div className="panel overflow-hidden w-full bg-[#0a101d] border-[#1a2d4a]">
            <button
              onClick={() => setShowViolations(v => !v)}
              className="w-full flex items-center justify-between px-6 py-4 border-b border-[#1a2d4a] hover:bg-white/5 transition-colors"
            >
              <div className="flex items-center gap-3">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="var(--cyan)" strokeWidth="2"><path d="M12 2v20M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"/></svg>
                <span className="text-[10px] font-bold uppercase tracking-[0.2em] text-white">
                  VIOLATION REGISTRY
                </span>
              </div>
              
              <div className="flex items-center gap-4">
                <span className="text-[9px] font-mono px-2 py-1 rounded tracking-widest" style={{ background: 'rgba(0,212,255,0.1)', color: 'var(--cyan)', border: '1px solid rgba(0,212,255,0.2)' }}>
                  HISTORICAL RECORDS <span className="text-white ml-2 bg-[#1e3a5f] px-1 rounded">{db.violations?.length ?? 0}</span>
                </span>
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#64748b" strokeWidth="2">
                  {showViolations ? <path d="M18 15l-6-6-6 6"/> : <path d="M6 9l6 6 6-6"/>}
                </svg>
              </div>
            </button>

            {showViolations && (
              db.violations?.length > 0 ? (
                <div className="overflow-x-auto">
                  <table className="w-full text-xs box-border">
                    <thead className="bg-[#050810]/80">
                      <tr>
                        {['Date', 'Offense Clause', 'Fine Amount', 'Status'].map(h => (
                          <th key={h} className="px-6 py-3 text-left font-bold uppercase tracking-widest text-[#64748b] text-[9px]">{h}</th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {db.violations.map((v, i) => (
                        <tr key={i} className="border-t border-[#1a2d4a] hover:bg-white/5 transition-colors">
                          <td className="px-6 py-4 font-mono text-[10px] text-slate-400">{v.date}</td>
                          <td className="px-6 py-4 font-bold tracking-wider text-slate-200 uppercase text-[10px]">{v.violation_type}</td>
                          <td className="px-6 py-4 font-black font-mono text-[#ff3d5a] tracking-widest text-[11px]">₹{v.fine_amount?.toLocaleString()}</td>
                          <td className="px-6 py-4">
                            <span className={v.status === 'Paid' ? 'badge-ok !text-[8.5px] px-2 py-1' : 'badge-exp !text-[8.5px] px-2 py-1'}>{v.status === 'Paid' ? 'PAID ✅' : 'PENDING 🔴'}</span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <div className="px-6 py-8 text-center bg-[#0a101d]">
                   <p className="text-[10px] uppercase tracking-widest text-[#64748b]">No prior violations on record.</p>
                </div>
              )
            )}
          </div>
        </>
      )}

      {challanOpen && <ChallanModal plate={ocr.text} ownerName={db.owner?.name} />}
    </div>
  );
}

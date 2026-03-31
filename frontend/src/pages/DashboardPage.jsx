import { useEffect, useState } from 'react';
import { getStats } from '../services/api';
import { useStore } from '../store/useStore';
import { PieChart, Pie, Cell, Tooltip, ResponsiveContainer } from 'recharts';

function StatCard({ label, value, color, icon, sub }) {
  const [display, setDisplay] = useState(0);

  useEffect(() => {
    const target = parseInt(value) || 0;
    if (target === 0) return;
    let start = 0;
    const step = Math.ceil(target / 30);
    const timer = setInterval(() => {
      start += step;
      if (start >= target) { setDisplay(target); clearInterval(timer); }
      else setDisplay(start);
    }, 40);
    return () => clearInterval(timer);
  }, [value]);

  return (
    <div className="panel p-5 flex flex-col gap-3 relative overflow-hidden group hover:border-opacity-100 transition-all duration-300"
         style={{ border: `1px solid ${color}25`, background: '#0a101d' }}>
      <div className="absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-300"
           style={{ background: `radial-gradient(circle at 50% 0%, ${color}08 0%, transparent 60%)` }} />
      <div className="flex items-start justify-between">
        <span className="text-[9px] font-bold uppercase tracking-[0.2em]" style={{ color: 'var(--text2)' }}>{label}</span>
        <div className="w-8 h-8 rounded-lg flex items-center justify-center" style={{ background: `${color}15`, border: `1px solid ${color}30` }}>
          {icon}
        </div>
      </div>
      <div>
        <p className="text-4xl font-black font-mono" style={{ color }}>{display}</p>
        {sub && <p className="text-[9px] uppercase tracking-widest mt-1" style={{ color: 'var(--text2)' }}>{sub}</p>}
      </div>
    </div>
  );
}

const CustomTooltip = ({ active, payload, label }) => {
  if (active && payload?.length) {
    return (
      <div className="px-4 py-3 rounded-lg border text-xs" style={{ background: '#0f1929', borderColor: '#1a2d4a' }}>
        <p className="font-bold text-white mb-1 uppercase tracking-widest text-[9px]">{label}</p>
        {payload.map((p, i) => (
          <p key={i} style={{ color: p.fill || p.color }} className="font-mono font-bold">
            {p.name}: {p.value}
          </p>
        ))}
      </div>
    );
  }
  return null;
};

export default function DashboardPage() {
  const history = useStore(s => s.history);
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(false);

  async function load() {
    setLoading(true);
    try { const r = await getStats(); if (r.success) setStats(r.stats); } catch {}
    finally { setLoading(false); }
  }
  useEffect(() => { load(); }, []);

  const localClean   = history.filter(h => !Object.values(h.db?.flags ?? {}).some(Boolean)).length;
  const localFlagged = history.length - localClean;

  // Pie data for live session
  const pieData = [
    { name: 'Compliant Vehicles', value: localClean },
    { name: 'Flagged Vehicles', value: localFlagged },
  ].filter(d => d.value > 0);

  return (
    <div className="flex-1 overflow-y-auto p-6" style={{ background: 'var(--bg)' }}>
      <div className="max-w-7xl mx-auto space-y-6">

        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-xl font-black text-white tracking-widest uppercase">
              SESSION <span style={{ color: 'var(--cyan)' }}>DASHBOARD</span>
            </h2>
            <p className="text-[10px] uppercase tracking-widest mt-1" style={{ color: 'var(--text2)' }}>
              REAL-TIME PATROL ANALYTICS — MAHARASHTRA TRAFFIC POLICE
            </p>
          </div>
          <button onClick={load} disabled={loading}
            className="btn btn-ghost !text-[10px] px-4 py-2">
            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className={loading ? 'animate-spin' : ''}>
              <polyline points="23 4 23 10 17 10"/><path d="M20.49 15a9 9 0 1 1-.28-4.69"/>
            </svg>
            REFRESH DATA
          </button>
        </div>

        {/* Core Stat Cards */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <StatCard label="Total Scans" value={stats?.total_scans ?? history.length} color="var(--cyan)" sub="Current Session"
            icon={<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="var(--cyan)" strokeWidth="2"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.35-4.35"/></svg>} />
          <StatCard label="Violations Issued" value={stats?.violations_issued ?? 0} color="var(--red)" sub="Challans generated"
            icon={<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="var(--red)" strokeWidth="2"><rect x="2" y="3" width="20" height="14" rx="2"/><path d="M8 21h8M12 17v4"/></svg>} />
          <StatCard label="Expired Docs Found" value={stats?.expired_docs_found ?? 0} color="var(--yellow)" sub="Insurance / PUC Flags"
            icon={<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="var(--yellow)" strokeWidth="2"><path d="M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z"/><path d="M12 9v4M12 17h.01"/></svg>} />
          <StatCard label="Clean Records" value={stats?.clean_records ?? localClean} color="var(--green)" sub="100% Compliant"
            icon={<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="var(--green)" strokeWidth="2"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg>} />
        </div>

        {/* Live Tracking Visuals */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">

          {/* Session Progress Bar */}
          <div className="panel p-6 bg-[#0a101d] border-[#1a2d4a] flex flex-col justify-center">
            <div className="flex items-center justify-between mb-4">
              <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-[#64748b]">Current Session Compliance Rate</p>
              <span className="text-xl font-black font-mono" style={{ color: 'var(--green)' }}>
                {history.length > 0 ? Math.round((localClean / history.length) * 100) : 0}%
              </span>
            </div>
            
            <div className="h-4 rounded-full overflow-hidden" style={{ background: '#050810', border: '1px solid #1a2d4a' }}>
              <div className="h-full rounded-full transition-all duration-700"
                style={{ width: `${history.length > 0 ? (localClean / history.length) * 100 : 0}%`, background: 'var(--green)', boxShadow: '0 0 10px var(--green)' }} />
            </div>
            
            <div className="flex justify-between mt-4">
              <span className="text-[10px] font-bold uppercase tracking-widest text-[#64748b]">Total Vehicles Scanned: <span className="text-white ml-2 text-sm">{history.length}</span></span>
              <span className="text-[10px] font-bold uppercase tracking-widest text-[#64748b]">Apprehended / Flagged: <span className="text-[#ff3d5a] ml-2 text-sm">{localFlagged}</span></span>
            </div>
          </div>

          {/* Pie Chart — Session breakdown */}
          <div className="panel p-5 bg-[#0a101d] border-[#1a2d4a]">
            <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-[#64748b] mb-2 text-center">Intelligence Breakdown</p>
            {pieData.length > 0 ? (
              <>
                <ResponsiveContainer width="100%" height={160}>
                  <PieChart>
                    <Pie data={pieData} cx="50%" cy="50%" innerRadius={50} outerRadius={70} dataKey="value" strokeWidth={0} paddingAngle={4}>
                      {pieData.map((_, i) => (
                        <Cell key={i} fill={i === 0 ? '#00ff88' : '#ff3d5a'} />
                      ))}
                    </Pie>
                    <Tooltip content={<CustomTooltip />} />
                  </PieChart>
                </ResponsiveContainer>
                <div className="flex justify-center gap-6 mt-1">
                  {pieData.map((d, i) => (
                    <div key={d.name} className="flex items-center gap-2">
                      <div className="w-2 h-2 rounded-full" style={{ background: i === 0 ? '#00ff88' : '#ff3d5a', boxShadow: `0 0 8px ${i===0?'#00ff88':'#ff3d5a'}` }} />
                      <span className="text-[9px] font-bold uppercase tracking-widest text-[#64748b]">{d.name}: <span className="text-white ml-1 text-xs">{d.value}</span></span>
                    </div>
                  ))}
                </div>
              </>
            ) : (
              <div className="h-[160px] flex flex-col items-center justify-center text-center opacity-50">
                <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="#64748b" strokeWidth="1.5" className="mb-2"><circle cx="12" cy="12" r="10"/><path d="M12 8v4l3 3"/></svg>
                <p className="text-[10px] uppercase tracking-widest text-[#64748b]">No session data captured yet.</p>
              </div>
            )}
          </div>

        </div>

      </div>
    </div>
  );
}

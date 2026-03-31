import { useState, useEffect } from 'react';
import { useStore } from '../store/useStore';

const TABS = ['SCANNER', 'DASHBOARD', 'HISTORY'];

function Clock() {
  const [t, setT] = useState(new Date());
  useEffect(() => { const id = setInterval(() => setT(new Date()), 1000); return () => clearInterval(id); }, []);
  return (
    <span className="font-mono text-xs tracking-widest" style={{ color: 'var(--cyan)' }}>
      {t.toLocaleTimeString('en-IN', { hour12: false })}
    </span>
  );
}

export default function Navbar() {
  const { activeTab, setTab, officer, setOfficer } = useStore();

  return (
    <header className="flex items-center justify-between px-5 border-b shrink-0" style={{
      background: 'var(--bg)',
      borderColor: 'var(--border)',
      height: '48px',
    }}>
      {/* Brand */}
      <div className="flex items-center gap-3">
        <div className="flex items-center gap-2">
          <div className="w-6 h-6 rounded flex items-center justify-center" style={{ background: 'var(--cyan)', boxShadow: '0 0 10px rgba(0,212,255,0.5)' }}>
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#000" strokeWidth="2.5">
              <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
            </svg>
          </div>
          <div className="leading-none">
            <span className="text-xs font-black text-white tracking-wider">ANPR</span>
            <span className="text-xs font-black tracking-wider ml-1" style={{ color: 'var(--cyan)' }}>INTELLIGENCE</span>
          </div>
        </div>
        <div className="flex items-center gap-1.5 ml-2 px-2 py-0.5 rounded" style={{ background: 'rgba(0,255,136,0.08)', border: '1px solid rgba(0,255,136,0.2)' }}>
          <span className="w-1.5 h-1.5 rounded-full blink" style={{ background: 'var(--green)' }} />
          <span className="text-xs font-bold uppercase tracking-widest" style={{ color: 'var(--green)', fontSize: '0.6rem' }}>SYSTEM ONLINE</span>
        </div>
      </div>

      {/* Tabs */}
      <nav className="flex items-end h-full gap-1">
        {TABS.map((tab) => (
          <button
            key={tab}
            onClick={() => setTab(tab.toLowerCase())}
            className={`nav-item ${activeTab === tab.toLowerCase() ? 'active' : ''}`}
            style={{ height: '100%', display: 'flex', alignItems: 'center' }}
          >
            {tab}
          </button>
        ))}
      </nav>

      {/* Right: clock + officer */}
      <div className="flex items-center gap-4">
        <div className="flex items-center gap-2 px-3 py-1 rounded" style={{ background: 'rgba(0,212,255,0.06)', border: '1px solid rgba(0,212,255,0.15)' }}>
          <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="var(--cyan)" strokeWidth="2"><circle cx="12" cy="12" r="10"/><path d="M12 6v6l4 2"/></svg>
          <Clock />
        </div>
        <div className="flex items-center gap-2 cursor-pointer" onClick={() => setOfficer(null)} title="End session">
          <div className="w-7 h-7 rounded-full flex items-center justify-center text-xs font-black text-white" style={{ background: 'linear-gradient(135deg,#4f46e5,#7c3aed)' }}>
            {officer?.name?.[0]?.toUpperCase() ?? 'O'}
          </div>
          <div className="hidden sm:block">
            <p className="text-xs font-bold text-white leading-none">{officer?.name ?? 'Officer'}</p>
            <p className="text-xs leading-none mt-0.5" style={{ color: 'var(--text2)', fontSize: '0.6rem' }}>{officer?.badge}</p>
          </div>
        </div>
      </div>
    </header>
  );
}

import { useState } from 'react';
import { useStore } from '../store/useStore';

export default function LoginModal() {
  const setOfficer = useStore((s) => s.setOfficer);
  const [name, setBadge] = useState('');
  const [badge, setName] = useState('');
  const [err, setErr] = useState('');

  function handleSubmit(e) {
    e.preventDefault();
    if (!name.trim() || !badge.trim()) { setErr('All fields required.'); return; }
    setOfficer({ name: name.trim(), badge: badge.trim() });
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center" style={{ background: 'rgba(6,11,20,0.97)', backdropFilter: 'blur(8px)' }}>
      <div className="w-full max-w-sm mx-4 animate-slide-up">
        {/* Header */}
        <div className="text-center mb-8">
          <div className="w-16 h-16 rounded-2xl mx-auto mb-4 flex items-center justify-center" style={{ background: 'rgba(0,212,255,0.12)', border: '1.5px solid rgba(0,212,255,0.35)', boxShadow: '0 0 30px rgba(0,212,255,0.15)' }}>
            <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="var(--cyan)" strokeWidth="1.8">
              <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
            </svg>
          </div>
          <h1 className="text-xl font-black text-white tracking-wide">ANPR INTELLIGENCE</h1>
          <p className="text-xs mt-1 uppercase tracking-widest" style={{ color: 'var(--text2)' }}>Maharashtra Traffic Police · Patrol Auth</p>
        </div>

        {/* Form card */}
        <form onSubmit={handleSubmit} className="panel p-6 space-y-5">
          <div>
            <label className="field-label">Officer Name</label>
            <input className="cyber-input" placeholder="e.g. Ramesh Patil" value={name} onChange={(e) => setBadge(e.target.value)} autoFocus />
          </div>
          <div>
            <label className="field-label">Badge Number</label>
            <input className="cyber-input" placeholder="e.g. MH-P-1234" value={badge} onChange={(e) => setName(e.target.value)} />
          </div>
          {err && <p className="text-xs" style={{ color: 'var(--red)' }}>{err}</p>}
          <button type="submit" className="btn btn-cyan w-full justify-center py-3 text-sm mt-1">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M15 3h4a2 2 0 012 2v14a2 2 0 01-2 2h-4M10 17l5-5-5-5M15 12H3"/></svg>
            INITIATE PATROL SESSION
          </button>
        </form>

        <p className="text-center text-xs mt-4" style={{ color: 'var(--text2)', fontSize: '0.6rem' }}>
          G H RAISONI COLLEGE OF ENGINEERING &amp; MANAGEMENT · B.TECH E&amp;TC 2025–26
        </p>
      </div>
    </div>
  );
}

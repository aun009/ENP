import React from 'react';

const TEAM = [
  { id: 'A-32', name: 'Kiran Sutar', role: 'Algorithm & Model Triage' },
  { id: 'A-34', name: 'Mallinath Mudugule', role: 'Full-Stack Architecture' },
  { id: 'A-46', name: 'Prachi Ghogare', role: 'UI/UX & Frontend' },
  { id: 'B-69', name: 'Trimurti Mudugule', role: 'Backend & Database' }
];

export default function AboutPage() {
  return (
    <div className="flex-1 overflow-y-auto p-6" style={{ background: 'var(--bg)' }}>
      <div className="max-w-5xl mx-auto space-y-8 animate-fade-in mt-4">
        
        {/* Header Block */}
        <div className="flex flex-col items-center justify-center text-center space-y-4 mb-12">
           <div className="w-16 h-16 rounded-2xl bg-[#0a101d] border border-[#00d4ff]/30 flex items-center justify-center shadow-[0_0_30px_rgba(0,212,255,0.15)] mb-2">
             <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="var(--cyan)" strokeWidth="1.5">
               <path d="M12 2L2 7l10 5 10-5-10-5zM2 17l10 5 10-5M2 12l10 5 10-5"/>
             </svg>
           </div>
           <h1 className="text-3xl font-black text-white tracking-widest uppercase">
             Blur Image Enhancement in <br />
             <span style={{ color: 'var(--cyan)' }}>Vehicle Number Plate Recognition</span>
           </h1>
           <p className="text-xs uppercase tracking-[0.3em] font-mono" style={{ color: 'var(--text2)' }}>
             Project Review-1 / Academic Prototype / 2025-2026
           </p>
        </div>

        {/* Institution Info */}
        <div className="panel p-8 bg-[#0a101d] border border-[#1a2d4a] relative overflow-hidden group">
          <div className="absolute top-0 left-0 w-1 h-full" style={{ background: 'var(--cyan)', boxShadow: '0 0 15px var(--cyan)' }} />
          <p className="text-[10px] font-bold uppercase tracking-[0.2em] mb-4 flex items-center gap-2" style={{ color: 'var(--cyan)' }}>
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M12 2L2 7l10 5 10-5-10-5z"/><path d="M2 17l10 5 10-5"/><path d="M2 12l10 5 10-5"/></svg>
            Academic Institution
          </p>
          <h2 className="text-xl font-black text-white tracking-wider uppercase mb-1">
            G H Raisoni College of Engineering and Management, Pune
          </h2>
          <p className="text-sm tracking-widest uppercase font-mono text-[#64748b]">
            Department of Electronics & Telecommunication (B.Tech)
          </p>
        </div>

        {/* The Core Team */}
        <div>
          <p className="text-[10px] font-bold uppercase tracking-[0.2em] mb-6 flex items-center gap-2 justify-center mt-12" style={{ color: '#64748b' }}>
            — The Core Engineering Team —
          </p>
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {TEAM.map((member) => (
              <div key={member.id} className="panel p-6 bg-[#0a101d] border border-[#1a2d4a] flex items-center gap-5 hover:border-[#00d4ff]/50 transition-colors duration-300">
                <div className="w-14 h-14 rounded-lg bg-[#1e3a5f]/30 border border-[#1a2d4a] flex items-center justify-center font-mono font-black text-white shadow-[0_4px_10px_rgba(0,0,0,0.5)]">
                  {member.name.charAt(0)}
                </div>
                <div className="flex flex-col">
                  <span className="text-[9px] font-mono tracking-widest mb-1 px-2 py-0.5 rounded w-max" style={{ background: 'rgba(0,212,255,0.1)', color: 'var(--cyan)' }}>
                    ROLL: {member.id}
                  </span>
                  <p className="font-bold text-lg text-white tracking-wider uppercase">{member.name}</p>
                  <p className="text-[10px] uppercase tracking-widest text-[#64748b] font-mono mt-0.5">{member.role}</p>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="pt-12 pb-6 flex items-center justify-center opacity-40">
           <p className="text-[8px] tracking-[0.3em] font-mono uppercase text-[#64748b]">
             Built for Advanced Agentic UI Evaluation / System Ready
           </p>
        </div>

      </div>
    </div>
  );
}

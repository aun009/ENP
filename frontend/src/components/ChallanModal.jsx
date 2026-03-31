import { useState } from 'react';
import { issueChallan } from '../services/api';
import { useStore } from '../store/useStore';

const VIOLATIONS = [
  { label: 'No Helmet (Sec 129)',          value: 'No Helmet',            fine: 1000 },
  { label: 'Expired Insurance (Sec 146)',  value: 'Expired Insurance',    fine: 2000 },
  { label: 'Expired PUC (Sec 190)',        value: 'Expired PUC',          fine: 10000 },
  { label: 'Signal Jumping (Sec 119)',     value: 'Signal Jumping',       fine: 5000 },
  { label: 'Over Speeding (Sec 112)',      value: 'Over Speeding',        fine: 2000 },
  { label: 'No Seatbelt (Sec 138)',        value: 'No Seatbelt',          fine: 1000 },
  { label: 'Dangerous Driving (Sec 184)', value: 'Dangerous Driving',    fine: 5000 },
  { label: 'Blacklisted Vehicle',          value: 'Blacklisted Vehicle Use', fine: 10000 },
];

export default function ChallanModal({ plate, ownerName }) {
  const { closeChallan, officer } = useStore();
  const [violation, setViolation] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [challanId, setChallanId] = useState(null);

  const selected = VIOLATIONS.find(v => v.value === violation);
  const fine = selected?.fine ?? 0;

  async function handleSubmit(e) {
    e.preventDefault();
    if (!violation) return;
    setSubmitting(true);
    try {
      const res = await issueChallan({ plate, violation_type: violation, fine_amount: fine, officer_badge: officer?.badge ?? 'MANUAL' });
      if (res.success) setChallanId(res.challan_id);
    } catch (err) { console.error(err); }
    finally { setSubmitting(false); }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-4" style={{ background: 'rgba(6,11,20,0.92)', backdropFilter: 'blur(8px)' }}>
      <div className="w-full max-w-md animate-slide-up panel" style={{ border: '1px solid rgba(255,61,90,0.3)', boxShadow: '0 0 40px rgba(255,61,90,0.1)' }}>

        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b" style={{ borderColor: 'var(--border)' }}>
          <div className="flex items-center gap-2">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="var(--red)" strokeWidth="2"><path d="M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0zM12 9v4M12 17h.01"/></svg>
            <span className="text-sm font-black uppercase tracking-widest text-white">E-Challan Panel</span>
          </div>
          <button onClick={closeChallan} className="btn btn-ghost px-2 py-1">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M18 6L6 18M6 6l12 12"/></svg>
          </button>
        </div>

        {challanId ? (
          <div className="p-8 text-center space-y-4">
            <div className="w-16 h-16 rounded-full mx-auto flex items-center justify-center" style={{ background: 'rgba(0,255,136,0.1)', border: '2px solid rgba(0,255,136,0.4)' }}>
              <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="var(--green)" strokeWidth="2.5"><path d="M20 6L9 17l-5-5"/></svg>
            </div>
            <div>
              <p className="font-black text-white text-lg">CHALLAN ISSUED</p>
              <p className="text-xs mt-1" style={{ color: 'var(--text2)' }}>Reference ID</p>
              <p className="font-mono font-bold mt-1" style={{ color: 'var(--cyan)' }}>{challanId}</p>
            </div>
            <button onClick={closeChallan} className="btn btn-green mx-auto">CLOSE PANEL</button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="p-5 space-y-4">
            {/* Target */}
            <div>
              <label className="field-label">Target Vehicle</label>
              <div className="flex items-center gap-3 p-3 rounded-lg" style={{ background: 'var(--bg)', border: '1px solid var(--border)' }}>
                <span className="font-mono font-black text-lg" style={{ color: 'var(--yellow)' }}>{plate}</span>
                {ownerName && <span className="text-xs" style={{ color: 'var(--text2)' }}>· {ownerName}</span>}
              </div>
            </div>

            {/* Violation */}
            <div>
              <label className="field-label">Violation (MV Act)</label>
              <select className="cyber-input" value={violation} onChange={e => setViolation(e.target.value)} required>
                <option value="">Select violation type…</option>
                {VIOLATIONS.map(v => <option key={v.value} value={v.value}>{v.label}</option>)}
              </select>
            </div>

            {/* Fine */}
            {fine > 0 && (
              <div className="flex items-center justify-between px-4 py-3 rounded-lg" style={{ background: 'rgba(255,61,90,0.08)', border: '1px solid rgba(255,61,90,0.25)' }}>
                <span className="text-xs font-bold uppercase tracking-widest" style={{ color: 'var(--text2)' }}>Statutory Fine</span>
                <span className="text-2xl font-black font-mono" style={{ color: 'var(--red)' }}>₹{fine.toLocaleString()}</span>
              </div>
            )}

            {/* Actions */}
            <div className="flex gap-3 pt-1">
              <button type="button" onClick={closeChallan} className="btn btn-ghost flex-1 justify-center">CANCEL</button>
              <button type="submit" disabled={!violation || submitting} className="btn btn-red flex-1 justify-center">
                {submitting ? 'ISSUING…' : 'CONFIRM & ISSUE'}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}

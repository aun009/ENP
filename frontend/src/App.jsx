import { useEffect, useState } from 'react';
import { useStore } from './store/useStore';
import LoginModal from './components/LoginModal';
import ChallanModal from './components/ChallanModal';
import LeftSidebar from './components/LeftSidebar';
import ScannerPage from './pages/ScannerPage';
import HistoryPage from './pages/HistoryPage';
import DashboardPage from './pages/DashboardPage';
import AboutPage from './pages/AboutPage';
import './App.css';

const PAGES = {
  scanner:   ScannerPage,
  history:   HistoryPage,
  dashboard: DashboardPage,
  about:     AboutPage,
};

// Clock component
function Clock() {
  const [t, setT] = useState(new Date());
  useEffect(() => { const id = setInterval(() => setT(new Date()), 1000); return () => clearInterval(id); }, []);
  return (
    <span className="font-mono text-xs tracking-widest" style={{ color: 'var(--cyan)' }}>
      {t.toLocaleTimeString('en-IN', { hour12: false })}
    </span>
  );
}

const NAV_ITEMS = [
  {
    id: 'scanner',
    label: 'SCANNER',
    icon: (
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
        <circle cx="11" cy="11" r="8"/><path d="m21 21-4.35-4.35"/>
      </svg>
    ),
  },
  {
    id: 'dashboard',
    label: 'DASHBOARD',
    icon: (
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
        <rect x="3" y="3" width="7" height="7"/><rect x="14" y="3" width="7" height="7"/>
        <rect x="14" y="14" width="7" height="7"/><rect x="3" y="14" width="7" height="7"/>
      </svg>
    ),
  },
  {
    id: 'history',
    label: 'HISTORY',
    icon: (
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
        <path d="M3 9l9-7 9 7v11a2 2 0 01-2 2H5a2 2 0 01-2-2z"/><polyline points="9 22 9 12 15 12 15 22"/>
      </svg>
    ),
  },
  {
    id: 'about',
    label: 'ABOUT',
    icon: (
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
        <circle cx="12" cy="12" r="10"/><line x1="12" y1="16" x2="12" y2="12"/><line x1="12" y1="8" x2="12.01" y2="8"/>
      </svg>
    ),
  },
];

export default function App() {
  const officer     = useStore(s => s.officer);
  const activeTab   = useStore(s => s.activeTab);
  const setTab      = useStore(s => s.setTab);
  const challanOpen = useStore(s => s.challanOpen);
  const scanResult  = useStore(s => s.scanResult);

  const Page = PAGES[activeTab] ?? ScannerPage;

  return (
    <div style={{ height: '100vh', display: 'flex', flexDirection: 'column', overflow: 'hidden', background: 'var(--bg)' }}>
      {/* Login gate */}
      {!officer && <LoginModal />}
      {challanOpen && <ChallanModal plate={scanResult?.plate} ownerName={scanResult?.owner?.name} />}

      {/* Top navbar — brand + clock + officer */}
      <header className="flex items-center justify-between px-5 shrink-0 border-b" style={{ background: 'var(--bg)', borderColor: 'var(--border)', height: '48px', zIndex: 10 }}>
        {/* Brand */}
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2">
            <div className="w-6 h-6 rounded flex items-center justify-center" style={{ background: 'var(--cyan)', boxShadow: '0 0 12px rgba(0,212,255,0.6)' }}>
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

        {/* Right: nav tabs + clock + officer */}
        <div className="flex items-center gap-6">
          {/* Horizontal tabs in top bar */}
          <nav className="flex items-end h-[48px] gap-1">
            {NAV_ITEMS.map((item) => (
              <button
                key={item.id}
                onClick={() => setTab(item.id)}
                className={`nav-item ${activeTab === item.id ? 'active' : ''}`}
                style={{ height: '100%', display: 'flex', alignItems: 'center' }}
              >
                {item.label}
              </button>
            ))}
          </nav>
          {/* Clock */}
          <div className="flex items-center gap-2 px-3 py-1 rounded" style={{ background: 'rgba(0,212,255,0.06)', border: '1px solid rgba(0,212,255,0.15)' }}>
            <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="var(--cyan)" strokeWidth="2"><circle cx="12" cy="12" r="10"/><path d="M12 6v6l4 2"/></svg>
            <Clock />
          </div>
          {/* Officer */}
          <div className="flex items-center gap-2">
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

      {/* Body: left scan history sidebar + main content */}
      <div style={{ flex: 1, display: 'flex', overflow: 'hidden' }}>
        {/* Left sidebar always visible on scanner tab */}
        {activeTab === 'scanner' && <LeftSidebar />}

        {/* Main content */}
        <main style={{ flex: 1, overflow: 'hidden', display: 'flex', flexDirection: 'column' }}>
          <Page />
        </main>
      </div>
    </div>
  );
}

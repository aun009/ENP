import { useStore } from '../store/useStore';
import { Scan, History, BarChart3, Shield, LogOut } from 'lucide-react';

const TABS = [
  { id: 'scanner',   icon: Scan,     label: 'Live Scanner' },
  { id: 'history',   icon: History,  label: 'History' },
  { id: 'dashboard', icon: BarChart3, label: 'Dashboard' },
];

export default function Sidebar() {
  const { activeTab, setTab, officer, setOfficer } = useStore();

  return (
    <aside className="w-64 shrink-0 h-screen sticky top-0 flex flex-col bg-gray-900 border-r border-gray-800">
      {/* Brand */}
      <div className="p-6 border-b border-gray-800">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-brand-600 flex items-center justify-center shadow-md shadow-brand-600/30">
            <Shield className="w-5 h-5 text-white" />
          </div>
          <div>
            <p className="text-sm font-bold text-white leading-none">MH Traffic</p>
            <p className="text-xs text-gray-500 mt-0.5">ANPR System</p>
          </div>
        </div>
      </div>

      {/* Nav */}
      <nav className="flex-1 p-4 space-y-1">
        {TABS.map(({ id, icon: Icon, label }) => (
          <button
            key={id}
            onClick={() => setTab(id)}
            className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium transition-all duration-150 ${
              activeTab === id
                ? 'bg-brand-600 text-white shadow-md shadow-brand-600/30'
                : 'text-gray-400 hover:text-gray-100 hover:bg-gray-800'
            }`}
          >
            <Icon className="w-4 h-4 shrink-0" />
            {label}
          </button>
        ))}
      </nav>

      {/* Officer info */}
      <div className="p-4 border-t border-gray-800">
        <div className="flex items-center gap-3 px-2 py-1 mb-3">
          <div className="w-8 h-8 rounded-full bg-brand-700 flex items-center justify-center text-sm font-bold text-white">
            {officer?.name?.[0]?.toUpperCase()}
          </div>
          <div className="min-w-0">
            <p className="text-sm font-semibold text-white truncate">{officer?.name}</p>
            <p className="text-xs text-gray-500 truncate">{officer?.badge}</p>
          </div>
        </div>
        <button
          onClick={() => setOfficer(null)}
          className="w-full flex items-center gap-2 text-xs text-gray-500 hover:text-red-400 transition-colors px-2 py-1"
        >
          <LogOut className="w-3.5 h-3.5" /> End Session
        </button>
      </div>
    </aside>
  );
}

import { create } from 'zustand';
import { persist } from 'zustand/middleware';

export const useStore = create(
  persist(
    (set) => ({
      officer: null,
      setOfficer: (officer) => set({ officer }),

      activeTab: 'scanner',
      setTab: (tab) => set({ activeTab: tab }),

      scanResult: null,
      setScanResult: (r) => set({ scanResult: r }),
      clearScan: () => set({ scanResult: null }),

      history: [],
      addHistory: (entry) => set((s) => ({ history: [entry, ...s.history] })),

      challanOpen: false,
      openChallan: () => set({ challanOpen: true }),
      closeChallan: () => set({ challanOpen: false }),
    }),
    {
      name: 'anpr-session', // name in localStorage
      partialize: (state) => ({ officer: state.officer }), // Only save the officer login, not the scans
    }
  )
);

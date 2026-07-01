import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import AsyncStorage from '@react-native-async-storage/async-storage';

interface SettingsState {
  units: 'metric' | 'imperial';
  privacyZone: boolean;
  theme: 'light' | 'dark' | 'system';
  connectedApps: string[];
  setUnits: (units: 'metric' | 'imperial') => void;
  setPrivacyZone: (enabled: boolean) => void;
  setTheme: (theme: 'light' | 'dark' | 'system') => void;
  toggleConnectedApp: (appId: string) => void;
}

export const useSettingsStore = create<SettingsState>()(
  persist(
    (set) => ({
      units: 'metric',
      privacyZone: false,
      theme: 'dark',
      connectedApps: [],
      setUnits: (units) => set({ units }),
      setPrivacyZone: (enabled) => set({ privacyZone: enabled }),
      setTheme: (theme) => set({ theme }),
      toggleConnectedApp: (appId) => set((state) => ({
        connectedApps: state.connectedApps.includes(appId)
          ? state.connectedApps.filter(id => id !== appId)
          : [...state.connectedApps, appId]
      })),
    }),
    {
      name: 'velo-settings',
      storage: createJSONStorage(() => AsyncStorage),
    }
  )
);

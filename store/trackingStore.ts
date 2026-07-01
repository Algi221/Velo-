import { create } from 'zustand';

interface TrackingState {
  isActive: boolean;
  type: 'run' | 'bike' | 'swim' | null;
  startTime: number | null;
  distance: number;
  pace: string;
  calories: number;
  path: { latitude: number; longitude: number }[];
  
  startTracking: (type: 'run' | 'bike' | 'swim') => void;
  stopTracking: () => void;
  updateMetrics: (distance: number, pace: string, calories: number) => void;
  updatePath: (point: { latitude: number; longitude: number }) => void;
}

export const useTrackingStore = create<TrackingState>((set) => ({
  isActive: false,
  type: null,
  startTime: null,
  distance: 0,
  pace: '0:00',
  calories: 0,
  path: [],

  startTracking: (type) => set({
    isActive: true,
    type,
    startTime: Date.now(),
    distance: 0,
    pace: '0:00',
    calories: 0,
    path: [],
  }),

  stopTracking: () => set({
    isActive: false,
    type: null,
    startTime: null,
  }),

  updateMetrics: (distance, pace, calories) => set({
    distance,
    pace,
    calories,
  }),

  updatePath: (point) => set((state) => ({
    path: [...state.path, point],
  })),
}));

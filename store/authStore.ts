import { create } from 'zustand';
import { Session, User } from '@supabase/supabase-js';
import { supabase } from '@/lib/supabase';

interface AuthState {
  session: Session | null;
  user: User | null;
  isRegistering: boolean;
  setSession: (session: Session | null) => void;
  setUser: (user: User | null) => void;
  setIsRegistering: (isRegistering: boolean) => void;
  signOut: () => Promise<void>;
}

export const useAuthStore = create<AuthState>((set) => ({
  session: null,
  user: null,
  isRegistering: false,
  setSession: (session) => set({ session }),
  setUser: (user) => set({ user }),
  setIsRegistering: (isRegistering) => set({ isRegistering }),
  signOut: async () => {
    await supabase.auth.signOut();
    set({ session: null, user: null });
  },
}));

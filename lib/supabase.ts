import { createClient } from '@supabase/supabase-js';

import { supabaseUrl, supabaseAnonKey } from './supabase-config';

export { supabaseUrl, supabaseAnonKey };

// In some iframe environments, localStorage throws a SecurityError or is blocked.
// We provide a fallback to memory (window) so that client-side navigation still works.
const memoryStorage = {
  getItem: (key: string) => {
    if (typeof window === 'undefined') return null;
    try {
      return window.localStorage.getItem(key);
    } catch (e) {
      return (window as any)[`__supabase_${key}`] || null;
    }
  },
  setItem: (key: string, value: string) => {
    if (typeof window === 'undefined') return;
    try {
      window.localStorage.setItem(key, value);
    } catch (e) {
      (window as any)[`__supabase_${key}`] = value;
    }
  },
  removeItem: (key: string) => {
    if (typeof window === 'undefined') return;
    try {
      window.localStorage.removeItem(key);
    } catch (e) {
      delete (window as any)[`__supabase_${key}`];
    }
  }
};

export const supabase = createClient(supabaseUrl, supabaseAnonKey, {
  auth: {
    storage: memoryStorage,
    autoRefreshToken: true,
    persistSession: true,
    detectSessionInUrl: true
  }
});

// Pure configuration constants for Supabase without any browser or client imports
export const ACTIVE_SUPABASE_URL = 'https://psklbmftqzpmorrmexlw.supabase.co';

export const ACTIVE_SUPABASE_ANON_KEY =
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InBza2xibWZ0cXpwbW9ycm1leGx3Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTM1MjYwNTIsImV4cCI6MjEwOTEwMjA1Mn0.UG5Oaa6rdgn50ieQGeNLp55xQWZ31p4SD3LOpC6psps';

export const ACTIVE_SUPABASE_SERVICE_KEY =
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InBza2xibWZ0cXpwbW9ycm1leGx3Iiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc5MzUyNjA1MiwiZXhwIjoyMTA5MTAyMDUyfQ.ZqZuJk0rUc_aDBqhCskk7Fm_taxQFGKLLTxTVpGN5wM';

// Resolve URL and keys, safely filtering out any stale/deleted host
export const supabaseUrl =
  process.env.NEXT_PUBLIC_SUPABASE_URL &&
  !process.env.NEXT_PUBLIC_SUPABASE_URL.includes('gefwhhlxzqtfohqehbmz') &&
  process.env.NEXT_PUBLIC_SUPABASE_URL.startsWith('http')
    ? process.env.NEXT_PUBLIC_SUPABASE_URL
    : ACTIVE_SUPABASE_URL;

export const supabaseAnonKey =
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY &&
  !process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY.includes('gefwhhlxzqtfohqehbmz')
    ? process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
    : ACTIVE_SUPABASE_ANON_KEY;

export const supabaseServiceKey =
  process.env.SUPABASE_SERVICE_ROLE_KEY &&
  !process.env.SUPABASE_SERVICE_ROLE_KEY.includes('gefwhhlxzqtfohqehbmz')
    ? process.env.SUPABASE_SERVICE_ROLE_KEY
    : ACTIVE_SUPABASE_SERVICE_KEY;

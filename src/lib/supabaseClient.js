import { createClient } from "@supabase/supabase-js";

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL?.trim();
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY?.trim();

const missing = [
  !supabaseUrl && "VITE_SUPABASE_URL",
  !supabaseAnonKey && "VITE_SUPABASE_ANON_KEY",
].filter(Boolean);

export const configErrorMessage = missing.length
  ? `Missing ${missing.join(", ")} environment variable(s). Please create a .env file in the project root.`
  : !/^https?:\/\//i.test(supabaseUrl)
    ? "Invalid VITE_SUPABASE_URL. Use the full URL, for example: https://your-project-ref.supabase.co"
    : null;

export const isConfigured = configErrorMessage === null;

// Export a dummy client if not configured so the app doesn't crash on import
export const supabase = isConfigured
  ? createClient(supabaseUrl, supabaseAnonKey)
  : {
      auth: {
        getSession: async () => ({ data: { session: null }, error: null }),
        onAuthStateChange: () => ({ data: { subscription: { unsubscribe: () => {} } } }),
      },
    };
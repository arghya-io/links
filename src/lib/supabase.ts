import { createClient } from "@supabase/supabase-js";

const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL as string;
const SUPABASE_PUBLISHABLE_KEY = (
  import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY ||
  import.meta.env.VITE_SUPABASE_ANON_KEY
) as string;

export const isConfigured = Boolean(SUPABASE_URL && SUPABASE_PUBLISHABLE_KEY);

export const supabase = createClient(
  SUPABASE_URL || "https://placeholder.supabase.co",
  SUPABASE_PUBLISHABLE_KEY || "placeholder-key",
  {
    auth: {
      persistSession: true,
      autoRefreshToken: true,
    },
  }
);

export interface ApkRelease {
  id: string;
  app_slug: string;
  app_name: string;
  package_name: string;
  version_name: string;
  version_code: number;
  min_sdk: number | null;
  target_sdk: number | null;
  permissions: string[];
  changelog: string | null;
  file_size_bytes: number;
  storage_path: string | null;
  apk_url: string | null;
  icon_url: string | null;
  status: "active" | "deprecated";
  deprecated_at: string | null;
  deprecated_reason: string | null;
  released_at: string;
  created_at: string;
}

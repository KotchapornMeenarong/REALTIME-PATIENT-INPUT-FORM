import { createClient } from "@supabase/supabase-js";

const supabaseUrl =
  process.env.NEXT_PUBLIC_SUPABASE_URL;

const supabaseKey =
  process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

if (!supabaseUrl) {
  throw new Error(
    "Missing NEXT_PUBLIC_SUPABASE_URL in .env.local"
  );
}

if (!supabaseKey) {
  throw new Error(
    "Missing NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY in .env.local"
  );
}

if (
  !supabaseUrl.startsWith("http://") &&
  !supabaseUrl.startsWith("https://")
) {
  throw new Error(
    "NEXT_PUBLIC_SUPABASE_URL must be a valid HTTP or HTTPS URL"
  );
}

export const supabase = createClient(
  supabaseUrl,
  supabaseKey
);
import { createBrowserClient } from "@supabase/ssr";

export const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
export const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!;
export const cookieOptions = {
  sameSite: "lax",
  secure: process.env.NODE_ENV === "production",
} as const;

export const createClient = () => createBrowserClient(supabaseUrl, supabaseKey, { cookieOptions });

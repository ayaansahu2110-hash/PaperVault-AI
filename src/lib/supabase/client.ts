import { createBrowserClient } from "@supabase/ssr";
import { config } from "./config";
export function browserClient() {
  if (typeof window === "undefined" || !config) return null;
  return createBrowserClient(config.url, config.key);
}

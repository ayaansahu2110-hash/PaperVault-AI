import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { config } from "./config";

// Only used in the authorization callback, where Next permits cookie writes.
export async function serverClient() {
  if (!config) return null;
  const jar = await cookies();
  return createServerClient(config.url, config.key, {
    cookies: {
      getAll: () => jar.getAll(),
      setAll: (values) => {
        for (const { name, value, options } of values)
          jar.set(name, value, options);
      },
    },
  });
}

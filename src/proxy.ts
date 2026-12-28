import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { config as project } from "@/lib/supabase/config";

// Public pages work without a session. Only refresh requests with auth cookies.
export async function proxy(request: NextRequest) {
  if (
    !project ||
    !request.cookies
      .getAll()
      .some(({ name }) => /^sb-.+-auth-token(?:\.\d+)?$/.test(name))
  )
    return NextResponse.next();
  let response = NextResponse.next({ request });
  const client = createServerClient(project.url, project.key, {
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll(values, headers) {
        for (const { name, value } of values) request.cookies.set(name, value);
        const updated = NextResponse.next({ request });
        for (const cookie of response.cookies.getAll())
          updated.cookies.set(cookie);
        for (const { name, value, options } of values)
          updated.cookies.set(name, value, options);
        for (const [key, value] of Object.entries(headers))
          updated.headers.set(key, value);
        response = updated;
      },
    },
  });
  try {
    await client.auth.getClaims();
  } catch {
    // AccountProvider handles reconnection. Supabase RLS protects cloud data.
  }
  response.headers.set("Cache-Control", "private, no-store");
  return response;
}

export const config = { matcher: ["/((?!api/|auth/|_next/|.*\\.[^/]+$).*)"] };

import { serverClient } from "@/lib/supabase/server";
export async function GET(req: Request) {
  const { origin, searchParams } = new URL(req.url);
  const code = searchParams.get("code");
  const next = searchParams.get("next") || "/";
  // Resolve locally, refusing protocol-relative URLs and backslash variants.
  const destination =
    /^\/(?![\\/])/.test(next) && URL.canParse(next, origin)
      ? new URL(next, origin)
      : new URL("/", origin);
  let ok = false;
  try {
    const client = await serverClient();
    if (client && code)
      ok = !(await client.auth.exchangeCodeForSession(code)).error;
  } catch {
    /* The login screen offers a fresh attempt. */
  }
  return new Response(null, {
    status: 303,
    headers: {
      Location: ok
        ? destination.origin === origin
          ? destination.href
          : origin + "/"
        : origin + "/login?error=oauth_failed",
      "Cache-Control": "private, no-store",
      "Referrer-Policy": "no-referrer",
    },
  });
}

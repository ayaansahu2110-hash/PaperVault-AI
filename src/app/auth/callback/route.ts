import { serverClient } from "@/lib/supabase/server";
export async function GET(req: Request) {
  const code = new URL(req.url).searchParams.get("code");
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
      Location: ok ? "/" : "/login?error=callback",
      "Cache-Control": "private, no-store",
      "Referrer-Policy": "no-referrer",
    },
  });
}

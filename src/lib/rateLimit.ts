import { isIP } from "node:net";

const hour = 3600000;
export function slidingWindow(limit = 25, windowMs = hour, capacity = 10000) {
  const visits = new Map<string, number[]>();
  let sweep = 0;
  return (id: string, now = Date.now()) => {
    if (now >= sweep) {
      for (const [key, times] of visits)
        if (times[times.length - 1] <= now - windowMs) visits.delete(key);
      sweep = now + 60000;
    }
    // Fail closed for new sources if this process reaches its memory budget.
    if (!visits.has(id) && visits.size >= capacity) return false;
    const active = (visits.get(id) ?? []).filter((t) => t > now - windowMs);
    if (active.length >= limit) return false;
    active.push(now);
    visits.set(id, active);
    return true;
  };
}
// Next may load each route in a different module context within one warm process.
const scope = globalThis as typeof globalThis & {
  paperVaultLimit?: ReturnType<typeof slidingWindow>;
};
const allow = (scope.paperVaultLimit ??= slidingWindow());
export function sharedAllowance(req: Request) {
  const h = req.headers;
  // The hosting proxy must replace the selected header, never trust the leftmost forwarded entry.
  const ip = (
    process.env.NETLIFY || process.env.PAPERVAULT_PROXY === "netlify"
      ? h.get("x-nf-client-connection-ip")
      : process.env.VERCEL || process.env.PAPERVAULT_PROXY === "vercel"
        ? h.get("x-vercel-forwarded-for")
        : process.env.PAPERVAULT_PROXY === "forwarded"
          ? h.get("x-forwarded-for")?.split(",").at(-1)
          : undefined
  )?.trim();
  const family = ip && !ip.includes("%") && isIP(ip);
  return allow(
    !ip || !family
      ? "unidentified"
      : family === 6
        ? new URL("http://[" + ip + "]/").hostname
        : ip,
  );
}

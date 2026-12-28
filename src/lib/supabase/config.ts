const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim();
export const config =
  url && key && /^https?:\/\//.test(url) && URL.canParse(url)
    ? { url, key }
    : null;

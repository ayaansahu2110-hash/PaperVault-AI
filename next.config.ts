import type { NextConfig } from "next";

// Next inlines public variables during compilation. Reject unsafe values before
// any client chunks are written, and never include their contents in an error.
const projectUrl = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
const publicKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim();
if (projectUrl || publicKey) {
  if (!projectUrl || !URL.canParse(projectUrl))
    throw new Error(
      "Expected a Supabase project URL in NEXT_PUBLIC_SUPABASE_URL.",
    );
  const parsed = new URL(projectUrl);
  const local = ["127.0.0.1", "localhost", "[::1]"].includes(parsed.hostname);
  if (
    parsed.origin !== projectUrl.replace(/\/$/, "") ||
    !(parsed.protocol === "https:" || (local && parsed.protocol === "http:"))
  )
    throw new Error(
      "Use a bare HTTPS project origin or a local Supabase instance.",
    );
  if (
    !publicKey ||
    !(/^sb_publishable_[\w-]+$/.test(publicKey) || isLegacyAnonKey(publicKey))
  )
    throw new Error(
      "NEXT_PUBLIC_SUPABASE_ANON_KEY must be a publishable or legacy anon key.",
    );
}

// This checks the label only. Supabase authenticates requests and enforces RLS.
function isLegacyAnonKey(key: string) {
  if (!/^eyJ[\w-]+\.[\w-]+\.[\w-]+$/.test(key)) return false;
  try {
    return (
      JSON.parse(Buffer.from(key.split(".")[1], "base64url").toString())
        .role === "anon"
    );
  } catch {
    return false;
  }
}

const ocrAssets = [
  "./node_modules/@tesseract.js-data/eng/4.0.0_best_int/*",
  "./node_modules/tesseract.js/src/**/*",
  "./node_modules/tesseract.js-core/*",
];
const config: NextConfig = {
  devIndicators: false,
  serverExternalPackages: ["tesseract.js"],
  outputFileTracingIncludes: {
    "/api/pdf-worker": ["./node_modules/pdfjs-dist/build/pdf.worker.min.mjs"],
    "/api/ingest": ocrAssets,
    "/api/assistant": ocrAssets,
  },
  experimental: { cpus: 2 },
};
export default config;

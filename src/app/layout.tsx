import localFont from "next/font/local";
import "./globals.css";
import "./account.css";
import { Shell } from "@/components/Shell";
import type { Metadata } from "next";
import { connection } from "next/server";
import "katex/dist/katex.min.css";
const inter = localFont({
  src: "../../node_modules/@fontsource-variable/inter/files/inter-latin-wght-normal.woff2",
  variable: "--inter",
  weight: "100 900",
  display: "swap",
});
const mono = localFont({
  src: "../../node_modules/@fontsource-variable/jetbrains-mono/files/jetbrains-mono-latin-wght-normal.woff2",
  variable: "--jetbrains",
  weight: "100 800",
  display: "swap",
  preload: false,
});
const title =
  "PaperVault AI — Auto-Sorted Question Vault & Diagnostic Exam Engine for Classes 8–12";
const description =
  "Turn worksheets, PDFs and voice notes into chapter-wise practice. Diagnose misconceptions, explore prerequisites and build printable board exams for Classes 8–12.";
export const metadata: Metadata = {
  metadataBase: new URL("https://papervault-ai-constructed.netlify.app"),
  title,
  description,
  keywords: [
    "ConstructEd 2026",
    "CBSE",
    "ICSE",
    "question bank",
    "diagnostic exams",
    "Socratic hints",
    "chapter mastery",
  ],
  openGraph: {
    title,
    description,
    siteName: "PaperVault AI",
    type: "website",
    images: [
      {
        url: "/preview.png",
        alt: "PaperVault AI student dashboard and chapter mastery",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title,
    description,
    images: ["/preview.png"],
  },
};
export default async function Layout({
  children,
}: {
  children: React.ReactNode;
}) {
  await connection();
  return (
    <html
      className={inter.variable + " " + mono.variable}
      lang="en"
      suppressHydrationWarning
    >
      <body>
        <Shell>{children}</Shell>
      </body>
    </html>
  );
}

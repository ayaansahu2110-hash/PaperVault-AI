"use client";
import { useState } from "react";
import {
  Files,
  ScanText,
  Split,
  Database,
  ChartNoAxesCombined,
  ShieldCheck,
} from "lucide-react";
const stages = [
  [
    Files,
    "Multi-modal input",
    "Start with a worksheet PDF, an image, pasted text or a voice note. Keep names and other identifying details out of study material.",
  ],
  [
    ScanText,
    "PDF & speech",
    "PDF.js reads embedded text in the browser and renders scanned pages. The browser can use a speech service for dictation. Images are resized before transfer.",
  ],
  [
    Split,
    "Smart Offline Engine",
    "PaperVault’s server reads images with English OCR and uses keyword rules to split and classify questions. No study material goes to an external language model.",
  ],
  [
    Database,
    "Local vault",
    "Guest work stays in this browser. When Supabase is configured, students can sign in to sync their own questions, uploads and test history across devices.",
  ],
  [
    ChartNoAxesCombined,
    "Diagnosis & PDF",
    "Local scoring drives misconception review, Bloom’s profile and prerequisite practice. KaTeX and A4 print CSS produce separate student papers and teacher keys in the browser.",
  ],
] as const;
export function Architecture() {
  const [active, set] = useState(2);
  return (
    <section id="architecture" className="card lab-block">
      <div className="lab-label">03 / Architecture</div>
      <h2>System architecture</h2>
      <p className="text-muted mt-2">
        Select a stage to inspect how data moves.
      </p>
      <div className="lab-flow">
        {stages.map(([Icon, name], i) => (
          <div key={name}>
            <button aria-pressed={i === active} onClick={() => set(i)}>
              <Icon size={22} />
              {name}
            </button>
            {i < 4 && (
              <svg viewBox="0 0 28 16" aria-hidden>
                <path
                  d="M1 8H25M19 2L25 8L19 14"
                  stroke="currentColor"
                  strokeWidth="1.6"
                  fill="none"
                />
              </svg>
            )}
          </div>
        ))}
      </div>
      <div aria-live="polite" className="bg-canvas p-4 rounded-xl">
        <strong>{stages[active][1]}</strong>
        <p className="mt-1">{stages[active][2]}</p>
      </div>
      <div className="bg-canvas p-4 rounded-xl mt-4">
        <h3>PaperVault Study Coach</h3>
        <p className="text-muted mt-1">
          A typed question or photo goes to the PaperVault server for English
          OCR and local parsing. The coach gives hints first, then worked steps
          for supported questions. One click saves a question to the Vault.
          Revision tips use unresolved mistakes. Chat pauses during timed exams.
        </p>
      </div>
      <div className="flex gap-3 mt-6">
        <ShieldCheck className="shrink-0 text-easy" />
        <div>
          <h3>Privacy &amp; zero lock-in</h3>
          <p className="text-muted mt-1">
            The offline engine runs without an external model. Uploads and paper
            generation still need the PaperVault server. Guest records stay in
            your browser. Signed-in students can sync through Supabase. Export a
            private JSON backup whenever you need one.
          </p>
        </div>
      </div>
    </section>
  );
}

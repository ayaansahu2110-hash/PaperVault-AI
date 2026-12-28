import {
  ArrowDown,
  FlaskConical,
  Files,
  Waypoints,
  Check,
  Minus,
} from "lucide-react";
import { Architecture } from "@/components/evaluation/Architecture";
import { Benchmark } from "@/components/evaluation/Benchmark";
import { Pilot } from "@/components/evaluation/Pilot";
import "./evaluation.css";
export const metadata = {
  title: "Impact & Evaluation Lab — PaperVault AI",
  description:
    "Test the local question parser, explore the learning design and inspect the Class 10 evaluation plan.",
};
const paths = [
  {
    label: "Traditional Passive Prep",
    icon: Files,
    items: [
      "Search scattered PDFs, chats and notes.",
      "Memorize familiar answers in worksheet order.",
      "Compare the final number with the answer key.",
      "Repeat the same mistake without knowing why.",
    ],
  },
  {
    label: "PaperVault AI Diagnostic Loop",
    icon: Waypoints,
    items: [
      "Capture a page, a voice note or a pasted question.",
      "Auto-sort by subject, chapter and concept.",
      "Use Bloom’s profile to balance recall, application and analysis.",
      "Trace prerequisites, request a nudge and retry the gap.",
    ],
  },
];
const limits = [
  [
    "Handwriting & diagrams",
    "English OCR can lose subscripts, arrows and labels. A diagram prompt tests text only.",
    "Compare symbol errors in consented scans against typed originals.",
  ],
  [
    "Classification rules",
    "Unfamiliar phrasing can lead to a wrong folder or difficulty label.",
    "Test unseen worksheets against teacher-reviewed labels and report errors by subject.",
  ],
  [
    "Learning evidence",
    "Exact matching can penalize equivalent wording. A low score alone cannot identify the cause.",
    "Check partial credit with a teacher and repeat a parallel task one week later.",
  ],
  [
    "Classroom access",
    "Guest work stays in one browser. Signed-in students need a connection to sync.",
    "Add offline account edits and guided conflict resolution.",
  ],
  [
    "Curriculum coverage",
    "Chapter templates and prerequisite links cover only part of the syllabus.",
    "Evaluate NCERT syllabus vector indexing against a teacher-labelled retrieval set.",
  ],
];
export default function Evaluation() {
  return (
    <div className="lab space-y-6">
      <section className="lab-intro">
        <div>
          <div className="flex gap-2 items-center text-xs font-semibold tracking-widest uppercase">
            <FlaskConical size={17} /> ConstructEd 2026
          </div>
          <h1>Impact &amp; Evaluation Lab</h1>
          <p>
            How does a wrong answer become a better study plan? Inspect the
            learning design, run the parser and explore the evidence.
          </p>
          <a href="#benchmark">
            <ArrowDown size={16} />
            Jump to benchmark
          </a>
        </div>
        <svg className="lab-orbit" viewBox="0 0 250 175" aria-hidden="true">
          <g fill="none" stroke="currentColor">
            <ellipse
              cx="125"
              cy="88"
              rx="119"
              ry="53"
              transform="rotate(-24 125 88)"
            />
            <ellipse
              cx="125"
              cy="88"
              rx="119"
              ry="53"
              transform="rotate(24 125 88)"
            />
            <circle cx="125" cy="88" r="76" strokeDasharray="3 5" />
          </g>
          <g fill="white">
            <circle cx="51" cy="122" r="5" />
            <circle cx="212" cy="103" r="7" />
            <circle cx="104" cy="15" r="4" />
          </g>
          <g transform="translate(125 88) rotate(-9)">
            <rect
              x="-38"
              y="-44"
              width="76"
              height="88"
              rx="14"
              fill="#eef2ff"
            />
            <path
              d="M-21 26V4M0 26V-7M21 26V-24"
              stroke="#6055db"
              strokeWidth="10"
              strokeLinecap="round"
            />
            <path
              d="M-25 -13L-8 -25L-2 -20L12 -32"
              stroke="#10b981"
              strokeWidth="4"
              fill="none"
            />
          </g>
        </svg>
      </section>
      <section>
        <div className="lab-label">01 / Learning design</div>
        <h2>Why an answer key leaves a gap</h2>
        <p className="text-muted my-3 max-w-4xl">
          A student who gets the wrong image distance may know the lens formula
          and still miss the sign of the object distance. Our hypothesis is that
          checking that prerequisite before another attempt helps students
          explain their error and solve the next problem independently.
        </p>
        <div className="grid md:grid-cols-2 gap-4">
          {paths.map(({ label, icon: Icon, items }, i) => (
            <article
              className={"card lab-block " + (i ? "loop-card" : "")}
              key={label}
            >
              <h3 className="flex items-center gap-3">
                <Icon size={20} />
                {label}
              </h3>
              <ol className="mt-4 space-y-3">
                {items.map((t) => (
                  <li className="flex gap-3 items-start" key={t}>
                    {i ? (
                      <Check className="text-easy shrink-0" size={18} />
                    ) : (
                      <Minus className="text-muted shrink-0" size={18} />
                    )}
                    {t}
                  </li>
                ))}
              </ol>
            </article>
          ))}
        </div>
      </section>
      <Benchmark />
      <Architecture />
      <Pilot />
      <section className="card lab-block">
        <h2>Known limitations &amp; roadmap</h2>
        <div className="lab-limits">
          {limits.map(([name, limit, next]) => (
            <div key={name}>
              <strong>{name}</strong>
              <p>{limit}</p>
              <p>
                <b>Next · </b>
                {next}
              </p>
            </div>
          ))}
        </div>
      </section>
      <section className="card lab-block">
        <h2>Student privacy by design</h2>
        <p>
          For Classes 8–12, PaperVault sends no study data to third-party
          language models. Signed-in students can sync their full workspace
          through Supabase. The Smart Offline Engine scored 100% on all five
          measures in our 11-input benchmark. That result applies to the
          labelled examples only.
        </p>
        <p>
          Separate processing routes leave room for a future school-approved
          backend with age checks and privacy review.
        </p>
        <h3 className="mt-5">AI tools disclosure</h3>
        <p className="mt-2">
          OpenAI Codex assisted with code, example questions, automated tests
          and documentation.{" "}
          <a className="underline" href="https://constructed-2026.devpost.com/">
            ConstructEd 2026 permits AI coding assistance
          </a>
          . The student app uses deterministic rules and templates.
        </p>
      </section>
      <footer className="mt-6 text-xs text-muted font-mono">
        Release verification · 75/75 unit tests · 84/84 responsive layout checks
        <br />
        PaperVault AI · Build {process.env.NEXT_PUBLIC_APP_VERSION || "2026.2"}
      </footer>
    </div>
  );
}

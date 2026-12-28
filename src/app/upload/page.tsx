"use client";
import { activeSubjects, lookup } from "@/lib/subjects";
import { useState, useEffect, useRef } from "react";
import { Files, TextCursorInput, Mic, WandSparkles } from "lucide-react";
import { useVault } from "@/components/Shell";
import { Card } from "@/components/ui";
import { Dropzone } from "@/components/ui/Dropzone";
import { Voice } from "@/components/upload/Voice";
import { Review } from "@/components/upload/Review";
import { AutoSortStatus } from "@/components/vault/AutoSortStatus";
import { processInput } from "@/lib/intake";
import { toQuestion, duplicateIds, addBatch } from "@/lib/questions";
import type { Batch, Question } from "@/lib/types";
const packs = [
  [
    "English, Social Science & Accountancy",
    "1. Change into the passive voice: The students painted the mural. [1M] Ans: The mural was painted by the students.\n2. Why did Gandhi choose salt for the Civil Disobedience Movement? [2M] Ans: Salt was essential to rich and poor alike. The colonial monopoly and tax made it a common symbol of unfair rule.\n3. Pass the journal entry for furniture bought for ₹8,000 in cash. [2M] Ans: Debit Furniture ₹8,000 and credit Cash ₹8,000.",
  ],
  [
    "Messy WhatsApp Physics Worksheet",
    "Class 10 Physics\n[09:41] Riya: Q1) State Ohm's law. [1M]\n2. A 6 V battery drives 0.5 A through a resistor. Find its resistance. (2 marks)\n• calc resistantce of a resistor carrying 250 mA across 3V? [3M] Ans: 12 Ω",
  ],
  [
    "Chemistry Assertion-Reason Set",
    "Class 10 Chemistry\n1. Assertion (A): Dry HCl gas does not turn dry blue litmus red.\nReason (R): HCl forms hydronium ions without water. [1M]\n2) Balance Fe + O₂ → Fe₂O₃. (1 mark)\n3) Identify the oxidising agent in CuO + H₂ → Cu + H₂O. Explain. [2M]",
  ],
  [
    "Maths Quadratic & AP Mix",
    "Class 10 Maths\n1. Solve x² − 7x + 12 = 0 by factorisation. [2M]\n2) Which term of 5, 9, 13, … is 81? [2M]\n3. For what real values of k does x² + kx + 9 = 0 have equal roots? (2 marks)",
  ],
];
const tabs = [
  ["PDF / Image", Files],
  ["Type / Paste Text", TextCursorInput],
  ["Voice Note", Mic],
] as const;
const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));
export default function Upload() {
  const { data, save, restored } = useVault();
  // Discard unfinished intake if the student leaves this page.
  const mounted = useRef(false);
  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);
  const [tab, select] = useState(0),
    [file, choose] = useState<File>(),
    [audio, setAudio] = useState<File>(),
    [text, change] = useState(""),
    [voice, transcript] = useState(""),
    [recording, record] = useState(false);
  const [step, setStep] = useState(-1),
    [error, warn] = useState(""),
    [result, review] = useState<{
      batch: Batch;
      created: string[];
      skipped: Question[];
      originals: Record<string, string>;
      mode: string;
      extracted?: string;
    }>(),
    [preview, show] = useState(""),
    [label, name] = useState("");
  useEffect(
    () => () => {
      if (preview.startsWith("blob:")) URL.revokeObjectURL(preview);
    },
    [preview],
  );
  const input = tab === 0 ? file : tab === 1 ? text.trim() : voice.trim();
  async function sort(pack?: string[]) {
    const sample = !!pack;
    if (pack) {
      select(1);
      change(pack[1]);
    }
    if (!input && !sample)
      return warn(
        [
          "Choose a PDF, PNG or JPEG file.",
          "Paste at least one question before sorting.",
          "Type the words from your note or use live dictation before sorting.",
        ][tab],
      );
    const source = pack?.[1] ?? input!;
    const kind: Batch["kind"] = sample
      ? "text"
      : tab === 2
        ? "voice"
        : tab === 1
          ? "text"
          : file?.name.toLowerCase().endsWith(".pdf")
            ? "pdf"
            : "image";
    const title = pack
      ? pack[0]
      : source instanceof File
        ? source.name
        : tab === 2
          ? "Voice transcript"
          : "Pasted questions";
    warn("");
    setStep(0);
    name(title);
    show(
      source instanceof File && kind === "image"
        ? URL.createObjectURL(source)
        : "",
    );
    try {
      const [response] = await Promise.all([
        processInput(
          source,
          (url, s) => {
            show(url);
            name(s);
          },
          sample,
          activeSubjects(data).map((s) => s.name),
        ),
        wait(390),
      ]);
      if (!response.questions.length)
        throw Error("No questions found. Try another worksheet.");
      setStep(1);
      await wait(390);
      const id = crypto.randomUUID();
      const items = response.questions.map((q, i) => toQuestion(q, id, i));
      setStep(2);
      await wait(390);
      setStep(3);
      await wait(300);
      if (!mounted.current) return;
      const batch = {
        id,
        kind,
        name: title,
        createdAt: new Date().toISOString(),
      };
      const duplicates = duplicateIds(data.questions, items);
      const accepted = items.filter((q) => !duplicates.has(q.id));
      const updated = addBatch(data, batch, accepted);
      if (accepted.length) await save(updated);
      review({
        batch,
        created: activeSubjects(updated)
          .filter((c) => !lookup(c.name, activeSubjects(data)))
          .map((c) => c.name),
        skipped: items.filter((q) => duplicates.has(q.id)),
        originals: Object.fromEntries(
          items.map((q, i) => [q.id, response.questions[i].originalText ?? ""]),
        ),
        mode: response.mode,
        extracted: response.ocrText || pack?.[1],
      });
      if (!sample) {
        if (tab === 0) choose(undefined);
        if (tab === 1) change("");
        if (tab === 2) {
          transcript("");
          setAudio(undefined);
        }
      }
    } catch (e) {
      warn(
        e instanceof Error
          ? e.message
          : "Could not sort this worksheet. Please try again.",
      );
    } finally {
      setStep(-1);
    }
  }
  return (
    <div data-tour="input" className="max-w-[890px] mx-auto">
      <div className="flex justify-between items-center gap-4 flex-wrap mb-7">
        <div>
          <h1>Smart intake</h1>
          <p className="text-muted mt-1">
            Add questions and let PaperVault organize them by topic.
          </p>
        </div>
      </div>
      {!result && step < 0 && (
        <div className="mb-5 grid sm:grid-cols-2 gap-3">
          {packs.map((pack) => (
            <button
              key={pack[0]}
              className="card text-left p-4 font-medium hover:border-primary"
              disabled={recording || !restored}
              onClick={() => sort(pack)}
            >
              <span className="block text-xs mb-1 text-muted">
                Try sample pack
              </span>
              {pack[0]}
            </button>
          ))}
        </div>
      )}
      <Card>
        {result ? (
          <Review {...result} again={() => review(undefined)} />
        ) : step >= 0 ? (
          <>
            <AutoSortStatus step={step} preview={preview} label={label} />
            {tab === 1 && (
              <textarea
                className="mt-4 w-full"
                rows={5}
                aria-label="Raw questions"
                value={text}
                readOnly
              />
            )}
          </>
        ) : (
          <>
            <div className="tabs">
              {tabs.map(([title, Icon], i) => (
                <button
                  key={title}
                  disabled={recording}
                  aria-pressed={i === tab}
                  onClick={() => {
                    select(i);
                    warn("");
                  }}
                >
                  <Icon size={18} />
                  {title}
                </button>
              ))}
            </div>
            {tab === 0 ? (
              <Dropzone
                file={file}
                choose={(f) => {
                  const valid = !f || /\.(pdf|png|jpe?g)$/i.test(f.name);
                  warn(valid ? "" : "Choose a PDF, PNG or JPEG file.");
                  choose(valid ? f : undefined);
                }}
              />
            ) : tab === 1 ? (
              <>
                <textarea
                  className="w-full"
                  value={text}
                  maxLength={50000}
                  rows={12}
                  aria-label="Raw questions"
                  placeholder={
                    "Paste questions from notes, chats or a worksheet…\n\n1. State Ohm’s law.\n2. What is photosynthesis?"
                  }
                  onChange={(e) => {
                    warn("");
                    change(e.target.value);
                  }}
                />
                <label className="block mt-3 text-muted text-xs">
                  Or import a text file{" "}
                  <input
                    type="file"
                    accept=".txt"
                    onChange={async (e) => {
                      const file = e.target.files?.[0];
                      if (file) {
                        if (!/\.txt$/i.test(file.name))
                          return warn(
                            "Choose a .txt file or paste your questions.",
                          );
                        if (file.size > 200000)
                          return warn("Choose a shorter text file.");
                        try {
                          const content = await file.text();
                          if (content.length > 50000)
                            return warn("Use up to 50,000 characters.");
                          change(content);
                        } catch {
                          return warn(
                            "Unable to read this file. Try pasting your questions.",
                          );
                        }
                        warn("");
                      }
                    }}
                  />
                </label>
              </>
            ) : (
              <Voice
                text={voice}
                change={transcript}
                file={audio}
                choose={(f) => {
                  const valid = !f || /\.(mp3|wav|m4a|webm|ogg)$/i.test(f.name);
                  warn(valid ? "" : "Choose MP3, WAV, M4A, WebM or OGG audio.");
                  setAudio(valid ? f : undefined);
                }}
                recording={recording}
                setRecording={record}
              />
            )}
            {error && (
              <p role="alert" className="my-3 text-hard">
                {error}
              </p>
            )}
            <div className="flex flex-wrap gap-4 items-center mt-6 lg:pr-56">
              <p className="text-muted text-xs max-w-sm leading-5">
                PaperVault processes worksheets on its server without
                third-party language models. Remove personal details before
                uploading.
              </p>
              <button
                disabled={recording || !restored}
                className="btn order-first scroll-mb-28"
                onClick={() => sort()}
              >
                <WandSparkles />
                Auto-sort questions
              </button>
            </div>
          </>
        )}
      </Card>
    </div>
  );
}

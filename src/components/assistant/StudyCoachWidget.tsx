"use client";
import { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import {
  ArrowUp,
  BookOpenCheck,
  Camera,
  ChevronRight,
  GraduationCap,
  Lightbulb,
  LoaderCircle,
  LockKeyhole,
  Paperclip,
  Sparkles,
  Trash2,
  X,
} from "lucide-react";
import { z } from "zod";
import {
  coachReply,
  explain,
  photoTypes,
  starters,
  weakChapters,
  type Mode,
} from "@/lib/coach";
import { createPortal } from "react-dom";
import { activeSubjects } from "@/lib/subjects";
import { useVault } from "../Shell";
import { useAccount } from "../account/AccountProvider";
import { MathText } from "../ui/MathText";
import { CaptureCard } from "./CaptureCard";
import { preparePhoto } from "./photo";

const turn = z.object({
  ask: z.string(),
  photo: z.boolean(),
  mode: z.enum(["coach", "solve"]),
  answer: coachReply,
});
type Turn = z.infer<typeof turn>;
function historyFor(key: string) {
  try {
    return turn
      .array()
      .max(12)
      .parse(JSON.parse(sessionStorage.getItem(key) || "[]"));
  } catch {
    return [];
  }
}

export function StudyCoachWidget() {
  const { mode, restored, touring } = useVault();
  const account = useAccount(),
    path = usePathname();
  if (touring || !restored || !["guest", "ready"].includes(account.phase))
    return null;
  if (path === "/test/run")
    return (
      <div className="coach-lock">
        <LockKeyhole size={14} />
        Study Coach paused during timed exam
      </div>
    );
  const scope = "papervault:coach:" + (account.user?.id || mode);
  return <Coach key={scope} scope={scope} />;
}
function Coach({ scope }: { scope: string }) {
  const { data, identity: profile } = useVault();
  const path = usePathname();
  const [mode, choose] = useState<Mode>("coach"),
    [draft, write] = useState(""),
    [photo, attach] = useState(""),
    [turns, update] = useState<Turn[]>(() => historyFor(scope));
  const [notice, report] = useState(""),
    [busy, work] = useState(""),
    [temporary, warn] = useState(false);
  const panel = useRef<HTMLDialogElement>(null),
    thread = useRef<HTMLDivElement>(null),
    picker = useRef<HTMLInputElement>(null),
    request = useRef<AbortController | null>(null);
  const slot = document.getElementById("coach-slot");
  const classLevel = profile?.class_level ?? 10,
    board = profile?.board ?? "CBSE";
  useEffect(() => () => request.current?.abort(), []);
  useEffect(() => {
    const el = thread.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [turns, busy]);
  function persist(next: Turn[]) {
    update(next);
    try {
      if (next.length) sessionStorage.setItem(scope, JSON.stringify(next));
      else sessionStorage.removeItem(scope);
      warn(false);
    } catch {
      warn(true);
    }
  }
  function clear() {
    persist([]);
    write("");
    attach("");
    report("");
  }
  async function take(file?: File) {
    if (!file || busy) return;
    work("Preparing photo…");
    report("");
    try {
      attach(await preparePhoto(file));
    } catch (e) {
      report(
        e instanceof Error && e.name === "Error"
          ? e.message
          : "Unable to read that image. Try another photo.",
      );
    } finally {
      work("");
    }
  }
  async function send(value = draft, selected = mode, usePhoto = true) {
    const image = usePhoto ? photo : "";
    const ask = value.trim();
    if (busy || (!ask && !image)) return;
    work(image ? "Reading your photo…" : "Preparing your next step…");
    report("");
    const controller = new AbortController();
    request.current = controller;
    const timer = setTimeout(() => controller.abort(), 55000);
    try {
      const messages = turns.slice(-4).flatMap((t) => [
        {
          role: "user",
          content: t.answer.detectedQuestion?.questionText || t.ask,
        },
        { role: "assistant", content: t.answer.replyMarkdown },
      ]);
      messages.push({ role: "user", content: ask });
      const res = await fetch("/api/assistant", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        signal: controller.signal,
        body: JSON.stringify({
          messages,
          mode: selected,
          currentPage: path,
          studentContext: {
            classLevel,
            board,
            activeSubjects: activeSubjects(data).map((s) => s.name),
            weakChapters: weakChapters(data),
          },
          ...(image
            ? {
                imageMimeType: image.slice(5, image.indexOf(";")),
                imageBase64: image.split(",")[1],
              }
            : {}),
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        report(json.error || "Please try a shorter question.");
        return;
      }
      const answer = coachReply.parse(json);
      persist(
        [...turns, { ask, photo: !!image, mode: selected, answer }].slice(-12),
      );
      if (usePhoto) {
        write("");
        attach("");
      }
    } catch {
      report(
        "I couldn’t reach PaperVault. Check your connection and try again.",
      );
    } finally {
      clearTimeout(timer);
      work("");
    }
  }
  const close = () => panel.current?.close();
  return (
    <>
      {slot &&
        createPortal(
          <button
            className="coach-launch"
            aria-label="Ask Coach"
            aria-haspopup="dialog"
            onClick={() => {
              panel.current?.showModal();
              if (thread.current)
                thread.current.scrollTop = thread.current.scrollHeight;
            }}
          >
            <GraduationCap size={22} />
            <span>Ask Coach</span>
          </button>,
          slot,
        )}
      <dialog
        className="coach-panel"
        ref={panel}
        aria-label="PaperVault Study Coach"
        onDragOver={(e) => e.preventDefault()}
        onDrop={(e) => {
          e.preventDefault();
          void take(e.dataTransfer.files[0]);
        }}
        onPaste={(e) => {
          const f = e.clipboardData.files[0];
          if (f) {
            e.preventDefault();
            void take(f);
          }
        }}
      >
        <div className="coach-top">
          <div className="coach-row">
            <span className="coach-icon">
              <GraduationCap size={22} />
            </span>
            <div className="grow">
              <h2>PaperVault Study Coach</h2>
              <div className="text-xs text-muted">
                Local engine · Class {classLevel} · {board}
              </div>
            </div>
            <button
              aria-label="Clear Chat"
              title="Clear Chat"
              disabled={!!busy}
              onClick={clear}
            >
              <Trash2 size={17} />
            </button>
            <button aria-label="Close Study Coach" onClick={close}>
              <X size={19} />
            </button>
          </div>
          <div className="coach-switch">
            {(["coach", "solve"] as const).map((value) => (
              <button
                key={value}
                aria-pressed={mode === value}
                onClick={() => choose(value)}
              >
                {value === "coach"
                  ? "Coach Mode (Hints First)"
                  : "Step-by-Step Solver"}
              </button>
            ))}
          </div>
        </div>
        <div
          className="coach-thread"
          ref={thread}
          role="log"
          aria-label="Conversation"
        >
          {!turns.length && (
            <div className="coach-intro">
              <Sparkles size={25} />
              <h3>What are you working on?</h3>
              <p>
                {mode === "coach"
                  ? "Try a hint first. I’ll help you find the next step."
                  : "Send a question for a worked answer and a common mistake to watch."}
              </p>
              {starters.map((s, i) => {
                const Icon = [BookOpenCheck, Camera, Lightbulb][i];
                return (
                  <button
                    key={s}
                    disabled={!!busy}
                    onClick={() =>
                      i === 1
                        ? picker.current?.click()
                        : void send(s, mode, false)
                    }
                  >
                    <Icon size={19} />
                    <span>{s}</span>
                    <ChevronRight size={16} />
                  </button>
                );
              })}
            </div>
          )}
          {turns.map(({ ask, answer, photo: hasPhoto, mode: used }, i) => (
            <div className="coach-turn" key={i}>
              <div className="coach-user">
                {hasPhoto && <span>Question photo · </span>}
                {ask || "Read this question"}
              </div>
              <div className="coach-label">
                <Sparkles size={14} />
                {used === "coach" ? "Study Coach" : "Step-by-step solution"}
              </div>
              <MathText text={answer.replyMarkdown} />
              {answer.studyTip && (
                <div className="coach-tip">
                  <Lightbulb size={16} />
                  <span>
                    <MathText text={answer.studyTip} />
                  </span>
                </div>
              )}
              {answer.detectedQuestion &&
                [answer.detectedQuestion, ...(answer.moreQuestions || [])].map(
                  (q, j) => (
                    <CaptureCard
                      key={j}
                      item={q}
                      photo={hasPhoto}
                      close={close}
                      solve={
                        used === "coach" && q.modelAnswer && !busy
                          ? () => {
                              choose("solve");
                              // Reuse the exact capture, including MCQ options and OCR context.
                              const solution: Turn = {
                                ask: "Show worked solution",
                                mode: "solve",
                                photo: false,
                                answer: {
                                  replyMarkdown: explain(q, true).slice(
                                    0,
                                    8000,
                                  ),
                                  detectedQuestion: q,
                                },
                              };
                              persist([...turns, solution].slice(-12));
                            }
                          : undefined
                      }
                    />
                  ),
                )}
            </div>
          ))}
          {busy && (
            <div role="status" className="coach-label">
              <LoaderCircle size={16} className="animate-spin" />
              {busy}
            </div>
          )}
        </div>
        <form
          className="coach-compose"
          onSubmit={(e) => {
            e.preventDefault();
            void send();
          }}
        >
          {notice && <p role="alert">{notice}</p>}
          {temporary && (
            <small>
              Chat storage unavailable. This chat may reset on reload.
            </small>
          )}
          {photo && (
            <div className="coach-photo">
              <span
                role="img"
                aria-label="Question photo preview"
                style={{ backgroundImage: "url(" + photo + ")" }}
              />
              <button
                disabled={!!busy}
                type="button"
                aria-label="Remove photo"
                onClick={() => attach("")}
              >
                <X size={14} />
              </button>
            </div>
          )}
          <div className="coach-row">
            <input
              type="file"
              aria-label="Question photo"
              hidden
              ref={picker}
              accept={[...photoTypes, "image/*"].join(",")}
              onChange={(e) => {
                void take(e.target.files?.[0]);
                e.target.value = "";
              }}
            />
            <button
              type="button"
              aria-label="Attach photo"
              disabled={!!busy}
              onClick={() => picker.current?.click()}
            >
              <Paperclip size={20} />
            </button>
            <textarea
              value={draft}
              aria-label="Ask a study question"
              placeholder="Type, paste or drop a photo…"
              rows={2}
              maxLength={4000}
              disabled={!!busy}
              onChange={(e) => write(e.target.value)}
              onKeyDown={(e) => {
                if (
                  e.key === "Enter" &&
                  !e.shiftKey &&
                  !e.nativeEvent.isComposing
                ) {
                  e.preventDefault();
                  void send();
                }
              }}
            />
            <button
              className="coach-send"
              disabled={!!busy || (!draft.trim() && !photo)}
              aria-label="Send message"
            >
              <ArrowUp size={19} />
            </button>
          </div>
          <small>
            Leave personal details out. Check answers with your notes.
          </small>
        </form>
      </dialog>
    </>
  );
}

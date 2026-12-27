import { BookOpen, Check, Files, Layers, Sparkles } from "lucide-react";
import {
  availableBooks,
  paperTypes,
  sources,
  type PaperStyle,
  type Preferences,
} from "@/lib/paperStyle";
import type { Settings } from "@/lib/paper";

const modes = [
  ["off", "Off"],
  ["mix", "Mix PYQs (50%)"],
  ["strict", "Strict PYQ Focus (100% Board & SQP Pattern)"],
] as const;
const cards = [
  ["vault", Files, "Use only matches from your selected folders."],
  ["mixed", Layers, "Use matching saved questions and generate the rest."],
  [
    "ai",
    Sparkles,
    "Build every question from scratch, without using saved items.",
  ],
] as const;

export function StylePanel({
  settings,
  style,
  update,
  remember,
}: {
  settings: Settings;
  style: PaperStyle;
  update: (patch: Partial<Settings>) => void;
  remember: (books: Preferences) => void;
}) {
  const { pyqConfig: pyq, bookPreferences: books } = style;
  const setPyq = (change: Partial<typeof pyq>) =>
    update({ pyqConfig: { ...pyq, ...change } });
  const setBooks = (change: Partial<Preferences>, persist = true) => {
    const next = { ...books, ...change };
    update({ bookPreferences: next });
    if (persist) remember(next);
  };
  return (
    <>
      <h2>Where should questions come from?</h2>
      <div className="source-cards">
        {cards.map(([source, Icon, note]) => (
          <button
            key={source}
            type="button"
            className="pick"
            aria-pressed={source === style.source}
            onClick={() => update({ source, mixed: source !== "vault" })}
          >
            <Icon size={20} />
            <span>
              {sources[source]}
              <small>{note}</small>
            </span>
            {source === style.source && <Check size={17} className="ml-auto" />}
          </button>
        ))}
      </div>
      {style.source !== "vault" && (
        <section
          className="style-panel"
          aria-label="Question Source & Style Panel"
        >
          <div>
            <h3 className="flex gap-2 items-center">
              <Sparkles size={17} /> Question Source &amp; Style
            </h3>
            <p>
              The Smart Offline Engine uses your preferences to create original
              exercises from local templates.
            </p>
          </div>
          <fieldset>
            <legend>Prioritize / Only Board PYQs</legend>
            <div className="style-options">
              {modes.map(([mode, label]) => (
                <button
                  type="button"
                  key={mode}
                  aria-pressed={pyq.mode === mode}
                  onClick={() =>
                    setPyq({
                      mode,
                      ...(mode === "off" && !pyq.paperTypes.length
                        ? { paperTypes: [paperTypes[0]] }
                        : {}),
                    })
                  }
                >
                  {label}
                </button>
              ))}
            </div>
            {pyq.mode !== "off" && (
              <div className="grid gap-3 mt-3">
                <p>
                  Reconstructed practice, never verified past-paper text. Years
                  describe the requested pattern. Odd question counts round up.
                </p>
                <div className="grid sm:grid-cols-2 gap-3">
                  <label>
                    Board
                    <select
                      value={style.board}
                      onChange={(e) =>
                        update({ board: e.target.value as PaperStyle["board"] })
                      }
                    >
                      {["CBSE", "ICSE", "State Board"].map((v) => (
                        <option key={v}>{v}</option>
                      ))}
                    </select>
                  </label>
                  <label>
                    Year range
                    <select
                      value={pyq.yearRange}
                      onChange={(e) =>
                        setPyq({
                          yearRange: Number(
                            e.target.value,
                          ) as typeof pyq.yearRange,
                        })
                      }
                    >
                      {[3, 5, 10].map((y) => (
                        <option key={y} value={y}>
                          Last {y} Years ({2027 - y}–2026)
                        </option>
                      ))}
                    </select>
                  </label>
                </div>
                <strong>Paper types</strong>
                {paperTypes.map((type) => {
                  const checked = pyq.paperTypes.includes(type);
                  return (
                    <label
                      key={type}
                      className="flex items-center gap-2 font-normal"
                    >
                      <input
                        type="checkbox"
                        className="size-4 accent-primary"
                        checked={checked}
                        onChange={() =>
                          setPyq({
                            paperTypes: checked
                              ? pyq.paperTypes.filter((v) => v !== type)
                              : [...pyq.paperTypes, type],
                          })
                        }
                      />
                      {type}
                    </label>
                  );
                })}
                {!pyq.paperTypes.length && (
                  <p role="alert">Choose at least one paper type.</p>
                )}
              </div>
            )}
          </fieldset>
          <fieldset>
            <legend>
              <BookOpen size={16} />
              Reference book preference
            </legend>
            <p>
              {settings.subject} · Class {settings.grade} · Pick up to two
              titles
            </p>
            <div className="style-options mt-3">
              {availableBooks(
                settings.subject,
                settings.grade,
                settings.subjectConfig,
              ).map((title) => {
                const checked = books.selectedBooks.includes(title);
                return (
                  <button
                    key={title}
                    type="button"
                    aria-pressed={checked}
                    disabled={!checked && books.selectedBooks.length >= 2}
                    onClick={() =>
                      setBooks({
                        selectedBooks: checked
                          ? books.selectedBooks.filter((b) => b !== title)
                          : [...books.selectedBooks, title],
                      })
                    }
                  >
                    {checked && <Check size={14} />}
                    {title}
                  </button>
                );
              })}
            </div>
            <label className="block mt-4">
              Custom Book / Coaching Module
              <input
                maxLength={80}
                value={books.customBook}
                onChange={(e) =>
                  setBooks({ customBook: e.target.value }, false)
                }
                onBlur={() => setBooks({ customBook: books.customBook.trim() })}
                placeholder="Selina Concise Physics or Allen Module"
              />
            </label>
          </fieldset>
          <fieldset>
            <legend>Book alignment intensity</legend>
            <div className="style-options">
              {(["light", "heavy"] as const).map((intensity) => (
                <button
                  key={intensity}
                  type="button"
                  aria-pressed={intensity === books.intensity}
                  onClick={() => setBooks({ intensity })}
                >
                  {intensity === "heavy"
                    ? "Heavy Focus (75%+)"
                    : "Light Inspiration"}
                </button>
              ))}
            </div>
            <p>
              Titles guide style and rigor. Custom titles are included in
              requests and share links. Leave personal information out.
            </p>
          </fieldset>
        </section>
      )}
    </>
  );
}

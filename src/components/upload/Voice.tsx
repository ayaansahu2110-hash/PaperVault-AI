import { useState, useRef, useEffect } from "react";
import { Mic, Square } from "lucide-react";
interface Dictation {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  start(): void;
  stop(): void;
  abort(): void;
  onresult: (event: {
    results: ArrayLike<{ 0: { transcript: string } }>;
  }) => void;
  onerror: (event: { error: string }) => void;
  onend: () => void;
}
type Engine = new () => Dictation;
type Props = {
  text: string;
  change: (s: string) => void;
  file?: File;
  choose: (f?: File) => void;
  recording: boolean;
  setRecording: (value: boolean) => void;
};
export function Voice({
  text,
  change,
  file,
  choose,
  recording,
  setRecording,
}: Props) {
  // Voice is mounted only after the student opens this tab.
  const api =
    typeof window === "undefined"
      ? undefined
      : (window as Window & {
          SpeechRecognition?: Engine;
          webkitSpeechRecognition?: Engine;
        });
  const Recognition = api?.SpeechRecognition ?? api?.webkitSpeechRecognition;
  const active = useRef<Dictation | null>(null);
  const [warning, warn] = useState("");
  const player = useRef<HTMLAudioElement>(null);
  useEffect(
    () => () => {
      const mic = active.current;
      active.current = null;
      mic?.abort();
    },
    [],
  );
  useEffect(() => {
    if (!file || !player.current) return;
    const src = URL.createObjectURL(file);
    player.current.src = src;
    return () => URL.revokeObjectURL(src);
  }, [file]);
  function start() {
    if (!Recognition || active.current) return;
    warn("");
    try {
      const mic = new Recognition();
      active.current = mic;
      mic.continuous = true;
      mic.interimResults = true;
      mic.lang = "en-IN";
      mic.onresult = (e) => {
        if (active.current !== mic) return;
        change(
          [text, ...Array.from(e.results, (r) => r[0].transcript)]
            .join(" ")
            .trim(),
        );
      };
      mic.onend = () => {
        if (active.current === mic) {
          active.current = null;
          setRecording(false);
        }
      };
      mic.onerror = (e) => {
        if (active.current !== mic) return;
        active.current = null;
        warn(
          "Dictation stopped (" +
            e.error +
            "). Check microphone access or use an audio file.",
        );
        setRecording(false);
      };
      setRecording(true);
      mic.start();
    } catch {
      active.current = null;
      setRecording(false);
      warn("Unable to start dictation. Try an audio file.");
    }
  }
  return (
    <div className="space-y-4">
      {!Recognition && (
        <p role="status" className="rounded-xl p-3 border">
          Speech recognition is unavailable in this browser. Type your
          transcript below or play a saved note while you type.
        </p>
      )}
      <div className="flex items-center gap-4 flex-wrap">
        <button
          className="btn"
          disabled={!Recognition}
          onClick={() => {
            if (!recording) return start();
            try {
              active.current?.stop();
            } catch {
              active.current = null;
              setRecording(false);
              warn("Recording ended. Check your transcript below.");
            }
          }}
        >
          {recording ? (
            <>
              <Square />
              Stop recording
            </>
          ) : (
            <>
              <Mic />
              Start recording
            </>
          )}
        </button>
        {recording && (
          <span className="wave" role="status">
            Listening{" "}
            {Array.from({ length: 16 }, (_, i) => (
              <i key={i} style={{ animationDelay: -i * 0.17 + "s" }} />
            ))}
          </span>
        )}
      </div>
      <p className="text-muted text-xs">
        Your browser may send speech to its recognition service. Speak clearly
        and pause between questions.
      </p>
      <label className="block">
        Play a saved audio note
        <input
          className="block mt-2 w-full"
          disabled={recording}
          type="file"
          accept=".mp3,.wav,.m4a,.webm,.ogg"
          onChange={(e) => choose(e.target.files?.[0])}
        />
      </label>
      {file && <audio className="w-full" controls ref={player} />}
      <p className="text-muted text-xs">
        Audio files play on your device. Only the transcript is submitted for
        sorting.
      </p>
      <textarea
        className="w-full"
        rows={5}
        disabled={recording}
        aria-label="Live transcript"
        value={text}
        placeholder="Live transcript appears here. You can edit it before sorting."
        onChange={(e) => change(e.target.value)}
      />
      {warning && <p role="alert">{warning}</p>}
    </div>
  );
}

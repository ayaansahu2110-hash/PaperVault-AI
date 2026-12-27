import { Check, LoaderCircle, ScanLine } from "lucide-react";
const steps = [
  "Extracting questions",
  "Identifying Subject & Chapter",
  "Tagging Difficulty & Misconception",
  "Saving to Folders",
];
export function AutoSortStatus({
  step,
  preview,
  label,
}: {
  step: number;
  preview: string;
  label: string;
}) {
  return (
    <div role="status" className="flex items-center gap-8 flex-wrap p-3">
      <div
        className="scan"
        style={{
          backgroundImage: preview ? 'url("' + preview + '")' : undefined,
        }}
      >
        {!preview && <ScanLine size={46} />}
      </div>
      <div className="space-y-4 min-w-0 max-w-full">
        <h2>Auto-sorting your questions</h2>
        <p className="text-muted text-sm max-w-72 truncate">{label}</p>
        {steps.map((s, i) => (
          <div
            className={
              "flex items-center gap-3 " +
              (i === step ? "text-[var(--accent)] font-semibold" : "text-muted")
            }
            key={s}
          >
            {i < step ? (
              <Check size={18} className="text-easy" />
            ) : i === step ? (
              <LoaderCircle size={18} className="animate-spin" />
            ) : (
              <span className="size-[18px] rounded-full border" />
            )}
            {s}
          </div>
        ))}
      </div>
    </div>
  );
}

import type { Question } from "@/lib/types";
export function SourceTags({ q }: { q: Question }) {
  if (!q.pyqTag && !q.bookSource) return null;
  return (
    <span
      className="source-tags"
      title="Reconstructed style, not a verified original"
    >
      {q.pyqTag && <span>{q.pyqTag}</span>}
      {q.bookSource && <span>{q.bookSource}</span>}
    </span>
  );
}

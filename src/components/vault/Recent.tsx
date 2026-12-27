import {
  FileText,
  ImageIcon,
  AudioLines,
  AlignLeft,
  CheckCheck,
  ChevronRight,
} from "lucide-react";
import Link from "next/link";
import { subjectStyle } from "@/lib/subjects";
import { type Batch } from "@/lib/types";
import { useVault } from "../Shell";
import { Badge } from "../ui";
const icons = {
  pdf: FileText,
  image: ImageIcon,
  voice: AudioLines,
  text: AlignLeft,
};
function elapsed(date: string) {
  const hours = Math.max(
    0,
    Math.floor(
      ((Date.parse(date) < 0 ? 0 : Date.now()) - Date.parse(date)) / 3600000,
    ),
  );
  return hours === 0
    ? "Just now"
    : hours < 24
      ? hours + "h ago"
      : hours < 48
        ? "Yesterday"
        : Math.floor(hours / 24) + "d ago";
}
export function Recent({ batches }: { batches: Batch[] }) {
  const { data } = useVault();
  if (!batches.length)
    return (
      <div className="card p-6 text-muted">
        No uploads yet.{" "}
        <Link className="quiet mt-2" href="/upload">
          Try a sample worksheet →
        </Link>
      </div>
    );
  return (
    <div className="card overflow-hidden">
      <div className="row labels">
        <span>File name</span>
        <span>Subject</span>
        <span>Questions</span>
        <span>Status</span>
        <span>Uploaded</span>
      </div>
      {batches.map((b) => {
        const Icon = icons[b.kind],
          questions = data.questions.filter((q) => q.batchId === b.id),
          tags = [...new Set(questions.map((q) => q.subject))];
        return (
          <Link className="row" href={"/vault?batch=" + b.id} key={b.id}>
            <div className="flex gap-3 items-center min-w-0">
              <span className={"file " + b.kind}>
                <Icon size={18} />
              </span>
              <span className="truncate font-medium">{b.name}</span>
            </div>
            <span
              className="subject"
              style={subjectStyle(tags[0] ?? "General", data.subjects)}
            >
              {tags.length === 1 ? tags[0] : "Mixed"}
            </span>
            <span className="font-mono">{questions.length}</span>
            <span>
              <Badge>
                <CheckCheck size={15} />
                Auto-sorted
              </Badge>
            </span>
            <span className="text-muted">{elapsed(b.createdAt)}</span>
            <ChevronRight size={16} className="text-muted" />
          </Link>
        );
      })}
    </div>
  );
}

import { CloudUpload, FileCheck2 } from "lucide-react";
import { useState } from "react";
export function Dropzone({
  file,
  choose,
}: {
  file?: File;
  choose: (f?: File) => void;
}) {
  const [over, setOver] = useState(false);
  return (
    <label
      className={"drop " + (over ? "drag" : "")}
      onDragOver={(e) => {
        e.preventDefault();
        setOver(true);
      }}
      onDragLeave={() => setOver(false)}
      onDrop={(e) => {
        e.preventDefault();
        setOver(false);
        choose(e.dataTransfer.files[0]);
      }}
    >
      <input
        type="file"
        className="sr-only"
        aria-label="Worksheet"
        accept=".pdf,.jpg,.jpeg,.png"
        onChange={(e) => choose(e.target.files?.[0])}
      />
      <span className="upload-icon">
        {file ? <FileCheck2 /> : <CloudUpload />}
      </span>
      <strong>{file ? file.name : "Drop your worksheet here"}</strong>
      <span className="text-muted">
        {file ? (
          "Click to replace file"
        ) : (
          <>
            or <b className="text-[var(--accent)]">browse files</b> on your
            device
          </>
        )}
      </span>
      <small>PDF, PNG or JPG · Up to 8 MB</small>
    </label>
  );
}

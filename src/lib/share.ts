import { strToU8, strFromU8, zlibSync, unzlibSync } from "fflate";
import type { Paper } from "./types";
import { paperSchema } from "./backup";
// Snapshot the actual outputs, not just the request to a nondeterministic provider.
// A fragment keeps long exam payloads below typical HTTP request-line limits.
export function shareCode(paper: Paper) {
  const { title, origin, minutes, questions, alternatives, style } = paper;
  const bytes = strToU8(
    JSON.stringify(
      paperSchema.parse({
        title,
        origin,
        minutes,
        questions,
        alternatives,
        style,
        subjectConfig: paper.subjectConfig,
      }),
    ),
  );
  if (bytes.length > 1000000)
    throw Error("Paper too large to share. Try a smaller selection.");
  const code = btoa(
    Array.from(zlibSync(bytes, { level: 9 }), (b) =>
      String.fromCharCode(b),
    ).join(""),
  )
    .replaceAll("+", "-")
    .replaceAll("/", "_")
    .replace(/=+$/, "");
  return (
    "/test?shared=" +
    code.slice(0, 3600) +
    (code.length > 3600 ? "#" + code.slice(3600) : "")
  );
}
export function readCode(code: string): Paper {
  if (!/^[\w-]{1,1400000}$/.test(code)) throw Error("Invalid code");
  const bytes = Uint8Array.from(
    atob(code.replaceAll("-", "+").replaceAll("_", "/")),
    (c) => c.charCodeAt(0),
  );
  const raw = unzlibSync(bytes, { out: new Uint8Array(1000001) });
  if (raw.length > 1000000) throw Error("Invalid code");
  return paperSchema.parse(JSON.parse(strFromU8(raw)));
}

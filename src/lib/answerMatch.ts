import type { Question } from "./types";

// Match complete final results only. Never award credit for an intermediate
// number appearing somewhere in a derivation or one part of a multi-part key.
function clean(text: string) {
  return text
    .trim()
    .replace(/[−–]/g, "-")
    .replace(/[$]/g, "")
    .replace(/\\(?:left|right)/g, "")
    .replace(/\\(?:text|mathrm)\{([^{}]+)\}/g, "$1")
    .replace(/\\(?:d?frac)\{(-?\d+)\}\{(\d+)\}/g, "$1/$2")
    .replace(/\\(?:times|cdot)|[×·]/g, "*")
    .replace(/\\pm/g, "±")
    .replace(/\\Omega/g, "Ω")
    .replace(/\\[,;!]/g, " ")
    .replace(/\^\{(\d+)\}/g, "^$1")
    .replace(/²/g, "^2")
    .replace(/³/g, "^3")
    .replace(/\s+/g, " ")
    .trim()
    .replace(/[.;]$/, "")
    .replace(/^(?:the )?(?:final )?(?:answer|result)(?: is|:)\s*/i, "");
}
const units: Record<string, [string, number]> = {
  m: ["length", 1],
  cm: ["length", 0.01],
  mm: ["length", 0.001],
  km: ["length", 1000],
  s: ["time", 1],
  min: ["time", 60],
  h: ["time", 3600],
  kg: ["mass", 1],
  g: ["mass", 0.001],
  mg: ["mass", 0.000001],
  A: ["current", 1],
  mA: ["current", 0.001],
  V: ["voltage", 1],
  mV: ["voltage", 0.001],
  W: ["power", 1],
  kW: ["power", 1000],
  J: ["energy", 1],
  kJ: ["energy", 1000],
  "m/s": ["speed", 1],
  "km/h": ["speed", 1 / 3.6],
  Ω: ["resistance", 1],
  kΩ: ["resistance", 1000],
};
const aliases: Record<string, string> = {
  metre: "m",
  meter: "m",
  centimetre: "cm",
  centimeter: "cm",
  second: "s",
  sec: "s",
  minute: "min",
  hour: "h",
  gram: "g",
  kilogram: "kg",
  milliampere: "mA",
  milliamp: "mA",
  millimetre: "mm",
  millimeter: "mm",
  kilometre: "km",
  kilometer: "km",
  amp: "A",
  ampere: "A",
  volt: "V",
  watt: "W",
  joule: "J",
  ohm: "Ω",
  degree: "°",
  newton: "N",
  hertz: "Hz",
  mole: "mol",
  percent: "%",
};
function unitKey(unit: string) {
  const word = unit.toLowerCase().replace(/s$/, "");
  const symbol = Object.hasOwn(aliases, word) ? aliases[word] : unit;
  return Object.hasOwn(units, symbol) ? units[symbol] : ([symbol, 1] as const);
}
function quantity(text: string) {
  const match = text
    .trim()
    .match(
      /^([+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:e[+-]?\d+)?)(?:\s*\/\s*(\d+))?\s*([a-zA-ZΩμ°%]+(?:\/[a-zA-Z]+)?(?:\^[23])?)?$/,
    );
  if (!match) return;
  const [unit, factor] = unitKey(match[3] || "");
  const value = (Number(match[1]) / Number(match[2] ?? 1)) * factor;
  if (Number.isFinite(value)) return { value, unit };
}
function finalResult(text: string, model = false) {
  const conclusion = text
    .split(
      /(?:\s+(?:gives|so|thus|hence|therefore)\s+|[,.]\s+(?:so|thus|hence|therefore)\s+|⇒|\\Rightarrow)/i,
    )
    .at(-1)!
    .trim();
  const assignment = conclusion.match(/^([a-zA-Z](?:_?\d+)?)\s*=\s*(.+)$/);
  let value = assignment?.[2] ?? conclusion;
  if (
    model &&
    value.includes("=") &&
    !/[;,]|\b(?:and|or)\b/i.test(value) &&
    (assignment || /^[\d.() +*/-]+=/.test(value))
  )
    value = value.split("=").at(-1)!.trim();
  const pair = value.match(/^±\s*(\d+(?:\.\d+)?)$/);
  if (pair) value = pair[1] + ", -" + pair[1];
  const parts = value
    .replace(/^\{(.+)\}$/, "$1")
    .split(/\s*(?:,|;|\bor\b|\band\b)\s*/i);
  const numbers = [];
  for (const part of parts) {
    const repeated = part.match(/^([a-zA-Z])\s*=\s*(.+)$/);
    if (repeated && repeated[1] !== assignment?.[1]) return;
    const number = quantity(repeated?.[2] ?? part);
    if (!number) return;
    numbers.push(number);
  }
  return {
    variable: assignment?.[1],
    numbers: numbers.sort((a, b) => a.value - b.value),
  };
}
function formula(s: string) {
  return s.replace(/\s+/g, "").replace(/([a-zA-Z0-9)])\*(?=[a-zA-Z(])/g, "$1");
}
function keyTerms(s: string) {
  return s
    .toLowerCase()
    .replace(/\b(?:a|an|the|is|are)\b/g, " ")
    .replace(/[,.:]/g, " ")
    .trim()
    .replace(/\s+/g, " ");
}
export function equivalent(q: Question, expected: string, input: string) {
  const answer = clean(expected),
    given = clean(input);
  if (!answer || !given || q.options?.length) return false;
  if (answer === given) return true;
  if (q.questionType === "Case-Study") return false;
  if (
    /^[\w\s^=+*/().-]+$/.test(answer) &&
    /[=^+\-*/\d]/.test(answer) &&
    formula(answer) === formula(given)
  )
    return true;
  const model = finalResult(answer, true),
    student = finalResult(given);
  if (model && student) {
    if (
      model.variable &&
      student.variable &&
      model.variable !== student.variable
    )
      return false;
    return (
      model.numbers.length === student.numbers.length &&
      model.numbers.every(({ value, unit }, i) => {
        const other = student.numbers[i];
        return (
          unit === other.unit &&
          Math.abs(value - other.value) <=
            1e-9 * Math.max(Math.abs(value), Math.abs(other.value))
        );
      })
    );
  }
  const namedUnit = answer.match(/^([a-z]+)\s*\(([A-Za-zΩ]+)\)$/i);
  if (
    namedUnit &&
    aliases[namedUnit[1].toLowerCase()] === namedUnit[2] &&
    (given === namedUnit[2] ||
      given.toLowerCase() === namedUnit[1].toLowerCase())
  )
    return true;
  // Preserve ordering and negation. Equivalent prose still needs human review.
  if (
    /^[a-z ,.:]+$/i.test(answer) &&
    answer.length > 2 &&
    /^[a-z ,.:]+$/i.test(given)
  ) {
    const terms = keyTerms(answer);
    return !!terms && terms === keyTerms(given);
  }
  return false;
}

// Keep quantities bound to their labels. A valid length cannot substitute for width.
function dimensions(text: string) {
  const labels = new Map<string, string>();
  for (const hit of text.matchAll(
    /\b(width|length|w|l)\s*(?:is|=|:)\s*([+-]?(?:\d*\.)?\d+\s*(?:mm|cm|km|m|(?:centi|milli|kilo)?met(?:re|er)s?))\b(?!\^)/gi,
  )) {
    labels.set(hit[1][0].toLowerCase(), hit[2]);
  }
  return labels;
}
function same(a: string, b?: string) {
  const x = quantity(a),
    y = b ? quantity(b) : undefined;
  return (
    !!x &&
    !!y &&
    x.unit === y.unit &&
    Math.abs(x.value - y.value) <=
      1e-9 * Math.max(Math.abs(x.value), Math.abs(y.value))
  );
}
function credit(max: number, n: number, total: number) {
  return Math.round((2 * max * n) / total) / 2;
}
const comparison =
  /^(.+?)\.\s*(?:the )?(?:proposed result|estimate|reported value).*?\bis\s+(.+?)\s+too\s+(high|low)\b/i;
function compareEstimate(model: RegExpMatchArray, given: string, max: number) {
  const [, target, error, direction] = model;
  const conclusion = given
    .split(/[.;]\s+|,\s*(?:so|therefore)\s+/i)
    .find((s) =>
      /too (?:high|low)|(?:over|under)estimate|(?:high|low) by/i.test(s),
    );
  // A comma can separate a result from its error, as in "39, 3 too low".
  // Require a comparison cue so a list of guesses cannot earn result marks.
  const first = given.split(
    /[.;]\s+|,\s*(?:the |it |which |(?=[+-]?\d+(?:\.\d+)?(?:\s*[a-zA-ZΩ°/]+)?\s+too\s+(?:low|high)\b))/i,
  )[0];
  const value = first
    .split(/=|:\s*|\bis\b|\bgives\b/i)
    .at(-1)!
    .trim();
  const result = same(target, value);
  if (!conclusion) return result ? credit(max, 3, 5) : 0;
  const delta =
    conclusion.match(
      /([+-]?\d+(?:\.\d+)?(?:\s*[a-zA-ZΩ°/]+)?)\s+too\s+(high|low)\b/i,
    ) ??
    conclusion.match(
      /(?:overestimate|underestimate|high|low)\s+by\s+([+-]?\d+(?:\.\d+)?(?:\s*[a-zA-ZΩ°/]+)?)/i,
    );
  const sense = /too high|overestimate|high by/i.test(conclusion)
    ? "high"
    : "low";
  const directionOK =
    !!delta &&
    sense === direction.toLowerCase() &&
    !/\b(?:not|never)\b/i.test(conclusion);
  return credit(
    max,
    (result ? 3 : 0) +
      (delta && same(error, delta[1]) ? 1 : 0) +
      (directionOK ? 1 : 0),
    5,
  );
}
// Score independent ideas only for concepts with known equivalent expressions.
const ideas: Record<string, RegExp[]> = {
  Bile: [
    /\b(?:neutrali[sz]\w*|alkalin\w*)\b.*\b(?:acid\w*|chyme)\b|\b(?:acid\w*|chyme)\b.*\bneutrali[sz]\w*/i,
    /\bemulsif\w*\b.*\b(?:fats?|lipids?)\b|\b(?:fats?|lipids?)\b.*(?:emulsif|droplet)|break\w* .*fats? .*droplet/i,
  ],
  "Oxidising agent": [
    /\b(?:CuO|copper\s*(?:\(II\)\s*)?oxide)\b/i,
    /(?:CuO|copper\s*(?:\(II\)\s*)?oxide|it)\s+(?:(?:itself|is|gets)\s+)*(?:reduced|loses oxygen|gives (?:up )?oxygen|supplies oxygen|oxidis\w* hydrogen|oxidiz\w* hydrogen)/i,
  ],
  "Image formation": [
    /(?:centre|center) of curvature|\bat c\b/i,
    /\breal\b/i,
    /\binverted\b|upside down/i,
    /(?:same|equal) size|as (?:large|big) as/i,
  ],
};
export function writtenCredit(q: Question, expected: string, raw: string) {
  const model = clean(expected),
    given = clean(raw);
  if (!given || !model || q.questionType === "Case-Study") return 0;
  const dims = dimensions(model);
  if (dims.size === 2) {
    const answers = dimensions(given);
    return credit(
      q.marks,
      [...dims].filter(([key, v]) => same(v, answers.get(key))).length,
      2,
    );
  }
  const claim = model.match(comparison);
  if (claim) return compareEstimate(claim, given, q.marks);
  if (/\b(?:not|never|no|cannot|doesn't|isn't)\b/i.test(given)) return 0;
  const criteria = Object.hasOwn(ideas, q.concept)
    ? ideas[q.concept]
    : undefined;
  if (criteria && criteria.every((pattern) => pattern.test(model)))
    return credit(
      q.marks,
      criteria.filter((pattern) => pattern.test(given)).length,
      criteria.length,
    );
  return 0;
}

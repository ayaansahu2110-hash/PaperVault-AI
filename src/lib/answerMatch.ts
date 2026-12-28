import type { Question } from "./types";

// Compare complete conclusions. Keep units for conversion if both sides supply them.
function clean(text: string) {
  return text
    .trim()
    .replace(/[−–]/g, "-")
    .replace(/(?:₹|\bRs\.)\s*(?=\d)/gi, "")
    .replace(/(\d)\s*(?:₹|Rs\.?|sq\.?\s*units?)$/i, "$1")
    .replace(/(\d),(?=\d{3}(?!\d))/g, "$1")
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
  "m^2": ["area", 1],
  "cm^2": ["area", 0.0001],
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
  const raw = Number(match[1]) / Number(match[2] ?? 1);
  const value = raw * factor;
  if (Number.isFinite(value)) return { raw, value, unit };
}
type Quantity = NonNullable<ReturnType<typeof quantity>>;
function matches(a: Quantity, b: Quantity) {
  const convert = !!a.unit && !!b.unit;
  if (convert && a.unit !== b.unit) return false;
  // An omitted unit is fine, but a variable in an expression such as 3x
  // must not be mistaken for a unit that the student can simply drop.
  const unit = a.unit || b.unit;
  if (!convert && unit && !knownUnits.has(unit)) return false;
  const x = convert ? a.value : a.raw,
    y = convert ? b.value : b.raw;
  return Math.abs(x - y) <= 1e-9 * Math.max(Math.abs(x), Math.abs(y));
}
const knownUnits = new Set([
  ...Object.values(units).map(([dimension]) => dimension),
  ...Object.values(aliases),
  "°",
  "%",
  "m/s^2",
  "cm^3",
  "m^3",
]);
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
      model.numbers.every((v, i) => matches(v, student.numbers[i]))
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
    /\b(width|length|w|l)\s*(?:is|=|:)\s*([+-]?(?:\d*\.)?\d+\s*(?:mm|cm|km|m|(?:centi|milli|kilo)?met(?:re|er)s?)?)\b(?!\^)/gi,
  )) {
    labels.set(hit[1][0].toLowerCase(), hit[2]);
  }
  return labels;
}
function same(a: string, b?: string) {
  const x = quantity(a),
    y = b ? quantity(b) : undefined;
  return !!x && !!y && matches(x, y);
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
  if (!given || !model) return 0;
  const parts = splitParts(model);
  if (parts.size >= 2) return partCredit(q, parts, splitParts(given));
  const variables = assignments(model);
  if (variables.size > 1) {
    const answers = assignments(given);
    return credit(
      q.marks,
      [...variables].filter(([key, value]) => same(value, answers.get(key)))
        .length,
      variables.size,
    );
  }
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
  return derivationCredit(q, model, given);
}

function splitParts(text: string) {
  const parts = new Map<string, string>();
  const tokens = text.split(/(?:^|\s|(?<=\.))\(([a-h])\)\s*/i);
  for (let i = 1; i < tokens.length; i += 2) {
    const key = tokens[i].toLowerCase();
    parts.set(key, parts.has(key) ? "" : clean(tokens[i + 1]));
  }
  return parts;
}

function assignments(text: string) {
  const values = new Map<string, string>();
  for (const match of text.matchAll(
    /\b([a-zA-Z](?:_?\d+)?)\s*=\s*([+-]?(?:\d*\.)?\d+(?:\s*\/\s*\d+)?(?:\s*(?!and\b|or\b)[a-zA-ZΩ°%]+)?)(?=\s*(?:[,;.]|\band\b|\bor\b|$))/gi,
  )) {
    values.set(match[1], match[2]);
  }
  return values;
}

// Use ordered keywords, including numerals, so reversing a misconception or
// swapping two row numbers does not satisfy the same marking point.
function evidence(text: string): string[] {
  return (
    text
      .toLowerCase()
      .replace(
        /\b(?:the|a|an|is|was|of|in|to|for|by|from|and|using|use|finding|found|error|mistake|instead|taking|that|it|are)\b/g,
        " ",
      )
      .replace(/\bsix\b/g, "6")
      .replace(/\bfirst\b/g, "1")
      .replace(/\bthird\b/g, "3")
      .match(/\p{L}+|\d+(?:\.\d+)?/gu) ?? []
  );
}
function supports(expected: string, given: string) {
  if (!given || /\b(?:not|never|cannot|no|isn't)\b/i.test(given)) return false;
  const terms = evidence(expected),
    response = evidence(given);
  if (!terms.length || !terms.some((t) => t.length > 2)) return false;
  let i = 0;
  for (const word of response) if (word === terms[i]) i++;
  return i === terms.length;
}

function partCredit(
  q: Question,
  model: Map<string, string>,
  student: Map<string, string>,
) {
  // Generated 4M cases have one principle, a two-mark calculation and a diagnosis.
  const boardCase = q.marks === 4 && model.size === 3 && model.has("b");
  let earned = 0;
  for (const [key, expected] of model) {
    const response = student.get(key);
    if (!response) continue;
    const result = finalResult(expected, true);
    if (
      equivalent(q, expected, response) ||
      (result
        ? conclusionMatches(q, expected, response)
        : supports(expected, response))
    ) {
      earned += boardCase && key === "b" ? 2 : 1;
    }
  }
  return credit(q.marks, earned, boardCase ? 4 : model.size);
}

function conclusionMatches(q: Question, model: string, given: string) {
  if (/\b(?:not|never|cannot|no|isn't)\b/i.test(given)) return false;
  const last = given
    .split(/[.;]\s+|\b(?:therefore|thus|hence|so|gives|yields)\b[,:]?\s*/i)
    .at(-1)!
    .trim();
  // Keep a variable attached to its value, and never search the working for
  // a coincidental match. Accept a final equation or labelled conclusion.
  const value = last
    .split(/\b(?:is|are|equals|have|has|totals?|becomes?)\s+|:\s*/i)
    .at(-1)!
    .replace(/\s+(seats?|rows?|students?|units?)$/i, "")
    .trim();
  if (equivalent(q, model, value)) return true;
  if (
    /^[^=]*(?:[+*/^-]|\d\s*[x×])[^=]*=/.test(value) &&
    !/^[a-z]_?\d*\s*=/i.test(value)
  )
    return equivalent(q, model, value.split("=").at(-1)!);
  return false;
}

function errorPoints(q: Question, model: string) {
  const rubric = (q.markingRubric ?? []).map((line) =>
    line.replace(/^\[[\d.]+M\]\s*/, ""),
  );
  const points: { value: string; reason: string }[] = [];
  for (const line of rubric) {
    const identify = line.match(/^Identify (.+?) in (.+?)\.$/i);
    const reject = line.match(
      /^Reject (.+?) because it results from (.+?)\. Conclude/i,
    );
    if (identify) points.push({ value: identify[2], reason: identify[1] });
    else if (reject) points.push({ value: reject[1], reason: reject[2] });
  }
  if (!points.length)
    for (const m of (model + " " + (q.explanation ?? "")).matchAll(
      /([+-]?\d+(?:\.\d+)?(?:\s+[a-zΩ]+)?) comes from (.+?)(?:\.\s|$)/gi,
    ))
      if (!points.some((p) => p.value === m[1]))
        points.push({ value: m[1], reason: m[2] });
  return points.slice(0, q.marks - 1);
}

function derivationCredit(q: Question, model: string, given: string) {
  const points = q.marks === 5 ? errorPoints(q, model) : [];
  if (points.length) {
    const clauses = given.split(
      /[.;]\s+|,?\s+and\s+(?=\d+\s+(?:comes|results|arises|is))/i,
    );
    const reasons = new Set<number>();
    let hits = 0;
    for (const point of points) {
      const index = clauses.findIndex(
        (line) =>
          evidence(line).includes(evidence(point.value)[0] ?? "") &&
          supports(point.reason, line),
      );
      if (index >= 0 && !reasons.has(index)) {
        reasons.add(index);
        hits++;
      }
    }
    const target = model.split(/\.\s/)[0];
    const work = clauses
      .filter(
        (line, i) =>
          !reasons.has(i) && !/\b(?:comes|results|arises) from\b/i.test(line),
      )
      .join(". ");
    const result = conclusionMatches(q, target, work);
    return hits + (result ? q.marks - points.length : 0);
  }
  const explained = model.match(
    /^(.+?)(?:,?\s+(?:because|since|as)\s+|\.\s+(?:This is )?(?:because|since)\s+)(.+)$/i,
  );
  if (explained && finalResult(explained[1], true)) {
    const [response, reason] = given.split(
      /,?\s+(?:because|since|as)\s+|\.\s+/i,
      2,
    );
    if (!conclusionMatches(q, explained[1], response)) return 0;
    return supports(explained[2], reason ?? "")
      ? q.marks
      : credit(q.marks, 3, 5);
  }
  if (!finalResult(model, true)) return 0;
  return conclusionMatches(q, model, given) ? q.marks : 0;
}

export function hasErrorRubric(q: Question) {
  return q.marks === 5 && errorPoints(q, clean(q.answer)).length > 0;
}

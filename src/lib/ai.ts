import {
  coreBooks,
  catalog,
  defaultSubjects,
  subjectName,
  subjectKey,
} from "./subjects";
import { cognitive, reasons } from "./learning";
import { referenceBank } from "./seedData";
import type { Subject, Extracted, Grade } from "./types";
import { kindOf, toQuestion } from "./questions";

export { generationPrompt } from "./generationPrompt";
export const sample = `Class 10 • Mixed practice
1. Solve x² − 7x + 12 = 0 by factorisation. [2 marks]
2. What is the SI unit of electric current? (A) Volt (B) Ampere (C) Ohm (D) Watt [1 mark]
3. Balance Fe + O₂ → Fe₂O₃. [1 mark]
4. Explain two roles of bile in digestion. [2 marks]`;

type Rule = [RegExp, Subject, string, string, string];
const schoolRules: Rule[] = [
  [
    /\b(?:accountancy|journalis(?:e|ing|ed)|journaliz(?:e|ing|ed)|journal entr(?:y|ies)|ledger|trial balance|carriage (?:in|out)wards?|(?:purchased|sold) goods|(?:on )?credit(?:ors?)?|debit|balance sheet|partnership|partner.s capital|goodwill|depreciation|current ratio|cash book|brs|bank reconciliation|bills? of exchange|share capital|debentures?|ratio analysis)\b/i,
    "Accountancy",
    "Journal Entries",
    "Double entry",
    "Identify the two accounts and check that total debits and credits agree.",
  ],
  [
    /elasticity|opportunity cost|demand curve|law of demand|national income|\bgdp\b|inflation|equilibrium price|marginal utility|supply curve/i,
    "Economics",
    "Demand",
    "Economic relationships",
    "Separate a change in quantity demanded from a shift in demand.",
  ],
  [
    /business studies|fayol|management princi|principles? of management|unity of command|delegation|marketing mix|scientific management|organising|staffing/i,
    "Business Studies",
    "Principles of Management",
    "Management decisions",
    "Link the principle to the evidence in the business case.",
  ],
  [
    /sanskrit|संस्कृत|शब्दरूप|धातुरूप|सन्धि|विभक्त|पठति|लकार|लिखत|अनुवादं|गच्छति|कः|किम्|श्लोक/i,
    "Sanskrit",
    "व्याकरणम्",
    "शब्दरूप",
    "Check case, number and verb agreement.",
  ],
  [
    /bonjour|français|conjuguez|passé composé|les adjectifs?|adjectifs|écrivez|quelle? est|complétez|choisissez|au pluriel|être|avoir|french grammar|conjugate.*(?:être|avoir)|au féminin|en français/i,
    "French",
    "Grammaire",
    "Accord",
    "Check both gender and number before choosing the ending.",
  ],
  [
    /[\u0900-\u097f]|\bhindi\b|sparsh|sanchayan|kshitij/i,
    "Hindi",
    "व्याकरण",
    "भाषा और अर्थ",
    "प्रश्न में पूछे गए अर्थ और व्याकरणिक रूप पर ध्यान दें।",
  ],
  [
    /passive voice|active voice|reported speech|direct speech|indirect speech|\btense\b|subject.verb|adverb|adjective|preposition|synonym|antonym|metaphor|poet|stanza|alliteration|simile|formal letter|letter to the editor|first flight|literary device|prose|narrator/i,
    "English",
    "Grammar",
    "Language in context",
    "Use the sentence context and retain its original meaning.",
  ],
  [
    /nationalism|civil disobedience|dandi march|gandhi|non.cooperation|federalism|power sharing|democracy|constitution|monsoon|soil erosion|french revolution|industrial revolution|satyagraha|indian independence/i,
    "Social Science",
    "Nationalism in India",
    "Evidence and causes",
    "Distinguish a cause from the event and its consequences.",
  ],
  [
    /sql query|python program|binary search|foreign key|primary key|database management/i,
    "Computer Science / IT",
    "Databases",
    "Computing",
    "Test the proposed solution against the given inputs.",
  ],
  [
    /neural network|training data|machine learning|supervised learning/i,
    "Artificial Intelligence",
    "AI Project Cycle",
    "Model evaluation",
    "Separate examples used for learning from examples used for testing.",
  ],
];
function schoolRule(
  text: string,
  active: string[],
  header?: string,
): Rule | undefined {
  const lower = subjectKey(text);
  const words = new Set(lower.split(/[^\p{L}\p{M}\p{N}]+/u));
  const explicit = [...new Set([...active, ...catalog.map((c) => c.name)])]
    .sort((a, b) => b.length - a.length)
    .find((s) => {
      const key = subjectKey(s);
      return (
        lower.startsWith(key + ":") ||
        lower.startsWith(key + " -") ||
        (!catalog.some((c) => c.name === s) &&
          key.length > 2 &&
          (key.includes(" ") ? lower.includes(key) : words.has(key)))
      );
    });
  const rule = schoolRules.find(([p]) => p.test(text));
  if (header && !explicit && Object.hasOwn(coreBooks, header))
    return rules.find((r) => r[1] === header && r[0].test(text));
  let name = explicit ?? header ?? rule?.[1];
  if (!name) return;
  if (!explicit && !header && name === "Social Science") {
    const branch = /democracy|constitution|federalism|power sharing/i.test(text)
      ? "Political Science"
      : /monsoon|soil erosion/i.test(text)
        ? "Geography"
        : "History";
    if (active.includes(branch)) name = branch;
  }
  if (
    name === rule?.[1] ||
    (rule?.[1] === "Social Science" &&
      ["Geography", "History", "Political Science"].includes(name))
  ) {
    const chapters: [RegExp, string][] = [
      [/journalis|journaliz|journal entr/i, "Journal Entries"],
      [/trial balance/i, "Trial Balance"],
      [/bank reconciliation|\bbrs\b/i, "Bank Reconciliation"],
      [/cash book/i, "Cash Book"],
      [/depreciation/i, "Depreciation"],
      [/bills? of exchange/i, "Bills of Exchange"],
      [/debenture|share capital/i, "Company Accounts"],
      [/ledger/i, "Ledger"],
      [/partner|goodwill/i, "Partnership Fundamentals"],
      [/\bratio\b|balance sheet/i, "Financial Ratios"],
      [/national income|\bgdp\b/i, "National Income"],
      [/marketing mix/i, "Marketing"],
      [/adjectif/i, "Les Adjectifs"],
      [/poet|metaphor|simile|stanza|narrator/i, "Literature"],
      [/formal letter|letter to the editor/i, "Formal Writing"],
      [/power sharing|federalism|constitution|democracy/i, "Power Sharing"],
      [/monsoon|soil erosion/i, "Resources and Development"],
      [/french revolution/i, "The French Revolution"],
      [/industrial revolution/i, "The Industrial Revolution"],
      [/python|binary search/i, "Programming"],
    ];
    const chapter = chapters.find(([re]) => re.test(text))?.[1] ?? rule[2];
    return [
      rule[0],
      name,
      chapter,
      chapter === rule[2] ? rule[3] : chapter,
      chapter === rule[2]
        ? rule[4]
        : "Use the details given in the question to justify your answer.",
    ];
  }
  return [
    /./,
    name,
    "General",
    name,
    "Check the key terms and explain your reasoning.",
  ];
}
const rules: Rule[] = [
  [
    /\b(?:plant|animal) cells?\b|cell wall|cell membrane/i,
    "Biology",
    "The Cell",
    "Cell structure",
    "Distinguish the cell wall from the cell membrane.",
  ],
  [
    /\blinear equation|\bsolve\s+(?:for x\s*[:.]?\s*)?\d*x\s*[+-]\s*\d+\s*=\s*-?\d+/i,
    "Mathematics",
    "Linear Equations",
    "Inverse operations",
    "Perform the same operation on both sides.",
  ],
  [
    /differenti|\bderivative|calculus|dy\/dx/i,
    "Mathematics",
    "Differentiation",
    "Derivative",
    "Apply the chain rule to nested functions.",
  ],
  [
    /integrat|antiderivative/i,
    "Mathematics",
    "Integration",
    "Antiderivative",
    "Include a constant for indefinite integrals.",
  ],
  [
    /genotype|heterozyg|homozyg|test cross/i,
    "Biology",
    "Heredity",
    "Genetics",
    "Distinguish genotype from phenotype.",
  ],
  [
    /litmus|hydronium|\bpH\b|^(?!.*balance).*\b(?:hcl|h2so4)\b/i,
    "Chemistry",
    "Acids, Bases and Salts",
    "Acidity",
    "Check whether water is present.",
  ],
  [
    /quadratic|[a-z](?:²|\^2)|factoris|factoriz|discriminant/i,
    "Mathematics",
    "Quadratic Equations",
    "Roots",
    "Check each root in the original equation.",
  ],
  [
    /progression|sequence|\bAP\b|nth term|sum of (?:the )?first \d+ (?:natural|odd|even)/i,
    "Mathematics",
    "Arithmetic Progressions",
    "General term",
    "Count n − 1 steps to reach term n.",
  ],
  [
    /\b(?:sin|cos|tan)(?:\b|[A-Zθ])|trigonom/i,
    "Mathematics",
    "Trigonometry",
    "Ratios",
    "Identify the opposite side relative to the specified angle.",
  ],
  [
    /probability|dice|coin toss/i,
    "Mathematics",
    "Probability",
    "Outcomes",
    "Check that the outcomes are equally likely.",
  ],
  [
    /circle|triangle|area of|perimeter|pythagor|radius|volume of/i,
    "Mathematics",
    "Geometry",
    "Measurement",
    "Use square units for area.",
  ],
  [
    /mirror|lens|refrac|reflect|\blight\b|optics/i,
    "Physics",
    "Light",
    "Optics",
    "Keep focal length and object distance in the same units.",
  ],
  [
    /current|ohm|\bresist|voltage|electric|circuit|ampere|power/i,
    "Physics",
    "Electricity",
    "Circuits",
    "Distinguish potential difference from current.",
  ],
  [
    /force|newton|momentum|velocity|speed|motion|mass|gravity|acceleration/i,
    "Physics",
    "Motion and Forces",
    "Mechanics",
    "Track both magnitude and direction.",
  ],
  [
    /energy|heat|sound|frequency|magnet/i,
    "Physics",
    "Energy and Waves",
    "Energy",
    "Include units and check conversions.",
  ],
  [
    /photosynth|stomata|plant|blood|heart|digest|bile|respir|nutrition|kidney|nephron|enzyme|transpir/i,
    "Biology",
    "Life Processes",
    "Nutrition and transport",
    "Distinguish the site of the process from its function.",
  ],
  [
    /genetic|gene\b|mendel|heredity|allele|dna/i,
    "Biology",
    "Heredity",
    "Inheritance",
    "Dominant does not mean more common.",
  ],
  [
    /cell|nucleus|mitosis|mitochondr|osmosis/i,
    "Biology",
    "The Cell",
    "Cell structure",
    "Relate each organelle to its own function.",
  ],
  [
    /ecosystem|food chain|environment/i,
    "Biology",
    "Our Environment",
    "Ecology",
    "Food chain arrows indicate energy transfer.",
  ],
  [
    /acid|base\b|salt|\bpH\b|alkali|neutralis/i,
    "Chemistry",
    "Acids, Bases and Salts",
    "pH",
    "A lower pH means a higher hydrogen ion concentration.",
  ],
  [
    /metal|periodic|atomic|electron|element|proton/i,
    "Chemistry",
    "Elements",
    "Atomic structure",
    "Distinguish atomic number from mass number.",
  ],
  [
    /carbon|hydrocarbon|ethanol|methane/i,
    "Chemistry",
    "Carbon and Its Compounds",
    "Bonding",
    "Count the bonds to each carbon.",
  ],
  [
    /balance|chemical|oxide|reaction|oxid|reduc|h2o|mole|hydrogen|compound|electrolysis|decompos/i,
    "Chemistry",
    "Chemical Reactions",
    "Equations",
    "Balance coefficients without changing subscripts.",
  ],
  [
    /solve|equation|algebra|polynomial|simplify|find x|[+*=÷]/i,
    "Mathematics",
    "Algebra",
    "Equations",
    "Apply the same operation to both sides.",
  ],
];
const bank = referenceBank().questions;
const norm = (s: string) =>
  s
    .toLowerCase()
    .replace(/\s+/g, "")
    .replace(/[?.!]+$/, "");
// Retain option lines and continuations in their parent question.
function split(raw: string) {
  const clean = raw
    .replace(/\r/g, "")
    .replace(/^\[?\d{1,2}:\d\d[^\n]*?\]\s*[^:\n]+:\s*/gm, "")
    .replace(/[*_]{2,}/g, "")
    .replace(/^[ \t]*(?:\d{1,3}[.):](?!\d)|[-*])[ \t]*/gm, "§")
    .replace(
      /(?:^|\s)(?:q(?:uestion)?\s*[.:#-]?\s*\d+\s*[.):\-]?|[•▪])\s*/gi,
      "\n§",
    )
    // Only treat inline numbers after punctuation as list markers. A
    // terminal value such as "x + 2 = 7." must remain part of the equation.
    .replace(/([?!.\]])[ \t]+\d{1,3}[.):][ \t]*(?=[A-Za-z])/g, "$1\n§")
    .replace(
      /\?\s+(?=(?:what|why|how|when|which|who|solve|find|define|explain|calculate|state|describe)\b)/gi,
      "?\n",
    );
  const chunks: string[] = [];
  for (const part of clean.replace(/\n[ \t]*\n+/g, "\n§").split(/\n+/)) {
    const explicit = part.trim().startsWith("§");
    const line = part
      .trim()
      .replace(/^§+/, "")
      .trim()
      .replace(/^[-–*]\s+/, "");
    if (
      !line ||
      /^(?:class|grade)\s*\d+\s*(?:worksheet|practice|paper|maths?|mathematics|science|biology|chemistry|physics)$/i.test(
        line,
      ) ||
      /^(?:(?:class|grade)\s*\d+|section\s+[a-e]|(?:maths?|mathematics|physics|chemistry|biology)(?: worksheet)?|instructions?|worksheet|mixed practice)\s*[:.\-]*$/i.test(
        line,
      )
    )
      continue;
    const last = chunks.at(-1);
    if (
      last &&
      !explicit &&
      (/^(?:reason\b|r\s*[:.)]|\(?[a-d][.)]|ans(?:wer)?\s*[:.-]|\[?\d marks?\]?)/i.test(
        line,
      ) ||
        (!/[?!.\]]$/.test(last) &&
          /^[a-z$\\]/.test(line) &&
          !/^(what|why|how|solve|find|define|state|calculate|explain|name|describe|balance|which|prove)\b/i.test(
            line,
          )))
    )
      chunks[chunks.length - 1] += " " + line;
    else chunks.push(line);
  }
  return chunks;
}
// Solve only unambiguous, single-variable exercises with finite exact roots.
function solveEquation(stem: string) {
  const eq = stem
    .trim()
    .replace(/^(?:solve(?: for x)?|find (?:the )?roots of)\s*[:.]?\s*/i, "")
    .replace(/[.?]$/, "")
    .replace(/\s|\$/g, "")
    .replace(/[−–]/g, "-")
    .replace(/²|\^\{2\}/g, "^2");
  const linear = eq.match(/^(-?\d*)x([+-]\d+)?=(-?\d+)$/i);
  if (linear) {
    const a = Number(linear[1] === "-" ? -1 : linear[1] || 1),
      b = Number(linear[2] || 0),
      c = Number(linear[3]);
    if (a && [a, b, c, c - b].every(Number.isSafeInteger))
      return [
        "x = " +
          ((c - b) % a
            ? (c - b) * Math.sign(a) + "/" + Math.abs(a)
            : (c - b) / a),
        "Subtract " + b + " from each side and divide by " + a + ".",
      ];
  }
  const quadratic = eq.match(/^x\^2([+-]\d+)x([+-]\d+)=0$/i);
  if (quadratic) {
    const b = Number(quadratic[1]),
      c = Number(quadratic[2]),
      d = b * b - 4 * c;
    if (Number.isSafeInteger(d) && Number.isInteger(Math.sqrt(d))) {
      const x = (-b - Math.sqrt(d)) / 2,
        y = -b - x;
      return [
        "x = " + x + (x === y ? "" : " or " + y),
        "The discriminant is " +
          d +
          ". Apply the quadratic formula and check the roots by substitution.",
      ];
    }
  }
}
export function parseLocal(
  raw: string,
  active = defaultSubjects.map((c) => c.name),
): Extracted[] {
  const names = [...new Set([...active, ...catalog.map((c) => c.name)])];
  let header: string | undefined;
  const classLevel = Number(
    raw.match(/(?:class|grade)\s*[:\-]?\s*(8|9|10|11|12)\b/i)?.[1] || 10,
  ) as Grade;
  return split(raw).flatMap((line) => {
    if (
      /^(?:(?:class|grade)\s*\d+\s+)?mixed (?:past )?(?:paper|worksheet|practice)$/i.test(
        line,
      )
    ) {
      header = undefined;
      return [];
    }
    const heading = subjectKey(
      line
        .replace(/^(?:(?:class|grade)\s*\d+|subject)\s*[:–-]?\s*/i, "")
        .replace(/(?: worksheet| paper)?\s*[:.-]*$/i, ""),
    );
    // General worksheet headings can contain mixed questions. Never create
    // an alias folder or force a title onto unrelated items.
    if (
      /^(?:maths?|mathematics|physics|chemistry|biology|science|general science|mixed subjects)$/i.test(
        heading,
      )
    ) {
      header = undefined;
      return [];
    }
    const declared =
      line.match(
        /^(?:subject\s*:\s*|(?:class|grade)\s*\d+\s+)([^?!.:]{2,80}?)(?:\s+worksheet|\s+paper)?$/i,
      )?.[1] ?? line.match(/^([^?!.:]{2,80})\s+worksheet$/i)?.[1];
    const label =
      names.find((s) => subjectKey(s) === heading) ??
      (declared &&
      subjectName.safeParse(declared).success &&
      !/mixed|practice|test|exam|section/i.test(declared)
        ? declared.trim()
        : undefined);
    if (label) {
      header = label;
      return [];
    }
    const markPattern =
      /(?:[[(]\s*|(?=\b))([1-5])\s*(?:marks?\b|pts?\b|m(?=\s*[\])]))\s*[\])]?/i;
    const [body, provided] = line
      .replace(markPattern, "")
      .split(/\s+ans(?:wer)?\s*[:.\-]\s*/i);
    const isCase = /case[ -]study|passage/i.test(body);
    const [stem, ...opts] = body.split(/\s+\(?[a-d][.)]\s*/i);
    const ar = body.match(
      /^(?:assertion|A)\s*(?:\(A\))?\s*[:.\-]\s*(.+?)\s+(?:reason|R)\s*(?:\(R\))?\s*[:.\-]\s*(.+)$/i,
    );
    const options = ar
      ? reasons
      : !isCase && opts.length > 1 && opts.every((o) => o.trim())
        ? opts.map((s) => s.trim())
        : undefined;
    const original = (!ar && options ? stem : body).trim();
    const questionText = original
      .replace(/^calc\.?\s+/i, "Calculate ")
      .replace(/\bresistantce\b/gi, "resistance")
      .replace(/^calculate resistance of /i, "Calculate resistance of ");
    if (!questionText || /^class\s*\d+$/i.test(questionText)) return [];
    const match = bank.find((q) =>
      ar
        ? q.assertionReason &&
          norm(q.assertionReason.assertion) === norm(ar[1]) &&
          norm(q.assertionReason.reason) === norm(ar[2])
        : !q.assertionReason && norm(q.prompt) === norm(questionText),
    );
    const rule =
      schoolRule(questionText, active, header) ??
      rules.find(([pattern]) => pattern.test(questionText)) ??
      // Currency alone is weak evidence. Give explicit subject rules priority.
      (!header &&
      /(?:₹|\bRs\.)\s*\d/i.test(questionText) &&
      !/profit|discount|interest|percentage|cost price/i.test(questionText)
        ? schoolRules[0]
        : undefined);
    const marks = Number(
      line.match(markPattern)?.[1] ||
        match?.marks ||
        (options
          ? 1
          : /case study|derive|prove/i.test(stem)
            ? 5
            : /explain|calculate|describe/i.test(stem)
              ? 3
              : /define|name|unit/i.test(stem)
                ? 1
                : 2),
    ) as Extracted["marks"];
    const fact = /pH of pure water\??$/i.test(stem.trim())
      ? [
          "7",
          "At 25 °C pure water has equal concentrations of hydrogen and hydroxide ions.",
        ]
      : /si unit of (?:electric )?current/i.test(stem)
        ? [
            options?.find((o) => /^ampere$/i.test(o)) ?? "Ampere (A)",
            "One ampere is one coulomb of charge per second.",
          ]
        : /^(?:define|what is) photosynthesis/i.test(stem)
          ? [
              "Green plants use light energy to form sugars from carbon dioxide and water, releasing oxygen.",
              "Chlorophyll absorbs the light energy.",
            ]
          : /^(?:state|define|what is) ohm/i.test(stem)
            ? [
                "V = IR",
                "At constant temperature, current through an ohmic conductor is proportional to potential difference.",
              ]
            : solveEquation(stem);
    const key = provided?.trim() || match?.answer || fact?.[0] || "";
    const subject = match?.subject || rule?.[1] || header || "Unclassified";
    const item: Extracted = {
      questionText: ar
        ? "Select the correct relationship."
        : isCase && opts.length
          ? body.slice(stem.length).trim()
          : questionText,
      assertionReason: ar ? { assertion: ar[1], reason: ar[2] } : undefined,
      bloomLevel: ar
        ? "Analyze"
        : (match?.bloomLevel ?? cognitive(questionText, marks)),
      casePassage: isCase && opts.length ? stem.trim() : match?.casePassage,
      socraticHints: match?.socraticHints,
      prerequisiteConcepts: match?.prerequisiteConcepts,
      markingRubric: marks === match?.marks ? match.markingRubric : undefined,
      options: options ?? match?.options,
      correctAnswer:
        options?.find((o) => norm(o) === norm(key.replace(/^x\s*=\s*/i, ""))) ??
        key,
      explanation:
        match?.explanation ||
        fact?.[1] ||
        (!match && !provided
          ? "Answer needs review. Add a verified solution using Edit."
          : ""),
      subject,
      chapter: match?.chapter || rule?.[2] || "Needs review",
      topic: match?.concept || rule?.[3] || "Unclassified",
      classLevel:
        !/(?:class|grade)\s*[:\-]?\s*(8|9|10|11|12)\b/i.test(raw) &&
        catalog.find((s) => s.name === subject)?.category === "Commerce"
          ? 11
          : classLevel,
      marks,
      difficulty:
        match?.difficulty ||
        (marks >= 4 ? "Hard" : marks === 1 ? "Easy" : "Medium"),
      questionType: ar
        ? "Assertion-Reason"
        : options
          ? "MCQ"
          : isCase
            ? "Case-Study"
            : match
              ? kindOf(match)
              : marks >= 4
                ? "Long"
                : "Short",
      misconceptionHint:
        match?.misconception ||
        rule?.[4] ||
        "Check the givens before choosing a method.",
      source: "uploaded",
    };
    if (questionText !== original) item.originalText = original;
    const milli = questionText.match(/(\d+(?:\.\d+)?)\s*mA\b/);
    if (
      milli &&
      !ar &&
      /\bresist|ohm|current|circuit|volt/i.test(questionText)
    ) {
      const amps = Number(milli[1]) / 1000;
      item.prerequisiteConcepts = [
        "Milliampere to ampere conversion",
        "Ohm’s law",
      ];
      item.socraticHints = [
        "Which unit of current does the formula require?",
        "Milli means one thousandth. Divide the current in mA by 1,000 before substitution.",
      ];
      item.misconceptionHint =
        "Convert " +
        milli[1] +
        " mA to " +
        amps +
        " A before using the formula. Using milliamperes directly introduces a factor of 1,000.";
      const volts = questionText.match(/(\d+(?:\.\d+)?)\s*V\b/);
      if (
        amps > 0 &&
        volts &&
        /calculate resistance of a resistor/i.test(questionText)
      ) {
        item.topic = "Ohm’s law";
        item.correctAnswer =
          provided?.trim() ||
          Number((Number(volts[1]) / amps).toPrecision(8)) + " Ω";
        item.explanation = "Use R = V/I with I = " + amps + " A.";
        if (marks === 3)
          item.markingRubric = [
            "[1M] Convert mA to A",
            "[1M] Substitute in R = V/I",
            "[1M] Give the resistance in ohms",
          ];
      }
    }
    const { socraticHints, prerequisiteConcepts, markingRubric } = toQuestion(
      item,
      "intake",
      0,
    );
    return [{ ...item, socraticHints, prerequisiteConcepts, markingRubric }];
  });
}

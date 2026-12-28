import { parseLocal } from "./ai";
import { capture, explain, type CoachInput, type CoachReply } from "./coach";
import { toQuestion } from "./questions";
import type { Extracted } from "./types";

const generic =
  "Try a single question such as “Solve 4x + 2 = 18”. I can also make a revision plan from Needs Review.";
const tips = [
  "Cover the worked example. Write the first step from memory, then compare it with your notes.",
  "Try a similar question without notes. Check each operation, including signs and units.",
  "Explain the method aloud, then repeat it tomorrow without reading the solution.",
];

function revision({ studentContext: s }: CoachInput): CoachReply {
  return {
    replyMarkdown: s.weakChapters.length
      ? "Your next revision session · Class " +
        s.classLevel +
        " " +
        s.board +
        "\n\n" +
        s.weakChapters
          .map(
            (w, i) =>
              i +
              1 +
              ". " +
              w.subject +
              " · " +
              w.chapter +
              " (" +
              w.count +
              " to review)\nFocus on " +
              w.topic +
              ". " +
              tips[i],
          )
          .join("\n\n")
      : "Your Needs Review folder is clear. Take a quick diagnostic in " +
        (s.activeSubjects[0] || "your chosen subject") +
        " to identify what to practise next.",
    studyTip:
      "In My Vault, open Needs Review and mark a question mastered only after you can solve it unaided.",
  };
}
function formula(input: CoachInput): CoachReply {
  const subject =
    input.studentContext.weakChapters[0]?.subject ||
    input.studentContext.activeSubjects[0];
  if (subject === "Physics")
    return {
      replyMarkdown:
        "Ohm’s law\n$$V=IR$$\nAt fixed resistance, doubling the voltage doubles the current. To find resistance, divide voltage by current.",
      studyTip:
        "Picture V above I and R in a triangle. Cover the quantity you need. Convert milliamps to amps first.",
    };
  if (subject === "Chemistry")
    return {
      replyMarkdown:
        "Moles from mass\n$$n=\\frac{m}{M}$$\nDivide the mass of your sample by the mass of one mole.",
      studyTip:
        "Let units guide you. Grams divided by grams per mole leaves moles.",
    };
  if (subject === "Biology")
    return {
      replyMarkdown:
        "Magnification\n$$M=\\frac{\\text{image size}}{\\text{actual size}}$$\nAn image ten times as wide as the specimen has magnification 10.",
      studyTip:
        "Image on top, actual underneath. Convert both lengths to the same unit first.",
    };
  return {
    replyMarkdown:
      "A shortcut for arithmetic progressions\n$$S_n=\\frac{n}{2}(a_1+a_n)$$\nPair the first term with the last. Move in one place on each side. Each pair has the same sum, so the average is halfway between the ends.",
    studyTip:
      "Remember “average of the ends times the count”. For an odd count the middle term is that average.",
  };
}

function enrich(item: Extracted) {
  const prompt = item.questionText.replace(/[−–]/g, "-").replace(/²/g, "^2");
  if (item.options || item.casePassage) return;
  // Only solve the specific reaction when both sides match the known equation.
  if (
    /^(?:balance(?:the(?:chemical)?equation)?[:.]?)?H2\+O2(?:->|→|=)H2O[.?]?$/.test(
      prompt
        .replace(/[\s$_]/g, "")
        .replace(/₂/g, "2")
        .replace(/^Balance/, "balance"),
    )
  ) {
    Object.assign(item, {
      subject: "Chemistry",
      chapter: "Chemical Reactions",
      topic: "Conservation of mass",
      prerequisiteConcepts: ["Atom counting", "Diatomic molecules"],
      socraticHints: [
        "Which element has an odd count on one side only?",
        "Start by making the number of oxygen atoms in the products even. Then recount hydrogen.",
      ],
      correctAnswer:
        "$2\\mathrm{H}_2+\\mathrm{O}_2\\rightarrow 2\\mathrm{H}_2\\mathrm{O}$",
      explanation:
        "Each oxygen molecule supplies two oxygen atoms.\nPlace a 2 before water to balance oxygen. Four hydrogen atoms are now needed on the left.\nPlace a 2 before hydrogen gas and check both atom counts.",
      misconceptionHint:
        "Change coefficients only. Changing a subscript changes the substance.",
    });
    return;
  }
  const linear = prompt
    .replace(/[\s$]/g, "")
    .match(/^(?:solve(?:forx)?:?)?(-?\d*)x([+-]\d+)?=(-?\d+)[.?]?$/i);
  if (linear && item.correctAnswer) {
    const a = Number(linear[1] === "-" ? -1 : linear[1] || 1),
      b = Number(linear[2] || 0),
      c = Number(linear[3]);
    Object.assign(item, {
      subject: "Mathematics",
      chapter: "Linear Equations",
      topic: "Inverse operations",
      prerequisiteConcepts: ["Equality", "Signed numbers"],
      socraticHints: [
        "Which term is added to the unknown term?",
        "Undo the constant on both sides, then divide by the coefficient of $x$.",
      ],
      misconceptionHint:
        "Apply each inverse operation to both sides of the equation.",
      explanation:
        "Remove the constant from both sides. $" +
        a +
        "x=" +
        c +
        "-(" +
        b +
        ")=" +
        (c - b) +
        "$.\nDivide both sides by $" +
        a +
        "$. Check by substituting into the original equation.",
    });
  } else if (item.correctAnswer && /x\^2/i.test(prompt)) {
    item.socraticHints = [
      "What are the three coefficients, including their signs?",
      "Calculate $D=b^2-4ac$, then use $x=(-b\\pm\\sqrt D)/(2a)$.",
    ];
    item.explanation =
      "Identify $a,b,c$ in $ax^2+bx+c=0$.\n" +
      item.explanation +
      " Use $x=\\frac{-b\\pm\\sqrt{b^2-4ac}}{2a}$.";
  } else if (/photosynth/i.test(prompt) && item.correctAnswer) {
    item.socraticHints = [
      "Where does the plant get the energy to make food?",
      "Identify the gas entering the leaf and the liquid absorbed by roots.",
    ];
    item.misconceptionHint =
      "Light provides energy. It does not supply the carbon in glucose.";
  } else if (/ohm/i.test(prompt) && item.correctAnswer === "V = IR") {
    item.socraticHints = [
      "How does current change if the voltage doubles?",
      "Think of resistance as the constant ratio between voltage and current.",
    ];
    item.misconceptionHint = "State the constant-temperature condition.";
  }
  const current = prompt.match(/\b(\d+(?:\.\d+)?)\s*(mA|A)\b/),
    volts = prompt.match(/\b(\d+(?:\.\d+)?)\s*V\b/);
  if (
    current &&
    volts &&
    /(?:calculate|find|what is|determine).{0,24}resistance\b/i.test(prompt) &&
    !/parallel|series|[−-]\s*\d/.test(prompt)
  ) {
    const amps = Number(current[1]) / (current[2] === "mA" ? 1000 : 1);
    const resistance = Number(volts[1]) / amps;
    if (amps > 0 && Number.isFinite(resistance))
      Object.assign(item, {
        topic: "Ohm’s law",
        subject: "Physics",
        chapter: "Electricity",
        correctAnswer: Number(resistance.toPrecision(8)) + " Ω",
        explanation:
          "Write the current in amperes, $I=" +
          amps +
          "\\,\\text{A}$.\nRearrange $V=IR$ and substitute $R=\\frac{" +
          volts[1] +
          "}{" +
          amps +
          "}$.",
        socraticHints: [
          "Which quantity opposes the flow of current?",
          "Rearrange $V=IR$ for $R$. Use amperes for current.",
        ],
        prerequisiteConcepts: ["Potential difference", "Current"],
        misconceptionHint: "Divide volts by amperes, not milliamperes.",
      });
  }
}

export function detectQuestions(
  raw: string,
  context: CoachInput["studentContext"],
) {
  // A supplied answer line is not evidence that the answer is correct.
  const text = raw
    .replace(/(?:^|\s+)ans(?:wer)?\s*[:.-]\s*[^\n]*/gim, "")
    .replace(
      /^(?:please\s+|can you\s+|help me\s+)*(?:solve (?:this|it)\s*[:–-]\s*)?/i,
      "",
    )
    .replace(/\s+([?.])/g, "$1");
  return parseLocal(text, context.activeSubjects)
    .slice(0, 5)
    .flatMap((item) => {
      enrich(item);
      const q = toQuestion(item, "coach", 0);
      const result = capture.safeParse({
        ...item,
        modelAnswer: q.answer,
        classLevel: /(?:class|grade)\s*[:\-]?\s*(8|9|10|11|12)\b/i.test(raw)
          ? q.grade
          : context.classLevel,
        socraticHints: q.socraticHints,
        prerequisiteConcepts: q.prerequisiteConcepts,
        bloomLevel: q.bloomLevel,
        markingRubric: q.markingRubric,
      });
      return result.success ? [result.data] : [];
    });
}

export function respond(input: CoachInput, scan?: string): CoachReply {
  const messages = input.messages.filter((m) => m.role === "user");
  let ask = messages.at(-1)?.content.trim() || "";
  if (scan === undefined) {
    if (
      /weak chapters?|revision tips?|study plan|needs review|exam tips/i.test(
        ask,
      )
    )
      return revision(input);
    if (/tough formula|memory trick|formula shortcut/i.test(ask))
      return formula(input);
    if (
      /^(?:hi|hey|hello|thanks|thank you|help|what can you do)[!?. ]*$/i.test(
        ask,
      )
    )
      return { replyMarkdown: generic };
    if (
      /^(?:please )?(?:solve (?:it|this)|show (?:me )?(?:the )?(?:steps|solution|answer)|explain (?:it|that)|another hint)[.!?]*$/i.test(
        ask,
      )
    )
      ask = messages.at(-2)?.content || "";
  }
  const solve = input.mode === "solve";
  const [question, ...extra] = detectQuestions(
    scan ?? ask,
    input.studentContext,
  );
  if (!question)
    return {
      replyMarkdown:
        scan !== undefined
          ? "I couldn’t read the question. Crop one printed question in good light or paste its text."
          : generic,
    };
  const questions = [question, ...extra];
  return {
    detectedQuestion: question,
    moreQuestions: extra,
    replyMarkdown: questions
      .map(
        (q, i) =>
          (extra.length ? "Question " + (i + 1) + "\n" : "") +
          explain(q, solve),
      )
      .join("\n\n")
      .slice(0, 8000),
    studyTip: solve
      ? input.studentContext.board +
        " practice · Hide the solution and reproduce the steps from memory."
      : "Write your first step before opening the full solution.",
  };
}

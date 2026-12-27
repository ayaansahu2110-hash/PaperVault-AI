import type { Question, Learning, QuestionType, Bloom } from "./types";
export const reasons = [
  "Both are true and R explains A.",
  "Both are true but R does not explain A.",
  "A is true and R is false.",
  "A is false and R is true.",
];
export function cognitive(text: string, marks: number): Bloom {
  if (
    /compare|analyse|analyze|justify|assess|critique|assertion|evaluate the claim/i.test(
      text,
    ) ||
    marks >= 4
  )
    return "Analyze";
  if (
    /calc(?:ulate)?\b|solve|find|balance|determine|compute|differentiate|derive|cross two|\d.*[=+]/i.test(
      text,
    )
  )
    return "Apply";
  return /explain|how|why|describe|trace/i.test(text) || marks > 1
    ? "Understand"
    : "Remember";
}
const cues: Record<string, [string, string, string]> = {
  Factorisation: [
    "Signed products",
    "How do the roots relate to the constant term?",
    "Find two numbers with product c and sum b for $x^2+bx+c$.",
  ],
  Discriminant: [
    "Quadratic formula",
    "What would make both branches meet?",
    "Inspect $b^2-4ac$ for $ax^2+bx+c=0$.",
  ],
  "Modelling area": [
    "Rectangle area",
    "Which side could you express using the other?",
    "Set width times length equal to area and check signs.",
  ],
  "Common difference": [
    "Signed subtraction",
    "Is the sequence increasing?",
    "Compute $a_2-a_1$.",
  ],
  "General term": [
    "Common difference",
    "Count jumps from the first term.",
    "Use $a_n=a+(n-1)d$.",
  ],
  "Sum of terms": [
    "General term",
    "Can you eliminate a by subtracting terms?",
    "Use $S_n=n(2a+(n-1)d)/2$.",
  ],
  "Ohm’s law": [
    "Potential difference",
    "Which measurement drives current?",
    "Rearrange $V=IR$.",
  ],
  "Parallel resistance": [
    "Ohm’s law",
    "What stays the same across branches?",
    "Add the individual branch currents $V/R_i$.",
  ],
  "Rated voltage": [
    "Ohm’s law",
    "Which property of the lamp is fixed?",
    "Compare powers using $P=V^2/R$.",
  ],
  "Image formation": [
    "Ray Diagrams",
    "Where do two reflected rays meet?",
    "Trace a parallel ray and a ray through the centre.",
  ],
  "Lens formula": [
    "Cartesian Sign Convention",
    "Mark the lens centre and the direction of incident light.",
    "Use $\\frac1f=\\frac1v-\\frac1u$ and $m=v/u$.",
  ],
  "Conservation of mass": [
    "Atom counting",
    "Which element has different molecular groupings?",
    "Match atom counts using coefficients.",
  ],
  "Oxidising agent": [
    "Oxygen transfer",
    "Track the oxygen atom.",
    "Which reactant causes the other to gain oxygen?",
  ],
  "Logarithmic scale": [
    "Powers of ten",
    "Is the pH scale linear?",
    "Compare $10^{-\\mathrm{pH}}$ for the two solutions.",
  ],
  "Baking soda": [
    "Thermal decomposition",
    "What makes bubbles expand?",
    "Balance Na, H, C and O after heating the hydrogen carbonate.",
  ],
  Bile: [
    "Fat digestion",
    "What must happen before lipase can work well?",
    "Consider acidity and exposed fat surface.",
  ],
  "Double circulation": [
    "Heart chambers",
    "Which organ exchanges gases?",
    "Follow vessels away from and back to the heart.",
  ],
  "Genotype ratios": [
    "Dominant alleles",
    "Which offspring qualify for the denominator?",
    "Draw four equally likely squares, then filter by phenotype.",
  ],
};
export function rubric(m: number) {
  return m === 1
    ? ["[1M] Correct response"]
    : [
        "[0.5M] Identify relevant information",
        "[0.5M] State the rule or principle",
        ...[
          "[1M] Apply the rule",
          "[1M] Show intermediate reasoning",
          "[1M] Check the claim",
        ].slice(0, m - 2),
        "[1M] Give the conclusion and units where applicable",
      ];
}
type Input = Omit<Question, keyof Learning | "questionType"> &
  Partial<Learning> & { questionType?: QuestionType };
export function educate(q: Input): Question {
  const cue = Object.hasOwn(cues, q.concept) ? cues[q.concept] : undefined;
  const questionType =
    q.questionType ??
    (q.options?.length ? "MCQ" : q.marks >= 4 ? "Long" : "Short");
  const ar = questionType === "Assertion-Reason";
  const prerequisiteConcepts = q.prerequisiteConcepts?.length
    ? q.prerequisiteConcepts
    : cue
      ? [cue[0], ...(q.concept === "Lens formula" ? ["Ray Diagrams"] : [])]
      : [q.topic === q.concept ? "Foundations of " + q.chapter : q.topic];
  return {
    ...q,
    questionType,
    options: ar && !q.options?.length ? reasons : q.options,
    prerequisiteConcepts,
    bloomLevel: q.bloomLevel ?? cognitive(q.prompt, q.marks),
    socraticHints:
      q.socraticHints ??
      (ar
        ? [
            "Test each statement independently.",
            "If both are true, test the causal link.",
          ]
        : cue
          ? [cue[1], cue[2]]
          : [
              "What do you already know about " + prerequisiteConcepts[0] + "?",
              "List the givens, apply the rule for " +
                q.concept +
                " and check each assumption.",
            ]),
    markingRubric: q.markingRubric?.length ? q.markingRubric : rubric(q.marks),
  };
}

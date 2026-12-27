import { domainQuestion } from "./domainQuestion";
import { coreBooks } from "./subjects";
import { tierQuestion } from "./tierQuestions";
import { educate, reasons } from "./learning";
import type { Slot } from "./paper";
import type { Question } from "./types";
type Exercise = [
  prompt: string,
  value: number,
  unit: string,
  working: string,
  concept: string,
  hint: string,
];
// Parameterized exercises derive the key from the same quantities as the prompt.
function exercise(s: Slot, n: number, variant: number): Exercise {
  const hard = s.difficulty === "Hard",
    b = hard ? 7 : s.difficulty === "Medium" ? 5 : 3,
    a = n + b,
    d = (variant % 4) + 2;
  switch (s.chapter) {
    case "Quadratic Equations": {
      const r = hard ? -b : b,
        other = a;
      if (variant % 3 === 0)
        return [
          `Find the larger root of x² − ${other + r}x ${r < 0 ? "−" : "+"} ${Math.abs(r * other)} = 0.`,
          other,
          "",
          `The roots have sum ${other + r} and product ${r * other}, so they are ${r} and ${other}.`,
          "Factorisation",
          "Check both the sum and product of the roots.",
        ];
      if (variant % 3 === 1)
        return [
          `Find the discriminant of x² − ${a}x + ${b} = 0.`,
          a * a - 4 * b,
          "",
          `D = b² − 4ac = ${a}² − 4 × ${b}.`,
          "Discriminant",
          "Square the entire coefficient of x.",
        ];
      return [
        `A rectangle has area ${n * a} cm². Its length exceeds its width by ${b} cm. Find its width in cm.`,
        n,
        "cm",
        `w(w + ${b}) = ${n * a}. The roots are ${n} and −${a}. Only the positive root is possible.`,
        "Modelling area",
        "A rectangle’s width must be positive. Reject the negative root.",
      ];
    }
    case "Probability":
      return [
        `A box holds ${n} red and ${b} blue beads. One bead is drawn at random. How many equally likely individual outcomes favour red?`,
        n,
        "",
        `Each bead is one outcome, and ${n} of them are red.`,
        "Favourable outcomes",
        "Do not count colours as equally likely outcomes.",
      ];
    case "Geometry":
      return [
        `Find the area in cm² of a triangle with base ${n * 2} cm and perpendicular height ${b} cm.`,
        n * b,
        "cm²",
        `Area = ½ × ${n * 2} × ${b}.`,
        "Triangle area",
        "Use perpendicular height, not the sloping side.",
      ];
    case "Trigonometry":
      return [
        `A ramp ${2 * n} m long is inclined at 30° to the ground. Find its vertical rise in metres.`,
        n,
        "m",
        `Rise = ${2 * n} sin 30° = ${2 * n} × ½.`,
        "Sine ratio",
        "The ramp is the hypotenuse.",
      ];
    case "Algebra":
    case "Linear Equations":
      return [
        `Solve ${d}x + ${b} = ${d * n + b}.`,
        n,
        "",
        `Subtract ${b} from both sides, then divide by ${d}.`,
        "Inverse operations",
        "Apply each operation to both sides.",
      ];
    case "Integration":
      return [
        "Evaluate the integral of " + a + "x from 0 to 2.",
        2 * a,
        "",
        "Use the antiderivative " + a + "x²/2 and subtract its value at 0.",
        "Antiderivative",
        "Use both limits.",
      ];
    case "Differentiation":
      return [
        `Find the gradient of y = ${b}x² + ${d}x at x = ${n}.`,
        2 * b * n + d,
        "",
        `dy/dx = ${2 * b}x + ${d}. Substitute x = ${n}.`,
        "Power rule",
        "Differentiate before substituting the point.",
      ];
    case "Arithmetic Progressions":
      if (variant % 2)
        return [
          `Find the sum of the first ${b} terms of the AP ${n}, ${n + d}, ${n + 2 * d}, …`,
          (b * (2 * n + (b - 1) * d)) / 2,
          "",
          `S = ${b} × (2 × ${n} + ${b - 1} × ${d}) / 2.`,
          "Sum of terms",
          "Distinguish the sum from the final term.",
        ];
      return [
        `An AP starts at ${b} with common difference ${d}. Find the term at position ${n}.`,
        b + (n - 1) * d,
        "",
        `Add ${n - 1} differences of ${d} to ${b}.`,
        "General term",
        "There are n − 1 steps to term n.",
      ];
    case "Energy and Waves":
      return [
        `A wave has a wavelength of ${d} m and a frequency of ${n} Hz. Calculate its speed.`,
        n * d,
        "m/s",
        `Speed = frequency × wavelength = ${n} × ${d}.`,
        "Wave speed",
        "Frequency is the reciprocal of the period.",
      ];
    case "Motion and Forces":
    case "Motion":
      return [
        `A cyclist covers ${a * d} m in ${d} s at constant speed. Find the speed in m/s.`,
        a,
        "m/s",
        `Divide distance ${a * d} m by time ${d} s.`,
        "Speed",
        "Use consistent time units.",
      ];
    case "Light": {
      if (variant % 3 === 0)
        return [
          `A ray strikes a plane mirror at ${(n % 75) + 5}° to its surface. What is the angle of reflection in degrees?`,
          85 - (n % 75),
          "°",
          "The normal is perpendicular to the surface. Subtract the given angle from 90°, then use the law of reflection.",
          "Reflection",
          "Measure angles from the normal.",
        ];
      if (variant % 3 === 1)
        return [
          `A convex lens has focal length 1/${n} metre. Calculate its power in dioptres.`,
          n,
          "D",
          "Use the reciprocal of focal length in metres. The power of a converging lens is positive.",
          "Lens power",
          "Convert focal length to metres before finding the reciprocal.",
        ];
      const f = n * d;
      return [
        `A convex lens of focal length ${f} cm has an object ${f + n} cm in front of it. Find the image distance in cm.`,
        f * (d + 1),
        "cm",
        `1/v = 1/${f} − 1/${f + n}. Invert the difference to get v.`,
        "Lens formula",
        "Object distance is negative under the Cartesian convention.",
      ];
    }
    case "Electricity":
      if (variant % 5 === 0)
        return [
          `Two resistors, each rated ${2 * n} Ω, are connected in parallel. Find their equivalent resistance.`,
          n,
          "Ω",
          "Each branch carries equal current. The parallel resistance is half the resistance of one branch.",
          "Parallel resistance",
          "Parallel resistors do not add directly.",
        ];
      return variant % 2
        ? [
            `A ${n} Ω resistor carries ${d} A. Find the power dissipated in watts.`,
            n * d * d,
            "W",
            `P = I²R = ${d}² × ${n}.`,
            "Resistive heating",
            "Square the current when using P = I²R.",
          ]
        : [
            `A ${a * d} V supply drives ${d} A through a resistor. Calculate its resistance.`,
            a,
            "Ω",
            `R = V/I = ${a * d}/${d}.`,
            "Ohm’s law",
            "Divide voltage by current.",
          ];
    case "Elements":
      return [
        `A neutral atom has ${n} protons and ${a} neutrons. Find its mass number.`,
        n + a,
        "",
        `Mass number = ${n} + ${a}.`,
        "Mass number",
        "The atomic number counts only protons.",
      ];
    case "Carbon and Its Compounds":
      return [
        `How many hydrogen atoms occur in an open-chain alkane with ${n} carbon atoms?`,
        2 * n + 2,
        "",
        `For alkanes, H = 2 × ${n} + 2.`,
        "Hydrocarbons",
        "Use the saturated open-chain formula.",
      ];
    case "Acids, Bases and Salts": {
      if (variant % 3 === 0)
        return [
          `For complete neutralisation of ${n} mL of hydrochloric acid, what volume of sodium hydroxide of equal molarity is required?`,
          n,
          "mL",
          "HCl and NaOH react in a 1:1 mole ratio, so equal concentrations require equal volumes.",
          "Neutralisation",
          "Compare moles, not only volumes.",
        ];
      if (variant % 3 === 1)
        return [
          `A sample contains ${2 * n} mmol of sodium hydrogen carbonate. How many mmol of carbon dioxide form on complete thermal decomposition?`,
          n,
          "mmol",
          `Two formula units yield one molecule of carbon dioxide. Divide ${2 * n} by two.`,
          "Baking soda",
          "Use the balanced decomposition equation before comparing amounts.",
        ];
      const low = (n % 6) + 1,
        difference = 1 + (Math.floor(n / 6) % 7);
      return [
        `A solution of pH ${low} is compared with a solution of pH ${low + difference}. How many times greater is its hydrogen ion concentration?`,
        10 ** difference,
        "",
        `The difference is ${difference} pH units. Take 10 to this power.`,
        "Logarithmic scale",
        "A pH unit represents a factor of ten.",
      ];
    }
    case "Chemical Reactions": {
      if (variant % 5 === 1)
        return [
          `In the equation 2H₂ + O₂ → 2H₂O, how many hydrogen molecules are needed to react with ${n} oxygen molecules?`,
          2 * n,
          "",
          "The coefficient ratio is 2 to 1. Multiply the number of oxygen molecules by two.",
          "Balancing equations",
          "Coefficients count molecules, subscripts count atoms.",
        ];
      if (variant % 5 === 2)
        return [
          `Calcium carbonate decomposes into calcium oxide and carbon dioxide. If ${100 * n} g of carbonate yields ${56 * n} g of oxide, how much gas escapes?`,
          44 * n,
          "g",
          "Subtract the mass of the solid residue from the initial mass.",
          "Decomposition",
          "The missing mass has left as a gas.",
        ];
      if (variant % 5 === 4)
        return [
          `In Zn + CuSO₄ → ZnSO₄ + Cu, how many electrons are transferred when ${n} zinc atoms react?`,
          2 * n,
          "",
          "Each zinc atom loses two electrons to form a Zn²⁺ ion.",
          "Redox",
          "Count electrons per atom before multiplying.",
        ];
      const compounds = [
        ["magnesium", "oxygen", "magnesium oxide"],
        ["iron", "sulfur", "iron sulfide"],
        ["carbon", "oxygen", "carbon dioxide"],
      ][variant % 3];
      const [x, y, z] = compounds,
        ratio = [1.5, 1.75, 0.375][variant % 3];
      return [
        `In a closed vessel, ${ratio * n * 8} g of ${x} reacts completely with ${n * 8} g of ${y}. Find the mass of ${z} produced as the sole product.`,
        n * 8 * (1 + ratio),
        "g",
        `By conservation of mass, add the reactant masses, ${ratio * n * 8} g and ${n * 8} g.`,
        "Conservation of mass",
        "Include the mass of gaseous reactants.",
      ];
    }
    case "Chemical Kinetics":
      return [
        `A first-order reaction has a half-life of ${n} min. How many minutes until only 1/${2 ** d} of the reactant remains?`,
        n * d,
        "min",
        `After ${d} half-lives the fraction is (1/2)^${d}.`,
        "Half-life",
        "Each half-life halves the remaining amount.",
      ];
    case "Mole Concept":
      return [
        `How many moles of water are present in ${18 * n} g of water? Use 18 g/mol.`,
        n,
        "mol",
        `Divide mass by molar mass, ${18 * n}/18.`,
        "Molar mass",
        "Use grams when working with g/mol.",
      ];
    case "Our Environment":
      return [
        `If producers store ${100 * n} kJ, how much energy reaches secondary consumers under the 10% rule?`,
        n,
        "kJ",
        `Apply 0.1 twice to ${100 * n} kJ.`,
        "Trophic levels",
        "Count transfers, not levels.",
      ];
    case "The Cell":
    case "Cell Division":
      return [
        `A culture starts with ${n} cells. All divide by mitosis in each of ${d} rounds. How many cells result?`,
        n * 2 ** d,
        "cells",
        `Each round doubles the cell count. Multiply ${n} by 2^${d}.`,
        "Mitosis",
        "Each daughter cell also divides in the next round.",
      ];
    case "Life Processes":
      if (variant % 5 === 0)
        return [
          `A leaf loses ${n * d} mg of water through transpiration over ${d} min. Find the mean water loss per minute.`,
          n,
          "mg/min",
          "Divide the decrease in water mass by the elapsed time.",
          "Transpiration",
          "Transpiration describes water loss as vapour.",
        ];
      if (variant % 5 === 2)
        return [
          `A resting person breathes ${n + 10} times per minute, taking in 500 mL per breath. Find the total volume inhaled per minute.`,
          500 * (n + 10),
          "mL/min",
          "Multiply tidal volume by breaths per minute.",
          "Respiration",
          "Tidal volume is for a single breath.",
        ];
      return variant % 2
        ? [
            `A heart pumps ${d * 10} mL per beat at ${n + 60} beats per minute. Calculate cardiac output in mL per minute.`,
            d * 10 * (n + 60),
            "mL/min",
            `Multiply stroke volume ${d * 10} by heart rate ${n + 60}.`,
            "Circulation",
            "Use volume per beat and beats per minute.",
          ]
        : [
            `A pondweed releases ${a * d} bubbles of oxygen in ${d} minutes under steady light. Estimate the rate in bubbles per minute.`,
            a,
            "bubbles/min",
            `Divide ${a * d} by ${d}. Bubble counts approximate oxygen production only if bubble size is consistent.`,
            "Photosynthesis",
            "Bubble count is an estimate, not a direct measure of gas volume.",
          ];
    case "Heredity":
      if (variant % 5 === 2)
        return [
          `In a test cross Tt × tt, what number of ${2 * n} offspring would be expected to express the dominant trait?`,
          n,
          "",
          "The first parent contributes T half the time. The other parent contributes only t.",
          "Test cross",
          "A test cross uses a homozygous recessive parent.",
        ];
      if (variant % 5 === 3)
        return [
          `A cross between red and white flowers with incomplete dominance produces pink offspring. How many red flowers are expected among ${4 * n} offspring of two pink plants?`,
          n,
          "",
          "Two heterozygous plants give red, pink and white in the ratio 1 to 2 to 1.",
          "Incomplete dominance",
          "Heterozygotes have an intermediate phenotype.",
        ];
      if (variant % 5 === 1)
        return [
          `A species has ${2 * n} chromosomes in a diploid cell. How many will a normal gamete contain after meiosis?`,
          n,
          "",
          "Meiosis halves the chromosome count of a diploid cell.",
          "Meiosis",
          "Count chromosomes, not individual chromatids.",
        ];
      return [
        `In a Tt × Tt pea cross, T is dominant. Out of ${4 * n} offspring, how many are expected to be ${variant % 2 ? "heterozygous" : "homozygous recessive"}?`,
        variant % 2 ? 2 * n : n,
        "",
        `TT, Tt, Tt, tt are equally likely. Multiply ${4 * n} by ${variant % 2 ? "1/2" : "1/4"}.`,
        "Genotype ratios",
        "Count genotypes separately from visible traits.",
      ];
    default:
      throw Error(
        "Local generation has no template for " +
          s.chapter +
          ". Choose a supported chapter or use saved questions.",
      );
  }
}
export function localQuestion(s: Slot, i: number, seed: number): Question {
  if (!Object.hasOwn(coreBooks, s.subject))
    return domainQuestion(s, i, seed, s.difficultyTier ?? s.difficulty, s);
  if (s.difficultyTier || s.difficulty === "Hard")
    return tierQuestion(s, i, seed, s.difficultyTier ?? "Hard", s);
  const v = seed * 37 + i * 7 + Math.floor(i / 3) + s.marks * 11;
  const n = 2 + i + (seed % 9);
  const [stem, value, unit, working, concept, misconception] = exercise(
    s,
    n,
    v,
  );
  const format = (x: number) => String(x) + (unit ? " " + unit : "");
  let answer = format(value);
  let prompt = stem;
  let options: string[] | undefined;
  let assertionReason: Question["assertionReason"];
  if (s.marks === 1 && s.assertion) {
    const correct = v % 2 === 0;
    const principles: Record<string, string> = {
      Factorisation:
        "For $x^2+bx+c=0$, the two roots have sum $-b$ and product $c$.",
      "Modelling area":
        "The width is the positive solution of width × (width + difference) = area.",
      "Favourable outcomes":
        "Every red bead contributes exactly one favourable outcome.",
    };
    assertionReason = {
      assertion:
        "For the problem below, the requested value is " +
        format(correct ? value : value + 1) +
        ".",
      reason: principles[concept] ?? working,
    };
    options = reasons;
    answer = reasons[correct ? 0 : 3];
  } else if (s.marks === 1) {
    const offset = (v + i) % 4;
    const gap = (v % 3) + 1;
    const shifts = value > gap * 2 ? [0, 1, -2, -1] : [0, 1, 3, 2];
    options = Array.from({ length: 4 }, (_, j) =>
      format(value + shifts[(j + offset) % 4] * gap),
    );
  } else if (s.marks === 4) {
    const delta = 1 + (v % 5);
    prompt =
      "(a) Identify the relevant quantities and rule. (b) Solve the problem with working. (c) A lab partner reports " +
      format(value + delta) +
      ". Compute the absolute error and decide whether this is an overestimate.";
    answer =
      working +
      " Result: " +
      answer +
      ". The estimate is high by " +
      format(delta) +
      ".";
  } else if (s.marks === 5) {
    const delta = (v % 5) + 1;
    const proposed =
      value > delta && v % 2 === 0 ? value - delta : value + delta;
    prompt +=
      " State the principle and show your working. A student reports " +
      format(proposed) +
      ". Assess this claim and quantify the error.";
    answer +=
      ". The proposed result is " +
      format(delta) +
      (proposed > value ? " too high." : " too low.");
  } else if (s.marks === 3)
    prompt += " Show your working and justify the rule used.";
  return educate({
    subject: s.subject,
    grade: s.grade,
    chapter: s.chapter,
    difficulty: s.difficulty,
    marks: s.marks,
    id: crypto.randomUUID(),
    batchId: "generated",
    topic: concept,
    concept,
    prompt,
    answer,
    options,
    assertionReason,
    bloomLevel: assertionReason ? "Analyze" : undefined,
    explanation: assertionReason
      ? working + " The value is " + format(value) + "."
      : s.marks === 4
        ? undefined
        : working,
    misconception,
    casePassage:
      s.marks === 4
        ? "A study group is checking this problem together. " + stem
        : undefined,
    markingRubric:
      s.marks === 4
        ? [
            "[1M] Relevant relationship",
            "[1M] Correct substitution",
            "[1M] Calculated value",
            "[1M] Error and direction",
          ]
        : undefined,
    questionType: assertionReason
      ? "Assertion-Reason"
      : s.marks === 4
        ? "Case-Study"
        : options
          ? "MCQ"
          : s.marks === 5
            ? "Long"
            : "Short",
    source: "ai-generated",
  });
}

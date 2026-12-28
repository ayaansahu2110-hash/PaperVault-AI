import type { Question } from "./types";
import type { Slot } from "./paper";
import type { Tier, Assignment } from "./paperStyle";
import { educate, reasons } from "./learning";
import { lookup } from "./subjects";

type Task = [
  source: string,
  ask: string,
  correct: string,
  wrong1: string,
  wrong2: string,
  wrong3: string,
  reason: string,
  trap: string,
];
const extracts: Record<string, Task> = {
  English: [
    "At noon the library stood empty. After the bell every chair filled. Mira put away her plan to close the room.",
    "What changed Mira’s judgement?",
    "The after-school crowd",
    "A lost document",
    "A new fee",
    "The empty shelves",
    "Use after the bell contradicted the noon snapshot.",
    "An empty room at noon does not imply it is never used.",
  ],
  Hindi: [
    "सुबह पुस्तकालय में केवल दो विद्यार्थी थे। छुट्टी के बाद सभी मेज़ें भर गईं। मीरा ने पुस्तकालय बंद करने का प्रस्ताव वापस ले लिया।",
    "मीरा के निर्णय में बदलाव का कारण क्या था?",
    "छुट्टी के बाद की भीड़",
    "नई पुस्तकें",
    "शुल्क में वृद्धि",
    "पुस्तकों की कमी",
    "छुट्टी के बाद सभी मेज़ें भर गईं।",
    "केवल सुबह की स्थिति से पूरे दिन का निष्कर्ष नहीं निकाल सकते।",
  ],
  Sanskrit: [
    "प्रातः उद्याने द्वौ बालकौ क्रीडतः। सायंकाले बहवः बालकाः आगच्छन्ति।",
    "बहवः बालकाः कदा आगच्छन्ति?",
    "सायंकाले",
    "प्रातः",
    "मध्याह्ने",
    "रात्रौ",
    "द्वितीयवाक्ये सायंकालस्य उल्लेखः अस्ति।",
    "द्वौ बालकौ इति बहवः बालकाः इति च भिन्नम्।",
  ],
  French: [
    "À midi, la cour est vide. Après les cours, Léa y retrouve toute sa classe pour répéter une pièce.",
    "Pourquoi les élèves se réunissent-ils ?",
    "Pour répéter une pièce",
    "Pour déjeuner",
    "Pour passer un examen",
    "Pour attendre le bus",
    "Le groupe se retrouve pour préparer une représentation.",
    "Ne confondez pas le lieu et le but.",
  ],
  German: [
    "Mittags ist der Hof leer. Nach der Schule trifft sich die Klasse dort, um ein Theaterstück zu proben.",
    "Warum trifft sich die Klasse?",
    "Um zu proben",
    "Um zu essen",
    "Um zu schlafen",
    "Um zu lernen",
    "Der letzte Satz nennt den Zweck der Begegnung.",
    "Unterscheide den Zeitpunkt vom Zweck.",
  ],
};
function exercise(s: Slot, n: number, advanced: boolean): Task {
  const chapter = s.chapter;
  const subject = /^hindi course [ab]$/i.test(s.subject) ? "Hindi" : s.subject;
  const place = ["Lakeview", "Riverbend", "Hillview", "Maple", "Cedar"][n % 5];
  if (Object.hasOwn(extracts, subject)) {
    if (subject === "French" && /verb|conjug/i.test(chapter)) {
      const past = advanced || /passé/i.test(chapter);
      return past
        ? [
            `Hier, les ${n} joueuses ___ au stade à huit heures.`,
            "Conjuguez « arriver » au passé composé.",
            "sont arrivées",
            "ont arrivé",
            "sont arrivés",
            "sont arrivée",
            "Avec « être », le participe passé s’accorde avec « les joueuses », au féminin pluriel.",
            "Vérifiez le choix de l’auxiliaire et l’accord du participe passé.",
          ]
        : [
            `Tous les samedis, nous ___ le bus pour rejoindre nos ${n} camarades.`,
            "Conjuguez « prendre » au présent de l’indicatif.",
            "prenons",
            "prennent",
            "prenez",
            "prend",
            "Le sujet « nous » exige la première personne du pluriel.",
            "Repérez le sujet du verbe avant de choisir la terminaison.",
          ];
    }
    if (
      subject === "French" &&
      /production|écrit|rédaction/i.test(chapter) &&
      s.marks === 1
    )
      return [
        `Vous invitez ${n} élèves à un atelier de lecture.`,
        "Quelle phrase convient pour terminer votre invitation ?",
        "Merci de confirmer votre présence.",
        "Je vous présente mes excuses.",
        "Je refuse votre invitation.",
        "Je vous remercie pour votre cadeau.",
        "La dernière phrase doit inviter les destinataires à répondre.",
        "Distinguez la personne qui invite de celle qui répond.",
      ];
    if (subject === "French" && /adject|gramm/i.test(chapter)) {
      const obj = ["robes", "chaises", "maisons", "chemises"][n % 4];
      return [
        `Léa observe ${n} ${obj} ___.`,
        "Accordez l’adjectif « vert ».",
        "vertes",
        "verts",
        "verte",
        "vert",
        `« ${obj} » est féminin pluriel. Il faut ajouter -e puis -s.`,
        "Vérifiez à la fois le genre et le nombre.",
      ];
    }
    if (subject === "English" && /grammar/i.test(chapter)) {
      const obj = ["maps", "poems", "posters", "reports"][n % 4];
      return [
        `The class displayed ${n} ${obj} on Friday.`,
        "Change to the passive voice without changing tense.",
        `${n} ${obj} were displayed by the class on Friday.`,
        `${n} ${obj} are displayed on Friday.`,
        `${n} ${obj} was displayed on Friday.`,
        `The class had displayed ${n} ${obj}.`,
        "The plural object becomes the subject and takes ‘were’ with the past participle.",
        "Keep the simple past and plural agreement.",
      ];
    }
    if (subject === "English" && /writ/i.test(chapter) && s.marks > 1)
      return [
        `${place} School closes its library at 2 pm. ${n} students need to study after class.`,
        "Write a formal request to the principal proposing an extension.",
        `Dear Principal, I represent ${n} students who cannot study in the library after 2 pm. Could we trial one supervised session until 4 pm each week and review attendance after a month? Yours faithfully, Student Representative`,
        "",
        "",
        "",
        "Connect the audience and purpose to a practical request.",
        "Include evidence for the need.",
      ];

    if (subject === "Hindi" && /व्याकरण/.test(chapter)) {
      const noun = ["पुस्तकें", "तस्वीरें", "कहानियाँ", "प्रतियाँ"][n % 4];
      return [
        `कल मेज़ पर ${n} ${noun} रखी ___।`,
        "वाक्य पूरा करने के लिए सही क्रिया चुनिए।",
        "थीं",
        "था",
        "थे",
        "हैं",
        `‘${noun}’ स्त्रीलिंग बहुवचन है और वाक्य भूतकाल में है।`,
        "क्रिया चुनते समय लिंग, वचन और काल तीनों जाँचें।",
      ];
    }
    if (subject === "Hindi" && /लेखन/.test(chapter) && s.marks > 1)
      return [
        `विद्यालय के ${n} विद्यार्थी शनिवार को पुस्तकालय खोलने का अनुरोध करना चाहते हैं।`,
        "प्रधानाचार्य को एक संक्षिप्त औपचारिक पत्र लिखिए।",
        `माननीय प्रधानाचार्य महोदय, हम ${n} विद्यार्थियों की ओर से निवेदन करते हैं कि शनिवार को पुस्तकालय दो घंटे के लिए खोला जाए। इससे हमें संदर्भ ग्रंथों के अध्ययन का समय मिलेगा। सादर, कक्षा प्रतिनिधि।`,
        "",
        "",
        "",
        "पत्र में अनुरोध, कारण और प्रस्तावित समय स्पष्ट हैं।",
        "औपचारिक संबोधन और विनम्र भाषा का ध्यान रखें।",
      ];
    if (subject === "English" && /literature/i.test(chapter))
      return [
        `The narrator writes, “For ${n} days the unopened envelope stared at me from the shelf.”`,
        "Which figure of speech gives the envelope a human action?",
        "Personification",
        "Simile",
        "Onomatopoeia",
        "Alliteration",
        "The verb ‘stared’ gives an inanimate object a human action and suggests the narrator’s unease.",
        "Name the device and connect the verb to the narrator’s feeling.",
      ];
    if (subject === "French" && /production|écrit|rédaction/i.test(chapter))
      return [
        `Votre club invite ${n} élèves à un atelier de lecture vendredi à 15 heures.`,
        "Écrivez un message d’invitation. Précisez le lieu et l’heure.",
        `Bonjour à tous, notre club vous invite à un atelier de lecture vendredi à 15 heures à la bibliothèque. Il y a ${n} places. Merci de confirmer votre présence.`,
        "",
        "",
        "",
        "Le message précise l’activité, le jour, l’heure et le lieu.",
        "Ne laissez pas le destinataire deviner le lieu.",
      ];
    if (subject === "German" && /grammatik/i.test(chapter))
      return [
        `Die ${n} Kinder ___ heute ein Buch.`,
        "Ergänze die richtige Verbform von „lesen“.",
        "lesen",
        "liest",
        "lese",
        "lest",
        "Das Subjekt steht in der dritten Person Plural.",
        "Das Objekt „ein Buch“ bestimmt die Verbform nicht.",
      ];
    if (subject === "Sanskrit" && /व्याकरण/.test(chapter))
      return [
        `अभ्यासः ${n} · बालकौ पुस्तकं ___।`,
        "उचितं क्रियापदं चिनुत।",
        "पठतः",
        "पठति",
        "पठन्ति",
        "पठामि",
        "बालकौ इति द्विवचनम्।",
        "कर्तुः वचनम् अवलोकयत।",
      ];
    const [passage, ...rest] = extracts[subject];
    return [`${chapter} · ${n} — ${passage}`, ...rest];
  }
  const price = 100 * n,
    paid = 40 * n;

  if (subject === "Computer Science / IT") {
    if (/database/i.test(chapter))
      return [
        `A table has ${n} rows. Three rows have a NULL value in the optional field nickname.`,
        "What does SELECT COUNT(nickname) return?",
        String(n - 3),
        String(n),
        "3",
        String(n + 3),
        "COUNT(column) counts only rows with a non-null value in that column.",
        "COUNT(*) and COUNT(column) treat null values differently.",
      ];
    return [
      `In Python, total starts at zero. For each i in range(1, ${n}), the program adds i to total.`,
      "Find the final value of total.",
      String((n * (n - 1)) / 2),
      String((n * (n + 1)) / 2),
      String(n - 1),
      String(n * n),
      "The loop sums the first " +
        (n - 1) +
        " positive integers. Pair the endpoints to compute the sum.",
      "The upper bound of range is excluded.",
    ];
  }
  if (subject === "Artificial Intelligence")
    return [
      `A classifier predicts the majority class for every one of ${n * 10} examples. Only ${n} examples are positive.`,
      "What percentage of actual positives does the classifier identify?",
      "0%",
      "10%",
      "90%",
      "100%",
      "Every prediction is negative, so none of the positives is detected.",
      "A high overall accuracy can conceal zero recall for a minority class.",
    ];
  if (subject === "Business Studies" && /marketing/i.test(chapter))
    return [
      `${place} makes no changes to its product, price or advertising. It adds ${n} distribution outlets in rural districts.`,
      "Which element of the marketing mix changed?",
      "Place",
      "Product",
      "Price",
      "Promotion",
      "New distribution outlets change the way customers can access the product.",
      "Separate availability from promotional communication.",
    ];
  if (subject === "Accountancy" && /trial balance/i.test(chapter))
    return [
      `A trial balance originally agreed. A cash receipt of ₹${price} was entered correctly in Cash but omitted from the debtor’s ledger.`,
      "By how much will the debit total now exceed the credit total?",
      "₹" + price,
      "₹" + 2 * price,
      "₹0",
      "₹" + price / 2,
      "Only the debit was posted. The missing credit equals the receipt.",
      "A one-sided omission differs from posting an amount to the wrong side.",
    ];
  if (subject === "Accountancy") {
    if (/ratio/i.test(chapter))
      return [
        `Current assets are ₹${price * 3} and current liabilities ₹${price}. A current creditor is paid ₹${paid} in cash.`,
        "Calculate the new current ratio to two decimal places.",
        "4.33 : 1",
        "3 : 1",
        "2.60 : 1",
        "5 : 1",
        `Divide ₹${price * 3 - paid} by ₹${price - paid}.`,
        "Subtract the payment from both cash and current liabilities.",
      ];
    if (/partnership/i.test(chapter))
      return [
        `A and B share residual profits in the ratio 3 to 2. Profit before A’s salary is ₹${price * 6}. A is allowed a salary of ₹${price}.`,
        "How much is credited to A in total?",
        "₹" + 4 * price,
        "₹" + 3 * price,
        "₹" + 360 * n,
        "₹" + 2 * price,
        `The residual is ₹${5 * price}. Add A’s three-fifths to the salary.`,
        "Exclude salary from the distributable balance but credit it to A.",
      ];
    return [
      `${place} Traders buys equipment for ₹${price}, pays ₹${paid} cash and owes the rest to Mira. Ignore taxes.`,
      s.marks === 1
        ? "How much is credited to Mira?"
        : "Record the journal entry and reconcile both ledger credits with the debit.",
      s.marks === 1
        ? `₹${price - paid}`
        : `Debit Equipment ₹${price}. Credit Cash ₹${paid} and Mira ₹${price - paid}.`,
      `₹${paid}`,
      `₹${price}`,
      `₹${price + paid}`,
      `The asset increases by the full cost. Cash falls by ₹${paid}. The outstanding liability is ₹${price - paid}.`,
      "Only the unpaid balance belongs in the supplier’s account.",
    ];
  }
  if (subject === "Economics" || subject === "Applied Mathematics") {
    const change = 11 + (n % 25);
    const source = `Demand schedule for ${place}. Price ₹100, quantity ${n * 100}. Price ₹110, quantity ${n * (100 - change)}. Income and tastes stay fixed. Use initial values as bases.`;
    return advanced
      ? [
          source,
          "Calculate absolute price elasticity of demand.",
          String(change / 10),
          String(-change / 10),
          String(change),
          String(change / 100),
          `Quantity falls ${change}% while price rises 10%. Divide the two percentage changes and take the magnitude.`,
          "Distinguish magnitude from signed change.",
        ]
      : [
          source,
          "Calculate the percentage fall in quantity demanded.",
          change + "%",
          "10%",
          100 - change + "%",
          -change + "%",
          `The fall is ${n * change} out of ${n * 100}. Divide by the original quantity and multiply by 100.`,
          "Use the original quantity as the base.",
        ];
  }
  if (subject === "Business Studies" || subject === "Entrepreneurship")
    return [
      `At ${place} Works, ${n} staff receive conflicting deadlines from two supervisors for the same order.`,
      "Which management principle would directly resolve the reporting conflict?",
      "Unity of command",
      "Equity",
      "Remuneration",
      "Division of work",
      "One accountable supervisor per worker removes competing lines of command.",
      "Unity of direction concerns a common plan, while unity of command concerns who gives orders.",
    ];

  if (lookup(subject)?.category === "Social & Humanities") {
    if (/nationalism/i.test(chapter))
      return [
        `In 1930 Gandhi marched to Dandi to challenge the salt monopoly. In a hypothetical village, ${n} families made salt despite the law. A newspaper called it a campaign only for wealthy merchants.`,
        "Which fact most directly challenges the newspaper’s claim?",
        "Salt was an everyday necessity across income groups.",
        "The march ended on the coast.",
        "The march took place in 1930.",
        "The campaign was reported in print.",
        "The tax affected daily consumption across classes. Defying it linked an ordinary need to political action.",
        "A date establishes chronology but cannot explain broad participation.",
      ];
    return [
      `${chapter} · A report records ${n} households at a public meeting in ${place}. A second account notes that only property owners received invitations. The chair claimed every resident supported the proposal.`,
      "What is the strongest limitation of the chair’s claim?",
      "The invitation rule excluded some residents.",
      "The meeting had no participants.",
      "Every owner voted against it.",
      "Attendance proves unanimous consent.",
      "The views of excluded residents remain unknown. Attendance is also distinct from agreement.",
      "Compare who was represented with the population in the conclusion.",
    ];
  }
  // For arbitrary subjects, supply the evidence rather than inventing syllabus facts.
  const unit = /robot|sensor|motor|circuit/i.test(subject + " " + chapter)
    ? "sensor reading"
    : "measured score";
  const context = `${subject} workshop · ${chapter}.`;
  if (n % 3 === 0) {
    const both = 2 + (n % 7);
    return [
      `${context} A trial must pass both checks. Of ${n * 3} cases, ${n * 2} pass check A and ${n + both} pass B. Every case passes at least one check.`,
      "How many cases satisfy both checks?",
      String(both),
      String(n),
      String(n + both),
      String(n * 3),
      `The sum of both counts exceeds the total by ${both}. Only cases passing both were counted twice.`,
      "Count shared cases only once when forming a union.",
    ];
  }
  if (n % 3 === 1)
    return [
      `${context} The first test gave a ${unit} of ${n}. With a different operator and a new procedure it rose to ${n + 4}.`,
      "What can the team conclude about the new procedure?",
      "Its effect cannot be isolated yet.",
      "It alone caused the increase.",
      "It had no effect.",
      "It reduced the score.",
      "Two factors changed together. Repeat the comparison with the same operator to isolate the procedure.",
      "A before-and-after difference alone cannot identify the cause.",
    ];
  return [
    `${context} A team accepts a trial only if the ${unit} is at least ${n} and strictly below ${n + 5}. Trial A scores ${n - 1}, B scores ${n}, C scores ${n + 5}, D scores ${n + 10}.`,
    advanced
      ? "Both limits move up by five. Which trial now passes?"
      : "Which trial passes the stated check?",
    advanced ? "Trial C" : "Trial B",
    "Trial A",
    advanced ? "Trial B" : "Trial C",
    "Trial D",
    `The lower bound ${advanced ? n + 5 : n} is included, the upper bound ${advanced ? n + 10 : n} is excluded.`,
    "Check the inclusive and strict boundaries separately.",
  ];
}
export function domainQuestion(
  s: Slot,
  i: number,
  seed: number,
  tier: Tier,
  tags: Assignment = {},
): Question {
  const advanced = tier === "Hard" || tier === "Challenge";
  const n = 12 + ((seed + i * 17) % 137);
  const [source, ask, correct, b, c, d, reason, trap] = exercise(
    s,
    n,
    advanced,
  );
  const rotate = (seed + i) % 4;
  const choices = [correct, b, c, d];
  const options =
    s.marks === 1
      ? s.assertion
        ? reasons
        : [...choices.slice(rotate), ...choices.slice(0, rotate)]
      : undefined;
  const assertionReason = s.assertion
    ? { assertion: rotate % 2 ? b : correct, reason }
    : undefined;
  const answer = s.assertion ? reasons[rotate % 2 ? 3 : 0] : correct;
  const french = s.subject === "French";
  const challenge = french
    ? advanced
      ? "Justifiez votre réponse et expliquez pourquoi une autre réponse serait moins adaptée."
      : "Justifiez votre réponse à l’aide d’un indice précis."
    : tier === "Challenge"
      ? "Test your conclusion against a counterexample and defend it."
      : advanced
        ? "Compare two interpretations and justify rejecting one."
        : "Give supporting evidence.";
  const prompt =
    s.marks === 4
      ? french
        ? `(a) Relevez un indice dans le texte. (b) ${ask} (c) ${challenge}`
        : `(a) Identify the key evidence. (b) ${ask} (c) ${challenge}`
      : `${source} ${ask}` + (s.marks >= 3 ? " " + challenge : "");
  const rubric = [
    reason,
    correct,
    trap,
    french
      ? "Reliez l’indice à votre réponse."
      : "Explain the connection between evidence and conclusion.",
    french
      ? "Écartez une autre interprétation."
      : "Check the conclusion against a competing interpretation.",
  ];
  const misconception =
    options && !s.assertion
      ? trap +
        " " +
        [b, c, d]
          .map((x) =>
            french
              ? `« ${x} » ne convient pas dans ce contexte.`
              : x + " is unsupported by the given evidence.",
          )
          .join(" ")
      : trap;
  return educate({
    id: crypto.randomUUID(),
    batchId: "generated",
    subject: s.subject,
    chapter: s.chapter,
    grade: s.grade,
    marks: s.marks,
    topic: s.chapter,
    concept: s.chapter,
    source: "ai-generated",
    prompt,
    options,
    answer,
    explanation: reason + " " + correct + " " + trap,
    misconception,
    casePassage: s.marks === 4 ? source : undefined,
    assertionReason,
    questionType: s.assertion
      ? "Assertion-Reason"
      : options
        ? "MCQ"
        : s.marks === 4
          ? "Case-Study"
          : s.marks === 5
            ? "Long"
            : "Short",
    difficulty: s.difficulty,
    difficultyTier: tier,
    bloomLevel:
      tier === "Challenge"
        ? "Evaluate"
        : advanced
          ? "Analyze"
          : tier === "Medium"
            ? "Apply"
            : "Understand",
    prerequisiteConcepts: [
      french
        ? "Les bases du chapitre « " + s.chapter + " »"
        : s.chapter + " fundamentals",
    ],
    socraticHints: [
      french
        ? "Quel indice vous aide à répondre ?"
        : "Which condition in the source matters most?",
      trap,
    ],
    markingRubric:
      s.marks === 1
        ? ["[1M] " + answer]
        : rubric.slice(0, s.marks).map((r) => "[1M] " + r),
    pyqTag: tags.pyqTag,
    bookSource: tags.bookSource,
  });
}

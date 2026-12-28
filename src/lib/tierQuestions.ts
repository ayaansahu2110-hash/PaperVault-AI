import { domainQuestion } from "./domainQuestion";
import { coreBooks } from "./subjects";
import type { Slot } from "./paper";
import type { Question } from "./types";
import { educate, reasons } from "./learning";
import type { Assignment, Tier } from "./paperStyle";

type Trap = [number, string];
type Problem = {
  context: string;
  ask: string;
  value: number;
  unit: string;
  concept: string;
  principle: string;
  steps: string[];
  traps: Trap[];
};
type Mechanism = (
  context: string,
  ask: string,
  value: number,
  unit: string,
  concept: string,
  principle: string,
  steps: string[],
  ...traps: Trap[]
) => Problem;
const task: Mechanism = (
  context,
  ask,
  value,
  unit,
  concept,
  principle,
  steps,
  ...traps
) => ({ context, ask, value, unit, concept, principle, steps, traps });
const tex = String.raw;

// Choose the data from the solution, so inverse problems have feasible, exact answers.
function scenario(
  s: Slot,
  tier: Tier,
  n: number,
  d: number,
  form: number,
): Problem | undefined {
  const easy = tier === "Easy",
    board = tier === "Medium",
    top = tier === "Challenge";
  const a = n + d,
    b = n + 2 * d;
  switch (s.chapter) {
    case "Quadratic Equations":
    case "Arithmetic Progressions": {
      const ap = s.chapter === "Arithmetic Progressions";
      if (easy)
        return ap
          ? task(
              `An AP begins ${n}, ${a}, ${b}, …`,
              "Find its common difference.",
              d,
              "",
              "Common difference",
              "The common difference is the second term minus the first.",
              [`Subtract ${n} from ${a}.`],
              [-d, "subtracting in reverse"],
              [2 * d, "counting two gaps"],
              [a, "reading the second term"],
            )
          : task(
              `The roots of $x^2-${a}x+${d}=0$ are $p,q$.`,
              "Find $p+q$.",
              a,
              "",
              "Sum of roots",
              "The sum of roots equals the negative linear coefficient for a monic quadratic.",
              [`Negate the coefficient $-${a}$.`],
              [-a, "missing the sign change"],
              [d, "using the product"],
              [-d, "negating the constant"],
            );
      if (board)
        return ap
          ? task(
              `A theatre adds ${d} seats per row. Row 3 has ${b} seats.`,
              "How many seats are in the first six rows?",
              6 * n + 15 * d,
              "",
              "Sum of terms",
              "The mean of an AP is the mean of its endpoints.",
              [
                `Row 1 has ${b} − 2 × ${d} = ${n} seats.`,
                tex`$S_6=3(2\cdot ${n}+5\cdot ${d})=${6 * n + 15 * d}$.`,
              ],
              [6 * b + 15 * d, "using row 3 as row 1"],
              [6 * n + 18 * d, "using six gaps"],
              [n + 5 * d, "giving the last term"],
            )
          : task(
              `A rectangular field has perimeter ${2 * (a + n)} m and area ${a * n} m².`,
              "Find its longer side.",
              a,
              "m",
              "Modelling area",
              "Side lengths are the roots of the monic quadratic with sum equal to half the perimeter and product equal to the area.",
              [
                `The sides sum to ${a + n} m.`,
                `Solve $x^2-${a + n}x+${a * n}=0$ to get ${n} and ${a}.`,
              ],
              [n, "choosing the shorter side"],
              [a + n, "giving the semiperimeter"],
              [d, "finding the difference"],
            );
      const variant = form % 6;
      if (ap && (variant === 1 || variant === 4)) {
        const count = variant === 1 ? 7 : 11,
          middle = (count + 1) / 2;
        const mean = n + (middle - 1) * d;
        return task(
          variant === 1
            ? `A runner increases the daily distance by a fixed amount. Over seven days she covers ${count * mean} laps. On day two she completes ${a} laps.`
            : `A staircase has eleven steps of uniformly increasing depths. Together they span ${count * mean} cm horizontally. The second step is ${a} cm deep.`,
          variant === 1
            ? "How many laps does she complete over the final two days?"
            : "Find the combined depth of the last two steps.",
          2 * n + (2 * count - 3) * d,
          variant === 1 ? "laps" : "cm",
          variant === 1 ? "Training totals" : "Symmetric step depths",
          "In an odd-length AP, the central term equals the arithmetic mean.",
          [
            `Term ${middle} equals ${count * mean}/${count} = ${mean}.`,
            `The common difference is (${mean} − ${a}) / ${middle - 2} = ${d}.`,
            `Add the final terms ${n + (count - 2) * d} and ${n + (count - 1) * d}.`,
          ],
          [2 * mean, "doubling the average"],
          [n + (count - 1) * d, "using only the last term"],
          [2 * n + (2 * count - 2) * d, "doubling the last term"],
        );
      }
      if (variant === 5) {
        if (ap)
          return task(
            `A theatre sells ${n} tickets on opening night. Sales increase by ${d} tickets each night. A ledger lists ${6 * n + 15 * d - a} tickets for the first six nights because one night was omitted.`,
            "Which night was omitted?",
            2,
            "",
            "Missing AP term",
            "Reconcile the recorded total with the sum of the progression.",
            [
              `Expected sales are 3 × (2 × ${n} + 5 × ${d}) = ${6 * n + 15 * d}.`,
              `The difference is ${a}.`,
              `Solve ${n} + (k − 1) × ${d} = ${a} for k.`,
            ],
            [1, "forgetting the first term index"],
            [3, "counting an extra interval"],
            [6, "using the number of nights"],
          );
        return task(
          `A ball follows a height model $h(t)=-t^2+${n + a}t$ in metres. A sensor triggers whenever the height is ${n * a} m.`,
          "How many seconds separate the two triggers?",
          d,
          "s",
          "Level crossings",
          "The two trigger times are roots of the same quadratic.",
          [
            `Set $t^2-${n + a}t+${n * a}=0$.`,
            `Factor as $(t-${n})(t-${a})=0$.`,
            `Subtract ${n} from ${a}.`,
          ],
          [n, "reporting the first trigger"],
          [a, "reporting the second trigger"],
          [n + a, "adding the times"],
        );
      }
      if (!ap && variant === 0) {
        const fence = 4 * n;
        return task(
          `A school has ${fence} m of fencing for three sides of a rectangular garden against a straight wall. The two perpendicular sides each have length $x$.`,
          top
            ? "Find the only target area $k$ for which exactly one positive width is possible. Require a positive length."
            : `A plan fixes the area at ${2 * (n * n - d * d)} m². Find the difference between the two possible widths.`,
          top ? 2 * n * n : 2 * d,
          top ? "m²" : "m",
          "Area constraints and discriminant",
          "The number of feasible widths is determined by intersections of the area parabola with a horizontal line.",
          [
            `The third side is $${fence}-2x$, so $0<x<${2 * n}$.`,
            `Complete the square to obtain $A=${2 * n * n}-2(x-${n})^2$.`,
            top
              ? `Only the vertex $x=${n}$ gives one width. Smaller positive areas give two, larger ones none.`
              : `The two roots $${n - d},${n + d}$ both lie in the domain. Their difference is ${2 * d}.`,
          ],
          [
            top ? n * n : d,
            top
              ? "assuming four fenced sides"
              : "using the distance to the vertex",
          ],
          [
            top ? 4 * n * n : 2 * n,
            top
              ? "treating the two widths as a single side"
              : "adding the roots",
          ],
          [
            top ? n : 4 * n,
            top ? "reporting the width" : "using the entire fence length",
          ],
        );
      }
      if (!ap && variant === 1) {
        const journey = n * a;
        return task(
          `A train covers ${journey} km at constant speed. Increasing its speed by ${d} km/h shortens the journey by ${d} h.`,
          top
            ? `On a separate run of that distance its speed is reduced from the original by $p$ km/h. The time doubles. Determine $p$.`
            : "Find the original journey time.",
          top ? n / 2 : a,
          top ? "km/h" : "h",
          "Inverse speed and time",
          "The time saved is the distance times the difference of the reciprocal speeds.",
          [
            tex`For speed $v>0$, $\frac{${journey}}{v}-\frac{${journey}}{v+${d}}=${d}$.`,
            `Hence $v(v+${d})=${journey}$ and $(v-${n})(v+${a})=0$. Reject the negative speed.`,
            top
              ? `Doubling time halves speed. Thus $p=${n}-${n / 2}=${n / 2}$.`
              : `Divide ${journey} by ${n} for ${a} hours.`,
          ],
          [n, top ? "removing all speed" : "giving the shorter journey time"],
          [
            top ? a / 2 : d,
            top ? "halving the faster speed" : "giving only the time saved",
          ],
          [
            top ? -n / 2 : -n,
            top
              ? "reversing the speed change"
              : "keeping the negative root for time",
          ],
        );
      }
      if (!ap && variant === 2) {
        const product = n * a;
        return task(
          tex`Positive roots $u,v$ of $x^2-kx+${product}=0$ satisfy $\frac{u}{v}+\frac{v}{u}=\frac{${n * n + a * a}}{${product}}$.`,
          top
            ? "Find the unique value of $k$ for which all these constraints hold."
            : "Find the square of the difference of the roots.",
          top ? n + a : d * d,
          "",
          "Symmetric rational expressions",
          tex`$\frac{u}{v}+\frac{v}{u}=\frac{(u+v)^2-2uv}{uv}$ for nonzero roots.`,
          [
            `The product is $${product}$, so $u^2+v^2=${n * n + a * a}$.`,
            `Adding twice the product gives $k^2=${(n + a) ** 2}$.`,
            top
              ? `Only $k=${n + a}$ is positive. Factoring gives the admissible roots ${n} and ${a}.`
              : `Subtract twice the product from the sum of squares to get $${d * d}$.`,
          ],
          [
            top ? -(n + a) : (n + a) ** 2,
            top ? "retaining the negative branch" : "squaring the sum",
          ],
          [
            top ? (n + a) ** 2 : n * n + a * a,
            top ? "stopping at the squared sum" : "omitting the cross term",
          ],
          [
            d,
            top
              ? "using the root difference"
              : "taking an unnecessary square root",
          ],
        );
      }
      if (ap && variant <= 1) {
        const m = n / 2;
        return task(
          `An AP has $S_{${2 * m}}=0$ and $S_{${m}}=${m * m * d}$, where $S_j$ denotes the sum of its first $j$ terms.`,
          top
            ? `For which largest positive integer $k$ is $S_k$ strictly greater than $${d * (m * m - 4)}$?`
            : "Determine the first negative term of the progression.",
          top ? m + 1 : -d,
          "",
          "Inverse partial sums",
          "Opposite terms about the middle of a zero-sum arithmetic progression cancel.",
          [
            `Let the common difference be $r$. The first term is $-${2 * m - 1}r/2$ by the zero sum.`,
            `Then $S_{${m}}=-${m * m}r/2$, giving $r=-${2 * d}$ and $S_k=${d}k(${2 * m}-k)$.`,
            top
              ? `Complete the square. $(k-${m})^2<4$, so the largest integer is ${m + 1}.`
              : `Terms ${m} and ${m + 1} are ${d} and −${d}. Since the AP decreases, the latter is the first negative term.`,
          ],
          [
            top ? m + 2 : -2 * d,
            top
              ? "allowing equality at the upper bound"
              : "giving the common difference",
          ],
          [
            top ? m - 1 : d,
            top
              ? "choosing the least feasible index"
              : "giving the last positive term",
          ],
          [
            top ? m : (2 * m - 1) * d,
            top
              ? "maximising the sum instead of its index"
              : "reporting the first positive term",
          ],
        );
      }
      if (ap && variant === 2) {
        const end = n + 9 * d;
        return task(
          `Ten consecutive rows in a hall have increasing seat counts in AP. The total is ${5 * (n + end)}. The product of the first and last row counts is ${n * end}.`,
          top
            ? `If $p$ further rows follow the same rule, the added seats total ${3 * (end + 2 * d)}. Determine $p$.`
            : "Find the total seats in the final three of the original rows.",
          top ? 3 : 3 * (end - d),
          "",
          "Endpoint recovery and extension",
          "The mean of any consecutive block of an AP equals the average of its endpoints.",
          [
            `The extremes sum to ${n + end}. The quadratic $x^2-${n + end}x+${n * end}=0$ yields ${n} and ${end}.`,
            `There are nine gaps, so the common difference is ${d}.`,
            top
              ? `Added seats total $p(${2 * end}+${d}(p+1))/2$. Substitution gives $p=3$, unique since every new row contributes a positive count.`
              : `Rows eight to ten have mean ${end - d}, giving ${3 * (end - d)} seats.`,
          ],
          [
            top ? 2 : 3 * end,
            top
              ? "counting gaps between added rows"
              : "treating the rows as identical",
          ],
          [
            top ? 4 : 3 * (end - 2 * d),
            top
              ? "including the old last row"
              : "using the eighth row as the mean",
          ],
          [
            top ? 1 : end - d,
            top ? "counting the new block as one row" : "giving the mean alone",
          ],
        );
      }
      if ((ap || variant === 3) && !top) {
        const sum = 5 * b;
        return task(
          `Five positive integers form an increasing AP with sum ${sum}. The first and last are roots of $x^2-${2 * b}x+${n * (n + 4 * d)}=0$.`,
          "What is the sum of the squares of the two terms beside the middle term?",
          2 * (b * b + d * d),
          "",
          "Symmetry and quadratic roots",
          "The extremes are equally far from the mean, twice as far as the inner pair.",
          [
            `Symmetry gives the middle term $m=${b}$.`,
            `The product is $m^2-4d^2=${n * (n + 4 * d)}$, hence $d=${d}$ since the AP increases.`,
            `The inner squares sum to $2(m^2+d^2)=${2 * (b * b + d * d)}$.`,
          ],
          [2 * b * b, "forgetting the squared gap"],
          [2 * b * b + 8 * d * d, "squaring the extremes"],
          [2 * b * b - 2 * d * d, "using twice the product"],
        );
      }
      if (top) {
        const k = 2 * a;
        return task(
          `The first and third terms of an increasing three-term AP are the roots of $x^2-kx+${n * b}=0$. The sum of all three squares is ${3 * a * a + 2 * d * d}. All terms are positive.`,
          "Determine the only admissible value of $k$.",
          k,
          "",
          "Parameter constraints",
          "For extremes $m-d,m+d$, the product is $m^2-d^2$ and the sum of all three squares is $3m^2+2d^2$.",
          [
            `Write the terms as $m-d,m,m+d$ so $k=2m$.`,
            `Eliminate $d^2$ to get $5m^2=${3 * a * a + 2 * d * d}+2(${n * b})$.`,
            `Positivity forces $m=${a}$, hence $k=${k}$. The gap $d=${d}$ gives positive distinct roots ${n} and ${b}.`,
          ],
          [-k, "retaining the negative branch"],
          [a, "identifying k with the mean"],
          [3 * a, "summing all three terms"],
        );
      }
      return task(
        `A rectangle has area ${n * b} cm². Its width, a marker length and its length form an increasing AP. The marker is ${a} cm long.`,
        "Find the squared diagonal of the rectangle.",
        n * n + b * b,
        "cm²",
        "AP and Pythagoras",
        "The diagonal squared equals the square of the side sum minus twice the area.",
        [
          `The AP implies the sides sum to ${2 * a} cm.`,
          `Their product is ${n * b}; the quadratic gives ${n} and ${b} cm.`,
          `Pythagoras gives $${n}^2+${b}^2=${n * n + b * b}$.`,
        ],
        [4 * a * a, "squaring the sum of sides"],
        [2 * n * b, "assuming a square"],
        [4 * d * d, "squaring the difference"],
      );
    }
    case "Differentiation":
    case "Integration": {
      const integral = s.chapter === "Integration";
      if (easy)
        return task(
          tex`$f(x)=${n}x^2$.`,
          integral
            ? "Find the integral from 0 to 3."
            : "Find the slope at $x=1$.",
          integral ? 9 * n : 2 * n,
          "",
          integral ? "Power integral" : "Power rule",
          integral
            ? tex`An antiderivative of $x^2$ is $\frac{x^3}{3}$.`
            : "The derivative of $x^2$ is $2x$.",
          [integral ? `Evaluate $${n}(27/3)$.` : `Compute $2(${n})(1)$.`],
          [n, "dropping the power factor"],
          [3 * n, "using a factor of three"],
          [6 * n, "confusing the endpoint and the slope"],
        );
      if (board)
        return task(
          `The velocity in m/s is $v(t)=${n}t^2+${d}t$ for time in seconds.`,
          integral
            ? "Find displacement from 0 to 6 s."
            : "Find acceleration at 2 s.",
          integral ? 72 * n + 18 * d : 4 * n + d,
          integral ? "m" : "m/s²",
          integral ? "Displacement" : "Instantaneous rate",
          integral
            ? "The signed area under velocity gives displacement."
            : "The slope of velocity gives acceleration.",
          [
            integral
              ? tex`Integrate to $${n}t^3/3+${d}t^2/2$.`
              : `Differentiate to get $2(${n})t+${d}$.`,
            integral
              ? "Evaluate at 6 and subtract the value at zero."
              : "Substitute 2 for time.",
          ],
          [integral ? 36 * n + 6 * d : 4 * n + 2 * d, "using velocity itself"],
          [integral ? 72 * n : 4 * n, "ignoring the linear term"],
          [
            integral ? 216 * n + 18 * d : 2 * n + d,
            "mishandling the power rule",
          ],
        );
      if (!integral && !easy && !board && form % 3 === 1) {
        const k = 3 * n * n;
        return task(
          `The curve $y=x^3-kx+${2 * n ** 3}$ touches the horizontal axis at a positive abscissa $a$.`,
          top
            ? "Find the gradient where it crosses the same axis at a different point."
            : "Recover the parameter $k$.",
          top ? 3 * k : k,
          "",
          "Multiplicity and tangency",
          "A repeated root is shared by a polynomial and its derivative.",
          [
            `Tangency gives $k=3a^2$ and $a^3-ka+${2 * n ** 3}=0$.`,
            `Substitution yields $a^3=${n ** 3}$, hence $a=${n}$ and $k=${k}$.`,
            top
              ? `The remaining root is $-2a$ since the cubic has no quadratic term. Evaluating $3x^2-k$ there gives ${3 * k}.`
              : `The factorisation $(x-${n})^2(x+${2 * n})$ confirms the touch point.`,
          ],
          [
            top ? 0 : n * n,
            top
              ? "using the repeated root again"
              : "dropping the coefficient in the derivative",
          ],
          [
            top ? 4 * k : -k,
            top
              ? "ignoring the derivative of the linear term"
              : "reversing the sign of the parameter",
          ],
          [top ? k : n, top ? "returning k alone" : "giving the abscissa"],
        );
      }
      if (integral)
        return task(
          tex`$f(x)=k(x-${n})$, $k>0$. The unsigned area between its graph and the axis from $0$ to $${2 * n}$ is $${d * n * n}$.`,
          top
            ? `Recover $k$ and find the signed integral from $0$ to $${3 * n}$.`
            : "Recover $k$ and find the unsigned area from the zero to the right endpoint.",
          top ? 1.5 * d * n * n : (d * n * n) / 2,
          "",
          "Signed area",
          "Equal lobes cancel in a signed integral but add for geometric area.",
          [
            `Split at $x=${n}$.`,
            `Each lobe has area $k(${n})^2/2$, so $k=${d}$.`,
            top
              ? `Cancel the first two lobes and integrate the remaining trapezoid to get $3k(${n})^2/2$.`
              : "Take half the total area.",
          ],
          [0, "cancelling all area"],
          [d * n * n, "using the given area"],
          [2 * d * n * n, "doubling the total area"],
        );
      if (top)
        return task(
          `For $f(x)=x^3-3kx$, the stationary values differ by $${4 * n ** 3}$. The curve has two distinct stationary points.`,
          "Recover $k$ and determine the slope of the tangent at the positive nonzero root.",
          6 * n * n,
          "",
          "Stationary values and tangent slope",
          tex`Stationarity requires $x=\pm\sqrt{k}$, while a nonzero root satisfies $x^2=3k$.`,
          [
            tex`$f'(x)=3(x^2-k)$ so $k>0$.`,
            tex`The extreme values are $\pm2k^{3/2}$; their separation gives $k=${n * n}$.`,
            `At $x^2=3k$, the slope is $6k=${6 * n * n}$. Only positive $k$ permits two extrema.`,
          ],
          [0, "using a stationary point"],
          [3 * n * n, "using the squared root"],
          [9 * n * n, "omitting the derivative of the linear term"],
        );
      return task(
        `A tangent to $y=x^2+kx$ at a positive abscissa has intercept $-${n * n}$ and slope ${2 * n + d}.`,
        "Find the gradient where the curve meets the axis $x=0$.",
        d,
        "",
        "Tangent intercept",
        "At abscissa $a$ the tangent has intercept $-a^2$ regardless of $k$.",
        [
          `The derivative at $a$ is $2a+k$.`,
          `Using $y-a(2a+k)$ at $x=a$ gives intercept $-a^2$ so $a=${n}$.`,
          `Subtract $2a$ from the slope to get $k=${d}$, the derivative at zero.`,
        ],
        [2 * n + d, "giving the initial slope"],
        [n + d, "omitting the factor two"],
        [-d, "negating the coefficient"],
      );
    }

    case "Electricity": {
      if (easy)
        return task(
          `A wire draws ${d} A at ${n * d} V.`,
          "Find resistance.",
          n,
          "Ω",
          "Ohm’s law",
          "For an ohmic resistor $R=V/I$.",
          [`Divide ${n * d} V by ${d} A.`],
          [n * d, "reporting voltage"],
          [n * d * d, "multiplying instead of dividing"],
          [1 / n, "finding conductance"],
        );
      if (board)
        return task(
          `A ${2 * n} Ω heater draws 500 mA for ${d} minutes.`,
          "Calculate energy released.",
          30 * n * d,
          "J",
          "Joule heating",
          "Use $E=I^2Rt$ with amperes and seconds.",
          [
            `Convert to 0.5 A and ${60 * d} s.`,
            `Multiply $0.5^2$ by ${2 * n} and ${60 * d}.`,
          ],
          [60 * n * d, "using I instead of its square"],
          [(n * d) / 2, "leaving time in minutes"],
          [30 * n * d * 1000000, "treating mA as A"],
        );
      if (form % 3 === 1) {
        const emf = 3 * n * d;
        return task(
          `A cell of emf $E$ and internal resistance $r$ supplies ${1000 * d} mA to a ${2 * n} Ω load. With a ${5 * n} Ω load it supplies ${500 * d} mA.`,
          top
            ? `A variable load $k$ now dissipates the same power as the first load. Find the smaller positive possible resistance $k$.`
            : `The two loads are then connected in series to this cell for 2 min. Find the energy lost inside the cell.`,
          top ? n / 2 : 120 * n * ((3 * d) / 8) ** 2,
          top ? "Ω" : "J",
          "Recovering cell parameters",
          tex`The emf is constant, so $I(R+r)=E$ and external power is $\frac{E^2R}{(R+r)^2}$.`,
          [
            `The measured currents in A give $${d}(${2 * n}+r)=${d / 2}(${5 * n}+r)$.`,
            `Thus $r=${n}$ Ω and $E=${emf}$ V.`,
            top
              ? `Equate powers and factor to get $(k-${2 * n})(2k-${n})=0$. Both positive roots are admissible. Select ${n / 2} Ω.`
              : `Series current is $${emf}/${8 * n}$ A. Use $I^2r$ for 120 s to find ${120 * n * ((3 * d) / 8) ** 2} J.`,
          ],
          [
            top ? 2 * n : 120 * n * ((3 * d) / 8) ** 2 * 7,
            top ? "choosing the known larger root" : "computing external heat",
          ],
          [
            top ? n : 120 * n * ((3 * d) / 7) ** 2,
            top
              ? "assuming maximum power"
              : "excluding internal resistance from total resistance",
          ],
          [
            top ? 5 * n : 2 * n * ((3 * d) / 8) ** 2,
            top
              ? "assuming the second load gave equal power"
              : "using minutes instead of seconds",
          ],
        );
      }
      if (top) {
        const p = n * d;
        return task(
          `The same cell delivers equal power to separate loads of $${n}$ Ω and $${4 * n}$ Ω. The current through the larger load is ${500 * d} mA. The cell has positive internal resistance $r$.`,
          "Find the maximum power obtainable with a variable resistive load.",
          1.125 * p * d,
          "W",
          "Load matching",
          tex`For a positive load $R$, $P=\frac{E^2}{R+2r+r^2/R}$ is largest at $R=r$.`,
          [
            `Equating load powers gives $${4 * n}+r=2(${n}+r)$, hence $r=${2 * n}$ Ω.`,
            `The emf is $${d / 2}(${4 * n}+${2 * n})=${3 * p}$ V.`,
            tex`Since $(R-r)^2\ge0$, $R+r^2/R\ge2r$ with equality only at $R=r$. Thus $P_{max}=E^2/(4r)=${1.125 * p * d}$ W.`,
          ],
          [p * d, "assuming either measured power is maximal"],
          [4.5 * p * d, "using short-circuit dissipation"],
          [2.25 * p * d, "including internal heating at matching"],
        );
      }
      const I = 0.75,
        t = d * 60;
      return task(
        `A cell with internal resistance ${n} Ω feeds ${2 * n} Ω and ${2 * n} Ω in parallel. It draws a total of 750 mA for ${d} min.`,
        form % 2
          ? "Find the energy dissipated in just one external resistor."
          : "Find the total energy supplied by the cell, including internal heating.",
        I * I * n * t * (form % 2 ? 0.5 : 2),
        "J",
        "Current division and heating",
        "Equal parallel branches split current equally; the internal resistor carries the total current.",
        [
          `Use $I=0.75$ A and $t=${t}$ s.`,
          `Parallel resistance is ${n} Ω; total resistance is ${2 * n} Ω. Each branch carries 0.375 A.`,
          form % 2
            ? `One branch releases $0.375^2(${2 * n})(${t})$ J.`
            : `The source supplies $0.75^2(${2 * n})(${t})$ J.`,
        ],
        [I * I * n * t, "counting only the combined load"],
        [
          I * I * n * t * (form % 2 ? 2 : 0.5),
          "confusing total heat with one branch",
        ],
        [I * I * n * d * (form % 2 ? 0.5 : 2), "using minutes for seconds"],
      );
    }
    case "Light": {
      if (easy)
        return task(
          `A ray arrives at ${n}° to the normal of a plane mirror.`,
          "Find the reflection angle from the normal.",
          n,
          "°",
          "Reflection",
          "The angles to the normal are equal.",
          [`Copy the incidence angle ${n}°.`],
          [90 - n, "using the mirror surface"],
          [2 * n, "doubling the angle"],
          [180 - 2 * n, "reporting deviation"],
        );
      const f = 2 * n;
      if (board)
        return task(
          `A convex lens has focal length ${f} cm. An object is ${2 * f} cm in front.`,
          "Determine the signed image distance.",
          2 * f,
          "cm",
          "Lens formula",
          tex`$\frac1v=\frac1f+\frac1u$ with negative $u$.`,
          [
            `Set $u=-${2 * f}$ cm.`,
            `The reciprocal difference is $1/${2 * f}$, hence the image is real.`,
          ],
          [-2 * f, "assuming a virtual image"],
          [f, "placing the image at focus"],
          [(2 * f) / 3, "adding reciprocal magnitudes"],
        );
      if (form % 3 !== 0) {
        const m = d;
        return task(
          `A thin converging lens forms an inverted real image ${m} times the object's size. Moving the object ${n} cm closer gives an upright image of the same absolute magnification. The lens is fixed.`,
          top
            ? "Find the separation between the two image positions. Use a single signed axis."
            : "Determine the focal length.",
          top ? n * m * m : (n * m) / 2,
          "cm",
          "Magnification and image reversal",
          tex`For object distance magnitude $u$, signed magnification is $-v/u$. Changing image orientation changes the sign of $v$.`,
          [
            tex`Use $\frac1f=\frac1v+\frac1u$. Initially $v=mu$ so $u_1=f(1+1/m)$.`,
            `For a virtual image $v=-mu$, hence $u_2=f(1-1/m)$. Thus $2f/m=${n}$ and $f=${(n * m) / 2}$ cm.`,
            top
              ? `The images lie on opposite sides. Separation is $m(u_1+u_2)=2mf=${n * m * m}$ cm.`
              : `Since $m=${m}>1$, the new object lies strictly between the focus and lens, as required.`,
          ],
          [
            n * m,
            top
              ? "subtracting image distance magnitudes"
              : "counting only one offset from the focus",
          ],
          [
            top ? (n * m) / 2 : n / (2 * m),
            top
              ? "reporting the focal length"
              : "inverting the magnification factor",
          ],
          [
            top ? (n * m * (m + 1)) / 2 : (n * (m + 1)) / 2,
            top
              ? "giving only the real image distance"
              : "reporting the original object distance",
          ],
        );
      }
      return task(
        `Two positions of the same thin convex lens yield sharp images on a fixed screen. The object-screen distance is ${9 * n} cm and the positions differ by ${3 * n} cm.`,
        top
          ? "Recover the focal length, then find the object distance magnitude for an upright image twice as tall."
          : "Find the focal length.",
        top ? n : f,
        "cm",
        "Conjugate positions",
        "The two positive distances exchange roles when the lens moves between conjugate positions.",
        [
          `The distances sum to ${9 * n} and differ by ${3 * n}, giving ${3 * n} and ${6 * n} cm.`,
          tex`$f=\frac{uv}{u+v}=${f}$ cm for distance magnitudes.`,
          top
            ? tex`Upright means $v=2u<0$. Therefore $1/f=-1/(2u)$ and $|u|=${n}$ cm.`
            : "Swapping object and screen distances preserves their reciprocal sum.",
        ],
        [3 * n, "giving the smaller conjugate distance"],
        [6 * n, "giving the larger conjugate distance"],
        [
          top ? f : (9 * n) / 4,
          top ? "placing the object at focus" : "assuming equal distances",
        ],
      );
    }
    case "Motion":
    case "Motion and Forces": {
      if (easy)
        return task(
          `A cyclist covers ${n * d} m in ${d} seconds.`,
          "Find average speed.",
          n,
          "m/s",
          "Average speed",
          "Average speed is distance divided by elapsed time.",
          [`Divide ${n * d} by ${d}.`],
          [n * d, "giving distance"],
          [n * d * d, "multiplying by time"],
          [1 / n, "inverting the rate"],
        );
      if (board)
        return task(
          `A velocity-time graph is a straight segment from (0 s, ${n} m/s) to (${2 * d} s, ${3 * n} m/s).`,
          "Find displacement.",
          4 * n * d,
          "m",
          "Velocity graph",
          "Area under the velocity graph is signed displacement.",
          [`Mean velocity is ${2 * n} m/s.`, `Multiply by ${2 * d} s.`],
          [6 * n * d, "using final speed throughout"],
          [2 * n * d, "using only the triangle"],
          [2 * n, "giving mean speed"],
        );
      return task(
        `A train accelerates uniformly from rest for $t$ s, cruises for ${d} s and brakes uniformly to rest in $2t$ s. It travels ${4 * n * d} m in ${4 * d} s.`,
        top
          ? "A second run doubles the acceleration time and halves the braking time at unchanged peak speed and cruise time. Find the new total distance."
          : "Find its peak speed.",
        top ? 4 * n * d : 1.6 * n,
        top ? "m" : "m/s",
        "Area and inverse motion",
        "Uniform acceleration and braking give triangular areas under a speed-time graph.",
        [
          `$3t+${d}=${4 * d}$ gives $t=${d}$ s.`,
          `For peak speed $p$, distance is $p(${d}+1.5t)$, giving $p=${numberText(1.6 * n)}$ m/s.`,
          top
            ? "The two triangular bases exchange lengths, so their combined area and the distance are unchanged."
            : "Check that the peak exceeds the average speed by a factor of 8/5.",
        ],
        ...((top
          ? [
              [8 * n * d, "doubling the whole trip"],
              [2 * n * d, "halving the whole trip"],
              [6.4 * n * d, "assuming the peak throughout"],
            ]
          : [
              [n, "reporting average speed"],
              [2 * n, "omitting the cruise plateau"],
              [4 * n, "counting only the cruise interval"],
            ]) as Trap[]),
      );
    }
    case "Chemical Reactions":
    case "Mole Concept":
    case "Acids, Bases and Salts": {
      const acid = s.chapter === "Acids, Bases and Salts",
        mole = s.chapter === "Mole Concept";
      if (easy)
        return task(
          acid
            ? `Completely neutralise ${n} mmol of sulfuric acid with NaOH.`
            : `React ${n} mmol of oxygen with excess hydrogen.`,
          acid
            ? "How many mmol of NaOH are needed?"
            : "How many mmol of water form?",
          2 * n,
          "mmol",
          acid ? "Neutralisation" : "Reaction ratios",
          acid
            ? "Each molecule of sulfuric acid supplies two acidic protons."
            : tex`$2\mathrm{H}_2+\mathrm{O}_2\to 2\mathrm{H}_2\mathrm{O}$ has a 1:2 oxygen to water ratio.`,
          [`Multiply ${n} by two.`],
          [n, "assuming a 1:1 ratio"],
          [n / 2, "inverting the ratio"],
          [4 * n, "counting the coefficient twice"],
        );
      if (acid) {
        if (board)
          return task(
            `${2 * n} mL of 0.1 M sulfuric acid is fully neutralised by 0.1 M NaOH.`,
            "Find the volume of base.",
            4 * n,
            "mL",
            "Acid equivalents",
            "One mole of sulfuric acid consumes two moles of NaOH.",
            [
              `Acid amount is ${2 * n} × 0.1 mmol.`,
              "Double the amount and divide by 0.1 mmol/mL.",
            ],
            [2 * n, "assuming a monoprotic acid"],
            [n, "reversing stoichiometry"],
            [8 * n, "doubling twice"],
          );
        return task(
          `A dry mixture of sodium carbonate and sodium hydrogen carbonate releases ${3 * n} mmol of carbon dioxide with excess HCl. Complete neutralisation consumes ${5 * n} mmol of HCl.`,
          top
            ? "A fresh identical sample is heated until all bicarbonate becomes carbonate. A quarter of the solid residue is lost. How much HCl will the remaining homogeneous sample consume?"
            : "How many mmol of sodium carbonate were present initially?",
          top ? 3.75 * n : 2 * n,
          "mmol",
          "Mixture stoichiometry",
          "Carbonate consumes two acid equivalents and bicarbonate consumes one. Both yield one carbon dioxide per formula unit.",
          [
            `Let amounts be $x,y$ mmol. Gas gives $x+y=${3 * n}$.`,
            `Acid gives $2x+y=${5 * n}$, so $x=${2 * n}$ and $y=${n}$.`,
            top
              ? tex`$2\mathrm{NaHCO}_3\to\mathrm{Na}_2\mathrm{CO}_3+\mathrm{CO}_2+\mathrm{H}_2\mathrm{O}$. After the loss the residue consumes $0.75(2x+y)=${3.75 * n}$ mmol.`
              : "Substitution recovers both measured totals.",
          ],
          [
            3 * n,
            top
              ? "discarding the new carbonate before allowing for loss"
              : "using the total gas amount",
          ],
          [
            top ? 5 * n : n,
            top ? "ignoring the lost solid" : "giving the bicarbonate amount",
          ],
          [
            top ? 4.5 * n : 2.5 * n,
            top
              ? "assuming each bicarbonate gives a whole carbonate unit"
              : "halving all acid equivalents",
          ],
        );
      }
      if (board)
        return task(
          `${10 * n} g of pure calcium carbonate is decomposed completely. Molar masses in g/mol are 100 for calcium carbonate and 44 for carbon dioxide.`,
          "Find the mass of carbon dioxide released.",
          4.4 * n,
          "g",
          "Thermal decomposition",
          tex`$\mathrm{CaCO}_3\to\mathrm{CaO}+\mathrm{CO}_2$ has a 1:1 mole ratio.`,
          [
            `Divide the sample mass by 100 to get ${n / 10} mol.`,
            "Multiply the amount by 44 g/mol.",
          ],
          [10 * n, "equating reactant and gas masses"],
          [5.6 * n, "reporting the solid residue"],
          [44 * n, "moving the decimal one place"],
        );
      if (form % 3 === 0) {
        return task(
          tex`A mixture of copper metal and black $\mathrm{CuO}$ weighs ${144 * n} mg. Complete reduction with hydrogen leaves ${128 * n} mg of solids. All water vapour escapes. Use Cu = 64, O = 16 and H = 1.`,
          top
            ? `Oxygen is readmitted until the mass is ${152 * n} mg. What mass of metallic copper remains, assuming only the black oxide forms?`
            : "What was the mass of copper metal in the original mixture?",
          top ? 32 * n : 64 * n,
          "mg",
          "Successive mass changes",
          tex`$\mathrm{CuO}+\mathrm{H}_2\to\mathrm{Cu}+\mathrm{H}_2\mathrm{O}$ removes only the oxygen from the solid phase.`,
          [
            `Oxygen loss of ${16 * n} mg corresponds to ${n} mmol of oxide.`,
            `Original oxide weighed ${80 * n} mg, leaving ${64 * n} mg of original copper metal.`,
            top
              ? `The gain of ${24 * n} mg oxygen binds four times that mass of Cu. Free copper is therefore $${128 * n}-${96 * n}=${32 * n}$ mg.`
              : `The oxide contributed another ${64 * n} mg of copper, consistent with the reduced mass.`,
          ],
          [
            top ? 96 * n : 80 * n,
            top
              ? "giving the copper bound in oxide"
              : "giving the initial oxide mass",
          ],
          [128 * n, "reporting all copper atoms as free metal"],
          [
            top ? 64 * n : 16 * n,
            top
              ? "assuming the starting composition was restored"
              : "giving just the oxygen loss",
          ],
        );
      }
      return task(
        `A sample of black oxide A is reduced by hydrogen to a reddish metal B and ${18 * n} mg water. B is heated in excess oxygen to regenerate A. Take Cu = 64, O = 16, H = 1. The original sample included ${20 * n} mg of inert sand.`,
        top
          ? "If only 75% of B reoxidises before heating stops, what is the mass of all solids including sand?"
          : mole
            ? "Find the mass of pure oxide originally present."
            : "Find the mass of all solid material immediately after reduction.",
        (top ? 96 : mole ? 80 : 84) * n,
        "mg",
        "Redox and mass balance",
        tex`$\mathrm{CuO}+\mathrm H_2\to\mathrm{Cu}+\mathrm H_2\mathrm O$ removes one oxygen atom per water molecule.`,
        [
          `Water has amount ${n} mmol, so A is CuO and B is ${64 * n} mg copper.`,
          `Oxygen lost is ${16 * n} mg. Initial oxide mass was ${80 * n} mg.`,
          top
            ? `Oxygen regained is $0.75(${16 * n})=${12 * n}$ mg. Add copper and sand to obtain ${96 * n} mg.`
            : mole
              ? "Exclude the chemically unchanged sand."
              : "Add the sand to the copper, excluding water vapour.",
        ],
        [64 * n, "giving copper alone"],
        [100 * n, "using the original impure mass"],
        [
          top ? 84 * n : 82 * n,
          top
            ? "omitting reoxidation"
            : "subtracting water mass instead of oxygen from the impure mass",
        ],
      );
    }

    case "Linear Equations":
    case "Algebra": {
      if (easy || board)
        return task(
          board
            ? `A taxi adds a fixed fee of ₹${d} to ₹${d} per km. A ride costs ₹${d * (n + 1)}.`
            : `$${d}x=${n * d}$.`,
          board ? "Find the distance in km." : "Find $x$.",
          n,
          board ? "km" : "",
          "Inverse operations",
          "Undo addition before undoing multiplication.",
          [
            board
              ? `Remove ₹${d} to get ₹${d * n}.`
              : "Identify the coefficient.",
            `Divide ${n * d} by ${d}.`,
          ],
          [n * d, "stopping before division"],
          [board ? n + 1 : n / d, "ignoring the fixed term or dividing twice"],
          [
            board ? n + 2 : n * d * d,
            "applying the inverse in the wrong direction",
          ],
        );
      if (form % 2)
        return task(
          `A tank starts with ${n} L. After ${d} minutes of filling at a constant rate it holds ${n + d * n} L.`,
          "If a second identical inlet opens now, how many more minutes are needed to reach " +
            (n + 3 * d * n) +
            " L?",
          d,
          "min",
          "Changing rates",
          "The initial volume must be subtracted before calculating the flow rate.",
          [
            `One inlet adds ${n} L per minute.`,
            `The remaining volume is ${2 * d * n} L.`,
            `Divide by the new rate of ${2 * n} L per minute.`,
          ],
          [2 * d, "ignoring the second inlet"],
          [d / 2, "doubling the rate twice"],
          [3 * d, "including elapsed time and using one inlet"],
        );
      return task(
        `A coach buys adult and student passes. An adult pass costs ₹${3 * d}, a student pass ₹${d}. There are ${3 * n} passes and the bill is ₹${5 * n * d}.`,
        top
          ? "Adult fares now fall by a third. If the same quantities and total bill are retained, find the increase per student pass."
          : "If two student passes are exchanged for adult passes, find the revised bill.",
        top ? d / 2 : 5 * n * d + 4 * d,
        "₹",
        "Simultaneous constraints",
        "Subtract the cost of buying all student passes to isolate the adult premium.",
        [
          `The excess ₹${2 * n * d} pays for ${n} adult upgrades.`,
          `That leaves ${2 * n} student passes.`,
          top
            ? `The saving ₹${n * d} divided among ${2 * n} students gives ₹${d / 2} each.`
            : `Two upgrades add ₹${4 * d}.`,
        ],
        [top ? d : 5 * n * d, "ignoring the two-to-one ratio or the exchange"],
        [top ? 2 * d : 5 * n * d + 6 * d, "using gross prices"],
        [
          top ? d / 3 : 5 * n * d + 2 * d,
          "counting the wrong number of passengers",
        ],
      );
    }
    case "Geometry":
    case "Trigonometry":
    case "Probability":
    case "Elements":
    case "Carbon and Its Compounds":
    case "Our Environment":
    case "Energy and Waves": {
      const data: Record<string, [string, string, string, string, string]> = {
        Geometry: [
          `A triangle of altitude 4 cm has base $x$ cm.`,
          "area in cm²",
          "Half the base times height gives area.",
          "Triangle area",
          "cm²",
        ],
        Trigonometry: [
          `A ramp rises $x$ metres at $30^\\circ$.`,
          "slope length in metres",
          tex`$\sin30^\circ=1/2$ relates height to hypotenuse.`,
          "Sine ratio",
          "m",
        ],
        Probability: [
          `A bag contains $x$ red and $x$ blue counters.`,
          "total number of outcomes for one draw",
          "Individual counters are the equally likely outcomes.",
          "Sample space",
          "",
        ],
        Elements: [
          `A neutral atom has $x$ protons and equally many neutrons.`,
          "mass number",
          "The mass number counts protons and neutrons.",
          "Nuclear composition",
          "",
        ],
        "Carbon and Its Compounds": [
          `An unbranched alkene with one double bond has $x$ carbon atoms.`,
          "hydrogen count",
          "An acyclic monoalkene has twice as many hydrogen atoms as carbon atoms.",
          "Unsaturation",
          "",
        ],
        "Our Environment": [
          `With 10% transfer, producers store $20x$ kJ.`,
          "energy at the primary consumer level in kJ",
          "One transfer retains one tenth of the producer energy.",
          "Trophic transfer",
          "kJ",
        ],
        "Energy and Waves": [
          `A wave of frequency $x$ Hz has wavelength 2 m.`,
          "speed in metres per second",
          "Multiply frequency by wavelength to get wave speed.",
          "Wave speed",
          "m/s",
        ],
      };
      const [given, label, rule, concept, unit] = data[s.chapter];
      return task(
        given +
          (easy
            ? ` Take $x=${n}$.`
            : board
              ? ` The value of $x$ is half of ${2 * n}.`
              : ` The numerical value of the ${label} exceeds $x$ by ${n}.`),
        top
          ? `If $x$ increases by $p$ and the original ${label} triples, determine $p$.`
          : `Find the ${label}.`,
        2 * n,
        top ? "" : unit,
        concept,
        rule,
        [
          rule,
          easy || board
            ? `Use $x=${n}$.`
            : `Solve $2x-x=${n}$ to recover $x=${n}$.`,
          top
            ? `Set $2(x+p)=6x$ so $p=2x=${2 * n}$.`
            : `Double $x$ to get ${2 * n}.`,
        ],
        [n, "giving the base parameter"],
        [n / 2, "halving instead of doubling"],
        [
          top ? 3 * n : 4 * n,
          top
            ? "reporting the new parameter rather than the change"
            : "applying the scale twice",
        ],
      );
    }

    case "Chemical Kinetics": {
      if (easy)
        return task(
          `A first-order process starts with ${2 * n} mmol.`,
          "How much remains after one half-life?",
          n,
          "mmol",
          "Half-life",
          "One half-life halves the current amount.",
          ["Divide the initial amount by two."],
          [2 * n, "retaining the entire amount"],
          [n / 2, "applying two halvings"],
          [0, "assuming completion"],
        );
      if (board)
        return task(
          `After ${3 * n} minutes a first-order process has converted 87.5% of its reactant.`,
          "Find the half-life.",
          n,
          "min",
          "Fraction remaining",
          tex`Three halvings leave $\frac18$.`,
          ["The unreacted fraction is 12.5%.", `Divide ${3 * n} by 3.`],
          [3 * n, "ignoring repeated halvings"],
          [1.5 * n, "counting two half-lives"],
          [0.75 * n, "counting four half-lives"],
        );
      return task(
        `A first-order process runs for ${2 * n} min at temperature T and then ${n} min at a higher temperature where the rate constant doubles. Only 6.25% remains.`,
        top
          ? `A fresh run at the higher temperature lasts $${(d * n) / 2}$ min. Find the percentage of reactant converted.`
          : "Determine the half-life at T.",
        top ? 100 * (1 - 2 ** -d) : n,
        top ? "%" : "min",
        "Piecewise kinetics",
        "For first-order decay, the exponents from successive stages add regardless of their order.",
        [
          `Equivalent time at T is $${2 * n}+2(${n})=${4 * n}$ min.`,
          tex`$6.25\%=1/16$ means four half-lives. At T each lasts ${n} minutes.`,
          top
            ? `The hotter half-life is ${n / 2} min. After ${d} halvings only ${100 * 2 ** -d}% remains.`
            : "The hotter stage accounts for two of the four halvings.",
        ],
        [
          top ? 100 * 2 ** -d : 0.75 * n,
          top
            ? "giving the percentage left"
            : "ignoring the temperature change",
        ],
        [
          top ? 100 * (1 - 2 ** (-d / 2)) : 0.5 * n,
          top
            ? "using the original temperature for the fresh run"
            : "giving the hotter half-life",
        ],
        [
          top ? 100 * (1 - 2 ** (-2 * d)) : 2 * n,
          top
            ? "applying the rate doubling twice"
            : "counting only two halvings",
        ],
      );
    }
    case "The Cell":
    case "Cell Division":
    case "Life Processes":
    case "Heredity": {
      const life = s.chapter === "Life Processes",
        gene = s.chapter === "Heredity";
      if (easy)
        return task(
          life
            ? `The heart pumps ${n} mL per beat at 60 beats per minute.`
            : gene
              ? `A diploid organism has ${2 * n} chromosomes.`
              : `A culture of ${n} cells divides once by mitosis.`,
          life
            ? "Find cardiac output in mL per minute."
            : gene
              ? "How many chromosomes are in a normal gamete?"
              : "How many cells result?",
          life ? 60 * n : gene ? n : 2 * n,
          life ? "mL/min" : "",
          life ? "Cardiac output" : gene ? "Meiosis" : "Mitosis",
          life
            ? "Multiply stroke volume by heart rate."
            : gene
              ? "Gametes are haploid."
              : "Mitosis followed by cytokinesis doubles the cell count.",
          [life ? `Use ${n} × 60.` : gene ? `Halve ${2 * n}.` : `Double ${n}.`],
          [life ? n : gene ? 2 * n : n, "copying the initial quantity"],
          [
            life ? n / 60 : gene ? 4 * n : 4 * n,
            "reversing the ratio or doubling twice",
          ],
          [life ? 600 * n : n / 2, "using the wrong scale factor"],
        );
      if (gene) {
        if (board)
          return task(
            `Two heterozygotes $Tt$ are crossed. $T$ is fully dominant. Of the offspring, ${3 * n} are tall.`,
            "Among these, how many are expected to be homozygous?",
            n,
            "",
            "Conditional genotype",
            "The tall classes have genotype ratio 1 TT to 2 Tt.",
            [
              "Exclude tt from the tall group.",
              `Multiply ${3 * n} by one third.`,
            ],
            [2 * n, "counting heterozygotes"],
            [0.75 * n, "using the unfiltered probability"],
            [1.5 * n, "treating genotypes as equally likely"],
          );
        if (form % 3 === 1) {
          const all = 12 * n;
          return task(
            tex`A tall plant population contains only $TT$ and $Tt$. A random parent is test-crossed with $tt$ for each offspring. A quarter of short offspring die before scoring, while all tall ones survive. Of ${11 * n} survivors, ${3 * n} are short. Treat frequencies as exact.`,
            top
              ? `A new group of ${all} random parents from the original population each produces two offspring by the same test cross. How many families are expected to have two surviving short offspring?`
              : `Out of ${33 * n} parents in the original population, how many are expected to be heterozygotes?`,
            top ? (9 * n) / 8 : 22 * n,
            "",
            "Selection bias and genotype frequency",
            "Only a heterozygous parent can produce short offspring in this test cross. Survival changes the observed proportions.",
            [
              `Before selection there were ${4 * n} short offspring and ${8 * n} tall offspring.`,
              tex`Short offspring make up $\frac13$ before selection. Since half the offspring of $Tt$ are short, the heterozygote fraction is $\frac23$.`,
              top
                ? tex`Among ${8 * n} expected heterozygous parents, each family succeeds with probability $(\frac12\cdot\frac34)^2$. The expectation is $\frac{9}{8}\cdot ${n}=${(9 * n) / 8}$.`
                : tex`$${33 * n}\cdot\frac23=${22 * n}$.`,
            ],
            [
              top ? 2 * n : 18 * n,
              top
                ? "ignoring mortality"
                : "doubling the uncorrected survivor fraction",
            ],
            [
              top ? (3 * n) / 4 : 11 * n,
              top
                ? "sampling a new parent independently for each sibling"
                : "reporting the original short fraction",
            ],
            [
              top ? 3 * n : 33 * n * 0.75,
              top
                ? "counting survival of the first offspring alone"
                : "using the survival rate as a genotype frequency",
            ],
          );
        }
        return task(
          `A randomly chosen tall pea plant from $Tt\\times Tt$ is crossed with $tt$. Tallness is fully dominant. In breeding trial ${n}, its first ${d} offspring are all tall. Cross outcomes are independent given the parental genotype.`,
          top
            ? "What is the probability that the next offspring is short? Give the denominator in lowest terms."
            : "In a population of " +
                3 * n * 2 ** d +
                " such tall parents before testing, how many heterozygous parents are expected to pass this test?",
          top ? 2 ** d + 2 : 2 * n,
          "",
          "Conditional test cross",
          "Among tall parents TT and Tt have prior odds 1:2. Only Tt risks producing short offspring.",
          [
            tex`After removing short parents, $P(Tt)=\frac23$.`,
            tex`A heterozygote passes with probability $2^{-${d}}$; TT always passes.`,
            top
              ? tex`Updated odds TT:Tt are $${2 ** d}:2$, so the chance of a short offspring is $\frac{2}{${2 ** d}+2}\cdot\frac12=\frac1{${2 ** d + 2}}$.`
              : `Multiply the number of parents by $2/3$ and divide by ${2 ** d}.`,
          ],
          [top ? 2 ** d : 3 * n, "ignoring the initial genotype ratio"],
          [
            top ? 2 ** (d - 1) + 1 : 2 * n * 2 ** d,
            top
              ? "giving the posterior for Tt alone"
              : "ignoring the observed offspring",
          ],
          [
            top ? 2 : n,
            top
              ? "assuming the parent must be heterozygous"
              : "counting one heterozygote class only",
          ],
        );
      }
      if (life) {
        if (board)
          return task(
            `A shoot loses ${5 * n} mg of water in 5 min. A matched apparatus without the shoot loses ${n} mg over that time.`,
            "Find the corrected transpiration rate.",
            (4 * n) / 5,
            "mg/min",
            "Experimental controls",
            "Subtract background evaporation measured over the same interval.",
            [`Net loss is ${4 * n} mg.`, "Divide by 5 minutes."],
            [n, "ignoring the control"],
            [4 * n, "giving loss instead of rate"],
            [(6 * n) / 5, "adding background evaporation"],
          );
        return task(
          `A pondweed chamber gains ${3 * n} mg oxygen over 15 min in light and loses ${n} mg in 10 min in darkness. Respiration is constant and gross photosynthesis is proportional to light intensity.`,
          top
            ? `During a cycle of ${6 * d} minutes with adjustable light duration, determine the minimum number of light minutes at half intensity to avoid net oxygen loss.`
            : "How much oxygen is produced by gross photosynthesis in 30 min at the original light intensity?",
          top ? 4 * d : 9 * n,
          top ? "min" : "mg",
          "Gross versus net exchange",
          "Light readings measure production minus respiration. Respiration continues in darkness.",
          [
            `Respiration is ${n / 10} mg/min and net light production is ${n / 5} mg/min.`,
            `Gross production is ${(3 * n) / 10} mg/min at full intensity.`,
            top
              ? `Half intensity for ${4 * d} minutes produces ${(3 * n * d) / 5} mg, exactly balancing ${6 * d} minutes of respiration.`
              : `Multiply the gross rate by 30 to get ${9 * n} mg.`,
          ],
          [
            top ? 2 * d : 6 * n,
            top
              ? "using full intensity"
              : "using full-light net rate throughout",
          ],
          [
            top ? 3 * d : 2 * n,
            top
              ? "halving the cycle without balancing rates"
              : "using net rate for ten minutes",
          ],
          [
            top ? 6 * d : 3 * n,
            top
              ? "halving the net rate instead of gross production"
              : "giving respiration alone",
          ],
        );
      }
      return task(
        board
          ? `${n} cells divide synchronously for three rounds.`
          : `A culture divides synchronously. After two rounds, a quarter of cells stop dividing but survive. The rest complete two more rounds. There are now ${13 * n} living cells.`,
        board
          ? "If half the resulting cells are sampled, how many are left?"
          : top
            ? "A second culture starts with the same number, but arrest occurs after one round instead. How many cells are alive after four rounds, assuming the same arrest fraction?"
            : "Find the initial number of cells.",
        board ? 4 * n : top ? 12.5 * n : n,
        "cells",
        "Population and arrest",
        "Arrested cells survive without contributing further descendants.",
        board
          ? [`Three rounds yield ${8 * n} cells.`, "Remove half the culture."]
          : [
              `After two divisions $4x$ cells split into $x$ arrested and $3x$ dividing.`,
              `The total $x+4(3x)=${13 * n}$ gives $x=${n}$.`,
              top
                ? `After round one, $x/2$ arrest and $3x/2$ divide three times, so total is $12.5x=${12.5 * n}$.`
                : "Substitution restores the observed population.",
            ],
        [
          board ? 8 * n : 16 * n,
          "assuming uninterrupted proliferation and keeping all cells",
        ],
        [
          board ? 3 * n : 12 * n,
          "ignoring the arrested survivors or using linear growth",
        ],
        [board ? 2 * n : 13 * n, "miscounting division rounds"],
      );
    }
    default:
      return undefined;
  }
}

const falseFacts: Record<string, string> = {
  "Quadratic Equations":
    "If both roots of a quadratic are positive, the discriminant must be strictly positive.",
  "Arithmetic Progressions":
    "For every increasing AP with positive terms, doubling the number of terms doubles their sum.",
  Electricity:
    "A cell supplies maximum power to an external load when its total current is greatest.",
  Light: "A converging lens always produces a real image of a real object.",
  Differentiation:
    "A horizontal tangent guarantees a local extremum for every differentiable function.",
  "Chemical Reactions":
    "The coefficients in a balanced equation give the ratio of reacting masses.",
  "Chemical Kinetics":
    "For a first-order reaction the amount consumed during each successive half-life is constant.",
  "Acids, Bases and Salts":
    "Equal volumes of an acid and a base of equal molarity always neutralise one another completely.",
  Heredity:
    "A dominant phenotype uniquely identifies the genotype of a diploid individual.",
  "Life Processes": "A green shoot respires only when photosynthesis stops.",
  Motion:
    "The average speed always equals the magnitude of the average velocity.",
  "Cell Division":
    "DNA replicates immediately before each of the two meiotic divisions.",
  "Mole Concept":
    "Equal masses of any two gases contain equal numbers of molecules.",
};
const relatedFacts: Record<string, string> = {
  "Quadratic Equations":
    "Multiplying a polynomial by a nonzero constant preserves its roots.",
  "Arithmetic Progressions":
    "Reversing a finite AP changes the sign of the common difference.",
  Electricity: "An ideal voltmeter placed across a load draws no current.",
  Light:
    "A ray travelling along the normal crosses a plane glass surface without changing direction.",
  Differentiation:
    "Adding a constant to a function leaves its derivative unchanged.",
  "Chemical Reactions":
    "The total charge is conserved in a balanced chemical equation.",
  "Chemical Kinetics":
    "A catalyst leaves the equilibrium constant unchanged at fixed temperature.",
  "Acids, Bases and Salts": "A conjugate acid and base differ by one proton.",
  Heredity:
    "In a diploid organism, the two alleles of a gene occupy corresponding loci on homologous chromosomes.",
  "Life Processes":
    "Guard cells change their turgor to regulate stomatal opening.",
  Motion:
    "A body moving at constant nonzero speed can have nonzero acceleration.",
  "Cell Division": "DNA replication precedes the first meiotic division.",
  "Mole Concept":
    "Equal volumes of ideal gases at the same temperature and pressure contain equal numbers of molecules.",
};
const numberText = (v: number) => String(Number(v.toFixed(6)));
export function tierQuestion(
  s: Slot,
  i: number,
  seed: number,
  tier: Tier,
  style: Assignment = {},
): Question {
  if (!Object.hasOwn(coreBooks, s.subject))
    return domainQuestion(s, i, seed, tier, style);
  const book = style.bookSource ?? "";
  const n =
      s.chapter === "Light" && tier === "Easy"
        ? 5.25 + ((seed + i * 7) % 97) / 4
        : 6 + 2 * ((seed + i * 7) % 97),
    d = 2 + ((seed + i) % 4);
  const base = seed + i;
  // Bias the exercise family without locking a long paper to a single stem.
  const form =
    /RD Sharma|Cengage/.test(book) && base % 3 === 0
      ? 2
      : /RS Aggarwal/.test(book) && base % 3 === 0
        ? 1
        : base;
  const p = scenario(s, tier, n, d, form);
  if (!p) return domainQuestion(s, i, seed, tier, style);
  const { context, ask, concept, steps, principle } = p;
  const format = (value: number) =>
    p.unit === "₹"
      ? "₹" + numberText(value)
      : numberText(value) + (p.unit ? " " + p.unit : "");
  const result = format(p.value),
    hard = tier === "Hard" || tier === "Challenge";
  const wrong = p.traps.map(([v, trap]) => ({ answer: format(v), trap }));
  const rotation = (seed + i * 3) % 4;
  let prompt = context + " " + ask,
    answer = result,
    options: string[] | undefined;
  let assertionReason: Question["assertionReason"],
    casePassage: string | undefined;
  let misconception = wrong
    .map((w) => w.answer + " comes from " + w.trap + ".")
    .join(" ");
  const method = /RD Sharma|Cengage|ML Aggarwal|Tandon/.test(book)
    ? "Set up a symbolic relation before inserting numerical values."
    : /RS Aggarwal/.test(book)
      ? "Show the unknown, equation and result in three lines."
      : /Exemplar|MTG|Oswaal|Educart/.test(book)
        ? "Explain why a plausible alternative approach fails."
        : /Verma|Arora/.test(book)
          ? "Draw a labelled model and mark which quantities remain fixed as the system changes."
          : /Lakhmir|Line-by-Line|Pradeep/.test(book)
            ? "Label the quantities in a sketch or observation table before solving."
            : book
              ? "Present your reasoning as a worked exercise with a check."
              : "";
  const check =
    tier === "Challenge"
      ? "Prove the result from the constraints and justify each discarded possibility."
      : tier === "Hard"
        ? "Link the governing principles and check your result against the data."
        : tier === "Medium"
          ? "Show the intermediate calculation."
          : "State the rule you used.";
  const example = wrong[(seed + i) % 3];
  if (s.assertion) {
    const truth = rotation !== 3;
    const assertion = `The requested result is ${truth ? result : example.answer}.`;
    const reason =
      rotation === 2
        ? (falseFacts[s.chapter] ??
          `The model remains valid after ${example.trap}.`)
        : rotation === 1
          ? (relatedFacts[s.chapter] ??
            "Changing the units of a measured length leaves the physical length unchanged.")
          : principle;
    assertionReason = { assertion, reason };
    options = reasons;
    answer = reasons[rotation];
    misconception =
      (rotation === 1
        ? "The reason is true independently but does not determine the requested result. "
        : rotation === 2
          ? `The assertion follows from the calculation. The reason is false. ${principle} `
          : "") + misconception;
  } else if (s.marks === 1) {
    const pool = [result, ...wrong.map((w) => w.answer)];
    if (new Set(pool).size !== 4)
      throw Error("Ambiguous options in " + s.chapter);
    options = [...pool.slice(rotation), ...pool.slice(0, rotation)];
    const prediction = (seed + i) % 3 === 0 ? result : example.answer;
    if (style.pyqTag?.includes("Practice") || /Exemplar|MTG/.test(book))
      prompt = `${context} ${ask} A student proposes ${prediction}. Choose the result supported by the data.`;
    else if (style.competency && style.pyqTag?.includes("SQP"))
      prompt = `${context} Use the observations to check the prediction that the result is ${prediction}. ${ask}`;
  } else if (s.marks === 4) {
    casePassage = context;
    prompt = `(a) State the relationship for ${concept.toLowerCase()}. (b) ${ask} (c) A student obtained ${example.answer}. Diagnose the error and correct their reasoning.`;
    answer = `(a) ${principle} (b) ${result}. (c) The error is ${example.trap}.`;
  } else {
    if (s.marks >= 3) prompt += " " + check;
    if (method) prompt += " " + method;
    if (s.marks === 5 && !hard) {
      prompt += ` Two students report ${wrong[0].answer} and ${wrong[1].answer}. For each, name the error.`;
    }
    if (s.marks === 5 && hard)
      prompt += ` A classmate obtained ${example.answer}. Identify the faulty assumption.`;
  }
  const bloomLevel =
    tier === "Challenge"
      ? s.marks >= 3
        ? "Evaluate"
        : "Analyze"
      : tier === "Hard"
        ? "Analyze"
        : tier === "Medium"
          ? s.assertion
            ? "Understand"
            : "Apply"
          : s.marks === 1 && !s.assertion
            ? "Remember"
            : "Understand";
  const explanation = [
    ...steps,
    `Result: ${result}.`,
    s.marks === 5 && hard
      ? `The competing result arises from ${example.trap}.`
      : "",
    s.marks === 5 && !hard
      ? wrong
          .slice(0, 2)
          .map((w) => `${w.answer} comes from ${w.trap}.`)
          .join(" ")
      : "",
    assertionReason ? answer : "",
  ]
    .filter(Boolean)
    .join(" ");
  const cues =
    s.marks === 5 && !hard
      ? [
          principle,
          steps.join(" "),
          ...wrong.slice(0, 2).map((w) => `Identify ${w.trap} in ${w.answer}.`),
        ]
      : [principle, ...steps];
  const markingRubric =
    s.marks === 1
      ? ["[1M] " + answer]
      : s.marks === 4
        ? [
            "[1M] " + principle,
            "[1M] " + steps[0],
            "[1M] " + result,
            "[1M] Reject " + example.trap,
          ]
        : Array.from(
            { length: s.marks },
            (_, j) =>
              "[1M] " +
              (j === s.marks - 1
                ? s.marks === 5 && hard
                  ? `Reject ${example.answer} because it results from ${example.trap}. Conclude ${result}.`
                  : "Conclusion: " + result
                : j < cues.length
                  ? cues[j]
                  : "Verify consistency with the given data."),
          );
  return educate({
    id: crypto.randomUUID(),
    batchId: "generated",
    grade: s.grade,
    chapter: s.chapter,
    subject: s.subject,
    marks: s.marks,
    difficulty: s.difficulty,
    difficultyTier: tier,
    concept,
    topic: concept,
    bloomLevel,
    misconception,
    prompt,
    answer,
    options,
    assertionReason,
    casePassage,
    explanation,
    markingRubric,
    source: "ai-generated",
    questionType: s.assertion
      ? "Assertion-Reason"
      : options
        ? "MCQ"
        : casePassage
          ? "Case-Study"
          : s.marks === 5
            ? "Long"
            : "Short",
    prerequisiteConcepts: [
      s.chapter + " fundamentals",
      ...(hard ? [concept + " constraints"] : []),
    ],
    socraticHints: [
      "Which given quantity constrains " + concept.toLowerCase() + "?",
      principle,
    ],
    pyqTag: style.pyqTag,
    bookSource: style.bookSource,
  });
}

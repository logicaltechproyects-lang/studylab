// math.js — the Math section's brain (no screens, so it can be tested with Node).
// Each topic has: the concept, why it matters in computing, a formula, and a generator that
// creates unlimited problems WITH their step-by-step solution (used for worked examples,
// "complete the last step" examples and practice). Based on the worked-example research:
// study a solved example → complete one → solve alone.

// ---------- small helpers ----------
export const rng = (seed = Date.now()) => {
  let s = seed >>> 0 || 1;
  return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
};
const int = (r, a, b) => a + Math.floor(r() * (b - a + 1));
const nz = (r, a, b) => { let v = 0; while (v === 0) v = int(r, a, b); return v; };
const pick = (r, list) => list[Math.floor(r() * list.length)];
const sgn = (n) => (n < 0 ? `− ${-n}` : `+ ${n}`);
const coef = (a, v = "x") => (a === 1 ? v : a === -1 ? `-${v}` : `${a}${v}`);
const gcd = (a, b) => (b ? gcd(b, a % b) : Math.abs(a));
const frac = (n, d) => { const g = gcd(n, d); return d / g === 1 ? `${n / g}` : `${n / g}/${d / g}`; };

// Normalize an answer so "5x - 4", "5X-4" and "5x+-4" compare equal.
export const normAnswer = (s) => String(s ?? "").toLowerCase().replace(/\s+/g, "").replace(/\+-/g, "-").replace(/^\+/, "").replace(/−/g, "-");
const num = (s) => {
  const t = normAnswer(s).replace(/,/g, ".");
  if (/^-?\d+\/\d+$/.test(t)) { const [a, b] = t.split("/").map(Number); return a / b; }
  return /^-?\d*\.?\d+$/.test(t) ? Number(t) : NaN;
};

// Check an answer against a problem. Returns true/false.
export function checkMath(problem, input) {
  const x = normAnswer(input);
  if (!x) return false;
  if (problem.kind === "number") {
    const v = num(x.replace(/^[a-z]=/, ""));
    return Number.isFinite(v) && Math.abs(v - problem.answer) < 1e-6;
  }
  if (problem.kind === "set") { // several numbers in any order, e.g. two roots or x and y
    let got = x.replace(/[a-z]=/g, "").split(/[,;y]|and/).map(num).filter(Number.isFinite);
    let want = [...problem.answer];
    if (!problem.ordered) { got = got.sort((a, b) => a - b); want = want.sort((a, b) => a - b); }
    return got.length === want.length && got.every((v, i) => Math.abs(v - want[i]) < 1e-6);
  }
  return [problem.answer, ...(problem.alt || [])].some((a) => normAnswer(a) === x);
}

// ---------- the topics ----------
export const TOPICS = [
  // ===== Algebra =====
  {
    id: "order-ops", group: "Algebra", title: "Order of operations", level: 1,
    concept: "When an expression has several operations, follow the order: Parentheses, Exponents, Multiplication and Division (left to right), Addition and Subtraction (left to right).",
    why: "Programming languages follow the same order. In Python, 2 + 3 * 4 is 14, not 20.",
    formula: "P → E → × ÷ → + −",
    gen(r) {
      const a = int(r, 2, 20), b = int(r, 2, 9), c = int(r, 2, 9), e = int(r, 2, 6), d = e * int(r, 1, 9);
      const ans = a + b * c - d / e;
      return { kind: "number", q: `Calculate: ${a} + ${b} × ${c} − ${d} ÷ ${e}`, answer: ans,
        steps: [`Multiplication first: ${b} × ${c} = ${b * c}`, `Then division: ${d} ÷ ${e} = ${d / e}`, `Now left to right: ${a} + ${b * c} − ${d / e} = ${ans}`],
        mis: [{ v: ((a + b) * c - d) / e, msg: "You went left to right without priorities. Multiplication and division come before addition and subtraction." }] };
    },
  },
  {
    id: "like-terms", group: "Algebra", title: "Combining like terms", level: 1,
    concept: "Like terms have the same variable with the same exponent (3x and 5x). You add their coefficients; numbers without x are combined separately.",
    why: "Simplifying expressions is what compilers and calculators do to make code faster.",
    formula: "ax + bx = (a + b)x",
    gen(r) {
      const a = nz(r, -9, 9), b = nz(r, -9, 9), c = nz(r, -9, 9), d = nz(r, -9, 9);
      const A = a + b, C = c + d;
      const ans = A === 0 ? `${C}` : `${coef(A)}${C === 0 ? "" : C > 0 ? `+${C}` : C}`;
      return { kind: "text", q: `Simplify: ${coef(a)} ${sgn(c)} ${b < 0 ? "−" : "+"} ${coef(Math.abs(b))} ${sgn(d)}   (answer like 5x-4)`, answer: ans,
        alt: [ans.replace(/^1x/, "x")],
        steps: [`Group the x terms: ${a}x and ${b}x → ${a} + ${b} = ${A}, so ${coef(A)}`, `Group the numbers: ${c} + ${d} = ${C}`, `Result: ${ans}`] };
    },
  },
  {
    id: "distribute", group: "Algebra", title: "Distributive property", level: 1,
    concept: "a(b + c) = ab + ac. Multiply the number outside by EVERY term inside the parentheses. Watch the signs.",
    why: "Distributing and factoring are how you rewrite formulas, for example to calculate prices with tax.",
    formula: "a(x + b) = ax + ab",
    gen(r) {
      const a = nz(r, -8, 8), b = nz(r, -9, 9);
      const ans = `${coef(a)}${a * b > 0 ? `+${a * b}` : a * b}`;
      return { kind: "text", q: `Expand: ${a}(x ${sgn(b)})   (answer like 3x+6)`, answer: ans,
        steps: [`Multiply ${a} by x: ${coef(a)}`, `Multiply ${a} by ${b}: ${a * b}`, `Result: ${ans}`] };
    },
  },
  {
    id: "linear-eq", group: "Algebra", title: "Linear equations", level: 1,
    concept: "To solve ax + b = c, undo the operations in reverse order: first subtract b from both sides, then divide both sides by a. What you do to one side, you do to the other.",
    why: "Solving for an unknown is the base of every formula you will program: find the price, the time, the size.",
    formula: "ax + b = c  →  x = (c − b) ÷ a",
    gen(r) {
      const a = nz(r, -9, 9), x = int(r, -10, 10), b = nz(r, -20, 20), c = a * x + b;
      return { kind: "number", q: `Solve for x: ${coef(a)} ${sgn(b)} = ${c}`, answer: x,
        steps: [`Subtract ${b} from both sides: ${coef(a)} = ${c} − (${b}) = ${c - b}`, `Divide both sides by ${a}: x = ${c - b} ÷ ${a}`, `x = ${x}`],
        mis: [{ v: (c + b) / a, msg: `Sign mistake: to remove ${sgn(b).replace(" ", "")} you must do the OPPOSITE operation on both sides.` }, { v: -x, msg: "Check the sign of your answer: put it back in the equation and see if both sides are equal." }] };
    },
  },
  {
    id: "both-sides", group: "Algebra", title: "Variables on both sides", level: 2,
    concept: "Move all x terms to one side and all numbers to the other. Then solve as a normal linear equation.",
    why: "Comparing two plans (for example two phone plans) means setting two expressions equal.",
    formula: "ax + b = cx + d  →  (a − c)x = d − b",
    gen(r) {
      let a = nz(r, -9, 9), c = nz(r, -9, 9);
      if (a === c) c = a + 1;
      const x = int(r, -8, 8), b = nz(r, -15, 15), d = (a - c) * x + b;
      return { kind: "number", q: `Solve for x: ${coef(a)} ${sgn(b)} = ${coef(c)} ${sgn(d)}`, answer: x,
        steps: [`Subtract ${coef(c)} from both sides: ${coef(a - c)} ${sgn(b)} = ${d}`, `Subtract ${b}: ${coef(a - c)} = ${d - b}`, `Divide by ${a - c}: x = ${x}`],
        mis: [{ v: -x, msg: "Your answer has the wrong sign. When a term changes side, its sign changes too." }, { v: (d - b) / (a + c), msg: `You added ${a}x and ${c}x. To move ${coef(c)} to the left side you must SUBTRACT it.` }] };
    },
  },
  {
    id: "inequalities", group: "Algebra", title: "Linear inequalities", level: 2,
    concept: "Solve like an equation, with one important rule: if you multiply or divide by a NEGATIVE number, the inequality sign flips (< becomes >).",
    why: "Conditions in code (if grade >= 70) are inequalities. Knowing which values pass is the same skill.",
    formula: "−2x < 6  →  x > −3",
    gen(r) {
      const a = nz(r, -6, 6), x = int(r, -8, 8), b = nz(r, -10, 10), c = a * x + b;
      const sign = pick(r, ["<", ">"]);
      const flip = a < 0 ? (sign === "<" ? ">" : "<") : sign;
      const ans = `x${flip}${x}`;
      const noFlip = `x${sign}${x}`;
      return { kind: "text", q: `Solve: ${coef(a)} ${sgn(b)} ${sign} ${c}   (answer like x<3)`, answer: ans,
        mis: a < 0 ? [{ t: noFlip, msg: `You divided by ${a}, a negative number, so the sign must FLIP: ${sign} becomes ${flip}.` }] : [],
        steps: [`Subtract ${b}: ${coef(a)} ${sign} ${c - b}`, `Divide by ${a}${a < 0 ? " — negative, so the sign FLIPS" : ""}`, `Result: ${ans.replace(/([<>])/, " $1 ")}`] };
    },
  },
  {
    id: "functions", group: "Algebra", title: "Evaluating functions", level: 1,
    concept: "A function f(x) is a rule: you give it an input x and it gives one output. To evaluate f(3), replace every x with 3 (use parentheses for negative numbers).",
    why: "A function in math is exactly a function in Python: def f(x): return 2*x + 1.",
    formula: "f(x) = ax² + bx + c",
    gen(r) {
      const quad = r() < 0.5;
      const a = quad ? 1 : nz(r, -6, 6), b = nz(r, -6, 6), c = int(r, -9, 9), k = int(r, -4, 5);
      const val = quad ? k * k + b * k + c : a * k + b;
      const rule = quad ? `x² ${sgn(b).replace(/ (\d+)/, " $1x")} ${sgn(c)}` : `${coef(a)} ${sgn(b)}`;
      return { kind: "number", q: `If f(x) = ${rule}, find f(${k}).`, answer: val,
        steps: quad
          ? [`Replace x with (${k}): (${k})² ${b < 0 ? "−" : "+"} ${Math.abs(b)}·(${k}) ${sgn(c)}`, `= ${k * k} ${b * k < 0 ? "−" : "+"} ${Math.abs(b * k)} ${sgn(c)}`, `f(${k}) = ${val}`]
          : [`Replace x with (${k}): ${a}·(${k}) ${sgn(b)}`, `= ${a * k} ${sgn(b)}`, `f(${k}) = ${val}`] };
    },
  },
  {
    id: "slope", group: "Algebra", title: "Slope of a line", level: 2,
    concept: "The slope m tells how much y changes when x increases by 1. Between two points: m = (y₂ − y₁) ÷ (x₂ − x₁). Positive slope goes up, negative goes down.",
    why: "Slope is a rate: speed, price per item, download speed. Charts in data analysis are full of slopes.",
    formula: "m = (y₂ − y₁) / (x₂ − x₁)",
    gen(r) {
      const m = nz(r, -5, 5), x1 = int(r, -5, 4), dx = int(r, 1, 5), y1 = int(r, -9, 9);
      const x2 = x1 + dx, y2 = y1 + m * dx;
      return { kind: "number", q: `Find the slope between (${x1}, ${y1}) and (${x2}, ${y2}).`, answer: m,
        steps: [`Change in y: ${y2} − (${y1}) = ${y2 - y1}`, `Change in x: ${x2} − (${x1}) = ${dx}`, `m = ${y2 - y1} ÷ ${dx} = ${m}`],
        mis: [{ v: dx / (y2 - y1), msg: "You divided x by y. Slope is the change in y OVER the change in x (rise over run)." }, { v: -m, msg: "Wrong sign: subtract in the same order on top and bottom (second point minus first point)." }] };
    },
  },
  {
    id: "exponents", group: "Algebra", title: "Laws of exponents", level: 2,
    concept: "When you multiply powers with the same base, add the exponents: xᵃ · xᵇ = xᵃ⁺ᵇ. When you divide, subtract them. A power of a power multiplies them: (xᵃ)ᵇ = xᵃᵇ.",
    why: "Memory sizes grow in powers of 2 (2¹⁰ = 1024). Exponent laws make those calculations quick.",
    formula: "xᵃ·xᵇ = xᵃ⁺ᵇ   xᵃ/xᵇ = xᵃ⁻ᵇ   (xᵃ)ᵇ = xᵃᵇ",
    gen(r) {
      const a = int(r, 2, 9), b = int(r, 2, 9), type = pick(r, ["mul", "div", "pow"]);
      const ans = type === "mul" ? a + b : type === "div" ? a - b : a * b;
      const q = type === "mul" ? `x^${a} · x^${b} = x^?` : type === "div" ? `x^${a} ÷ x^${b} = x^?` : `(x^${a})^${b} = x^?`;
      const rule = type === "mul" ? "add" : type === "div" ? "subtract" : "multiply";
      return { kind: "number", q: `${q}   (write the exponent)`, answer: ans,
        steps: [`Same base x, so ${rule} the exponents`, `${a} ${type === "mul" ? "+" : type === "div" ? "−" : "×"} ${b} = ${ans}`, `Answer: x^${ans}`],
        mis: [{ v: type === "mul" ? a * b : a + b, msg: type === "mul" ? "When you MULTIPLY powers with the same base, ADD the exponents (don't multiply them)." : type === "pow" ? "A power of a power MULTIPLIES the exponents (don't add them)." : "When you DIVIDE powers, SUBTRACT the exponents." }] };
    },
  },
  {
    id: "systems", group: "Algebra", title: "Systems of two equations", level: 3,
    concept: "Two equations with two unknowns. Elimination: add or subtract the equations so one variable disappears, solve for the other, then substitute back.",
    why: "Systems model two conditions at once — for example, how many 1000- and 2000-colón tickets were sold.",
    formula: "x + y = s,  x − y = d  →  x = (s + d)/2",
    gen(r) {
      const x = int(r, -6, 9), y = int(r, -6, 9), s = x + y, d = x - y;
      return { kind: "set", q: `Solve: x + y = ${s}  and  x − y = ${d}   (answer like x=2, y=3)`, answer: [x, y], ordered: true,
        steps: [`Add the equations: 2x = ${s} + (${d}) = ${s + d}`, `x = ${s + d} ÷ 2 = ${x}`, `Substitute: ${x} + y = ${s} → y = ${y}`] };
    },
  },
  {
    id: "quadratic", group: "Algebra", title: "Quadratic equations (factoring)", level: 3,
    concept: "To solve x² + bx + c = 0 by factoring, find two numbers that MULTIPLY to c and ADD to b. Then (x − r₁)(x − r₂) = 0, so x = r₁ or x = r₂.",
    why: "Quadratics describe curves: a ball's path, areas, and how some algorithms grow (n²).",
    formula: "x² + bx + c = (x − r₁)(x − r₂)",
    gen(r) {
      const r1 = int(r, -7, 7), r2 = int(r, -7, 7), b = -(r1 + r2), c = r1 * r2;
      const bx = b === 0 ? "" : ` ${b < 0 ? "−" : "+"} ${Math.abs(b) === 1 ? "" : Math.abs(b)}x`;
      const cc = c === 0 ? "" : ` ${sgn(c)}`;
      return { kind: "set", q: `Solve: x²${bx}${cc} = 0   (write both roots, like 2, -3)`, answer: r1 === r2 ? [r1] : [r1, r2],
        steps: [`Two numbers that multiply to ${c} and add to ${b}: ${-r1} and ${-r2}`, `Factor: (x ${sgn(-r1)})(x ${sgn(-r2)}) = 0`, `x = ${r1}${r1 === r2 ? " (double root)" : ` or x = ${r2}`}`] };
    },
  },

  // ===== Math for IT =====
  {
    id: "bin-dec", group: "Math for IT", title: "Binary to decimal", level: 1,
    concept: "Binary uses only 0 and 1. Each position is worth double the one on its right: 1, 2, 4, 8, 16, 32… Add the values where there is a 1.",
    why: "Every piece of data in a computer — text, images, programs — is stored in binary.",
    formula: "1011₂ = 8 + 0 + 2 + 1 = 11",
    gen(r) {
      const n = int(r, 5, 63), bits = n.toString(2);
      const parts = [...bits].map((b, i) => (b === "1" ? 2 ** (bits.length - 1 - i) : 0)).filter(Boolean);
      return { kind: "number", q: `Convert binary ${bits} to decimal.`, answer: n,
        steps: [`Positions from the right are worth ${[...bits].map((_, i) => 2 ** (bits.length - 1 - i)).join(", ")}`, `Add the positions with a 1: ${parts.join(" + ")}`, `= ${n}`],
        mis: [{ v: parseInt([...bits].reverse().join(""), 2), msg: "You read the bits backwards. The RIGHTMOST bit is worth 1, then 2, 4, 8… going left." }] };
    },
  },
  {
    id: "dec-bin", group: "Math for IT", title: "Decimal to binary", level: 2,
    concept: "Divide by 2 again and again and write the remainders. Read the remainders from the LAST to the first.",
    why: "Converting to binary shows how many bits a number needs — important for networks (IP addresses) and memory.",
    formula: "13 → 1101₂",
    gen(r) {
      let n = int(r, 5, 60);
      const orig = n, rows = [];
      while (n > 0) { rows.push(`${n} ÷ 2 = ${Math.floor(n / 2)} remainder ${n % 2}`); n = Math.floor(n / 2); }
      const bits = orig.toString(2);
      return { kind: "text", q: `Convert ${orig} to binary.`, answer: bits, alt: [bits.padStart(8, "0")],
        steps: [rows.slice(0, 3).join("; ") + (rows.length > 3 ? "; …" : ""), `Remainders from last to first: ${bits}`, `${orig} = ${bits}₂`] };
    },
  },
  {
    id: "hex", group: "Math for IT", title: "Hexadecimal", level: 2,
    concept: "Hexadecimal uses 16 digits: 0–9 and A=10, B=11, C=12, D=13, E=14, F=15. Each position is worth 16 times the one on its right.",
    why: "Colors (#FF0000), memory addresses and MAC addresses are written in hex.",
    formula: "2F₁₆ = 2 × 16 + 15 = 47",
    gen(r) {
      const n = int(r, 17, 255), hx = n.toString(16).toUpperCase();
      const [h1, h2] = hx.padStart(2, "0");
      const v = (c) => parseInt(c, 16);
      return { kind: "number", q: `Convert hexadecimal ${hx} to decimal.`, answer: n,
        steps: [`${h1} = ${v(h1)} and ${h2} = ${v(h2)}`, `${v(h1)} × 16 + ${v(h2)}`, `= ${n}`] };
    },
  },
  {
    id: "powers2", group: "Math for IT", title: "Powers of 2 and bits", level: 2,
    concept: "With n bits you can make 2ⁿ different values. To know how many bits you need for N values, find the smallest n with 2ⁿ ≥ N. That n is ⌈log₂ N⌉.",
    why: "It's how computers size everything: 8 bits = 256 values, 10 bits ≈ 1000, IPv4 uses 32 bits.",
    formula: "values = 2ⁿ   bits = ⌈log₂ N⌉",
    gen(r) {
      if (r() < 0.5) {
        const n = int(r, 3, 12);
        return { kind: "number", q: `How many different values can ${n} bits represent?`, answer: 2 ** n,
          steps: [`Each bit doubles the possibilities`, `2^${n}`, `= ${2 ** n}`] };
      }
      const N = int(r, 5, 1000), n = Math.ceil(Math.log2(N));
      return { kind: "number", q: `What is the minimum number of bits to represent ${N} different values?`, answer: n,
        steps: [`Find the smallest n with 2ⁿ ≥ ${N}`, `2^${n - 1} = ${2 ** (n - 1)} is not enough; 2^${n} = ${2 ** n} is`, `${n} bits`] };
    },
  },
  {
    id: "boolean", group: "Math for IT", title: "Boolean logic", level: 2,
    concept: "AND is true only if both are true. OR is true if at least one is true. NOT flips the value. Evaluate parentheses first.",
    why: "Every if in a program uses Boolean logic, and the circuits inside the CPU are built from AND, OR and NOT gates.",
    formula: "A AND B,  A OR B,  NOT A",
    gen(r) {
      const A = r() < 0.5, B = r() < 0.5, C = r() < 0.5;
      const form = pick(r, ["(A AND B) OR C", "A AND (B OR C)", "NOT A OR B", "(A OR B) AND NOT C"]);
      const val = { "(A AND B) OR C": (A && B) || C, "A AND (B OR C)": A && (B || C), "NOT A OR B": !A || B, "(A OR B) AND NOT C": (A || B) && !C }[form];
      const T = (v) => (v ? "true" : "false");
      return { kind: "text", q: `If A = ${T(A)}, B = ${T(B)}, C = ${T(C)}, what is ${form}?  (true / false)`, answer: T(val), alt: [val ? "1" : "0", val ? "t" : "f", val ? "verdadero" : "falso"],
        steps: [`Replace the letters: ${form.replace(/A/g, T(A)).replace(/B/g, T(B)).replace(/C/g, T(C))}`, `Evaluate the parentheses and NOT first`, `Result: ${T(val)}`] };
    },
  },
  {
    id: "modulo", group: "Math for IT", title: "Remainder (modulo)", level: 1,
    concept: "a mod b is the remainder after dividing a by b. 17 mod 5 = 2, because 17 = 3 × 5 + 2. In Python it's written 17 % 5.",
    why: "Modulo tells if a number is even (n % 2 == 0), makes things repeat in cycles (clocks, pages) and is used in cryptography.",
    formula: "a = q × b + r   →   a mod b = r",
    gen(r) {
      const b = int(r, 2, 12), a = int(r, b + 1, 99), q = Math.floor(a / b), rem = a % b;
      return { kind: "number", q: `What is ${a} % ${b}?`, answer: rem,
        steps: [`How many times does ${b} fit in ${a}? ${q} times (${q} × ${b} = ${q * b})`, `${a} − ${q * b} = ${rem}`, `${a} % ${b} = ${rem}`],
        mis: [{ v: q, msg: `${q} is how many times ${b} fits (the quotient). Modulo asks for what is LEFT OVER.` }] };
    },
  },

  // ===== Trigonometry & statistics =====
  {
    id: "trig", group: "Trigonometry & Statistics", title: "Right-triangle trigonometry", level: 2,
    concept: "In a right triangle, for an angle θ: sin θ = opposite ÷ hypotenuse, cos θ = adjacent ÷ hypotenuse, tan θ = opposite ÷ adjacent (SOH-CAH-TOA).",
    why: "Games and graphics use sin and cos to rotate objects and move characters in any direction.",
    formula: "sin = O/H   cos = A/H   tan = O/A",
    gen(r) {
      const [o0, a0, h0] = pick(r, [[3, 4, 5], [5, 12, 13], [8, 15, 17], [7, 24, 25]]);
      const k = int(r, 1, 3), o = o0 * k, a = a0 * k, hyp = h0 * k;
      const fn = pick(r, ["sin", "cos", "tan"]);
      const [n, d] = fn === "sin" ? [o, hyp] : fn === "cos" ? [a, hyp] : [o, a];
      return { kind: "number", q: `Right triangle: opposite = ${o}, adjacent = ${a}, hypotenuse = ${hyp}. Find ${fn} θ as a fraction.`, answer: n / d, display: frac(n, d),
        steps: [`${fn} = ${fn === "sin" ? "opposite / hypotenuse" : fn === "cos" ? "adjacent / hypotenuse" : "opposite / adjacent"}`, `= ${n}/${d}`, `Simplified: ${frac(n, d)}`] };
    },
  },
  {
    id: "mean-median", group: "Trigonometry & Statistics", title: "Mean and median", level: 1,
    concept: "The mean (average) is the sum divided by how many values. The median is the middle value after sorting (with an even count, the average of the two middle values).",
    why: "Data analysis starts here: average response time, median price, typical grade.",
    formula: "mean = sum ÷ n",
    gen(r) {
      const n = pick(r, [5, 5, 6]), vals = Array.from({ length: n }, () => int(r, 1, 20));
      if (r() < 0.5) {
        const rest = vals.reduce((s, v) => s + v, 0) % n;
        if (rest) vals[0] += n - rest; // make the mean a whole number
        const sum = vals.reduce((s, v) => s + v, 0);
        return { kind: "number", q: `Find the mean of: ${vals.join(", ")}`, answer: sum / n,
          steps: [`Add them: ${vals.join(" + ")} = ${sum}`, `Divide by ${n}: ${sum} ÷ ${n}`, `Mean = ${sum / n}`] };
      }
      const s = [...vals].sort((a, b) => a - b);
      const med = n % 2 ? s[(n - 1) / 2] : (s[n / 2 - 1] + s[n / 2]) / 2;
      return { kind: "number", q: `Find the median of: ${vals.join(", ")}`, answer: med,
        steps: [`Sort them: ${s.join(", ")}`, n % 2 ? `The middle value is position ${(n + 1) / 2}` : `Even count: average the two middle values ${s[n / 2 - 1]} and ${s[n / 2]}`, `Median = ${med}`] };
    },
  },
];

export const GROUPS = ["Algebra", "Math for IT", "Trigonometry & Statistics"];
export const getTopic = (id) => TOPICS.find((t) => t.id === id);

// Show an answer nicely (fractions stay fractions).
export const showAnswer = (p) => p.display ?? (Array.isArray(p.answer) ? (p.ordered ? `x = ${p.answer[0]}, y = ${p.answer[1]}` : p.answer.join(", ")) : String(p.answer));

// If a wrong answer matches a typical mistake, explain that mistake (inspired by Oppia's
// "misconception" feedback): better than only showing the right answer.
export function diagnose(problem, input) {
  for (const m of problem.mis || []) {
    if (m.t !== undefined && normAnswer(m.t) === normAnswer(input)) return m.msg;
    if (m.v !== undefined && Number.isFinite(m.v) && checkMath({ kind: "number", answer: m.v }, input) && !checkMath(problem, input)) return m.msg;
  }
  return "";
}

// ---------- progress per topic ----------
const KEY = "studylab.math";
export function loadMath(store = globalThis.localStorage) {
  try { return JSON.parse(store.getItem(KEY) || "{}") || {}; } catch { return {}; }
}
export function saveMath(m, store = globalThis.localStorage) { store.setItem(KEY, JSON.stringify(m)); }

export function recordAnswer(m, topicId, right) {
  const t = (m[topicId] ||= { right: 0, wrong: 0, streak: 0, best: 0 });
  if (right) { t.right++; t.streak++; t.best = Math.max(t.best, t.streak); } else { t.wrong++; t.streak = 0; }
  t.at = Date.now();
  return t;
}

// Mastery: needs volume AND accuracy AND a recent streak (not just many attempts).
export const MATH_LEVELS = ["Not started", "Practicing", "Getting it", "Solid", "Mastered"];
export function topicLevel(t) {
  if (!t || t.right + t.wrong === 0) return 0;
  const acc = t.right / (t.right + t.wrong);
  if (t.right >= 20 && acc >= 0.85 && t.best >= 8) return 4;
  if (t.right >= 10 && acc >= 0.75) return 3;
  if (t.right >= 4 && acc >= 0.6) return 2;
  return 1;
}

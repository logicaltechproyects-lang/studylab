// lab.js — Python Lab challenges (no screens; tests/dictionary-test.mjs checks every solution with real Python).
// Progression (recommended by the round-3 critique): complete the code → fix the bug → write a
// function from scratch → mini projects that combine everything.
//
// A challenge's tests are either:
//   { out: "expected screen output" }          → runs the whole program and compares what it prints
//   { call: "is_even(4)", expect: "True" }      → runs your code, then repr(call) must equal expect

export const LAB_LEVELS = ["Complete it", "Fix the bug", "Write a function", "Mini project"];

export const CHALLENGES = [
  // ---------- level 0: complete it ----------
  {
    id: "hello", level: 0, title: "Your first program", terms: ["py-print"],
    task: "Make the program print exactly: Hello, CTP!",
    starter: "# Use print() with the text in quotes\n",
    tests: [{ out: "Hello, CTP!" }],
    hint: "print(\"Hello, CTP!\") — the text goes between quotes, inside the parentheses.",
    solution: 'print("Hello, CTP!")',
  },
  {
    id: "area", level: 0, title: "Area of a rectangle", terms: ["py-variable", "py-print"],
    task: "width is 7 and height is 3. Create a variable area with width × height and print it.",
    starter: "width = 7\nheight = 3\n# create area here\n\nprint(area)",
    tests: [{ out: "21" }],
    hint: "area = width * height",
    solution: "width = 7\nheight = 3\narea = width * height\nprint(area)",
  },
  {
    id: "fahrenheit", level: 0, title: "Celsius to Fahrenheit", terms: ["py-variable", "py-types"],
    task: "Convert 25 °C to Fahrenheit with F = C × 9 / 5 + 32 and print the result.",
    starter: "celsius = 25\nfahrenheit = 0  # fix this line\nprint(fahrenheit)",
    tests: [{ out: "77.0" }],
    hint: "fahrenheit = celsius * 9 / 5 + 32 — the / makes a decimal, so Python prints 77.0",
    solution: "celsius = 25\nfahrenheit = celsius * 9 / 5 + 32\nprint(fahrenheit)",
  },
  {
    id: "greeting", level: 0, title: "A message with an f-string", terms: ["py-fstring", "py-variable"],
    task: "Print exactly: Ana is 15 years old — using the variables and an f-string.",
    starter: 'name = "Ana"\nage = 15\nprint("...")  # use an f-string here',
    tests: [{ out: "Ana is 15 years old" }],
    hint: 'print(f"{name} is {age} years old")',
    solution: 'name = "Ana"\nage = 15\nprint(f"{name} is {age} years old")',
  },

  // ---------- level 1: fix the bug ----------
  {
    id: "fix-indent", level: 1, title: "Fix the indentation", terms: ["py-indentation", "py-if"],
    task: "This program crashes. Fix it so it prints: Passed",
    starter: 'grade = 85\nif grade >= 70:\nprint("Passed")',
    tests: [{ out: "Passed" }],
    hint: "The line inside the if needs 4 spaces at the start.",
    solution: 'grade = 85\nif grade >= 70:\n    print("Passed")',
  },
  {
    id: "fix-range", level: 1, title: "Fix the loop", terms: ["py-for", "py-range"],
    task: "It should print the numbers 1 to 5 (one per line), but it prints 0 to 4. Fix it.",
    starter: "for i in range(5):\n    print(i)",
    tests: [{ out: "1\n2\n3\n4\n5" }],
    hint: "range(start, stop): the stop number is not included. Start at 1 and stop at 6.",
    solution: "for i in range(1, 6):\n    print(i)",
  },
  {
    id: "fix-return", level: 1, title: "Fix the function", terms: ["py-def", "py-return"],
    task: "double(4) should give 8, but total ends as None. Fix the function.",
    starter: "def double(n):\n    print(n * 2)\n\ntotal = double(4)\nprint(total)",
    tests: [{ out: "8" }],
    hint: "print only shows the value. Use return n * 2 so the function gives it back.",
    solution: "def double(n):\n    return n * 2\n\ntotal = double(4)\nprint(total)",
  },
  {
    id: "fix-types", level: 1, title: "Fix the types", terms: ["py-types", "py-int"],
    task: "The age comes as text. Fix the program so it prints 16.",
    starter: 'age = "15"\nprint(age + 1)',
    tests: [{ out: "16" }],
    hint: "Convert the text to a number with int(age) before adding.",
    solution: 'age = "15"\nprint(int(age) + 1)',
  },

  // ---------- level 2: write a function ----------
  {
    id: "is-even", level: 2, title: "Even or odd", terms: ["py-def", "py-return", "modulo"],
    task: "Write is_even(n) that returns True if n is even and False if not.",
    starter: "def is_even(n):\n    # return True or False\n    pass",
    tests: [{ call: "is_even(4)", expect: "True" }, { call: "is_even(7)", expect: "False" }, { call: "is_even(0)", expect: "True" }],
    hint: "A number is even when n % 2 == 0. You can return that comparison directly.",
    solution: "def is_even(n):\n    return n % 2 == 0",
  },
  {
    id: "grade-status", level: 2, title: "Passed or failed", terms: ["py-if", "py-def"],
    task: "Write status(grade) that returns \"Passed\" if the grade is 70 or more, and \"Failed\" if not.",
    starter: "def status(grade):\n    pass",
    tests: [{ call: "status(85)", expect: "'Passed'" }, { call: "status(70)", expect: "'Passed'" }, { call: "status(69)", expect: "'Failed'" }],
    hint: "if grade >= 70: return \"Passed\" — else return \"Failed\".",
    solution: 'def status(grade):\n    if grade >= 70:\n        return "Passed"\n    return "Failed"',
  },
  {
    id: "average", level: 2, title: "Average of a list", terms: ["py-list", "py-len", "py-for"],
    task: "Write average(grades) that returns the average of a list of numbers.",
    starter: "def average(grades):\n    pass",
    tests: [{ call: "average([80, 90, 100])", expect: "90.0" }, { call: "average([70])", expect: "70.0" }, { call: "average([1, 2])", expect: "1.5" }],
    hint: "sum(grades) / len(grades) — or add them with a for loop and divide by len(grades).",
    solution: "def average(grades):\n    return sum(grades) / len(grades)",
  },
  {
    id: "count-vowels", level: 2, title: "Count the vowels", terms: ["py-string", "py-for", "py-if"],
    task: "Write count_vowels(text) that returns how many vowels (a, e, i, o, u) the text has, in upper or lower case.",
    starter: "def count_vowels(text):\n    count = 0\n    # go through each letter\n    return count",
    tests: [{ call: 'count_vowels("Python")', expect: "1" }, { call: 'count_vowels("EDUCATION")', expect: "5" }, { call: 'count_vowels("xyz")', expect: "0" }],
    hint: "for letter in text.lower(): if letter in \"aeiou\": count = count + 1",
    solution: 'def count_vowels(text):\n    count = 0\n    for letter in text.lower():\n        if letter in "aeiou":\n            count = count + 1\n    return count',
  },
  {
    id: "largest", level: 2, title: "The largest number (without max)", terms: ["py-list", "py-for", "algorithm"],
    task: "Write largest(nums) that returns the biggest number in the list — without using max(). Think of the algorithm first.",
    starter: "def largest(nums):\n    best = nums[0]\n    # compare with the rest\n    return best",
    tests: [{ call: "largest([3, 9, 2])", expect: "9" }, { call: "largest([-5, -2, -9])", expect: "-2" }, { call: "largest([7])", expect: "7" }],
    hint: "Keep the best so far: for n in nums: if n > best: best = n",
    solution: "def largest(nums):\n    best = nums[0]\n    for n in nums:\n        if n > best:\n            best = n\n    return best",
  },

  // ---------- level 3: mini projects ----------
  {
    id: "report", level: 3, title: "Mini project: class report", terms: ["py-dict", "py-list", "py-for", "py-if"],
    task: "students is a list of dictionaries like {\"name\": \"Ana\", \"grade\": 85}. Write passed_names(students) that returns the list of names with grade 70 or more, in the same order.",
    starter: "def passed_names(students):\n    result = []\n    # add the names of the students who passed\n    return result",
    tests: [
      { call: 'passed_names([{"name": "Ana", "grade": 85}, {"name": "Luis", "grade": 60}, {"name": "Sofi", "grade": 70}])', expect: "['Ana', 'Sofi']" },
      { call: "passed_names([])", expect: "[]" },
    ],
    hint: "for s in students: if s[\"grade\"] >= 70: result.append(s[\"name\"])",
    solution: 'def passed_names(students):\n    result = []\n    for s in students:\n        if s["grade"] >= 70:\n            result.append(s["name"])\n    return result',
  },
  {
    id: "inventory", level: 3, title: "Mini project: shop inventory", terms: ["py-dict", "py-for", "py-def"],
    task: "items is a list like [{\"name\": \"pen\", \"price\": 500, \"qty\": 10}]. Write stock_value(items) that returns the total value: the sum of price × qty of every item.",
    starter: "def stock_value(items):\n    pass",
    tests: [
      { call: 'stock_value([{"name": "pen", "price": 500, "qty": 10}, {"name": "book", "price": 3000, "qty": 2}])', expect: "11000" },
      { call: "stock_value([])", expect: "0" },
    ],
    hint: "total = 0, then for item in items: total = total + item[\"price\"] * item[\"qty\"]",
    solution: 'def stock_value(items):\n    total = 0\n    for item in items:\n        total = total + item["price"] * item["qty"]\n    return total',
  },
  {
    id: "quiz-score", level: 3, title: "Mini project: quiz game score", terms: ["py-list", "py-for", "py-range", "py-len"],
    task: "answers and key are lists of the same length. Write score(answers, key) that returns how many answers are equal to the key.",
    starter: "def score(answers, key):\n    pass",
    tests: [{ call: 'score(["a", "c", "b"], ["a", "b", "b"])', expect: "2" }, { call: "score([], [])", expect: "0" }],
    hint: "Go through the positions with for i in range(len(key)) and compare answers[i] with key[i].",
    solution: "def score(answers, key):\n    points = 0\n    for i in range(len(key)):\n        if answers[i] == key[i]:\n            points = points + 1\n    return points",
  },
];

// Advice for each kind of Python error (shown when your code crashes).
export const ERROR_HELP = {
  SyntaxError: "Syntax error: Python can't read a line. Look for a missing ) or : or quote.",
  IndentationError: "Indentation error: lines inside if, for, while or def need 4 spaces at the start.",
  NameError: "Name error: you used a name that doesn't exist yet. Check the spelling and that you created the variable first.",
  TypeError: "Type error: you mixed types that don't work together (for example text + number), or called a function with the wrong values.",
  ZeroDivisionError: "You divided by zero.",
  IndexError: "Index error: you asked for a position that doesn't exist. Positions start at 0.",
  KeyError: "Key error: that key is not in the dictionary. Check the exact spelling and quotes.",
  ValueError: "Value error: the value has the right type but the wrong content, like int(\"abc\").",
  AttributeError: "Attribute error: that value doesn't have that method. Check the name after the dot.",
};

// The Python code that runs your program and its tests, and reports the results as JSON.
// (Used by the app with Pyodide and by the test suite with real Python — same code, same results.)
export function harness(userCode, tests) {
  const src = JSON.stringify(userCode);
  const testList = JSON.stringify(tests);
  return `
import io, json, sys, contextlib, traceback
_src = ${src}
_tests = json.loads(${JSON.stringify(testList)})
_report = {"results": [], "out": "", "error": None}
_buf = io.StringIO()
_env = {}
try:
    with contextlib.redirect_stdout(_buf):
        exec(compile(_src, "main.py", "exec"), _env)
except Exception as _e:
    _report["error"] = {"type": type(_e).__name__, "msg": str(_e), "line": getattr(_e, "lineno", None) or (traceback.extract_tb(_e.__traceback__)[-1].lineno if _e.__traceback__ else None)}
_report["out"] = _buf.getvalue()
for _t in _tests:
    if "out" in _t:
        _got = _report["out"].rstrip("\\n").replace("\\r", "")
        _report["results"].append({"ok": _report["error"] is None and _got == _t["out"], "got": _got, "expect": _t["out"]})
    else:
        try:
            with contextlib.redirect_stdout(io.StringIO()):
                _val = repr(eval(_t["call"], _env))
            _report["results"].append({"ok": _val == _t["expect"], "got": _val, "expect": _t["expect"], "call": _t["call"]})
        except Exception as _e:
            _report["results"].append({"ok": False, "got": type(_e).__name__ + ": " + str(_e), "expect": _t["expect"], "call": _t["call"]})
print(json.dumps(_report))
`;
}

const KEY = "studylab.lab";
export function loadLab(store = globalThis.localStorage) {
  try { return JSON.parse(store.getItem(KEY) || "{}") || {}; } catch { return {}; }
}
export function saveLab(l, store = globalThis.localStorage) { store.setItem(KEY, JSON.stringify(l)); }

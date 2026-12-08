// dictionary/python-practice.js — "What does it print?" exercises for each Python term.
// Reading code and predicting its output is how you learn what each instruction really does.
// Every output here is checked by running the code with real Python (tests/dictionary-test.mjs).

export const PY_PRACTICE = {
  "py-print": [
    { code: 'print("A", "B", "C")', output: "A B C" },
    { code: 'print("Hi")\nprint("there")', output: "Hi\nthere" },
  ],
  "py-input": [
    { code: 'age = "15"   # imagine input() returned this\nprint(age + "1")', output: "151" },
    { code: 'age = int("15")\nprint(age + 1)', output: "16" },
  ],
  "py-variable": [
    { code: "x = 5\nx = x + 2\nprint(x)", output: "7" },
    { code: "a = 3\nb = a\na = 10\nprint(b)", output: "3" },
  ],
  "py-types": [
    { code: "print(7 / 2)", output: "3.5" },
    { code: "print(7 // 2)", output: "3" },
  ],
  "py-string": [
    { code: 'word = "code"\nprint(word * 2)', output: "codecode" },
    { code: 'word = "Python"\nprint(word[-1])', output: "n" },
  ],
  "py-int": [
    { code: 'print(int("8") * 2)', output: "16" },
    { code: 'print("8" * 2)', output: "88" },
  ],
  "py-if": [
    { code: "x = 15\nif x > 10:\n    print(\"big\")\nelse:\n    print(\"small\")", output: "big" },
    { code: "x = 70\nif x > 70:\n    print(\"A\")\nelif x == 70:\n    print(\"B\")\nelse:\n    print(\"C\")", output: "B" },
  ],
  "py-for": [
    { code: "for n in [2, 4, 6]:\n    print(n * 10)", output: "20\n40\n60" },
    { code: "total = 0\nfor n in [1, 2, 3, 4]:\n    total = total + n\nprint(total)", output: "10" },
  ],
  "py-range": [
    { code: "print(list(range(3)))", output: "[0, 1, 2]" },
    { code: "print(list(range(10, 0, -3)))", output: "[10, 7, 4, 1]" },
  ],
  "py-while": [
    { code: "n = 3\nwhile n > 0:\n    print(n)\n    n = n - 1", output: "3\n2\n1" },
    { code: "count = 0\nwhile count < 5:\n    count = count + 2\nprint(count)", output: "6" },
  ],
  "py-def": [
    { code: "def greet(name):\n    return \"Hi \" + name\n\nprint(greet(\"Ana\"))", output: "Hi Ana" },
    { code: "def square(n):\n    return n * n\n\nprint(square(3) + square(4))", output: "25" },
  ],
  "py-return": [
    { code: "def f():\n    print(\"inside\")\n\nresult = f()\nprint(result)", output: "inside\nNone" },
    { code: "def f(x):\n    return x + 1\n    print(\"never\")\n\nprint(f(1))", output: "2" },
  ],
  "py-list": [
    { code: "nums = [5, 8, 2]\nnums.append(9)\nprint(nums[-1], len(nums))", output: "9 4" },
    { code: "nums = [3, 1, 2]\nnums.sort()\nprint(nums)", output: "[1, 2, 3]" },
  ],
  "py-dict": [
    { code: 'ages = {"Ana": 15, "Luis": 16}\nprint(ages["Luis"])', output: "16" },
    { code: 'd = {"a": 1}\nd["b"] = 2\nprint(len(d))', output: "2" },
  ],
  "py-len": [
    { code: 'print(len("hello world"))', output: "11" },
    { code: "print(len([[1, 2], [3]]))", output: "2" },
  ],
  "py-fstring": [
    { code: 'x = 4\nprint(f"{x} squared is {x * x}")', output: "4 squared is 16" },
    { code: 'price = 2.5\nprint(f"{price:.2f}")', output: "2.50" },
  ],
  "py-import": [
    { code: "import math\nprint(math.floor(3.7))", output: "3" },
    { code: "from math import pi\nprint(round(pi, 2))", output: "3.14" },
  ],
  "py-indentation": [
    { code: "for i in range(3):\n    pass\nprint(\"end\")", output: "end" },
    { code: "x = 0\nfor i in range(3):\n    x = x + 1\n    print(x)", output: "1\n2\n3" },
  ],
  "py-comment": [
    { code: "# print(\"A\")\nprint(\"B\")", output: "B" },
    { code: "x = 2  # x = 3\nprint(x)", output: "2" },
  ],
  "py-traceback": [
    { code: "try:\n    print(int(\"abc\"))\nexcept ValueError:\n    print(\"not a number\")", output: "not a number" },
    { code: "try:\n    print(10 / 0)\nexcept ZeroDivisionError:\n    print(\"cannot divide by zero\")", output: "cannot divide by zero" },
  ],
  "py-idle": [
    { code: "print(2 ** 3)", output: "8" },
    { code: "print(10 % 3)", output: "1" },
  ],
};

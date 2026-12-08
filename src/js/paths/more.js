// paths/more.js — first units of Developer Tools, Math for IT, AI for Work, Automation,
// Economy & Business and Tech English. Same lesson format as web.js.

export const TOOLS_PATH = {
  id: "tools", title: "Developer Tools", es: "Herramientas", icon: ">_", color: "#a3e635",
  goal: "Work like a professional: terminal (CMD and Linux), folders and paths, VS Code and Git.",
  skills: ["Move around folders with the terminal", "Use the same commands on Windows and Linux", "Understand absolute and relative paths", "Work faster in VS Code with shortcuts"],
  project: "Create a project folder only with the terminal, open it in VS Code and save it with Git.",
  sell: "Faster delivery of every project: clean folders, Git history and a professional workflow.",
  units: [{
    id: "tools-u1", title: "Terminal basics", es: "Bases de la terminal",
    lessons: [
      {
        id: "tools-1-1", title: "Your first commands", es: "Tus primeros comandos", subject: "Tools", school: true, minutes: 5,
        steps: [
          { type: "learn", title: "Talking to the computer with text", body: "The **terminal** (CMD or PowerShell on Windows, Bash on Linux) lets you give orders by writing **commands**. It's faster for many tasks and it's how servers are managed.\n\nYou are always **inside a folder**. `cd` changes folder, `dir` (Windows) or `ls` (Linux) lists what's inside, `mkdir` creates a folder.", es: "La terminal recibe órdenes escritas. cd cambia de carpeta, dir/ls lista, mkdir crea carpetas." },
          { type: "match", q: "Match the Windows (CMD) command with its Linux version.", pairs: [["dir", "ls"], ["cls", "clear"], ["copy", "cp"], ["move", "mv"]] },
          { type: "fill", q: "Create a folder called `clientes`.", code: "C:\\Users\\yo> ___ clientes", answers: ["mkdir", "md"], why: "`mkdir` (make directory) works on Windows and Linux." },
          { type: "choice", q: "What does `cd ..` do?", options: ["Deletes the folder", "Goes up one folder (to the parent)", "Lists the files", "Closes the terminal"], answer: 1, why: "`..` means the folder **above** the one you are in." },
          { type: "order", q: "Order the commands: go into Documents, create a folder `web` and enter it.", items: ["cd Documents", "mkdir web", "cd web"], why: "You must be in Documents before creating `web` there, and it must exist before you enter." },
        ],
        terms: [
          { term: "terminal", definition: "A program where you control the computer by typing commands.", translation: "terminal (consola)", example: "Open the terminal and type the command." },
          { term: "command", definition: "An order you type in the terminal, like cd or mkdir.", translation: "comando", example: "The command dir lists the files." },
          { term: "directory", definition: "Another word for folder.", translation: "directorio (carpeta)", example: "mkdir creates a new directory." },
        ],
      },
      {
        id: "tools-1-2", title: "Paths", es: "Rutas", subject: "Tools", school: true, minutes: 4,
        steps: [
          { type: "learn", title: "The address of a file", body: "A **path** says where a file is. An **absolute path** starts from the root: `C:\\Users\\Ana\\Documents\\cv.pdf` (Windows) or `/home/ana/cv.pdf` (Linux).\n\nA **relative path** starts from the folder you are in: `Documents\\cv.pdf` or `../fotos`.", es: "Ruta absoluta: desde la raíz (C:\\…). Ruta relativa: desde la carpeta actual." },
          { type: "choice", q: "Which one is an **absolute** path?", options: ["fotos\\logo.png", "..\\logo.png", "C:\\Proyectos\\logo.png", "logo.png"], answer: 2, why: "It starts from the drive `C:\\` — the root." },
          { type: "choice", q: "Windows separates folders with `\\`. What does Linux use?", options: ["/", "|", ":", "\\"], answer: 0, why: "Linux, macOS and web URLs use `/`." },
          { type: "type", q: "You are in `C:\\Proyectos\\web`. Which folder is `..`? (write only its name)", answers: ["Proyectos"], placeholder: "folder name…", why: "`..` is the parent: **Proyectos**." },
        ],
        terms: [
          { term: "path", definition: "The address of a file or folder, like C:\\Users\\Ana\\cv.pdf.", translation: "ruta", example: "Copy the full path of the file." },
          { term: "absolute path", definition: "A path that starts from the root of the disk.", translation: "ruta absoluta", example: "C:\\Projects\\app is an absolute path." },
          { term: "relative path", definition: "A path that starts from the folder you are in now.", translation: "ruta relativa", example: "../images is a relative path." },
        ],
      },
      {
        id: "tools-1-3", title: "VS Code like a pro", es: "VS Code como profesional", subject: "Tools", school: false, minutes: 4,
        steps: [
          { type: "learn", title: "Your code editor", body: "**VS Code** is the most used code editor. The left bar has the **Explorer** (files), **Search**, **Source Control** (Git) and **Extensions**.\n\nIt has a **terminal inside** (`Ctrl + ñ` or `Ctrl + backtick` depending on your keyboard).", es: "VS Code: explorador de archivos, búsqueda, Git, extensiones y una terminal integrada." },
          { type: "match", q: "Match each shortcut with what it does.", pairs: [["Ctrl + P", "open a file by name"], ["Ctrl + Shift + P", "command palette"], ["Ctrl + S", "save"], ["Ctrl + F", "find in the file"]] },
          { type: "choice", q: "You want VS Code to format your HTML nicely. What do you look for first?", options: ["A new laptop", "An extension (like Prettier)", "A new keyboard", "Notepad"], answer: 1, why: "Extensions add features: formatters, themes, language support." },
          { type: "choice", q: "Why is the command palette (`Ctrl + Shift + P`) useful?", options: ["It changes the colors only", "You can search and run almost any action by typing its name", "It closes VS Code", "It deletes files"], answer: 1, why: "If you don't know where a button is, type what you want in the palette." },
        ],
        terms: [
          { term: "code editor", definition: "A program made for writing code, like VS Code.", translation: "editor de código", example: "Open the project in the code editor." },
          { term: "extension", definition: "An add-on that gives an app new features.", translation: "extensión", example: "Install the Prettier extension." },
          { term: "command palette", definition: "A search box in VS Code to run any action by typing its name.", translation: "paleta de comandos", example: "Use the command palette to change the theme." },
        ],
      },
    ],
  }],
};

export const MATH_PATH = {
  id: "math", title: "Math for IT", es: "Matemática para informática", icon: "∑", color: "#facc15",
  goal: "Logic, Boolean algebra, binary and hexadecimal, functions and statistics.",
  skills: ["Convert between decimal and binary", "Read hexadecimal numbers and colors", "Use AND, OR and NOT", "Write logical conditions in code"],
  project: "A small converter function that turns decimal numbers into binary, with tests.",
  sell: "The base for programming, networks and data — it makes every other service more reliable.",
  units: [{
    id: "math-u1", title: "Numbers and logic", es: "Números y lógica",
    lessons: [
      {
        id: "math-1-1", title: "Binary numbers", es: "Números binarios", subject: "Math", school: true, minutes: 5,
        steps: [
          { type: "learn", title: "Base 2", body: "We count in **base 10** (digits 0–9). Computers use **base 2**: only **0 and 1**.\n\nIn binary each position is worth double the one on its right: **8 4 2 1**. To read `1011`: 8 + 0 + 2 + 1 = **11**.", code: "position:  8  4  2  1\nbinary:    1  0  1  1\nvalue:     8 +0 +2 +1 = 11", es: "Binario: solo 0 y 1. Cada posición vale el doble: 8 4 2 1." },
          { type: "type", q: "What is binary `0110` in decimal?", answers: ["6"], placeholder: "a number…", why: "0 + 4 + 2 + 0 = **6**." },
          { type: "type", q: "What is binary `1111` in decimal?", answers: ["15"], placeholder: "a number…", why: "8 + 4 + 2 + 1 = **15**." },
          { type: "choice", q: "How do you write decimal **5** in binary (4 digits)?", options: ["0101", "0011", "1010", "0110"], answer: 0, why: "5 = 4 + 1 → positions 4 and 1 → `0101`." },
          { type: "learn", title: "Why it matters", body: "One binary digit is a **bit**. With 8 bits (one byte) you can count from 0 to **255** — that's why each part of an IP address goes up to 255.", es: "Con 8 bits se cuenta de 0 a 255: por eso las partes de una IP llegan a 255." },
        ],
        terms: [
          { term: "binary", definition: "A number system with only two digits, 0 and 1, used by computers.", translation: "binario", example: "1011 in binary is 11 in decimal." },
          { term: "decimal", definition: "The normal number system, with ten digits from 0 to 9.", translation: "decimal", example: "Convert the binary number to decimal." },
        ],
      },
      {
        id: "math-1-2", title: "Hexadecimal", es: "Hexadecimal", subject: "Math", school: true, minutes: 5,
        steps: [
          { type: "learn", title: "Base 16", body: "**Hexadecimal** uses 16 digits: 0–9 and then **A=10, B=11, C=12, D=13, E=14, F=15**.\n\nEach position is worth 16 times the one on its right. `1A` = 1×16 + 10 = **26**. `FF` = 15×16 + 15 = **255**.", es: "Hexadecimal: dígitos 0-9 y A-F (10 a 15). FF = 255." },
          { type: "type", q: "What is hexadecimal `B` in decimal?", answers: ["11"], placeholder: "a number…", why: "A=10, **B=11**." },
          { type: "type", q: "What is hexadecimal `10` in decimal?", answers: ["16"], placeholder: "a number…", why: "1×16 + 0 = **16**." },
          { type: "learn", title: "Colors on the web", body: "Web colors use hex: `#RRGGBB` — two digits for **red**, two for **green**, two for **blue**, each from `00` (nothing) to `FF` (full).", code: "#FF0000  red\n#00FF00  green\n#000000  black\n#FFFFFF  white", es: "Los colores web son #RRGGBB: rojo, verde y azul de 00 a FF." },
          { type: "choice", q: "What color is `#0000FF`?", options: ["Red", "Green", "Blue", "Black"], answer: 2, why: "Only the last pair (blue) is full: **blue**." },
        ],
        terms: [
          { term: "hexadecimal", definition: "A number system with 16 digits, 0-9 and A-F.", translation: "hexadecimal", example: "FF in hexadecimal is 255." },
          { term: "RGB", definition: "A way to describe a color with amounts of red, green and blue.", translation: "RGB (rojo, verde, azul)", example: "#FF0000 is pure red in RGB." },
        ],
      },
      {
        id: "math-1-3", title: "Boolean logic", es: "Lógica booleana", subject: "Math", school: true, minutes: 5,
        steps: [
          { type: "learn", title: "True or false", body: "**Boolean logic** works with true (1) and false (0).\n\n**AND**: true only if **both** are true. **OR**: true if **at least one** is true. **NOT**: flips the value.", code: "A     B     A AND B   A OR B\n0     0        0         0\n0     1        0         1\n1     0        0         1\n1     1        1         1", es: "AND: ambos verdaderos. OR: al menos uno. NOT: invierte." },
          { type: "choice", q: "`true AND false` is…", options: ["true", "false"], answer: 1, why: "AND needs **both** true." },
          { type: "choice", q: "`NOT (false OR false)` is…", options: ["true", "false"], answer: 0, why: "false OR false = false → NOT false = **true**." },
          { type: "match", q: "In JavaScript, match each operator.", pairs: [["&&", "AND"], ["||", "OR"], ["!", "NOT"]] },
          { type: "build", mode: "js", q: "Write `puedeEximirse(promedio, asistencia)`: true only if the average is **90 or more** AND attendance is **80 or more**.", starter: "function puedeEximirse(promedio, asistencia) {\n  // return a boolean\n}", tests: [{ call: "puedeEximirse(95, 90)", expect: true }, { call: "puedeEximirse(95, 70)", expect: false }, { call: "puedeEximirse(85, 100)", expect: false }, { call: "puedeEximirse(90, 80)", expect: true }], solution: "function puedeEximirse(promedio, asistencia) {\n  return promedio >= 90 && asistencia >= 80;\n}" },
        ],
        terms: [
          { term: "Boolean logic", definition: "Math with only true and false values and operators like AND, OR and NOT.", translation: "lógica booleana", example: "Conditions in code use Boolean logic." },
          { term: "truth table", definition: "A table that shows the result of a logic operation for every combination.", translation: "tabla de verdad", example: "Draw the truth table for AND." },
        ],
      },
    ],
  }],
};

export const AI_PATH = {
  id: "ai", title: "AI for Work", es: "IA para el trabajo", icon: "AI", color: "#f472b6",
  goal: "Understand how AI works and use it well — and safely — to build things for clients.",
  skills: ["Explain what an AI model is and how it learns", "Write clear prompts with context and format", "Check AI answers and avoid hallucinations", "Protect private data when using AI"],
  project: "A prompt template that writes product descriptions for a client's catalog, tested on 5 products.",
  sell: "AI-written product descriptions, menus and replies for a client's catalog and social media.",
  units: [{
    id: "ai-u1", title: "How AI works", es: "Cómo funciona la IA",
    lessons: [
      {
        id: "ai-1-1", title: "What is AI", es: "Qué es la IA", subject: "AI", school: false, minutes: 4,
        steps: [
          { type: "learn", title: "Learning from examples", body: "**Artificial intelligence** is software that does tasks that seemed to need human thinking. Most modern AI uses **machine learning**: instead of writing every rule, the model **learns patterns from many examples** (data).\n\nA **large language model** (LLM), like Claude or ChatGPT, learned from huge amounts of text and predicts what words should come next.", es: "La IA moderna aprende patrones de muchos ejemplos. Un LLM aprendió de muchísimo texto y predice las palabras siguientes." },
          { type: "match", q: "Match each word.", pairs: [["model", "what the AI learned, ready to use"], ["training data", "the examples it learned from"], ["prompt", "the instruction you give it"], ["output", "the answer it produces"]] },
          { type: "choice", q: "A spam filter learns from thousands of emails marked 'spam' or 'not spam'. That is…", options: ["Machine learning", "A virus", "A router", "A spreadsheet"], answer: 0, why: "It learns the pattern from labeled examples: **machine learning**." },
          { type: "choice", q: "Why can an LLM sound sure and still be wrong?", options: ["Because it predicts likely words, it doesn't check facts by itself", "Because it is always right", "Because of the internet speed", "Because of the keyboard"], answer: 0, why: "It produces what **sounds** likely. That's why you must verify important facts." },
        ],
        terms: [
          { term: "machine learning", definition: "A way to build AI where the model learns patterns from examples instead of fixed rules.", translation: "aprendizaje automático", example: "The spam filter uses machine learning." },
          { term: "large language model", definition: "An AI model trained on huge amounts of text that predicts and writes language.", translation: "modelo de lenguaje grande (LLM)", example: "Claude is a large language model." },
          { term: "training data", definition: "The examples an AI model learns from.", translation: "datos de entrenamiento", example: "Bad training data makes a bad model." },
        ],
      },
      {
        id: "ai-1-2", title: "Prompts that work", es: "Prompts que funcionan", subject: "AI", school: false, minutes: 5,
        steps: [
          { type: "learn", title: "Give context, not just a question", body: "A good **prompt** has: the **task** (what to do), the **context** (who it's for, why), the **format** (how the answer should look) and, if possible, an **example**.", code: "Bad:  write a description of a cake\n\nGood: Write a 2-sentence description for a chocolate\ncake sold by a bakery in Cartago. Audience: families\nordering on WhatsApp. Friendly tone, in Spanish.\nEnd with the price: 12 000 colones.", es: "Un buen prompt tiene tarea, contexto, formato y si se puede un ejemplo." },
          { type: "order", q: "Order the parts of a strong prompt (a common way to write it).", items: ["Role or context: who you are and for whom", "Task: what to do", "Details and limits", "Format of the answer"], why: "Context first helps the model understand the task." },
          { type: "choice", q: "Which prompt will give the most useful answer for a client?", options: ["Make a logo", "Write something about my business", "List 5 names for a barbershop in Heredia, short and modern, with one sentence explaining each", "Help"], answer: 2, why: "It has the task, the context, the limits and the format." },
          { type: "choice", q: "The first answer is not good. What is the best next step?", options: ["Give up", "Say exactly what to change (shorter, more formal, add prices…)", "Write the same prompt again", "Turn off the PC"], answer: 1, why: "Working with AI is a conversation: clear feedback gives better versions." },
        ],
        terms: [
          { term: "prompt", definition: "The instruction or question you give to an AI model.", translation: "instrucción (prompt)", example: "Add context to your prompt." },
          { term: "context", definition: "The background information that helps someone understand a task.", translation: "contexto", example: "Give the AI context about the client." },
        ],
      },
      {
        id: "ai-1-3", title: "Limits and safe use", es: "Límites y uso seguro", subject: "AI", school: false, minutes: 4,
        steps: [
          { type: "learn", title: "Hallucinations and privacy", body: "AI can **hallucinate**: invent facts, quotes or prices that look real. Always **verify** important facts in a reliable source.\n\n**Privacy**: don't paste passwords, API keys or clients' personal data into AI tools you don't control.", es: "La IA puede inventar datos (alucinar): verifica. No pegues contraseñas ni datos personales de clientes." },
          { type: "choice", q: "AI wrote the opening hours of a client's store. What do you do before publishing?", options: ["Publish them", "Confirm them with the client", "Ask the AI if it's sure", "Remove the hours from the site"], answer: 1, why: "The client is the source of truth. The AI could have invented them." },
          { type: "choice", q: "Which one is **safe** to paste into a public AI chat?", options: ["A client's list of customers with phone numbers", "Your email password", "A product description with no private data", "An API key"], answer: 2, why: "Only content with no personal or secret data." },
          { type: "match", q: "Match each risk with its fix.", pairs: [["hallucination", "verify the fact in a real source"], ["private data", "don't paste it"], ["bias", "review the answer with critical eyes"]] },
        ],
        terms: [
          { term: "hallucination", definition: "When an AI gives false information that looks true.", translation: "alucinación (de la IA)", example: "The price was a hallucination; check it." },
          { term: "API key", definition: "A secret code that lets a program use an online service; keep it private.", translation: "clave de API", example: "Never share your API key." },
        ],
      },
    ],
  }],
};

export const AUTO_PATH = {
  id: "auto", title: "Automation", es: "Automatización", icon: "⟳", color: "#a78bfa",
  goal: "Save hours for a business: spreadsheets, forms, triggers and simple workflows.",
  skills: ["Spot tasks worth automating", "Use spreadsheet formulas (SUM, IF)", "Connect a form to a spreadsheet", "Design a trigger → action workflow"],
  project: "An order form for a small business that saves answers in a spreadsheet and calculates totals automatically.",
  sell: "Order forms and spreadsheets that save a business hours every week.",
  units: [{
    id: "auto-u1", title: "Automation basics", es: "Bases de automatización",
    lessons: [
      {
        id: "auto-1-1", title: "What to automate", es: "Qué automatizar", subject: "Tools", school: false, minutes: 4,
        steps: [
          { type: "learn", title: "Let the computer do the boring part", body: "**Automation** is making a computer do a task by itself. The best tasks to automate are **repetitive** (they happen often), **rule-based** (always the same steps) and **boring** for people.\n\nEvery automation has a **trigger** (what starts it) and **actions** (what it does).", es: "Automatizar = que la computadora haga una tarea sola. Ideal: tareas repetitivas y con reglas fijas. Disparador → acciones." },
          { type: "choice", q: "Which task is the best to automate?", options: ["Choosing the colors of a logo", "Copying every WhatsApp order into a notebook, every day", "Talking with an angry client", "Deciding the business name"], answer: 1, why: "It's repetitive, it follows rules and it happens every day." },
          { type: "match", q: "A form saves an order and sends an email. Match each part.", pairs: [["trigger", "a customer sends the form"], ["action 1", "save the answers in a spreadsheet"], ["action 2", "send a confirmation email"]] },
          { type: "choice", q: "How do you sell automation to a business owner?", options: ["\"I use triggers and APIs\"", "\"You'll stop spending 1 hour a day copying orders\"", "\"It's very technical\"", "\"Everybody does it\""], answer: 1, why: "Talk about the **time and money saved**, not the technology." },
        ],
        terms: [
          { term: "automation", definition: "Making a computer do a task by itself, without a person repeating it.", translation: "automatización", example: "Automation saves the shop an hour a day." },
          { term: "trigger", definition: "The event that starts an automation.", translation: "disparador", example: "The trigger is a new form answer." },
          { term: "workflow", definition: "A series of steps that complete a task.", translation: "flujo de trabajo", example: "We automated the order workflow." },
        ],
      },
      {
        id: "auto-1-2", title: "Spreadsheet formulas", es: "Fórmulas de hojas de cálculo", subject: "Tools", school: true, minutes: 5,
        steps: [
          { type: "learn", title: "Cells that calculate", body: "In Excel or Google Sheets a **formula** starts with `=`. Cells have addresses: column letter + row number, like `B2`. A **range** is a group: `B2:B10`.\n\n(If your Sheets is in Spanish, functions are in Spanish — `SUMA`, `SI` — and arguments may be separated by `;`.)", code: "=B2*C2            price × quantity\n=SUM(D2:D10)      total of the column\n=IF(D2>20000, \"free shipping\", \"pay shipping\")", es: "Una fórmula empieza con =. SUM suma un rango; IF decide. En español: SUMA y SI." },
          { type: "fill", q: "Add all the totals from D2 to D20.", code: "=SUM(___)", answers: ["D2:D20"], why: "A range is written `first:last` → `D2:D20`." },
          { type: "choice", q: "Cell B2 has the price (1500) and C2 the quantity (3). Which formula gives the total?", options: ["=B2+C2", "=B2*C2", "=SUM(B2)", "=B2/C2"], answer: 1, why: "Total = price × quantity → `=B2*C2` = 4500." },
          { type: "type", q: "What does `=IF(5>3, \"yes\", \"no\")` show?", answers: ["yes"], placeholder: "the result…", why: "5 > 3 is true, so it shows the first value: **yes**." },
        ],
        terms: [
          { term: "formula", definition: "A calculation in a spreadsheet cell; it starts with =.", translation: "fórmula", example: "The formula adds all the sales." },
          { term: "cell", definition: "One box of a spreadsheet, named by column and row, like B2.", translation: "celda", example: "Write the price in cell B2." },
          { term: "range", definition: "A group of cells, written like B2:B10.", translation: "rango", example: "SUM the range D2:D20." },
        ],
      },
      {
        id: "auto-1-3", title: "Forms that fill spreadsheets", es: "Formularios que llenan hojas", subject: "Tools", school: false, minutes: 4,
        steps: [
          { type: "learn", title: "No more copying by hand", body: "**Google Forms** can send every answer to a **Google Sheets** spreadsheet automatically. One row per answer, one column per question.\n\nThen formulas calculate totals, and tools like Apps Script, Zapier or Make can send emails or messages when a new row arrives.", es: "Google Forms guarda cada respuesta en Google Sheets. Luego las fórmulas calculan y otras herramientas avisan." },
          { type: "order", q: "Order the steps to build an automatic order sheet.", items: ["Create the form with the questions (name, product, quantity)", "Link the form to a Google Sheets spreadsheet", "Add a column with the formula for the total", "Share the form link on WhatsApp and Instagram"], why: "Form → spreadsheet → formulas → share." },
          { type: "choice", q: "In the linked spreadsheet, what is one row?", options: ["One question", "One answer (one order)", "One customer forever", "One day"], answer: 1, why: "Each answer to the form becomes a new **row**." },
          { type: "choice", q: "Which question type is best for 'Which product?' in the form?", options: ["Long paragraph", "Multiple choice or dropdown", "File upload", "Date"], answer: 1, why: "Fixed options avoid spelling mistakes, so formulas can work with them." },
        ],
        terms: [
          { term: "spreadsheet", definition: "A table of rows and columns that can calculate, like Excel or Google Sheets.", translation: "hoja de cálculo", example: "The orders go to a spreadsheet." },
          { term: "dropdown", definition: "A list where you pick one option.", translation: "lista desplegable", example: "Use a dropdown for the product." },
        ],
      },
    ],
  }],
};

export const ECON_PATH = {
  id: "econ", title: "Economy & Business", es: "Economía y negocios", icon: "₡", color: "#4ade80",
  goal: "Personal finance in colones, interest, inflation, prices and starting a business.",
  skills: ["Make a simple monthly budget", "Calculate simple interest", "Understand inflation", "Set a fair price for a service"],
  project: "A price sheet for one of your services (for example a catalog website) with costs, hours and margin.",
  sell: "Clear quotes and prices for your own services, and basic finance help for small shops.",
  units: [{
    id: "econ-u1", title: "Money basics", es: "Bases del dinero",
    lessons: [
      {
        id: "econ-1-1", title: "Budget", es: "Presupuesto", subject: "Economy", school: true, minutes: 4,
        steps: [
          { type: "learn", title: "Know where the money goes", body: "A **budget** is a plan for your money: **income** (what comes in) minus **expenses** (what goes out).\n\nA simple guide is **50/30/20**: 50% needs, 30% wants, 20% savings. It's a starting point, not a law.", es: "Presupuesto = ingresos menos gastos. Guía 50/30/20: necesidades, gustos, ahorro." },
          { type: "type", q: "You earn ₡100 000 in a month. With 50/30/20, how many colones go to **savings**?", answers: ["20000", "20 000", "₡20000", "₡20 000", "20.000"], placeholder: "colones…", why: "20% of 100 000 = **20 000**." },
          { type: "match", q: "Need, want or saving?", pairs: [["bus ticket to school", "need"], ["new video game", "want"], ["money for a new laptop next year", "saving"]] },
          { type: "choice", q: "Your expenses are bigger than your income. What is the first step?", options: ["Ignore it", "Write down every expense for a month to see where the money goes", "Borrow more", "Buy something to feel better"], answer: 1, why: "You can't fix what you don't measure." },
        ],
        terms: [
          { term: "budget", definition: "A plan for how you will use your money.", translation: "presupuesto", example: "Make a budget at the start of the month." },
          { term: "income", definition: "Money that comes in, like a salary or a payment from a client.", translation: "ingreso", example: "My income this month came from two websites." },
          { term: "expense", definition: "Money that goes out to pay for something.", translation: "gasto", example: "Hosting is a monthly expense." },
        ],
      },
      {
        id: "econ-1-2", title: "Interest", es: "Intereses", subject: "Economy", school: true, minutes: 5,
        steps: [
          { type: "learn", title: "The price of money", body: "**Interest** is what you pay to borrow money, or what you earn when you save it.\n\n**Simple interest** = capital × rate × time. Saving ₡100 000 at 5% per year for 2 years: 100 000 × 0.05 × 2 = **₡10 000**.\n\n**Compound interest** earns interest on the interest too, so it grows faster over time.", es: "Interés simple = capital × tasa × tiempo. El compuesto gana interés sobre el interés." },
          { type: "type", q: "Simple interest: ₡50 000 at 10% per year for 3 years. How much interest?", answers: ["15000", "15 000", "₡15000", "₡15 000", "15.000"], placeholder: "colones…", why: "50 000 × 0.10 × 3 = **15 000**." },
          { type: "choice", q: "A credit card charges high interest. If you only pay the minimum each month…", options: ["The debt disappears fast", "The debt can grow and last much longer", "Nothing happens", "The bank pays you"], answer: 1, why: "The unpaid part keeps generating interest." },
          { type: "choice", q: "Over many years, which grows more?", options: ["Simple interest", "Compound interest (same rate)"], answer: 1, why: "Compound interest also earns on previous interest." },
        ],
        terms: [
          { term: "interest", definition: "The money paid for borrowing, or earned for saving.", translation: "interés", example: "The loan has 12% interest per year." },
          { term: "compound interest", definition: "Interest calculated on the money plus the interest already earned.", translation: "interés compuesto", example: "Compound interest grows savings over time." },
        ],
      },
      {
        id: "econ-1-3", title: "Prices and inflation", es: "Precios e inflación", subject: "Economy", school: true, minutes: 5,
        steps: [
          { type: "learn", title: "Inflation", body: "**Inflation** is when prices in general go up over time, so the same money buys **less**. That's why your prices also need to be reviewed every year.", es: "Inflación: los precios suben con el tiempo y el dinero compra menos." },
          { type: "learn", title: "Pricing a service", body: "To price a service, count: **costs** (domain, hosting, tools), your **time** (hours × the value of your hour) and a **margin** (profit to grow).\n\nPrice = costs + (hours × hourly rate) + margin.", es: "Precio = costos + (horas × valor de la hora) + margen." },
          { type: "type", q: "A catalog website: ₡10 000 in costs, 10 hours at ₡3 000 per hour, and ₡5 000 of margin. Price in colones?", answers: ["45000", "45 000", "₡45000", "₡45 000", "45.000"], placeholder: "colones…", why: "10 000 + 30 000 + 5 000 = **45 000**." },
          { type: "choice", q: "A client says your price is high. What's the best answer?", options: ["Lower it to half right away", "Explain the result they get (more orders, less time) and offer a simpler version", "Get angry", "Stop answering"], answer: 1, why: "Show the **value**, and adjust the scope instead of only cutting the price." },
        ],
        terms: [
          { term: "inflation", definition: "The general rise of prices over time, so money buys less.", translation: "inflación", example: "Because of inflation, review your prices every year." },
          { term: "profit margin", definition: "The part of the price that is profit after paying the costs.", translation: "margen de ganancia", example: "Keep a healthy profit margin." },
          { term: "hourly rate", definition: "How much you charge for one hour of work.", translation: "tarifa por hora", example: "My hourly rate is 3000 colones." },
        ],
      },
    ],
  }],
};

export const ENG_PATH = {
  id: "eng", title: "Tech English", es: "Inglés técnico", icon: "Aa", color: "#60a5fa",
  goal: "Read docs and error messages, write to clients and talk about tech in English.",
  skills: ["Understand common error messages", "Write a short professional message", "Use tech phrasal verbs correctly", "Read documentation without translating every word"],
  project: "A short English message to a client presenting a demo, checked by the AI in the Use it section.",
  sell: "Work with international clients and read any documentation without a translator.",
  units: [{
    id: "eng-u1", title: "English for tech work", es: "Inglés para el trabajo técnico",
    lessons: [
      {
        id: "eng-1-1", title: "Error messages", es: "Mensajes de error", subject: "English", school: true, minutes: 4,
        steps: [
          { type: "learn", title: "Read the error first", body: "Most problems tell you what is wrong — in English. Read the **error message** before searching for help: it often has the answer.", es: "Lee el mensaje de error antes de buscar ayuda: muchas veces dice la solución." },
          { type: "match", q: "Match each error with its meaning.", pairs: [["File not found", "the file doesn't exist in that path"], ["Permission denied", "you are not allowed to do that"], ["Connection timed out", "the other side took too long to answer"], ["Out of memory", "there is not enough RAM"]] },
          { type: "choice", q: "`Access denied. You must be an administrator.` What do you do?", options: ["Run the program as administrator (if you are allowed)", "Delete Windows", "Buy more RAM", "Change the wallpaper"], answer: 0, why: "It says you need **administrator** permissions." },
          { type: "fill", q: "Complete the common error: the page doesn't exist.", code: "404 Not ___", answers: ["Found"], why: "**404 Not Found**: the server can't find that page." },
        ],
        terms: [
          { term: "error message", definition: "Text a program shows to explain what went wrong.", translation: "mensaje de error", example: "Read the error message carefully." },
          { term: "permission", definition: "The right to do something, like opening or changing a file.", translation: "permiso", example: "You don't have permission to edit this file." },
          { term: "timeout", definition: "When an operation stops because it took too long.", translation: "tiempo de espera agotado", example: "The request failed with a timeout." },
        ],
      },
      {
        id: "eng-1-2", title: "Writing to a client", es: "Escribir a un cliente", subject: "English", school: false, minutes: 5,
        steps: [
          { type: "learn", title: "Short, clear and polite", body: "A professional message has: a **greeting**, the **reason** in one sentence, the **next step** (a clear question), and a polite **closing**.", code: "Hi Mrs. Rojas,\n\nI made a short demo of a menu website for your bakery.\nCustomers can see prices and order on WhatsApp.\nWould you like to see it this week?\n\nBest regards,\n[your name]", es: "Mensaje profesional: saludo, motivo en una frase, siguiente paso claro y cierre amable." },
          { type: "order", q: "Put the message in order.", items: ["Hi Mr. Vargas,", "I built a demo of an online catalog for your shop.", "Can I show it to you on Thursday?", "Best regards,"], why: "Greeting → reason → question → closing." },
          { type: "choice", q: "Which closing is the most professional?", options: ["Bye!!!", "Best regards,", "ok", "See ya"], answer: 1, why: "**Best regards** is polite and standard in work emails." },
          { type: "choice", q: "Which sentence is a clear next step?", options: ["Let me know.", "Would you like a 10-minute call on Friday at 4 p.m.?", "Whatever you want.", "Maybe sometime."], answer: 1, why: "A specific question with a time is easy to answer." },
        ],
        terms: [
          { term: "follow up", definition: "To contact someone again about something you talked about before.", translation: "dar seguimiento", example: "I will follow up next week." },
          { term: "best regards", definition: "A polite way to end a work message.", translation: "saludos cordiales", example: "End the email with Best regards." },
        ],
      },
      {
        id: "eng-1-3", title: "Tech phrasal verbs", es: "Phrasal verbs de tecnología", subject: "English", school: true, minutes: 4,
        steps: [
          { type: "learn", title: "Verb + small word", body: "A **phrasal verb** is a verb plus a small word that changes the meaning. Tech uses many: **set up** (configure), **log in** (enter an account), **back up** (copy data), **shut down** (turn off), **sign up** (create an account).", es: "Un phrasal verb es verbo + partícula que cambia el significado: set up, log in, back up, shut down, sign up." },
          { type: "match", q: "Match each phrasal verb with its meaning.", pairs: [["set up", "configure"], ["log in", "enter your account"], ["back up", "make a copy of your data"], ["shut down", "turn off completely"], ["sign up", "create a new account"]] },
          { type: "fill", q: "Complete: copy your files before the update.", code: "Please ___ up your files before the update.", answers: ["back"], why: "**Back up** = make a copy." },
          { type: "choice", q: "\"I can't ___ in, I forgot my password.\"", options: ["log", "set", "shut", "back"], answer: 0, why: "**Log in** = enter an account." },
        ],
        terms: [
          { term: "set up", definition: "To prepare or configure something so it works.", translation: "configurar / instalar", example: "I set up the router for the shop." },
          { term: "back up", definition: "To make a copy of data so it isn't lost.", translation: "respaldar", example: "Back up your files every week." },
          { term: "sign up", definition: "To create a new account on a service.", translation: "registrarse", example: "Sign up with your work email." },
        ],
      },
    ],
  }],
};

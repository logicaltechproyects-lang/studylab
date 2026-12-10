// paths/cs.js — first units of Programming, Hardware & Software, Networks and Cybersecurity.
// Same lesson format as web.js (see the top of that file).

export const PROG_PATH = {
  id: "prog", title: "Programming", es: "Programación", icon: "{ }", color: "#22d3ee",
  goal: "Think like a programmer: logic, variables, decisions and small programs that solve real problems.",
  skills: ["Write an algorithm in steps and in pseudocode (PSeInt)", "Use variables and data types", "Make decisions with if / else", "Write small functions and test them"],
  project: "A grade calculator that tells a student if they pass, written as a JavaScript function with tests.",
  sell: "Small custom tools for businesses: calculators, price lists and simple scripts.",
  units: [{
    id: "prog-u1", title: "Think like a programmer", es: "Pensar como programador",
    lessons: [
      {
        id: "prog-1-1", title: "Algorithms", es: "Algoritmos", subject: "Programming", school: true, minutes: 4,
        steps: [
          { type: "learn", title: "A recipe for the computer", body: "An **algorithm** is a list of clear steps, in order, that solves a problem.\n\nA computer can't guess. Every step must be **exact** and the order must be **right**.", es: "Un algoritmo es una lista de pasos claros y en orden que resuelve un problema." },
          { type: "order", q: "Put this algorithm in order: send a WhatsApp message.", items: ["Open WhatsApp", "Choose the contact", "Write the message", "Press Send"], why: "If the order changes, the algorithm fails: you can't send before you write." },
          { type: "learn", title: "Input, process, output", body: "Most programs do three things:\n\n**Input**: receive data (what the user types). **Process**: calculate or decide. **Output**: show the result.", es: "Entrada (datos) → proceso (cálculo) → salida (resultado)." },
          { type: "match", q: "A program adds the prices of a cart. Match each part.", pairs: [["input", "the prices of the products"], ["process", "adding them"], ["output", "showing the total"]] },
          { type: "learn", title: "Pseudocode", body: "**Pseudocode** is an algorithm written in simple words, before real code. In the CTP you use **PSeInt**:", code: "Algoritmo Saludo\n    Escribir \"¿Cómo te llamas?\"\n    Leer nombre\n    Escribir \"Hola, \", nombre\nFinAlgoritmo", es: "El pseudocódigo es el algoritmo en palabras simples. En PSeInt: Leer = entrada, Escribir = salida." },
          { type: "fill", q: "In PSeInt, which word **shows** a message on the screen?", code: "Algoritmo Hola\n    ___ \"Hola mundo\"\nFinAlgoritmo", answers: ["Escribir"], why: "`Escribir` is the output; `Leer` is the input." },
        ],
        terms: [
          { term: "algorithm", definition: "A list of clear steps, in order, that solves a problem.", translation: "algoritmo", example: "Write the algorithm before you write the code." },
          { term: "pseudocode", definition: "An algorithm written in simple words, before real code.", translation: "pseudocódigo", example: "We wrote the pseudocode in PSeInt." },
          { term: "input", definition: "The data a program receives, for example what the user types.", translation: "entrada", example: "The input is the price of each product." },
          { term: "output", definition: "The result a program shows or returns.", translation: "salida", example: "The output is the total of the cart." },
        ],
      },
      {
        id: "prog-1-2", title: "Variables and data types", es: "Variables y tipos de datos", subject: "Programming", school: true, minutes: 5,
        steps: [
          { type: "learn", title: "Boxes with names", body: "A **variable** keeps a value with a name so you can use it later. In JavaScript:", code: "let edad = 16;          // number\nlet nombre = \"Ana\";     // text (string)\nlet aprobado = true;    // boolean (true / false)", es: "Una variable guarda un valor con un nombre. Tipos: número, texto (string) y booleano." },
          { type: "match", q: "Match each value with its type.", pairs: [["16", "number"], ["\"Cartago\"", "string"], ["false", "boolean"]] },
          { type: "choice", q: "Which name for a variable is the clearest?", options: ["x", "dato1", "precioTotal", "aaa"], answer: 2, why: "A good name says **what** it keeps. Future you will thank you." },
          { type: "learn", title: "Operations", body: "Numbers can use `+ - * /`. The `%` operator gives the **remainder** of a division: `7 % 2` is `1`. It's used to know if a number is **even** (remainder 0) or **odd**.", es: "% da el residuo de una división: sirve para saber si un número es par o impar." },
          { type: "type", q: "What is `10 % 3`?", answers: ["1"], placeholder: "a number…", why: "10 ÷ 3 = 3, remainder **1**." },
          { type: "build", mode: "js", q: "Write `area(w, h)` that returns the area of a rectangle (width × height).", starter: "function area(w, h) {\n  // return the area\n}", tests: [{ call: "area(3, 4)", expect: 12 }, { call: "area(10, 2)", expect: 20 }, { call: "area(0, 5)", expect: 0 }], solution: "function area(w, h) {\n  return w * h;\n}" },
        ],
        terms: [
          { term: "data type", definition: "The kind of value a variable keeps, like number, text or true/false.", translation: "tipo de dato", example: "A price has the data type number." },
          { term: "string", definition: "A piece of text in a program, written between quotes.", translation: "cadena de texto", example: "\"Hola\" is a string." },
          { term: "boolean", definition: "A value that can only be true or false.", translation: "booleano", example: "The variable aprobado is a boolean." },
        ],
      },
      {
        id: "prog-1-3", title: "Decisions with if / else", es: "Decisiones con if / else", subject: "Programming", school: true, minutes: 5,
        steps: [
          { type: "learn", title: "Programs that decide", body: "With `if` a program does something **only when a condition is true**. With `else` it does something different when it is false.", code: "if (nota >= 70) {\n  console.log(\"Aprobado\");\n} else {\n  console.log(\"Reprobado\");\n}", es: "if = si se cumple la condición; else = si no se cumple." },
          { type: "match", q: "Match each comparison with its meaning.", pairs: [[">=", "greater than or equal"], ["===", "equal"], ["!==", "not equal"], ["<", "less than"]] },
          { type: "choice", q: "With `nota = 70`, what does the code above show?", options: ["Aprobado", "Reprobado", "Nothing", "An error"], answer: 0, why: "70 >= 70 is **true**, so the `if` part runs." },
          { type: "fill", q: "Complete the condition: free shipping when the total is **more than** 20000.", code: "if (total ___ 20000) {\n  envio = 0;\n}", answers: [">"], why: "\"More than\" is `>`. \"More than or equal\" would be `>=`." },
          { type: "build", mode: "js", q: "Write `estado(nota)`: return `\"Aprobado\"` if the grade is 70 or more, and `\"Reprobado\"` if not.", starter: "function estado(nota) {\n  // use if / else\n}", tests: [{ call: "estado(85)", expect: "Aprobado" }, { call: "estado(70)", expect: "Aprobado" }, { call: "estado(69)", expect: "Reprobado" }], solution: "function estado(nota) {\n  if (nota >= 70) {\n    return \"Aprobado\";\n  } else {\n    return \"Reprobado\";\n  }\n}" },
        ],
        terms: [
          { term: "condition", definition: "A question in code that is true or false, like nota >= 70.", translation: "condición", example: "The condition checks if the student passed." },
          { term: "if statement", definition: "Code that runs only when a condition is true.", translation: "sentencia if (si)", example: "Use an if statement to give free shipping." },
          { term: "operator", definition: "A symbol that does an operation or comparison, like +, % or >=.", translation: "operador", example: "The % operator gives the remainder." },
        ],
      },
    ],
  }],
};

export const HW_PATH = {
  id: "hw", title: "Hardware & Software", es: "Hardware y software", icon: "HW", color: "#f97316",
  goal: "How a computer works inside: parts, storage, booting, operating systems and maintenance.",
  skills: ["Name the main parts of a PC and what they do", "Understand bits, bytes and storage sizes", "Explain how a computer boots", "Recommend upgrades to a client"],
  project: "A one-page quote for a client: diagnose a slow PC and recommend an upgrade (RAM or SSD) with prices.",
  sell: "PC diagnosis, upgrades (SSD, RAM) and maintenance for families and small offices.",
  units: [{
    id: "hw-u1", title: "Inside a computer", es: "Dentro de una computadora",
    lessons: [
      {
        id: "hw-1-1", title: "The main parts", es: "Las partes principales", subject: "Hardware & Software", school: true, minutes: 5,
        steps: [
          { type: "learn", title: "Hardware and software", body: "**Hardware** is what you can touch: the parts. **Software** is the programs: Windows, Chrome, your apps.\n\nThe **motherboard** connects every part. The **CPU** (processor) does the calculations. The **RAM** keeps what you are using right now. The **storage** (SSD or HDD) keeps your files. The **PSU** (power supply) gives energy. The **GPU** draws the image.", es: "Hardware = lo físico; software = los programas. La tarjeta madre conecta todo." },
          { type: "match", q: "Match each part with its job.", pairs: [["CPU", "does the calculations"], ["RAM", "keeps what is open right now"], ["SSD", "keeps files when the PC is off"], ["PSU", "gives power to every part"], ["GPU", "draws the image on the screen"]] },
          { type: "choice", q: "Which one is **software**?", options: ["Keyboard", "Windows 11", "RAM", "Motherboard"], answer: 1, why: "Windows is a program — you can't touch it. The others are hardware." },
          { type: "choice", q: "A computer turns off and loses everything that wasn't saved. Where was that information?", options: ["In the SSD", "In the RAM", "In the monitor", "In the PSU"], answer: 1, why: "RAM is **volatile**: it forgets everything without power. The SSD keeps files." },
          { type: "learn", title: "Peripherals", body: "**Peripherals** connect to the computer: **input** (keyboard, mouse, microphone) and **output** (monitor, printer, speakers). Some do both, like a touch screen.", es: "Periféricos de entrada (teclado) y de salida (monitor)." },
          { type: "match", q: "Input or output?", pairs: [["keyboard", "input (you type)"], ["printer", "output (paper)"], ["webcam", "input (video)"], ["speakers", "output (sound)"]] },
        ],
        terms: [
          { term: "CPU", definition: "Central Processing Unit: the part of a computer that does the calculations.", translation: "procesador", example: "A faster CPU runs programs faster." },
          { term: "RAM", definition: "Memory that keeps the programs you are using; it forgets everything without power.", translation: "memoria RAM", example: "Windows 11 needs at least 4 GB of RAM, but 8 GB works much better." },
          { term: "motherboard", definition: "The main board that connects all the parts of a computer.", translation: "tarjeta madre", example: "The CPU sits on the motherboard." },
          { term: "peripheral", definition: "A device connected to a computer, like a keyboard or a printer.", translation: "periférico", example: "The mouse is an input peripheral." },
        ],
      },
      {
        id: "hw-1-2", title: "Bits, bytes and storage", es: "Bits, bytes y almacenamiento", subject: "Hardware & Software", school: true, minutes: 5,
        steps: [
          { type: "learn", title: "The smallest pieces", body: "A **bit** is a 0 or a 1. **8 bits = 1 byte** (one letter is about one byte).\n\nThen: **KB** (kilobyte), **MB** (megabyte), **GB** (gigabyte), **TB** (terabyte). Each one is about **1000** times the one before. (Windows counts with 1024, that's why a 1 TB disk shows about 931 GB.)", es: "8 bits = 1 byte. Luego KB, MB, GB, TB, cada uno unas 1000 veces el anterior." },
          { type: "type", q: "How many **bits** are there in 2 bytes?", answers: ["16"], placeholder: "a number…", why: "2 × 8 = **16** bits." },
          { type: "order", q: "Order from smallest to biggest.", items: ["bit", "byte", "KB", "MB", "GB", "TB"], why: "bit → byte → kilo → mega → giga → tera." },
          { type: "learn", title: "SSD or HDD", body: "An **HDD** has a spinning disk: it's cheap and big, but slow. An **SSD** has no moving parts: it's **much faster**, silent and resists falls.\n\nChanging an old HDD for an SSD is one of the best upgrades for a slow PC.", es: "HDD: disco que gira, barato y lento. SSD: sin partes móviles, mucho más rápido." },
          { type: "choice", q: "A client's laptop takes 3 minutes to start Windows. It has an HDD and 8 GB of RAM. What do you recommend first?", options: ["A new monitor", "Changing the HDD for an SSD", "A new keyboard", "A bigger power supply"], answer: 1, why: "Windows starts from the disk. An SSD can make it start in seconds." },
        ],
        terms: [
          { term: "bit", definition: "The smallest unit of data: a 0 or a 1.", translation: "bit", example: "A byte has 8 bits." },
          { term: "byte", definition: "A group of 8 bits; about one character of text.", translation: "byte", example: "The file weighs 500 bytes." },
          { term: "SSD", definition: "Solid State Drive: fast storage with no moving parts.", translation: "unidad de estado sólido", example: "The SSD made the old laptop fast again." },
        ],
      },
      {
        id: "hw-1-3", title: "How a computer starts", es: "Cómo arranca una computadora", subject: "Hardware & Software", school: true, minutes: 4,
        steps: [
          { type: "learn", title: "From the button to Windows", body: "When you press power:\n\n**1.** The power supply gives energy. **2.** The **UEFI/BIOS** (firmware on the motherboard) runs the **POST**, a quick test of the hardware. **3.** It finds the disk with the **bootloader**. **4.** The bootloader loads the **operating system**. **5.** You see the login screen.", es: "Energía → UEFI/BIOS hace el POST → busca el disco → el cargador inicia el sistema operativo → inicio de sesión." },
          { type: "order", q: "Put the boot process in order.", items: ["Power supply gives energy", "UEFI/BIOS runs the POST", "The bootloader is found on the disk", "The operating system loads", "Login screen appears"], why: "Hardware test first, then the disk, then the system." },
          { type: "choice", q: "What is the **operating system**?", options: ["The program that manages the hardware and runs the other programs", "A type of RAM", "The power button", "An antivirus"], answer: 0, why: "Windows, Linux, macOS and Android are operating systems." },
          { type: "choice", q: "A PC beeps and shows nothing on the screen right after you turn it on. Where is the problem most likely?", options: ["In Windows", "In the hardware (POST failed), for example the RAM", "In Chrome", "In the internet"], answer: 1, why: "Beeps come from the POST, before Windows. Often it's RAM badly connected." },
        ],
        terms: [
          { term: "BIOS", definition: "Firmware on the motherboard that tests the hardware and starts the computer (modern PCs use UEFI).", translation: "BIOS", example: "Press F2 to enter the BIOS." },
          { term: "operating system", definition: "The main software that manages the hardware and runs other programs, like Windows or Linux.", translation: "sistema operativo", example: "Windows 11 is the operating system." },
          { term: "POST", definition: "Power-On Self-Test: a quick hardware check when the computer turns on.", translation: "autoprueba de encendido", example: "The POST failed because of the RAM." },
        ],
      },
    ],
  }, {
    id: "hw-u2", title: "Hands-on: PC Lab", es: "Práctica: PC Lab",
    lessons: [
      {
        id: "hw-2-1", title: "Find the parts in 3D", es: "Encuentra las piezas en 3D", subject: "Hardware & Software", school: true, minutes: 6,
        steps: [
          { type: "learn", title: "A real PC in 3D", body: "In this lesson you use the **3D computer** from PC Lab. **Drag** to turn it and **scroll** to zoom.\n\nThe question tells you what a part **does**. Find it and **click it**: the part lights up and shows its name. Then press **Check**.", es: "Gira la PC con el mouse, busca la pieza que describe la pregunta y haz clic en ella." },
          { type: "pc3d", task: "find", target: "cpu", q: "Click the **brain** of the computer: it runs every program's instructions.", why: "The **CPU** sits in the socket under the round liquid-cooling pump." },
          { type: "pc3d", task: "find", target: "ram", q: "Click the **short-term memory**: it forgets everything when the PC turns off.", why: "The **RAM** sticks stand up next to the CPU. With two sticks, slots A2 and B2 give dual-channel." },
          { type: "pc3d", task: "find", target: "psu", q: "Click the part that turns **wall electricity (AC)** into the low **DC** voltages the parts use.", why: "The **power supply** hides at the bottom, under the shroud. Its cables go to the board and the graphics card." },
          { type: "pc3d", task: "find", target: "gpu", q: "Click the part that **draws the image** you see on the monitor.", why: "The **graphics card** plugs into the long **PCIe x16** slot. Your laptop has none: its graphics are inside the CPU." },
          { type: "pc3d", task: "find", target: "ssd", q: "Click the small card that **keeps your files** even when the PC is off.", why: "The **M.2 SSD** lies flat on the motherboard, held by one screw. Easy to miss!" },
          { type: "choice", q: "Before you open a PC, what is the **first** thing to do?", options: ["Shut it down and unplug it", "Remove the graphics card", "Take out the RAM", "Open the side panel while it runs"], answer: 0, why: "Always shut down, switch off the PSU and unplug it. Then touch bare metal to get rid of static electricity." },
          { type: "pc3d", task: "build", q: "Now **build the whole PC**: click the parts when they can go in. Start with the case.", why: "There is more than one correct order, but some rules never change: the board needs the case, the cooler needs the CPU, and the glass goes on last." },
        ],
        terms: [
          { term: "PCIe slot", definition: "The long slot on the motherboard where the graphics card plugs in.", translation: "ranura PCIe", example: "The GPU goes in the first PCIe x16 slot." },
          { term: "dual-channel", definition: "Using two RAM sticks in the right slots so the CPU can talk to both at once, which makes memory faster.", translation: "doble canal", example: "Put two sticks in A2 and B2 for dual-channel." },
          { term: "ESD", definition: "Electrostatic discharge: a small static shock that can damage chips. Touch metal before handling parts.", translation: "descarga electrostática", example: "Touch the case to avoid ESD." },
        ],
      },
    ],
  }],
};

export const NET_PATH = {
  id: "net", title: "Networks", es: "Redes", icon: "⇄", color: "#38bdf8",
  goal: "How networks, IP addresses, routers, Wi-Fi and the internet really work.",
  skills: ["Tell the difference between LAN and WAN, router and switch", "Read an IP address and find yours with ipconfig", "Choose between Wi-Fi bands and cables", "Troubleshoot 'no internet' step by step"],
  project: "A small network plan for a shop: devices, router, Wi-Fi names and a troubleshooting checklist.",
  sell: "Home and small-office network setup: router, Wi-Fi coverage and troubleshooting.",
  units: [{
    id: "net-u1", title: "Network basics", es: "Bases de redes",
    lessons: [
      {
        id: "net-1-1", title: "LAN, WAN and devices", es: "LAN, WAN y dispositivos", subject: "Networks", school: true, minutes: 5,
        steps: [
          { type: "learn", title: "What is a network", body: "A **network** is two or more devices connected to share data.\n\nA **LAN** (Local Area Network) is small: your house, a school lab. A **WAN** (Wide Area Network) connects places far away — **the internet** is the biggest WAN.", es: "Red = dispositivos conectados. LAN = local (casa, colegio). WAN = de área amplia (internet)." },
          { type: "choice", q: "The computers of the CTP lab connected together are a…", options: ["WAN", "LAN", "GPU", "URL"], answer: 1, why: "They are in one place: a **local** area network." },
          { type: "learn", title: "The devices", body: "A **switch** connects devices **inside** a LAN with cables. A **router** connects **different networks** — for example your LAN with the internet. An **access point** gives Wi-Fi.\n\nThe box your internet company installs at home is usually router + switch + access point in one.", es: "Switch: une equipos dentro de la LAN. Router: une redes distintas (LAN e internet). Access point: da Wi-Fi." },
          { type: "match", q: "Match each device with its job.", pairs: [["router", "connects your network to the internet"], ["switch", "connects computers inside the LAN with cables"], ["access point", "gives Wi-Fi"], ["modem", "talks to your internet provider's line"]] },
          { type: "choice", q: "A school lab needs 24 more cable ports for new PCs. What do you add?", options: ["A switch", "A router", "A monitor", "A modem"], answer: 0, why: "More ports inside the same LAN = a **switch**." },
        ],
        terms: [
          { term: "LAN", definition: "Local Area Network: devices connected in a small area, like a house or a lab.", translation: "red de área local", example: "The printer is on the LAN." },
          { term: "WAN", definition: "Wide Area Network: a network that connects places far apart; the internet is one.", translation: "red de área amplia", example: "The bank's offices use a WAN." },
          { term: "router", definition: "A device that connects different networks, for example your LAN with the internet.", translation: "enrutador", example: "Restart the router if there is no internet." },
          { term: "switch", definition: "A device that connects computers inside a LAN with cables.", translation: "conmutador (switch)", example: "The lab has a 48-port switch." },
        ],
      },
      {
        id: "net-1-2", title: "IP addresses", es: "Direcciones IP", subject: "Networks", school: true, minutes: 5,
        steps: [
          { type: "learn", title: "The address of each device", body: "Every device in a network has an **IP address**. An **IPv4** address has **4 numbers from 0 to 255**, separated by dots: `192.168.1.25`.\n\nAt home your devices use **private** addresses (often `192.168.x.x`). The router has one **public** address for the internet.", es: "IPv4 = 4 números de 0 a 255. En casa: IP privadas (192.168…); el router tiene la IP pública." },
          { type: "type", q: "What is the **biggest** number allowed in one part of an IPv4 address?", answers: ["255"], placeholder: "a number…", why: "Each part is one byte (8 bits): from 0 to **255**." },
          { type: "choice", q: "Which IPv4 address is **not valid**?", options: ["192.168.0.10", "10.0.0.1", "172.16.5.4", "192.168.1.300"], answer: 3, why: "300 is bigger than 255." },
          { type: "learn", title: "DHCP and the gateway", body: "**DHCP** gives IP addresses automatically when a device connects. The **default gateway** is the router's address: where traffic goes to leave the network.\n\nOn Windows, `ipconfig` shows your IP and your gateway.", code: "C:\\> ipconfig\n   IPv4 Address. . . . : 192.168.1.25\n   Subnet Mask . . . . : 255.255.255.0\n   Default Gateway . . : 192.168.1.1", es: "DHCP reparte IP automáticamente. La puerta de enlace es el router. ipconfig muestra tu IP." },
          { type: "fill", q: "Which Windows command shows your IP address?", code: "C:\\> ___", answers: ["ipconfig"], why: "`ipconfig` (on Linux: `ip a`)." },
        ],
        terms: [
          { term: "IPv4", definition: "The most common type of IP address: four numbers from 0 to 255, like 192.168.1.25.", translation: "IPv4", example: "My laptop's IPv4 address is 192.168.1.25." },
          { term: "DHCP", definition: "A service that gives IP addresses to devices automatically.", translation: "DHCP (asignación automática de IP)", example: "The router's DHCP gave my phone an IP." },
          { term: "default gateway", definition: "The router's address, used to send traffic out of the local network.", translation: "puerta de enlace predeterminada", example: "The default gateway is 192.168.1.1." },
        ],
      },
      {
        id: "net-1-3", title: "Wi-Fi, cables and 'no internet'", es: "Wi-Fi, cables y 'no hay internet'", subject: "Networks", school: true, minutes: 5,
        steps: [
          { type: "learn", title: "Two Wi-Fi bands", body: "Most routers have two bands. **2.4 GHz** reaches **farther** and passes walls better, but it's slower and more crowded. **5 GHz** is **faster** but reaches less.\n\nA **cable** (Ethernet, RJ45 connector) is the most stable: use it for PCs that don't move.", es: "2.4 GHz: más alcance, más lento. 5 GHz: más rápido, menos alcance. Cable: lo más estable." },
          { type: "choice", q: "A smart TV is next to the router and streams 4K video. Which is best?", options: ["2.4 GHz", "5 GHz or a cable", "Bluetooth", "No network"], answer: 1, why: "Close to the router and needs speed: **5 GHz**, or even better a cable." },
          { type: "learn", title: "Ping", body: "`ping` sends small test messages to another device and measures the time. If you get answers, the connection works up to there.", code: "C:\\> ping 192.168.1.1     (the router)\nC:\\> ping 8.8.8.8         (a server on the internet)", es: "ping prueba si hay conexión con otro equipo y mide el tiempo." },
          { type: "order", q: "A PC has no internet. Order the checks from simplest to most advanced.", items: ["Check the cable or the Wi-Fi connection", "Run ipconfig: do you have an IP?", "Ping the router (gateway)", "Ping a server on the internet", "Restart the router or call the provider"], why: "Go from your device outward: device → router → internet." },
          { type: "choice", q: "Ping to the router works, but ping to 8.8.8.8 fails. Where is the problem?", options: ["In your network cable", "Between the router and the internet (provider)", "In your keyboard", "In the RAM"], answer: 1, why: "Your LAN works (the router answers). The problem is **after** the router." },
        ],
        terms: [
          { term: "ping", definition: "A command that tests the connection to another device and measures the time.", translation: "ping (prueba de conexión)", example: "Ping the router to see if the LAN works." },
          { term: "Ethernet", definition: "The common technology for wired networks, with RJ45 cables.", translation: "Ethernet (red cableada)", example: "Connect the PC with an Ethernet cable." },
          { term: "bandwidth", definition: "How much data a connection can move per second.", translation: "ancho de banda", example: "4K video needs a lot of bandwidth." },
        ],
      },
    ],
  }],
};

export const SEC_PATH = {
  id: "sec", title: "Cybersecurity", es: "Ciberseguridad", icon: "#", color: "#fb7185",
  goal: "Protect people, businesses and websites: passwords, phishing, malware, encryption and backups.",
  skills: ["Create strong passwords and use two-factor authentication", "Recognize phishing messages and fake links", "Explain malware and ransomware", "Set up a 3-2-1 backup plan"],
  project: "A one-page security checklist for a small business client (passwords, 2FA, updates, backups).",
  sell: "Security check-ups for small businesses: passwords, 2FA, backups and staff tips.",
  units: [{
    id: "sec-u1", title: "Protect yourself first", es: "Protégete primero",
    lessons: [
      {
        id: "sec-1-1", title: "Passwords and 2FA", es: "Contraseñas y 2FA", subject: "Security", school: true, minutes: 5,
        steps: [
          { type: "learn", title: "Length wins", body: "Attackers try millions of passwords per second. A **long** password is much harder to break than a short one with symbols.\n\nA **passphrase** — several random words — is long and easy to remember: `lluvia-tamal-cohete-verde`.\n\nNever **reuse** a password: if one site is hacked, they try it everywhere.", es: "Una contraseña larga vence a una corta con símbolos. Usa frases de varias palabras y nunca las repitas." },
          { type: "choice", q: "Which password is the strongest?", options: ["Ana2009!", "P@ssw0rd", "cafe-montaña-bicicleta-azul", "12345678"], answer: 2, why: "It's the **longest** and not a common pattern. Length matters most." },
          { type: "learn", title: "Two-factor authentication", body: "**2FA** asks for a second proof besides the password: a code from an app (like Google Authenticator) or a security key.\n\nEven if someone steals your password, they can't enter without the second factor. Turn it on in email, Instagram and WhatsApp.", es: "2FA pide una segunda prueba (código de una app). Aunque roben tu contraseña, no pueden entrar." },
          { type: "choice", q: "What is a **password manager** for?", options: ["To share passwords with friends", "To create and keep a different strong password for every site", "To remove 2FA", "To make the PC faster"], answer: 1, why: "You remember one strong master password; the manager remembers the rest." },
          { type: "match", q: "Match each idea.", pairs: [["passphrase", "several random words"], ["2FA", "a second proof after the password"], ["reuse", "the same password on many sites (bad)"], ["password manager", "keeps a unique password per site"]] },
        ],
        terms: [
          { term: "two-factor authentication", definition: "A login that needs a second proof besides the password, like a code from an app.", translation: "autenticación en dos pasos", example: "Turn on two-factor authentication in your email." },
          { term: "passphrase", definition: "A long password made of several random words.", translation: "frase de contraseña", example: "A passphrase is easier to remember." },
          { term: "password manager", definition: "An app that creates and keeps a different strong password for every site.", translation: "gestor de contraseñas", example: "Use a password manager for client accounts." },
        ],
      },
      {
        id: "sec-1-2", title: "Phishing", es: "Phishing (suplantación)", subject: "Security", school: true, minutes: 5,
        steps: [
          { type: "learn", title: "Fishing for your data", body: "**Phishing** is a fake message (email, SMS, WhatsApp) that pretends to be a bank, a store or a friend to steal passwords or money.\n\nSigns: **urgency** (\"your account will close today\"), a strange **sender**, links to a **similar but different** domain, requests for codes or passwords.", es: "Phishing: mensajes falsos que fingen ser un banco o empresa para robar datos. Señales: urgencia, remitente raro, links parecidos." },
          { type: "choice", q: "Which link is most likely **fake**?", options: ["https://www.bncr.fi.cr", "https://bncr-fi-cr.verify-login.com", "https://www.bancobcr.com", "https://www.baccredomatic.com"], answer: 1, why: "The real domain is what comes **right before** the first `/`: here it's `verify-login.com`, not the bank." },
          { type: "choice", q: "You get: \"We are WhatsApp support. Send us the 6-digit code we just sent you.\" What do you do?", options: ["Send the code", "Never share it: that code lets them steal your account", "Reply asking who they are", "Send half of the code"], answer: 1, why: "Real companies **never** ask for your verification codes." },
          { type: "order", q: "You clicked a phishing link and typed your password. What do you do, in order?", items: ["Change that password right away", "Turn on 2FA on that account", "Change it on any other site where you used it", "Warn your contacts if messages were sent from your account"], why: "Close the door first, then lock it, then check other doors." },
        ],
        terms: [
          { term: "phishing", definition: "A fake message that pretends to be a trusted company or person to steal data or money.", translation: "phishing (suplantación de identidad)", example: "That SMS from the 'bank' was phishing." },
          { term: "domain spoofing", definition: "Using a web address that looks like a real one to trick people.", translation: "suplantación de dominio", example: "paypa1.com is domain spoofing." },
          { term: "social engineering", definition: "Tricking people into giving information or access, instead of hacking machines.", translation: "ingeniería social", example: "The fake support call was social engineering." },
        ],
      },
      {
        id: "sec-1-3", title: "Malware and backups", es: "Malware y respaldos", subject: "Security", school: true, minutes: 5,
        steps: [
          { type: "learn", title: "Bad software", body: "**Malware** is any software made to harm. Types: a **virus** spreads by infecting files; a **trojan** looks useful but hides something bad; **ransomware** encrypts your files and asks for money; **spyware** watches what you do.\n\nMost malware arrives through **downloads from untrusted sites** and phishing.", es: "Malware: software dañino. Virus, troyano, ransomware (secuestra archivos) y spyware." },
          { type: "match", q: "Match each type of malware.", pairs: [["ransomware", "encrypts files and asks for money"], ["trojan", "looks useful but hides something bad"], ["spyware", "watches what you do"], ["virus", "spreads by infecting files"]] },
          { type: "learn", title: "The 3-2-1 backup rule", body: "The best defense against ransomware and broken disks is a good **backup**:\n\n**3** copies of your data, on **2** different kinds of storage, with **1** copy in another place (the cloud or another house).", es: "Regla 3-2-1: 3 copias, en 2 tipos de almacenamiento, 1 fuera de casa." },
          { type: "choice", q: "Which plan follows the 3-2-1 rule?", options: ["Files only on the laptop", "Laptop + USB in the same bag", "Laptop + external disk at home + a copy in Google Drive", "Two copies on the same disk"], answer: 2, why: "3 copies, 2 kinds of storage (disk + cloud), 1 copy outside the house." },
          { type: "choice", q: "Why are **updates** important for security?", options: ["They change the wallpaper", "They fix security holes that attackers use", "They make the PC slower on purpose", "They are not important"], answer: 1, why: "Many attacks use holes that were already fixed — on computers that never updated." },
        ],
        terms: [
          { term: "malware", definition: "Any software made to harm a computer or its user.", translation: "software malicioso", example: "The free 'cracked' program had malware." },
          { term: "ransomware", definition: "Malware that encrypts your files and asks for money to unlock them.", translation: "ransomware (secuestro de datos)", example: "A good backup saves you from ransomware." },
          { term: "backup", definition: "A copy of your data kept in another place, in case the original is lost.", translation: "copia de seguridad", example: "Follow the 3-2-1 rule for your backups." },
        ],
      },
    ],
  }],
};

# StudyLab 4 — plan

Fecha: 2026-12-08. Pedido del usuario (10.º año del CTP, informática).

## Visión
StudyLab es **una app para aprender a estudiar y aprender informática todo lo que se pueda**, con matemáticas e inglés a un nivel más avanzado. No es un curso para hacer catálogos web: ese camino se queda, pero deja de ser el centro.

Cuatro pilares:
1. **Lo que ya existe** — 11 caminos con lecciones, repaso con tarjetas, Brain 3D, portafolio, material diario aprobado.
2. **Diccionario de tecnología (el corazón)** — cada término explicado a fondo: qué es, para qué sirve, cómo se usa, con qué se relaciona y con qué no confundirlo. Conceptos (localhost, API, DNS), herramientas (GitHub, Chrome, VS Code, Docker) y mundo laboral (freelancer, portafolio, cotización).
3. **Inglés** — la sección actual se queda igual, más **Mi diccionario**: un diccionario personal que el usuario escribe (A–Z, búsqueda, sus notas).
4. **Matemáticas** — matemática para informática (sistemas numéricos, lógica, álgebra booleana, conjuntos) y álgebra de 10.º en adelante (expresiones, ecuaciones, desigualdades, funciones, potencias, logaritmos, estadística), sin limitarse al nivel del colegio.

Y un quinto elemento transversal: **aprender a aprender** (recuperación activa, repetición espaciada, técnica Feynman, intercalado, Pomodoro).

## Investigación que guía el diseño
- **Ejemplos resueltos con andamiaje que se retira (worked examples + faded guidance):** los principiantes aprenden mejor viendo un ejemplo resuelto paso a paso, luego completando el último paso y luego resolviendo solos (MIT Teaching + Learning Lab; meta-análisis de Barbieri et al., 2023).
- **Modelo Frayer para vocabulario:** definición, características, ejemplos y no-ejemplos. → En cada término: "qué es", "ejemplo real" y "no confundir con".
- **Práctica de recuperación + repetición espaciada** (ya en la app) y **práctica intercalada** (mezclar tipos de problemas en matemáticas).
- Críticas externas anteriores: claridad (pocas secciones), competencia real, retroalimentación concreta.

## Diseño
### Navegación (6 secciones)
Today · **Dictionary** (Tech terms · My dictionary) · Learn (Paths · Math) · Practice (Review · English) · Knowledge (Notebook · Brain · Portfolio) · Settings.

### Ficha de un término (Dictionary)
Nombre, categoría (Concept / Tool / Work), materia, nivel, una línea corta, **What it is** (inglés simple), **En español**, **Think of it like** (analogía), **Real example**, **How to use it** (pasos o comando), **Don't confuse with**, términos relacionados (enlaces), 2 preguntas para comprobar. Botón **"Learn it"**: pasa a tus tarjetas de repaso y al Brain. "Term of the day" en Today.

### Matemáticas (Learn → Math)
Temas con: concepto (y por qué importa en informática), fórmula, **ejemplo resuelto paso a paso** (se revela paso por paso), **ejemplo a completar** (último paso tuyo) y **práctica ilimitada** con generador de problemas que corrige al instante y explica la solución. Dominio por tema (racha de aciertos).

### Mi diccionario (Dictionary → My dictionary)
Tus palabras de inglés en orden A–Z con índice de letras, búsqueda, y un formulario para agregar (palabra, tipo, significado, español, ejemplo, tus notas). Usa los mismos datos que la sección English.

### Aprender a aprender
Nuevo camino **How to Study** (primero en la ruta principal) y consejos de estudio en Today.

### Ruta principal nueva
How to Study → Hardware & Software → Networks → Programming → Math for IT → Cybersecurity → Developer Tools → AI for Work. Web for Business pasa a electivo.

### Material diario
La tarea diaria también puede proponer **términos nuevos** para el diccionario (paquete `kind: "term"`), con la misma bandeja de aprobación.

## Fuera de alcance (por ahora)
Navegador integrado; modo examen; Python con Pyodide; ejercicios avanzados extra (el usuario los agregará después).

## Respuestas del usuario (2026-12-08) y decisiones
1. Entender un término = **explicarlo con sus propias palabras** y **reconocerlo en un texto**. → Cada término tiene "Explain it in your words" (técnica Feynman, se guarda) y "Read it in context" (un texto real donde aparece, con una pregunta).
2. Los términos salen de **una lista curada de informática** armada por Claude, de lo básico a lo avanzado (niveles 1-3).
3. **Toda la app en inglés.** → La ayuda en español queda apagada por defecto (se puede encender en Settings).
4-5. Matemáticas: **sobre todo álgebra** (también trigonometría), para el colegio y para entender informática.
6. En el colegio usan **Python**. → El diccionario incluye la categoría **Python**: print, input, variables, tipos, if, for, while, def, return, listas, diccionarios, etc., con código y su salida, y ejercicios de "¿qué imprime?".
7. Las palabras de inglés vienen de lo que busca cuando no sabe algo; **sí quiere ayuda para completarlas**. → "Look up" busca la palabra en un diccionario en línea gratuito (dictionaryapi.dev) y la IA opcional completa el resto.
8. Estudia **alrededor de 1 hora al día, leyendo**; **sin temporizador**. → Plan del día de 4 pasos pensado para ~1 hora.
9-10. Le motiva un poco de todo; no tiene quejas. Seguir mejorando sobre lo que hay.

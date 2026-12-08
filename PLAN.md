# StudyLab — Plan de mejora (actualizado 2026-12-06)

App personal de estudio para el año de informática del CTP, y para **inglés técnico avanzado**.
Solo la uso yo, en mi PC con Windows. Interfaz en inglés (para practicar), con español de apoyo.
Claude construye la app; yo la uso y digo qué mejorar.

## Decisiones
- **Tipo:** app de escritorio local con Tauri (igual que DIS), con instalador `INSTALAR.bat`.
- **Look:** tema oscuro "lab": negro azulado, acentos neón menta y celeste, Space Grotesk + JetBrains Mono.
- **IA:** opcional (Ollama sin internet o Claude en línea). La app funciona igual sin IA.
- **Datos:** en la PC, con respaldo automático diario (últimos 14) y exportar/importar en `.json`.

## Versiones
### ✅ v1 — Cuaderno de términos + tarjetas (hecho)
Término, materia, definición EN/ES, ejemplo, pronunciación, términos relacionados, IA que rellena,
repetición espaciada, exportar/importar.

### ✅ v2 — App de escritorio + nuevo look + inglés (hecho)
- App de escritorio Tauri con ícono propio y respaldos automáticos.
- Rediseño: barra lateral, racha de días, contador de tarjetas pendientes, colores por materia.
- **English**: agregar palabras rápido (palabra, tipo, significado, español, oración).
- **Use it**: escribir tus propias oraciones; la IA las corrige y te da una versión mejor.
- Tarjetas de inglés en 3 modos: qué significa / escribe la palabra / completa la oración.

### ✅ v3 — Learn: caminos tipo Duolingo (hecho, 2026-12-07)
Para aprender tecnología **para trabajar** (y de paso lo del colegio). Ideas tomadas de Duolingo, roadmap.sh,
Oppia, freeCodeCamp, WordPecker y Anki. Diseño: `docs/superpowers/specs/2026-12-07-learn-paths-design.md`.
- Mapa de caminos + sendero de lecciones que se desbloquean en orden.
- 7 tipos de ejercicio: explicación, opción, escribir, completar código, ordenar, emparejar y **Build it**
  (editor con vista previa en vivo o pruebas de JavaScript).
- Si fallas, se explica el porqué y la pregunta vuelve al final. XP, meta diaria, gráfico semanal y racha.
- Los términos de cada lección pasan solos al cuaderno y a las tarjetas. Etiqueta **CTP** si coincide con el colegio.
- Primer camino: **Web for Business** (6 unidades, 18 lecciones): de cómo funciona la web a publicar y vender un catálogo.
- El progreso entra en los respaldos.

### ✅ v3.1 — Bandeja diaria y Brain 3D (hecho, 2026-12-07)
- Claude prepara cada día una lección y 3 propuestas (skill `studylab-lesson`); se aprueban en la app.
- **Brain**: grafo 3D de lo estudiado (tipo Obsidian) + `brain.md` para que Claude se ubique.

### Mapa oficial de caminos (aprobado 2026-12-07)
Une el plan original (materias del 2026-12-06) con los caminos nuevos. Los que no están listos se ven como "coming soon".
1. Web for Business (listo) · 2. Programming · 3. Hardware & Software · 4. Networks · 5. Cybersecurity ·
6. Developer Tools · 7. Math for IT · 8. AI for Work · 9. Automation · 10. Economy & Business · 11. Tech English.
Orden sugerido: Hardware & Software y Networks, luego Cybersecurity, luego Automation y AI for Work; Tech English en paralelo.
Los módulos del plan original (Python, binario/hexadecimal, terminal, exámenes) van como ejercicios dentro de los caminos.

### [hecho] v3.3 a 3.5 — Cuatro rondas de crítica externa (2026-12-07)
Críticas de ChatGPT y Perplexity en `docs/critica-*.md`. Resultado final: 8,5/10.
- 48 lecciones en los 11 caminos; ruta principal (Web → Programming → Developer Tools → AI) y electivos.
- Navegación de 5 secciones: Today, Learn, Practice, Knowledge, Settings.
- Diagnóstico inicial, plan del día de 3 pasos, calendario de hábito, meta visible.
- Niveles con criterios (Mastered exige el proyecto), proyecto final con "cómo venderlo", portafolio con reflexión.
- Pistas cuando el código falla, logo nuevo, íconos Lucide, Brain 2D/3D.

### [hecho] v4.0 — Diccionario, matemáticas y aprender a estudiar (2026-12-08)
Plan: `docs/superpowers/specs/2026-12-08-studylab-4-design.md` (con las 10 respuestas del usuario).
- Tech Dictionary con 80 términos (conceptos, herramientas, Python, trabajo) y modelo Frayer + Feynman.
- My words: diccionario personal de inglés A–Z con búsqueda en línea gratuita.
- Math: 19 temas con generador de problemas y ejemplos resueltos que se retiran.
- Camino How to Study primero; app toda en inglés (ayuda en español opcional); plan del día de ~1 hora.

### [hecho] v4.1 a 4.3 (2026-12-08)
- 4.1: código e ideas de proyectos abiertos (`docs/investigacion-repos-abiertos-2026-12-08.md`): FSRS, tarjetas difíciles, pistas y errores típicos.
- 4.2: crítica ronda 2 (Perplexity): "What does it print?", rúbrica Feynman, puntos débiles, plan de 20/40/60 min, reflexión "Use it".
- 4.3: crítica ronda 3 (ChatGPT, 9,3/10): **Python Lab** con Python real (Pyodide) y **Weekly check** sin pistas.

### Próxima versión (recomendado por las críticas)
- Modo empleo: cada proyecto como entregable verificable (brief, presupuesto, sitio, código con pruebas) y página de portafolio con capturas.
- Tarjetas de aplicación (casos de negocio) además de las de definición.
- Mapa de dependencias entre temas en Brain.

### Siguiente: navegador con filtro de herramientas
- Pestaña de navegación (motor de Edge/Chromium) que reúna y filtre top skills, plugins y herramientas.

### Más adelante: más caminos + lecciones con IA
- Botón **"Quiero aprender sobre…"**: la IA (Ollama o Claude) arma una lección con los mismos ejercicios.
- Caminos nuevos (ya aparecen como "coming soon"): **Automation**, **AI for Work**, **Networks**,
  **Hardware & PCs**, **Tech English**.
- "Test out": examen para saltarse una unidad que ya sabes.
- (La antigua v3 de inglés quedó descartada.)

### v4 — Notas de clase
Apuntes en Markdown con bloques de código, imágenes, búsqueda y enlaces a términos (`[[API]]`).

### v5 — Progreso
Panel con calendario de repasos (tipo GitHub), progreso por materia, palabras aprendidas por semana
y la tarjeta más difícil.

### v6 — Práctica
Editor de Python en la app (Pyodide) con ejercicios que se corrigen solos, prácticas de binario y hexadecimal,
y un simulador de la terminal (CMD/Linux).

### v7 — Exámenes
Quizzes por materia, modo "Prueba nacional" con tiempo y tutor de IA para preguntar dudas.

## Cómo seguir
Abre esta carpeta en Claude Code y pide, por ejemplo: "Lee PLAN.md y hagamos la v3 (más inglés)".
Después de cada cambio, ejecuta **INSTALAR.bat** para actualizar la app.

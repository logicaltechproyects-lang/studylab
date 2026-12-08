# Investigación: qué podemos aprender del código de apps de estudio abiertas

Fecha: 2026-12-08. Se revisaron repositorios públicos (código, documentación y licencias) para decidir qué
adoptar en StudyLab. Regla: tomar **ideas** de cualquiera, y **código** solo con licencias permisivas (MIT, ISC).

| Proyecto | Licencia | Qué tiene de valioso | Qué adoptamos en 4.1 | Ideas para después |
|---|---|---|---|---|
| **ts-fsrs** (open-spaced-repetition) | MIT | Algoritmo FSRS: modela estabilidad y dificultad de cada recuerdo; menos repasos para la misma memoria. Anki lo usa. | **Código:** reemplazó al SM-2. Las tarjetas viejas se convierten solas. | Optimizar los parámetros con tu historial de repasos (FSRS Optimizer). |
| **Anki** | AGPL (solo ideas) | *Leeches*: tarjetas que olvidas muchas veces; tarjetas *cloze* (completar el hueco); mazos y estadísticas. | **Idea:** aviso de tarjeta difícil (4+ olvidos) con sugerencia de explicarla con tus palabras. Las tarjetas de completar ahora sirven para todos los términos, no solo inglés. | Estadísticas de retención real por materia; suspender tarjetas. |
| **Perseus** (Khan Academy) | MIT | Ejercicios con pistas paso a paso, puntaje y niveles de dominio por habilidad. | **Idea:** botón *Hint* en la práctica de matemáticas (muestra el primer paso; ese problema no da XP). | Gráficas interactivas para funciones y pendiente. |
| **Oppia** | Apache 2.0 | Respuestas incorrectas comunes ligadas a una explicación específica (*misconceptions*). | **Idea:** "Common mistake" en matemáticas: detecta errores típicos (no voltear la desigualdad, signo, leer binario al revés, dividir x entre y, multiplicar exponentes, cociente en vez de residuo). | Más errores típicos por tema, a partir de tus fallos reales. |
| **freeCodeCamp** | BSD-3 | Retos de código que se corrigen con pruebas automáticas. | Ya estaba (Build it con pruebas). | Retos de Python cuando agreguemos Python en la app (Pyodide). |
| **tldr-pages** | CC BY 4.0 (contenido) | Hojas de comandos con ejemplos prácticos. | — | Categoría **Commands** en el diccionario (cd, ipconfig, ping, git status), con atribución. |
| **roadmap.sh** | Contenido con licencia propia | Mapas de qué aprender y en qué orden. | Ya inspiró la ruta principal. | Mapa de prerrequisitos entre términos en el Brain. |
| **Obsidian / Logseq** | Obsidian cerrado / Logseq AGPL (ideas) | Enlaces entre notas y backlinks. | Ya estaba (términos relacionados, backlinks, Brain). | Notas de clase en Markdown con enlaces [[término]]. |

## Qué cambió en el código
- `src/vendor/ts-fsrs.js` (MIT) y `src/js/srs.js` con FSRS.
- `src/js/math.js`: `mis` en los generadores y `diagnose()`.
- `src/js/math-view.js`: pista y "Common mistake".
- `src/js/app.js` + `english.js`: aviso de tarjeta difícil, modos recordar/completar para todos los términos y el término oculto en su propia definición.

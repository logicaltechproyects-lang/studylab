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

### v3 — Más inglés (siguiente)
- **Listening:** la app dice una oración y tú la escribes (dictado).
- **Collocations y phrasal verbs:** guardar con qué palabras va cada una ("make a decision", no "do a decision").
- **Lectura técnica:** pegar un texto (documentación, artículo) y tocar palabras para agregarlas al cuaderno.
- Mazos iniciales opcionales: 100 palabras de informática en inglés y verbos irregulares.
- Nivel por palabra (B1, B2, C1) y filtro por nivel.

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

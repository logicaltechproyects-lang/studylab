# StudyLab v3 — "Learn": caminos de aprendizaje tipo Duolingo

Fecha: 2026-12-07 · Aprobado por el usuario en el chat ("me parece bien… confío en ti").

## Intención (el porqué)
Aprender tecnologías nuevas **para trabajar** (LogicalTech: webs, catálogos, automatización, IA).
Lo del colegio (CTP) se aprende como parte de algo más grande; no se sigue el programa del colegio.
StudyLab deja de ser solo un cuaderno: ahora **guía qué aprender y en qué orden**.

## Metas
- Un **mapa de caminos** (como roadmap.sh) y, dentro de cada camino, un **sendero de lecciones**
  que se desbloquean en orden (como Duolingo).
- Lecciones cortas (3–6 min) donde **se pregunta mientras se aprende** (como Oppia), con varios
  tipos de ejercicio: explicación, opción múltiple, escribir la respuesta, completar código,
  ordenar, emparejar y **"Build it"** (editor con vista previa en vivo, como freeCodeCamp).
- Errores: se explica por qué y la pregunta **vuelve al final** de la lección (Duolingo).
- **XP**, meta diaria de XP, gráfico de la semana y la racha cuenta lecciones **o** repasos.
- Al terminar una lección, sus **términos clave pasan al cuaderno** y a las tarjetas de repaso (Anki/FSRS, WordPecker).
- Lecciones que coinciden con el colegio llevan la etiqueta **CTP**.
- Primer camino completo: **Web for Business** (de "cómo funciona la web" a "publicar y vender un catálogo").

## No-metas (por ahora)
- Lecciones generadas por IA ("Quiero aprender sobre…"): fase siguiente (opción C acordada).
- Otros caminos (Automatización, IA, Redes, Hardware, Inglés técnico): aparecen como "coming soon".
- Ligas, gemas, vidas/corazones: castigan y no ayudan a un estudiante solo.

## Anti-metas
- Contenido inventado o incorrecto. Las lecciones están escritas y revisadas a mano.
- Perder progreso: el progreso entra en el respaldo automático y en Export/Import.

## Enfoques considerados
- **A) Lecciones escritas dentro de la app** — confiables y sin internet. ✅ Elegido como base.
- **B) Lecciones generadas por IA** — infinitas, pero calidad variable y costo. Descartado como base.
- **C) Mezcla A + botón de IA** — elegido como meta; se hace en dos fases (A primero).

## Diseño técnico
- `src/js/paths/web.js`: datos del camino (unidades → lecciones → pasos + términos).
- `src/js/paths/index.js`: lista de caminos (el disponible y los "coming soon").
- `src/js/learn.js`: lógica sin pantalla (progreso, desbloqueo, XP, revisión de respuestas). Se prueba con Node.
- `src/js/learn-view.js`: pantallas (mapa de caminos, sendero, reproductor de lección, resultados).
- `src/js/ui.js`: ayudantes compartidos (esc, toast, speak, uid) que antes vivían en `app.js`.
- Progreso en `localStorage` (`studylab.learn`), incluido en los respaldos.
- Interfaz en inglés sencillo con una línea de apoyo en español (ES) en cada explicación.

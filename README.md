# StudyLab >_

Tu cuaderno de estudio personal: términos de informática, matemática, economía e **inglés técnico avanzado**,
convertidos en tarjetas de repaso que vuelven justo antes de que se te olviden.
App de escritorio local (Tauri), igual que DIS. Sin cuentas y sin internet; la IA es opcional.

## Instalar o actualizar (Windows)
1. Doble clic en **INSTALAR.bat**.
2. Prueba la app, la compila (la primera vez tarda unos minutos) y la instala sola.
3. Ábrela desde el Escritorio o el menú Inicio como **StudyLab**. Si alguna prueba falla, no se instala.

Cada vez que Claude agregue algo nuevo, vuelve a ejecutar **INSTALAR.bat**. Tus datos no se borran.

## Pasar tus términos de la versión de navegador
1. Abre la versión vieja (StudyLab.bat del Escritorio → `http://localhost:5173`).
2. Settings → **Export backup**: se descarga un archivo `.json`.
3. Abre la app nueva → Settings → **Import backup** y elige ese archivo.

## Cómo está organizada (6 secciones)
StudyLab es para **aprender a estudiar y aprender informática todo lo posible**, con álgebra e inglés.

| Sección | Qué hay | Tecla |
|---|---|---|
| **Today** | Tu plan del día (~1 hora): 3 términos, 1 lección, práctica de matemáticas y repaso | `H` |
| **Dictionary** | **Tech terms**: 80+ términos de informática, herramientas y Python explicados a fondo · **My words**: tu diccionario de inglés A–Z | `D` |
| **Learn** | **Paths**: 12 caminos (empieza por How to Study) · **Math**: álgebra y matemática para informática con práctica ilimitada · **Python Lab**: 16 retos con Python real | `L` / `M` |
| **Practice** | Repasar tarjetas (FSRS), practicar palabras en inglés y el **Weekly check** (12 preguntas mezcladas sin pistas) | `R` |
| **Knowledge** | Cuaderno, Brain (mapa 3D/2D) y Portafolio | `K` |
| **Settings** | IA, ayuda en español (apagada por defecto), respaldos y atajos | |

## Tech Dictionary
Cada término tiene: qué es, una comparación, un ejemplo real, cómo se usa (en Python: código y su salida),
con qué no confundirlo, términos relacionados, **Read it in context** (reconocerlo en un texto) y
**Explain it in your own words** (técnica Feynman). Etapas: New → Learned → Explained → Understood.
"Learn it" lo pasa a tus tarjetas y a tu Brain.

## Python Lab
Python de verdad dentro de la app, sin internet (Pyodide). 16 retos en 4 niveles: completar código,
corregir errores, escribir funciones y mini proyectos (reporte de notas, inventario, juego de preguntas).
Cada reto se corrige con pruebas; si el código falla, explica el tipo de error.

## Math
19 temas: álgebra (operaciones, términos semejantes, ecuaciones, desigualdades, funciones, pendiente,
exponentes, sistemas, cuadráticas), matemática para informática (binario, hexadecimal, bits, lógica booleana,
módulo) y trigonometría/estadística. En cada tema: la idea → ejemplo resuelto paso a paso → completas el
último paso → 10 problemas nuevos con la solución explicada. "Mixed practice" mezcla temas.

## Learn: aprender paso a paso (tecla `L`)
Como Duolingo, pero de tecnología para trabajar. Eliges un **camino** (por ahora **Web for Business**)
y sigues las lecciones en orden. Cada lección dura de 3 a 6 minutos:
- Te explica algo corto y te pregunta mientras aprendes (opción múltiple, escribir, completar código,
  ordenar, emparejar y **Build it**, donde escribes código de verdad y ves el resultado en vivo).
- Si fallas, te dice por qué y la pregunta vuelve al final.
- Ganas **XP**. Elige tu meta diaria (10–50 XP). La racha cuenta si hiciste una lección **o** repasaste tarjetas.
- Al terminar, las palabras clave de la lección pasan a tu cuaderno como tarjetas de repaso.
- La etiqueta **CTP** marca los temas que también ves en el colegio.

## Brain: lo que sabes, en 3D (tecla `B`)
Un mapa 3D de todo lo que ya estudiaste, conectado como en Obsidian: caminos, unidades, lecciones
terminadas y los términos de tu cuaderno. Los términos brillan más cuanto mejor los sabes.
Arrastra para girar, usa la rueda para acercarte y haz clic en un tema para ver sus conexiones.
La app también guarda un resumen en `contentrain.md` para que Claude sepa qué sabes sin leer todo.

### Material nuevo cada día (con tu aprobación)
Todos los días a las 5:00 p. m. Claude prepara una lección nueva y tres propuestas (skill `studylab-lesson`,
tarea programada "StudyLab: material diario"). Nada entra solo: en **Learn → New from Claude** puedes
**probar** la lección, **aprobarla** o **rechazarla** con un motivo, y responder Sí o No a cada propuesta.
Claude lee tus decisiones al día siguiente. Los archivos están en `C:\Users\logic\Documents\2-Apps\StudyLab-datos\content`.
Para revisar un archivo a mano: `node scripts/validate-pack.mjs <archivo.json>`.

## Inglés: cómo usarlo
- **English** (tecla `E`): escribe la palabra, su significado, el español y **una oración que la use**.
- En cada palabra, la sección **Use it** te deja escribir tus propias oraciones. Si la IA está encendida, te las corrige.
- Al repasar, las palabras en inglés te preguntan de 3 formas: **qué significa**, **escribe la palabra**
  y **completa la oración**. Se acepta un error de dedo en palabras largas.

## Atajos
| Tecla | Acción |
|---|---|
| `H` | Today (inicio) |
| `L` | Learn / siguiente lección |
| `B` | Brain (cerebro 3D) |
| `E` | English |
| `N` | nuevo término |
| `R` | repasar tarjetas |
| `/` | buscar en el cuaderno |
| `Space` | mostrar respuesta |
| `Enter` | revisar lo que escribiste / aceptar la nota sugerida |
| `1` `2` `3` `4` | Again / Hard / Good / Easy (en lecciones: elegir opción) |
| `Esc` | salir de una lección |
| `Ctrl+Enter` | guardar |

## Tus datos
- Todo tu progreso (lecciones, XP, prácticas, Python Lab, tarjetas y palabras) se guarda solo en
  `C:\Users\logic\Documents\2-Apps\StudyLab-datos\progress.json`, un momento después de cada cambio y otra vez al cerrar.
  Actualizar o reinstalar la app no lo toca.
- Solo se abre una StudyLab a la vez; si la abres otra vez, se muestra la ventana que ya estaba abierta.
- **Respaldo automático:** cada día que abres la app se guarda una copia en
  `C:\Users\logic\Documents\2-Apps\StudyLab-datos\backups` (se conservan las últimas 14).
- **Copia extra:** Settings → Export backup (por ejemplo, a Google Drive o una USB).

## IA (opcional)
Settings → elige:
- **Ollama** (gratis y sin internet): instálalo desde ollama.com, ejecuta `ollama pull llama3.2` y déjalo abierto.
- **Claude** (en línea, cuesta un poco): pega una API key de console.anthropic.com. Pídele a tu mamá, papá o tutor
  que te ayude con el pago de la cuenta. Nunca compartas la app con tu key adentro.

## Para programadores
| Carpeta / archivo | Qué hace |
|---|---|
| `src/index.html` | esqueleto de la página |
| `src/css/style.css` | el tema oscuro "lab" |
| `src/js/app.js` | pantallas, botones y atajos |
| `src/js/learn.js` | reglas de Learn: progreso, desbloqueo, XP, revisar respuestas |
| `src/js/learn-view.js` | pantallas de Learn: caminos, sendero, lección, resultados |
| `src/js/paths/` | el contenido de los caminos (una lección = una lista de pasos) |
| `src/js/content.js` | bandeja de material nuevo: aprobar, rechazar, propuestas |
| `scripts/validate-pack.mjs` | revisa una lección nueva antes de ponerla en la bandeja |
| `src/js/brain.js` | arma el cerebro (nodos y conexiones) y el resumen brain.md |
| `src/js/brain-view.js` | la pantalla Brain en 3D |
| `src/vendor/` | librería 3d-force-graph 1.80.2 (MIT), incluida para funcionar sin internet |
| `src/js/ui.js` | ayudantes compartidos (escapar texto, avisos, voz) |
| `src/js/english.js` | modos de inglés: completar oraciones, revisar respuestas |
| `src/js/db.js` | guarda los términos (IndexedDB) |
| `src/js/srs.js` | decide cuándo vuelve cada tarjeta (repetición espaciada) |
| `src/js/ai.js` | habla con Ollama o Claude |
| `src/js/backup.js` | respaldos automáticos y exportar |
| `src-tauri/` | la "carcasa" de escritorio (Rust + Tauri) |
| `tests/` | pruebas: `npm test` corre todas, incluida `e2e.mjs`, que usa la app completa en Chrome |
| `scripts/accesos.ps1` | rehace los accesos del Escritorio y del menú Inicio |

Probar sin compilar: `npm run web` y abre `http://localhost:5173`.
Plan de mejoras: ver `PLAN.md`.

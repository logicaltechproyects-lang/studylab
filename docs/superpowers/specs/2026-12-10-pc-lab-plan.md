# PC Lab — plan (2026-12-10)

Nueva sección para armar y desarmar una computadora en 3D realista, tocar cada pieza y aprender qué es.
Estado: **plan, sin cambios en la app todavía.**

## 1. Lo que pidió el usuario

- Armar y desarmar una computadora en 3D: pieza por pieza o toda de una vez (vista explotada).
- Al tocar una pieza, explicar qué es (inglés sencillo + una línea en español).
- Modelos 3D **realistas y descargados** (opción B), bonitos de verdad.
- Preferencia: su propia computadora; si no sale bien, otra computadora completa que se entienda.
- Ubicación: una pestaña nueva en la barra de **Knowledge**, junto a Brain (Notebook · Brain · **PC Lab** · Portfolio · New term).
- Modo práctica aparte, dentro del camino **Hardware & Software**.

## 2. La computadora del usuario (leída con Windows, solo lectura)

| Pieza | Dato real |
|---|---|
| Modelo | HP EliteBook 840 G5 (portátil, 14") |
| Procesador | Intel Core i5-8250U (4 núcleos, 8 hilos, 1.6 GHz) |
| RAM | 12 GB DDR4-2400 SO-DIMM: 8 GB Kingston + 4 GB Samsung (dos ranuras) |
| Almacenamiento | SSD M.2 480 GB (SATA) |
| Gráficos | Intel UHD Graphics 620 (integrados en el procesador) |
| Red | Intel Ethernet I219-V, Intel Wi-Fi Dual Band AC 8265, Bluetooth |
| Placa madre | HP 83B2 |

HP publica la **Maintenance and Service Guide** de este modelo con el orden real de desarme
(tapa inferior → cable de batería → batería → SSD → RAM → ventilador → teclado → placa madre…).
Fuentes: guía de HP en kaas.hpcloud.hp.com y copia en iFixit.

## 3. Investigación: modelos 3D

**Conclusión: no existe un modelo gratuito y realista de una portátil con sus piezas internas.**
Las portátiles gratuitas de Sketchfab son solo la carcasa por fuera. En cambio, las piezas de
computadora de escritorio sí tienen modelos muy realistas con licencia libre (CC BY: se pueden usar
gratis dando crédito al autor).

| Modelo | Qué tiene | Licencia | Tamaño | Calidad |
|---|---|---|---|---|
| **Dream Computer Setup** (Daniel Cardona) — sketchfab.com/3d-models/82f78bbaf2d34f01af854a52151dbf49 | PC completa: case de vidrio, placa madre, CPU, RAM, tarjeta de video RTX, fuente, refrigeración líquida, ventiladores | CC BY | 23 MB (GLB), 212k caras | Muy alta, 724 likes |
| MotherBoard + Components (mismo autor) — .../3bc94057328243d4b341a55f59160f8a | Placa madre ASUS Z370, CPU i7, RAM, SSD M.2 por separado | CC BY | 16 MB | Muy alta, 389 likes |
| GeForce RTX 3080 — .../8b947ee1bf7a4e3d8ffa1c24893ac160 | Tarjeta de video | CC BY | 12 MB | Alta |
| Storage (SSD, HDD, M.2) — .../bdd5fd67a7674359ab8648204b5c0575 | Discos | CC BY | 7 MB | Alta |
| Laptop cooling fan (de una HP) — .../0796a914f76944f8bb443dce83dc0c8a | Ventilador de portátil | CC BY | 24 MB | Muy alta |
| Laptop Dell Latitude 5400 — .../c3dfc53a600e427c9db9be83aec9860d | Portátil de negocios parecida a la del usuario, **solo por fuera** | CC BY | 5 MB | Alta |

Notas:
- Sketchfab solo deja descargar con una cuenta (gratis). El usuario descarga los archivos `.glb`, o
  inicia sesión en el navegador de la app para que Claude los descargue. Claude no escribe contraseñas.
- CC BY obliga a mostrar el crédito de cada autor: habrá una pantalla "Credits" dentro de PC Lab.
- Alternativa de pago (CGTrader/TurboSquid, portátiles con interior): descartada por ahora (cuesta dinero).

## 4. Investigación: código reutilizable

- **three.js** (MIT): `GLTFLoader` para cargar los modelos, `OrbitControls` para girar y acercar,
  `RoomEnvironment` para luces realistas, `OutlinePass` o cambio de color para resaltar la pieza.
  Se guarda en `src/vendor/` para que funcione sin internet (igual que 3d-force-graph).
- **Vista explotada**: técnica estándar (foro de three.js, proyecto `gorhorvat/product-configurator-3d`):
  cada pieza se mueve desde el centro del modelo hacia afuera, con un deslizador de 0 a 100 %.
  Se escribe a mano (pocas líneas), sin copiar código con licencias raras.
- `MidhunSureshR/ModelExplosion` se descarta: explota en partículas (no sirve para piezas) y su
  licencia no permite redistribuirlo tal cual.
- `gltf-transform` (MIT, solo en desarrollo) para comprimir los modelos (23 MB → ~5–8 MB).

## 5. Decisión propuesta

**Opción híbrida:** el 3D usa la **PC de escritorio realista** (Dream Computer Setup), porque es lo
único que se ve bonito y completo por dentro. La computadora del usuario aparece en cada pieza:

> **RAM** — Your laptop: 12 GB DDR4-2400 SO-DIMM (8 GB Kingston + 4 GB Samsung).
> Desktop RAM (DIMM) is longer; laptop RAM (SO-DIMM) is short and lies flat.

Además, una tarjeta "Your laptop: HP EliteBook 840 G5" con sus piezas reales y el orden oficial de
desarme de HP, en texto con pasos (y la carcasa de la Dell 5400 como imagen 3D de referencia, opcional).

## 6. Qué tendrá PC Lab

1. **Pestaña nueva** en Knowledge: `#/pclab`, ícono de chip, junto a Brain.
2. **Visor 3D**: girar, acercar, luces realistas, fondo que respeta el tema Day/Night.
3. **Tocar una pieza** → se ilumina y se abre un panel:
   - nombre, qué es, para qué sirve y cómo se conecta (inglés B1–B2) + una línea en español;
   - "Your laptop": el dato real de la HP;
   - botón al término del Tech Dictionary (RAM, CPU, SSD, GPU, PSU, motherboard…).
4. **Modos**
   - **Explore**: todo armado; tocas piezas.
   - **Disassemble step by step**: botón "Next part" saca una pieza en el orden real (vidrio lateral →
     tarjeta de video → RAM → refrigeración → CPU → SSD → fuente → placa madre), con animación.
   - **Exploded view**: deslizador que separa todas las piezas a la vez.
   - **Assemble**: lo inverso; también puedes tocar una pieza suelta para volver a ponerla.
5. **Credits**: autores y licencias CC BY.

## 7. Modo práctica (aparte, en Hardware & Software)

Una lección nueva en la unidad de partes (camino `hw`) con dos ejercicios 3D:
- **"Find the part"**: la app pide "Click the RAM" y tú la tocas en el modelo.
- **"Build it in order"**: armar la PC en el orden correcto; si pones la tarjeta de video antes que la
  placa madre, explica por qué está mal (campo `why`, como el resto de la app).
Da XP y cuenta como lección terminada (aparece en Brain). Se implementa como un tipo de paso nuevo
(`pc3d`) que reutiliza el visor de PC Lab.

## 8. Fases

| Fase | Qué | Resultado |
|---|---|---|
| 0 | El usuario crea cuenta gratis en Sketchfab y descarga el GLB (o inicia sesión en el navegador de la app) | Archivo del modelo |
| 1 | Revisar que el modelo traiga piezas separadas y con nombre; si vienen pegadas, separarlas (Blender) | Lista de piezas |
| 2 | Comprimir el modelo y guardar three.js + loaders en `src/vendor` | Carga rápida y sin internet |
| 3 | Visor PC Lab: pestaña, 3D, luces, tocar pieza, panel con textos | Explorar funciona |
| 4 | Desarmar paso a paso, vista explotada y armar | Los 4 modos |
| 5 | Textos de cada pieza + datos de la HP + enlaces al diccionario + Credits | Contenido completo |
| 6 | Modo práctica en Hardware & Software (tipo de paso `pc3d`) | Lección con XP |
| 7 | Pruebas: unidad (orden, textos) y e2e (pestaña, canvas, tocar pieza, deslizador, sin errores JS); probar en la app de escritorio | Todo verde |

## 9. Riesgos

- **Piezas pegadas en el modelo** (fase 1): si el GLB viene como una sola malla, hay que separarlo a mano;
  es lo que más tiempo puede costar.
- **Peso**: 23 MB sin comprimir; con compresión debería bajar a menos de 8 MB.
- **Rendimiento** en la HP (gráficos integrados UHD 620): limitar luces y sombras, y probar en esa máquina.
- **Licencias**: solo modelos CC BY o CC0, con créditos visibles.

# portfolio-nicopal

Portfolio de Nicolás Palermo: 20 proyectos (16 privados) contados por dentro, con miniaturas interactivas dibujadas por código.

- **Sitio:** https://portfolio-nicopal.web.app
- **Repo:** https://github.com/nicoopal/portfolio-nicopal
- Sin framework ni build: `public/` es HTML, CSS y JavaScript estáticos.
- Bilingüe (ES / EN). La versión principal (estilo planilla) arranca en inglés y se cambia con el botón de la barra superior.
- La versión anterior (tarjetas sobre fondo oscuro) sigue en `/v1/`. La dirección vieja `/excel` redirige a la raíz.

## La casa (`/interactivo`)

Una versión del portfolio que se recorre: una casa en 3D donde cada objeto es un proyecto y cada cuarto está dibujado con otra técnica. Motor WebGL 2 propio, sin librerías ni archivos de modelos. Vive en `public/interactivo/` y reusa `projects.js`, `demos.js` y las pieles `s-*`, así que un cambio de texto ahí se ve en las dos versiones.

| Archivo | Qué tiene |
|---|---|
| `js/mate.js` | Matrices y el modelador (cajas, cilindros, bordes blandos) |
| `js/motor.js` | Sombras, geometría, oclusión y el shader `DIB_FS`, con una técnica por cuarto |
| `js/pintura.js` | Texturas pintadas con canvas; las "vivas" se repintan en marcha |
| `js/casa.js` | Terreno, muros, muebles, choques, puntos de interés (`punto({...})`) y caminos |
| `js/personita.js` | El personaje y el gato |
| `js/app.js` | Cámara, controles, fichas, idioma y el lazo principal |
| `js/bolsillo.js` | Monedas, pesca y su colección (`PESCA`: nombre, comentario, rareza y dibujo). Se guarda en `localStorage` |
| `js/records.js` | Récords del arcade y filtro de iniciales. Con `NUBE = true` se comparten por Firestore; las reglas están en `firestore.rules` |
| `js/arcade.js` | "Cierre de mes", el juego de la sala de ocio. Se carga recién al abrirlo |
| `js/textos.js`, `js/sonido.js` | Fichas que no son proyectos y sonido sintetizado |

Easter eggs (en `app.js`, bajo "Sorpresas"): tres saltos seguidos con espacio dan una vuelta en el aire; el código Konami (↑↑↓↓←→←→ B A Enter) intercambia los estilos de los cuartos; cinco caricias seguidas agrandan al gato; hay un arco de fútbol en el jardín; si nadie toca nada, la personita saluda. El libro rojo de la biblioteca abre la sala de máquinas, que muestra las capas del motor en vivo (`uModo` en `motor.js`).

Para sumar un proyecto: modelar su objeto en `casa.js` y agregar un `punto` con el mismo id que en `projects.js`. `/interactivo#<id>` abre directo esa ficha. La casa tiene 21 proyectos: los 20 de la portada más Examen de conciencia (`examen`), que vive solo en la capilla.

## Qué muestra

Cuatro capítulos, más una tarjeta breve con tres proyectos extra.

| Capítulo | Proyectos |
|---|---|
| El origen | Pals Toolkit, el primer proyecto hecho con IA |
| En el trabajo | Separador por región, Conciliador de prepagos, Control de lotes de pago, Comparador de costos año a año, Asignador de guías, Tablero de salidas |
| Productos | Invisipal, Handpal, Burmidoro, Pals Vault, Pals Downloader, Portal de un equipo legislativo, Bitácora de trabajo |
| De madrugada | Zappinglate, Libro para colorear, Estudio de moda, Pals Music, murmur, Portal retro para amigos |
| Y también | Comparador de precios del hogar, Calendario de prepagos, Libro de memorias familiar |

Solo Invisipal, Handpal, Burmidoro y Pals Downloader son públicos y llevan link al código. Pals Toolkit tiene el código privado, pero lleva link a la app en vivo.

## Criterios de contenido

- Los proyectos privados se describen sin nombre de empresa, sistemas, cuentas, proveedores ni personas.
- Todas las demos usan datos inventados y se dibujan en la página; no se conectan a ningún proyecto real.
- Los números (versiones, tests, líneas, reglas) salen del código de cada repo. Si un repo cambia, hay que actualizarlos a mano en `public/js/projects.js`.

## Estructura

| Archivo | Qué tiene |
|---|---|
| `public/index.html` | Versión principal, estilo planilla: hero, "Cómo trabajo", habilidades, contacto y la config de Analytics |
| `public/excel/excel.js`, `public/excel/excel.css` | Render y estilos de la versión planilla |
| `public/v1/index.html` | Versión anterior (usa `public/js/main.js`) |
| `public/js/projects.js` | Capítulos y textos de cada proyecto, como pares `[español, inglés]` |
| `public/js/demos.js` | Las miniaturas interactivas, una función por proyecto |
| `public/js/main.js` | Render de los paneles, cambio de idioma, animaciones de entrada |
| `public/js/strokefont.js` | Glifos de trazo único para la escritura a mano |
| `public/css/styles.css` | Estilos base y la "piel" de cada proyecto (clases `s-*`) |

## Cómo editar

- **Cambiar un texto de un proyecto:** editar su entrada en `public/js/projects.js`. Cada texto tiene las dos versiones.
- **Cambiar un texto fijo** (hero, "Cómo trabajo", contacto): editar `public/index.html`. El español va como contenido y el inglés en el atributo `data-en`.
- **Agregar un proyecto:** sumar su entrada en `PROJECTS`, ubicar su id en `rows` del capítulo, y definir su piel `s-<id>` en el CSS. La demo es opcional: una función `DEMOS.<id>` en `demos.js`.
- **Contacto:** los tres botones (email, LinkedIn, GitHub) están en la sección `#contacto` de `index.html`.

## Imagen para compartir

`public/og.png` (1200×630) es la vista previa que muestran LinkedIn, WhatsApp y X al pegar el link. Se genera desde `tools/og.html`: si cambian el titular o la cantidad de proyectos, editar ese archivo y volver a renderizar con Chrome:

```bash
"C:/Program Files/Google/Chrome/Application/chrome.exe" --headless=new --hide-scrollbars --virtual-time-budget=6000 --window-size=1200,630 --screenshot=public/og.png "file:///C:/apps/Portfolio/tools/og.html"
```

LinkedIn guarda la vista previa en caché: después de publicar, se refresca desde su Post Inspector.

## Ver en local

```bash
npx serve public
```

## Publicar

El Firebase CLI de esta máquina tiene otro proyecto (`regis-book`) como activo para toda la carpeta `C:\apps`, y el `.firebaserc` de este repo no alcanza para cambiarlo. Pasar siempre el proyecto explícito:

```bash
firebase deploy --only hosting --project portfolio-nicopal
```

Antes de pushear, confirmar que el remoto sea este repo:

```bash
git remote -v
```

Los archivos JS y CSS se cachean una hora, así que un cambio puede tardar en verse; Ctrl+F5 lo fuerza.

## Créditos

Los trazos de escritura a mano derivan de EMS Tech (Sheldon B. Michaels / Windell H. Oskay, a partir de Architects Daughter de Kimberly Geswein), bajo SIL Open Font License. El texto de la licencia está en `public/js/OFL-strokefont.txt`.

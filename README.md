# football-prices

Precios diarios de cartas de fútbol americano (NFL) para la app de escáner de cartas (Diehards, `sportsCardScanner`),
a partir de las ventas de [TheCardAPI](https://www.thecardapi.com) (eBay, Fanatics Collect, Goldin...). Es el mismo
sistema que `baseball-prices` y `hockey-prices`, del que está copiado: solo cambian `SPORT` en `build.mjs`, el
parser y las listas de `data/`.

Una tarea de GitHub Actions (`.github/workflows/update-prices.yml`) ejecuta cada día `node build.mjs public` y
publica el resultado en la rama `gh-pages` (GitHub Pages): `https://alberttsg.github.io/football-prices/`. El
formato de los archivos está al principio de `build.mjs`. La app lo lee en Explore (`Components/Explore/catalogFeed.js`)
y para actualizar el precio de las cartas cada día.

## Archivos

- `build.mjs`: descarga las ventas, las agrupa por carta y genera el feed.
- `cardParser.js`: lee jugador, año, set, número, parallel, tirada y grado del título de una venta.
- `data/players.json`: los jugadores de la NFL desde 1974 (lista pública de nflverse) y, a mano, las leyendas de
  antes (`LEGENDS` en `players.mjs`). Se regenera con `node players.mjs` al empezar cada temporada y después del
  draft.
- `data/rules.json`: sets, parallels, equipos, alias de jugadores y palabras que descartan una venta. La app lo
  descarga del feed, así que los cambios llegan sin publicar una versión nueva.

## Configuración en GitHub

1. Secreto del repositorio `THECARDAPI_KEY` (Settings > Secrets and variables > Actions). Mejor una clave distinta
   de las de baseball y hockey, para que las filas diarias del plan sean solo para fútbol.
2. Variable del repositorio `LOOKBACK_DAYS`: días hacia atrás del plan de TheCardAPI (gratis: 3, Starter: 14).
3. Lanzar la tarea a mano la primera vez (Actions > Update prices > Run workflow).
4. Settings > Pages: rama `gh-pages`, carpeta `/` (después de la primera ejecución).

## Probar en local

```
THECARDAPI_KEY=... node build.mjs --estimate
THECARDAPI_KEY=... LOOKBACK_DAYS=1 node build.mjs public
```

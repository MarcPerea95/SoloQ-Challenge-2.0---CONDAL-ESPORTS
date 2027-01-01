# Condal Esports · SoloQ Challenge 3.8.0

Clasificación por edición e histórico global para GitHub Pages. HTML, CSS y módulos JavaScript nativos. Sin compilación, backend ni claves de Riot en el navegador.

- [Edición de portada](index.html) · [Challenge 1](index.html?sc=c1) · [Challenge 2](index.html?sc=c2) · [Challenge 3](index.html?sc=c3)
- [Histórico global](archive.html) · [Salón de la Fama](archive.html#fama) · [Trofeos y curiosidades](archive.html#trofeos)

## Actualizar desde 3.7.2

Extrae el ZIP en la raíz y respeta las subcarpetas. Borra manualmente `js/weekly-demo.js`. Sube los cambios y la eliminación en el mismo commit. El paquete contiene solo los archivos modificados o nuevos. No requiere migrar Sheets.

Para probar en Windows, ejecuta `py -m http.server 8000` en la carpeta del proyecto y abre http://localhost:8000/. Con Node disponible, ejecuta `node --test` desde esa misma carpeta.

## Auditoría y mapa de cambios 3.8.0

| Ruta | Responsabilidad o cambio |
|---|---|
| index.html, archive.html | Entradas y versiones de recursos. La portada evita mostrar una edición fija durante la carga. |
| dashboard.css, weekly.css | Limpieza de selectores antiguos del salón, navegación y simulación semanal. |
| js/weekly.js | Consulta semanal real y estados de espera. Se retiran simulación y control. |
| js/challenge.js, js/comparison.js (nuevo) | El controlador delega la comparativa compartida. Los refrescos pendientes esperan al cierre de la ficha. |
| js/navigation.js (nuevo), js/career.js, js/profile.js, js/share.js | Rutas y filtros compartidos para trayectoria, perfiles y enlaces. Mantener la edición antes de la almohadilla y los filtros después. |
| js/images.js (nuevo), js/ui.js, js/broadcast.js | Fuentes comunes de retratos para la interfaz y el PNG. La exportación sigue necesitando imágenes compatibles con canvas. |
| js/format.js | Reutilización de formateadores numéricos. |
| js/config.js, js/seasons.js | Regla configurable para participantes sin partidas, activa en SC2. |
| tests/weekly.test.js, tests/refactor.test.js (nuevo) | Huecos de puntuación, enlaces y recursos de respaldo. |
| README.md | Instalación, mantenimiento y validación. |

Se mantienen sin cambios assets/, data/ (incluido sc2-matchups.csv), package.json, challenge.css, stories.css y los demás módulos y pruebas. El historial anterior está disponible en Git. La lógica de agregación, los alias y las reglas de puntuación se mantienen. El movimiento intenso sigue sujeto a las preferencias de accesibilidad del sistema.

## Antes de iniciar el Challenge 3

1. En `js/config.js`, completa `sc3.initialRanks` por `playerId`. El nivel empieza en Hierro = 0 y aumenta según `tiers` en `js/score.js`. Las divisiones IV, III, II e I valen 0, 1, 2 y 3. Oro III con 45 LP se guarda como `{ level: 3, div: 1, lp: 45 }`.
2. Sustituye el valor vacío de `sc3.ranks` por la URL pública CSV de capturas, con el esquema de `data/RankSnapshots.csv`. Usa el `accountId` configurado, fecha ISO con zona u hora Unix en milisegundos, cola `RANKED_SOLO_5x5`, estado `confirmed`, liga en inglés y división romana. Solo cuenta la última captura confirmada por jugador. Al cerrar se exige `final=TRUE`.
3. Retira las filas provisionales de DATA, eventos, Rankings y del agregado de SC3 antes del inicio. La web ignora las semanas y los acumulados de SC3 antes del 7 de enero. Después del inicio debe poder confiar en el CSV publicado. El agregado no incluye la fecha de cada partida.
4. Verifica desde una ventana privada que las URL descargan CSV. En Sheets hay que publicar cada pestaña y mantener la republicación automática. Para datos públicos se recomienda usar `accountId`. Una huella de cuenta local no protege los identificadores que la hoja original haga públicos.

La puntuación de SC3 es `LP actuales − (LP iniciales − 400)`. El ejemplo anterior parte de 1345 LP y tiene una base de 945. En Hierro IV con 0 LP comienza con −945 puntos. La salida en Hierro solo se utiliza sin partidas, con referencia inicial y lectura válida. Si falta un rango necesario, se muestra un guion. SC2 usa la diferencia directa entre el cierre y el inicio. SC1 se ordena por el rango final.

El torneo admite partidas iniciadas desde el 7 de enero de 2027 a las 00:00 hasta antes del 1 de febrero a las 00:00, hora peninsular española. Una partida que termina después cuenta si empezó dentro del plazo. Para aplicar el límite con precisión la fuente debe incluir `gameStartTimestamp`. Una fecha sin hora solo permite aproximar el orden de las partidas del día.

## Fuentes y reglas del histórico

- `playerId` identifica a la persona. Las cuentas se asocian mediante `accountId`, alias o la huella registrada de un PUUID. Un identificador desconocido se descarta. El contrato de SC3 admite una cuenta por persona.
- Los CSV de archivo permiten abrir SC1 y SC2 incluso si Sheets falla. Los archivos de plantilla de `data/` solo documentan las columnas. La aplicación lee las rutas indicadas en la configuración.
- La hoja global usa una fila por combinación de edición, jugador y campeón. Se suman contadores, se recalculan tasas con sus denominadores y se preservan los datos ausentes. Las rachas y las últimas partidas proceden de registros individuales. El mejor cierre y los podios requieren una edición cerrada.
- El agregado ya incluye una edición desde que empieza. Las partidas individuales aportan el detalle y nunca se vuelven a sumar al agregado. Comprueba que Sheets también excluya las partidas de menos de tres minutos.
- El histórico intenta actualizarse cada minuto en curso y cada cinco minutos fuera del torneo. La vista individual activa consulta clasificación y estadísticas cada cinco minutos. La pestaña semanal consulta cada minuto mientras está abierta y visible. Las ediciones cerradas pueden usar copias locales. Las solicitudes evitan la caché del navegador, aunque Sheets puede tardar en republicar.
- Progresión Semanal se activa mediante `weeklyGid` o `weeklyURL`. El esquema actual incluye cuatro columnas de semana por métrica. Los huecos interrumpen la línea del gráfico. Una semana sin partidas queda sin puesto en las métricas de actividad.

## Cerrar una edición

1. Espera a que se incorporen todas las partidas que empezaron dentro del plazo. Confirma los resultados finales y exporta los CSV de partidas, capturas, eventos y semanas disponibles a `data/archive/`.
2. En su objeto de `js/config.js`, cambia `status` a `'closed'`. Conserva las cuentas, fechas, reglas, ajuste y rangos iniciales. Para SC3 conserva el formato de capturas y marca las filas definitivas como finales. Evita añadir `rankingFormat` a un CSV de capturas.
3. Enlaza las copias con rutas como `new URL('../data/archive/sc3-matches.csv', import.meta.url).href` en `matches`. Haz lo mismo con `ranks`, `events`, `matchups` y `weeklyURL` según corresponda. Si usas la copia semanal, retira `weeklyGid`. Si faltan eventos, deja `events` vacío.
4. Mantén una única entrada de la edición en `editions` y comprueba su etiqueta en el CSV de `historyURL`. El estado de cierre habilita el podio en el Salón de la Fama. El cambio de fecha por sí solo deja la edición en revisión.
5. Contrasta la primera posición, los empates, el podio y los totales históricos. Si no hay otra edición activa, la última cerrada será la portada.

## Añadir un Challenge 4 o posterior

1. Registra los jugadores nuevos en `players`, sus cuentas en `owners` y los iconos disponibles en `playerIcons`. Conserva los `playerId` existentes. Para más de una cuenta en una misma edición usa objetos de cuenta con identificadores y alias únicos.
2. Para una edición activa, toma la estructura de `sc3` y define un objeto independiente con `id` igual a `c4`, `name` igual a `Challenge 4`, `numeral` igual a `IV`, fechas, fuentes, reglas y `accounts` creadas con `liveAccounts('c4', listaDeRiotIds)`. Evita copiar las URL o rangos de la anterior. Usa `adjustment` numérico para puntuar por diferencial. Para clasificar por rango omítelo junto con `resetToIron`. La progresión semanal es opcional.
3. Para importar una edición ya cerrada con el formato antiguo, añade `closedEdition(4, listaDeRiotIds, { events: true, rankingFormat: 'points' })` al registro. Sus archivos serán `sc4-matches.csv`, `sc4-ranking.csv` y `sc4-events.csv`. Usa `'tier'` para el esquema de rango final de SC1 y `'points'` para el esquema de rango inicial y final de SC2. Omite `events` si falta el CSV.
4. Añade el objeto al final de `editions` en orden numérico y conserva como máximo una edición activa. Añade la etiqueta correspondiente, por ejemplo `SQC 4`, a la fuente histórica. El menú, las rutas y las tarjetas se generan desde el registro. La cabecera se rellena al cargar la configuración. Activa `excludeInactive: true` únicamente si quienes no hayan jugado deben quedar sin clasificar.
5. Ejecuta las pruebas y añade un caso de cierre para la nueva edición. Las regresiones antiguas de `tests/editions.js` conservan su propio alcance.

## Checklist antes de publicar

- [ ] Ejecutar `node --test` y abrir ambas páginas mediante HTTP desde una subcarpeta.
- [ ] Verificar Laion en SC1, Iker con +211 en SC2 y nueve participantes en SC3. Revisar la regla de puntuación y la ficha con ambos rangos.
- [ ] Recorrer todas las pestañas, cambiar de edición desde Semanal, volver atrás, ordenar en ambos sentidos y filtrar partidas.
- [ ] Comprobar el mapa de SC2 con jugador, lado, tiempo, zoom y reproducción. Revisar el estado pendiente de SC1.
- [ ] Probar una desconexión de Sheets, el texto de aviso y la carga del archivo local. Revisar que el histórico separa los podios de los trofeos.
- [ ] En escritorio comprobar hover, apertura y cierre de fichas, tecla Escape y temas. En el emulador táctil usar 390 y 320 px y comprobar el primer toque y la ausencia de desplazamiento lateral de página.
- [ ] En las herramientas del navegador activar reducción de movimiento y después restaurarla. Probar también con CPU a 4× de ralentización y con el navegador en segundo plano.
- [ ] Revisar el diff, subir todos los cambios juntos y abrir la URL de Pages con Ctrl+F5. Si se ve una versión antigua, comprobar los nombres y los códigos HTTP de los módulos en Red.

- [ ] Copiar enlaces de ficha, perfil y comparativa. Abrirlos en una pestaña privada y comprobar jugador, edición y filtros.
- [ ] Descargar los PNG de jugador y duelo de SC2 y revisar retratos y cifras. Comprobar Trayectoria solo en el Histórico.
- [ ] Abrir Semanal antes del inicio sin simulación y verificar después del inicio el primer bloque real publicado.

# Condal Esports · SoloQ Challenge

**Versión 2.9.12 · 29 de diciembre de 2026**

Panel de resultados del torneo online de League of Legends de Condal Esports. Permite seguir la clasificación, consultar fichas de jugadores y comparar ediciones. La web es estática y funciona en GitHub Pages sin compilación ni servidor propio.

## Inicio rápido

Abre una terminal en la carpeta que contiene `index.html`. En Windows puedes escribir `cmd` en la barra de direcciones del Explorador y pulsar Intro. Ejecuta uno de estos comandos según tu sistema.

| Sistema | Comando |
| --- | --- |
| Windows | `py -m http.server 8000` |
| macOS o Linux | `python3 -m http.server 8000` |

Abre [la web local](http://localhost:8000/) y mantén la terminal abierta. Para detener el servidor, pulsa Ctrl+C. Abrir el HTML con doble clic puede bloquear los módulos y la carga de CSV.

| Vista | Ruta desde la raíz publicada |
| --- | --- |
| Edición activa o más reciente | `index.html` |
| SC1 y SC2 | `index.html?sc=c1` y `index.html?sc=c2` |
| Histórico global | `archive.html` |
| Demostración con datos ficticios | `index.html?demo` |

En la [demo local](http://localhost:8000/?demo), pulsa **Simular adelantamiento** en Clasificación o **Reproducir** en Mapa de combate. La simulación no escribe en Google Sheets ni cambia los resultados oficiales. Usa **Salir de la demo** para volver a los datos reales.

## Qué incluye

- **Clasificación** con podio, rango actual, victorias, derrotas, últimas cinco partidas y campeones. Pulsa un jugador para abrir su ficha.
- **Estadísticas** ordenables por columna, con categorías, totales y vistas por partida o minuto.
- **Campeones, comparativas y partidas** para explorar el rendimiento individual y comparar jugadores.
- **Mapa de combate** con zoom y filtros por jugador, lado, evento y partida. La línea temporal acumula eventos desde el inicio hasta el minuto elegido, de 5 a 60 en pasos de 5. Los puntos cercanos se agrupan y se pueden ampliar.
- **Trofeos** con 16 reconocimientos y premios compartidos en caso de empate.
- **Histórico global** con resumen, Salón de la Fama y comparativas entre ediciones y jugadores.
- **Personalización** con tema claro u oscuro y efectos intensos o suaves. El navegador recuerda la elección y respeta el movimiento reducido del dispositivo.

## Ficha de jugador

Pulsa el nombre de un jugador o una tarjeta del podio. Las flechas inferiores recorren la clasificación y mantienen la pestaña activa. **Comparar jugadores** abre la comparativa con el jugador de la ficha seleccionado. Pulsa Esc o **Cerrar** para volver.

- **Resumen** muestra hasta diez resultados de izquierda a derecha, con el más reciente al final. Pulsa uno para localizar la partida. Los tres campeones más jugados dan acceso a la lista completa. En SC3 se incluye el desglose de puntuación y el rango inicial.
- **Estadísticas** permite consultar totales, cifras por partida o por minuto sin modificar los filtros de la página principal. Si faltan valores de una métrica en alguna partida, esa métrica figura como N/D.
- **Campeones** detalla partidas, victorias, derrotas, winrate, KDA y daño por minuto.
- **Últimas 10** empieza por la partida más reciente. En el histórico se identifica la edición de cada partida.

## Estado de los datos

| Edición | Partidas | Clasificación | Eventos del mapa |
| --- | --- | --- | --- |
| SC1 · cerrada | CSV local | Rango y LP de cierre | Pendientes |
| SC2 · cerrada | CSV local | Rango y LP de cierre | CSV local |
| SC3 · 7–31 de enero de 2027 | Google Sheets configurado | Faltan rangos iniciales y fuente de rangos actuales | Google Sheets configurado |

La edición activa es la portada incluso antes del inicio. Los datos de prueba anteriores al torneo quedan fuera de su intervalo. Para comprobar la interfaz antes de que haya resultados, usa **Ver demo**.

### Participantes confirmados del SC3

| Jugador | Riot ID | Icono de invocador |
| --- | --- | ---: |
| Dügün | Käsilllas#EUW | 627 |
| Laion | Laionsito#EUW | 3545 |
| Marc | FableDot#EUW | 3381 |
| Maki | Maki#14030 | 3535 |
| Sito | Palasito#SPAIN | 6582 |
| Walid | Dyvern#Xen | 3366 |
| Iker | XxComando#EUW | 1637 |
| Laia | JustLαιαッ#queen | 6090 |
| Julia | juliazilian#2803 | 7249 |

La clasificación y las fichas usan el icono configurado en la cuenta mientras falte el de la captura de rango. Si la captura incluye un identificador de icono, tiene prioridad. Si la imagen no carga, aparecen las iniciales. La demo mantiene sus jugadores ficticios.

### Cuentas y participaciones en el histórico

El registro `owners` de [js/config.js](js/config.js) vincula 18 cuentas confirmadas con 10 personas entre las tres ediciones. Las listas de inscripción delimitan qué cuentas participan en cada una. SC1 y SC2 reúnen 13 cuentas confirmadas de ocho jugadores. Cada partida válida de un jugador cuenta como una participación.

| Jugador | SC1 | SC2 | Participaciones válidas |
| --- | --- | --- | ---: |
| Dügün | Dugunsito#LGA | Käsilllas#EUW | 166 |
| Iker | Makinoide#SPAIN | Raeijin#EUW | 139 |
| Juanjo | JuanchoCasalobas#BRO | Solo ranking | 49 |
| Laia | JustRakan#koala | — | 33 |
| Laion | BarbAhridaddy#SPAIN | Laionsito#EUW | 121 |
| Maki | — | Maki#14030 | 81 |
| Marc | FableD0t#EUW | FableDot#EUW | 158 |
| Sito | Perro Sanchez#GEY | MrMai#PRO | 101 |
| **Total** | **556** | **292** | **848** |

El ranking del SC2 conserva a Juanjo como `Overhaul#BRO` con cero partidas. El nombre se muestra en esa edición y queda fuera de las cuentas confirmadas del histórico hasta verificar su PUUID.

### Puntuación exclusiva del SC3

```text
Base = elo de la temporada anterior − 400
Puntuación = elo actual − base
```

Cada división suma 100 puntos desde Hierro IV. A partir de Maestro se usan 2800 puntos más los LP. Oro III con 45 LP equivale a 1345 puntos. Al descontar 400, la base queda en 945. Si el jugador empieza en Hierro IV con 0 LP, su puntuación es **−945**.

Gana la puntuación más alta. Los empates comparten puesto. El rango inicial se consulta en la ficha. Un guion indica que aún falta información para puntuar. SC1 y SC2 conservan su propio criterio de cierre.

### Preparar el SC3

Edita [js/config.js](js/config.js) y verifica estos campos antes de publicar resultados.

1. Comprueba los participantes de `players` y `sc3Accounts`. Conserva el mismo `playerId` aunque cambie el nick. En SC3 se admite una cuenta por persona. Para las ediciones anteriores se pueden vincular varias cuentas y alias a un mismo jugador.
2. Rellena `current.initialRanks` por `playerId`. Por ejemplo, Oro III con 45 LP se codifica como `{ level: 3, div: 1, lp: 45 }`. Las ligas empiezan en 0 para Hierro y las divisiones IV, III, II e I se codifican de 0 a 3. Mantén `null` si falta el dato.
3. Configura `current.ranks` con el CSV de rangos actuales. Consulta [RankSnapshots.csv](data/RankSnapshots.csv). Usa la cola `RANKED_SOLO_5x5`, capturas confirmadas y fechas con zona horaria. El icono de invocador se identifica con un número en `profileIconId`.
4. Verifica los enlaces CSV públicos de `current.matches` y `current.events`. Las plantillas [Matches.csv](data/Matches.csv) y [KillEvents.csv](data/KillEvents.csv) sirven de referencia. Cada fila de partidas representa la participación de un jugador. `Time` expresa minutos decimales y `Total Dmg` mide daño a campeones.

La extracción de Riot se realiza fuera de esta web. Publica únicamente los datos que puedan ser públicos. Revisa los CSV, las hojas enlazadas y el historial de Git antes de hacer público el repositorio. Mantén las claves de API, credenciales y PUUID sin anonimizar fuera del repositorio.

La actualización automática se programa cada cinco minutos en las vistas compatibles, con la pestaña visible y la ficha cerrada. Los adelantamientos comparan lecturas válidas de la misma sesión con los mismos jugadores clasificados. Recargar la página reinicia esa comparación.

### Cierre e histórico

El SC3 admite partidas iniciadas desde el 7 de enero de 2027 a las 00:00 hasta antes del 1 de febrero a las 00:00, hora peninsular española. Una partida iniciada el 31 de enero a las 23:59 cuenta aunque termine después. Se excluyen partidas de menos de 180 segundos.

1. Espera a que terminen las últimas partidas válidas y vuelve a consultar sus resultados.
2. Verifica el rango tras la última partida válida de cada cuenta. Una captura diaria puede incluir partidas posteriores al cierre. Marca `final=TRUE` solo tras validar la captura.
3. Guarda los CSV definitivos en [data/archive](data/archive), actualiza sus rutas y conserva `singleAccount`, los rangos iniciales y el ajuste de 400 puntos.
4. Cambia `current.status` a `'closed'` y comprueba el histórico. El fin de la cuenta atrás por sí solo no incorpora la edición.

El histórico agrupa por `playerId` y solo acumula ediciones cerradas. Suma contadores, recalcula ratios desde los totales, conserva máximos con su edición y muestra el mejor rango de cierre. Los datos ausentes se indican como N/D o con avisos de cobertura parcial. La comparativa de ediciones puede mostrar el SC3 por separado mientras esté activo.

## Publicación y mantenimiento

Sube el contenido completo del proyecto a la raíz que publiques en GitHub Pages. Conserva la estructura de carpetas y las mayúsculas de los nombres. Si publicas desde una rama con el proyecto en la raíz, selecciona esa rama y `/(root)` en **Settings → Pages**. Comprueba la portada, el histórico y la demo desde la URL publicada.

Para aplicar un parche, extrae sus archivos sobre la versión indicada respetando sus rutas. Un parche incremental requiere el proyecto base. Incluye el README actualizado en el mismo commit que los cambios de código.

| Archivo | Responsabilidad |
| --- | --- |
| [index.html](index.html) y [archive.html](archive.html) | Portada de edición e histórico |
| [js/challenge.js](js/challenge.js) | Interfaz, navegación, filtros, fichas y animaciones |
| [js/config.js](js/config.js) | Ediciones, cuentas, fuentes, fechas y versión de Data Dragon |
| [js/io.js](js/io.js) y [js/core.js](js/core.js) | Lectura, validación y cálculos estadísticos |
| [js/seasons.js](js/seasons.js) y [js/score.js](js/score.js) | Clasificación, trofeos, demo y diferencial de elo |
| [challenge.css](challenge.css) y [dashboard.css](dashboard.css) | Diseño adaptable, temas y movimiento |

Para ejecutar las pruebas desde la raíz con Node.js 22 o superior, usa `node --test`. La versión 2.9.12 cuenta con 32 pruebas superadas. Se comprobó la interfaz en Chromium a 320, 390, 768 y 1366 píxeles. Queda pendiente validar la fluidez en móviles físicos y los adelantamientos con datos reales.

## Historial de cambios

### 2.9.12

- Rediseñada la ficha de jugador de cada edición y del histórico para escritorio y móvil.
- Añadidos navegación entre jugadores, selección de una partida desde el resumen y filtros de estadísticas independientes.
- Adaptadas las listas de campeones y partidas a pantallas estrechas.

### 2.9.11

- Unificado el registro de propietarios para SC1, SC2 y SC3. Se mantiene la clasificación independiente de cada edición.
- Separados los nombres que figuran únicamente en el ranking de las cuentas confirmadas del histórico.
- Añadida una prueba de regresión para verificar las cuentas, los totales por jugador y la exclusión del SC3 activo.

### 2.9.10

- Confirmados los nueve participantes del SC3 y asignados sus iconos de invocador.
- Completado el vínculo de la cuenta de Julia mediante la huella SHA-256 de su PUUID. Se conserva el identificador interno `juliazilian`.

### 2.9.9

- Añadidos contadores animados, bordes luminosos y distintivo de primer puesto en ediciones cerradas. Retirado el efecto linterna del podio.
- Añadidos indicadores de cambio de posición en SC3 y simulación de adelantamientos en la demo.
- Incorporados reproducción, pausa, repetición y resaltado de zonas con nuevos eventos en el mapa.
- Añadidos perspectiva en tarjetas de trofeos para ratón, efectos al desplegar clasificaciones y controles táctiles adaptados.

### 2.9.8b

- Incorporados el selector de intensidad, la preferencia persistente, las partículas y las entradas escalonadas del podio, las fichas y los trofeos.

### 2.9.8

- Incorporadas microanimaciones y transiciones para las interacciones con la interfaz.

## Créditos

Proyecto amateur independiente de Condal Esports. League of Legends y sus recursos gráficos pertenecen a Riot Games. El panel utiliza recursos locales y de Data Dragon. Las licencias de las fuentes se incluyen en [assets](assets).

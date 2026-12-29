# Condal Esports · SoloQ Challenge

**Versión 3.1.3a · 29 de diciembre de 2026**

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
| Progresión semanal · SoloQ Challenge 3 | `index.html?sc=c3#semanal` |
| Progresión semanal · Demo | `index.html?sc=c3&demo=1#semanal` |
| Demostración con datos ficticios | `index.html?demo` |

En la [demo local](http://localhost:8000/?demo), pulsa **Simular adelantamiento** en Clasificación o **Reproducir** en Mapa de combate. La simulación no escribe en Google Sheets ni cambia los resultados oficiales. Usa **Salir de la demo** para volver a los datos reales.

## Qué incluye

- **Clasificación** con podio, rango actual, victorias, derrotas, últimas cinco partidas y campeones. Pulsa un jugador para abrir su ficha.
- **Estadísticas** ordenables por columna, con categorías, totales y vistas por partida o minuto.
- **Campeones, comparativas y partidas** para explorar el rendimiento individual y comparar jugadores.
- **Mapa de combate** con zoom y filtros por jugador, lado, evento y partida. La línea temporal acumula eventos desde el inicio hasta el minuto elegido, de 5 a 60 en pasos de 5. Los puntos cercanos se agrupan y se pueden ampliar.
- **Trofeos** con 16 reconocimientos y premios compartidos en caso de empate.
- **Histórico global** con resumen, Salón de la Fama, Trofeos y logros y comparativas entre ediciones y jugadores.
- **Personalización** con tema claro u oscuro y efectos intensos o suaves. El navegador recuerda la elección y respeta el movimiento reducido del dispositivo.

## Ficha de jugador

Pulsa el nombre de un jugador o una tarjeta del podio. Las flechas inferiores recorren la clasificación y mantienen la pestaña activa. **Comparar jugadores** abre la comparativa con el jugador de la ficha seleccionado. Pulsa Esc o **Cerrar** para volver.

- **Resumen** muestra hasta diez resultados de izquierda a derecha, con el más reciente al final. Pulsa uno para localizar la partida. Los tres campeones más jugados dan acceso a la lista completa. En SC2 y SC3 se incluye el desglose de puntuación y el rango inicial.
- **Estadísticas** permite consultar totales, cifras por partida o por minuto sin modificar los filtros de la página principal. Si faltan valores de una métrica en alguna partida, esa métrica figura como N/D.
- **Campeones** detalla partidas, victorias, derrotas, winrate, KDA y daño por minuto.
- **Últimas 10** empieza por la partida más reciente. En el histórico se identifica la edición de cada partida.

## Estado de los datos

| Edición | Partidas | Clasificación | Eventos del mapa |
| --- | --- | --- | --- |
| SC1 · cerrada | CSV local | Rango y LP de cierre | Pendientes |
| SC2 · cerrada | CSV local | Diferencia de LP entre inicio y cierre | CSV local |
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

Los iconos se asignan por `playerId` en `playerIcons` de `js/config.js`. Las cuentas de una persona comparten icono en SC1, SC2, SC3 y el Histórico Global. Si una captura de rango aporta un icono, tiene prioridad en esa edición. Juanjo conserva el icono 2, asignado por sorteo. Si Data Dragon falla, se utiliza un icono local de reserva por jugador. La demo mantiene sus identidades ficticias.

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

### SC2 · Ganancia neta de LP

Cada división equivale a 100 LP. El panel calcula la puntuación a partir de las columnas de rango y LP iniciales y finales de `data/archive/sc2-ranking.csv`. El valor se calcula aunque falte la columna Puntuación. No hay ajuste de temporada. Los empates comparten puesto y una base desconocida deja la puntuación pendiente.

| Puesto | Jugador | LP iniciales equivalentes | LP finales equivalentes | Puntuación |
| ---: | --- | ---: | ---: | ---: |
| 1 | Iker | 847 | 1058 | +211 |
| 2 | Laion | 2375 | 2544 | +169 |
| 3 | Dügün | 2033 | 2182 | +149 |
| 4 | Maki | 1778 | 1876 | +98 |
| 5 | Sito | 2028 | 2122 | +94 |
| 6 | Juanjo | 1044 | 1044 | 0 |
| 7 | Marc | 1113 | 1062 | −51 |

La ficha muestra ambas ligas, divisiones y LP. El campeón figura en la presentación final y en Comparar ediciones. El histórico mantiene el mejor rango de cierre y los premios estadísticos dependen de las partidas.

### SC3 · Puntuación con ajuste de temporada

```text
Base = elo de la temporada anterior − 400
Puntuación = elo actual − base
```

Cada división suma 100 puntos desde Hierro IV. A partir de Maestro se usan 2800 puntos más los LP. Oro III con 45 LP equivale a 1345 puntos. Al descontar 400, la base queda en 945. Si el jugador empieza en Hierro IV con 0 LP, su puntuación es **−945**.

Gana la puntuación más alta. Los empates comparten puesto. El rango inicial se consulta en la ficha. Un guion indica que aún falta información para puntuar. SC1 se ordena por rango de cierre. El ajuste de 400 LP solo se aplica en SC3.

### Preparar el SC3

Edita [js/config.js](js/config.js) y verifica estos campos antes de publicar resultados.

1. Comprueba los participantes de `players` y `sc3Accounts`. Conserva el mismo `playerId` aunque cambie el nick. En SC3 se admite una cuenta por persona. Para las ediciones anteriores se pueden vincular varias cuentas y alias a un mismo jugador.
2. Rellena `current.initialRanks` por `playerId`. Por ejemplo, Oro III con 45 LP se codifica como `{ level: 3, div: 1, lp: 45 }`. Las ligas empiezan en 0 para Hierro y las divisiones IV, III, II e I se codifican de 0 a 3. Mantén `null` si falta el dato.
3. Configura `current.ranks` con el CSV de rangos actuales. Consulta [RankSnapshots.csv](data/RankSnapshots.csv). Usa la cola `RANKED_SOLO_5x5`, capturas confirmadas y fechas con zona horaria. El icono de invocador se identifica con un número en `profileIconId`.
4. Verifica los enlaces CSV públicos de `current.matches` y `current.events`. Las plantillas [Matches.csv](data/Matches.csv) y [KillEvents.csv](data/KillEvents.csv) sirven de referencia. Cada fila de partidas representa la participación de un jugador. `Time` expresa minutos decimales y `Total Dmg` mide daño a campeones.

La extracción de Riot se realiza fuera de esta web. Publica únicamente los datos que puedan ser públicos. Revisa los CSV, las hojas enlazadas y el historial de Git antes de hacer público el repositorio. Mantén las claves de API, credenciales y PUUID sin anonimizar fuera del repositorio.

En el Challenge individual, la actualización automática se programa cada cinco minutos en las vistas compatibles, con la pestaña visible y la ficha cerrada. Los adelantamientos comparan lecturas válidas de la misma sesión con los mismos jugadores clasificados. Recargar la página reinicia esa comparación.

### Progresión semanal · SoloQ Challenge 3

La pestaña [Progresión Semanal](index.html?sc=c3#semanal) compara cuatro semanas. Usa [Ver demo](index.html?sc=c3&demo=1#semanal) para probar la simulación con los nueve nombres y estadísticas ficticias. Los resultados de la simulación semanal son independientes del resto de la demo.

- Cambia de **Valor** a **Posición** para seguir el ranking de la métrica elegida. El primer puesto aparece arriba. Los empates comparten puesto y la variación compara semanas consecutivas. La clasificación oficial por diferencial de LP sigue en Clasificación.
- Pulsa nombres para elegir jugadores, **Mostrar todos** para ver los nueve y **Restaurar selección** para volver al grupo anterior. Pulsa una etiqueta para destacar su línea y vuelve a pulsarla para quitar el resaltado.
- En la vista oficial se consulta Rankings (gid 1081980457) cada minuto mientras la pestaña está visible y solo desde el inicio del torneo. La semana más reciente con actividad se selecciona automáticamente hasta que elijas otra.
- Mantén los bloques `# | Player | Week 1 | Week 2 | Week 3 | Week 4` y la columna final identificada por `Games`, `Dmg/min`, `Kills`, `CS/min`, `Gold/min` o `Vision score`. La columna final identifica la estadística y su total no se usa como resultado semanal. La hoja define los cortes de semana y debe excluir las pruebas y las partidas fuera del torneo.
- Sin partidas, la semana queda sin clasificar. Los ceros con partidas cuentan. Una interrupción de red conserva los últimos datos visibles y se reintenta al minuto.

### Cierre e histórico

El SC3 admite partidas iniciadas desde el 7 de enero de 2027 a las 00:00 hasta antes del 1 de febrero a las 00:00, hora peninsular española. Una partida iniciada el 31 de enero a las 23:59 cuenta aunque termine después. Se excluyen partidas de menos de 180 segundos.

1. Espera a que terminen las últimas partidas válidas y vuelve a consultar sus resultados.
2. Verifica el rango tras la última partida válida de cada cuenta. Una captura diaria puede incluir partidas posteriores al cierre. Marca `final=TRUE` solo tras validar la captura.
3. Guarda los CSV definitivos en [data/archive](data/archive), actualiza sus rutas y conserva `singleAccount`, los rangos iniciales y el ajuste de 400 puntos.
4. Cambia `current.status` a `'closed'` y comprueba el histórico. El fin de la cuenta atrás por sí solo no confirma el podio.

### Histórico dinámico · SC1 + SC2 + SC3

El CSV público de Histórico se configura en `historyURL` en `js/history.js`. Cada fila representa un campeón y un jugador en una edición. Se leen `Champ - Player`, `SOLOQChallenge` (SQC 1, SQC 2 o SQC 3), los contadores y `Time` en minutos decimales. Conserva los nombres de jugador de `js/config.js` y agrupa cada combinación una sola vez. Las columnas separadoras vacías y las filas de plantilla sin identificación no cuentan.

El 7 de enero de 2027 a las 00:00 peninsulares, el SC3 pasa de «Pendiente de inicio» a «En curso» y empieza a sumar. Tras el 31 de enero permanece pendiente de cierre hasta confirmar los resultados. El podio y el mejor rango de cierre requieren una edición cerrada.

- El Histórico consulta Sheets al cargar, al cambiar de fase y cada minuto durante el torneo (cada cinco minutos fuera de él). Si la página está oculta o hay una ficha abierta, comprueba si corresponde actualizar al volver o cerrar la ficha. Google Sheets puede tardar en publicar los cambios. Al inicio se puede consultar el archivo provisional. Si falla la descarga, se indica el uso de la última lectura de la sesión o de los registros individuales. La demo conserva sus datos ficticios.
- El resumen, las fichas, las comparativas, los campeones y los trofeos estadísticos agrupan por `playerId`. Se suman contadores y se recalculan tasas a partir de sus denominadores. Los campos ausentes quedan como N/D.
- Partidas, evolución, rachas y forma reciente requieren registros individuales. El agregado no contiene fechas de inicio ni duraciones individuales. Valida en origen las fechas, los remakes y las cuentas antes de publicar. El 29 de diciembre la hoja sumaba 868 participaciones frente a 848 en DATA tras filtrar 15 remakes de SC1 y 5 de SC2.
- Retira las filas de prueba de SC3 antes de sustituirlas por resultados reales. La web ignora todas las filas de SC3 antes del inicio. A partir del 7 de enero, acepta el contenido publicado de SC3, aunque coincida con SC2. Filtra en origen por fecha de inicio de partida y conserva las que empiecen antes del cierre aunque terminen después. Si se mezclan pruebas y resultados reales en una misma fila, el CSV no permite separarlos.

## Versión 3.1.0 · Actualización unificada

Reúne en una sola entrega las cinco mejoras previstas entre 3.1 y 3.5. Instala el parche sobre la **3.0.0 completa**, conserva `js/motion.js` y copia el nuevo módulo `js/highlights.js` junto a `js/challenge.js`. Las rutas y las fuentes de datos permanecen iguales.

### Recorrido de prueba

1. Abre [la demo](http://localhost:8000/?demo). El fondo usa líneas geométricas y partículas con una entrada finita. El modo suave y la preferencia de movimiento reducido desactivan esa animación.
2. Prueba **Simular hitos** y **Simular final**. Los botones generan ejemplos ficticios. El de adelantamientos sigue disponible. Ninguno modifica los resultados.
3. En una pantalla de hasta 760 px, pulsa el nombre o el icono de una tarjeta de la clasificación para consultar la ficha completa. La tabla de Estadísticas conserva el orden por columnas.
4. En la ficha, abre **Estadísticas → Evolución**. Elige winrate acumulado, daño por minuto, CS por minuto o asesinatos. Pulsa el gráfico o usa el deslizador con ratón, tacto o teclado para seleccionar una partida. El eje horizontal indica el orden de las partidas. Los datos ausentes interrumpen la línea. En el histórico se identifica la edición y se avisa si el orden dentro de un día es aproximado.
5. Consulta [SC1](http://localhost:8000/?sc=c1) y [SC2](http://localhost:8000/?sc=c2) para ver el ganador real. Pulsa el nombre para abrir su ficha o **Repetir** para volver a ver la presentación.

### Reglas de los hitos

El primer conjunto de datos válido establece la referencia de la sesión. Las siguientes lecturas válidas del SC3 activo permiten mostrar en Clasificación los últimos hitos detectados. Recargar la página reinicia la referencia. Los avisos se pueden cerrar.

- **Ascenso de liga** requiere dos capturas de rango confirmadas con fecha creciente y un cambio a una liga superior. La salida provisional queda excluida. Hace falta conectar la fuente de rangos del SC3.
- **Pentakill** cuenta las pentakills de partidas nuevas para esa persona.
- **Récord personal** requiere superar el máximo anterior de asesinatos en una partida de la edición con datos completos.
- **Cierre** requiere una edición marcada como cerrada y todos los puestos disponibles. La presentación utiliza los primeros puestos oficiales, incluidos los empates. El reloj no proclama al ganador.

Los gráficos se generan con SVG y datos de partidas ya disponibles. No se estiman cambios de LP por partida. Se conservan el alojamiento estático y el coste adicional de 0 €.

## Fase 3 · Movimiento y profundidad

Solo para instalar la versión base 3.0.0, aplica su parche sobre **2.9.12**. Sube juntos `dashboard.css`, `js/challenge.js`, el nuevo módulo `js/motion.js` y este README. El navegador importa el módulo desde la misma carpeta que `challenge.js`. Los HTML, las rutas de navegación y el contrato de datos se conservan. Todo se ejecuta en el navegador con coste adicional de 0 €.

### Qué probar primero

En [la clasificación de demostración](http://localhost:8000/?demo#clasificacion), pulsa el nombre o el icono de un jugador para consultar KDA, daño/min, CS/min y visión/partida en la ficha completa. En escritorio, desplaza el ratón sobre el podio y luego consulta **Trofeos** y **Comparar**. Las cifras y barras se presentan al entrar en la zona visible.

### Auditoría de la 2.9.12 y cambios por capas

| Prioridad | Hallazgo | Cambio |
| --- | --- | --- |
| 1 | Filtros, sombras y fondos ligados al puntero añadían trabajo de pintura | En `dashboard.css` el relieve usa movimiento corto y una capa de luz fija con opacidad. Se retiró el desenfoque del fondo del diálogo. |
| 2 | Una transición general afectaba también a contenedores con columnas o controles fijos | Las transiciones se aplican al contenido de las pestañas, las barras y los elementos visibles. Se mantiene la capa nativa de `dialog`. |
| 3 | Los detalles se cerraban de golpe | El módulo de movimiento anima los detalles de trofeos y puntuación. |
| 4 | Las entradas y los contadores empezaban al pintar la vista, incluso fuera de pantalla | `js/motion.js` usa IntersectionObserver para iniciar las entradas y MutationObserver para registrar los elementos que sustituyen los filtros. Los contadores conservan su valor accesible y reservan el ancho final. |
| 5 | Arrastre del mapa y consulta de geometría repetidos en cada movimiento | El mapa lee el tamaño al comenzar el gesto. Tanto el arrastre como el parallax agrupan movimientos mediante requestAnimationFrame. |

### Ajustes de movimiento

Los tiempos principales están en `:root` de `dashboard.css`. Conserva las unidades en milisegundos porque `js/motion.js` lee esos valores al iniciar y al cruzar el umbral de pantalla o puntero.

| Variable | Escritorio | Hasta 760 px o puntero grueso | Uso |
| --- | ---: | ---: | --- |
| `--tap` | 130 ms | 110 ms | Pulsación y salida |
| `--shift` | 220 ms | 170 ms | Despliegue, selección y respuesta al puntero |
| `--enter` | 360 ms | 240 ms | Entrada de ficha y tarjetas |
| `--sweep` | 680 ms | 420 ms | Barras y destellos |

- Curvas de entrada y salida respectivas `cubic-bezier(.2,.8,.25,1)` y `cubic-bezier(.4,0,1,1)`.
- Profundidad local de imagen base, efectos (1), texto (2), borde (3), menú (5) y cierre (6). El diálogo modal usa la capa superior del navegador.
- La apertura reserva el espacio una vez y anima el interior. El cierre libera el espacio al terminar. El texto y las barras conservan su estado final si el usuario reduce el movimiento.
- Presupuesto móvil por lote de entradas de IntersectionObserver de hasta 3 tarjetas o filas y 4 barras. Hasta 6 partículas por ráfaga y 4 pulsos por avance del mapa. Los contadores interpolados escriben como máximo unas 25 veces por segundo, además del valor final.
- Parallax limitado a ±9 px en horizontal y ±5 px en vertical con ratón, puntero fino, hover y al menos 900 px. El podio conserva su iluminación fija. No se añaden escuchas de scroll ni bucles ambientales permanentes.
- Se reserva espacio para las imágenes. Los retratos pequeños usan carga diferida y las ilustraciones de cabecera se solicitan al crear la vista. No se añade canvas ni una librería de animación.

### Prueba local de interacción y rendimiento

1. Arranca el servidor de **Inicio rápido** y abre la demo. Recarga con Ctrl+F5 después de sustituir los archivos. En Red, comprueba que `js/motion.js` responde correctamente.
2. En Chrome o Edge, abre DevTools con F12 y activa la barra de dispositivos con Ctrl+Mayús+M. Selecciona un dispositivo táctil y prueba a 320 y 390 px en vertical. Comprueba también un ancho de 768 px y escritorio a 1366 px.
3. En **Performance / Rendimiento**, selecciona ralentización de CPU de 4× en los ajustes de captura. Graba al abrir una ficha al primer toque, cambiar de pestaña, ordenar estadísticas y desplegar un trofeo. Comprueba que los nombres permanecen visibles al desplazar la tabla lateralmente.
4. Amplía el mapa y arrastra. Inicia y pausa la reproducción. Comprueba que se conservan los filtros. En la grabación, revisa las tareas largas, los fotogramas perdidos y los recálculos de diseño repetidos durante el gesto.
5. Con el menú de comandos de DevTools, abre **Rendering / Renderizado** y emula `prefers-reduced-motion: reduce`. Comprueba que se puede navegar, abrir y cerrar sin animación. Vuelve a la preferencia normal y prueba **Efectos suaves**, tema claro, Tab, Enter y Escape.
6. Repite con SC1, SC2 e Histórico global. Para comprobar los retratos remotos se necesita acceso a Data Dragon. La emulación permite detectar fallos de interacción, pero la fluidez final depende del dispositivo físico.

## Publicación y mantenimiento

Sube el contenido completo del proyecto a la raíz que publiques en GitHub Pages. Conserva la estructura de carpetas y las mayúsculas de los nombres. Si publicas desde una rama con el proyecto en la raíz, selecciona esa rama y `/(root)` en **Settings → Pages**. Comprueba la portada, el histórico y la demo desde la URL publicada.

Para aplicar un parche, extrae sus archivos sobre la versión indicada respetando sus rutas. Un parche incremental requiere el proyecto base. Incluye el README actualizado en el mismo commit que los cambios de código.

| Archivo | Responsabilidad |
| --- | --- |
| [index.html](index.html) y [archive.html](archive.html) | Portada de edición e histórico |
| [js/highlights.js](js/highlights.js) | Series de rendimiento, hitos y comprobaciones de cierre |
| [js/motion.js](js/motion.js) | Entradas en pantalla, expansiones, parallax y límites de movimiento |
| [js/challenge.js](js/challenge.js) | Interfaz, navegación, filtros, fichas y animaciones |
| [js/config.js](js/config.js) | Ediciones, cuentas, fuentes, fechas y versión de Data Dragon |
| [js/io.js](js/io.js) y [js/core.js](js/core.js) | Lectura, validación y cálculos estadísticos |
| [js/seasons.js](js/seasons.js) y [js/score.js](js/score.js) | Clasificación, trofeos, demo y diferencial de elo |
| [challenge.css](challenge.css) y [dashboard.css](dashboard.css) | Diseño adaptable, temas y movimiento |

Para ejecutar las pruebas desde la raíz con Node.js 22 o superior, usa `node --test`. La versión 3.1.3a cuenta con 50 pruebas superadas. Se comprobó la interfaz en Chromium a 320, 390, 768 y 1366 píxeles. Queda pendiente validar la fluidez en móviles físicos y los adelantamientos con datos reales.

### Encuadre del banner de perfil

En `dashboard.css`, cada regla de tipo `dialog .cover>img[title="Sett"]` indica la posición de la cara en la imagen original. Las variables `--fx` y `--fy` son fracciones entre 0 y 1 medidas desde la izquierda y desde arriba. Por ejemplo, si el centro de la cara está al 60 % del ancho y al 15 % de la altura, usa `--fx:.60;--fy:.15`. Para añadir otro campeón, copia una regla y sustituye el nombre por su identificador de Data Dragon. Los demás usan un encuadre general que prioriza la zona superior.

## Historial de cambios

### 3.1.3a

- En SoloQ Challenge 3, Progresión Semanal ocupa la segunda posición, entre Clasificación y Estadísticas. Se conserva el enlace `#semanal`.
- Para actualizar desde 3.1.3, sustituye `index.html`, `js/challenge.js` y `README.md`.

### 3.1.3

- Progresión Semanal integrada solo en SoloQ Challenge 3, con gráfico SVG, clasificación y filtros por jugador y semana.
- Para actualizar desde 3.1.2b copia `index.html`, `dashboard.css`, `weekly.css`, `js/challenge.js`, `js/io.js`, `js/weekly.js`, `js/weekly-data.js`, `tests/weekly.test.js` y `README.md`. Respeta las carpetas del ZIP.

### 3.1.2b

- La cabecera del Histórico muestra únicamente «Histórico global». El botón de cada edición muestra su nombre completo. Se conserva «Ediciones» para el selector del Histórico.
- La actualización automática y el calendario del torneo se mantienen. La propuesta de progresión semanal se evalúa por separado.
- Para actualizar desde 3.1.2a, sustituye `index.html`, `archive.html`, `dashboard.css`, `js/challenge.js` y `README.md`.

### 3.1.2a

- El Histórico excluye las pruebas por fecha de lectura. Tras el inicio se actualizan todas las vistas estadísticas cada minuto. El podio requiere el cierre oficial.
- Una caída de Sheets no reactiva los datos de prueba descargados antes del inicio. Si los resultados siguen iguales se conserva la selección en pantalla.
- Sobre la 3.1.2, sustituye `archive.html`, `js/challenge.js`, `js/history.js`, `tests/history.test.js` y `README.md`.

### 3.1.2

- Integración del Histórico de Google Sheets y estado visible de SC3 en todas las pestañas. Se conservan las clasificaciones y los podios oficiales.
- Para actualizar desde 3.1.1j, copia `archive.html`, `dashboard.css`, `js/challenge.js`, `js/seasons.js`, el nuevo `js/history.js`, `tests/history.test.js` y `README.md`. Respeta las carpetas del ZIP.

### 3.1.1j

- Se elimina la barra vertical junto a «Partidas» en las tres ediciones y el Histórico. La navegación conserva el desplazamiento horizontal cuando hace falta y el ajuste en varias líneas en pantallas estrechas.
- Sube `dashboard.css`, `index.html`, `archive.html` y `README.md` sobre 3.1.1i. Ambas páginas solicitan la nueva versión del CSS.

### 3.1.1i

- En el Salón de la Fama, las tarjetas se ensanchan y crecen hacia abajo durante 680 ms. El espacio reservado evita que se desplace el pie de página. Los datos del campeón aparecen gradualmente.
- Ajustes en `dashboard.css` dentro de `.legacyGrid`. La duración se controla con `--podium-time`, la curva con `--podium-curve` y la altura adicional con `--extra` (60–84 px).
- Se conserva el desplegable en pantallas táctiles y estrechas. Con movimiento reducido se omite la transición.
- Sube `archive.html`, `dashboard.css` y `README.md` sobre la versión 3.1.1h.

### 3.1.1h

- [Salón de la Fama](archive.html#fama) queda dedicado a los campeones, sus estadísticas y los podios. Conserva el espacio reservado de SC3.
- [Trofeos y logros](archive.html#trofeos) reúne los 16 premios. Selecciona el histórico global o una edición cerrada y filtra por categoría o jugador. Al cambiar de edición se reinician los filtros. Los nombres abren la ficha histórica.
- Actualiza juntos `archive.html`, `dashboard.css`, `js/challenge.js`, `js/seasons.js` y `README.md`. Las pestañas de cada Challenge conservan sus rutas.

### 3.1.1g

- Histórico global → Salón de la Fama muestra tres tarjetas en orden numérico. La reserva de SC3 indica las fechas y el estado. Sus resultados solo cuentan cuando la edición está cerrada y el podio requiere una clasificación completa.
- Desde 1060 px, pasa el ratón o navega con Tab para ampliar una tarjeta y ver el balance, porcentaje de victorias y KDA del ganador con su campeón más jugado. En pantallas estrechas o táctiles, abre «Rendimiento con…». El movimiento reducido elimina la transición.
- Publica juntos `archive.html`, `dashboard.css`, `js/challenge.js` y `README.md`. El Histórico incluye la versión en las URLs del CSS y del módulo principal.

### 3.1.1f

- Abre Histórico global → Salón de la Fama (`archive.html#fama`). La primera sección se titula «Campeones y podios».
- Cada tarjeta muestra el resultado del ganador, su campeón más jugado y sus partidas con él, balance, winrate, KDA y los trofeos ganados en esa edición. Se destacan dos logros y se pueden desplegar los restantes. La plata y el bronce cierran cada tarjeta.
- La página del Histórico solicita versiones identificadas del CSS y JS para evitar reutilizar copias antiguas. Sube juntos `archive.html`, `dashboard.css`, `js/challenge.js` y `README.md`. Las vistas individuales mantienen su diseño.

### 3.1.1e

- En [Histórico Global → Salón de la Fama](archive.html#fama), los podios de las ediciones cerradas aparecen antes de los trofeos globales, de la más reciente a la más antigua.
- Cada ganador aparece con su cuenta y la ilustración de su campeón más jugado. El podio muestra el rango final en SC1 y los LP ganados en SC2. SC3 se incorporará cuando figure como cerrado y tenga resultados completos.
- Pulsa un jugador para abrir su ficha histórica o «Clasificación» para consultar los resultados de esa edición. Los filtros de trofeos no afectan a los podios.
- El cambio se limita al Histórico. Las tarjetas se apilan en móvil.

### 3.1.1d

- Corregido el criterio del SC2 en la clasificación, el podio, la ficha y la ceremonia. Iker gana con +211 LP.
- Añadido el primer puesto en la comparativa de ediciones cerradas.
- Verificados los siete diferenciales, los empates y el tratamiento de datos incompletos.

### 3.1.1c

- Reparación del despliegue de GitHub Pages. Se recuperan `js/motion.js`, `assets/Gwen.jpg` y `assets/Syndra.jpg`. Se sincronizan `index.html` y `js/core.js` con 3.1.1b.
- Si solo funcionan los enlaces entre páginas, comprueba en Red que los módulos de `js/` responden con HTTP 200 y conservan la capitalización de los nombres. Después revisa `index.html?demo` y `archive.html`.
- El proyecto completo tiene 103 archivos. Al subirlo por la interfaz web, divide la carga en varias tandas. Para aplicar el parche, sube el contenido descomprimido en la raíz y respeta las subcarpetas.

### 3.1.1b

- Ajustados los banners de perfil de 16 campeones, con escala limitada y encuadre adaptable. En móvil el botón de cierre ocupa menos espacio y conserva un área táctil de 44 × 44 px.
- Probados los 16 encuadres en Chromium a 320, 390, 768, 1366 y 1440 px de ancho. Parche visual sobre 3.1.1, independiente de la migración de Google Sheets.

### 3.1.1

- Retirados la flecha y el resumen desplegable de cada fila en escritorio y móvil. El icono y el nombre abren la ficha.
- Unificados los iconos por jugador entre ediciones. Añadidas reservas locales en caso de fallo de Data Dragon.
- Actualización incremental sobre la versión 3.1.0.

### 3.1.0

- Incorporados el fondo ambiental, las tarjetas móviles y los gráficos interactivos por jugador.
- Añadidas celebraciones de récords, pentakills, ascensos y primer puesto compartido o individual.
- Añadidas cuatro pruebas de regresión para series, hitos, ausencias y cierre.

### 3.0.0

- Comienza la fase 3 con resúmenes desplegables en la clasificación, transiciones de cierre y entradas según visibilidad.
- Añadidos parallax limitado a escritorio y límites de efectos en móvil. Optimizada la actualización de contadores, imágenes y mapa.
- Se mantienen los modos suave, intenso y de movimiento reducido, las rutas y las reglas de puntuación.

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

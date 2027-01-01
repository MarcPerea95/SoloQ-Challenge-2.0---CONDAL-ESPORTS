# Condal Esports · SoloQ Challenge 3.7.2

Clasificación por edición e histórico global para GitHub Pages. HTML, CSS y módulos JavaScript nativos. Sin compilación, backend ni claves de Riot en el navegador.

- [Edición de portada](index.html) · [Challenge 1](index.html?sc=c1) · [Challenge 2](index.html?sc=c2) · [Challenge 3](index.html?sc=c3)
- [Histórico global](archive.html) · [Salón de la Fama](archive.html#fama) · [Trofeos y curiosidades](archive.html#trofeos)

## Actualización 3.7.2 · Trayectoria en el Histórico Global

Extrae el paquete sobre 3.7.1 respetando js y tests. No se necesitan nuevas columnas de Sheets. La pestaña Trayectoria sustituye a la sección del perfil de 3.7.1 y solo se ofrece en el Histórico.

- [Abrir Trayectoria](archive.html#trayectoria) · [Ejemplo con Iker](archive.html#trayectoria?jugador=iker&metrica=wr&desde=c1&hasta=c2)
- Elige un jugador y dos participaciones. Se comparan por defecto la primera y la última con partidas. Pulsa una métrica para ver todas las ediciones con actividad. Copia la URL del navegador para compartir esta selección.
- Las tasas se recalculan con los totales de cada edición del Histórico. Cuando Sheets falla se utilizan las partidas individuales disponibles. Los cambios se calculan antes de redondear. Una reducción de muertes es favorable. Los cambios de winrate se indican en puntos porcentuales. La mediana se calcula entre los demás participantes con partidas y valores numéricos disponibles, con el mismo peso por persona.
- El recuento de mejoras es descriptivo. No es una puntuación competitiva ni corrige la dificultad de las partidas o los cambios de rol. Se avisa si uno de los dos torneos tiene menos de diez partidas. Se excluyen comparaciones sin datos completos o con KDA perfecto no numérico.
- Los puestos y los LP siguen el reglamento propio de cada edición. Los registros sin partidas y ediciones pendientes se identifican aparte. Las tarjetas enlazan con el resumen individual.
## Actualización 3.7.1 · Banner interactivo y trayectoria

Extrae la actualización sobre 3.7.0. Conserva las carpetas js y tests. No hay nuevas columnas de Sheets ni servicios externos.

- En Trofeos y curiosidades pulsa la mitad izquierda para consultar los 16 trofeos o la derecha para consultar las seis curiosidades. Los enlaces #trofeos y #curiosidades siguen funcionando. En el Histórico se conserva la edición seleccionada al alternar. El Salón de la Fama mantiene su espacio exclusivo para los podios.
- Abre Perfil de los jugadores y elige Trayectoria. [Ver la nueva ubicación](archive.html#trayectoria?jugador=iker). Cada tarjeta enlaza al perfil de esa edición.
- El gráfico incluye winrate, KDA, daño y CS por minuto, visión, asesinatos, muertes y asistencias por partida. Los cambios se calculan respecto a la participación anterior. Para muertes una reducción aparece en verde. Un KDA perfecto se conserva como texto y no se le asigna una altura artificial.
- Se usan los registros individuales de partidas válidas agrupados por playerId. No se promedian ratios entre ediciones. Las ausencias, ediciones pendientes y datos parciales no se convierten en ceros. Los puestos y puntos se presentan en sus propias tarjetas porque los reglamentos son distintos.
- js/career.js se importa bajo demanda. Solo se guardan en memoria las ediciones cerradas. Para probarlo ejecuta node --test y comprueba el perfil de Juanjo sin partidas en el segundo torneo.

## Actualización 3.7.0 · Tarjetas para Discord y momentos destacados

Extrae el paquete incremental en la raíz de la versión 3.6.1 y conserva las carpetas js y tests. Publica los archivos juntos. No hay servicios de pago, dependencias de ejecución ni columnas nuevas en Sheets.

### Navegación

Trofeos y curiosidades reúne los 16 trofeos y las seis curiosidades en una sola entrada del menú. Sus dos controles internos mantienen los enlaces #trofeos y #curiosidades. El Salón de la Fama permanece independiente. Las pestañas se distribuyen en las líneas necesarias, incluso con el botón de ocultar el podio. Las tablas de datos mantienen su propio desplazamiento.

### Tarjetas PNG

- Abre la ficha rápida o el perfil completo y pulsa Descargar ficha. Desde Comparar selecciona dos jugadores y pulsa Descargar VS.
- La tarjeta resume los datos generales del ámbito actual. El VS no cambia de formato al filtrar las categorías. Las imágenes se generan localmente a 1200 × 630 y se pueden adjuntar en Discord. No se envían automáticamente.
- Si falta un retrato se intenta Data Dragon. Si el navegador bloquea la imagen externa, el texto sigue disponible sobre el fondo de la tarjeta. El módulo js/broadcast.js se descarga solo al pedir el PNG.

### Últimos hitos

En la clasificación activa se comparan las lecturas válidas de la sesión. La primera sirve de referencia. Se conservan hasta 20 avisos en memoria, con la hora de detección. Recargar, cambiar de edición o borrar los hitos vacía la lista. El refresco ordinario funciona cada cinco minutos en Clasificación o Estadísticas con la página visible y sin ficha abierta.

Se detectan ascensos de liga, pentakills, récord personal y de edición de asesinatos en una partida y cambios de líder, incluidos empates. Si una partida bate ambos máximos se destaca el colectivo. Los avisos competitivos requieren capturas confirmadas y los rangos iniciales configurados en js/config.js. En las ediciones cerradas Momentos de la edición muestra los máximos y las pentakills disponibles, sin reconstruir cambios de líder.

Para validar ejecuta node --test. Prueba los PNG en el Challenge 2, el selector de Trofeos y curiosidades en móvil y el modo de movimiento reducido del sistema. La demo de progresión semanal sigue aislada del feed.

## Actualización 3.6.1 · Progresión semanal y colores de edición

Extrae el paquete sobre 3.6.0 en la raíz y conserva js y tests. En [Progresión semanal](index.html?sc=c3#semanal), pulsa **Probar demo**. La simulación se limita a este componente y se descarga al activarla. Al salir, recargar o cambiar de pestaña del torneo se descarta la muestra. No escribe en Sheets, el Histórico ni la clasificación. Incluye puntuaciones negativas, empates, cambios de líder y una semana sin actividad.

La puntuación representa el diferencial acumulado en cada corte. La posición general ordena ese diferencial de mayor a menor, sin desempatar. En otras estadísticas, Posición clasifica solo esa métrica. Rango y LP usa LP equivalentes en el eje y muestra el rango original en la tabla. El winrate y el KDA son semanales, calculados desde los totales. Con cero muertes el divisor del KDA es uno.

### Guía de Rankings para Google Sheets

1. Conserva el CSV actual, el gid 1081980457, los nombres de jugador y los bloques existentes. Duplica tres veces el bloque de jugadores Games en zonas libres, sin solapar las demás tablas.
2. En cada copia conserva las seis primeras cabeceras y cambia la séptima por Wins, Rank o Score. La última columna de totales se ignora en el cuerpo. Respeta las mayúsculas y usa el mismo calendario que Games.
3. En Wins coloca las victorias de cada semana por separado. En Rank coloca el rango al cierre de cada semana o el último disponible durante la semana activa. Usa tier en inglés, división romana y LP enteros. Ejemplos válidos son GOLD III 45 y MASTER 120.
4. En Score coloca el diferencial acumulado al mismo corte. Para SC3 es elo actual menos (elo inicial menos 400). No sumes los diferenciales semanales. Si se informa Score se respeta tal cual. Si falta, la web intenta calcularlo desde Rank e initialRanks de js/config.js. Las bases iniciales siguen pendientes en esta versión.
5. Deja vacías las semanas futuras y cifras desconocidas. El cero es un dato válido. En una semana sin partidas, las tasas se omiten, pero el cierre competitivo puede mantenerse si está confirmado. Cada semana debe tener su propia captura, sin sobrescribir las anteriores con el rango actual.
6. Los bloques Games, Kills, Assists y Deaths existentes permiten calcular KDA. No se necesitan tablas adicionales de posición, KDA ni winrate. Mantén activada la republicación automática.

Ejemplo de estructura de los tres bloques, solo como referencia de formato:

```csv
#,Player,Week 1,Week 2,Week 3,Week 4,Wins
1,Marc,3,5,,,
#,Player,Week 1,Week 2,Week 3,Week 4,Rank
1,Marc,SILVER IV 45,SILVER II 20,,,
#,Player,Week 1,Week 2,Week 3,Week 4,Score
1,Marc,-100,75,,,
```

Para comprobar estilos usa tema oscuro y claro y pasa el ratón sobre una pestaña inactiva. El acento se define en stories.css. Rangos, medallas, series y estados de victoria y derrota conservan su propio significado. Ejecuta `node --test` para comprobar los cálculos.

## Actualización 3.6.0 · Identidad, podios y curiosidades

Extrae el paquete incremental en la raíz de la versión 3.5.1. Conserva las carpetas js y tests. Publica los ocho archivos juntos. No hay cambios en Sheets ni dependencias nuevas.

- [Salón del Challenge 1](index.html?sc=c1#fama) · [Salón del Challenge 2](index.html?sc=c2#fama) · [Salón del Challenge 3](index.html?sc=c3#fama)
- [Curiosidades del Challenge 2](index.html?sc=c2#curiosidades) · [Curiosidades globales](archive.html#curiosidades)

La identidad visual se define en themes de js/stories.js y en stories.css. Las rutas se registran en js/seasons.js y el controlador js/challenge.js elige la vista. Una edición nueva sin tema propio hereda el dorado. El sello Archivado requiere status igual a closed. La fecha por sí sola no proclama ganadores.

El Salón individual usa los puestos oficiales de cada edición, conserva los empates y abre la ficha al pulsar el nombre del jugador. Antes del inicio se reservan las tres plazas. El podio provisional requiere posiciones y partidas. Se mantienen los 16 trofeos y el Salón histórico independiente.

### Criterios de la 3.6.0

El mínimo de 10 partidas se aplica a los dos reconocimientos adicionales y a las seis curiosidades, nunca al podio. Las clasificaciones comparan valores sin redondear. Si hay empate se comparte puesto. Sin marca positiva no se concede reconocimiento.

| Distinción | Cálculo |
| --- | --- |
| La firma | Máximo de victorias con un mismo campeón |
| Regularidad | Porcentaje de partidas con tres muertes o menos |
| El especialista | Partidas con el campeón más jugado sobre el total |
| El camaleón | Campeones jugados al menos tres veces |
| Carry silencioso | Asistencias por partida |
| A contrarreloj | Victorias en menos de 20 minutos sobre todas las partidas |
| Ni un rasguño | Porcentaje de partidas sin morir |
| Hasta el final | Victorias en 35 minutos o más sobre todas las partidas |

Los cálculos por partida usan los registros válidos de cada jugador. Si el agregado y el detalle tienen distinto número de partidas se excluye al jugador de las métricas que requieren ese detalle. Las métricas por campeón requieren que la suma de sus partidas coincida con el total.

Para comprobar la actualización ejecuta `node --test` y `py -m http.server 8000`. Revisa los enlaces anteriores, abre un desplegable de Curiosidades y pulsa un nombre. Comprueba el tema claro, la vista móvil y el regreso al perfil de otra edición.

## Actualización 3.5.1 · Selector de edición del perfil

En la ficha rápida y en el perfil completo, Edición abre la página correspondiente con el mismo jugador. El perfil completo conserva también la sección seleccionada. Se desactivan las ediciones sin inscripción y el Histórico si aún no hay ediciones del jugador incluidas. El botón Atrás del navegador vuelve a la página anterior.

Extrae la actualización sobre 3.5.0 respetando la carpeta js. No requiere cambios de Sheets. Prueba el salto de Iker entre ediciones y las opciones de Julia en SoloQ Challenge 3.

## Actualización 3.5.0 · Identidad y duelos compartibles

Extrae el paquete sobre 3.4.2 en la raíz y conserva la carpeta js. Publica los siete archivos juntos. No requiere ajustes de Sheets.

- Las fichas rápidas y el resumen del perfil agrupan los Riot ID registrados por edición. Los PJ proceden de las partidas individuales válidas de cada cuenta. Un registro exclusivo del ranking queda identificado como tal.
- En la ficha y en Comparar, «Copiar enlace» prepara una URL con los playerId. «Copiar para Discord» prepara texto Markdown y enlace para pegar manualmente. El resumen incluye al campeón más jugado y los datos generales, incluso al compartir una categoría detallada. El enlace abre los datos disponibles al consultarlo.
- Prueba `index.html?sc=c2#clasificacion?ficha=iker` y `archive.html#comparar?a=marc&b=iker&grupo=Resumen&unidad=game`. Se consumen los parámetros al cargar para que la actualización automática no reabra el modal. Usa el botón de copia para conservar la selección.
- Uso del principal mide el porcentaje de partidas con el campeón más jugado. Partidas cortas cuenta las válidas de menos de 20 minutos, excluidos remakes. La racha muestra el máximo de victorias consecutivas entre las ediciones con cronología fiable y cita su procedencia. Sin secuencias fiables aparece N/D. Si el total difiere del detalle, se omiten las métricas de duración y racha.
- Comprobación manual en móvil y escritorio. Abre Cuentas por edición, cambia de jugador, copia el resumen, entra en Comparar, cambia la pareja, categoría y unidad y abre el enlace copiado en otra ventana.

## Actualización 3.4.2 · Encuadre de Némesis y Presa favorita

Las tarjetas de enfrentamientos comparten los puntos de enfoque de las portadas. En tarjetas de hasta 225 px el texto queda debajo del rostro. El zoom al pasar el cursor se centra en la cara.

Para ajustar otro campeón en dashboard.css, usa las reglas de .duelCard > img por título. Las variables --fx y --fy indican la posición relativa del rostro desde la izquierda y desde arriba. --zoom ajusta la escala en tarjetas anchas. Los campeones sin ajuste propio usan el encuadre general.

## Actualización 3.4.1 · Ficha visual y comparativa

La ficha rápida conserva los accesos al perfil y la navegación entre jugadores. El campeón más jugado incluye partidas y porcentaje de victorias. La gráfica de evolución permite elegir winrate, daño por minuto, CS por minuto o asesinatos y consultar cada partida con el deslizador. Solo aparece cuando hay partidas individuales.

Némesis y presa favorita comparten la fuente de Campeones. Se muestra una imagen por categoría y, en caso de empate, un aviso junto a la primera imagen. Consulta los nombres completos en Perfil de los jugadores → Campeones → Némesis y presas. Las tarjetas se omiten cuando la fuente no existe, falta participación o el torneo aún no ha empezado. SC2 tiene datos locales. SC3 requiere los códigos numéricos de campeón en ambos bloques de la hoja.

Comparar incluye un resumen y las ocho categorías de Estadísticas. En cada categoría detallada puedes elegir totales, cantidades por partida o por minuto. Las barras expresan magnitud, también para las muertes. Si faltan datos se indica N/D. El selector conserva categoría y unidad al cambiar los participantes.

Desde 3.4.0 extrae el paquete incremental en la raíz y publica los archivos juntos. Revisa la ficha de Iker en SC2, el cambio de jugador con las flechas, el gráfico y las unidades del comparador.

## Actualización 3.4.0 · Perfil de los jugadores

La ficha rápida muestra rango, puntuación cuando corresponde, partidas, victorias y derrotas, winrate, KDA, principales campeones y forma reciente según la disponibilidad de datos. Usa las flechas para cambiar de participante o pulsa **Ver perfil completo**.

La pestaña **Perfil de los jugadores** (`#perfiles`) está disponible en cada edición y en el Histórico. El selector mantiene la sección principal al cambiar de jugador. El resumen incluye el desglose de puntuación de SC2 y SC3. Estadísticas contiene el gráfico ampliado y sus métricas. Campeones mantiene Némesis y presas en las ediciones con esta fuente. Últimas 10 muestra el detalle reciente. Comparar jugadores abre la comparativa con el jugador elegido.

Desde 3.3.0 copia el contenido del ZIP sobre la raíz y publica todos los cambios juntos. Se actualizan las referencias de caché en ambas páginas. Comprueba el acceso desde el podio y la tabla, el cierre con Escape, el cambio de jugador y el diseño de dos columnas de botones en móvil.

## Actualización 3.3.0 · Némesis y presas

Desde 3.2.3 extrae el paquete incremental en la raíz y conserva las subcarpetas. En Campeones abre Enfrentamientos. En una ficha entra en Campeones y selecciona Némesis y presas. Más jugados recupera la vista anterior. El balance se calcula como asesinatos contra el campeón menos muertes a sus manos. Los empates comparten puesto y las tarjetas nombran a todos los líderes.

- SC2 utiliza la copia local de Event Kills by Player en `data/archive/sc2-matchups.csv`. Se han identificado 1508 asesinatos y 1719 muertes por campeón. Los eventos de Maki contienen una muerte adicional sin equivalencia en este resumen. Se conserva en su estadística general.
- SC3 tiene configurado el CSV de la pestaña 80368783. Antes del inicio se muestra un aviso sin solicitar datos. Al comenzar, la vista consulta la hoja al abrirse y reutiliza la lectura durante cinco minutos. Retira las filas provisionales antes del inicio.
- SC1 y el histórico mantienen la vista anterior. El histórico espera el agregado de Sheets. No se asignan premios globales con cobertura parcial.

### Contrato de Event Kills by Player

Usa el CSV local de SC2 como plantilla. Cada bloque empieza con #, Códigos, Campeones, las columnas de participantes y TOTAL. El bloque izquierdo contiene asesinatos de los jugadores y el derecho muertes de los jugadores. La segunda fila contiene sumas por jugador. A partir de la tercera fila incluye una fila por campeón con el mismo conjunto de códigos en los dos bloques, sin limitar a un Top. Los nombres de los jugadores deben coincidir con el registro. El orden de los jugadores y campeones puede variar entre bloques. Los códigos numéricos de Riot son obligatorios en ambos lados. Las imágenes pueden quedarse en Campeones. Usa ceros explícitos para recuentos nulos conocidos.

Para el histórico utiliza los mismos bloques con una columna por persona unificada, totales por campeón y una indicación separada de las ediciones incluidas. Mientras falte SC1, los totales solo describen las ediciones disponibles.

## Actualización 3.2.3 · Clasificaciones de trofeos

En el Histórico global solo se desplazan las filas de cada trofeo. El botón Clasificación permanece encima del listado y se mantiene el margen lateral de 16 px. Para actualizar desde 3.2.2 sustituye `dashboard.css` y `README.md` en la raíz.

## Actualización 3.2.2 · Trofeos del Histórico global

Las clasificaciones desplegables dejan 16 px entre las cifras y el borde de desplazamiento. La barra usa los colores del tema y un grosor reducido en navegadores compatibles. Las ediciones individuales conservan su diseño. Para actualizar desde 3.2.1 sustituye únicamente `dashboard.css` y `README.md` en la raíz.

## Actualización 3.2.1 · Participación en SC2

En el Challenge 2, quien figura con cero partidas tanto en DATA como en Ranking aparece al final sin puesto (—). El diferencial de 0 LP se conserva como dato. Marc ocupa la sexta posición con −51 LP y Juanjo queda sin clasificar. El podio, SC1, SC3 y los acumulados globales se mantienen.

Para actualizar desde 3.2.0 sustituye únicamente `js/seasons.js`, `js/highlights.js`, `tests/local-archive.test.js` y `README.md`. Las instrucciones de migración desde 3.1.3a solo corresponden al paquete completo.

## Cómo instalar y probar

La base de esta actualización es la revisión `dee763a4d516b670c669741f38c5dac137d675b0`. Trabaja en una rama con los cambios locales guardados. Si usas el paquete completo, copia su contenido en la raíz publicada y elimina las siete rutas de la auditoría. Conserva `.git`, tu configuración de Pages y cualquier archivo ajeno al proyecto. Si usas el parche de Git, este ya incluye las bajas.

Desde la carpeta que contiene `index.html`, abre PowerShell y ejecuta lo siguiente.

```powershell
py -m http.server 8000 --bind 127.0.0.1
```

En macOS o Linux usa `python3 -m http.server 8000 --bind 127.0.0.1`. Abre [localhost](http://127.0.0.1:8000/) y deja la terminal abierta. Para detener el servidor pulsa Ctrl+C. La carga de los módulos y los CSV requiere HTTP. Para las pruebas automáticas ejecuta `node --test` con Node.js 22 o superior. No hace falta instalar paquetes.

## Auditoría y migración desde 3.1.3a

| Área | Cambio y motivo |
| --- | --- |
| Arranque | Se retiran `style.css`, `js/app.js` y `js/landscape.js`. El controlador de las dos páginas es `js/challenge.js`. |
| Datos ficticios | Se eliminan `js/demo.js`, `js/fixtures.js`, el parámetro de activación, los botones, los generadores y sus estilos. La versión 3.6.1 añade una simulación aislada en Progresión semanal. |
| Pruebas | Se retiran `tests/demo.test.js` y `tests/views.test.js`. Las pruebas nuevas cubren el HTML actual, el registro, la navegación, las métricas y los emblemas. Los casos de prueba de Node están aislados del sitio. |
| Movimiento | Se retiran el selector y la preferencia de intensidad guardada. El tema claro y oscuro sigue funcionando. Los efectos intensos respetan el movimiento reducido del sistema, incluso si cambia con la página abierta. |
| CSS | Se eliminan reglas redundantes y selectores antiguos como `#stats`, `nav strong`, `.detailBlock` y `.overview`. Los diez emblemas WebP antes incrustados en CSS pasan a `assets/ranks/`. |
| Histórico | La cabecera vuelve a mostrar solo Histórico global. Los premios de oro por minuto, objetivos y pentakills toman los acumulados de la misma fuente que las fichas. Esto puede cambiar los adjudicatarios cuando la cobertura difiere. |
| Configuración | `editions` y `current` se leen en `js/config.js`. La lista de ediciones cerradas se obtiene filtrando por `status`. La abreviatura `short` vive en `js/format.js`. Todas las importaciones internas están actualizadas. |

Se mantienen los enlaces `?sc=cN`, los hashes de pestaña, las cabeceras de CSV y los identificadores de los controles vigentes. Los componentes dependen de `data-global`, `#content`, `#board`, `#podium`, `#choices` y el diálogo nativo. Publica el HTML, los estilos, los módulos y los emblemas en el mismo commit. Las rutas distinguen mayúsculas y minúsculas.

## Mapa del proyecto

```text
/
  index.html              Portada y navegación por edición
  archive.html            Histórico global y palmarés
  challenge.css           Fuentes, temas, podio, tablas y rangos
  dashboard.css           Componentes, interacción, efectos y adaptación táctil
  weekly.css              Estilos aislados de la progresión semanal
  js/
    config.js             Registro, fechas, participantes, fuentes y Data Dragon
    catalog.js            Identificadores y nombres de campeones
    io.js                 CSV, validación de fuentes e identificación de cuentas
    core.js               Fechas, remakes, estadísticas y capturas de rango
    score.js              Ligas, divisiones y diferencial de puntuación
    seasons.js            Clasificación, campeones, premios, eventos y pestañas
    history.js            Validación y cálculo de acumulados del histórico
    highlights.js         Series, ganadores y cambios entre lecturas
    share.js              Compartir enlaces, texto y descargas
    broadcast.js          Composición local de tarjetas PNG
    timer.js              Cuenta atrás y revisión de cierre
    format.js             Fechas, números, signos, etiquetas y nombres
    metrics.js            Categorías y denominadores de las estadísticas
    challenge.js          Arranque, rutas, presentación común y actualizaciones
    ui.js                 Elementos DOM, retratos, iconos y rangos
    board.js              Clasificación y ordenación de tablas
    profile.js            Ficha de jugador y evolución individual
    hall.js               Podios, trofeos y comparación de ediciones
    matchups.js           Lectura y visualización de enfrentamientos por campeón
    map.js                Mapa, filtros, zoom y línea temporal
    motion.js             Entradas, contadores, parallax y movimiento reducido
    weekly-data.js        Lectura de Rankings y posiciones por semana
    weekly-demo.js        Simulación semanal de carga opcional
    weekly.js             Componente semanal, selección y gráfico SVG
  assets/                 Retratos, mapa, tipografías y licencias existentes
    ranks/                Diez emblemas locales en orden de liga
  data/
    archive/              Partidas y rankings de SC1 y SC2, eventos de SC2
    Matches.csv           Plantilla de participaciones
    RankSnapshots.csv     Plantilla de capturas de liga y LP
    KillEvents.csv        Plantilla de eventos individuales
  tests/                  Pruebas de Node por área y regresiones de SC1 a SC3
  package.json            Módulos ES y comando de pruebas
  README.md               Instalación, operación y mantenimiento
```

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
- El agregado ya incluye una edición desde que empieza. Las partidas individuales aportan el detalle y nunca se vuelven a sumar al agregado. En la comprobación previa a SC3, la hoja devuelve 868 participaciones. El detalle local conserva 556 de SC1 y 292 de SC2 tras excluir 15 y 5 remakes. La diferencia de 20 coincide con esas exclusiones. Para igualar los recuentos, revisa el filtro de duración de la hoja agregada.
- El histórico intenta actualizarse cada minuto en curso y cada cinco minutos fuera del torneo. La vista individual activa consulta clasificación y estadísticas cada cinco minutos. La pestaña semanal consulta cada minuto mientras está abierta y visible. Las ediciones cerradas pueden usar copias locales. Las solicitudes evitan la caché del navegador, aunque Sheets puede tardar en republicar.
- Progresión Semanal se activa mediante `weeklyGid` o `weeklyURL`. El esquema actual incluye cuatro columnas de semana por métrica. Los huecos interrumpen la línea del gráfico. Una semana sin partidas queda sin puesto en las métricas de actividad.

## Cerrar una edición

1. Espera a que se incorporen todas las partidas que empezaron dentro del plazo. Confirma los resultados finales y exporta los CSV de partidas, capturas, eventos y semanas disponibles a `data/archive/`.
2. En su objeto de `js/config.js`, cambia `status` a `'closed'`. Conserva las cuentas, fechas, reglas, ajuste y rangos iniciales. Para SC3 conserva el formato de capturas y marca las filas definitivas como finales. Evita añadir `rankingFormat` a un CSV de capturas.
3. Enlaza las copias con rutas como `new URL('../data/archive/sc3-matches.csv', import.meta.url).href` en `matches`. Haz lo mismo con `ranks`, `events` y `weeklyURL` según corresponda. Si usas la copia semanal, retira `weeklyGid`. Si faltan eventos, deja `events` vacío.
4. Mantén una única entrada de la edición en `editions` y comprueba su etiqueta en el CSV de `historyURL`. El estado de cierre habilita el podio en el Salón de la Fama. El cambio de fecha por sí solo deja la edición en revisión.
5. Contrasta la primera posición, los empates, el podio y los totales históricos. Si no hay otra edición activa, la última cerrada será la portada.

## Añadir un Challenge 4 o posterior

1. Registra los jugadores nuevos en `players`, sus cuentas en `owners` y los iconos disponibles en `playerIcons`. Conserva los `playerId` existentes. Para más de una cuenta en una misma edición usa objetos de cuenta con identificadores y alias únicos.
2. Para una edición activa, toma la estructura de `sc3` y define un objeto independiente con `id` igual a `c4`, `name` igual a `Challenge 4`, `numeral` igual a `IV`, fechas, fuentes, reglas y `accounts` creadas con `liveAccounts('c4', listaDeRiotIds)`. Evita copiar las URL o rangos de la anterior. Usa `adjustment` numérico para puntuar por diferencial. Para clasificar por rango omítelo junto con `resetToIron`. La progresión semanal es opcional.
3. Para importar una edición ya cerrada con el formato antiguo, añade `closedEdition(4, listaDeRiotIds, { events: true, rankingFormat: 'points' })` al registro. Sus archivos serán `sc4-matches.csv`, `sc4-ranking.csv` y `sc4-events.csv`. Usa `'tier'` para el esquema de rango final de SC1 y `'points'` para el esquema de rango inicial y final de SC2. Omite `events` si falta el CSV.
4. Añade el objeto al final de `editions` en orden numérico y conserva como máximo una edición activa. Añade la etiqueta correspondiente, por ejemplo `SQC 4`, a la fuente histórica. El menú, las rutas y las tarjetas se generan desde el registro. Ajusta el título y las fechas estáticas de `index.html` para el instante previo al arranque de JavaScript.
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

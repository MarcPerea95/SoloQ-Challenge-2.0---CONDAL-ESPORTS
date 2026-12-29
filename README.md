# Condal Esports · SoloQ Challenge 2.0
## Fase 2 · Clasificación

Descomprime el ZIP y abre una terminal en la carpeta que contiene index.html. Ejecuta
`python -m http.server 8000` (en Windows también sirve `py -m http.server 8000`).
Abre http://localhost:8000/. Si no hay fuente de partidas configurada, la página principal abre la demostración automáticamente. El modo demo usa seis identidades sintéticas. Para publicar en GitHub Pages coloca el contenido en la raíz de la carpeta publicada. No requiere compilación. Pruebas con Node 22 o superior mediante `node --test`.

## Configuración en js/config.js

1. Sustituye el objeto players por un registro como `{p001:'Ana',p002:'Leo'}`. Conserva los identificadores al cambiar el nombre.
2. En cada edición declara accounts, por ejemplo `[{playerId:'p001',accountId:'a01',aliases:['Ana']}]`. En C3 asigna una sola cuenta por persona. Para los CSV de C3 usa siempre accountId. En el archivo puedes registrar varias cuentas y usar Player si falta accountId y el alias es inequívoco. Si un CSV antiguo solo trae un mismo alias para varias cuentas de una persona, asígnalo a una sola entrada o normaliza las cuentas en el extractor. Evita publicar PUUID y claves privadas.
3. En matches y ranks indica rutas relativas o enlaces CSV públicos de las pestañas correspondientes. Cada edición tiene sus propios archivos. Las plantillas de data contienen las cabeceras. Actualización cada cinco minutos para la página actual visible. KillEvents es el contrato reservado para otra fase. No se descargan eventos todavía.
4. Admite Result TRUE/FALSE, Champ numérico y Total Dmg contra campeones. Usa gameStartTimestamp en milisegundos Unix o ISO con zona horaria. La fecha sin hora solo se admite para el histórico sin límites horarios mediante Date en dd/mm/aaaa. Si hay varias partidas el mismo día sin hora se omite la racha de esa persona en esa edición. Time en minutos decimales se redondea a segundos si falta durationSeconds. Se conserva provisionalmente el mínimo de 180 segundos en C3. Para C1 y C2 configura minSeconds según las reglas originales.
5. Registra capturas en ranked Solo/Duo con queue RANKED_SOLO_5x5, status confirmed, tier en mayúsculas, division IV a I (vacía desde MASTER), lp y capturedAt con zona. Solo los rangos confirmados reciben puesto. El histórico usa el mejor cierre validado entre ediciones. Si hubo varias cuentas históricas deja una única captura final oficial por persona y edición.

## Cierre

El inicio se presupone el 7 de enero de 2027 a las 00:00 en Madrid. El límite exclusivo es el 1 de febrero a las 00:00 en Madrid (31 de enero a las 23:00 UTC). Importa el inicio efectivo de la partida. Conserva la hora exacta en el extractor y revisa que vuelva a consultar las partidas aún en curso al corte.

Tras la medianoche espera a que se procesen las últimas partidas válidas. Guarda el rango tras la última válida de cada cuenta y antes de que otra posterior modifique sus LP. Si ya hay partidas fuera de plazo, contrasta la captura con el historial o evidencia del jugador. Deja final vacío hasta verificar el dato. Una consulta diaria no permite reconstruir por sí sola el rango exacto del cierre. Solo marca final=TRUE para la captura validada.

Congela los CSV en data, actualiza sus rutas y cambia current.status a 'closed' tras la revisión. El archivo añadirá C3 automáticamente. El reloj por sí solo no lo incorpora. Mantén singleAccount para que C3 siga validando sus reglas originales.

## Alcance

Incluye fuentes CSV, identidades, validación, totales y ratios, ranking, ficha básica, temas, demostración e histórico aislado. La comparativa avanzada, trofeos, mapa de calor y gráficos de evolución corresponden a fases posteriores. Las imágenes de Data Dragon se sustituyen por iniciales cuando la red falla.

## Panel de la Fase 2

index.html utiliza js/challenge.js y challenge.css. archive.html conserva el diseño de la Fase 1. Para la demo de portada hay diez participantes de ejemplo. La demo de archivo usa otro conjunto de prueba independiente. El contador emplea el reloj del dispositivo y las fechas con zona de js/config.js.

Incluye profileIconId en RankSnapshots o en la cuenta de js/config.js. Es el entero del icono de invocador. Si la captura de rango confirmado no tiene icono se intenta el de configuración, y si falta se muestran las iniciales. La pestaña Estadísticas utiliza los campos disponibles en Matches. La demo de portada tiene valores simulados. Al conectar los CSV, la tabla y el podio comparten la misma clasificación.

Los assets de la demo se distribuyen localmente. Para otros campeones e iconos se consulta Data Dragon. Puedes guardar archivos de Riot en assets con los nombres Ahri.jpg (splash base), Ahri.png (retrato) o 12.png (icono de invocador). El catálogo local corresponde a 16.24.1. Las licencias de las fuentes están en assets. No hay credenciales en el frontend.

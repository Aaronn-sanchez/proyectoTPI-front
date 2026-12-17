import { TAM_TILE } from "../configs/constantes.js";
import { buscarCapa } from "./utilidadesLDtk.js";

// ¿Cómo se dibuja un tile cuyo tileset tiene un tamaño distinto al de la celda?
//   true  -> el tile se ajusta a la celda de la capa (p. ej. arte pintado a 32 px
//            en una capa de 16 px se reduce a 16 px en pantalla). Es el comportamiento
//            esperado para pintar a mayor resolución.
//   false -> el tile se dibuja a su tamaño de origen (32 px ocupan 32 px).
// Se confirma con la prueba de PRUEBA_ESCALA.md; si LDtk lo muestra distinto, se cambia acá.
const TILES_SE_AJUSTAN_A_LA_CELDA = true;

// Tamaño (px) de cada tile en la imagen del tileset.
// Sale de la definición del tileset en el JSON; si no está, usa el de la celda.
function tamTileDelTileset(escena, capa) {
    const def = escena.datosLDtk?.defs?.tilesets?.find(
        (t) => t.uid === capa.__tilesetDefUid
    );
    return def?.tileGridSize ?? capa.__gridSize ?? TAM_TILE;
}

function crearCapaTiles(escena, nivel, nombreCapa, claveTextura, prefijo, profundidad) {
    const capa = buscarCapa(nivel, nombreCapa);
    if (!capa) return;

    // gridTiles = tiles pintados a mano; autoLayerTiles = tiles que genera LDtk con reglas
    const tiles = [...(capa.gridTiles ?? []), ...(capa.autoLayerTiles ?? [])];
    if (!tiles.length) return;

    const textura = escena.textures.get(claveTextura);

    const tamOrigen = tamTileDelTileset(escena, capa);
    const tamCelda = capa.__gridSize ?? tamOrigen;
    const tamPantalla = TILES_SE_AJUSTAN_A_LA_CELDA ? tamCelda : tamOrigen;

    // Se suma el tamaño al nombre solo si no es el de siempre, así no choca con frames viejos
    const sufijo = tamOrigen === TAM_TILE ? "" : `_${tamOrigen}`;

    const desplazX = nivel.worldX + (capa.__pxTotalOffsetX ?? 0);
    const desplazY = nivel.worldY + (capa.__pxTotalOffsetY ?? 0);

    tiles.forEach((tile) => {
        const [srcX, srcY] = tile.src;
        const nombreFrame = `${prefijo}_${srcX}_${srcY}${sufijo}`;

        if (!textura.has(nombreFrame)) {
            textura.add(nombreFrame, 0, srcX, srcY, tamOrigen, tamOrigen);
        }

        const imagen = escena.add
            .image(tile.px[0] + desplazX, tile.px[1] + desplazY, claveTextura, nombreFrame)
            .setOrigin(0, 0)
            .setDepth(profundidad);

        if (tamPantalla !== tamOrigen) imagen.setDisplaySize(tamPantalla, tamPantalla);

        // LDtk guarda el espejado en bits: 1 = horizontal, 2 = vertical
        if (tile.f & 1) imagen.setFlipX(true);
        if (tile.f & 2) imagen.setFlipY(true);

        const opacidad = (capa.__opacity ?? 1) * (tile.a ?? 1);
        if (opacidad !== 1) imagen.setAlpha(opacidad);
    });
}

// "capas" es una lista como CAPAS_VISUALES: [{ capa, textura, prefijo, profundidad }]
export function crearCapasVisuales(escena, nivel, capas) {
    capas.forEach(({ capa, textura, prefijo, profundidad }) =>
        crearCapaTiles(escena, nivel, capa, textura, prefijo, profundidad)
    );
}
import { PROFUNDIDAD } from "../configs/constantes.js";

// src/game/sistemas/limitesSalas.js
const GROSOR = 64;
const TOL = 2; // tolerancia por si dos salas quedan a 1-2 px

// ¿hay otra sala cubriendo el punto (px, py)?
function hayVecina(niveles, sala, px, py) {
    return niveles.some((n) =>
        n !== sala &&
        px >= n.worldX - TOL && px < n.worldX + n.pxWid + TOL &&
        py >= n.worldY - TOL && py < n.worldY + n.pxHei + TOL
    );
}

// Recorre un borde de "longitud" px y devuelve los tramos [inicio, fin]
// donde NO hay vecina (o sea, donde va muro). "abierto(pos)" recibe el
// centro de cada paso.
function tramos(longitud, paso, abierto) {
    const res = [];
    let ini = null;
    for (let p = 0; p < longitud; p += paso) {
        const largo = Math.min(paso, longitud - p);
        const hayHueco = abierto(p + largo / 2);
        if (!hayHueco && ini === null) ini = p;
        if (hayHueco && ini !== null) { res.push([ini, p]); ini = null; }
    }
    if (ini !== null) res.push([ini, longitud]);
    return res;
}

function muro(escena, x, y, w, h) {
    return escena.matter.add.rectangle(x + w / 2, y + h / 2, w, h, {
        isStatic: true,
        friction: 0,
        label: "limite_sala",
    });
}

export function crearLimitesSalas(escena, niveles, paso = 16) {
    niveles.forEach((sala) => {
        const { worldX: x, worldY: y, pxWid: w, pxHei: h } = sala;

        // arriba
        tramos(w, paso, (o) => hayVecina(niveles, sala, x + o, y - 1))
            .forEach(([a, b]) => muro(escena, x + a, y - GROSOR, b - a, GROSOR));

        // abajo
        tramos(w, paso, (o) => hayVecina(niveles, sala, x + o, y + h + 1))
            .forEach(([a, b]) => muro(escena, x + a, y + h, b - a, GROSOR));

        // izquierda
        tramos(h, paso, (o) => hayVecina(niveles, sala, x - 1, y + o))
            .forEach(([a, b]) => muro(escena, x - GROSOR, y + a, GROSOR, b - a));

        // derecha
        tramos(h, paso, (o) => hayVecina(niveles, sala, x + w + 1, y + o))
            .forEach(([a, b]) => muro(escena, x + w, y + a, GROSOR, b - a));
    });
}
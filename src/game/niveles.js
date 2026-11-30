import TutorialBasico from "./escenas/TutorialBasico.js";
import ElCamalotal from "./escenas/ElCamalotal.js";
import El_Rio from "./escenas/El_Rio.js"

// Registro único de niveles jugables.
export const NIVELES = {
    0: {
        escena: TutorialBasico,
        clave: "tutorialBasico",
        nombre: "Tutorial básico",
    },

    1: {
        escena: ElCamalotal,
        clave: "elCamalotal",
        nombre: "El Camalotal",
    },
    2: {
        escena: El_Rio,
        clave: "El_Rio",
        nombre: "El Rio"
    }
};

export function obtenerNivel(id) {
    return NIVELES[id] ?? null;
}
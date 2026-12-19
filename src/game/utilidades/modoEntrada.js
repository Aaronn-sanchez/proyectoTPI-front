// Modos de entrada y reglas para resolverlos. Sin React.

export const MODOS = Object.freeze({
    AUTOMATICO: 'automatico',
    TACTIL: 'tactil',
    TECLADO: 'teclado',
    AMBOS: 'ambos',
});

export const LISTA_MODOS = [
    { id: MODOS.AUTOMATICO, nombre: 'Automático', descripcion: 'Muestra los botones si el dispositivo es táctil. El teclado siempre funciona.' },
    { id: MODOS.TACTIL, nombre: 'Táctil', descripcion: 'Solo botones en pantalla.' },
    { id: MODOS.TECLADO, nombre: 'Teclado', descripcion: 'Solo teclado, sin botones en pantalla.' },
    { id: MODOS.AMBOS, nombre: 'Ambos', descripcion: 'Botones en pantalla y teclado a la vez.' },
];

const CLAVE = 'cozzy_modo_entrada';
const POR_DEFECTO = MODOS.AUTOMATICO;

// Respaldo por si localStorage no está disponible (modo privado, bloqueado...)
let respaldo = POR_DEFECTO;
const oyentes = new Set();

const esModoValido = (valor) => Object.values(MODOS).includes(valor);

// ---------- Detección ----------
// maxTouchPoints: el dispositivo tiene pantalla táctil (incluye laptops táctiles).
// any-pointer: coarse: ALGÚN puntero es táctil. Se usa "any-pointer" y no "pointer",
// porque en una laptop táctil el puntero principal es el mouse (pointer: fine).
export function detectarTactil() {
    if (typeof window === 'undefined') return false;

    const hayPuntos = (navigator.maxTouchPoints ?? 0) > 0;
    const hayPunteroTactil = window.matchMedia?.('(any-pointer: coarse)').matches ?? false;

    return hayPuntos || hayPunteroTactil;
}

// ---------- Reglas ----------
// El teclado solo se desactiva si el usuario lo pide (modo "tactil").
// En automático nunca se bloquea: una laptop táctil conserva el teclado.
export function resolverModo(modo, hayTactil) {
    switch (modo) {
        case MODOS.TACTIL:
            return { mostrarTactil: true, tecladoActivo: false };
        case MODOS.TECLADO:
            return { mostrarTactil: false, tecladoActivo: true };
        case MODOS.AMBOS:
            return { mostrarTactil: true, tecladoActivo: true };
        case MODOS.AUTOMATICO:
        default:
            return { mostrarTactil: hayTactil, tecladoActivo: true };
    }
}

// ---------- Persistencia (localStorage) ----------
export function leerModo() {
    try {
        const guardado = localStorage.getItem(CLAVE);
        if (esModoValido(guardado)) return guardado;
    } catch {
        /* sin almacenamiento: se usa el respaldo */
    }
    return respaldo;
}

export function guardarModo(modo) {
    if (!esModoValido(modo)) return;

    respaldo = modo;
    try {
        localStorage.setItem(CLAVE, modo);
    } catch {
        /* sin almacenamiento: queda en memoria hasta recargar */
    }

    oyentes.forEach((aviso) => aviso());
}

// Para useSyncExternalStore: avisa de cambios hechos acá o en otra pestaña
export function suscribirModo(aviso) {
    oyentes.add(aviso);

    const alCambiarStorage = (e) => {
        if (e.key === CLAVE || e.key === null) aviso();
    };
    window.addEventListener('storage', alCambiarStorage);

    return () => {
        oyentes.delete(aviso);
        window.removeEventListener('storage', alCambiarStorage);
    };
}
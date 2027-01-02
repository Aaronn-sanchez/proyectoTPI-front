// x / y: centro del botón en % de la pantalla. tam: px. opacidad: 0 a 1.
export const DISPOSICION_POR_DEFECTO = {
    izquierda: { x: 8, y: 84, tam: 76, opacidad: 1 },
    derecha: { x: 20, y: 84, tam: 76, opacidad: 1 },
    saltar: { x: 92, y: 62, tam: 76, opacidad: 1 },
    bucear: { x: 92, y: 86, tam: 76, opacidad: 1 },
};

export const BOTONES = [
    { accion: 'izquierda', etiqueta: '◀' },
    { accion: 'derecha', etiqueta: '▶' },
    { accion: 'saltar', etiqueta: 'Salto' },
    { accion: 'bucear', etiqueta: 'Bucear' },
];

// Franja superior reservada para Menú, muertes y Panel QA
export const MARGEN_SUPERIOR = 60;

const CLAVE = 'cozzy_disposicion_tactil';
const oyentes = new Set();

function completar(guardada) {
    return Object.fromEntries(
        Object.entries(DISPOSICION_POR_DEFECTO).map(([accion, base]) => [
            accion,
            { ...base, ...guardada?.[accion] },
        ])
    );
}

function cargar() {
    try {
        return completar(JSON.parse(localStorage.getItem(CLAVE)));
    } catch {
        return completar(null);
    }
}

// Se cachea: useSyncExternalStore necesita la misma referencia entre renders
let actual = cargar();

export const leerDisposicion = () => actual;

export function guardarDisposicion(nueva) {
    actual = nueva;
    try {
        localStorage.setItem(CLAVE, JSON.stringify(nueva));
    } catch {
        /* sin almacenamiento: dura hasta recargar */
    }
    oyentes.forEach((aviso) => aviso());
}

export function suscribirDisposicion(aviso) {
    oyentes.add(aviso);
    return () => oyentes.delete(aviso);
}

// La usan el juego y el editor, así se ven igual. Nunca deja un botón afuera.
export function estiloBoton({ x, y, tam, opacidad }) {
    const m = tam / 2;
    return {
        position: 'absolute',
        left: `calc(clamp(calc(${m}px + env(safe-area-inset-left, 0px)), ${x}%, calc(100% - ${m}px - env(safe-area-inset-right, 0px))) - ${m}px)`,
        top: `calc(clamp(${m + MARGEN_SUPERIOR}px, ${y}%, calc(100% - ${m}px - env(safe-area-inset-bottom, 0px))) - ${m}px)`,
        width: tam,
        height: tam,
        fontSize: Math.round(tam * 0.23),
        opacity: opacidad,
    };
}
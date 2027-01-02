// x / y: centro del botón en % de la pantalla. tam: px. opacidad: 0 a 1.
const boton = (x, y) => ({ x, y, tam: 76, opacidad: 1 });

export const DISPOSICION_POR_DEFECTO = {
    carpincho: {
        izquierda: boton(8, 84),
        derecha: boton(20, 84),
        saltar: boton(92, 62),
        bucear: boton(92, 86),
    },
    benteveo: {
        izquierda: boton(8, 84),
        derecha: boton(20, 84),
        aletear: boton(92, 62),
        planear: boton(92, 86),
        modoSalto: 'boton', // 'boton' | 'zona'
        lado: 'derecha',    // lado de la zona de salto
    },
};

export const BOTONES = {
    carpincho: [
        { accion: 'izquierda', etiqueta: '◀' },
        { accion: 'derecha', etiqueta: '▶' },
        { accion: 'saltar', etiqueta: 'Salto' },
        { accion: 'bucear', etiqueta: 'Bucear' },
    ],
    benteveo: [
        { accion: 'izquierda', etiqueta: '◀' },
        { accion: 'derecha', etiqueta: '▶' },
        { accion: 'aletear', etiqueta: 'Salto' },
        { accion: 'planear', etiqueta: 'Planear' },
    ],
};

// Con la zona de salto, el botón de salto no se muestra
export function botonesVisibles(personaje, config) {
    return BOTONES[personaje].filter((b) => !(b.accion === 'aletear' && config.modoSalto === 'zona'));
}

// Franja superior reservada para Menú, muertes y Panel QA
export const MARGEN_SUPERIOR = 60;

const CLAVE = 'cozzy_disposicion_tactil';
const oyentes = new Set();

// Rellena con los valores por defecto todo lo que falte
function completar(guardada) {
    return Object.fromEntries(
        Object.entries(DISPOSICION_POR_DEFECTO).map(([personaje, base]) => [
            personaje,
            Object.fromEntries(
                Object.entries(base).map(([clave, valor]) => {
                    const previo = guardada?.[personaje]?.[clave];
                    return [clave, typeof valor === 'object' ? { ...valor, ...previo } : previo ?? valor];
                })
            ),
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

// Recibe lo que devuelve el servidor (null = valores por defecto)
export function sincronizarDisposicion(delServidor) {
    actual = completar(delServidor);
    try {
        localStorage.setItem(CLAVE, JSON.stringify(actual));
    } catch {
        /* sin almacenamiento: queda en memoria */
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
        fontSize: Math.round(tam * 0.22),
        opacity: opacidad,
    };
}


export const ACCIONES = {
    carpincho: [
        { id: 'izquierda', etiqueta: 'Mover a la izquierda' },
        { id: 'derecha', etiqueta: 'Mover a la derecha' },
        { id: 'saltar', etiqueta: 'Saltar' },
        { id: 'bucear', etiqueta: 'Bucear' },
    ],
    benteveo: [
        { id: 'izquierda', etiqueta: 'Mover a la izquierda' },
        { id: 'derecha', etiqueta: 'Mover a la derecha' },
        { id: 'aletear', etiqueta: 'Aletear' },
        { id: 'planear', etiqueta: 'Planear' },
    ],
};

// Se guardan directamente los nombres de las teclas de Phaser.
export const CONTROLES_POR_DEFECTO = {
    carpincho: {
        izquierda: 'LEFT',
        derecha: 'RIGHT',
        saltar: 'UP',
        bucear: 'DOWN',
    },
    benteveo: {
        izquierda: 'A',
        derecha: 'D',
        aletear: 'W',
        planear: 'S',
    },
};

// Escape queda reservado porque abre y cierra el menú de pausa.
export const TECLAS_RESERVADAS = ['ESC'];

// Convierte el nombre de Phaser en un texto legible.
export function nombreDeTecla(tecla) {
    if (!tecla) return 'Sin asignar';

    const nombres = {
        LEFT: '←',
        RIGHT: '→',
        UP: '↑',
        DOWN: '↓',
        SPACE: 'Espacio',
        ESC: 'Escape',
        SHIFT: 'Shift',
        CTRL: 'Ctrl',
        ALT: 'Alt',
        ENTER: 'Enter',
        TAB: 'Tab',
    };

    return nombres[tecla] ?? tecla;
}

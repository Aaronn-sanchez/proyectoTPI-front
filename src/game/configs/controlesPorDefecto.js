// Acciones por personaje, teclas por defecto y teclas reservadas.
// Se guardan con KeyboardEvent.code ("KeyA", "ArrowUp", "Space"):
// no dependen del idioma del teclado y Phaser las entiende (Phaser.Input.Keyboard.KeyCodes
// se resuelve en el paso 5 con un mapa code -> keyCode).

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

export const CONTROLES_POR_DEFECTO = {
    carpincho: { izquierda: 'ArrowLeft', derecha: 'ArrowRight', saltar: 'ArrowUp', bucear: 'ArrowDown' },
    benteveo: { izquierda: 'KeyA', derecha: 'KeyD', aletear: 'KeyW', planear: 'KeyS' },
};

// Teclas que el jugador no puede asignar (se usan en el paso 2).
// Escape abre/cierra la pausa en juego.jsx.
export const TECLAS_RESERVADAS = ['Escape'];

// Convierte un code en un texto legible para mostrar en pantalla.
export function nombreDeTecla(code) {
    if (!code) return 'Sin asignar';
    if (code.startsWith('Key')) return code.slice(3);
    if (code.startsWith('Digit')) return code.slice(5);
    const nombres = {
        ArrowLeft: '←', ArrowRight: '→', ArrowUp: '↑', ArrowDown: '↓',
        Space: 'Espacio', ShiftLeft: 'Shift izq.', ShiftRight: 'Shift der.',
        ControlLeft: 'Ctrl izq.', ControlRight: 'Ctrl der.', Enter: 'Enter', Tab: 'Tab',
    };
    return nombres[code] ?? code;
}
export const ACCIONES_TACTILES = ['izquierda', 'derecha', 'saltar', 'bucear'];

// Un solo objeto vive toda la partida: React lo escribe, la escena lo lee.
// Cada acción guarda los punteros (dedos) que la mantienen apretada, así
// soltar un dedo no corta la acción si otro sigue apretando.
export function crearAccionesEntrada() {
    const punteros = Object.fromEntries(
        ACCIONES_TACTILES.map((a) => [a, new Set()])
    );

    return {
        // Se modifica en el lugar (nunca se reemplaza el objeto)
        config: { tecladoActivo: true },

        presionar(accion, idPuntero = 'mouse') {
            punteros[accion]?.add(idPuntero);
        },

        soltar(accion, idPuntero = 'mouse') {
            punteros[accion]?.delete(idPuntero);
        },

        soltarTodo() {
            Object.values(punteros).forEach((s) => s.clear());
        },

        estaPresionada(accion) {
            return (punteros[accion]?.size ?? 0) > 0;
        },
    };
}

// Devuelve { accion: { isDown } } combinando teclado y táctil.
// El carpincho solo lee isDown, así que no hay que tocar su lógica.
export function combinarTeclas(teclas, entrada) {
    return Object.fromEntries(
        Object.entries(teclas).map(([accion, tecla]) => [
            accion,
            {
                get isDown() {
                    return (
                        (entrada.config.tecladoActivo && tecla.isDown) ||
                        entrada.estaPresionada(accion)
                    );
                },
            },
        ])
    );
}
import Phaser from 'phaser';

export const ACCIONES_TACTILES = ['izquierda', 'derecha', 'saltar', 'bucear', 'aletear', 'planear'];

// Un solo objeto vive toda la partida: React lo escribe, la escena lo lee.
// Cada acción guarda los punteros (dedos) que la mantienen apretada, así
// soltar un dedo no corta la acción si otro sigue apretando.
export function crearAccionesEntrada() {
    const punteros = Object.fromEntries(
        ACCIONES_TACTILES.map((a) => [a, new Set()])
    );
    // Toques nuevos sin leer: no se pierde un toque más corto que un frame
    const pulsaciones = new Set();
    const oyentes = new Set();
    let enAgua = false;
    let fantasma = false;
    let personaje = 'carpincho';

    const avisar = () => oyentes.forEach((aviso) => aviso());

    function soltarTodo() {
        Object.values(punteros).forEach((s) => s.clear());
        pulsaciones.clear();
    }

    return {
        // Se modifica en el lugar (nunca se reemplaza el objeto)
        config: { tecladoActivo: true },

        presionar(accion, idPuntero = 'mouse') {
            if (!punteros[accion] || punteros[accion].has(idPuntero)) return;
            punteros[accion].add(idPuntero);
            pulsaciones.add(accion);
        },

        soltar(accion, idPuntero = 'mouse') {
            punteros[accion]?.delete(idPuntero);
        },

        soltarTodo,

        estaPresionada(accion) {
            return (punteros[accion]?.size ?? 0) > 0;
        },

        // true una sola vez por cada toque
        consumirPulsacion(accion) {
            return pulsaciones.delete(accion);
        },

        // ---- Estado del agua (lo escribe la escena, lo lee React) ----
        getEnAgua: () => enAgua,

        setEnAgua(valor) {
            if (valor === enAgua) return;
            enAgua = valor;
            // Si sale del agua con "bucear" apretado, se suelta solo
            if (!valor) punteros.bucear.clear();
            avisar();
        },

        // ---- Modo fantasma ----
        getFantasma: () => fantasma,

        setFantasma(valor) {
            if (valor === fantasma) return;
            fantasma = valor;
            soltarTodo();
            avisar();
        },

        // ---- Personaje del nivel ----
        getPersonaje: () => personaje,

        setPersonaje(valor) {
            if (valor === personaje) return;
            personaje = valor;
            soltarTodo();
            avisar();
        },

        // Para useSyncExternalStore
        suscribir(aviso) {
            oyentes.add(aviso);
            return () => oyentes.delete(aviso);
        },

        // Suelta un dedo de TODAS las acciones (por si el contenedor perdió el rastro)
        soltarPuntero(idPuntero) {
            Object.values(punteros).forEach((s) => s.delete(idPuntero));
        },
    };
}

// Devuelve { accion: { isDown, justDown() } } combinando teclado y táctil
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
                justDown() {
                    // Se leen las dos siempre, para que ninguna quede pendiente
                    const teclado = Phaser.Input.Keyboard.JustDown(tecla);
                    const toque = entrada.consumirPulsacion(accion);
                    return (entrada.config.tecladoActivo && teclado) || toque;
                },
            },
        ])
    );
}

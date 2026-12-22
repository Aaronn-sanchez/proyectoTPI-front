export const ACCIONES_TACTILES = ['izquierda', 'derecha', 'saltar', 'bucear'];

// Un solo objeto vive toda la partida: React lo escribe, la escena lo lee.
// Cada acción guarda los punteros (dedos) que la mantienen apretada, así
// soltar un dedo no corta la acción si otro sigue apretando.
export function crearAccionesEntrada() {
    const punteros = Object.fromEntries(
        ACCIONES_TACTILES.map((a) => [a, new Set()])
    );
    const oyentes = new Set();
    let enAgua = false;
    let fantasma = false;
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

        // ---- Estado del agua (lo escribe la escena, lo lee React) ----
        getEnAgua() {
            return enAgua;
        },

        setEnAgua(valor) {
            if (valor === enAgua) return;
            enAgua = valor;

            // Si sale del agua con "bucear" apretado, se suelta solo
            if (!valor) punteros.bucear.clear();

            oyentes.forEach((aviso) => aviso());
        },

        // ---- Modo fantasma (lo escribe la escena, lo lee React) ----
        getFantasma() {
            return fantasma;
        },

        setFantasma(valor) {
            if (valor === fantasma) return;
            fantasma = valor;

            // Al cambiar de controles, no puede quedar nada apretado
            Object.values(punteros).forEach((s) => s.clear());

            oyentes.forEach((aviso) => aviso());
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
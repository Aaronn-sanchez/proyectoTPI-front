import { useEffect, useState, useSyncExternalStore } from 'react';
import {
    MODOS,
    detectarTactil,
    guardarModo,
    leerModo,
    resolverModo,
    suscribirModo,
} from '../game/utilidades/modoEntrada.js';

export default function useModoEntrada() {
    // El modo vive fuera de React (localStorage), así todos los componentes
    // que usen este hook ven el mismo valor y se actualizan juntos.
    const modo = useSyncExternalStore(suscribirModo, leerModo, () => MODOS.AUTOMATICO);

    const [hayTactil, setHayTactil] = useState(detectarTactil);

    // La capacidad táctil puede cambiar (se conecta una tablet, se pliega una 2 en 1...)
    useEffect(() => {
        const consulta = window.matchMedia?.('(any-pointer: coarse)');
        if (!consulta) return;

        const alCambiar = () => setHayTactil(detectarTactil());
        consulta.addEventListener('change', alCambiar);
        return () => consulta.removeEventListener('change', alCambiar);
    }, []);

    // Respaldo: si el dispositivo dijo no tener táctil pero llega un toque real, se corrige
    useEffect(() => {
        if (hayTactil) return;

        const alTocar = (e) => {
            if (e.pointerType === 'touch') setHayTactil(true);
        };
        window.addEventListener('pointerdown', alTocar, { passive: true });
        return () => window.removeEventListener('pointerdown', alTocar);
    }, [hayTactil]);

    const { mostrarTactil, tecladoActivo } = resolverModo(modo, hayTactil);

    return { modo, setModo: guardarModo, hayTactil, mostrarTactil, tecladoActivo };
}
import { useSyncExternalStore } from 'react';

// Solo pantallas táctiles: una ventana angosta en PC no muestra el aviso
const CONSULTA = '(orientation: portrait) and (max-width: 1024px) and (pointer: coarse)';

function suscribir(aviso) {
    const media = window.matchMedia(CONSULTA);
    media.addEventListener('change', aviso);
    return () => media.removeEventListener('change', aviso);
}

export default function useVertical() {
    return useSyncExternalStore(suscribir, () => window.matchMedia(CONSULTA).matches);
}

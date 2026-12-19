export async function entrarPantallaCompleta() {
    if (document.fullscreenElement || document.webkitFullscreenElement) return;

    const el = document.documentElement;
    try {
        if (el.requestFullscreen) await el.requestFullscreen();
        else if (el.webkitRequestFullscreen) el.webkitRequestFullscreen();

        // Android: fija orientación horizontal
        await screen.orientation?.lock?.('landscape').catch(() => { });

        // Chrome/Edge: que Esc abra tu pausa en vez de salir de pantalla completa
        await navigator.keyboard?.lock?.(['Escape']).catch(() => { });
    } catch {
        /* el navegador lo rechazó: se juega igual */
    }
}

export function salirPantallaCompleta() {
    if (document.fullscreenElement) document.exitFullscreen().catch(() => { });
    navigator.keyboard?.unlock?.();
}
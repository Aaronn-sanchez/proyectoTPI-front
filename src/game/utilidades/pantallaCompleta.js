async function bloquearEscape() {
    try {
        await navigator.keyboard?.lock?.(['Escape']);
    } catch {
        /* no soportado: Esc saldrá de pantalla completa */
    }
}

export async function entrarPantallaCompleta() {
    if (document.fullscreenElement || document.webkitFullscreenElement) return;

    const el = document.documentElement;
    try {
        if (el.requestFullscreen) await el.requestFullscreen();
        else if (el.webkitRequestFullscreen) el.webkitRequestFullscreen();

        await screen.orientation?.lock?.('landscape').catch(() => { });
        await bloquearEscape();
    } catch {
        /* el navegador lo rechazó: se juega igual */
    }
}

export function salirPantallaCompleta() {
    if (document.fullscreenElement) document.exitFullscreen().catch(() => { });
    navigator.keyboard?.unlock?.();
}

// Si el usuario sale con F11 y vuelve a entrar, se vuelve a bloquear Esc
document.addEventListener('fullscreenchange', () => {
    if (document.fullscreenElement) bloquearEscape();
    else navigator.keyboard?.unlock?.();
});
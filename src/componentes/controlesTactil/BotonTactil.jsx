// Botón solo visual: el contenedor decide qué dedo toca qué botón.
export default function BotonTactil({
    accion,
    etiqueta,
    className = '',
    disabled = false,
    activo = false,
    style
}) {
    return (
        <button
            type="button"
            data-accion={disabled ? undefined : accion}
            className={`boton-tactil ${className} ${activo ? 'boton-tactil--activo' : ''}`}
            disabled={disabled}
            aria-label={etiqueta}
            tabIndex={-1}
        >
            {etiqueta}
        </button>
    );
}
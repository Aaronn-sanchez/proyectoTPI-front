// Botón solo visual: el contenedor decide qué dedo toca qué botón.
export default function BotonTactil({
    accion,
    etiqueta,
    className = '',
    style,
    disabled = false,
    activo = false,
}) {
    return (
        <button
            type="button"
            data-accion={disabled ? undefined : accion}
            className={`boton-tactil ${className} ${activo ? 'boton-tactil--activo' : ''}`}
            style={style}
            disabled={disabled}
            aria-label={etiqueta}
            tabIndex={-1}
        >
            {etiqueta}
        </button>
    );
}
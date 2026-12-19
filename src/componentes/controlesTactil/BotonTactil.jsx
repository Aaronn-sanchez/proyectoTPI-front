import { useRef } from 'react';

// Botón genérico: mantiene una acción mientras algún dedo lo toca.
export default function BotonTactil({
    entrada,
    accion,
    etiqueta,
    className = '',
    disabled = false,
}) {
    const activos = useRef(new Set());

    function soltar(e) {
        if (!activos.current.delete(e.pointerId)) return;
        entrada.soltar(accion, e.pointerId);
        e.currentTarget.classList.toggle('boton-tactil--activo', activos.current.size > 0);
    }

    function presionar(e) {
        if (disabled) return;
        e.preventDefault();
        e.stopPropagation(); // la zona de salto de la etapa 4 no debe contarlo doble

        e.currentTarget.setPointerCapture?.(e.pointerId);
        activos.current.add(e.pointerId);
        entrada.presionar(accion, e.pointerId);
        e.currentTarget.classList.add('boton-tactil--activo');
    }

    // Si el botón se desactiva con un dedo encima, hay que limpiar los punteros locales
    if (disabled && activos.current.size > 0) {
        activos.current.forEach((id) => entrada.soltar(accion, id));
        activos.current.clear();
    }

    return (
        <button
            type="button"
            className={`boton-tactil ${className}`}
            disabled={disabled}
            aria-label={etiqueta}
            onPointerDown={presionar}
            onPointerUp={soltar}
            onPointerCancel={soltar}
            onLostPointerCapture={soltar}
            onContextMenu={(e) => e.preventDefault()}
        >
            {etiqueta}
        </button>
    );
}
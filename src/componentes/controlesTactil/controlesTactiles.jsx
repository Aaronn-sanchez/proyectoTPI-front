import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import BotonTactil from './BotonTactil.jsx';
import './controlesTactiles.css';

// Acción que hay bajo el dedo (o null)
function accionEn(x, y) {
    const el = document.elementFromPoint(x, y);
    return el?.closest?.('[data-accion]')?.dataset.accion ?? null;
}

export default function ControlesTactiles({ entrada }) {
    const enAgua = useSyncExternalStore(entrada.suscribir, entrada.getEnAgua);

    // pointerId -> acción que ese dedo tiene apretada
    const dedos = useRef(new Map());
    // Acciones con al menos un dedo (para el efecto visual)
    const [activas, setActivas] = useState({});

    function refrescarVisual() {
        const nuevo = {};
        dedos.current.forEach((accion) => { nuevo[accion] = true; });
        setActivas(nuevo);
    }

    function mover(id, accionNueva) {
        const actual = dedos.current.get(id) ?? null;
        if (actual === accionNueva) return;

        if (actual) entrada.soltar(actual, id);

        if (accionNueva) {
            entrada.presionar(accionNueva, id);
            dedos.current.set(id, accionNueva);
        } else {
            dedos.current.delete(id);
        }
        refrescarVisual();
    }

    function alPresionar(e) {
        const accion = accionEn(e.clientX, e.clientY);
        if (!accion) return;

        e.preventDefault();
        e.stopPropagation(); // la zona de salto de la etapa 4 no debe contarlo doble

        // Sin captura implícita: así el dedo puede pasar de un botón a otro
        e.currentTarget.releasePointerCapture?.(e.pointerId);
        mover(e.pointerId, accion);
    }

    function alMover(e) {
        // Solo los dedos que empezaron en un botón
        if (!dedos.current.has(e.pointerId)) return;
        mover(e.pointerId, accionEn(e.clientX, e.clientY));
    }

    function alSoltar(e) {
        dedos.current.delete(e.pointerId);
        entrada.soltarPuntero?.(e.pointerId);
        refrescarVisual();
    }

    // Si un dedo se levanta fuera del overlay, igual hay que soltarlo
    useEffect(() => {
        const alTerminar = (e) => {
            if (!dedos.current.has(e.pointerId)) return;
            alSoltar(e);
        };
        const alMoverGlobal = (e) => {
            if (!dedos.current.has(e.pointerId)) return;
            mover(e.pointerId, accionEn(e.clientX, e.clientY));
        };

        window.addEventListener('pointerup', alTerminar);
        window.addEventListener('pointercancel', alTerminar);
        window.addEventListener('pointermove', alMoverGlobal);

        return () => {
            window.removeEventListener('pointerup', alTerminar);
            window.removeEventListener('pointercancel', alTerminar);
            window.removeEventListener('pointermove', alMoverGlobal);
            entrada.soltarTodo();
        };
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [entrada]);

    // Si Bucear se apaga con un dedo encima, se limpia
    useEffect(() => {
        if (enAgua) return;
        dedos.current.forEach((accion, id) => {
            if (accion === 'bucear') dedos.current.delete(id);
        });
        refrescarVisual();
    }, [enAgua]);

    return (
        <div
            className="controles-tactiles"
            onPointerDown={alPresionar}
            onPointerMove={alMover}
            onPointerUp={alSoltar}
            onPointerCancel={alSoltar}
            onContextMenu={(e) => e.preventDefault()}
        >
            <div className="controles-tactiles__zona controles-tactiles__zona--izquierda">
                <BotonTactil accion="izquierda" etiqueta="◀" activo={activas.izquierda} />
                <BotonTactil accion="derecha" etiqueta="▶" activo={activas.derecha} />
            </div>

            <div className="controles-tactiles__zona controles-tactiles__zona--derecha">
                <BotonTactil accion="saltar" etiqueta="Salto" className="boton-tactil--redondo" activo={activas.saltar} />
                <BotonTactil
                    accion="bucear"
                    etiqueta="Bucear"
                    className="boton-tactil--redondo"
                    disabled={!enAgua}
                    activo={activas.bucear}
                />
            </div>
        </div>
    );
}
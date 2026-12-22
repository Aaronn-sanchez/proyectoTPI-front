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

    const fantasma = useSyncExternalStore(entrada.suscribir, entrada.getFantasma);

    // pointerId -> acción que ese dedo tiene apretada
    const dedos = useRef(new Map());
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

    function soltarDedo(id) {
        if (!dedos.current.has(id)) return;
        dedos.current.delete(id);
        entrada.soltarPuntero(id);
        refrescarVisual();
    }

    function alPresionar(e) {
        const accion = accionEn(e.clientX, e.clientY);
        if (!accion) return;

        e.preventDefault();
        e.stopPropagation(); // la zona de salto (etapa 4) no debe contarlo doble

        // En táctil el navegador captura el puntero en el botón tocado:
        // hay que liberarlo ahí (e.target), no en el contenedor
        e.target.releasePointerCapture?.(e.pointerId);
        mover(e.pointerId, accion);
    }

    // El seguimiento del dedo va en window: funciona aunque el dedo salga de los botones
    useEffect(() => {
        const alMover = (e) => {
            if (!dedos.current.has(e.pointerId)) return;
            mover(e.pointerId, accionEn(e.clientX, e.clientY));
        };
        const alTerminar = (e) => soltarDedo(e.pointerId);

        window.addEventListener('pointermove', alMover);
        window.addEventListener('pointerup', alTerminar);
        window.addEventListener('pointercancel', alTerminar);

        return () => {
            window.removeEventListener('pointermove', alMover);
            window.removeEventListener('pointerup', alTerminar);
            window.removeEventListener('pointercancel', alTerminar);
            entrada.soltarTodo();
        };
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [entrada]);

    // Al cambiar de modo fantasma los botones son otros: se limpia todo
    useEffect(() => {
        dedos.current.clear();
        refrescarVisual();
    }, [fantasma]);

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
            onContextMenu={(e) => e.preventDefault()}
        >
            {fantasma ? (
                <div className="controles-tactiles__zona controles-tactiles__zona--izquierda">
                    <div className="cruceta">
                        <BotonTactil accion="saltar" etiqueta="▲" className="cruceta__arriba" activo={activas.saltar} />
                        <BotonTactil accion="izquierda" etiqueta="◀" className="cruceta__izquierda" activo={activas.izquierda} />
                        <BotonTactil accion="derecha" etiqueta="▶" className="cruceta__derecha" activo={activas.derecha} />
                        <BotonTactil accion="bucear" etiqueta="▼" className="cruceta__abajo" activo={activas.bucear} />
                    </div>
                </div>
            ) : (
                <>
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
                </>
            )}
        </div>
    );
}
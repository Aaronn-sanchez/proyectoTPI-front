import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import BotonTactil from './BotonTactil.jsx';
import {
    botonesVisibles, estiloBoton, leerDisposicion, suscribirDisposicion,
} from '../../game/utilidades/disposicionTactil.js';
import './controlesTactiles.css';

// Acción del botón que hay bajo el dedo (o null). La zona de salto no cuenta acá.
function accionEn(x, y) {
    const el = document.elementFromPoint(x, y);
    return el?.closest?.('[data-accion]')?.dataset.accion ?? null;
}

export default function ControlesTactiles({ entrada }) {
    const enAgua = useSyncExternalStore(entrada.suscribir, entrada.getEnAgua);
    const fantasma = useSyncExternalStore(entrada.suscribir, entrada.getFantasma);
    const personaje = useSyncExternalStore(entrada.suscribir, entrada.getPersonaje);
    const config = useSyncExternalStore(suscribirDisposicion, leerDisposicion)[personaje];

    // pointerId -> acción que ese dedo tiene apretada
    const dedos = useRef(new Map());
    const [activas, setActivas] = useState({});

    // Señales visuales de los toques en la zona
    const [toques, setToques] = useState([]);
    const contador = useRef(0);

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

    // Un toque en la zona es un solo aleteo, aunque el dedo quede apoyado
    function tocarZona(e) {
        entrada.presionar('aletear', e.pointerId);
        entrada.soltar('aletear', e.pointerId);

        const r = e.target.getBoundingClientRect();
        contador.current += 1;
        const toque = { id: contador.current, x: e.clientX - r.left, y: e.clientY - r.top };
        setToques((t) => [...t, toque]);
    }

    function alPresionar(e) {
        // Los botones están encima de la zona, así que tienen prioridad
        const accion = accionEn(e.clientX, e.clientY);
        const enZona = Boolean(e.target.dataset.zona);
        if (!accion && !enZona) return;

        e.preventDefault();
        e.stopPropagation();

        // En táctil el navegador captura el puntero en el elemento tocado
        e.target.releasePointerCapture?.(e.pointerId);

        if (accion) mover(e.pointerId, accion);
        else tocarZona(e);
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

    // Si cambian los botones (fantasma o personaje), se limpia todo
    useEffect(() => {
        dedos.current.clear();
        refrescarVisual();
    }, [fantasma, personaje]);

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
                    {/* La zona va primero: queda debajo de los botones */}
                    {config.modoSalto === 'zona' && (
                        <div
                            className={`zona-salto zona-salto--${config.lado}`}
                            data-zona="salto"
                        >
                            {toques.map((t) => (
                                <span
                                    key={t.id}
                                    className="zona-salto__toque"
                                    style={{ left: t.x, top: t.y }}
                                    onAnimationEnd={() => setToques((lista) => lista.filter((x) => x.id !== t.id))}
                                />
                            ))}
                        </div>
                    )}

                    {botonesVisibles(personaje, config).map(({ accion, etiqueta }) => (
                        <BotonTactil
                            key={accion}
                            accion={accion}
                            etiqueta={etiqueta}
                            className="boton-tactil--redondo"
                            style={estiloBoton(config[accion])}
                            disabled={accion === 'bucear' && !enAgua}
                            activo={activas[accion]}
                        />
                    ))}
                </>
            )}
        </div>
    );
}

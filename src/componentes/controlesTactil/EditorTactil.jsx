import { useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
    DISPOSICION_POR_DEFECTO, MARGEN_SUPERIOR,
    botonesVisibles, estiloBoton, leerDisposicion,
} from '../../game/utilidades/disposicionTactil.js';
import './controlesTactiles.css';

const limitar = (v, min, max) => Math.min(max, Math.max(min, v));

export default function EditorTactil({ personaje, onGuardar, onCerrar }) {
    const [borrador, setBorrador] = useState(() => leerDisposicion()[personaje]);
    const [elegido, setElegido] = useState('izquierda');
    const area = useRef(null);
    const arrastre = useRef(null);

    function cambiar(accion, cambios) {
        setBorrador((b) => ({ ...b, [accion]: { ...b[accion], ...cambios } }));
    }

    // Vuelve posiciones y tamaños, sin cambiar la variante de salto ni el lado
    function restablecer() {
        const base = DISPOSICION_POR_DEFECTO[personaje];
        setBorrador((b) => ({
            ...base,
            ...(personaje === 'benteveo' && { modoSalto: b.modoSalto, lado: b.lado }),
        }));
    }

    function tomar(e, accion) {
        const r = e.currentTarget.getBoundingClientRect();
        // Distancia del dedo al centro, para que el botón no salte
        arrastre.current = {
            id: e.pointerId,
            dx: e.clientX - (r.left + r.width / 2),
            dy: e.clientY - (r.top + r.height / 2),
        };
        e.currentTarget.setPointerCapture(e.pointerId);
        setElegido(accion);
    }

    function mover(e, accion) {
        const a = arrastre.current;
        if (!a || a.id !== e.pointerId) return;

        const { left, top, width, height } = area.current.getBoundingClientRect();
        const m = borrador[accion].tam / 2;

        cambiar(accion, {
            x: limitar(e.clientX - a.dx - left, m, width - m) / width * 100,
            y: limitar(e.clientY - a.dy - top, m + MARGEN_SUPERIOR, height - m) / height * 100,
        });
    }

    const soltar = () => { arrastre.current = null; };
    const boton = borrador[elegido];

    return createPortal(
        <div className="editor-tactil" ref={area} role="dialog" aria-modal="true" aria-label="Editor de botones">
            {borrador.modoSalto === 'zona' && (
                <div className={`zona-salto zona-salto--${borrador.lado} zona-salto--editor`}>
                    Zona de salto
                </div>
            )}

            <div className="editor-tactil__barra">
                <button type="button" onClick={onCerrar}>Cancelar</button>
                <button type="button" onClick={restablecer}>Restablecer</button>

                <label>
                    Tamaño
                    <input type="range" min="52" max="120" value={boton.tam}
                        onChange={(e) => cambiar(elegido, { tam: Number(e.target.value) })} />
                </label>
                <label>
                    Opacidad
                    <input type="range" min="30" max="100" value={Math.round(boton.opacidad * 100)}
                        onChange={(e) => cambiar(elegido, { opacidad: Number(e.target.value) / 100 })} />
                </label>

                <button type="button" className="editor-tactil__guardar"
                    onClick={() => { onGuardar(personaje, borrador); onCerrar(); }}>
                    Guardar
                </button>
            </div>

            {botonesVisibles(personaje, borrador).map(({ accion, etiqueta }) => (
                <button
                    key={accion}
                    type="button"
                    className={`boton-tactil boton-tactil--redondo ${elegido === accion ? 'boton-tactil--elegido' : ''}`}
                    style={{ ...estiloBoton(borrador[accion]), transition: 'none' }}
                    onPointerDown={(e) => tomar(e, accion)}
                    onPointerMove={(e) => mover(e, accion)}
                    onPointerUp={soltar}
                    onPointerCancel={soltar}
                >
                    {etiqueta}
                </button>
            ))}
        </div>,
        document.body
    );
}


import { useEffect, useState } from 'react';
import {
    ACCIONES,
    CONTROLES_POR_DEFECTO,
    TECLAS_RESERVADAS,
    nombreDeTecla,
} from '../../game/configs/controlesPorDefecto';
import './controles.css';

const PERSONAJES = [
    { id: 'carpincho', nombre: 'Carpincho' },
    { id: 'benteveo', nombre: 'Benteveo' },
];


function convertirATeclaPhaser(codigo) {
    const equivalencias = {
        ArrowLeft: 'LEFT',
        ArrowRight: 'RIGHT',
        ArrowUp: 'UP',
        ArrowDown: 'DOWN',
        Space: 'SPACE',
        Escape: 'ESC',
        ShiftLeft: 'SHIFT',
        ShiftRight: 'SHIFT',
        Enter: 'ENTER',
        Tab: 'TAB',
        Backspace: 'BACKSPACE',
    };

    if (equivalencias[codigo]) {
        return equivalencias[codigo];
    }

    // Letras: KeyA -> A
    if (/^Key[A-Z]$/.test(codigo)) {
        return codigo.slice(3);
    }

    // Números: Digit1 -> ONE
    if (/^Digit[0-9]$/.test(codigo)) {
        const numeros = [
            'ZERO', 'ONE', 'TWO', 'THREE', 'FOUR',
            'FIVE', 'SIX', 'SEVEN', 'EIGHT', 'NINE',
        ];

        return numeros[Number(codigo.slice(5))];
    }

    // Teclas de función: F1, F2, etc.
    if (/^F([1-9]|1[0-2])$/.test(codigo)) {
        return codigo;
    }

    return null;
}


// Acciones que pueden compartir una misma tecla
const ACCIONES_COMPATIBLES = {
    benteveo: [['aletear', 'planear']],
};

function sonCompatibles(personaje, accionA, accionB) {
    return (ACCIONES_COMPATIBLES[personaje] ?? []).some(
        ([a, b]) =>
            (a === accionA && b === accionB) ||
            (a === accionB && b === accionA)
    );
}

// Convierte KeyboardEvent.code al nombre de tecla de Phaser.
function convertirCodigoPhaser(code) {
    if (code.startsWith('Key')) {
        return code.slice(3).toUpperCase();
    }

    if (code.startsWith('Digit')) {
        const numeros = [
            'ZERO', 'ONE', 'TWO', 'THREE', 'FOUR',
            'FIVE', 'SIX', 'SEVEN', 'EIGHT', 'NINE',
        ];

        return numeros[Number(code.slice(5))] ?? null;
    }

    const equivalencias = {
        ArrowLeft: 'LEFT',
        ArrowRight: 'RIGHT',
        ArrowUp: 'UP',
        ArrowDown: 'DOWN',
        Space: 'SPACE',
        Escape: 'ESC',
        ShiftLeft: 'SHIFT',
        ShiftRight: 'SHIFT',
        Enter: 'ENTER',
        Tab: 'TAB',
        Backspace: 'BACKSPACE',
        Delete: 'DELETE',
        Insert: 'INSERT',
        Home: 'HOME',
        End: 'END',
        PageUp: 'PAGE_UP',
        PageDown: 'PAGE_DOWN',
        CapsLock: 'CAPS_LOCK',
        Pause: 'PAUSE',
    };

    return equivalencias[code] ?? null;
}

export default function ControlesPersonaje({
    nombrePerfil = null,
    controles = CONTROLES_POR_DEFECTO,
    onGuardar = () => { },
}) {
    const [personaje, setPersonaje] = useState('carpincho');
    const [accionActiva, setAccionActiva] = useState(null);
    const [mensaje, setMensaje] = useState('');

    function cambiarPersonaje(id) {
        setPersonaje(id);
        setAccionActiva(null);
        setMensaje('');
    }

    useEffect(() => {
        if (!accionActiva) return;

        function capturarTecla(evento) {
            // Escape cancela la asignación

            // Escape cancela la asignación
            if (evento.code === 'Escape') {
                evento.preventDefault();
                setAccionActiva(null);
                setMensaje('Asignación cancelada.');
                return;
            }

            // Ignoramos combinaciones con Ctrl, Alt o Windows/Mac
            if (
                evento.ctrlKey ||
                evento.altKey ||
                evento.metaKey ||
                !evento.code
            ) {
                return;
            }

            evento.preventDefault();

            // Convertimos el código del navegador al nombre de Phaser
            const teclaPhaser = convertirATeclaPhaser(evento.code);

            if (!teclaPhaser) {
                setMensaje('Esa tecla no está disponible para asignar.');
                return;
            }

            // Comprobamos si es una tecla reservada
            if (TECLAS_RESERVADAS.includes(teclaPhaser)) {
                setMensaje(`La tecla ${teclaPhaser} está reservada.`);
                return;
            }

            const controlesActuales =
                controles[personaje] ?? CONTROLES_POR_DEFECTO[personaje];

            // Comprobamos si la tecla ya está asignada
            const repetida = ACCIONES[personaje].some(({ id }) => {
                if (id === accionActiva) return false;

                return (
                    controlesActuales[id] === teclaPhaser &&
                    !sonCompatibles(personaje, accionActiva, id)
                );
            });

            if (repetida) {
                setMensaje('Esa tecla ya está asignada a otra acción.');
                return;
            }

            // Creamos una nueva configuración sin modificar la original
            const nuevosControles = {
                ...controlesActuales,
                [accionActiva]: teclaPhaser,
            };

            setAccionActiva(null);
            setMensaje('');

            // Enviamos los cambios al componente principal
            onGuardar(personaje, nuevosControles);
        }

        window.addEventListener('keydown', capturarTecla);

        return () => {
            window.removeEventListener('keydown', capturarTecla);
        };
    }, [accionActiva, personaje, controles, onGuardar]);

    return (
        <main className="contenedor-ajustes controles">
            <h1>Controles</h1>

            <p className="subtitulo-perfiles">
                {nombrePerfil
                    ? `Perfil activo: ${nombrePerfil}`
                    : 'Sin perfil elegido: controles por defecto'}
            </p>

            <div className="contenedor-idiomas" role="tablist" aria-label="Personaje">
                {PERSONAJES.map((p) => (
                    <button
                        key={p.id}
                        type="button"
                        role="tab"
                        aria-selected={personaje === p.id}
                        className={`btn-idioma ${personaje === p.id ? 'btn-idioma--activo' : ''}`}
                        onClick={() => cambiarPersonaje(p.id)}
                    >
                        {p.nombre}
                    </button>
                ))}
            </div>

            <section className="seccion-ajuste" role="tabpanel">
                {ACCIONES[personaje].map((accion) => {
                    const activa = accionActiva === accion.id;

                    return (
                        <div className="fila-control" key={accion.id}>
                            <span className="fila-control__accion">
                                {accion.etiqueta}
                            </span>

                            <button
                                type="button"
                                className={`btn-tecla ${activa ? 'btn-tecla--esperando' : ''}`}
                                aria-label={`Cambiar la tecla de ${accion.etiqueta}`}
                                onClick={() => {
                                    setMensaje('');
                                    setAccionActiva(activa ? null : accion.id);
                                }}
                            >
                                {activa
                                    ? 'Presioná una tecla…'
                                    : nombreDeTecla(
                                        controles[personaje]?.[accion.id]
                                    )}
                            </button>
                        </div>
                    );
                })}
            </section>

            <p className="subtitulo-perfiles" aria-live="polite">
                {accionActiva
                    ? 'Presioná la nueva tecla. Con Esc cancelás.'
                    : mensaje || 'Elegí una acción para cambiar su tecla.'}
            </p>
        </main>
    );
}

import { useState, useSyncExternalStore } from 'react';
import Controles from '../../../componentes/Controles/controles';
import EditorTactil from '../../../componentes/controlesTactil/EditorTactil';
import useModoEntrada from '../../../hooks/useModoEntrada';
import { LISTA_MODOS } from '../../../game/utilidades/modoEntrada';
import {
    botonesVisibles, leerDisposicion, suscribirDisposicion,
} from '../../../game/utilidades/disposicionTactil';

const PERSONAJES = [['carpincho', 'Carpincho'], ['benteveo', 'Benteveo']];
const VARIANTES = [['boton', 'Botón'], ['zona', 'Tocar pantalla']];
const LADOS = [['izquierda', 'Izquierda'], ['derecha', 'Derecha']];

function Opciones({ titulo, opciones, valor, onElegir }) {
    return (
        <div className="contenedor-idiomas" role="radiogroup" aria-label={titulo}>
            {opciones.map(([id, texto]) => (
                <button
                    key={id}
                    type="button"
                    role="radio"
                    aria-checked={valor === id}
                    className={`btn-idioma ${valor === id ? 'btn-idioma--activo' : ''}`}
                    onClick={() => onElegir(id)}
                >
                    {texto}
                </button>
            ))}
        </div>
    );
}

export default function AjustesControles({ controles, guardarControles, guardarTactiles }) {
    const { modo, setModo, hayTactil, mostrarTactil, tecladoActivo } = useModoEntrada();
    const modoElegido = LISTA_MODOS.find((m) => m.id === modo);
    const [personaje, setPersonaje] = useState('carpincho');
    const [editando, setEditando] = useState(false);
    const config = useSyncExternalStore(suscribirDisposicion, leerDisposicion)[personaje];

    const estados = [
        { texto: `Pantalla táctil: ${hayTactil ? 'detectada' : 'no detectada'}`, activo: hayTactil },
        { texto: `Botones: ${mostrarTactil ? 'sí' : 'no'}`, activo: mostrarTactil },
        { texto: `Teclado: ${tecladoActivo ? 'sí' : 'no'}`, activo: tecladoActivo },
    ];

    return (
        <div className="ajustes-grilla">
            <section className="tarjeta tarjeta--ancha">
                <h2>Modo de entrada</h2>
                <div className="contenedor-modos" role="radiogroup" aria-label="Modo de entrada">
                    {LISTA_MODOS.map((m) => (
                        <button
                            key={m.id}
                            type="button"
                            role="radio"
                            aria-checked={modo === m.id}
                            className={`btn-idioma ${modo === m.id ? 'btn-idioma--activo' : ''}`}
                            onClick={() => setModo(m.id)}
                        >
                            {m.nombre}
                        </button>
                    ))}
                </div>
                <p className="subtitulo-perfiles">{modoElegido?.descripcion}</p>
                <div className="estado-entrada" aria-live="polite">
                    {estados.map((e) => (
                        <span key={e.texto} className={`estado-etiqueta ${e.activo ? 'estado-si' : 'estado-no'}`}>
                            {e.texto}
                        </span>
                    ))}
                </div>
            </section>

            <section className="tarjeta">
                <h2>Teclado</h2>
                <Controles controles={controles} onGuardar={guardarControles} />
            </section>

            <section className="tarjeta">
                <h2>Botones táctiles</h2>
                <Opciones titulo="Personaje" opciones={PERSONAJES} valor={personaje} onElegir={setPersonaje} />

                {personaje === 'benteveo' && (
                    <>
                        <span className="fila-control__accion">Cómo saltar</span>
                        <Opciones
                            titulo="Cómo saltar" opciones={VARIANTES} valor={config.modoSalto}
                            onElegir={(modoSalto) => guardarTactiles(personaje, { ...config, modoSalto })}
                        />
                        {config.modoSalto === 'zona' && (
                            <>
                                <span className="fila-control__accion">Lado de la pantalla para saltar</span>
                                <Opciones
                                    titulo="Lado de salto" opciones={LADOS} valor={config.lado}
                                    onElegir={(lado) => guardarTactiles(personaje, { ...config, lado })}
                                />
                            </>
                        )}
                    </>
                )}

                <div className="vista-tactil" aria-hidden="true">
                    {config.modoSalto === 'zona' && (
                        <div className={`vista-tactil__zona vista-tactil__zona--${config.lado}`} />
                    )}
                    {botonesVisibles(personaje, config).map(({ accion, etiqueta }) => (
                        <span key={accion} style={{ left: `${config[accion].x}%`, top: `${config[accion].y}%` }}>
                            {etiqueta}
                        </span>
                    ))}
                </div>
                <button type="button" className="btn-personalizar" onClick={() => setEditando(true)}>
                    Personalizar botones
                </button>
                {editando && (
                    <EditorTactil
                        personaje={personaje}
                        onGuardar={guardarTactiles}
                        onCerrar={() => setEditando(false)}
                    />
                )}
            </section>
        </div>
    );
}

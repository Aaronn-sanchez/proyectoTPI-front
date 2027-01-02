import Controles from '../../../componentes/Controles/controles';
import useModoEntrada from '../../../hooks/useModoEntrada';
import { LISTA_MODOS } from '../../../game/utilidades/modoEntrada';

export default function AjustesControles({ controles, guardarControles }) {
    const { modo, setModo, hayTactil, mostrarTactil, tecladoActivo } = useModoEntrada();
    const modoElegido = LISTA_MODOS.find((m) => m.id === modo);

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
                <div className="vista-tactil" aria-hidden="true">
                    <div className="vista-tactil__grupo">
                        <span>◀</span>
                        <span>▶</span>
                    </div>
                    <div className="vista-tactil__grupo">
                        <span>Bucear</span>
                        <span>Salto</span>
                    </div>
                </div>
                <button type="button" className="btn-personalizar" disabled>
                    Personalizar botones (próximamente)
                </button>
            </section>
        </div>
    );
}

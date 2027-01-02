import useModoEntrada from '../../../hooks/useModoEntrada';
import { LISTA_MODOS } from '../../../game/utilidades/modoEntrada';

const IDIOMAS = ['Español', 'English'];

export default function AjustesGeneral({ volumen, setVolumen, guardarVolumen, idioma, elegirIdioma }) {
    const { modo, setModo, hayTactil, mostrarTactil, tecladoActivo } = useModoEntrada();
    const modoElegido = LISTA_MODOS.find((m) => m.id === modo);

    return (
        <div className="ajustes-grilla">
            <div className="contenedor-ajustes">
                <section className="seccion-ajuste">
                    <h2>Música</h2>
                    <input
                        type="range"
                        className="slider-musica"
                        min="0"
                        max="100"
                        value={volumen}
                        onChange={(e) => setVolumen(Number(e.target.value))}
                        onPointerUp={guardarVolumen}
                        onKeyUp={guardarVolumen}
                        style={{ '--valor': volumen }}
                        aria-label="Volumen de la música"
                    />
                </section>

                <section className="seccion-ajuste">
                    <h2>Idioma / Language</h2>
                    <div className="contenedor-idiomas">
                        {IDIOMAS.map((nombre, valor) => (
                            <button
                                key={nombre}
                                type="button"
                                className={`btn-idioma ${idioma === valor ? 'btn-idioma--activo' : ''}`}
                                onClick={() => elegirIdioma(valor)}
                            >
                                {nombre}
                            </button>
                        ))}
                    </div>
                </section>
            </div>

            <div className="contenedor-ajustes">
                <section className="seccion-ajuste">
                    <h2>Modo de entrada</h2>
                    <div className="contenedor-idiomas contenedor-modos" role="radiogroup" aria-label="Modo de entrada">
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
                        <span className={`estado-etiqueta ${hayTactil ? 'estado-si' : 'estado-no'}`}>
                            Pantalla táctil: {hayTactil ? 'detectada' : 'no detectada'}
                        </span>
                        <span className={`estado-etiqueta ${mostrarTactil ? 'estado-si' : 'estado-no'}`}>
                            Botones: {mostrarTactil ? 'sí' : 'no'}
                        </span>
                        <span className={`estado-etiqueta ${tecladoActivo ? 'estado-si' : 'estado-no'}`}>
                            Teclado: {tecladoActivo ? 'sí' : 'no'}
                        </span>
                    </div>
                </section>
            </div>
        </div>
    );
}

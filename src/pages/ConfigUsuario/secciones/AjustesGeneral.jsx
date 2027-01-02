import { useState } from 'react';

const IDIOMAS = ['Español', 'English'];

export default function AjustesGeneral({
    volumen, setVolumen, guardarVolumen, idioma, elegirIdioma,
    perfiles, maxPerfiles, aplicarPerfil, anadirPerfil, eliminarPerfil,
}) {
    const [nombre, setNombre] = useState('');

    async function enviar(e) {
        e.preventDefault();
        if (nombre.trim() && await anadirPerfil(nombre.trim())) setNombre('');
    }

    return (
        <div className="ajustes-grilla">
            <section className="tarjeta">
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

            <section className="tarjeta">
                <h2>Idioma / Language</h2>
                <div className="contenedor-idiomas">
                    {IDIOMAS.map((texto, valor) => (
                        <button
                            key={texto}
                            type="button"
                            className={`btn-idioma ${idioma === valor ? 'btn-idioma--activo' : ''}`}
                            onClick={() => elegirIdioma(valor)}
                        >
                            {texto}
                        </button>
                    ))}
                </div>
            </section>

            <section className="tarjeta tarjeta--ancha">
                <h2>Mis perfiles</h2>
                <p className="subtitulo-perfiles">
                    Hasta {maxPerfiles}. Cada uno guarda volumen, idioma y controles.
                </p>

                <div className="lista-perfiles">
                    {perfiles.map((perfil) => (
                        <div className="fila-perfil" key={perfil.id_perfil}>
                            <button
                                type="button"
                                className={`btn-perfil ${perfil.es_activo ? 'perfil-seleccionado' : ''}`}
                                onClick={() => aplicarPerfil(perfil.id_perfil)}
                                aria-pressed={perfil.es_activo}
                            >
                                {perfil.nombre}
                            </button>
                            {perfil.es_activo && (
                                <button
                                    type="button"
                                    className="btn-cerrar-perfil"
                                    aria-label={`Borrar perfil ${perfil.nombre}`}
                                    onClick={() => eliminarPerfil(perfil.id_perfil)}
                                >
                                    ✕
                                </button>
                            )}
                        </div>
                    ))}

                    {perfiles.length < maxPerfiles && (
                        <form className="fila-perfil" onSubmit={enviar}>
                            <input
                                type="text"
                                className="input-perfil"
                                placeholder="Añadir +"
                                aria-label="Nombre del perfil nuevo"
                                maxLength={30}
                                value={nombre}
                                onChange={(e) => setNombre(e.target.value)}
                            />
                            <button type="submit" className="btn-guardar-perfil">Guardar</button>
                        </form>
                    )}
                </div>
            </section>
        </div>
    );
}

import { useState } from 'react';
import Controles from '../../../componentes/Controles/controles';

export default function AjustesControles({
    perfiles, maxPerfiles, controles, guardarControles,
    aplicarPerfil, anadirPerfil, eliminarPerfil,
}) {
    const [seleccionado, setSeleccionado] = useState(null);
    const [nombre, setNombre] = useState('');
    const activo = perfiles.find((p) => p.es_activo);

    function elegir(id) {
        if (seleccionado === id) return setSeleccionado(null);
        setSeleccionado(id);
        aplicarPerfil(id);
    }

    async function enviar(e) {
        e.preventDefault();
        if (nombre.trim() && await anadirPerfil(nombre.trim())) setNombre('');
    }

    return (
        <div className="ajustes-grilla">
            <div className="contenedor-ajustes">
                <section className="seccion-ajuste">
                    <h2>Mis perfiles</h2>
                    <p className="subtitulo-perfiles">
                        Hasta {maxPerfiles}. Cada uno guarda volumen, idioma y controles.
                    </p>

                    {perfiles.map((perfil) => (
                        <div className="fila-perfil" key={perfil.id_perfil}>
                            <button
                                type="button"
                                className={`btn-perfil ${seleccionado === perfil.id_perfil ? 'perfil-seleccionado' : ''}`}
                                onClick={() => elegir(perfil.id_perfil)}
                                aria-pressed={seleccionado === perfil.id_perfil}
                            >
                                {perfil.nombre}
                            </button>
                            {seleccionado === perfil.id_perfil && (
                                <button
                                    type="button"
                                    className="btn-cerrar-perfil"
                                    aria-label={`Borrar perfil ${perfil.nombre}`}
                                    onClick={() => {
                                        eliminarPerfil(perfil.id_perfil);
                                        setSeleccionado(null);
                                    }}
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
                                maxLength={30}
                                value={nombre}
                                onChange={(e) => setNombre(e.target.value)}
                            />
                            <button type="submit" className="btn-guardar-perfil">Guardar</button>
                        </form>
                    )}
                </section>
            </div>

            <Controles
                nombrePerfil={activo?.nombre ?? null}
                controles={controles}
                onGuardar={guardarControles}
            />
        </div>
    );
}

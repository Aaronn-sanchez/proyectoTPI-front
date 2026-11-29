import { useState } from 'react';
import {
    ACCIONES,
    CONTROLES_POR_DEFECTO,
    nombreDeTecla,
} from '../../game/configs/controlesPorDefecto';
import './controles.css';

const PERSONAJES = [
    { id: 'carpincho', nombre: 'Carpincho' },
    { id: 'benteveo', nombre: 'Benteveo' },
];


export default function ControlesPersonaje({
    nombrePerfil = null,
    controles = CONTROLES_POR_DEFECTO,
}) {
    const [personaje, setPersonaje] = useState('carpincho');
    const [accionActiva, setAccionActiva] = useState(null);

    function cambiarPersonaje(id) {
        setPersonaje(id);
        setAccionActiva(null);
    }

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
                            <span className="fila-control__accion">{accion.etiqueta}</span>

                            <button
                                type="button"
                                className={`btn-tecla ${activa ? 'btn-tecla--esperando' : ''}`}
                                aria-label={`Cambiar la tecla de ${accion.etiqueta}`}
                                onClick={() => setAccionActiva(activa ? null : accion.id)}
                            >
                                {activa
                                    ? 'Presioná una tecla…'
                                    : nombreDeTecla(controles[personaje]?.[accion.id])}
                            </button>
                        </div>
                    );
                })}
            </section>

            <p className="subtitulo-perfiles" aria-live="polite">
                {accionActiva
                    ? 'Presioná la nueva tecla. Con Esc cancelás.'
                    : 'Elegí una acción para cambiar su tecla.'}
            </p>
        </main>
    );
}
import { useEffect, useState } from 'react';
import './configUsu.css';
import '../../componentes/btn-volver.css';
import Layout from '../../componentes/Layout';
import Caja from '../../componentes/Caja';
import { CONTROLES_POR_DEFECTO } from '../../game/configs/controlesPorDefecto';
import { leerDisposicion, sincronizarDisposicion } from '../../game/utilidades/disposicionTactil';
import AjustesGeneral from './secciones/AjustesGeneral';
import AjustesControles from './secciones/AjustesControles';

import {
    obtenerConfiguracion,
    actualizarConfiguracion,
    crearPerfil,
    aplicarPerfil,
    borrarPerfil,
} from '../../api/configuracion';

// Para sumar una sección: crear su componente y agregar una línea acá
const SECCIONES = [
    { id: 'general', nombre: 'General', Componente: AjustesGeneral },
    { id: 'controles', nombre: 'Controles', Componente: AjustesControles },
];

export default function ConfigUsuario() {
    const [volumen, setVolumen] = useState(100);
    const [idioma, setIdioma] = useState(0);
    const [perfiles, setPerfiles] = useState([]);
    const [maxPerfiles, setMaxPerfiles] = useState(3);
    const [error, setError] = useState('');
    const [controles, setControles] = useState({
        carpincho: null,
        benteveo: null,
    });
    const [seccion, setSeccion] = useState(SECCIONES[0].id);
    const { Componente } = SECCIONES.find((s) => s.id === seccion);
    const perfilActivo = perfiles.find((p) => p.es_activo);

    function mostrar(datos) {
        setVolumen(datos.configuracion.volumen_musica);
        setIdioma(datos.configuracion.idioma);
        setPerfiles(datos.perfiles);
        setMaxPerfiles(datos.maxPerfiles);

        setControles({
            carpincho:
                datos.configuracion.controles_carpincho ??
                CONTROLES_POR_DEFECTO.carpincho,

            benteveo:
                datos.configuracion.controles_benteveo ??
                CONTROLES_POR_DEFECTO.benteveo,
        });

        sincronizarDisposicion(datos.configuracion.controles_tactiles);

        setError('');
    }

    async function ejecutar(accion) {
        try {
            mostrar(await accion());
        } catch (e) {
            setError(e.message);
        }
    }

    useEffect(() => {
        ejecutar(obtenerConfiguracion);
    }, []);

    function guardarVolumen() {
        ejecutar(() => actualizarConfiguracion({ volumen_musica: volumen }));
    }

    function guardarControles(personaje, nuevosControles) {
        ejecutar(() =>
            actualizarConfiguracion({
                [`controles_${personaje}`]: nuevosControles,
            })
        );
    }

    function guardarTactiles(personaje, config) {
        ejecutar(() =>
            actualizarConfiguracion({
                controles_tactiles: { ...leerDisposicion(), [personaje]: config },
            })
        );
    }

    function elegirIdioma(valor) {
        ejecutar(() => actualizarConfiguracion({ idioma: valor }));
    }

    async function anadirPerfil(nombre) {
        try {
            mostrar(await crearPerfil(nombre));
            return true;
        } catch (e) {
            setError(e.message);
            return false;
        }
    }

    const ajustes = {
        volumen, setVolumen, guardarVolumen,
        idioma, elegirIdioma,
        perfiles, maxPerfiles, controles, guardarControles, guardarTactiles,
        aplicarPerfil: (id) => ejecutar(() => aplicarPerfil(id)),
        anadirPerfil,
        eliminarPerfil: (id) => ejecutar(() => borrarPerfil(id)),
    };

    return (
        <Layout>
            <Caja className="ajustes-panel">
                <header className="ajustes-barra">
                    <button type="button" className="btn-volver" onClick={() => window.history.back()}>
                        ← Atrás
                    </button>

                    <nav className="ajustes-pestanas" aria-label="Secciones de ajustes">
                        {SECCIONES.map((s) => (
                            <button
                                key={s.id}
                                type="button"
                                className="ajustes-pestana"
                                aria-current={seccion === s.id ? 'page' : undefined}
                                onClick={() => setSeccion(s.id)}
                            >
                                {s.nombre}
                            </button>
                        ))}
                    </nav>

                    <span className="ajustes-perfil">
                        {perfilActivo ? `Perfil activo: ${perfilActivo.nombre}` : 'Sin perfil'}
                    </span>
                </header>

                <div className="ajustes-contenido">
                    {error && <p className="ajustes-error" role="alert">{error}</p>}
                    <Componente {...ajustes} />
                </div>
            </Caja>
        </Layout>
    );
}

import { useEffect, useRef, useState } from 'react';
import Phaser from 'phaser';
import { useLocation } from 'wouter';
import { crearConfig } from '../game/config';
import { obtenerNivel } from '../game/niveles';
import MenuPausa from '../componentes/menuPausa/MenuPausa';
import NivelCompletado from '../componentes/Nivel_Completado/NivelCompletado';
import PanelQA from '../componentes/panel-qa/PanelQA';
import PantallaCarga from './pantallaCarga/pantallaCarga';
import { iniciarNivel, completarNivel } from '../api/niveles';
import { obtenerUltimoGuardado } from '../api/checkpoint';
import NotificacionLogro from '../componentes/notificar/notificarLogro';
import { puedeVerPanelQA, refrescarSesion } from "../game/utilidades/permisos.js";
import { obtenerConfiguracion } from '../api/configuracion';
import { entrarPantallaCompleta, salirPantallaCompleta } from '../game/utilidades/pantallaCompleta.js';
import useModoEntrada from '../hooks/useModoEntrada';
import { crearAccionesEntrada } from '../game/utilidades/accionesEntrada.js';
import ControlesTactiles from '../componentes/controlesTactil/ControlesTactiles.jsx';
import useVertical from '../componentes/avisoRotar/useVertical';
import './juego.css';
import { sincronizarDisposicion } from '../game/utilidades/disposicionTactil.js';

// La pantalla de carga se queda al menos este tiempo
const MIN_CARGA_MS = 1500;

// Tiempo máximo de espera para cargar el nivel
const TIMEOUT_CARGA_MS = 30000;

export default function Juego({ id }) {

    const idNivel = Number(id);
    const nivel = obtenerNivel(idNivel);

    const contenedor = useRef(null);
    const juego = useRef(null);
    const inicioCarga = useRef(Date.now());

    const [entrada] = useState(crearAccionesEntrada);
    const { tecladoActivo, mostrarTactil } = useModoEntrada();
    const [pausado, setPausado] = useState(false);
    const [autorizado, setAutorizado] = useState(false);
    const [fin, setFin] = useState(null);
    const [listo, setListo] = useState(false);
    const [errorCarga, setErrorCarga] = useState(false);
    const [, setLocation] = useLocation();
    const [notificacionLogro, setNotificacionLogro] = useState(null);

    const [guardadoSeleccionado, setGuardadoSeleccionado] = useState(null);
    const [reinicio, setReinicio] = useState(0);
    const [muertes, setMuertes] = useState(0);
    const vertical = useVertical();

    // En vertical el juego queda en pausa (también si terminó de cargar así)
    useEffect(() => {
        if (vertical && listo && !fin) setPausado(true);
    }, [vertical, listo, fin]);

    function finalizarNotificacion() {
        setNotificacionLogro(null);
    }

    // Panel QA
    const [qaAbierto, setQaAbierto] = useState(false);
    const [puedeQA, setPuedeQA] = useState(puedeVerPanelQA());

    // Permisos al día cada vez que se entra a un nivel
    useEffect(() => {
        refrescarSesion()
            .then(() => setPuedeQA(puedeVerPanelQA()))

    }, []);

    useEffect(() => {
        return () => salirPantallaCompleta();
    }, []);

    // El modo de entrada se escribe EN el objeto compartido (la escena lo lee en vivo)
    useEffect(() => {
        entrada.config.tecladoActivo = tecladoActivo;
    }, [entrada, tecladoActivo]);

    // Liberar todas las acciones ante cualquier interrupción
    useEffect(() => {
        const soltar = () => entrada.soltarTodo();
        const alCambiarVisibilidad = () => {
            if (document.hidden) soltar();
        };

        window.addEventListener('blur', soltar);
        document.addEventListener('visibilitychange', alCambiarVisibilidad);
        document.addEventListener('fullscreenchange', soltar);

        return () => {
            window.removeEventListener('blur', soltar);
            document.removeEventListener('visibilitychange', alCambiarVisibilidad);
            document.removeEventListener('fullscreenchange', soltar);
            soltar(); // al salir del nivel
        };
    }, [entrada]);

    // Pausa, panel QA o fin de nivel
    useEffect(() => {
        if (pausado || qaAbierto || fin) entrada.soltarTodo();
    }, [entrada, pausado, qaAbierto, fin]);

    // Si el usuario sale de pantalla completa (Esc, F11...), se abre la pausa
    useEffect(() => {
        const alCambiar = () => {
            if (!document.fullscreenElement && listo && !fin) setPausado(true);
        };

        document.addEventListener('fullscreenchange', alCambiar);
        return () => document.removeEventListener('fullscreenchange', alCambiar);
    }, [listo, fin]);

    // Si el id no corresponde a un nivel jugable, vuelve al mapa
    useEffect(() => {
        if (!nivel) setLocation('/niveles');
    }, [nivel, setLocation]);

    // La API valida que el nivel esté desbloqueado
    useEffect(() => {
        if (!nivel) return;

        let cancelado = false;

        iniciarNivel(idNivel)
            .then(() => {
                if (!cancelado) setAutorizado(true);
            })
            .catch(() => {
                if (!cancelado) setLocation('/niveles');
            });

        return () => {
            cancelado = true;
        };
    }, [nivel, idNivel, setLocation]);

    // Crear el juego de Phaser cuando la API da autorización
    useEffect(() => {
        if (!nivel || !autorizado || juego.current) return;

        let cancelado = false;
        let temporizadorListo;
        let limite;
        let terminado = false;

        let alDesbloquearLogro = null;
        let alActualizarMuertes = null;
        let alTerminar = null;
        let alFallar = null;

        async function prepararJuego() {
            let guardado = guardadoSeleccionado;

            if (!guardado) {
                try {
                    const respuesta = await obtenerUltimoGuardado(idNivel);

                    guardado = respuesta.guardado;
                } catch (error) {
                    console.error(
                        'No se pudo consultar el último guardado:',
                        error
                    );
                }
            }

            // Obtener los controles personalizados
            let controles = null;

            try {
                const respuesta = await obtenerConfiguracion();
                sincronizarDisposicion(respuesta.configuracion.controles_tactiles);

                controles = {
                    carpincho: respuesta.configuracion.controles_carpincho,
                    benteveo: respuesta.configuracion.controles_benteveo,
                };
            } catch (error) {
                console.error(
                    'No se pudieron obtener los controles:',
                    error
                );
            }

            if (cancelado) return;

            // Crear Phaser

            // Crear Phaser
            juego.current = new Phaser.Game(
                crearConfig(contenedor.current, nivel, guardado, controles, entrada)
            );

            const game = juego.current;

            // Escuchar actualizaciones de muertes
            alActualizarMuertes = (cantidad) => {
                setMuertes(cantidad);
            };

            game.events.on(
                'muertes-actualizadas',
                alActualizarMuertes
            );

            // Sonido y notificación de logros
            const sonidoTrofeo = new Audio('/assets/audio/ps4-trophy.mp3');

            alDesbloquearLogro = (logro) => {
                setNotificacionLogro(logro);

                sonidoTrofeo.currentTime = 0;
                sonidoTrofeo.play().catch((error) => {
                    console.error(
                        'No se pudo reproducir el sonido del trofeo:',
                        error
                    );
                });
            };

            game.events.on(
                'logro-desbloqueado',
                alDesbloquearLogro
            );

            // La escena avisa cuando terminó de cargar
            alTerminar = () => {
                terminado = true;

                const falta = Math.max(
                    0,
                    MIN_CARGA_MS - (Date.now() - inicioCarga.current)
                );

                temporizadorListo = setTimeout(() => {
                    setListo(true);
                }, falta);
            };

            // La escena avisa si hubo un error
            alFallar = () => {
                terminado = true;
                setErrorCarga(true);
            };

            limite = setTimeout(() => {
                if (!terminado) setErrorCarga(true);
            }, TIMEOUT_CARGA_MS);

            game.events.on('nivel-listo', alTerminar);
            game.events.on('nivel-error-carga', alFallar);
            game.events.on('nivel-completado', guardarFin);
        }

        prepararJuego();

        // Limpiar eventos y destruir Phaser
        return () => {
            cancelado = true;

            clearTimeout(limite);
            clearTimeout(temporizadorListo);

            const game = juego.current;

            if (game) {
                if (alActualizarMuertes) {
                    game.events.off(
                        'muertes-actualizadas',
                        alActualizarMuertes
                    );
                }

                if (alDesbloquearLogro) {
                    game.events.off(
                        'logro-desbloqueado',
                        alDesbloquearLogro
                    );
                }

                if (alTerminar) {
                    game.events.off('nivel-listo', alTerminar);
                }

                if (alFallar) {
                    game.events.off('nivel-error-carga', alFallar);
                }

                game.events.off('nivel-completado', guardarFin);

                game.destroy(true);
                juego.current = null;
            }
        };
    }, [nivel, autorizado, reinicio, guardadoSeleccionado]);

    // Guardar el nivel como completado en la API
    async function guardarFin() {
        setFin('guardando');

        try {
            await completarNivel(idNivel);
            setFin('ok');
        } catch {
            setFin('error');
        }
    }

    // Pausa o reanuda la escena de Phaser (también con el panel QA abierto)
    useEffect(() => {
        if (!nivel || !juego.current) return;

        const manager = juego.current.scene;

        if (pausado || fin || qaAbierto) {
            if (manager.isActive(nivel.clave)) {
                manager.pause(nivel.clave);
            }
        } else {
            if (manager.isPaused(nivel.clave)) {
                manager.resume(nivel.clave);
            }
        }
    }, [nivel, pausado, fin, qaAbierto, autorizado]);

    // Escape abre y cierra el menú de pausa (no mientras está cargando)
    // Si el panel QA está abierto, Escape lo cierra
    useEffect(() => {
        const alApretar = (e) => {
            if (e.key !== 'Escape' || fin || !listo) return;

            if (qaAbierto) setQaAbierto(false);
            else setPausado((p) => !p);
        };

        window.addEventListener('keydown', alApretar);

        return () => {
            window.removeEventListener('keydown', alApretar);
        };
    }, [fin, listo, qaAbierto]);

    // Cargar una partida guardada
    function cargarGuardado(guardado) {
        const confirmar = window.confirm(
            '¿Estás seguro de que quieres cargar esta partida?\n\nSe perderá el progreso que no hayas guardado.'
        );

        if (!confirmar) return;

        setGuardadoSeleccionado(guardado);
        setPausado(false);
        setQaAbierto(false);
        setListo(false);
        setErrorCarga(false);
        inicioCarga.current = Date.now();

        setReinicio((actual) => actual + 1);
    }

    if (!nivel) return null;

    return (
        <div className="juego-pantalla">
            <div ref={contenedor} className="juego-contenedor" />

            {notificacionLogro && (
                <NotificacionLogro
                    logro={notificacionLogro}
                    onFinalizar={finalizarNotificacion}
                />
            )}

            <button
                id="menu-link"
                onClick={() => setPausado(true)}
            >
                Menú
            </button>


            {/* Panel QA */}
            {qaAbierto && (
                <PanelQA
                    onCerrar={() => setQaAbierto(false)}
                    obtenerEscena={() => juego.current?.scene.getScene(nivel.clave)}
                />
            )}

            {pausado && !fin && (
                <MenuPausa
                    idNivel={idNivel}
                    obtenerEstado={() =>
                        juego.current
                            ?.scene.getScene(nivel.clave)
                            ?.capturarEstado()
                    }
                    obtenerEscena={() => juego.current?.scene.getScene(nivel.clave)}
                    onSeleccionar={cargarGuardado}
                    onContinuar={() => {
                        entrarPantallaCompleta();
                        setPausado(false);
                    }}
                    onAjustes={() => setLocation('/ajustes')}
                    onSalir={() => setLocation('/niveles')}
                />
            )}
            {mostrarTactil && listo && !pausado && !fin && !qaAbierto && (
                <ControlesTactiles entrada={entrada} />
            )}
            {/* Contador de muertes */}
            <div className="hud-superior">
                <div className="contador-muertes">
                    <span>💀:</span>
                    <strong>{muertes}</strong>
                </div>

                {puedeQA && listo && !pausado && !fin && !qaAbierto && (
                    <button className="btn-abrir-qa" onClick={() => setQaAbierto(true)}>
                        Panel QA
                    </button>
                )}
            </div>

            {fin && (
                <NivelCompletado
                    estado={fin}
                    nombreNivel={nivel.nombre}
                    onReintentar={guardarFin}
                    onVolver={() => setLocation('/niveles')}
                />
            )}

            <PantallaCarga
                visible={!listo}
                error={errorCarga}
                onVolver={() => setLocation('/niveles')}
            />
        </div>
    );
}
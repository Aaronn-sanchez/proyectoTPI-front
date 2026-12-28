
import { Scene } from "phaser";
import Phaser from "phaser";

import {
    SONIDOS_CONTACTO,
    PROFUNDIDAD,
    CAPAS,
    CAPAS_VISUALES,
    GRAVEDAD_BASE,
    VALOR_QA_NORMAL,
    VELOCIDAD_FANTASMA,
    ALTO_VISIBLE_MINIMO,
    ZOOM_MINIMO,
    MARGEN_SOBRE_PERSONAJE,
    VELOCIDAD_ZOOM,
    CUERPOS_INTGRID,
    SUELO_VISIBLE,
    VELOCIDAD_SUELO,
} from "../configs/constantes.js";
import { crearLimitesSalas } from "../sistemas/limitesSalas.js";
import { buscarCapa } from "../sistemas/utilidadesLDtk.js";
import { crearCapasVisuales } from "../sistemas/capasVisuales.js";
import { crearColisiones } from "../sistemas/colisiones.js";
import { crearCurvas } from "../sistemas/curvas.js";
import { crearCajas } from "../sistemas/cajas.js";
import { crearPlantas } from "../sistemas/plantas.js";
import { crearCheckpoints } from "../sistemas/checkpoints.js";
import { crearBotones } from "../sistemas/botones.js";
import { crearPuertas } from "../sistemas/puertas.js";
import { crearFinNivel } from "../sistemas/finNivel.js";
import { crearAgua, actualizarAguas } from "../sistemas/agua.js";
import { crearNubes } from "../sistemas/nubes.js";
import { crearAccionesEntrada, combinarTeclas } from "../utilidades/accionesEntrada.js";

import { CONTROLES_POR_DEFECTO } from "../configs/controlesPorDefecto.js"

import wachin from "../entidades/clases/wachin.js";
import {
    iniciarCarpincho,
    prepararFramesCarpincho
} from "../entidades/personajes/carpincho.js";

import { registrarProgreso } from "../../api/logros.js";

// Qué tan rápido sigue la cámara al nuevo límite inferior (más alto = más rápido)
const VELOCIDAD_LIMITE = 3;
// Sumersión (0 a 1) desde la que se habilita el botón táctil de bucear
const UMBRAL_BOTON_BUCEAR = 0.3;

export default class EscenaBase extends Scene {
    constructor(clave, claveJson, idNivelLDtk, rutaJson) {
        super(clave);
        this.claveJson = claveJson;
        this.idNivelLDtk = idNivelLDtk;
        this.rutaJson = rutaJson;

        // true = el borde inferior de la cámara sigue a la sala donde está el personaje
        this.limiteCamaraPorSala = false;
    }

    init(data) {
        this.guardadoInicial = data?.guardado ?? null;

        // Estado compartido por todos los sistemas
        this.puertas = [];
        this.botones = [];
        this.cajas = [];
        this.aguas = [];
        this.aguaPrevia = null;
        this.personaje = null;
        this.puntoRespawn = null;
        this.muertes = 0;
        this.limitesMundo = null;
        this.estadoFantasma = null;

        // Controles personalizados recibidos desde React.
        this.controlesConfigurados = data?.controles ?? {};
        this.entrada = data?.entrada ?? crearAccionesEntrada();
    }

    // ---------- Carga de assets ----------
    preload() {
        Object.values(SONIDOS_CONTACTO).forEach(({ clave, archivo }) => {
            this.load.audio(clave, archivo);
        });

        const escenario = "/assets/sprites/escenario/";
        const carpincho = "/assets/sprites/carpincho/";

        // Escenario
        this.load.image("cielo", escenario + "background-cielo.png");
        this.load.image("pastito_tiles", escenario + "pastitio.png");
        this.load.image("pozito_tiles", escenario + "pastito-pozito.png");
        this.load.image("hierbas", escenario + "pastito-pozito-con-hievas.png");
        this.load.image("suelo_nivel2", escenario + "suelo_de_nivel2.png");
        this.load.image("flor_espinas", escenario + "florecitas.png");
        this.load.image("textura_caja", escenario + "caja.png");
        this.load.image("banderin_checkpoint", escenario + "banderin-checkpoint.png");
        this.load.image("boton", escenario + "boton.png");
        this.load.image("boton_presionado", escenario + "boton-presionado.png");

        // Sprites del carpincho
        this.load.image("carpincho", carpincho + "carpincho.png");
        this.load.image("frame_1", carpincho + "casi de pie.png");
        this.load.image("frame_2", carpincho + "correccion frame 4.png");
        this.load.image("frame_3", carpincho + "frame 1.png");
        this.load.image("frame_4", carpincho + "frame 2.png");
        this.load.image("frame_5", carpincho + "frame 3.png");
        this.load.image("frame_6", carpincho + "frame 5.5.png");
        this.load.image("frame_7", carpincho + "frame f2-1.png");
        this.load.image("frame_8", carpincho + "frame f2-2.png");
        this.load.image("frame_9", carpincho + "frame f2-3.png");

        // JSON de LDtk del nivel
        this.load.json(this.claveJson, this.rutaJson);

        this.load.on("loaderror", (archivo) => {
            console.error("No se pudo cargar:", archivo.key);
            this.game.events.emit("nivel-error-carga", archivo.key);
        });

        this.cargarAssetsExtra();
    }

    // ---------- Ciclo de vida ----------
    create() {
        this.nivelTerminado = false;

        this.datosLDtk = this.cache.json.get(this.claveJson);

        this.nivel =
            this.datosLDtk.levels.find(
                (l) => l.identifier === this.idNivelLDtk
            ) || this.datosLDtk.levels[0];

        const limites = this.calcularLimitesMundo(this.datosLDtk);

        this.limitesMundo = limites;
        this.matter.world.setBounds(
            limites.x,
            limites.y,
            limites.ancho,
            limites.alto,
            64,
            false, false, false, false   // sin muros del rectángulo grande
        );
        crearLimitesSalas(this, this.datosLDtk.levels);

        this.crearMundo(this.datosLDtk);
        this.aplicarEstadoObjetos();
        this.crearFondo();
        this.crearPersonaje(this.nivel);
        this.configurarEventosLogros();
        this.iniciarAjustesQA();

        this.crearDeteccionContactos();
        this.crearCamaraYControles(limites);

        this.events.on("pause", () => {
            this.input.keyboard.disableGlobalCapture();
        });

        this.events.on("resume", () => {
            this.input.keyboard.resetKeys();
            this.input.keyboard.enableGlobalCapture();
        });

        this.events.once("shutdown", () => {
            this.entrada.setEnAgua(false);
            this.entrada.setFantasma(false);
        });

        this.iniciarLimiteCamara();
        this.alCrear();

        this.game.events.emit("muertes-actualizadas", this.muertes);
        this.game.events.emit("nivel-listo");
    }

    update(tiempo, delta) {
        if (!this.personaje) return;

        actualizarAguas(this, tiempo, delta);

        this.moverPersonaje(delta);
        this.alActualizar(tiempo, delta);
        this.entrada.setEnAgua((this.personaje.sumersion ?? 0) >= UMBRAL_BOTON_BUCEAR);

        if (this.limiteCamaraPorSala) this.suavizarLimiteCamara(delta);
        this.seguirSuelo(delta);
    }

    cargarAssetsExtra() { }
    alCrear() { }
    alActualizar(tiempo, delta) { }

    // ---------- Límite de cámara por sala ----------
    iniciarLimiteCamara() {
        if (!this.limiteCamaraPorSala) return;

        // Arranca ya en el límite de la sala inicial, sin animación
        this.limiteInferior = this.fondoDeSala(this.personaje.x)
            ?? this.limitesMundo.y + this.limitesMundo.alto;
        this.aplicarLimiteCamara();
    }

    // Y del borde inferior de la sala que contiene esa X (null si cae entre salas)
    fondoDeSala(x) {
        const sala = this.datosLDtk.levels.find(
            (s) => x >= s.worldX && x < s.worldX + s.pxWid
        );
        return sala ? sala.worldY + sala.pxHei : null;
    }

    suavizarLimiteCamara(delta) {
        const objetivo = this.fondoDeSala(this.personaje.x);
        if (objetivo === null) return; // entre salas: se mantiene el último

        const diferencia = objetivo - this.limiteInferior;
        if (Math.abs(diferencia) < 0.5) {
            if (diferencia === 0) return;
            this.limiteInferior = objetivo;
        } else {
            const factor = Math.min(1, (delta / 1000) * VELOCIDAD_LIMITE);
            this.limiteInferior += diferencia * factor;
        }

        this.aplicarLimiteCamara();
    }

    aplicarLimiteCamara() {
        const lim = this.limitesMundo;
        this.cameras.main.setBounds(
            lim.x,
            lim.y,
            lim.ancho,
            this.limiteInferior - lim.y
        );
    }

    configurarEventosLogros() {
        this.personaje.on("saltar", async () => {
            try {
                const resultado = await registrarProgreso("SALTAMONTES", 1);

                if (resultado.nuevo) {
                    this.game.events.emit("logro-desbloqueado", resultado);
                } else {
                    console.log("Progreso Saltamontes:", resultado.progreso);
                }
            } catch (error) {
                console.error("Error al registrar el logro:", error);
            }
        });
    }

    obtenerCapasVisuales() {
        return CAPAS_VISUALES;
    }

    crearPersonaje(nivel) {
        const { x, y } = this.calcularInicio(nivel, "Spawn_carpincho");

        prepararFramesCarpincho(this);

        this.personaje = new wachin(
            this,
            x,
            y,
            "carpincho",
            iniciarCarpincho
        );

        this.personaje.setDepth(PROFUNDIDAD.CARPINCHO);
    }

    // ---------- Movimiento del personaje ----------
    moverPersonaje(delta) {
        if (this.ajustesQA?.fantasma) {
            this.moverFantasma();
            return;
        }

        this.personaje.mover(this.teclasPersonaje, delta);
        this.personaje.adaptarSueloCarpincho?.(delta);
    }

    calcularInicio(nivel, identificadorSpawn) {
        const capaEntidades = buscarCapa(nivel, CAPAS.ENTIDADES);

        const spawn = capaEntidades?.entityInstances.find(
            (e) => e.__identifier === identificadorSpawn
        );

        const guardado = this.guardadoInicial;

        const tienePosicionGuardada =
            guardado &&
            guardado.pos_x !== null &&
            guardado.pos_x !== undefined &&
            guardado.pos_y !== null &&
            guardado.pos_y !== undefined &&
            Number.isFinite(Number(guardado.pos_x)) &&
            Number.isFinite(Number(guardado.pos_y));

        const x = tienePosicionGuardada
            ? Number(guardado.pos_x)
            : spawn
                ? spawn.px[0] + spawn.width / 2 + nivel.worldX
                : 160;

        const y = tienePosicionGuardada
            ? Number(guardado.pos_y)
            : spawn
                ? spawn.px[1] + spawn.height / 2 + nivel.worldY
                : 288;

        this.puntoRespawn = { x, y };

        return { x, y };
    }

    crearMundo(datosLDtk) {
        datosLDtk.levels.forEach((nivel) => {
            crearCapasVisuales(this, nivel, this.obtenerCapasVisuales());
            crearColisiones(this, nivel);
            crearCurvas(this, nivel);
            crearCajas(this, nivel);
            crearPlantas(this, nivel);
            crearCheckpoints(this, nivel);
            crearBotones(this, nivel);
            crearPuertas(this, nivel);
            crearFinNivel(this, nivel);
            crearAgua(this, nivel);
            crearNubes(this, nivel);
        });
    }

    calcularLimitesMundo(datosLDtk) {
        const niveles = datosLDtk.levels;

        const x = Math.min(...niveles.map((n) => n.worldX));
        const y = Math.min(...niveles.map((n) => n.worldY));

        const derecha = Math.max(
            ...niveles.map((n) => n.worldX + n.pxWid)
        );

        const abajo = Math.max(
            ...niveles.map((n) => n.worldY + n.pxHei)
        );

        return {
            x,
            y,
            ancho: derecha - x,
            alto: abajo - y
        };
    }

    crearFondo() {
        const imagenCielo = this.textures.get("cielo").getSourceImage();

        const anchoImg = imagenCielo.width;
        const altoImg = imagenCielo.height;

        if (!this.textures.exists("cielo_espejo")) {
            const lienzo = this.textures.createCanvas(
                "cielo_espejo",
                anchoImg * 2,
                altoImg
            );

            const ctx = lienzo.getContext();

            ctx.drawImage(imagenCielo, 0, 0);

            ctx.save();
            ctx.translate(anchoImg * 2, 0);
            ctx.scale(-1, 1);
            ctx.drawImage(imagenCielo, 0, 0);
            ctx.restore();

            lienzo.refresh();
        }

        this.escalaCielo = 1;

        this.fondoCielo = this.add
            .tileSprite(
                0,
                0,
                this.cameras.main.width,
                altoImg * this.escalaCielo,
                "cielo_espejo"
            )
            .setOrigin(0, 0)
            .setScrollFactor(0)
            .setDepth(PROFUNDIDAD.CIELO);

        const colorBorde = this.textures.getPixel(
            Math.floor(anchoImg / 2),
            altoImg - 1,
            "cielo"
        );

        if (colorBorde) {
            this.cameras.main.setBackgroundColor(colorBorde.color);
        }
    }

    // ---------- Cámara y controles ----------
    crearCamaraYControles(limites) {

        this.teclasFantasma = this.input.keyboard.addKeys({
            izquierda: Phaser.Input.Keyboard.KeyCodes.LEFT,
            derecha: Phaser.Input.Keyboard.KeyCodes.RIGHT,
            arriba: Phaser.Input.Keyboard.KeyCodes.UP,
            abajo: Phaser.Input.Keyboard.KeyCodes.DOWN,
        });

        const cam = this.cameras.main;

        cam.setBounds(
            limites.x,
            limites.y,
            limites.ancho,
            limites.alto
        );

        this.ajustarZoom(limites);

        cam.startFollow(this.personaje, true, 0.08, 0.08);
        cam.setFollowOffset(0, 150);
        cam.centerOn(this.personaje.x, this.personaje.y - 150);

        // Identificamos qué personaje utiliza esta escena.
        const tipo = this.tipoPersonaje ?? "carpincho";

        // Controles predeterminados del personaje.
        const controlesPorDefecto = CONTROLES_POR_DEFECTO[tipo];

        // Controles personalizados guardados para ese personaje.
        const controlesGuardados =
            this.controlesConfigurados[tipo] ?? {};

        // Combinamos los predeterminados con los personalizados.
        const controles = {
            ...controlesPorDefecto,
            ...controlesGuardados,
        };

        // Creamos una tecla de Phaser por cada acción.
        const teclas = Object.fromEntries(
            Object.entries(controles).map(([accion, tecla]) => [
                accion,
                this.input.keyboard.addKey(tecla),
            ])
        );

        // El carpincho mezcla teclado y botones táctiles. El benteveo queda solo con
        // teclado hasta su etapa: usa JustDown(), que necesita la Key original.
        this.teclasPersonaje = tipo === "carpincho"
            ? combinarTeclas(teclas, this.entrada)
            : teclas;
    }

    ajustarZoom(limites) {
        this.sueloReferencia = null;
        const cam = this.cameras.main;

        this.pantallaBaja = cam.height < ALTO_VISIBLE_MINIMO;
        this.zoomBase = Math.max(
            Math.min(1, cam.height / ALTO_VISIBLE_MINIMO),
            cam.height / limites.alto,
            cam.width / limites.ancho
        );

        cam.setZoom(this.zoomBase);
        this.ajustarCielo();
    }

    // Compensa el zoom para que el cielo siga cubriendo la pantalla
    ajustarCielo() {
        const cam = this.cameras.main;
        const escala = 1 / cam.zoom;

        this.fondoCielo
            ?.setScale(escala)
            .setPosition(
                (cam.width * (1 - escala)) / 2,
                (cam.height * (1 - escala)) / 2
            );
    }

    // Superficie del suelo base en esa X: el tramo sólido más bajo de la columna.
    // Las plataformas elevadas no cuentan. Devuelve null si no hay suelo.
    alturaSuelo(x) {
        const sala = this.datosLDtk.levels.find(
            (s) => x >= s.worldX && x < s.worldX + s.pxWid
        );
        const capa = sala && buscarCapa(sala, CAPAS.COLISIONES);
        if (!capa) return null;

        const { __cWid: columnas, __gridSize: tam, intGridCsv: csv } = capa;
        const columna = Math.floor((x - sala.worldX) / tam);
        const solido = (fila) => Boolean(CUERPOS_INTGRID[csv[fila * columnas + columna]]);

        let fila = Math.ceil(csv.length / columnas) - 1;
        while (fila >= 0 && !solido(fila)) fila--;
        if (fila < 0) return null;
        while (fila > 0 && solido(fila - 1)) fila--;

        return sala.worldY + fila * tam;
    }

    // En pantallas bajas: la cámara apoya en el fondo de la sala y se aleja al subir
    seguirSuelo(delta) {
        if (!this.pantallaBaja) return;

        const cam = this.cameras.main;
        const lim = this.limitesMundo;
        const fondoSala = this.limiteCamaraPorSala
            ? this.limiteInferior
            : lim.y + lim.alto;

        // En un pozo sin suelo se mantiene la última altura conocida
        const suelo = this.alturaSuelo(this.personaje.x)
            ?? this.sueloReferencia
            ?? fondoSala;

        this.sueloReferencia = this.sueloReferencia === null
            ? suelo
            : Phaser.Math.Linear(
                this.sueloReferencia,
                suelo,
                Math.min(1, (delta / 1000) * VELOCIDAD_SUELO)
            );

        // Si el personaje baja del suelo base (agua, pozo), la cámara lo acompaña
        const fondo = Math.min(
            fondoSala,
            Math.max(this.sueloReferencia, this.personaje.y) + SUELO_VISIBLE
        );

        const arriba = this.personaje.y - MARGEN_SOBRE_PERSONAJE;

        const zoomMinimo = Math.max(
            ZOOM_MINIMO,
            cam.height / (fondo - lim.y),
            cam.width / lim.ancho
        );

        const objetivo = Phaser.Math.Clamp(
            cam.height / Math.max(1, fondo - arriba),
            Math.min(zoomMinimo, this.zoomBase),
            this.zoomBase
        );

        cam.setZoom(Phaser.Math.Linear(
            cam.zoom,
            objetivo,
            Math.min(1, (delta / 1000) * VELOCIDAD_ZOOM)
        ));

        // Si se llega al tope de alejamiento, tiene prioridad ver al personaje
        const vista = cam.height / cam.zoom;
        const centro = Math.min(fondo - vista / 2, arriba + vista / 2);
        cam.followOffset.y = this.personaje.y - centro;

        this.ajustarCielo();
    }

    // ---------- Ajustes QA ----------
    iniciarAjustesQA() {
        this.ajustesQA = {
            gravedad: VALOR_QA_NORMAL,
            velocidad: VALOR_QA_NORMAL,
            fantasma: false,
        };

        this.estadoFantasma = null;

        this.aplicarAjustesQA();
    }

    aplicarAjustesQA(cambios = {}) {
        this.ajustesQA = {
            ...this.ajustesQA,
            ...cambios
        };

        const { gravedad, velocidad, fantasma } = this.ajustesQA;

        this.matter.world.setGravity(
            0,
            GRAVEDAD_BASE * (gravedad / VALOR_QA_NORMAL)
        );

        if (this.personaje) {
            this.personaje.factorVelocidad = Math.max(
                0.1,
                velocidad / VALOR_QA_NORMAL
            );

            this.personaje.factorGravedad =
                gravedad / VALOR_QA_NORMAL;
        }

        this.actualizarModoFantasma(Boolean(fantasma));
    }

    actualizarModoFantasma(activar) {
        const p = this.personaje;

        if (!p?.body) return;

        const activo = this.estadoFantasma !== null;

        if (activar === activo) return;

        this.entrada.setFantasma(activar);

        if (activar) {
            this.estadoFantasma = {
                mascaras: p.body.parts.map(
                    (parte) => parte.collisionFilter.mask
                ),
                ignoraGravedad: p.body.ignoreGravity,
                ignoraAgua: p.ignoraAgua,
            };

            p.body.parts.forEach((parte) => {
                parte.collisionFilter.mask = 0;
            });

            p.setIgnoreGravity(true);
            p.ignoraAgua = true;
            p.setAlpha(0.5);

            this.matter.body.setAngle(p.body, 0);
            p.setVelocity(0, 0);
        } else {
            const previo = this.estadoFantasma;

            p.body.parts.forEach((parte, i) => {
                parte.collisionFilter.mask = previo.mascaras[i];
            });

            p.setIgnoreGravity(previo.ignoraGravedad);
            p.ignoraAgua = previo.ignoraAgua;
            p.setAlpha(1);
            p.setVelocity(0, 0);

            this.estadoFantasma = null;
        }
    }

    // ---------- Movimiento del modo fantasma ----------


    moverFantasma() {
        const p = this.personaje;
        const t = this.teclasFantasma;

        const e = this.entrada;
        const teclado = e.config.tecladoActivo;

        const izq = (teclado && t.izquierda.isDown) || e.estaPresionada('izquierda');
        const der = (teclado && t.derecha.isDown) || e.estaPresionada('derecha');
        const arriba = (teclado && t.arriba.isDown) || e.estaPresionada('saltar');
        const abajo = (teclado && t.abajo.isDown) || e.estaPresionada('bucear');

        const dx = (der ? 1 : 0) - (izq ? 1 : 0);
        const dy = (abajo ? 1 : 0) - (arriba ? 1 : 0);
        const largo = Math.hypot(dx, dy) || 1;

        const velocidad = VELOCIDAD_FANTASMA *
            Math.max(0.1, this.ajustesQA.velocidad / VALOR_QA_NORMAL);

        p.setVelocity(
            (dx / largo) * velocidad,
            (dy / largo) * velocidad
        );

        if (dx !== 0) {
            p.setFlipX(dx < 0);
        }

        const limites = this.limitesMundo;

        if (!limites) return;

        const x = Math.min(
            Math.max(p.x, limites.x),
            limites.x + limites.ancho
        );

        const y = Math.min(
            Math.max(p.y, limites.y),
            limites.y + limites.alto
        );

        if (x !== p.x || y !== p.y) {
            p.setPosition(x, y);
        }
    }


    // ---------- Guardado ----------
    capturarEstado() {
        if (!this.personaje) return null;

        return {
            pos_x: Math.round(this.personaje.x),
            pos_y: Math.round(this.personaje.y),

            estado_objetos: {
                version: 1,
                muertes: this.muertes,

                botones: this.botones.map((b) => ({
                    iid: b.iid,
                    activado: b.activado
                })),

                puertas: this.puertas.map((p) => ({
                    iid: p.iid,
                    abierta: p.abierta
                })),

                cajas: this.cajas.map((c) => ({
                    iid: c.iid,
                    x: Math.round(c.position.x),
                    y: Math.round(c.position.y)
                }))
            }
        };
    }

    aplicarEstadoObjetos() {
        const estado = this.guardadoInicial?.estado_objetos;

        // Recuperar las muertes de la partida guardada.
        this.muertes = Number(estado?.muertes) || 0;

        if (!estado) return;

        (estado.botones || []).forEach((g) => {
            const boton = this.botones.find(
                (b) => b.iid === g.iid
            );

            if (!boton || !g.activado) return;

            boton.activado = true;

            boton.objetoVisual.setTexture(
                "boton_presionado",
                boton.framePresionado
            );
        });

        (estado.puertas || []).forEach((g) => {
            const puerta = this.puertas.find(
                (p) => p.iid === g.iid
            );

            if (!puerta || !g.abierta) return;

            puerta.abierta = true;

            this.matter.world.remove(puerta);
            puerta.objetoVisual.destroy();
        });

        (estado.cajas || []).forEach((g) => {
            const caja = this.cajas.find(
                (c) => c.iid === g.iid
            );

            if (!caja) return;

            const x = Number(g.x);
            const y = Number(g.y);

            if (!Number.isFinite(x) || !Number.isFinite(y)) return;

            this.matter.body.setPosition(caja, { x, y });
            this.matter.body.setVelocity(caja, { x: 0, y: 0 });
        });
    }

    // ---------- Checkpoints y fin de nivel ----------
    activarCheckpoint(sensor) {
        if (sensor.activado) return;

        sensor.activado = true;

        this.puntoRespawn = {
            x: sensor.position.x,
            y: sensor.position.y
        };

        this.sound.play(SONIDOS_CONTACTO.pop.clave);
    }

    reaparecerPersonaje() {
        this.muertes++;

        this.game.events.emit(
            "muertes-actualizadas",
            this.muertes
        );

        const { x, y } = this.puntoRespawn;

        this.personaje.setPosition(x, y);
        this.personaje.setVelocity(0, 0);

        this.sound.play(SONIDOS_CONTACTO.pop.clave);
    }

    async finalizarNivel() {
        if (this.nivelTerminado) return;

        this.nivelTerminado = true;

        // Comprobar el logro de completar el nivel 1 sin morir.
        if (this.claveJson === "nivel_1" && this.muertes === 0) {
            try {
                const resultado = await registrarProgreso(
                    "sin_morir",
                    1
                );

                if (resultado.nuevo) {
                    this.game.events.emit(
                        "logro-desbloqueado",
                        resultado
                    );
                }
            } catch (error) {
                console.error(
                    "Error al registrar el logro Sin Morir:",
                    error
                );
            }
        }

        // Completar el nivel aunque falle el registro del logro.
        this.game.events.emit("nivel-completado");
    }

    // ---------- Contactos e interacciones ----------
    crearDeteccionContactos() {
        this.matter.world.on("collisionstart", (evento) => {
            evento.pairs.forEach(({ bodyA, bodyB }) => {
                const detectable =
                    bodyA.tags?.includes("detectable") ||
                    bodyB.tags?.includes("detectable");

                if (!detectable) return;

                this.resolverInteraccion(bodyA, bodyB);
            });
        });
    }

    resolverInteraccion(bodyA, bodyB) {
        const obtenerCuerpoPrincipal = (body) =>
            body.parent && body.parent !== body
                ? body.parent
                : body;

        const cuerpoA = obtenerCuerpoPrincipal(bodyA);
        const cuerpoB = obtenerCuerpoPrincipal(bodyB);

        const accionable = [cuerpoA, cuerpoB].find(
            (body) => body.tags?.includes("accionable")
        );

        if (accionable) {
            const otroCuerpo =
                accionable === cuerpoA ? cuerpoB : cuerpoA;

            if (!otroCuerpo.peso) return;

            if (accionable.label === "Boton_peso") {
                if (accionable.activado) return;

                accionable.activado = true;

                const puerta = this.puertas.find(
                    (p) => p.iid === accionable.objetivo?.entityIid
                );

                if (puerta && !puerta.abierta) {
                    puerta.abierta = true;

                    this.matter.world.remove(puerta);

                    this.tweens.add({
                        targets: puerta.objetoVisual,
                        alpha: 0,
                        duration: 1200,
                        ease: "Linear",
                        onComplete: () => {
                            puerta.objetoVisual.destroy();
                        }
                    });
                }

                accionable.objetoVisual.setTexture(
                    "boton_presionado",
                    accionable.framePresionado
                );

                this.sound.play(SONIDOS_CONTACTO.pop.clave);

                return;
            }

            // Comportamiento de la puerta.
            if (accionable.label === "Puerta") {
                return;
            }
        }

        const esPersonaje = (body) =>
            body === this.personaje.body ||
            body.parent === this.personaje.body;

        let objeto;

        if (esPersonaje(bodyA)) {
            if (bodyA.isSensor) return;
            objeto = bodyB;
        } else if (esPersonaje(bodyB)) {
            if (bodyB.isSensor) return;
            objeto = bodyA;
        } else {
            return;
        }

        const tags = objeto.tags || [];

        if (tags.includes("entidad_danio")) {
            this.reaparecerPersonaje();
            return;
        }

        if (tags.includes("guardado")) {
            this.activarCheckpoint(objeto);
            return;
        }

        if (tags.includes("fin_nivel")) {
            this.finalizarNivel();
            return;
        }
    }
}

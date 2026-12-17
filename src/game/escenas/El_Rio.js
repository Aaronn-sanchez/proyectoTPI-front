import Phaser from "phaser";
import EscenaBase from "./escenaBase.js";

// Offset vertical de la cámara (la base usa 150)
const OFFSET_TIERRA = 150;
const OFFSET_SUMERGIDO = 30;    // más bajo = la cámara baja más
const UMBRAL_SUMERGIDO = 0.8;   // desde qué sumersión (0 a 1) empieza a bajar
const VELOCIDAD_OFFSET = 0.03;  // suavizado (0.01 lento, 0.1 rápido)

// Qué tan rápido sigue la cámara al nuevo límite inferior (más alto = más rápido)
const VELOCIDAD_LIMITE = 3;

export default class El_Rio extends EscenaBase {
    constructor() {
        super(
            "El_Rio",                    // clave de la escena
            "nivel_2",                   // clave del JSON en caché
            "Level_0",                   // sala de LDtk donde está Spawn_carpincho
            "/assets/levels/elRio.json"  // ruta del JSON
        );

        // Mientras no haya tiles, dibuja rocas y lecho con el color del IntGrid de LDtk
        this.mostrarColoresLDtk = true;
    }

    alCrear() {
        // Arranca ya en el límite de la sala inicial, sin animación
        this.limiteInferior = this.fondoDeSala(this.personaje.x)
            ?? this.limitesMundo.y + this.limitesMundo.alto;
        this.aplicarLimiteCamara();
    }

    alActualizar(tiempo, delta) {
        if (this.fondoCielo) {
            this.fondoCielo.tilePositionX = this.cameras.main.scrollX * 0.2;
        }

        // Solo baja la cámara cuando está casi del todo bajo el agua
        const cam = this.cameras.main;
        const s = this.personaje.sumersion ?? 0;
        const profundo = Phaser.Math.Clamp(
            (s - UMBRAL_SUMERGIDO) / (1 - UMBRAL_SUMERGIDO),
            0,
            1
        );
        const objetivo = Phaser.Math.Linear(OFFSET_TIERRA, OFFSET_SUMERGIDO, profundo);
        cam.followOffset.y = Phaser.Math.Linear(cam.followOffset.y, objetivo, VELOCIDAD_OFFSET);

        this.suavizarLimiteCamara(delta);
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
}
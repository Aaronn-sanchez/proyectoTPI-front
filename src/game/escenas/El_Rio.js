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
            "El_Rio",
            "nivel_2",
            "Level_0",
            "/assets/levels/elRio.json"
        );

        this.mostrarColoresLDtk = true;
        this.limiteCamaraPorSala = true;
    }

    alActualizar() {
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
    }
}
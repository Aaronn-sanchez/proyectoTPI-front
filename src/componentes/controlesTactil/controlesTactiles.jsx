import { useSyncExternalStore } from 'react';
import BotonTactil from './botonTactil.jsx';
import './controlesTactiles.css';

export default function ControlesTactiles({ entrada }) {
    const enAgua = useSyncExternalStore(entrada.suscribir, entrada.getEnAgua);

    return (
        <div className="controles-tactiles" onContextMenu={(e) => e.preventDefault()}>
            <div className="controles-tactiles__zona controles-tactiles__zona--izquierda">
                <BotonTactil entrada={entrada} accion="izquierda" etiqueta="◀" />
                <BotonTactil entrada={entrada} accion="derecha" etiqueta="▶" />
            </div>

            <div className="controles-tactiles__zona controles-tactiles__zona--derecha">
                <BotonTactil entrada={entrada} accion="saltar" etiqueta="Salto" className="boton-tactil--redondo" />
                <BotonTactil
                    entrada={entrada}
                    accion="bucear"
                    etiqueta="Bucear"
                    className="boton-tactil--redondo"
                    disabled={!enAgua}
                />
            </div>
        </div>
    );
}
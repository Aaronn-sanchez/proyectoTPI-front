import CajaMenu from '../Caja';
import './ModalConfirmar.css';

export default function ModalConfirmar({
    titulo,
    mensaje,
    textoConfirmar = 'Aceptar',
    textoCancelar = 'Cancelar',
    onConfirmar,
    onCancelar,
}) {
    return (
        <div
            className="modal-confirmar-overlay"
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="modal-confirmar-titulo"
            onClick={(e) => { if (e.target === e.currentTarget) onCancelar(); }}
        >
            <CajaMenu>
                <div className="modal-confirmar-contenido">
                    <h2 id="modal-confirmar-titulo" className="modal-confirmar-titulo">{titulo}</h2>
                    <p className="modal-confirmar-mensaje">{mensaje}</p>

                    <div className="modal-confirmar-botones">
                        <button type="button" className="modal-confirmar-btn" autoFocus onClick={onCancelar}>
                            {textoCancelar}
                        </button>
                        <button type="button" className="modal-confirmar-btn modal-confirmar-btn--peligro" onClick={onConfirmar}>
                            {textoConfirmar}
                        </button>
                    </div>
                </div>
            </CajaMenu>
        </div>
    );
}
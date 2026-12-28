import useVertical from './useVertical';
import './AvisoRotar.css';

export default function AvisoRotar() {
    if (!useVertical()) return null;

    return (
        <div className="aviso-rotar" role="alert">
            <div className="aviso-rotar__celular" aria-hidden="true" />
            <h2>Girá tu celular</h2>
            <p>Cozzy &amp; Cosso se juega en horizontal.</p>
        </div>
    );
}

// =====================================================
// components/PantallaCarga.jsx
// Pantalla de carga con el logo de SGP: se muestra al ingresar
// (entre el login y el dashboard). Rota mensajes de estado.
// =====================================================
import { useEffect, useState } from 'react';
import logoSgp from '../assets/sgp-logo.png';
import './PantallaCarga.css';

const MENSAJES = ['Verificando tus credenciales…', 'Preparando tu espacio…', 'Cargando tus proyectos…'];

export default function PantallaCarga({ mensajes = MENSAJES, intervalo = 1100 }) {
  const [i, setI] = useState(0);

  useEffect(() => {
    if (mensajes.length < 2) return undefined;
    const id = setInterval(() => setI((n) => Math.min(n + 1, mensajes.length - 1)), intervalo);
    return () => clearInterval(id);
  }, [mensajes, intervalo]);

  return (
    <div className="sgp-carga" role="status" aria-live="polite">
      <div className="sgp-carga__logo">
        <span className="sgp-carga__ring" aria-hidden="true" />
        <span className="sgp-carga__ring sgp-carga__ring--2" aria-hidden="true" />
        <span className="sgp-carga__tile">
          <img src={logoSgp} alt="" width="44" height="48" />
        </span>
      </div>
      <p className="sgp-carga__texto" key={i}>{mensajes[i]}</p>
      <div className="sgp-carga__bar" aria-hidden="true"><i /></div>
    </div>
  );
}

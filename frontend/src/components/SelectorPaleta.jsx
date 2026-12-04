// =====================================================
// components/SelectorPaleta.jsx
// Aviso para que cada persona elija la paleta de colores de su panel.
// El cambio se ve al instante y se guarda por usuario en este navegador.
// =====================================================
import { ModalHeader, useModalAccesible } from './helpers.jsx';
import { PALETAS } from '../utils/paletas.js';

// «Por rol» no tiene un color propio: muestra los tres colores de los roles.
const DEGRADADO_ROLES = 'linear-gradient(90deg, #4f46e5, #2563eb, #059669)';

function Muestra({ paleta }) {
  const color = paleta.primario ? paleta.primario : DEGRADADO_ROLES;
  return (
    <span className="paleta-prev" aria-hidden="true">
      <span className="paleta-prev-menu" style={{ background: paleta.menu || '#0f172a' }} />
      <span className="paleta-prev-cuerpo" style={{ background: paleta.fondo || '#f8fafc' }}>
        <i style={{ background: color }} />
        <i style={{ background: color }} />
      </span>
    </span>
  );
}

export default function SelectorPaleta({ abierto, actual, onElegir, onCerrar }) {
  const ref = useModalAccesible(abierto, onCerrar);
  if (!abierto) return null;

  return (
    <div className="modal-overlay" onClick={onCerrar}>
      <div className="modal" ref={ref} role="dialog" aria-modal="true" aria-labelledby="paleta-titulo"
        style={{ maxWidth: 480 }} onClick={(e) => e.stopPropagation()}>
        <ModalHeader
          id="paleta-titulo"
          icono="🎨"
          titulo="Paleta de colores"
          descripcion="Elige cómo quieres ver tu panel. Se guarda para tu usuario en este navegador."
          onClose={onCerrar}
        />
        <div className="modal-body">
          <div className="paleta-grid" role="group" aria-label="Paletas disponibles">
            {PALETAS.map((p) => (
              <button
                key={p.id}
                type="button"
                className="paleta-op"
                aria-pressed={actual === p.id}
                onClick={() => onElegir(p.id)}
                title={p.descripcion}
              >
                <Muestra paleta={p} />
                <span className="paleta-nombre">
                  {p.nombre}
                  {actual === p.id && <span className="paleta-marca" aria-hidden="true">✓</span>}
                </span>
              </button>
            ))}
          </div>
        </div>
        <div className="modal-footer">
          <button type="button" className="btn btn-primary" onClick={onCerrar}>Listo</button>
        </div>
      </div>
    </div>
  );
}

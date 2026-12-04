// =====================================================
// components/helpers.jsx
// Funciones de utilidad y componentes compartidos
// =====================================================
import { useEffect, useRef, useState } from 'react';
import './PantallaCarga.css'; // esqueletos (.sgp-sk)

// ── Formatear fecha ───────────────────────────────────
export function formatFecha(fecha) {
  if (!fecha) return '—';
  return new Date(fecha).toLocaleDateString('es-CO', {
    year: 'numeric', month: 'short', day: 'numeric',
  });
}

// ── Badge de estado de proyecto / tarea ──────────────
export function estadoBadge(estado) {
  const mapa = {
    'Activo':           'badge-green',
    'En curso':         'badge-green',
    'Completada':       'badge-green',
    'Entregado':        'badge-green',
    'Aprobada':         'badge-green',
    'Corregida':        'badge-green',
    'Finalizado':       'badge-blue',
    'Entregada':        'badge-blue',
    'En Planificación': 'badge-amber',
    'Planeado':         'badge-amber',
    'En Revisión':      'badge-amber',
    'En revisión':      'badge-amber',
    'Requiere corrección': 'badge-amber',
    'Pendiente':        'badge-slate',
    'Cancelado':        'badge-red',
    'Vencido':          'badge-red',
    'Rechazado':        'badge-red',
    'Rechazada':        'badge-red',   // NUEVO: solicitudes
    'Atendida':         'badge-green', // NUEVO: solicitudes
  };
  const cls = mapa[estado] || 'badge-slate';
  // Los estados que piden atención del instructor laten suavemente.
  const llamada = ALERTA_ESTADO[estado] ? ` ${ALERTA_ESTADO[estado]}` : '';
  return <span className={`badge ${cls}${llamada}`}>{estado || '—'}</span>;
}

// Estados que se resaltan con un pulso: vencido/cancelado en rojo, revisión en ámbar.
const ALERTA_ESTADO = {
  'Vencido':             'badge-alerta',
  'En Revisión':         'badge-atencion',
  'En revisión':         'badge-atencion',
  'Requiere corrección': 'badge-atencion',
};

// ── Badge de prioridad ────────────────────────────────
export function prioridadBadge(prioridad) {
  const mapa = {
    Alta:  'badge-red',
    Media: 'badge-amber',
    Baja:  'badge-blue',
  };
  const cls = mapa[prioridad] || 'badge-slate';
  return <span className={`badge ${cls}`}>{prioridad || '—'}</span>;
}

// ── Componente: barra de progreso ─────────────────────
export function ProgressBar({ value = 0 }) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
      <div className="progress-wrap" style={{ flex: 1 }}>
        <div className="progress-bar" style={{ width: `${value}%` }} />
      </div>
      <span style={{ fontSize: 12, color: 'var(--slate-500)', width: 34, textAlign: 'right' }}>
        {value}%
      </span>
    </div>
  );
}

// ── Componente: spinner de carga ──────────────────────
// variante: 'spinner' (por defecto), 'tarjetas' (cuadrícula de proyectos) o 'tabla'.
// Las dos últimas muestran el esqueleto de lo que va a aparecer, así la página
// no "salta" cuando llegan los datos.
export function LoadingCenter({ texto = 'Cargando…', variante = 'spinner' }) {
  if (variante === 'tarjetas') {
    return (
      <div className="page-body" role="status" aria-label={texto}>
        <div className="projects-grid">
          {[0, 1, 2, 3, 4, 5].map((n) => (
            <div className="project-card sgp-sk-card" key={n} aria-hidden="true">
              <div className="sgp-sk" style={{ height: 18, width: '60%' }} />
              <div className="sgp-sk" style={{ height: 12, width: '95%' }} />
              <div className="sgp-sk" style={{ height: 12, width: '70%' }} />
              <div className="sgp-sk" style={{ height: 8, width: '100%', marginTop: 6 }} />
            </div>
          ))}
        </div>
      </div>
    );
  }
  if (variante === 'tabla') {
    return (
      <div className="page-body" role="status" aria-label={texto}>
        <div className="card" style={{ padding: 18 }} aria-hidden="true">
          {[0, 1, 2, 3, 4, 5, 6].map((n) => <div className="sgp-sk sgp-sk-row" key={n} />)}
        </div>
      </div>
    );
  }
  return (
    <div className="loading-center">
      <div className="spinner" />
      <span>{texto}</span>
    </div>
  );
}

// ── Componente: empty state ───────────────────────────
export function EmptyState({ icon = '📭', titulo, desc, accion }) {
  return (
    <div className="empty-state">
      <div className="empty-state-icon">{icon}</div>
      <h3>{titulo}</h3>
      {desc && <p>{desc}</p>}
      {accion && <div style={{ marginTop: 16 }}>{accion}</div>}
    </div>
  );
}

import { calcularTotalPaginas, obtenerPaginaActual, generarRangoPaginas } from '../utils/paginacion.js';

// ── Componente: paginación numerada (NUEVO, reutilizable en cualquier
//    sección que liste datos con meta.total/limit/offset) ────────────
export function Pagination({ total, limit, offset, onChange }) {
  const totalPages = calcularTotalPaginas(total, limit);
  const currentPage = obtenerPaginaActual(offset, limit);
  if (totalPages <= 1) return null;

  const irA = (pagina) => onChange(Math.max(0, (pagina - 1) * limit));
  const paginas = generarRangoPaginas(total, limit, offset);

  return (
    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6, marginTop: 20 }}>
      <button className="btn btn-secondary btn-sm" disabled={currentPage === 1} onClick={() => irA(currentPage - 1)}>‹ Anterior</button>
      {paginas.map((p, i) => p === '…'
        ? <span key={`e${i}`} style={{ padding: '0 6px', color: 'var(--slate-400)' }}>…</span>
        : (
          <button
            key={p}
            onClick={() => irA(p)}
            className="btn btn-sm"
            style={{
              minWidth: 34,
              background: p === currentPage ? 'var(--role-primary, var(--green-600))' : 'var(--white)',
              color: p === currentPage ? 'var(--white)' : 'var(--slate-700)',
              border: p === currentPage ? 'none' : '1.5px solid var(--slate-200)',
              fontWeight: p === currentPage ? 700 : 500,
            }}
          >
            {p}
          </button>
        )
      )}
      <button className="btn btn-secondary btn-sm" disabled={currentPage === totalPages} onClick={() => irA(currentPage + 1)}>Siguiente ›</button>
      <span style={{ fontSize: 12, color: 'var(--slate-500)', marginLeft: 10 }}>{total} en total</span>
    </div>
  );
}

// ── Componente: modal de confirmación con ícono de advertencia (NUEVO)
//    Reemplaza el confirm() nativo del navegador para acciones sensibles
//    (desactivar, eliminar) con un aviso más claro y botones diferenciados. ──
export function ConfirmModal({ abierto, tipo = 'advertencia', titulo, mensaje, textoConfirmar = 'Confirmar', textoCancelar = 'Cancelar', cargando = false, onConfirmar, onCancelar }) {
  const ref = useModalAccesible(abierto, cargando ? undefined : onCancelar);
  if (!abierto) return null;
  const estilos = {
    advertencia: { icono: '⚠️', color: 'var(--amber-700)', bg: 'var(--amber-100)', btn: 'btn-primary' },
    peligro:     { icono: '🛑', color: 'var(--red-600)',   bg: 'var(--red-50)',   btn: 'btn-danger'  },
    info:        { icono: 'ℹ️', color: 'var(--blue-600)',  bg: 'var(--blue-100)', btn: 'btn-primary' },
  }[tipo];

  return (
    <div className="modal-overlay" onClick={onCancelar}>
      <div className="modal" ref={ref} role="alertdialog" aria-modal="true" aria-labelledby="confirm-titulo" aria-describedby="confirm-mensaje"
        style={{ maxWidth: 420 }} onClick={e => e.stopPropagation()}>
        <div className="modal-body" style={{ textAlign: 'center', paddingTop: 28 }}>
          <div className={`confirm-icon ${tipo}`} style={{
            width: 56, height: 56, borderRadius: '50%', background: estilos.bg,
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            fontSize: 26, margin: '0 auto 14px',
          }}>
            <span>{estilos.icono}</span>
          </div>
          <h3 id="confirm-titulo" style={{ fontFamily: 'var(--font-display)', fontSize: 17, fontWeight: 700, color: 'var(--slate-900)', marginBottom: 8 }}>
            {titulo}
          </h3>
          <p id="confirm-mensaje" style={{ fontSize: 13.5, color: 'var(--slate-600)', lineHeight: 1.5 }}>{mensaje}</p>
        </div>
        <div className="modal-footer" style={{ justifyContent: 'center' }}>
          <button className="btn btn-secondary" onClick={onCancelar} disabled={cargando}>{textoCancelar}</button>
          <button className={`btn ${estilos.btn}`} onClick={onConfirmar} disabled={cargando}>
            {cargando ? 'Procesando…' : textoConfirmar}
          </button>
        </div>
      </div>
    </div>
  );
}

// ── Destino de los portales de modales (NUEVO) ─────────
// Los modales que se abren desde dentro de una tarjeta se montan con
// createPortal para quedar por encima del encabezado fijo. Se montan en
// el contenedor del rol (.role-admin/.role-instructor/.role-aprendiz) y no
// en <body>, para conservar el color de acento de cada rol.
export function portalDestino() {
  return document.querySelector('.role-admin, .role-instructor, .role-aprendiz') || document.body;
}

// ── Número animado (NUEVO) ─────────────────────────────
// Cuenta desde el valor anterior (0 al montar) hasta el nuevo valor.
// Si el sistema pide "reducir movimiento", muestra el número directo.
const prefiereSinMovimiento = () => !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

export function NumeroAnimado({ valor, duracion = 900 }) {
  const destino = Number(valor) || 0;
  // Con "reducir movimiento" el número correcto se pinta desde el primer render
  // (antes se pintaba 0 y se corregía en un efecto: parpadeo y prueba intermitente).
  const [mostrado, setMostrado] = useState(() => (prefiereSinMovimiento() ? destino : 0));
  const desde = useRef(prefiereSinMovimiento() ? destino : 0);
  useEffect(() => {
    if (prefiereSinMovimiento() || destino === desde.current) { setMostrado(destino); desde.current = destino; return; }
    const inicio = performance.now();
    const origen = desde.current;
    let frame;
    const paso = (ahora) => {
      const t = Math.min(1, (ahora - inicio) / duracion);
      const suave = 1 - Math.pow(1 - t, 3); // ease-out cúbico
      setMostrado(Math.round(origen + (destino - origen) * suave));
      if (t < 1) frame = requestAnimationFrame(paso);
      else desde.current = destino;
    };
    frame = requestAnimationFrame(paso);
    return () => cancelAnimationFrame(frame);
  }, [destino, duracion]);
  return <>{mostrado}</>;
}

// ── Avisos (modales) accesibles y consistentes (NUEVO) ─────────
// useModalAccesible: al abrir, enfoca el primer campo del aviso; con Escape
// lo cierra; al cerrar, devuelve el foco al botón que lo abrió.
const SELECTOR_CAMPOS = 'input:not([type=hidden]):not([disabled]), select:not([disabled]), textarea:not([disabled])';
const SELECTOR_ENFOCABLES = `${SELECTOR_CAMPOS}, button:not([disabled]), a[href], [tabindex]:not([tabindex="-1"])`;

export function useModalAccesible(abierto, onClose) {
  const ref = useRef(null);
  const cerrarRef = useRef(onClose);
  cerrarRef.current = onClose;

  useEffect(() => {
    if (!abierto) return undefined;
    const previo = document.activeElement;
    const nodo = ref.current;
    // Primero un campo del formulario; si no hay, cualquier botón del aviso.
    const primero = nodo?.querySelector(SELECTOR_CAMPOS) || nodo?.querySelector(SELECTOR_ENFOCABLES);
    primero?.focus();

    function alTeclear(e) {
      if (e.key === 'Escape') { e.stopPropagation(); cerrarRef.current?.(); return; }
      if (e.key !== 'Tab' || !nodo) return;
      // El foco no sale del aviso mientras está abierto.
      const enfocables = [...nodo.querySelectorAll(SELECTOR_ENFOCABLES)];
      if (!enfocables.length) return;
      const [inicio, fin] = [enfocables[0], enfocables[enfocables.length - 1]];
      if (e.shiftKey && document.activeElement === inicio) { e.preventDefault(); fin.focus(); }
      else if (!e.shiftKey && document.activeElement === fin) { e.preventDefault(); inicio.focus(); }
    }
    document.addEventListener('keydown', alTeclear);
    return () => {
      document.removeEventListener('keydown', alTeclear);
      if (previo && typeof previo.focus === 'function' && document.contains(previo)) previo.focus();
    };
  }, [abierto]);

  return ref;
}

// ModalHeader: encabezado de todos los avisos — ícono en chip del color del
// rol, título, una línea que explica para qué sirve y botón de cerrar accesible.
export function ModalHeader({ id, icono, titulo, descripcion, onClose }) {
  return (
    <div className="modal-header modal-header-rico">
      <div className="modal-header-main">
        {icono && <span className="modal-icon" aria-hidden="true">{icono}</span>}
        <div>
          <h2 className="modal-title" id={id}>{titulo}</h2>
          {descripcion && <p className="modal-subtitle">{descripcion}</p>}
        </div>
      </div>
      {onClose && (
        <button type="button" className="modal-close" onClick={onClose} aria-label="Cerrar aviso">×</button>
      )}
    </div>
  );
}

// Nota estándar del pie de los formularios.
export function NotaObligatorios() {
  return <span className="modal-footer-nota">Los campos con * son obligatorios</span>;
}

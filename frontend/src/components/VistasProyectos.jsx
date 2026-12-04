// =====================================================
// components/VistasProyectos.jsx
// Las tres formas de ver los proyectos: tarjetas, tablero por estado y lista.
// =====================================================
import { estadoBadge, ProgressBar, formatFecha } from './helpers.jsx';
import { VISTAS, COLUMNAS, agruparPorEstado } from '../utils/vistaProyectos.js';

// ── Selector: forma de ver + número de columnas (solo en tarjetas) ──
export function SelectorVistas({ vista, columnas, onVista, onColumnas }) {
  return (
    <div className="vistas-controles">
      <div className="segmentado" role="group" aria-label="Forma de ver los proyectos">
        {VISTAS.map((v) => (
          <button
            key={v.id}
            type="button"
            className={`segmentado-opcion ${vista === v.id ? 'activo' : ''}`}
            aria-pressed={vista === v.id}
            onClick={() => onVista(v.id)}
          >
            <span aria-hidden="true">{v.icono}</span> {v.nombre}
          </button>
        ))}
      </div>
      {vista === 'tarjetas' && (
        <div className="segmentado vistas-columnas" role="group" aria-label="Columnas de las tarjetas">
          {COLUMNAS.map((c) => (
            <button
              key={c}
              type="button"
              className={`segmentado-opcion ${columnas === c ? 'activo' : ''}`}
              aria-pressed={columnas === c}
              aria-label={c === 'auto' ? 'Columnas automáticas' : `${c} columnas`}
              onClick={() => onColumnas(c)}
            >
              {c === 'auto' ? 'Auto' : c}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

// ── Tarjeta (la de siempre; en el tablero se muestra compacta) ──
export function TarjetaProyecto({ p, onAbrir, compacta = false, indice = 0 }) {
  return (
    <div className={`project-card ${compacta ? 'project-card--compacta' : ''}`} style={{ '--i': indice }}>
      <div className="project-card-header">
        <div>
          <div className="project-card-title">{p.nombre}</div>
          <div className="project-card-desc">{p.descripcion || 'Sin descripción'}</div>
        </div>
        {!compacta && estadoBadge(p.estado)}
      </div>
      <div className="project-card-meta">
        <ProgressBar value={parseFloat(p.porcentaje_avance) || 0} />
      </div>
      <div className="project-card-footer">
        <div className="project-card-instructor">
          👤 {p.instructor} · 📅 {formatFecha(p.fecha_inicio)}
        </div>
        <button className="btn btn-secondary btn-sm" onClick={() => onAbrir(p)}>
          Ver detalles
        </button>
      </div>
    </div>
  );
}

// ── Tablero: una columna por estado ──
export function TableroProyectos({ proyectos, onAbrir }) {
  const columnas = agruparPorEstado(proyectos);
  return (
    <div className="tablero">
      {columnas.map((col) => (
        <section
          key={col.estado}
          className="tablero-col"
          style={{ '--col-color': col.color }}
          aria-label={`${col.estado}: ${col.proyectos.length} proyecto${col.proyectos.length !== 1 ? 's' : ''}`}
        >
          <header className="tablero-col-head">
            <span className="tablero-punto" aria-hidden="true" />
            <h3>{col.estado}</h3>
            <span className="tablero-conteo" key={col.proyectos.length}>{col.proyectos.length}</span>
          </header>
          {col.proyectos.length === 0 ? (
            <div className="tablero-vacio">Sin proyectos</div>
          ) : (
            col.proyectos.map((p, i) => (
              <TarjetaProyecto key={p.id_proyecto} p={p} onAbrir={onAbrir} compacta indice={i} />
            ))
          )}
        </section>
      ))}
    </div>
  );
}

// ── Lista: tabla compacta ──
export function ListaProyectos({ proyectos, onAbrir }) {
  return (
    <div className="card">
      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Proyecto</th><th>Estado</th><th>Avance</th><th>Instructor</th><th>Inicio</th><th />
            </tr>
          </thead>
          <tbody>
            {proyectos.map((p) => (
              <tr key={p.id_proyecto} className="fila-clic" onClick={() => onAbrir(p)}>
                <td>
                  <strong>{p.nombre}</strong>
                  <div className="lista-desc">{p.descripcion || 'Sin descripción'}</div>
                </td>
                <td>{estadoBadge(p.estado)}</td>
                <td style={{ minWidth: 140 }}><ProgressBar value={parseFloat(p.porcentaje_avance) || 0} /></td>
                <td>{p.instructor || '—'}</td>
                <td>{formatFecha(p.fecha_inicio)}</td>
                <td>
                  <button className="btn btn-secondary btn-sm" onClick={(e) => { e.stopPropagation(); onAbrir(p); }}>
                    Ver detalles
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

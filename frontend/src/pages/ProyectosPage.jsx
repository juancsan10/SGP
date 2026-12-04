// =====================================================
// pages/ProyectosPage.jsx
// Listado de proyectos con modal de creación
// =====================================================
import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { proyectosService, usuariosService } from '../services/api.js';
import { estadoBadge, ProgressBar, LoadingCenter, EmptyState, formatFecha, Pagination, ModalHeader, NotaObligatorios, useModalAccesible } from '../components/helpers.jsx';
import { filtrarProyectos } from '../utils/filtros.js';
import { SelectorVistas, TarjetaProyecto, TableroProyectos, ListaProyectos } from '../components/VistasProyectos.jsx';
import { leerVista, guardarVista, tamanoPagina, VISTA_POR_DEFECTO } from '../utils/vistaProyectos.js';

export default function ProyectosPage() {
  const { esAdmin, esInstructor, usuario } = useAuth();
  const navigate = useNavigate();

  const [proyectos,   setProyectos]   = useState([]);
  const [instructores,setInstructores]= useState([]);
  const [loading,     setLoading]     = useState(true);
  const [modal,       setModal]       = useState(false);
  const refModal = useModalAccesible(modal, () => setModal(false));
  const [form,        setForm]        = useState({ nombre:'', descripcion:'', fecha_inicio:'', fecha_fin:'', id_instructor:'' });
  const [saving,      setSaving]      = useState(false);
  const [error,       setError]       = useState('');
  const [filtro,      setFiltro]      = useState('');
  const [offset,      setOffset]      = useState(0); // NUEVO: paginación
  // Administrador e Instructor eligen cómo ver los proyectos; el Aprendiz ve las tarjetas de siempre.
  const puedeElegirVista = esAdmin || esInstructor;
  const [preferencia, setPreferencia] = useState(() => leerVista(usuario?.id));
  const vista = puedeElegirVista ? preferencia : VISTA_POR_DEFECTO;

  async function cargar() {
    setLoading(true);
    try {
      // NUEVO: antes se usaba Promise.all(), así que si /usuarios fallaba
      // (esperado para un Aprendiz: ese endpoint es solo Admin/Instructor)
      // TODA la carga se rechazaba, incluyendo los proyectos que sí habían
      // llegado bien — la página quedaba en "Sin proyectos" para cualquier
      // aprendiz, aunque sí tuviera proyectos asignados. Con
      // Promise.allSettled(), cada llamada se resuelve de forma
      // independiente.
      const [pRes, uRes] = await Promise.allSettled([
        proyectosService.getAll(),
        usuariosService.getAll(),
      ]);
      setProyectos(pRes.status === 'fulfilled' ? (pRes.value.data.data || []) : []);
      setInstructores(
        uRes.status === 'fulfilled'
          ? (uRes.value.data.data || []).filter(u => u.rol === 'Instructor' || u.rol === 'Administrador')
          : []
      );
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { cargar(); }, []);
  useEffect(() => { setOffset(0); }, [filtro]); // NUEVO: al filtrar, vuelve a la página 1

  function abrirModal() {
    setForm({
      nombre:'', descripcion:'', fecha_inicio:'', fecha_fin:'',
      id_instructor: (esInstructor && !esAdmin) ? String(usuario.id) : '',
    });
    setError('');
    setModal(true);
  }

  async function handleCrear(e) {
    e.preventDefault();
    setSaving(true); setError('');
    try {
      await proyectosService.create(form);
      setModal(false);
      await cargar();
    } catch (err) {
      setError(err.response?.data?.message || 'Error al crear proyecto');
    } finally {
      setSaving(false);
    }
  }

  function cambiarVista(parcial) {
    const nueva = { ...preferencia, ...parcial };
    setPreferencia(nueva);
    guardarVista(usuario?.id, nueva);
    setOffset(0);
  }

  const proyectosFiltrados = filtrarProyectos(proyectos, filtro);
  // NUEVO: paginación del lado del cliente (no hay endpoint paginado aún para este listado).
  // El tablero muestra todos los proyectos: cada columna es un estado.
  const limite = tamanoPagina(vista);
  const proyectosPagina = limite === Infinity ? proyectosFiltrados : proyectosFiltrados.slice(offset, offset + limite);
  const abrirProyecto = (p) => navigate(`/proyectos/${p.id_proyecto}`);

  if (loading) return <><PageHeader /><LoadingCenter variante="tarjetas" /></>;

  return (
    <div>
      <div className="page-header">
        <div className="page-header-left">
          <h1 className="page-title">Proyectos</h1>
          <p className="page-subtitle">{proyectos.length} proyecto{proyectos.length !== 1 ? 's' : ''} registrado{proyectos.length !== 1 ? 's' : ''}</p>
        </div>
        {(esAdmin || esInstructor) && (
          <button className="btn btn-primary" onClick={abrirModal}>+ Nuevo proyecto</button>
        )}
      </div>

      <div className="page-body">
        {/* Filtro y forma de ver */}
        <div className="vistas-barra">
          <input
            className="form-input"
            placeholder="🔍  Buscar por nombre o instructor…"
            value={filtro}
            onChange={e => setFiltro(e.target.value)}
            style={{ maxWidth: 360 }}
          />
          {puedeElegirVista && (
            <SelectorVistas
              vista={vista.vista}
              columnas={vista.columnas}
              onVista={(v) => cambiarVista({ vista: v })}
              onColumnas={(c) => cambiarVista({ columnas: c })}
            />
          )}
        </div>

        {proyectosFiltrados.length === 0 ? (
          <EmptyState
            icon="📁" titulo="Sin proyectos"
            desc="Crea el primer proyecto para comenzar."
            accion={(esAdmin || esInstructor) && (
              <button className="btn btn-primary" onClick={abrirModal}>+ Crear proyecto</button>
            )}
          />
        ) : (
          <>
          <div key={`${vista.vista}-${vista.columnas}`} className="vista-contenido">
            {vista.vista === 'tarjetas' && (
              <div
                className={`projects-grid ${vista.columnas === 'auto' ? '' : 'projects-grid--cols'}`}
                data-cols={vista.columnas === 'auto' ? undefined : vista.columnas}
              >
                {proyectosPagina.map(p => (
                  <TarjetaProyecto key={p.id_proyecto} p={p} onAbrir={abrirProyecto} />
                ))}
              </div>
            )}
            {vista.vista === 'tablero' && <TableroProyectos proyectos={proyectosFiltrados} onAbrir={abrirProyecto} />}
            {vista.vista === 'lista' && <ListaProyectos proyectos={proyectosPagina} onAbrir={abrirProyecto} />}
          </div>
          {/* NUEVO: paginación numerada, igual patrón que Usuarios (el tablero no se pagina) */}
          {limite !== Infinity && (
            <Pagination total={proyectosFiltrados.length} limit={limite} offset={offset} onChange={setOffset} />
          )}
          </>
        )}
      </div>

      {/* Modal crear proyecto */}
      {modal && (
        <div className="modal-overlay" onClick={() => setModal(false)}>
          <div className="modal" ref={refModal} role="dialog" aria-modal="true" aria-labelledby="nuevo-proyecto-titulo" onClick={e => e.stopPropagation()}>
            <ModalHeader id="nuevo-proyecto-titulo" icono="📁" titulo="Nuevo proyecto"
              descripcion={esAdmin
                ? 'Registra el proyecto formativo y asígnale el instructor responsable.'
                : 'Registra tu proyecto formativo; después podrás crear sus fases, tareas y equipo.'}
              onClose={() => setModal(false)} />
            <form onSubmit={handleCrear}>
              <div className="modal-body">
                {error && <div className="alert alert-error" role="alert">{error}</div>}

                <div className="form-group">
                  <label className="form-label" htmlFor="proyecto-nombre">Nombre *</label>
                  <input id="proyecto-nombre" className="form-input" placeholder="Ej: Sistema de inventario para la ficha 2758431" value={form.nombre}
                    onChange={e => setForm({...form, nombre: e.target.value})} required />
                </div>
                <div className="form-group">
                  <label className="form-label" htmlFor="proyecto-descripcion">Descripción</label>
                  <textarea id="proyecto-descripcion" className="form-textarea" value={form.descripcion}
                    onChange={e => setForm({...form, descripcion: e.target.value})} />
                </div>
                <div className="form-grid-2">
                  <div className="form-group">
                    <label className="form-label" htmlFor="proyecto-inicio">Fecha inicio *</label>
                    <input id="proyecto-inicio" className="form-input" type="date" value={form.fecha_inicio}
                      onChange={e => setForm({...form, fecha_inicio: e.target.value})} required />
                  </div>
                  <div className="form-group">
                    <label className="form-label" htmlFor="proyecto-fin">Fecha fin</label>
                    <input id="proyecto-fin" className="form-input" type="date" value={form.fecha_fin} min={form.fecha_inicio || undefined}
                      onChange={e => setForm({...form, fecha_fin: e.target.value})} />
                  </div>
                </div>
                {(esAdmin) && (
                  <div className="form-group">
                    <label className="form-label" htmlFor="proyecto-instructor">Instructor *</label>
                    <select id="proyecto-instructor" className="form-select" value={form.id_instructor}
                      onChange={e => setForm({...form, id_instructor: e.target.value})} required>
                      <option value="">Seleccionar instructor</option>
                      {instructores.map(u => (
                        <option key={u.id_usuario} value={u.id_usuario}>
                          {u.nombres} {u.apellidos}
                        </option>
                      ))}
                    </select>
                  </div>
                )}
              </div>
              <div className="modal-footer">
                <NotaObligatorios />
                <button type="button" className="btn btn-secondary" onClick={() => setModal(false)}>Cancelar</button>
                <button type="submit" className="btn btn-primary" disabled={saving}>
                  {saving ? 'Creando…' : 'Crear proyecto'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

function PageHeader() {
  return (
    <div className="page-header">
      <div className="page-header-left">
        <h1 className="page-title">Proyectos</h1>
      </div>
    </div>
  );
}

// =====================================================
// utils/vistaProyectos.js
// Formas de ver el listado de Proyectos (Administrador e Instructor):
//   · tarjetas  → cuadrícula; se puede fijar en 2, 3 o 4 columnas ('auto' = como siempre)
//   · tablero   → una columna por estado del proyecto
//   · lista     → tabla compacta
// La elección se recuerda por usuario en este navegador.
// =====================================================

export const VISTAS = [
  { id: 'tarjetas', nombre: 'Tarjetas', icono: '▦' },
  { id: 'tablero', nombre: 'Tablero', icono: '▥' },
  { id: 'lista', nombre: 'Lista', icono: '☰' },
];

export const COLUMNAS = ['auto', 2, 3, 4];

export const VISTA_POR_DEFECTO = { vista: 'tarjetas', columnas: 'auto' };

// Estados válidos del proyecto (backend: proyectos.validators.js), en orden de avance.
export const ESTADOS_TABLERO = [
  { estado: 'En Planificación', color: '#f59e0b' },
  { estado: 'Activo', color: '#10b981' },
  { estado: 'En Revisión', color: '#8b5cf6' },
  { estado: 'Finalizado', color: '#2563eb' },
  { estado: 'Cancelado', color: '#dc2626' },
];
const COLOR_OTROS = '#64748b';

const PREFIJO = 'sgp_vista_proyectos_';

export function esVistaValida(v) {
  return !!v && VISTAS.some((x) => x.id === v.vista) && COLUMNAS.includes(v.columnas);
}

export function leerVista(idUsuario) {
  if (idUsuario == null) return VISTA_POR_DEFECTO;
  try {
    const guardada = JSON.parse(localStorage.getItem(PREFIJO + idUsuario));
    return esVistaValida(guardada) ? { vista: guardada.vista, columnas: guardada.columnas } : VISTA_POR_DEFECTO;
  } catch {
    return VISTA_POR_DEFECTO;
  }
}

export function guardarVista(idUsuario, v) {
  if (idUsuario == null) return;
  try {
    if (!esVistaValida(v) || (v.vista === VISTA_POR_DEFECTO.vista && v.columnas === VISTA_POR_DEFECTO.columnas)) {
      localStorage.removeItem(PREFIJO + idUsuario);
    } else {
      localStorage.setItem(PREFIJO + idUsuario, JSON.stringify({ vista: v.vista, columnas: v.columnas }));
    }
  } catch { /* almacenamiento no disponible: la vista vale solo en esta sesión */ }
}

// Cuántos proyectos caben por página. El tablero no se pagina: cada columna es un estado.
export function tamanoPagina({ vista, columnas }) {
  if (vista === 'tablero') return Infinity;
  if (vista === 'lista') return 10;
  return columnas === 'auto' ? 6 : columnas * 2; // dos filas completas
}

// Agrupa por estado en el orden del flujo. Un estado desconocido (datos viejos) va a «Otros»,
// que solo aparece si hay algo que mostrar.
export function agruparPorEstado(proyectos = []) {
  const lista = Array.isArray(proyectos) ? proyectos : [];
  const conocidos = new Set(ESTADOS_TABLERO.map((e) => e.estado));
  const columnas = ESTADOS_TABLERO.map(({ estado, color }) => ({
    estado, color, proyectos: lista.filter((p) => p.estado === estado),
  }));
  const otros = lista.filter((p) => !conocidos.has(p.estado));
  if (otros.length) columnas.push({ estado: 'Otros', color: COLOR_OTROS, proyectos: otros });
  return columnas;
}

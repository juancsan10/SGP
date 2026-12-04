// =====================================================
// utils/paletas.js
// Paletas de color que cada persona puede elegir para su panel.
// La elección se guarda por usuario en este navegador (localStorage);
// los colores en sí viven en index.css como [data-paleta="<id>"].
// Si agregas una paleta aquí, agrega también su bloque en index.css
// (una prueba lo comprueba).
// =====================================================

export const PALETA_POR_DEFECTO = 'rol';

// 'rol' = sin paleta propia: se usa el color del rol (Administrador, Instructor, Aprendiz).
export const PALETAS = [
  { id: 'rol', nombre: 'Por rol', descripcion: 'El color de tu rol', primario: null },
  { id: 'esmeralda', nombre: 'Esmeralda', primario: '#047857', secundario: '#065f46', fondo: '#f5fbf9', menu: '#11251f' },
  { id: 'oceano', nombre: 'Océano', primario: '#0369a1', secundario: '#075985', fondo: '#f5f9fb', menu: '#111e25' },
  { id: 'indigo', nombre: 'Índigo', primario: '#4f46e5', secundario: '#4338ca', fondo: '#f5f5fb', menu: '#121125' },
  { id: 'violeta', nombre: 'Violeta', primario: '#7c3aed', secundario: '#6d28d9', fondo: '#f7f5fb', menu: '#181125' },
  { id: 'rosa', nombre: 'Rosa', primario: '#be185d', secundario: '#9d174d', fondo: '#fbf5f7', menu: '#251119' },
  { id: 'atardecer', nombre: 'Atardecer', primario: '#c2410c', secundario: '#9a3412', fondo: '#fbf7f5', menu: '#251711' },
  { id: 'turquesa', nombre: 'Turquesa', primario: '#0f766e', secundario: '#115e59', fondo: '#f5fbfb', menu: '#112523' },
  { id: 'grafito', nombre: 'Grafito', primario: '#334155', secundario: '#1e293b', fondo: '#f5f7fb', menu: '#111925' },
];

const PREFIJO = 'sgp_paleta_';

export function esPaletaValida(id) {
  return PALETAS.some((p) => p.id === id);
}

export function leerPaleta(idUsuario) {
  if (idUsuario == null) return PALETA_POR_DEFECTO;
  try {
    const guardada = localStorage.getItem(PREFIJO + idUsuario);
    return esPaletaValida(guardada) ? guardada : PALETA_POR_DEFECTO;
  } catch {
    return PALETA_POR_DEFECTO;
  }
}

export function guardarPaleta(idUsuario, id) {
  if (idUsuario == null) return;
  try {
    if (!esPaletaValida(id) || id === PALETA_POR_DEFECTO) localStorage.removeItem(PREFIJO + idUsuario);
    else localStorage.setItem(PREFIJO + idUsuario, id);
  } catch { /* almacenamiento no disponible: la paleta vale solo en esta sesión */ }
}

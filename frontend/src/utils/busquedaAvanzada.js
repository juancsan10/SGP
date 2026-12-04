// =====================================================
// utils/busquedaAvanzada.js
// Interpreta la consulta de la búsqueda global: texto libre + filtros
// con la forma  clave:valor  (valor entre comillas si lleva espacios).
//   rol:instructor        → usuarios por rol
//   estado:activo         → usuarios (activo/inactivo) y proyectos (estado)
//   instructor:laura      → proyectos cuyo instructor contiene «laura»
//   avance:>50            → proyectos por % de avance (>, >=, <, <=, =)
// =====================================================

export const CLAVES = ['rol', 'estado', 'instructor', 'avance'];

export const norm = (s) => String(s ?? '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim();

const ROLES = { aprendiz: 'Aprendiz', instructor: 'Instructor', administrador: 'Administrador', admin: 'Administrador' };

export function parseConsulta(consulta = '') {
  const filtros = [];
  const texto = String(consulta).replace(
    /(^|\s)(rol|estado|instructor|avance):(?:"([^"]*)"|(\S*))/gi,
    (match, espacio, clave, entreComillas, suelto) => {
      const valor = (entreComillas ?? suelto ?? '').trim();
      filtros.push({ clave: clave.toLowerCase(), valor, crudo: match.trim() });
      return espacio;
    },
  ).replace(/\s+/g, ' ').trim();

  const f = Object.fromEntries(filtros.filter((x) => x.valor).map((x) => [x.clave, x.valor]));
  return { texto, filtros, valores: f };
}

// Quita un filtro (por su texto crudo) de la consulta.
export function quitarFiltro(consulta, crudo) {
  return String(consulta).replace(crudo, '').replace(/\s+/g, ' ').trim();
}

// "activo" → 'true', "inactivo" → 'false'; otro texto no aplica a usuarios.
export function estadoDeUsuario(valor) {
  const v = norm(valor);
  if (v === 'activo' || v === 'activos') return 'true';
  if (v === 'inactivo' || v === 'inactivos') return 'false';
  return null;
}

export function rolCanonico(valor) {
  const v = norm(valor);
  const clave = Object.keys(ROLES).find((k) => k.startsWith(v) && v.length >= 3);
  return clave ? ROLES[clave] : null;
}

// ">50", ">=50", "<30", "<=30", "=40" o "40" (igual).
export function compararAvance(valorFiltro, avance) {
  const m = String(valorFiltro).match(/^(>=|<=|>|<|=)?\s*(\d{1,3})$/);
  if (!m) return true; // valor incompleto: no filtra todavía
  const n = Number(m[2]);
  const a = Number(avance) || 0;
  switch (m[1]) {
    case '>': return a > n;
    case '>=': return a >= n;
    case '<': return a < n;
    case '<=': return a <= n;
    default: return a === n;
  }
}

export function filtrarProyectos(proyectos, { texto, valores }, limite = 5) {
  const t = norm(texto);
  return proyectos.filter((p) => {
    if (t && !(norm(p.nombre).includes(t) || norm(p.descripcion).includes(t))) return false;
    if (valores.estado && !norm(p.estado).includes(norm(valores.estado))) return false;
    if (valores.instructor && !norm(p.instructor).includes(norm(valores.instructor))) return false;
    if (valores.avance && !compararAvance(valores.avance, p.porcentaje_avance)) return false;
    return true;
  }).slice(0, limite);
}

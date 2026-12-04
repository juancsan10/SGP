// =====================================================
// utils/notasPendientes.js
// Notas y pendientes personales (Administrador e Instructor).
// No hay endpoint en el backend: se guardan por usuario en este
// navegador (localStorage), igual que la paleta y la vista de proyectos.
// Todas las funciones de edición son puras: devuelven un estado nuevo.
// =====================================================

export const COLORES_NOTA = ['amarillo', 'verde', 'azul', 'rosa', 'gris'];
export const MAX_PENDIENTES = 100;
export const MAX_NOTAS = 50;
export const MAX_TEXTO_PENDIENTE = 140;
export const MAX_TEXTO_NOTA = 1000;

export const NOTAS_VACIAS = { pendientes: [], notas: [] };

const clave = (idUsuario) => `sgp_notas_${idUsuario}`;
const nuevoId = () => `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}`;
const limpiar = (texto, max) => String(texto ?? '').trim().slice(0, max);

function normalizar(datos) {
  const pendientes = Array.isArray(datos?.pendientes) ? datos.pendientes : [];
  const notas = Array.isArray(datos?.notas) ? datos.notas : [];
  return {
    pendientes: pendientes
      .filter((p) => p && typeof p.id === 'string' && typeof p.texto === 'string' && p.texto.trim())
      .map((p) => ({ id: p.id, texto: p.texto.slice(0, MAX_TEXTO_PENDIENTE), hecho: p.hecho === true, creado: Number(p.creado) || 0 }))
      .slice(0, MAX_PENDIENTES),
    notas: notas
      .filter((n) => n && typeof n.id === 'string' && typeof n.texto === 'string' && n.texto.trim())
      .map((n) => ({
        id: n.id,
        texto: n.texto.slice(0, MAX_TEXTO_NOTA),
        color: COLORES_NOTA.includes(n.color) ? n.color : 'amarillo',
        fijada: n.fijada === true,
        actualizado: Number(n.actualizado) || 0,
      }))
      .slice(0, MAX_NOTAS),
  };
}

export function leerNotas(idUsuario) {
  if (idUsuario == null) return NOTAS_VACIAS;
  try {
    const bruto = localStorage.getItem(clave(idUsuario));
    return bruto ? normalizar(JSON.parse(bruto)) : NOTAS_VACIAS;
  } catch {
    return NOTAS_VACIAS;
  }
}

export function guardarNotas(idUsuario, datos) {
  if (idUsuario == null) return;
  try {
    const limpio = normalizar(datos);
    if (!limpio.pendientes.length && !limpio.notas.length) localStorage.removeItem(clave(idUsuario));
    else localStorage.setItem(clave(idUsuario), JSON.stringify(limpio));
  } catch { /* sin almacenamiento: la sesión sigue funcionando sin guardar */ }
}

// ── Pendientes ─────────────────────────────────────
export function agregarPendiente(datos, texto) {
  const t = limpiar(texto, MAX_TEXTO_PENDIENTE);
  if (!t || datos.pendientes.length >= MAX_PENDIENTES) return datos;
  const nuevo = { id: nuevoId(), texto: t, hecho: false, creado: Date.now() };
  return { ...datos, pendientes: [nuevo, ...datos.pendientes] };
}

export function alternarPendiente(datos, id) {
  return { ...datos, pendientes: datos.pendientes.map((p) => (p.id === id ? { ...p, hecho: !p.hecho } : p)) };
}

export function eliminarPendiente(datos, id) {
  return { ...datos, pendientes: datos.pendientes.filter((p) => p.id !== id) };
}

export function limpiarHechos(datos) {
  return { ...datos, pendientes: datos.pendientes.filter((p) => !p.hecho) };
}

// Pendientes por hacer primero, hechos al final; dentro de cada grupo, el más reciente arriba.
export function ordenarPendientes(pendientes) {
  return [...pendientes].sort((a, b) => Number(a.hecho) - Number(b.hecho) || b.creado - a.creado);
}

export function progreso(pendientes) {
  const total = pendientes.length;
  const hechos = pendientes.filter((p) => p.hecho).length;
  return { total, hechos, porHacer: total - hechos, porcentaje: total ? Math.round((hechos / total) * 100) : 0 };
}

// ── Notas ──────────────────────────────────────────
export function agregarNota(datos, texto, color = 'amarillo') {
  const t = limpiar(texto, MAX_TEXTO_NOTA);
  if (!t || datos.notas.length >= MAX_NOTAS) return datos;
  const nueva = {
    id: nuevoId(), texto: t, color: COLORES_NOTA.includes(color) ? color : 'amarillo', fijada: false, actualizado: Date.now(),
  };
  return { ...datos, notas: [nueva, ...datos.notas] };
}

export function editarNota(datos, id, cambios) {
  return {
    ...datos,
    notas: datos.notas.map((n) => {
      if (n.id !== id) return n;
      const texto = cambios.texto === undefined ? n.texto : limpiar(cambios.texto, MAX_TEXTO_NOTA) || n.texto;
      const color = COLORES_NOTA.includes(cambios.color) ? cambios.color : n.color;
      return { ...n, texto, color, actualizado: Date.now() };
    }),
  };
}

export function alternarFijada(datos, id) {
  return { ...datos, notas: datos.notas.map((n) => (n.id === id ? { ...n, fijada: !n.fijada } : n)) };
}

export function eliminarNota(datos, id) {
  return { ...datos, notas: datos.notas.filter((n) => n.id !== id) };
}

// Fijadas arriba; luego la modificada más recientemente.
export function ordenarNotas(notas) {
  return [...notas].sort((a, b) => Number(b.fijada) - Number(a.fijada) || b.actualizado - a.actualizado);
}

// Cantidad que se muestra en el botón: pendientes por hacer.
export const contarPorHacer = (datos) => datos.pendientes.filter((p) => !p.hecho).length;

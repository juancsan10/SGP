// =====================================================
// components/BusquedaGlobal.jsx
// Búsqueda global (Ctrl/⌘ + K) disponible en toda la app: proyectos,
// usuarios (por nombre, cc o correo) y secciones del menú, con teclado.
// Reemplaza al buscador por cc y al campo de texto de Usuarios.
// =====================================================
import { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { proyectosService, usuariosService } from '../services/api.js';
import { getNavItems } from '../utils/navegacion.js';
import { portalDestino } from './helpers.jsx';
import { CLAVES, norm, parseConsulta, quitarFiltro, estadoDeUsuario, rolCanonico, filtrarProyectos } from '../utils/busquedaAvanzada.js';
import './BusquedaGlobal.css';

export const EVENTO_ABRIR_BUSQUEDA = 'sgp:abrir-busqueda';

const esMac = typeof navigator !== 'undefined' && /mac|iphone|ipad/i.test(navigator.platform || '');
export const ATAJO = esMac ? '⌘ K' : 'Ctrl K';

const ALCANCES = [
  { id: 'todo', label: 'Todo' },
  { id: 'proyectos', label: 'Proyectos' },
  { id: 'usuarios', label: 'Usuarios' },
  { id: 'secciones', label: 'Secciones' },
];

function Resaltado({ texto, q }) {
  const t = String(texto ?? '');
  const i = q ? norm(t).indexOf(norm(q)) : -1;
  if (i < 0) return <>{t}</>;
  return <>{t.slice(0, i)}<mark>{t.slice(i, i + q.length)}</mark>{t.slice(i + q.length)}</>;
}

// Botón que abre la búsqueda desde cualquier pantalla.
export function BotonBusqueda({ className = '', children }) {
  return (
    <button
      type="button"
      className={`sgp-buscar-btn ${className}`}
      onClick={() => window.dispatchEvent(new Event(EVENTO_ABRIR_BUSQUEDA))}
    >
      <span aria-hidden="true">🔍</span>
      <span className="sgp-buscar-btn__texto">{children}</span>
      <kbd>{ATAJO}</kbd>
    </button>
  );
}

export default function BusquedaGlobal() {
  const { esAdmin, esInstructor } = useAuth();
  const navigate = useNavigate();
  const puedeVerUsuarios = esAdmin || esInstructor;

  const [abierto, setAbierto] = useState(false);
  const [q, setQ] = useState('');
  const [activo, setActivo] = useState(0);
  const [alcance, setAlcance] = useState('todo');
  const [proyectos, setProyectos] = useState([]);
  const [usuarios, setUsuarios] = useState([]);
  const [buscando, setBuscando] = useState(false);
  const inputRef = useRef(null);
  const listaRef = useRef(null);
  const previo = useRef(null);

  const consulta = useMemo(() => parseConsulta(q), [q]);
  const { texto, valores } = consulta;
  const hayFiltros = consulta.filtros.length > 0;

  const cerrar = () => {
    setAbierto(false);
    setQ('');
    setAlcance('todo');
    setUsuarios([]);
    previo.current?.focus?.();
  };

  // Atajo global y evento del botón.
  useEffect(() => {
    function onKey(e) {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setAbierto((a) => {
          if (!a) previo.current = document.activeElement;
          return !a;
        });
      }
    }
    function onAbrir() {
      previo.current = document.activeElement;
      setAbierto(true);
    }
    window.addEventListener('keydown', onKey);
    window.addEventListener(EVENTO_ABRIR_BUSQUEDA, onAbrir);
    return () => {
      window.removeEventListener('keydown', onKey);
      window.removeEventListener(EVENTO_ABRIR_BUSQUEDA, onAbrir);
    };
  }, []);

  // Al abrir: foco en el campo y carga (una vez) de los proyectos del usuario.
  useEffect(() => {
    if (!abierto) return;
    inputRef.current?.focus();
    let vivo = true;
    proyectosService.getAll()
      .then((r) => { if (vivo) setProyectos(r.data?.data || []); })
      .catch(() => {});
    return () => { vivo = false; };
  }, [abierto]);

  // Usuarios: búsqueda en el servidor (nombre, cc o correo + rol/estado), con espera.
  // Los filtros de proyecto (instructor, avance) o un estado que no es de usuario los excluyen.
  const rolUsuario = valores.rol ? rolCanonico(valores.rol) : undefined;
  const estadoUsuario = valores.estado ? estadoDeUsuario(valores.estado) : undefined;
  const sinUsuarios = Boolean(valores.instructor || valores.avance
    || (valores.rol && !rolUsuario) || (valores.estado && estadoUsuario === null));
  const quiereUsuarios = puedeVerUsuarios && !sinUsuarios && (alcance === 'todo' || alcance === 'usuarios')
    && (texto.length >= 2 || Boolean(rolUsuario) || Boolean(estadoUsuario));

  useEffect(() => {
    if (!abierto || !quiereUsuarios) { setUsuarios([]); setBuscando(false); return undefined; }
    let vivo = true;
    setBuscando(true);
    const t = setTimeout(() => {
      const params = { limit: alcance === 'usuarios' ? 8 : 5 };
      if (texto) params.q = texto;
      if (rolUsuario && esAdmin) params.rol = rolUsuario;
      if (estadoUsuario) params.estado = estadoUsuario;
      usuariosService.getAll(params)
        .then((r) => { if (vivo) setUsuarios(r.data?.data || []); })
        .catch(() => { if (vivo) setUsuarios([]); })
        .finally(() => { if (vivo) setBuscando(false); });
    }, 250);
    return () => { vivo = false; clearTimeout(t); };
  }, [abierto, quiereUsuarios, texto, rolUsuario, estadoUsuario, alcance, esAdmin]);

  // Resultados agrupados.
  const grupos = useMemo(() => {
    const term = norm(texto);
    const out = [];
    const sinProyectos = Boolean(valores.rol);
    const sinSecciones = hayFiltros;

    if ((alcance === 'todo' || alcance === 'proyectos') && !sinProyectos) {
      const limite = alcance === 'proyectos' ? 10 : (term || hayFiltros ? 5 : 3);
      const ps = filtrarProyectos(proyectos, consulta, limite);
      if (ps.length) {
        out.push({
          titulo: term || hayFiltros ? 'Proyectos' : 'Proyectos recientes',
          items: ps.map((p) => ({
            id: `p${p.id_proyecto}`, icono: '📁', texto: p.nombre,
            pista: [p.estado, p.porcentaje_avance != null ? `${p.porcentaje_avance}%` : ''].filter(Boolean).join(' · '),
            ir: () => navigate(`/proyectos/${p.id_proyecto}`),
          })),
        });
      }
    }

    if (usuarios.length) {
      const items = usuarios.map((u) => ({
        id: `u${u.id_usuario}`, icono: '👤', texto: `${u.nombres} ${u.apellidos}`,
        pista: [u.rol, u.identificacion].filter(Boolean).join(' · '),
        ir: () => navigate(`/usuarios?q=${encodeURIComponent(u.identificacion || u.correo || u.nombres)}`),
      }));
      // Con filtros avanzados, un acceso para ver la lista completa en Usuarios.
      if (hayFiltros || texto) {
        const sp = new URLSearchParams();
        if (texto) sp.set('q', texto);
        if (rolUsuario && esAdmin) sp.set('rol', rolUsuario);
        if (estadoUsuario) sp.set('estado', estadoUsuario);
        items.push({
          id: 'u-todos', icono: '👥', texto: 'Ver todos en Usuarios', pista: '',
          ir: () => navigate(`/usuarios?${sp.toString()}`),
        });
      }
      out.push({ titulo: 'Usuarios', items });
    }

    if ((alcance === 'todo' || alcance === 'secciones') && !sinSecciones) {
      const nav = getNavItems(esAdmin, esInstructor)
        .filter((i) => !i.section && (!term || norm(i.label).includes(term)))
        .slice(0, term ? 5 : 8);
      if (nav.length) {
        out.push({
          titulo: 'Ir a',
          items: nav.map((i) => ({ id: `n${i.path}`, icono: i.icon, texto: i.label, pista: '', ir: () => navigate(i.path) })),
        });
      }
    }
    return out;
  }, [texto, valores, hayFiltros, consulta, alcance, proyectos, usuarios, rolUsuario, estadoUsuario, esAdmin, esInstructor, navigate]);

  const planos = useMemo(() => grupos.flatMap((g) => g.items), [grupos]);

  useEffect(() => { setActivo(0); }, [q, alcance]);
  useEffect(() => {
    listaRef.current?.querySelector('[aria-selected="true"]')?.scrollIntoView?.({ block: 'nearest' });
  }, [activo, abierto]);

  function elegir(item) {
    item?.ir();
    setAbierto(false);
    setQ('');
    setAlcance('todo');
    setUsuarios([]);
  }

  function agregarFiltro(clave) {
    setQ((v) => `${v.trim()}${v.trim() ? ' ' : ''}${clave}:`);
    inputRef.current?.focus();
  }

  function onKeyDown(e) {
    if (e.key === 'Escape') { e.preventDefault(); cerrar(); }
    else if (e.key === 'ArrowDown') { e.preventDefault(); setActivo((a) => (planos.length ? (a + 1) % planos.length : 0)); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); setActivo((a) => (planos.length ? (a - 1 + planos.length) % planos.length : 0)); }
    else if (e.key === 'Enter') { e.preventDefault(); elegir(planos[activo]); }
    else if (e.key === 'Tab') { // Tab / Shift+Tab cambian el alcance; el foco se queda en el campo
      e.preventDefault();
      const i = ALCANCES.findIndex((a) => a.id === alcance);
      setAlcance(ALCANCES[(i + (e.shiftKey ? -1 : 1) + ALCANCES.length) % ALCANCES.length].id);
    }
  }

  if (!abierto) return null;

  let indice = -1;
  return createPortal(
    <div className="sgp-busq" onMouseDown={(e) => { if (e.target === e.currentTarget) cerrar(); }}>
      <div className="sgp-busq__caja" role="dialog" aria-modal="true" aria-label="Búsqueda global" onKeyDown={onKeyDown}>
        <div className="sgp-busq__campo">
          <span aria-hidden="true">🔍</span>
          <input
            ref={inputRef}
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder={puedeVerUsuarios ? 'Busca proyectos, usuarios (nombre, cc o correo) o secciones…' : 'Busca proyectos o secciones…'}
            role="combobox"
            aria-expanded="true"
            aria-controls="sgp-busq-lista"
            aria-activedescendant={planos[activo] ? `sgp-busq-${planos[activo].id}` : undefined}
            aria-label="Buscar"
            autoComplete="off"
            spellCheck="false"
          />
          {buscando && <span className="sgp-busq__spin" aria-label="Buscando" />}
          <kbd>Esc</kbd>
        </div>

        <div className="sgp-busq__barra">
          <div className="sgp-busq__tabs" role="tablist" aria-label="Alcance de la búsqueda">
            {ALCANCES.map((a) => (
              <button
                key={a.id}
                type="button"
                role="tab"
                aria-selected={alcance === a.id}
                className={alcance === a.id ? 'is-sel' : ''}
                onClick={() => { setAlcance(a.id); inputRef.current?.focus(); }}
              >
                {a.label}
              </button>
            ))}
          </div>
          <div className="sgp-busq__filtros" aria-label="Filtros avanzados">
            {consulta.filtros.map((f) => (
              <span className="sgp-busq__chip" key={f.crudo}>
                {f.clave}: <strong>{f.valor || '…'}</strong>
                <button type="button" aria-label={`Quitar filtro ${f.clave}`} onClick={() => { setQ((v) => quitarFiltro(v, f.crudo)); inputRef.current?.focus(); }}>✕</button>
              </span>
            ))}
            {CLAVES.filter((c) => !consulta.filtros.some((f) => f.clave === c)
              && !(c === 'rol' && !puedeVerUsuarios)).map((c) => (
              <button type="button" key={c} className="sgp-busq__sug" onClick={() => agregarFiltro(c)}>+ {c}</button>
            ))}
          </div>
          {!q && (
            <p className="sgp-busq__tip">
              Búsqueda avanzada: <code>rol:instructor</code> <code>estado:activo</code> <code>avance:&gt;50</code> <code>instructor:laura</code>
            </p>
          )}
        </div>

        <div className="sgp-busq__lista" id="sgp-busq-lista" role="listbox" ref={listaRef}>
          {planos.length === 0 && (
            <p className="sgp-busq__vacio">{buscando ? 'Buscando…' : `Sin resultados para «${q}»`}</p>
          )}
          {grupos.map((g) => (
            <div key={g.titulo} role="group" aria-label={g.titulo}>
              <div className="sgp-busq__grupo">{g.titulo}</div>
              {g.items.map((it) => {
                indice += 1;
                const i = indice;
                return (
                  <div
                    key={it.id}
                    id={`sgp-busq-${it.id}`}
                    role="option"
                    aria-selected={i === activo}
                    className={`sgp-busq__item ${i === activo ? 'is-activo' : ''}`}
                    onMouseMove={() => setActivo(i)}
                    onClick={() => elegir(it)}
                  >
                    <span className="sgp-busq__icono" aria-hidden="true">{it.icono}</span>
                    <span className="sgp-busq__texto"><Resaltado texto={it.texto} q={q.trim()} /></span>
                    {it.pista && <span className="sgp-busq__pista">{it.pista}</span>}
                    {i === activo && <kbd className="sgp-busq__enter">↵</kbd>}
                  </div>
                );
              })}
            </div>
          ))}
        </div>

        <div className="sgp-busq__pie">
          <span><kbd>↑</kbd><kbd>↓</kbd> navegar</span>
          <span><kbd>↵</kbd> abrir</span>
          <span><kbd>Tab</kbd> alcance</span>
          <span><kbd>Esc</kbd> cerrar</span>
        </div>
      </div>
    </div>,
    portalDestino(),
  );
}

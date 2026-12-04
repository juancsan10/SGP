// =====================================================
// components/AppLayout.jsx
// Layout principal: sidebar + área de contenido
// NUEVO: el sidebar se puede contraer (solo íconos) con el botón «/»,
// y "Cerrar sesión" pide confirmación antes de salir.
// =====================================================
import { useState, useRef, useEffect, useLayoutEffect } from 'react';
import { Outlet, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { useNotificaciones } from '../context/NotificacionesContext.jsx';
import { ConfirmModal } from './helpers.jsx';
import ToastNotificaciones from './ToastNotificaciones.jsx';
import BusquedaGlobal, { BotonBusqueda } from './BusquedaGlobal.jsx';
import SelectorPaleta from './SelectorPaleta.jsx';
import PanelNotas from './PanelNotas.jsx';
import SelectorFoto from './SelectorFoto.jsx';
import { leerFoto, guardarFoto } from '../utils/foto.js';
import { leerPaleta, guardarPaleta, PALETA_POR_DEFECTO } from '../utils/paletas.js';
import { getNavItems } from '../utils/navegacion.js';

// La preferencia de contraído/expandido se recuerda en este navegador.
const CLAVE_SIDEBAR = 'sgp_sidebar_contraido';
function leerContraido() {
  try { return localStorage.getItem(CLAVE_SIDEBAR) === '1'; } catch { return false; }
}
function guardarContraido(valor) {
  try { localStorage.setItem(CLAVE_SIDEBAR, valor ? '1' : '0'); } catch { /* almacenamiento no disponible */ }
}



export default function AppLayout() {
  const { usuario, logout, esAdmin, esInstructor, rolClase } = useAuth();
  const { noLeidas, conectado, toasts } = useNotificaciones();
  const navigate  = useNavigate();
  const location  = useLocation();
  const navItems  = getNavItems(esAdmin, esInstructor);
  const [contraido, setContraido] = useState(leerContraido);
  const [confirmarSalida, setConfirmarSalida] = useState(false);

  // Paleta de colores elegida por esta persona (se recuerda por usuario en este navegador).
  const [paleta, setPaleta] = useState(() => leerPaleta(usuario?.id));
  const [selectorAbierto, setSelectorAbierto] = useState(false);
  useEffect(() => { setPaleta(leerPaleta(usuario?.id)); }, [usuario?.id]);
  function elegirPaleta(id) {
    setPaleta(id);
    guardarPaleta(usuario?.id, id);
  }

  // Foto de perfil (en lugar de las iniciales) y menú de la cuenta, que empieza contraído.
  const [foto, setFoto] = useState(() => leerFoto(usuario?.id));
  const [fotoAbierta, setFotoAbierta] = useState(false);
  const [cuentaAbierta, setCuentaAbierta] = useState(false);
  useEffect(() => { setFoto(leerFoto(usuario?.id)); }, [usuario?.id]);
  function guardarFotoPerfil(dataUrl) {
    if (!guardarFoto(usuario?.id, dataUrl)) return false;
    setFoto(dataUrl);
    return true;
  }

  // La campana de «Notificaciones» se sacude cuando llega un aviso nuevo en vivo.
  // Se detecta por el id del último aviso flotante: al cargar la página la lista
  // empieza vacía, así que no suena por las notificaciones ya existentes.
  const ultimoAviso = toasts?.[0]?.id;
  const avisoPrevio = useRef(ultimoAviso);
  const temporizadorCampana = useRef(null);
  const [campanaSacude, setCampanaSacude] = useState(false);
  useEffect(() => {
    if (ultimoAviso && ultimoAviso !== avisoPrevio.current) {
      setCampanaSacude(true);
      clearTimeout(temporizadorCampana.current);
      temporizadorCampana.current = setTimeout(() => setCampanaSacude(false), 1000);
    }
    avisoPrevio.current = ultimoAviso;
  }, [ultimoAviso]);
  useEffect(() => () => clearTimeout(temporizadorCampana.current), []);

  // Indicador del menú: una sola barra que se desliza hasta el ítem activo
  // (en vez de aparecer y desaparecer en cada botón).
  const navRef = useRef(null);
  const [indicador, setIndicador] = useState({ top: 0, alto: 0, listo: false });
  useLayoutEffect(() => {
    const activo = navRef.current?.querySelector('.nav-link.active');
    if (!activo) { setIndicador(i => ({ ...i, alto: 0 })); return; }
    setIndicador(i => ({ top: activo.offsetTop + 8, alto: Math.max(0, activo.offsetHeight - 16), listo: i.listo }));
    // La primera medición no se anima: la barra nace ya en su sitio.
    const t = requestAnimationFrame(() => setIndicador(i => (i.listo ? i : { ...i, listo: true })));
    return () => cancelAnimationFrame(t);
  }, [location.pathname, contraido, navItems.length]);

  // Luz que sigue al cursor sobre las tarjetas: solo guarda dónde está el mouse
  // (--mx / --my); el brillo lo pinta el CSS y solo con mouse y sin «reducir movimiento».
  function seguirLuz(e) {
    const tarjeta = e.target.closest?.('.stat-card, .project-card');
    if (!tarjeta) return;
    const caja = tarjeta.getBoundingClientRect();
    tarjeta.style.setProperty('--mx', `${e.clientX - caja.left}px`);
    tarjeta.style.setProperty('--my', `${e.clientY - caja.top}px`);
  }

  function alternarSidebar() {
    setContraido(c => { guardarContraido(!c); return !c; });
  }

  // Iniciales del usuario para el avatar
  const initials = usuario
    ? `${usuario.nombres?.[0] ?? ''}${usuario.apellidos?.[0] ?? ''}`.toUpperCase()
    : '?';

  function handleLogout() {
    setConfirmarSalida(false);
    logout();
    navigate('/login');
  }

  return (
    <div
      className={`app-layout ${rolClase} ${contraido ? 'sidebar-contraido' : ''}`}
      data-paleta={paleta === PALETA_POR_DEFECTO ? undefined : paleta}
    >
      {/* ── Sidebar ───────────────────────────────── */}
      <aside className="sidebar">
        {/* Logo + botón para contraer/expandir */}
        <div className="sidebar-brand">
          <div className="sidebar-brand-logo">
            <div className="sidebar-brand-icon">S</div>
            <div className="sidebar-brand-text">
              <h2>SGP SENA</h2>
              <span>Gestión de Proyectos</span>
            </div>
          </div>
          <button
            type="button"
            className="sidebar-toggle"
            onClick={alternarSidebar}
            title={contraido ? 'Expandir menú' : 'Contraer menú'}
            aria-label={contraido ? 'Expandir menú' : 'Contraer menú'}
            aria-expanded={!contraido}
          >
            {contraido ? '»' : '«'}
          </button>
        </div>

        {/* Búsqueda global (Ctrl/⌘ + K) */}
        {!contraido && (
          <div style={{ padding: '4px 10px 0' }}>
            <BotonBusqueda className="sgp-buscar-btn--sidebar">Buscar…</BotonBusqueda>
          </div>
        )}

        {/* Navegación */}
        <nav className="sidebar-nav" ref={navRef}>
          {navItems.map((item, i) =>
            item.section ? (
              <div key={i} className="nav-section-label">{item.label}</div>
            ) : (
              <button
                key={item.path}
                className={`nav-link ${location.pathname.startsWith(item.path) ? 'active' : ''}`}
                onClick={() => navigate(item.path)}
                title={contraido ? (item.path === '/notificaciones' && noLeidas > 0 ? `${item.label} (${noLeidas} sin leer)` : item.label) : undefined}
              >
                <span className={`icon ${item.path === '/notificaciones' && campanaSacude ? 'campana-sacude' : ''}`} style={{ position: 'relative' }}>
                  {item.icon}
                  {item.path === '/notificaciones' && noLeidas > 0 && contraido && (
                    <span className="sidebar-dot-badge" />
                  )}
                </span>
                <span className="nav-label">
                  <span>{item.label}</span>
                  {item.path === '/notificaciones' && noLeidas > 0 && (
                    <span className="sidebar-notif-pill" id="sidebar-notif-badge">
                      {noLeidas > 99 ? '99+' : noLeidas}
                    </span>
                  )}
                </span>
              </button>
            )
          )}
          <span
            className={`nav-indicador ${indicador.listo ? 'nav-indicador--listo' : ''}`}
            style={{ '--ind-top': `${indicador.top}px`, '--ind-alto': `${indicador.alto}px` }}
            aria-hidden="true"
          />
        </nav>

        {/* Usuario + logout */}
        <div className="sidebar-footer">
          <button
            type="button"
            className={`sidebar-user sidebar-user-boton ${cuentaAbierta ? 'abierto' : ''}`}
            aria-expanded={cuentaAbierta}
            aria-controls="menu-cuenta"
            title={contraido ? `${usuario?.nombres ?? ''} ${usuario?.apellidos ?? ''} · ${usuario?.rol ?? ''}` : undefined}
            onClick={() => setCuentaAbierta((a) => !a)}
          >
            <span className={`sidebar-avatar ${foto ? 'con-foto' : ''}`}>
              {foto ? <img src={foto} alt="" /> : initials}
            </span>
            <span className="sidebar-user-info">
              <span className="sidebar-user-name">{usuario?.nombres} {usuario?.apellidos}</span>
              <span className="sidebar-user-role">{usuario?.rol}</span>
            </span>
            <span className="sidebar-user-flecha" aria-hidden="true">›</span>
          </button>
          <div id="menu-cuenta" className={`menu-cuenta ${cuentaAbierta ? 'abierto' : ''}`} aria-hidden={!cuentaAbierta} inert={cuentaAbierta ? undefined : ''}>
            <div className="menu-cuenta-interior">
              <button type="button" className="nav-link" onClick={() => setFotoAbierta(true)} title={contraido ? 'Foto de perfil' : undefined}>
                <span className="icon">📷</span>
                <span className="nav-label">Foto de perfil</span>
              </button>
              <button type="button" className="nav-link" onClick={() => setSelectorAbierto(true)} title={contraido ? 'Paleta de colores' : undefined}>
                <span className="icon">🎨</span>
                <span className="nav-label">Paleta de colores</span>
              </button>
            </div>
          </div>
          <button
            className="nav-link"
            onClick={() => setConfirmarSalida(true)}
            style={{ marginTop: 4 }}
            title={contraido ? 'Cerrar sesión' : undefined}
          >
            <span className="icon">🚪</span>
            <span className="nav-label">Cerrar sesión</span>
          </button>

          {/* Indicador de estado en tiempo real (RF4.4 / HU-28) */}
          <div style={{ padding: '6px 12px 2px', display: 'flex', alignItems: 'center', gap: 6, opacity: 0.85 }} title={conectado ? 'Conexión WebSocket activa en tiempo real' : 'Conectando servicio en tiempo real...'}>
            <span className="live-indicator-dot" style={{ background: conectado ? '#10b981' : '#f59e0b' }} />
            {!contraido && (
              <span style={{ fontSize: 10, color: 'var(--text-muted, #94a3b8)', letterSpacing: '0.02em' }}>
                {conectado ? 'Tiempo real activo' : 'Conectando…'}
              </span>
            )}
          </div>
        </div>
      </aside>

      {/* ── Contenido ─────────────────────────────── */}
      <BusquedaGlobal />
      <main className="main-content" onMouseMove={seguirLuz}>
        {/* NUEVO: la "key" reinicia la animación de entrada en cada cambio de ruta */}
        <div key={location.pathname} className="route-transition">
          <Outlet />
        </div>
      </main>

      {(esAdmin || esInstructor) && <PanelNotas key={usuario?.id} idUsuario={usuario?.id} />}

      <SelectorFoto
        abierto={fotoAbierta}
        actual={foto}
        iniciales={initials}
        onGuardar={guardarFotoPerfil}
        onCerrar={() => setFotoAbierta(false)}
      />

      <SelectorPaleta
        abierto={selectorAbierto}
        actual={paleta}
        onElegir={elegirPaleta}
        onCerrar={() => setSelectorAbierto(false)}
      />

      {/* NUEVO: confirmación antes de cerrar sesión */}
      <ConfirmModal
        abierto={confirmarSalida}
        tipo="advertencia"
        titulo="¿Cerrar sesión?"
        mensaje="Tendrás que volver a ingresar tu correo y contraseña para continuar."
        textoConfirmar="Sí, cerrar sesión"
        textoCancelar="Cancelar"
        onConfirmar={handleLogout}
        onCancelar={() => setConfirmarSalida(false)}
      />

      {/* Alertas flotantes en tiempo real (RF4.4 / HU-28) */}
      <ToastNotificaciones />
    </div>
  );
}

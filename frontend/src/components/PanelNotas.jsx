// =====================================================
// components/PanelNotas.jsx
// Panel desplegable a la derecha con pendientes y notas personales
// (Administrador e Instructor). Se guarda por usuario en este navegador.
// =====================================================
import { useCallback, useEffect, useRef, useState } from 'react';
import {
  COLORES_NOTA, MAX_TEXTO_NOTA, MAX_TEXTO_PENDIENTE, leerNotas, guardarNotas,
  agregarPendiente, alternarPendiente, eliminarPendiente, limpiarHechos, ordenarPendientes, progreso,
  agregarNota, editarNota, alternarFijada, eliminarNota, ordenarNotas, contarPorHacer,
} from '../utils/notasPendientes.js';

const NOMBRE_COLOR = { amarillo: 'Amarillo', verde: 'Verde', azul: 'Azul', rosa: 'Rosa', gris: 'Gris' };

function Pendientes({ datos, actualizar }) {
  const [texto, setTexto] = useState('');
  const { total, hechos, porcentaje } = progreso(datos.pendientes);

  function enviar(e) {
    e.preventDefault();
    if (!texto.trim()) return;
    actualizar((d) => agregarPendiente(d, texto));
    setTexto('');
  }

  return (
    <div className="notas-seccion">
      <form className="notas-agregar" onSubmit={enviar}>
        <input
          className="form-input"
          value={texto}
          maxLength={MAX_TEXTO_PENDIENTE}
          onChange={(e) => setTexto(e.target.value)}
          placeholder="Nuevo pendiente…"
          aria-label="Nuevo pendiente"
          data-autofocus
        />
        <button type="submit" className="btn btn-primary btn-sm" disabled={!texto.trim()}>Agregar</button>
      </form>

      {total > 0 && (
        <div className="notas-progreso">
          <div className="notas-progreso-texto">
            <span>{hechos} de {total} completados</span>
            <strong>{porcentaje}%</strong>
          </div>
          <div className="notas-progreso-barra" role="progressbar" aria-label="Pendientes completados"
            aria-valuemin={0} aria-valuemax={100} aria-valuenow={porcentaje}>
            <span style={{ width: `${porcentaje}%` }} />
          </div>
        </div>
      )}

      {total === 0 ? (
        <p className="notas-vacio"><span aria-hidden="true">✅</span>Sin pendientes. Anota lo que no quieres olvidar.</p>
      ) : (
        <ul className="notas-lista">
          {ordenarPendientes(datos.pendientes).map((p) => (
            <li key={p.id} className={`notas-item ${p.hecho ? 'hecho' : ''}`}>
              <label>
                <input type="checkbox" checked={p.hecho} onChange={() => actualizar((d) => alternarPendiente(d, p.id))} />
                <span className="notas-check" aria-hidden="true" />
                <span className="notas-item-texto">{p.texto}</span>
              </label>
              <button type="button" className="notas-icono" aria-label={`Eliminar pendiente: ${p.texto}`}
                onClick={() => actualizar((d) => eliminarPendiente(d, p.id))}>✕</button>
            </li>
          ))}
        </ul>
      )}

      {hechos > 0 && (
        <button type="button" className="btn btn-secondary btn-sm notas-limpiar" onClick={() => actualizar(limpiarHechos)}>
          Limpiar completados ({hechos})
        </button>
      )}
    </div>
  );
}

function SelectorColor({ valor, onCambio }) {
  return (
    <div className="notas-colores" role="group" aria-label="Color de la nota">
      {COLORES_NOTA.map((c) => (
        <button key={c} type="button" className={`notas-color notas-color--${c} ${valor === c ? 'activo' : ''}`}
          aria-label={NOMBRE_COLOR[c]} aria-pressed={valor === c} onClick={() => onCambio(c)} />
      ))}
    </div>
  );
}

function TarjetaNota({ nota, actualizar }) {
  const [editando, setEditando] = useState(false);
  const [texto, setTexto] = useState(nota.texto);
  const [color, setColor] = useState(nota.color);
  const [confirmar, setConfirmar] = useState(false);

  useEffect(() => {
    if (!confirmar) return undefined;
    const t = setTimeout(() => setConfirmar(false), 3000);
    return () => clearTimeout(t);
  }, [confirmar]);

  if (editando) {
    return (
      <li className={`notas-nota notas-nota--${color}`}>
        <textarea className="form-textarea" value={texto} maxLength={MAX_TEXTO_NOTA} rows={4}
          aria-label="Editar nota" onChange={(e) => setTexto(e.target.value)} />
        <SelectorColor valor={color} onCambio={setColor} />
        <div className="notas-nota-acciones">
          <button type="button" className="btn btn-primary btn-sm" disabled={!texto.trim()}
            onClick={() => { actualizar((d) => editarNota(d, nota.id, { texto, color })); setEditando(false); }}>Guardar</button>
          <button type="button" className="btn btn-secondary btn-sm"
            onClick={() => { setTexto(nota.texto); setColor(nota.color); setEditando(false); }}>Cancelar</button>
        </div>
      </li>
    );
  }

  return (
    <li className={`notas-nota notas-nota--${nota.color} ${nota.fijada ? 'fijada' : ''}`}>
      <p className="notas-nota-texto">{nota.texto}</p>
      <div className="notas-nota-acciones">
        <button type="button" className="notas-icono" aria-pressed={nota.fijada}
          aria-label={nota.fijada ? 'Quitar de fijadas' : 'Fijar nota'}
          onClick={() => actualizar((d) => alternarFijada(d, nota.id))}>📌</button>
        <button type="button" className="notas-icono" aria-label="Editar nota" onClick={() => setEditando(true)}>✏️</button>
        <button type="button" className={`notas-icono ${confirmar ? 'peligro' : ''}`}
          aria-label={confirmar ? 'Confirmar eliminar nota' : 'Eliminar nota'}
          onClick={() => (confirmar ? actualizar((d) => eliminarNota(d, nota.id)) : setConfirmar(true))}>
          {confirmar ? '¿Seguro?' : '🗑️'}
        </button>
      </div>
    </li>
  );
}

function Notas({ datos, actualizar }) {
  const [texto, setTexto] = useState('');
  const [color, setColor] = useState('amarillo');

  function enviar(e) {
    e.preventDefault();
    if (!texto.trim()) return;
    actualizar((d) => agregarNota(d, texto, color));
    setTexto('');
  }

  return (
    <div className="notas-seccion">
      <form className="notas-agregar notas-agregar--nota" onSubmit={enviar}>
        <textarea className="form-textarea" value={texto} maxLength={MAX_TEXTO_NOTA} rows={3}
          onChange={(e) => setTexto(e.target.value)} placeholder="Escribe una nota…" aria-label="Nueva nota" data-autofocus />
        <div className="notas-agregar-pie">
          <SelectorColor valor={color} onCambio={setColor} />
          <button type="submit" className="btn btn-primary btn-sm" disabled={!texto.trim()}>Agregar nota</button>
        </div>
      </form>

      {datos.notas.length === 0 ? (
        <p className="notas-vacio"><span aria-hidden="true">📝</span>Sin notas. Guarda aquí ideas, acuerdos o recordatorios.</p>
      ) : (
        <ul className="notas-lista-notas">
          {ordenarNotas(datos.notas).map((n) => <TarjetaNota key={n.id} nota={n} actualizar={actualizar} />)}
        </ul>
      )}
    </div>
  );
}

export default function PanelNotas({ idUsuario }) {
  const [abierto, setAbierto] = useState(false);
  const [pestana, setPestana] = useState('pendientes');
  const [datos, setDatos] = useState(() => leerNotas(idUsuario));
  const asaRef = useRef(null);
  const panelRef = useRef(null);
  const pendientesPorHacer = contarPorHacer(datos);

  const actualizar = useCallback((fn) => {
    setDatos((actual) => {
      const nuevo = fn(actual);
      if (nuevo !== actual) guardarNotas(idUsuario, nuevo);
      return nuevo;
    });
  }, [idUsuario]);

  // Escape cierra el panel y devuelve el foco al botón
  useEffect(() => {
    if (!abierto) return undefined;
    const alTeclear = (e) => {
      if (e.key === 'Escape') { setAbierto(false); asaRef.current?.focus(); }
    };
    document.addEventListener('keydown', alTeclear);
    return () => document.removeEventListener('keydown', alTeclear);
  }, [abierto]);

  // Al abrir o cambiar de pestaña se enfoca el campo para escribir
  useEffect(() => {
    if (!abierto) return;
    panelRef.current?.querySelector('[data-autofocus]')?.focus();
  }, [abierto, pestana]);

  return (
    <div className={`notas-wrap ${abierto ? 'abierto' : ''}`}>
      <button ref={asaRef} type="button" className="notas-asa" aria-expanded={abierto} aria-controls="panel-notas"
        aria-label={abierto ? 'Cerrar notas y pendientes' : `Abrir notas y pendientes${pendientesPorHacer ? `, ${pendientesPorHacer} por hacer` : ''}`}
        onClick={() => setAbierto((a) => !a)}>
        <span className="notas-asa-icono" aria-hidden="true">{abierto ? '›' : '📝'}</span>
        {!abierto && pendientesPorHacer > 0 && <span className="notas-asa-contador" aria-hidden="true">{pendientesPorHacer}</span>}
      </button>

      <aside id="panel-notas" ref={panelRef} className="notas-panel" aria-label="Notas y pendientes"
        aria-hidden={!abierto} inert={abierto ? undefined : ''}>
        <header className="notas-cabecera">
          <h2>Notas y pendientes</h2>
          <button type="button" className="notas-icono" aria-label="Cerrar panel" onClick={() => { setAbierto(false); asaRef.current?.focus(); }}>✕</button>
        </header>

        <div className="notas-pestanas" role="tablist" aria-label="Secciones">
          {[['pendientes', 'Pendientes', pendientesPorHacer], ['notas', 'Notas', datos.notas.length]].map(([id, nombre, cuenta]) => (
            <button key={id} type="button" role="tab" id={`pestana-${id}`} aria-selected={pestana === id}
              aria-controls={`panel-${id}`} className={pestana === id ? 'activa' : ''} onClick={() => setPestana(id)}>
              {nombre}{cuenta > 0 && <span className="notas-pestana-cuenta">{cuenta}</span>}
            </button>
          ))}
        </div>

        <div className="notas-cuerpo" role="tabpanel" id={`panel-${pestana}`} aria-labelledby={`pestana-${pestana}`} key={pestana}>
          {pestana === 'pendientes' ? <Pendientes datos={datos} actualizar={actualizar} /> : <Notas datos={datos} actualizar={actualizar} />}
        </div>

        <footer className="notas-pie">Se guardan solo en este navegador.</footer>
      </aside>
    </div>
  );
}

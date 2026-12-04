// =====================================================
// components/DescripcionProyecto.jsx
// Apartado "Descripción" del Resumen del proyecto. Se escribe en Markdown.
// El Aprendiz con el rol "Líder del proyecto" (lo asigna el instructor)
// puede crearla y editarla, con pestañas Escribir / Vista previa.
// =====================================================
import { useEffect, useRef, useState } from 'react';
import { renderMarkdown, aplicarFormato } from '../utils/markdown.jsx';

export const MAX_DESCRIPCION = 5000;
export const ROL_LIDER = 'líder del proyecto';

// El rol es texto libre del catálogo del instructor: se compara sin mayúsculas ni espacios sobrantes.
export const esRolLider = (rol) => String(rol ?? '').trim().toLowerCase() === ROL_LIDER;

const HERRAMIENTAS = [
  ['titulo', 'Título', 'H'], ['negrita', 'Negrita', 'B'], ['cursiva', 'Cursiva', 'I'], ['codigo', 'Código', '‹›'],
  ['lista', 'Lista', '•'], ['numerada', 'Lista numerada', '1.'], ['tareas', 'Lista de tareas', '☑'],
  ['cita', 'Cita', '❝'], ['enlace', 'Enlace', '🔗'],
];

export default function DescripcionProyecto({ descripcion, puedeEditar, onGuardar }) {
  const [editando, setEditando] = useState(false);
  const [pestana, setPestana] = useState('escribir');
  const [texto, setTexto] = useState(descripcion || '');
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState('');
  const [guardado, setGuardado] = useState(false);
  const campoRef = useRef(null);
  const seleccion = useRef(null);

  useEffect(() => { if (!editando) setTexto(descripcion || ''); }, [descripcion, editando]);
  useEffect(() => { if (editando && pestana === 'escribir') campoRef.current?.focus(); }, [editando, pestana]);
  // Tras una herramienta, deja seleccionado el texto insertado
  useEffect(() => {
    if (seleccion.current && campoRef.current) {
      campoRef.current.setSelectionRange(seleccion.current.inicio, seleccion.current.fin);
      seleccion.current = null;
    }
  }, [texto]);
  useEffect(() => {
    if (!guardado) return undefined;
    const t = setTimeout(() => setGuardado(false), 2500);
    return () => clearTimeout(t);
  }, [guardado]);

  const limpio = texto.trim();
  const sinCambios = limpio === (descripcion || '').trim();

  function abrir() { setError(''); setGuardado(false); setTexto(descripcion || ''); setPestana('escribir'); setEditando(true); }
  function cancelar() { setEditando(false); setError(''); }

  function herramienta(tipo) {
    const c = campoRef.current;
    const r = aplicarFormato(texto, c?.selectionStart ?? texto.length, c?.selectionEnd ?? texto.length, tipo);
    if (r.valor.length > MAX_DESCRIPCION) return;
    seleccion.current = { inicio: r.inicio, fin: r.fin };
    setTexto(r.valor);
    c?.focus();
  }

  async function guardar(e) {
    e.preventDefault();
    if (!limpio || sinCambios || guardando) return;
    setGuardando(true); setError('');
    try {
      await onGuardar(limpio);
      setEditando(false); setGuardado(true);
    } catch (err) {
      setError(err.response?.data?.message || 'No se pudo guardar la descripción');
    } finally {
      setGuardando(false);
    }
  }

  return (
    <section className="card descripcion-card" aria-labelledby="descripcion-titulo">
      <div className="card-header descripcion-cabecera">
        <span aria-hidden="true">📝</span>
        <strong id="descripcion-titulo">Descripción</strong>
        <span className="descripcion-md" title="Puedes usar formato Markdown">Markdown</span>
        {puedeEditar && !editando && (
          <button type="button" className="btn btn-secondary btn-sm descripcion-editar" onClick={abrir}>
            {descripcion ? '✏️ Editar descripción' : '＋ Agregar descripción'}
          </button>
        )}
        {guardado && <span className="descripcion-ok" role="status">✓ Descripción guardada</span>}
      </div>

      <div className="card-body">
        {editando ? (
          <form className="descripcion-editor" onSubmit={guardar}>
            <div className="descripcion-barra-editor">
              <div className="descripcion-pestanas" role="tablist" aria-label="Modo del editor">
                {[['escribir', 'Escribir'], ['vista', 'Vista previa']].map(([id, nombre]) => (
                  <button key={id} type="button" role="tab" aria-selected={pestana === id} className={pestana === id ? 'activa' : ''} onClick={() => setPestana(id)}>{nombre}</button>
                ))}
              </div>
              {pestana === 'escribir' && (
                <div className="descripcion-herramientas" role="toolbar" aria-label="Formato">
                  {HERRAMIENTAS.map(([id, nombre, simbolo]) => (
                    <button key={id} type="button" className={`herr-${id}`} title={nombre} aria-label={nombre} onClick={() => herramienta(id)}>{simbolo}</button>
                  ))}
                </div>
              )}
            </div>

            {pestana === 'escribir' ? (
              <>
                <label className="sr-only" htmlFor="descripcion-proyecto">Descripción del proyecto</label>
                <textarea id="descripcion-proyecto" ref={campoRef} className="form-textarea" rows={10} value={texto}
                  maxLength={MAX_DESCRIPCION} placeholder={'¿De qué trata el proyecto y qué busca lograr?\n\nPuedes usar **negrita**, listas, títulos (## Objetivo), tablas y enlaces.'}
                  onChange={(e) => setTexto(e.target.value)}
                  onKeyDown={(e) => { if (e.key === 'Escape') { e.stopPropagation(); cancelar(); } }} />
              </>
            ) : (
              <div className="md descripcion-previa" aria-label="Vista previa">
                {limpio ? renderMarkdown(texto) : <p className="descripcion-vacia">No hay nada que previsualizar todavía.</p>}
              </div>
            )}

            <div className="descripcion-pie">
              <span className="descripcion-contador">{texto.length} / {MAX_DESCRIPCION}</span>
              <span className="descripcion-acciones">
                <button type="button" className="btn btn-secondary btn-sm" onClick={cancelar} disabled={guardando}>Cancelar</button>
                <button type="submit" className="btn btn-primary btn-sm" disabled={!limpio || sinCambios || guardando}>
                  {guardando ? 'Guardando…' : 'Guardar descripción'}
                </button>
              </span>
            </div>
            {error && <div className="alert alert-error" role="alert">{error}</div>}
          </form>
        ) : descripcion ? (
          <div className="md">{renderMarkdown(descripcion)}</div>
        ) : (
          <p className="descripcion-vacia">{puedeEditar ? 'Este proyecto aún no tiene descripción. Cuéntale al equipo de qué trata.' : 'Este proyecto aún no tiene descripción.'}</p>
        )}
        {puedeEditar && !editando && <p className="descripcion-nota">Puedes editarla por tu rol de líder del proyecto.</p>}
      </div>
    </section>
  );
}

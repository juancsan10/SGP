// =====================================================
// components/DescripcionProyecto.jsx
// Descripción del proyecto en la pestaña Resumen. El Aprendiz con el rol
// "Líder del proyecto" (lo asigna el instructor) puede crearla y editarla.
// =====================================================
import { useEffect, useRef, useState } from 'react';

export const MAX_DESCRIPCION = 5000;
export const ROL_LIDER = 'líder del proyecto';

// El rol es texto libre del catálogo del instructor: se compara sin mayúsculas ni espacios sobrantes.
export const esRolLider = (rol) => String(rol ?? '').trim().toLowerCase() === ROL_LIDER;

export default function DescripcionProyecto({ descripcion, puedeEditar, onGuardar }) {
  const [editando, setEditando] = useState(false);
  const [texto, setTexto] = useState(descripcion || '');
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState('');
  const [guardado, setGuardado] = useState(false);
  const campoRef = useRef(null);

  useEffect(() => { if (!editando) setTexto(descripcion || ''); }, [descripcion, editando]);
  useEffect(() => { if (editando) campoRef.current?.focus(); }, [editando]);
  useEffect(() => {
    if (!guardado) return undefined;
    const t = setTimeout(() => setGuardado(false), 2500);
    return () => clearTimeout(t);
  }, [guardado]);

  const limpio = texto.trim();
  const sinCambios = limpio === (descripcion || '').trim();

  function abrir() { setError(''); setGuardado(false); setTexto(descripcion || ''); setEditando(true); }
  function cancelar() { setEditando(false); setError(''); }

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

  if (editando) {
    return (
      <form className="descripcion-editor" onSubmit={guardar}>
        <label className="form-label" htmlFor="descripcion-proyecto">Descripción del proyecto</label>
        <textarea id="descripcion-proyecto" ref={campoRef} className="form-textarea" rows={6} value={texto}
          maxLength={MAX_DESCRIPCION} placeholder="¿De qué trata el proyecto y qué busca lograr?"
          onChange={(e) => setTexto(e.target.value)}
          onKeyDown={(e) => { if (e.key === 'Escape') { e.stopPropagation(); cancelar(); } }} />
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
    );
  }

  return (
    <div className="descripcion-vista">
      {descripcion
        ? <p className="descripcion-texto">{descripcion}</p>
        : <p className="descripcion-texto descripcion-vacia">{puedeEditar ? 'Este proyecto aún no tiene descripción.' : '—'}</p>}
      {puedeEditar && (
        <div className="descripcion-barra">
          <button type="button" className="btn btn-secondary btn-sm" onClick={abrir}>
            {descripcion ? '✏️ Editar descripción' : '＋ Agregar descripción'}
          </button>
          <span className="descripcion-nota">Puedes hacerlo por tu rol de líder del proyecto.</span>
          {guardado && <span className="descripcion-ok" role="status">✓ Descripción guardada</span>}
        </div>
      )}
    </div>
  );
}

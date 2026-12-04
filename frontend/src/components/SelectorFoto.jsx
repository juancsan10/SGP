// =====================================================
// components/SelectorFoto.jsx
// Aviso para elegir, cambiar o quitar la foto de perfil. La imagen se recorta
// al centro y se guarda para este usuario en este navegador.
// =====================================================
import { useEffect, useRef, useState } from 'react';
import { ModalHeader, useModalAccesible } from './helpers.jsx';
import { procesarFoto, validarArchivoFoto, TIPOS_FOTO } from '../utils/foto.js';

export default function SelectorFoto({ abierto, actual, iniciales, onGuardar, onCerrar }) {
  const ref = useModalAccesible(abierto, onCerrar);
  const entrada = useRef(null);
  const [nueva, setNueva] = useState(null);     // foto elegida, aún sin guardar
  const [quitar, setQuitar] = useState(false);
  const [error, setError] = useState('');
  const [procesando, setProcesando] = useState(false);

  useEffect(() => { if (abierto) { setNueva(null); setQuitar(false); setError(''); } }, [abierto]);
  if (!abierto) return null;

  const mostrada = quitar ? null : (nueva || actual);
  const hayCambio = quitar ? Boolean(actual) : Boolean(nueva);

  async function elegir(e) {
    const archivo = e.target.files?.[0];
    e.target.value = '';
    const problema = validarArchivoFoto(archivo);
    if (problema) { setError(problema); return; }
    setError(''); setProcesando(true);
    try { setNueva(await procesarFoto(archivo)); setQuitar(false); }
    catch { setError('No se pudo leer la imagen. Prueba con otra.'); }
    finally { setProcesando(false); }
  }

  function guardar() {
    const ok = onGuardar(quitar ? null : nueva);
    if (ok === false) { setError('No se pudo guardar: el navegador no tiene espacio disponible.'); return; }
    onCerrar();
  }

  return (
    <div className="modal-overlay" onClick={onCerrar}>
      <div className="modal" ref={ref} role="dialog" aria-modal="true" aria-labelledby="foto-titulo"
        style={{ maxWidth: 420 }} onClick={(e) => e.stopPropagation()}>
        <ModalHeader id="foto-titulo" icono="📷" titulo="Foto de perfil"
          descripcion="Se muestra en lugar de tus iniciales. Se guarda para tu usuario en este navegador." onClose={onCerrar} />
        <div className="modal-body foto-cuerpo">
          <div className="foto-vista" aria-live="polite">
            {mostrada
              ? <img src={mostrada} alt="Vista previa de tu foto" />
              : <span className="foto-iniciales" aria-label="Tus iniciales">{iniciales}</span>}
          </div>
          <input ref={entrada} type="file" accept={TIPOS_FOTO.join(',')} className="sr-only" aria-label="Elegir imagen" onChange={elegir} tabIndex={-1} />
          <div className="foto-acciones">
            <button type="button" className="btn btn-secondary" onClick={() => entrada.current?.click()} disabled={procesando}>
              {procesando ? 'Procesando…' : mostrada ? 'Elegir otra imagen' : 'Elegir imagen'}
            </button>
            {mostrada && <button type="button" className="btn btn-secondary" onClick={() => { setQuitar(true); setNueva(null); setError(''); }}>Quitar foto</button>}
          </div>
          <p className="foto-ayuda">PNG, JPG, WebP o GIF de hasta 8 MB. Se recorta al centro en cuadrado.</p>
          {error && <div className="alert alert-error" role="alert">{error}</div>}
        </div>
        <div className="modal-footer">
          <button type="button" className="btn btn-secondary" onClick={onCerrar}>Cancelar</button>
          <button type="button" className="btn btn-primary" onClick={guardar} disabled={!hayCambio || procesando}>Guardar</button>
        </div>
      </div>
    </div>
  );
}

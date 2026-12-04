// =====================================================
// utils/foto.js
// Foto de perfil personalizada. El backend no tiene dónde guardarla, así que
// se guarda por usuario en este navegador (localStorage) como imagen cuadrada
// pequeña (JPEG de 256 px), igual que la paleta de colores y las notas.
// =====================================================
export const LADO_FOTO = 256;
export const MAX_BYTES_ORIGINAL = 8 * 1024 * 1024;
export const TIPOS_FOTO = ['image/png', 'image/jpeg', 'image/webp', 'image/gif'];

const clave = (idUsuario) => `sgp_foto_${idUsuario}`;
const esDataUrlImagen = (v) => typeof v === 'string' && /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(v);

export function leerFoto(idUsuario) {
  if (idUsuario == null) return null;
  try {
    const v = localStorage.getItem(clave(idUsuario));
    return esDataUrlImagen(v) ? v : null;
  } catch { return null; }
}

// Devuelve true si quedó guardada (puede fallar si el navegador no tiene espacio).
export function guardarFoto(idUsuario, dataUrl) {
  if (idUsuario == null) return false;
  try {
    if (dataUrl == null) { localStorage.removeItem(clave(idUsuario)); return true; }
    if (!esDataUrlImagen(dataUrl)) return false;
    localStorage.setItem(clave(idUsuario), dataUrl);
    return true;
  } catch { return false; }
}

export function validarArchivoFoto(archivo) {
  if (!archivo) return 'Elige una imagen.';
  if (!TIPOS_FOTO.includes(archivo.type)) return 'El archivo debe ser una imagen PNG, JPG, WebP o GIF.';
  if (archivo.size > MAX_BYTES_ORIGINAL) return 'La imagen pesa más de 8 MB. Elige una más liviana.';
  return '';
}

// Recorta al centro en cuadrado, reduce a LADO_FOTO y devuelve un data URL JPEG.
export function procesarFoto(archivo, lado = LADO_FOTO) {
  return new Promise((resolver, rechazar) => {
    const url = URL.createObjectURL(archivo);
    const img = new Image();
    img.onload = () => {
      try {
        const corte = Math.min(img.naturalWidth, img.naturalHeight);
        if (!corte) throw new Error('imagen vacía');
        const lienzo = document.createElement('canvas');
        lienzo.width = lado; lienzo.height = lado;
        const ctx = lienzo.getContext('2d');
        ctx.fillStyle = '#ffffff'; // los PNG transparentes quedan sobre blanco
        ctx.fillRect(0, 0, lado, lado);
        ctx.drawImage(img, (img.naturalWidth - corte) / 2, (img.naturalHeight - corte) / 2, corte, corte, 0, 0, lado, lado);
        resolver(lienzo.toDataURL('image/jpeg', 0.85));
      } catch (e) { rechazar(e); } finally { URL.revokeObjectURL(url); }
    };
    img.onerror = () => { URL.revokeObjectURL(url); rechazar(new Error('No se pudo leer la imagen')); };
    img.src = url;
  });
}

// =====================================================
// utils/markdown.jsx
// Markdown básico sin dependencias y sin HTML: todo se arma como elementos de
// React (no usa dangerouslySetInnerHTML), así que un texto con <script> o
// <img onerror> se muestra como texto y no se ejecuta.
//
// Admite: # títulos (1–4) · **negrita** · *cursiva* / _cursiva_ · ~~tachado~~
// · `código` · ``` bloques de código ``` · listas con - * + y 1. (con tareas
// - [ ] / - [x]) · > citas · --- línea · [texto](url) y URLs sueltas
// (solo http, https y mailto) · tablas | a | b |.
// Las imágenes no se cargan: se muestran como enlace con su texto alternativo.
// =====================================================
import { Fragment } from 'react';

const URL_SEGURA = /^(https?:\/\/|mailto:)/i;

const INLINE_FUENTE = [
  '(`[^`\\n]+`)',                         // 1 código
  '(!?\\[([^\\]\\n]+)\\]\\(([^)\\s]+)\\))', // 2 enlace / imagen  (3 texto, 4 url)
  '(\\*\\*(?=\\S)(.+?)\\*\\*)',           // 5 negrita (6)
  '(__(?=\\S)(.+?)__)',                   // 7 negrita (8)
  '(~~(?=\\S)(.+?)~~)',                   // 9 tachado (10)
  '(\\*(?=[^\\s*])([^*\\n]+?)\\*)',       // 11 cursiva (12)
  '(\\b_(?=[^\\s_])([^_\\n]+?)_\\b)',     // 13 cursiva (14)
  '(https?:\\/\\/[^\\s<]+)',              // 15 URL suelta
].join('|');

function enlace(url, contenido, clave) {
  if (!URL_SEGURA.test(url)) return <Fragment key={clave}>{contenido}</Fragment>;
  return <a key={clave} href={url} target="_blank" rel="noopener noreferrer">{contenido}</a>;
}

export function enLinea(texto, base = 'i', profundidad = 0) {
  const salida = [];
  let ultimo = 0;
  let m;
  // Una expresión por llamada: las llamadas anidadas no deben compartir lastIndex
  const INLINE = new RegExp(INLINE_FUENTE, 'g');
  while ((m = INLINE.exec(texto)) !== null) {
    if (m.index > ultimo) salida.push(texto.slice(ultimo, m.index));
    const k = `${base}-${m.index}`;
    const anidar = (t) => (profundidad < 3 ? enLinea(t, k, profundidad + 1) : t);
    if (m[1]) salida.push(<code key={k}>{m[1].slice(1, -1)}</code>);
    else if (m[2]) {
      const esImagen = m[2].startsWith('!');
      salida.push(enlace(m[4], esImagen ? `🖼 ${m[3]}` : anidar(m[3]), k));
    } else if (m[5]) salida.push(<strong key={k}>{anidar(m[6])}</strong>);
    else if (m[7]) salida.push(<strong key={k}>{anidar(m[8])}</strong>);
    else if (m[9]) salida.push(<s key={k}>{anidar(m[10])}</s>);
    else if (m[11]) salida.push(<em key={k}>{anidar(m[12])}</em>);
    else if (m[13]) salida.push(<em key={k}>{anidar(m[14])}</em>);
    else if (m[15]) {
      const url = m[15].replace(/[.,;:!?)]+$/, '');
      salida.push(enlace(url, url, k));
      if (url.length < m[15].length) salida.push(m[15].slice(url.length));
    }
    ultimo = m.index + m[0].length;
  }
  if (ultimo < texto.length) salida.push(texto.slice(ultimo));
  return salida;
}

const esFilaTabla = (l) => /^\s*\|.*\|\s*$/.test(l);
const esSeparadorTabla = (l) => /^\s*\|?\s*:?-+:?\s*(\|\s*:?-+:?\s*)*\|?\s*$/.test(l) && l.includes('|');
const celdas = (l) => l.trim().replace(/^\|/, '').replace(/\|$/, '').split('|').map((c) => c.trim());
const esInicioBloque = (l) => /^(#{1,4}\s|>|```|\s*([-*+]|\d+\.)\s+|\s*([-*_])(\s*\3){2,}\s*$)/.test(l);

export function parsearMarkdown(texto) {
  const lineas = String(texto ?? '').replace(/\r\n?/g, '\n').split('\n');
  const bloques = [];
  let i = 0;
  while (i < lineas.length) {
    const l = lineas[i];
    if (!l.trim()) { i += 1; continue; }

    const codigo = l.match(/^```\s*([\w+#-]*)\s*$/);
    if (codigo) {
      const cuerpo = [];
      i += 1;
      while (i < lineas.length && !/^```\s*$/.test(lineas[i])) { cuerpo.push(lineas[i]); i += 1; }
      i += 1; // cierre (si falta, el bloque llega hasta el final)
      bloques.push({ tipo: 'codigo', lenguaje: codigo[1], texto: cuerpo.join('\n') });
      continue;
    }
    const titulo = l.match(/^(#{1,4})\s+(.+?)\s*#*\s*$/);
    if (titulo) { bloques.push({ tipo: 'titulo', nivel: titulo[1].length, texto: titulo[2] }); i += 1; continue; }
    if (/^\s*([-*_])(\s*\1){2,}\s*$/.test(l)) { bloques.push({ tipo: 'linea' }); i += 1; continue; }

    if (l.startsWith('>')) {
      const cita = [];
      while (i < lineas.length && lineas[i].startsWith('>')) { cita.push(lineas[i].replace(/^>\s?/, '')); i += 1; }
      bloques.push({ tipo: 'cita', texto: cita.join('\n') });
      continue;
    }
    if (esFilaTabla(l) && i + 1 < lineas.length && esSeparadorTabla(lineas[i + 1])) {
      const cabecera = celdas(l);
      const alineacion = celdas(lineas[i + 1]).map((c) => (c.startsWith(':') && c.endsWith(':') ? 'center' : c.endsWith(':') ? 'right' : undefined));
      const filas = [];
      i += 2;
      while (i < lineas.length && esFilaTabla(lineas[i])) { filas.push(celdas(lineas[i])); i += 1; }
      bloques.push({ tipo: 'tabla', cabecera, alineacion, filas });
      continue;
    }
    const item = l.match(/^(\s*)([-*+]|\d+\.)\s+(.*)$/);
    if (item) {
      const ordenada = /\d/.test(item[2]);
      const items = [];
      while (i < lineas.length) {
        const it = lineas[i].match(/^(\s*)([-*+]|\d+\.)\s+(.*)$/);
        if (!it || /\d/.test(it[2]) !== ordenada) break;
        const tarea = it[3].match(/^\[( |x|X)\]\s+(.*)$/);
        items.push({ nivel: Math.min(Math.floor(it[1].replace(/\t/g, '  ').length / 2), 3), texto: tarea ? tarea[2] : it[3], tarea: tarea ? tarea[1] !== ' ' : null });
        i += 1;
      }
      bloques.push({ tipo: 'lista', ordenada, items });
      continue;
    }
    // Párrafo: junta líneas seguidas hasta una línea vacía o el inicio de otro bloque
    const parrafo = [l];
    i += 1;
    while (i < lineas.length && lineas[i].trim() && !esInicioBloque(lineas[i]) && !esFilaTabla(lineas[i])) { parrafo.push(lineas[i]); i += 1; }
    bloques.push({ tipo: 'parrafo', texto: parrafo.join('\n') });
  }
  return bloques;
}

const conSaltos = (texto, k) => texto.split('\n').map((t, j, a) => (
  <Fragment key={j}>{enLinea(t, `${k}-${j}`)}{j < a.length - 1 ? <br /> : null}</Fragment>
));

export function renderMarkdown(texto) {
  return parsearMarkdown(texto).map((b, n) => {
    const k = `b${n}`;
    switch (b.tipo) {
      case 'titulo': { const H = `h${b.nivel + 2}`; return <H key={k}>{enLinea(b.texto, k)}</H>; }
      case 'codigo': return <pre key={k}><code>{b.texto}</code></pre>;
      case 'linea': return <hr key={k} />;
      case 'cita': return <blockquote key={k}>{renderMarkdown(b.texto)}</blockquote>;
      case 'tabla': return (
        <div key={k} className="md-tabla"><table>
          <thead><tr>{b.cabecera.map((c, j) => <th key={j} style={{ textAlign: b.alineacion[j] }}>{enLinea(c, `${k}h${j}`)}</th>)}</tr></thead>
          <tbody>{b.filas.map((f, r) => <tr key={r}>{b.cabecera.map((_, j) => <td key={j} style={{ textAlign: b.alineacion[j] }}>{enLinea(f[j] ?? '', `${k}r${r}c${j}`)}</td>)}</tr>)}</tbody>
        </table></div>
      );
      case 'lista': {
        const Lista = b.ordenada ? 'ol' : 'ul';
        return (
          <Lista key={k}>
            {b.items.map((x, j) => (
              <li key={j} style={x.nivel ? { marginLeft: x.nivel * 18 } : undefined} className={x.tarea === null ? undefined : x.tarea ? 'tarea hecha' : 'tarea'}>
                {x.tarea !== null && <input type="checkbox" checked={x.tarea} readOnly disabled aria-label={x.tarea ? 'Tarea completada' : 'Tarea pendiente'} />}
                {enLinea(x.texto, `${k}-${j}`)}
              </li>
            ))}
          </Lista>
        );
      }
      default: return <p key={k}>{conSaltos(b.texto, k)}</p>;
    }
  });
}

// ── Barra de formato del editor ───────────────────────
const INLINE_ENVOLTURA = { negrita: ['**', '**', 'texto en negrita'], cursiva: ['*', '*', 'texto en cursiva'], codigo: ['`', '`', 'código'] };
const PREFIJOS = { titulo: '## ', lista: '- ', numerada: '1. ', cita: '> ', tareas: '- [ ] ' };

// Aplica un formato a la selección del textarea. Devuelve { valor, inicio, fin }.
export function aplicarFormato(valor, inicio, fin, tipo) {
  if (INLINE_ENVOLTURA[tipo]) {
    const [a, c, ejemplo] = INLINE_ENVOLTURA[tipo];
    const elegido = valor.slice(inicio, fin) || ejemplo;
    return { valor: `${valor.slice(0, inicio)}${a}${elegido}${c}${valor.slice(fin)}`, inicio: inicio + a.length, fin: inicio + a.length + elegido.length };
  }
  if (tipo === 'enlace') {
    const elegido = valor.slice(inicio, fin) || 'texto del enlace';
    const nuevo = `[${elegido}](https://)`;
    const posUrl = inicio + elegido.length + 3;
    return { valor: `${valor.slice(0, inicio)}${nuevo}${valor.slice(fin)}`, inicio: posUrl, fin: posUrl + 8 };
  }
  const prefijo = PREFIJOS[tipo];
  if (!prefijo) return { valor, inicio, fin };
  const desde = valor.lastIndexOf('\n', inicio - 1) + 1;
  let hasta = valor.indexOf('\n', fin);
  if (hasta === -1) hasta = valor.length;
  const bloque = valor.slice(desde, hasta).split('\n').map((l, j) => (tipo === 'numerada' ? `${j + 1}. ` : prefijo) + l).join('\n');
  return { valor: `${valor.slice(0, desde)}${bloque}${valor.slice(hasta)}`, inicio: desde, fin: desde + bloque.length };
}

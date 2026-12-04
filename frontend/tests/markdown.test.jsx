// =====================================================
// tests/markdown.test.jsx
// Markdown de la descripción del proyecto: sin HTML, solo enlaces seguros.
// =====================================================
import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { renderMarkdown, parsearMarkdown, aplicarFormato } from '../src/utils/markdown.jsx';

const pintar = (texto) => render(<div data-testid="md">{renderMarkdown(texto)}</div>).container.firstChild;

describe('renderMarkdown', () => {
  it('should render headings, paragraphs and inline styles', () => {
    const el = pintar('# Objetivo\n\nUn **sistema** *web* con ~~Java~~ `React` y _MySQL_.');
    expect(el.querySelector('h3')).toHaveTextContent('Objetivo');
    expect(el.querySelector('strong')).toHaveTextContent('sistema');
    expect(el.querySelectorAll('em')).toHaveLength(2);
    expect(el.querySelector('s')).toHaveTextContent('Java');
    expect(el.querySelector('code')).toHaveTextContent('React');
  });

  it('should nest styles and keep line breaks inside a paragraph', () => {
    const el = pintar('**negrita con *cursiva* dentro**\nsegunda línea');
    expect(el.querySelector('strong em')).toHaveTextContent('cursiva');
    expect(el.querySelector('p br')).toBeInTheDocument();
  });

  it('should render bullet, numbered and task lists', () => {
    const el = pintar('- uno\n- dos\n\n1. primero\n2. segundo\n\n- [x] hecho\n- [ ] pendiente');
    expect(el.querySelectorAll('ul')[0].querySelectorAll('li')).toHaveLength(2);
    expect(el.querySelector('ol').querySelectorAll('li')).toHaveLength(2);
    const tareas = el.querySelectorAll('li.tarea input');
    expect([...tareas].map((c) => c.checked)).toEqual([true, false]);
    expect(tareas[0]).toBeDisabled();
  });

  it('should render code blocks without interpreting their content, even when not closed', () => {
    const el = pintar('```js\nconst a = **no negrita**;\n```\n\n```\nsin cerrar');
    const bloques = el.querySelectorAll('pre code');
    expect(bloques[0].textContent).toBe('const a = **no negrita**;');
    expect(bloques[1].textContent).toBe('sin cerrar');
    expect(el.querySelector('strong')).toBeNull();
  });

  it('should render quotes, rules and tables with alignment', () => {
    const el = pintar('> una cita\n\n---\n\n| Fase | Avance |\n|:--|--:|\n| Diseño | 80% |');
    expect(el.querySelector('blockquote')).toHaveTextContent('una cita');
    expect(el.querySelector('hr')).toBeInTheDocument();
    expect(el.querySelector('th:last-child')).toHaveStyle({ textAlign: 'right' });
    expect(el.querySelectorAll('tbody td').length).toBe(2);
  });

  it('should only make safe links and open them in a new tab', () => {
    const el = pintar('[SENA](https://www.sena.edu.co) [malo](javascript:alert(1)) [correo](mailto:a@b.co) https://github.com/juancsan10/SGP.');
    const enlaces = [...el.querySelectorAll('a')];
    expect(enlaces.map((a) => a.getAttribute('href'))).toEqual(['https://www.sena.edu.co', 'mailto:a@b.co', 'https://github.com/juancsan10/SGP']);
    expect(enlaces.every((a) => a.getAttribute('rel') === 'noopener noreferrer' && a.target === '_blank')).toBe(true);
    expect(el.textContent).toContain('malo'); // el texto queda, sin enlace
  });

  it('should show HTML as plain text and never load images', () => {
    const el = pintar('<script>alert(1)</script> <img src=x onerror=alert(1)>\n\n![logo](https://sitio.com/logo.png)');
    expect(el.querySelector('script, img')).toBeNull();
    expect(el.textContent).toContain('<script>alert(1)</script>');
    expect(el.querySelector('a')).toHaveTextContent('🖼 logo');
  });

  it('should not break with empty, null or odd text', () => {
    expect(parsearMarkdown('')).toEqual([]);
    expect(parsearMarkdown(null)).toEqual([]);
    expect(() => pintar('**sin cerrar\n| solo | una fila |\n#sin espacio\n- ')).not.toThrow();
  });
});

describe('aplicarFormato', () => {
  it('should wrap the selection or insert an example text', () => {
    expect(aplicarFormato('hola mundo', 5, 10, 'negrita')).toEqual({ valor: 'hola **mundo**', inicio: 7, fin: 12 });
    expect(aplicarFormato('', 0, 0, 'cursiva').valor).toBe('*texto en cursiva*');
    expect(aplicarFormato('ver sena', 4, 8, 'enlace').valor).toBe('ver [sena](https://)');
  });

  it('should prefix every selected line for lists, titles and quotes', () => {
    expect(aplicarFormato('a\nb\nc', 0, 5, 'lista').valor).toBe('- a\n- b\n- c');
    expect(aplicarFormato('a\nb', 0, 3, 'numerada').valor).toBe('1. a\n2. b');
    expect(aplicarFormato('uno\ndos', 5, 5, 'titulo').valor).toBe('uno\n## dos');
    expect(aplicarFormato('x', 0, 1, 'tareas').valor).toBe('- [ ] x');
  });
});

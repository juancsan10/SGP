// =====================================================
// tests/estadoBadge.test.jsx
// Los estados que piden atención llevan una clase de pulso;
// los demás conservan solo su color.
// =====================================================
import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { estadoBadge } from '../src/components/helpers.jsx';

describe('estadoBadge', () => {
  it.each([
    ['Vencido', 'badge-red', 'badge-alerta'],
    ['En Revisión', 'badge-amber', 'badge-atencion'],
    ['Requiere corrección', 'badge-amber', 'badge-atencion'],
  ])('should add the pulse class to "%s"', (estado, color, pulso) => {
    render(estadoBadge(estado));
    expect(screen.getByText(estado)).toHaveClass('badge', color, pulso);
  });

  it.each(['Activo', 'Finalizado', 'Pendiente', 'Cancelado'])('should not pulse "%s"', (estado) => {
    render(estadoBadge(estado));
    const insignia = screen.getByText(estado);
    expect(insignia).not.toHaveClass('badge-alerta');
    expect(insignia).not.toHaveClass('badge-atencion');
  });
});

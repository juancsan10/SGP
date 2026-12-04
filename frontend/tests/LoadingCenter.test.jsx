// =====================================================
// tests/LoadingCenter.test.jsx
// La pantalla de carga puede ser un spinner o el esqueleto de lo que viene.
// =====================================================
import { render, screen } from '@testing-library/react';
import { describe, it, expect } from 'vitest';
import { LoadingCenter } from '../src/components/helpers.jsx';

describe('LoadingCenter', () => {
  it('should show the spinner with its text by default', () => {
    const { container } = render(<LoadingCenter />);

    expect(screen.getByText('Cargando…')).toBeInTheDocument();
    expect(container.querySelector('.spinner')).toBeInTheDocument();
  });

  it('should show six project-card skeletons and announce the loading', () => {
    const { container } = render(<LoadingCenter variante="tarjetas" texto="Cargando proyectos…" />);

    expect(screen.getByRole('status', { name: 'Cargando proyectos…' })).toBeInTheDocument();
    expect(container.querySelectorAll('.project-card.sgp-sk-card')).toHaveLength(6);
    expect(container.querySelector('.spinner')).not.toBeInTheDocument();
  });

  it('should show seven table-row skeletons and announce the loading', () => {
    const { container } = render(<LoadingCenter variante="tabla" />);

    expect(screen.getByRole('status', { name: 'Cargando…' })).toBeInTheDocument();
    expect(container.querySelectorAll('.sgp-sk-row')).toHaveLength(7);
  });
});

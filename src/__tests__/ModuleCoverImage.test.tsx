import { describe, it, expect } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import React from 'react';
import ModuleCoverImage from '../components/ModuleCoverImage';

describe('ModuleCoverImage', () => {
  it('renderiza fallback quando não há candidatos', () => {
    render(<ModuleCoverImage module={{ id: 'm1' }} />);
    expect(screen.getByTestId('module-cover-fallback')).toBeTruthy();
  });

  it('tenta próximo candidato após erro', async () => {
    const mod = { id: 'm2', image_url: 'http://invalid.local/img.jpg' };
    render(<ModuleCoverImage module={mod} />);
    const img = screen.getByRole('img');
    fireEvent.error(img);
    // após erro, componente pode trocar src ou cair no fallback
    // verificamos que pelo menos um fallback aparece
    expect(screen.getByTestId('module-cover-fallback')).toBeTruthy();
  });
});
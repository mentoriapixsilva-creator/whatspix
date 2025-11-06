import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import { AdminMinisitePage } from '../components/admin/AdminMinisitePage';
import * as supabaseService from '../services/supabaseService';
import * as AuthContext from '../contexts/AuthContext';

describe('AdminMinisitePage - Link público com slug', () => {
  beforeEach(() => {
    vi.resetAllMocks();
    vi.spyOn(AuthContext, 'useAuth').mockReturnValue({ user: { id: 'u1', role: 'admin' } } as any);
  });

  it('aponta para /links como página pública fixa', async () => {
    vi.spyOn(supabaseService.appSettingsService, 'getSetting').mockResolvedValue({
      displayName: 'guiifrank',
      slug: 'guiifrank',
      cards: []
    } as any);

    render(<AdminMinisitePage />);

    const link = await screen.findByRole('link', { name: /Abrir página pública/i });
    expect(link.getAttribute('href')).toMatch(/\/links$/);
  });
});
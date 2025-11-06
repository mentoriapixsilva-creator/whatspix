import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { MinisitePublicPage } from '../components/MinisitePublicPage';
import * as supabaseService from '../services/supabaseService';

describe('MinisitePublicPage', () => {
  beforeEach(() => {
    vi.resetAllMocks();
  });

  it('renderiza descrição personalizada e avatar', async () => {
    vi.spyOn(supabaseService.appSettingsService, 'getSetting').mockResolvedValue({
      displayName: 'guiifrank',
      avatarUrl: 'https://example.com/avatar.png',
      description: 'Desenvolvedor senior',
      slug: 'guiifrank',
      cards: [{ title: 'Teste', url: 'https://www.google.com', description: 'teste clicando', icon: '☎️', color: '#25d366' }]
    } as any);

    render(
      <MemoryRouter initialEntries={[`/links`]}> 
        <Routes>
          <Route path="/links" element={<MinisitePublicPage />} />
        </Routes>
      </MemoryRouter>
    );

    // Aguarda elementos principais
    expect(await screen.findByText('guiifrank')).toBeInTheDocument();
    const img = screen.getByAltText('Avatar') as HTMLImageElement;
    expect(img).toBeTruthy();
    expect(img.src).toContain('https://example.com/avatar.png');
    expect(screen.getByText('Teste')).toBeInTheDocument();
  });

  it('usa fallback "Página de links" quando descrição não existe', async () => {
    vi.spyOn(supabaseService.appSettingsService, 'getSetting').mockResolvedValue({
      displayName: 'Nome',
      avatarUrl: '',
      cards: []
    } as any);

    render(
      <MemoryRouter initialEntries={[`/links`]}> 
        <Routes>
          <Route path="/links" element={<MinisitePublicPage />} />
        </Routes>
      </MemoryRouter>
    );

    expect(await screen.findByText('Página de links')).toBeInTheDocument();
  });
});
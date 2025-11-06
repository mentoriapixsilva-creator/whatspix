import { describe, it, expect, vi } from 'vitest';
import { render } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { RequireAuth } from '../components/guards/RequireAuth';

// Mock do hook useAuth para simular usuário não autenticado
vi.mock('../contexts/AuthContext', () => ({
  useAuth: () => ({ user: null, loading: false }),
}));

const Protected = () => <div>Protegido</div>;
const AuthPage = () => <div>Auth</div>;

describe('Proteção de rotas', () => {
  it('redireciona para /auth quando não autenticado', () => {
    const { container } = render(
      <MemoryRouter initialEntries={[{ pathname: '/admin', state: { from: '/admin' } }]}>
        <Routes>
          <Route path="/auth" element={<AuthPage />} />
          <Route path="/admin" element={<RequireAuth><Protected /></RequireAuth>} />
        </Routes>
      </MemoryRouter>
    );
    expect(container.textContent).toContain('Auth');
  });
});
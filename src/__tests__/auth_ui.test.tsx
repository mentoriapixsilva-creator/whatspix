import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { Auth } from '../components/Auth';
import { vi } from 'vitest';

vi.mock('../contexts/AuthContext', () => ({
  useAuth: () => ({ signIn: vi.fn() }),
}));

describe('Auth UI (produção)', () => {
  it('não exibe bloco de credenciais de demonstração', () => {
    render(<MemoryRouter><Auth /></MemoryRouter>);
    const demoBlock = screen.queryByText(/Credenciais de Demonstração/i);
    expect(demoBlock).toBeNull();
  });

  it('campos não vêm auto-preenchidos', () => {
    render(<MemoryRouter><Auth /></MemoryRouter>);
    const emailInput = screen.getByPlaceholderText(/seu@email.com/i) as HTMLInputElement;
    const passwordInput = screen.getByPlaceholderText(/sua senha/i) as HTMLInputElement;
    expect(emailInput.value).toBe('');
    expect(passwordInput.value).toBe('');
  });
});
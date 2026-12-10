import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { AuthProvider } from '../../frontend/src/context/AuthContext';
import { ForgotPasswordPage, RegisterPage } from '../../frontend/src/pages/AuthPages';

vi.mock('../../frontend/src/services/api', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../frontend/src/services/api')>();
  return {
    ...actual,
    apiClient: {
      ...actual.apiClient,
      get: vi.fn().mockRejectedValue(new Error('No session')),
    },
  };
});

describe('AuthPages Register and Password Recovery', () => {
  it('renders registration and forgot password forms', () => {
    const { rerender } = render(
      <AuthProvider>
        <MemoryRouter>
          <RegisterPage />
        </MemoryRouter>
      </AuthProvider>
    );
    expect(screen.getByText(/Create Operator Account/i)).toBeInTheDocument();

    rerender(
      <AuthProvider>
        <MemoryRouter>
          <ForgotPasswordPage />
        </MemoryRouter>
      </AuthProvider>
    );
    expect(screen.getByText(/Password Recovery/i)).toBeInTheDocument();
  });
});

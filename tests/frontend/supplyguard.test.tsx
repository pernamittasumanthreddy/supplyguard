import React from 'react';
import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { AuthProvider } from '../../frontend/src/context/AuthContext';
import { LandingPage } from '../../frontend/src/pages/LandingPage';
import { LoginPage } from '../../frontend/src/pages/AuthPages';
import { RiskBadge } from '../../frontend/src/components/RiskBadge';
import { AppRoutes } from '../../frontend/src/App';

vi.mock('../../frontend/src/services/api', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../frontend/src/services/api')>();
  return {
    ...actual,
    apiClient: {
      ...actual.apiClient,
      get: vi.fn().mockRejectedValue(new Error('No session')),
      post: vi.fn().mockRejectedValue({
        isAxiosError: true,
        response: { data: { detail: 'Invalid credentials.' } },
      }),
    },
  };
});

describe('SupplyGuard Frontend Core UI', () => {
  it('renders the cinematic landing page and switches demonstration preview tabs', () => {
    render(
      <AuthProvider>
        <MemoryRouter>
          <LandingPage />
        </MemoryRouter>
      </AuthProvider>
    );

    expect(screen.getByText(/THE WORLD MOVES\./i)).toBeInTheDocument();
    expect(screen.getByText(/WE PREDICT WHAT STOPS IT\./i)).toBeInTheDocument();
    expect(screen.getByText(/DEMONSTRATION DATA PREVIEW/i)).toBeInTheDocument();
    expect(screen.getByText(/Shenzhen MicroFab \(Demo\)/i)).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Delivery Forecast/i }));
    expect(screen.getByText(/DEMO-SHP-410/i)).toBeInTheDocument();
  });

  it('renders RiskBadge for high, medium, and low risk levels', () => {
    const { rerender } = render(<RiskBadge level="high" />);
    expect(screen.getByText('high')).toBeInTheDocument();

    rerender(<RiskBadge level="medium" />);
    expect(screen.getByText('medium')).toBeInTheDocument();

    rerender(<RiskBadge level="low" />);
    expect(screen.getByText('low')).toBeInTheDocument();
  });

  it('allows filling demo role credentials on LoginPage', () => {
    render(
      <AuthProvider>
        <MemoryRouter>
          <LoginPage />
        </MemoryRouter>
      </AuthProvider>
    );

    fireEvent.click(screen.getByRole('button', { name: 'Manager' }));
    const input = screen.getByPlaceholderText('manager@supplyguard.io') as HTMLInputElement;
    expect(input.value).toBe('manager');
  });

  it('redirects unauthenticated visitors on /app to /login', () => {
    render(
      <AuthProvider>
        <MemoryRouter initialEntries={['/app']}>
          <AppRoutes />
        </MemoryRouter>
      </AuthProvider>
    );

    expect(screen.getByText(/Control Center Sign In/i)).toBeInTheDocument();
  });
});

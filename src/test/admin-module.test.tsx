import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { AdminAuthGate } from '@/features/admin/AdminAuthGate';
import { adminApi } from '@/features/admin/adminApi';

const mockUseAdminAuth = vi.fn();

vi.mock('@/features/admin/AdminAuthContext', () => ({
  useAdminAuth: () => mockUseAdminAuth(),
}));

vi.mock('@/features/admin/AdminLayout', () => ({
  AdminLayout: ({ children }: { children: React.ReactNode }) => (
    <div data-testid="admin-layout">{children}</div>
  ),
}));

describe('Module 3: AdminAuthGate security gating', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('shows login screen and hides protected dashboard content when unauthenticated', () => {
    mockUseAdminAuth.mockReturnValue({
      loading: false,
      needsBootstrap: false,
      authenticated: false,
      login: vi.fn(),
      bootstrap: vi.fn(),
    });

    render(
      <MemoryRouter>
        <AdminAuthGate>
          <div>Confidential Admin Metrics</div>
        </AdminAuthGate>
      </MemoryRouter>
    );

    expect(screen.getByText('Administrator Sign In')).toBeInTheDocument();
    expect(screen.queryByText('Confidential Admin Metrics')).not.toBeInTheDocument();
  });

  it('shows bootstrap form when no admin credential exists yet', () => {
    mockUseAdminAuth.mockReturnValue({
      loading: false,
      needsBootstrap: true,
      authenticated: false,
      login: vi.fn(),
      bootstrap: vi.fn(),
    });

    render(
      <MemoryRouter>
        <AdminAuthGate>
          <div>Confidential Admin Metrics</div>
        </AdminAuthGate>
      </MemoryRouter>
    );

    expect(screen.getByText('Initialize Admin Access')).toBeInTheDocument();
    expect(screen.getByLabelText('Server Bootstrap Secret')).toBeInTheDocument();
    expect(screen.queryByText('Confidential Admin Metrics')).not.toBeInTheDocument();
  });

  it('displays error if invalid password submission fails', async () => {
    const loginMock = vi.fn().mockRejectedValue(new Error('Invalid administrator password.'));
    mockUseAdminAuth.mockReturnValue({
      loading: false,
      needsBootstrap: false,
      authenticated: false,
      login: loginMock,
      bootstrap: vi.fn(),
    });

    render(
      <MemoryRouter>
        <AdminAuthGate>
          <div>Confidential Admin Metrics</div>
        </AdminAuthGate>
      </MemoryRouter>
    );

    fireEvent.change(screen.getByLabelText('Administrator Password'), {
      target: { value: 'wrong-password' },
    });
    fireEvent.click(screen.getByRole('button', { name: /Verify & Enter Dashboard/i }));

    await waitFor(() => {
      expect(screen.getByText('Invalid administrator password.')).toBeInTheDocument();
    });
    expect(loginMock).toHaveBeenCalledWith('wrong-password');
    expect(screen.queryByText('Confidential Admin Metrics')).not.toBeInTheDocument();
  });

  it('renders AdminLayout and dashboard children only when authenticated', () => {
    mockUseAdminAuth.mockReturnValue({
      loading: false,
      needsBootstrap: false,
      authenticated: true,
      login: vi.fn(),
      bootstrap: vi.fn(),
    });

    render(
      <MemoryRouter>
        <AdminAuthGate>
          <div>Confidential Admin Metrics</div>
        </AdminAuthGate>
      </MemoryRouter>
    );

    expect(screen.getByTestId('admin-layout')).toBeInTheDocument();
    expect(screen.getByText('Confidential Admin Metrics')).toBeInTheDocument();
  });

  it('never leaks raw HTML 404 pages from adminApi into error messages', async () => {
    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(
      new Response('<!DOCTYPE html><html><head><title>Page not found</title></head><body>Netlify 404</body></html>', {
        status: 404,
        headers: { 'Content-Type': 'text/html' },
      })
    );

    await expect(adminApi.request('/login', { method: 'POST', body: '{}' })).rejects.toThrow(
      /Admin service endpoint was not found/
    );
    fetchSpy.mockRestore();
  });
});

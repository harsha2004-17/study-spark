import { describe, it, expect, vi, beforeEach } from 'vitest';
import { renderHook, waitFor } from '@testing-library/react';
import { useDashboardData } from '@/hooks/useDashboardData';

const mockFrom = vi.fn();

vi.mock('@/integrations/supabase/client', () => ({
  supabase: {
    from: (...args: unknown[]) => mockFrom(...args),
  },
}));

describe('useDashboardData', () => {
  beforeEach(() => {
    mockFrom.mockReset();
  });

  it('surfaces error state when a Supabase query fails', async () => {
    mockFrom.mockImplementation(() => ({
      select: () => ({
        order: () => Promise.resolve({ data: null, error: { message: 'Database unavailable' } }),
        eq: () => ({
          maybeSingle: () => Promise.resolve({ data: null, error: null }),
          lte: () => Promise.resolve({ count: 0, error: null }),
        }),
      }),
    }));

    const { result } = renderHook(() => useDashboardData('user-123'));

    await waitFor(() => {
      expect(result.current.loading).toBe(false);
    });

    expect(result.current.error).toBe('Database unavailable');
  });
});

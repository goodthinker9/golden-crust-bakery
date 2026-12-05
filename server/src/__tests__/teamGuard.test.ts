import { describe, it, expect, vi } from 'vitest';

/**
 * The route layer only admits a caller whose profile is super_admin, so in
 * normal traffic a lone super_admin can never be demoted by someone else.
 * The guard is still required as a service-layer invariant (direct callers,
 * future auth changes, service tooling), which is what this test exercises.
 */
const state = vi.hoisted(() => ({ superAdmins: 1, updated: false }));

vi.mock('../lib/supabase', () => {
  function profilesBuilder() {
    const api: Record<string, unknown> = {
      select: () => api,
      eq: () => api,
      maybeSingle: async () => ({
        data: { id: 'target-admin', role: 'super_admin', full_name: 'Last Admin' },
        error: null,
      }),
      insert: async () => ({ error: null }),
      update: () => {
        state.updated = true;
        return {
          eq: () => ({
            select: () => ({
              single: async () => ({
                data: { id: 'target-admin', role: 'customer' },
                error: null,
              }),
            }),
          }),
        };
      },
      then: (resolve: (value: unknown) => unknown) =>
        resolve({ data: null, error: null, count: state.superAdmins }),
    };
    return api;
  }

  return {
    supabase: { from: () => profilesBuilder() },
    createUserClient: vi.fn(),
  };
});

import { changeRole } from '../services/adminTeamService';

describe('last super_admin guard', () => {
  it('refuses to demote the only remaining super_admin', async () => {
    state.superAdmins = 1;
    state.updated = false;

    await expect(
      changeRole({ actorId: 'another-admin', userId: 'target-admin', role: 'customer' })
    ).rejects.toThrow(/last remaining super_admin/i);

    expect(state.updated).toBe(false);
  });

  it('allows the demotion when another super_admin remains', async () => {
    state.superAdmins = 2;
    state.updated = false;

    const result = await changeRole({
      actorId: 'another-admin',
      userId: 'target-admin',
      role: 'customer',
    });

    expect(state.updated).toBe(true);
    expect(result).toMatchObject({ id: 'target-admin', role: 'customer' });
  });
});

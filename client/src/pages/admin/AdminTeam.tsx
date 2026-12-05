import { useState } from 'react';
import { clsx } from 'clsx';
import { useAuth } from '@/contexts/AuthContext';
import {
  useAddAssignment,
  useAdminBranches,
  useChangeRole,
  useRemoveAssignment,
  useTeam,
} from '@/hooks/useAdmin';
import {
  AdminEmpty,
  ConfirmDialog,
  PageHeader,
  Pagination,
  TableSkeleton,
  TableShell,
  Td,
  Th,
  inputClass,
  selectClass,
} from '@/components/admin/AdminKit';
import { useToast } from '@/components/ui/Toast';
import { SEO } from '@/components/ui/SEO';
import { initials } from '@/lib/adminFormat';
import type { Role } from '@/types/api';

const ROLES: Role[] = ['super_admin', 'branch_manager', 'staff', 'customer'];

const ROLE_TONES: Record<Role, string> = {
  super_admin: 'bg-gold-300/40 text-brown-900 dark:bg-gold-500/20 dark:text-gold-300',
  branch_manager: 'bg-blue-100 text-blue-800 dark:bg-blue-400/15 dark:text-blue-200',
  staff: 'bg-cream-200 text-text-secondary dark:bg-brown-700 dark:text-cream-100',
  customer: 'bg-transparent text-text-muted',
};

export default function AdminTeam() {
  const { user } = useAuth();
  const { toast } = useToast();

  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [term, setTerm] = useState('');
  const [roleFilter, setRoleFilter] = useState('');

  const { data, isLoading } = useTeam({
    q: term || undefined,
    role: roleFilter || undefined,
    page,
    pageSize: 20,
  });
  const { data: branches = [] } = useAdminBranches();
  const changeRole = useChangeRole();
  const addAssignment = useAddAssignment();
  const removeAssignment = useRemoveAssignment();

  const [removeTarget, setRemoveTarget] = useState<{ userId: string; branchId: string } | null>(
    null
  );

  const members = data?.data ?? [];

  async function handleRole(id: string, role: Role) {
    try {
      await changeRole.mutateAsync({ id, role });
      toast('Role updated and audit-logged', 'success');
    } catch (err) {
      toast(err instanceof Error ? err.message : 'Could not change the role', 'error');
    }
  }

  async function handleAssign(userId: string, branchId: string) {
    if (!branchId) return;
    try {
      await addAssignment.mutateAsync({ userId, branchId });
      toast('Branch assigned', 'success');
    } catch (err) {
      toast(err instanceof Error ? err.message : 'Could not assign the branch', 'error');
    }
  }

  async function confirmRemove() {
    if (!removeTarget) return;
    try {
      await removeAssignment.mutateAsync(removeTarget);
      toast('Assignment removed', 'success');
      setRemoveTarget(null);
    } catch (err) {
      toast(err instanceof Error ? err.message : 'Could not remove the assignment', 'error');
    }
  }

  return (
    <>
      <SEO title="Team — Admin" noIndex />
      <PageHeader
        eyebrow="Access"
        title="Team"
        description="Change roles and assign people to branches. Every role change is audit-logged."
      />

      <div className="mb-4 flex flex-wrap items-center gap-2">
        <form
          className="min-w-[200px] flex-1"
          onSubmit={(event) => {
            event.preventDefault();
            setTerm(search);
            setPage(1);
          }}
        >
          <label className="sr-only" htmlFor="team-search">
            Search team
          </label>
          <input
            id="team-search"
            className={inputClass}
            placeholder="Search by name…"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />
        </form>
        <select
          aria-label="Filter by role"
          value={roleFilter}
          onChange={(event) => {
            setRoleFilter(event.target.value);
            setPage(1);
          }}
          className={clsx(selectClass, 'w-auto')}
        >
          <option value="">All roles</option>
          {ROLES.map((role) => (
            <option key={role} value={role}>
              {role.replace('_', ' ')}
            </option>
          ))}
        </select>
      </div>

      {isLoading ? (
        <TableSkeleton rows={8} cols={4} />
      ) : members.length === 0 ? (
        <AdminEmpty title="No people found" description="Try clearing the filters." />
      ) : (
        <>
          <TableShell>
            <thead>
              <tr>
                <Th>Person</Th>
                <Th>Role</Th>
                <Th>Branches</Th>
                <Th>Add assignment</Th>
              </tr>
            </thead>
            <tbody>
              {members.map((member) => {
                const isSelf = member.id === user?.id;
                return (
                  <tr key={member.id} className="hover:bg-cream-50 dark:hover:bg-brown-800/50">
                    <Td>
                      <div className="flex items-center gap-3">
                        <span className="flex h-8 w-8 items-center justify-center rounded-full bg-brown-900 text-2xs font-bold text-cream-50 dark:bg-gold-500 dark:text-brown-900">
                          {initials(member.full_name)}
                        </span>
                        <span>
                          <span className="block font-medium">
                            {member.full_name ?? 'Unnamed'}
                            {isSelf && (
                              <span className="ml-2 text-2xs text-text-muted">(you)</span>
                            )}
                          </span>
                          <span className="block font-mono text-2xs text-text-muted">
                            {member.id.slice(0, 8)}
                          </span>
                        </span>
                      </div>
                    </Td>
                    <Td>
                      <select
                        aria-label={`Role for ${member.full_name ?? 'member'}`}
                        value={member.role}
                        disabled={isSelf || changeRole.isPending}
                        onChange={(event) => handleRole(member.id, event.target.value as Role)}
                        className="h-9 rounded-lg border border-border bg-surface px-2 text-xs capitalize disabled:opacity-50"
                      >
                        {ROLES.map((role) => (
                          <option key={role} value={role}>
                            {role.replace('_', ' ')}
                          </option>
                        ))}
                      </select>
                      {isSelf && (
                        <p className="mt-1 text-2xs text-text-muted">You cannot change your own role.</p>
                      )}
                    </Td>
                    <Td>
                      <div className="flex flex-wrap gap-1.5">
                        {(member.staff_assignments ?? []).length === 0 ? (
                          <span className="text-2xs text-text-muted">None</span>
                        ) : (
                          (member.staff_assignments ?? []).map((assignment) => (
                            <span
                              key={assignment.branch_id}
                              className={clsx(
                                'inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-2xs',
                                ROLE_TONES[member.role]
                              )}
                            >
                              {assignment.branches?.name?.replace('Golden Crust – ', '') ??
                                'Branch'}
                              <button
                                type="button"
                                aria-label="Remove assignment"
                                onClick={() =>
                                  setRemoveTarget({
                                    userId: member.id,
                                    branchId: assignment.branch_id,
                                  })
                                }
                                className="ml-0.5 text-text-muted hover:text-red-600"
                              >
                                ✕
                              </button>
                            </span>
                          ))
                        )}
                      </div>
                    </Td>
                    <Td>
                      <select
                        aria-label={`Assign a branch to ${member.full_name ?? 'member'}`}
                        defaultValue=""
                        onChange={(event) => {
                          handleAssign(member.id, event.target.value);
                          event.target.value = '';
                        }}
                        className="h-9 w-full max-w-[12rem] rounded-lg border border-border bg-surface px-2 text-xs"
                      >
                        <option value="">Choose a branch…</option>
                        {branches.map((branch) => (
                          <option key={branch.id} value={branch.id}>
                            {branch.name.replace('Golden Crust – ', '')}
                          </option>
                        ))}
                      </select>
                    </Td>
                  </tr>
                );
              })}
            </tbody>
          </TableShell>

          <Pagination
            page={data?.page ?? 1}
            pageSize={data?.pageSize ?? 20}
            total={data?.total ?? 0}
            onChange={setPage}
          />
        </>
      )}

      <ConfirmDialog
        open={!!removeTarget}
        title="Remove this branch assignment?"
        description="The person will lose access to that branch immediately."
        confirmLabel="Remove"
        destructive
        loading={removeAssignment.isPending}
        onConfirm={confirmRemove}
        onClose={() => setRemoveTarget(null)}
      />
    </>
  );
}

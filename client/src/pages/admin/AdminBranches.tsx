import { useState } from 'react';
import { useAdminBranches, useSaveBranch } from '@/hooks/useAdmin';
import { useAdminContext } from '@/components/admin/AdminShell';
import {
  AdminEmpty,
  Badge,
  Field,
  PageHeader,
  TableSkeleton,
  TableShell,
  Td,
  Th,
  inputClass,
} from '@/components/admin/AdminKit';
import { Modal } from '@/components/ui/Modal';
import { useToast } from '@/components/ui/Toast';
import { SEO } from '@/components/ui/SEO';
import type { Branch } from '@/types/api';

interface Form {
  name: string;
  address: string;
  phone: string;
  opens_at: string;
  closes_at: string;
  features: string;
  is_active: boolean;
}

const empty: Form = {
  name: '',
  address: '',
  phone: '',
  opens_at: '07:00',
  closes_at: '18:00',
  features: 'dine-in, takeaway',
  is_active: true,
};

export default function AdminBranches() {
  const { isSuper, branches: visibleBranches } = useAdminContext();
  const { toast } = useToast();
  const { data, isLoading } = useAdminBranches();
  const save = useSaveBranch();

  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<Branch | null>(null);
  const [form, setForm] = useState<Form>(empty);

  const branches = (data ?? []).filter((branch) =>
    visibleBranches.some((visible) => visible.id === branch.id)
  );

  function openCreate() {
    setEditing(null);
    setForm(empty);
    setOpen(true);
  }

  function openEdit(branch: Branch) {
    setEditing(branch);
    setForm({
      name: branch.name,
      address: branch.address,
      phone: branch.phone ?? '',
      opens_at: branch.opens_at.slice(0, 5),
      closes_at: branch.closes_at.slice(0, 5),
      features: branch.features.join(', '),
      is_active: branch.is_active,
    });
    setOpen(true);
  }

  async function submit() {
    const payload: Record<string, unknown> = {
      name: form.name.trim(),
      address: form.address.trim(),
      phone: form.phone.trim() || null,
      opens_at: form.opens_at,
      closes_at: form.closes_at,
      features: form.features
        .split(',')
        .map((value) => value.trim())
        .filter(Boolean),
    };

    if (isSuper) payload.is_active = form.is_active;

    try {
      await save.mutateAsync({ id: editing?.id, payload });
      toast(editing ? 'Branch updated' : 'Branch created', 'success');
      setOpen(false);
    } catch (err) {
      toast(err instanceof Error ? err.message : 'Could not save the branch', 'error');
    }
  }

  return (
    <>
      <SEO title="Branches — Admin" noIndex />
      <PageHeader
        eyebrow="Operations"
        title="Branches"
        description={
          isSuper
            ? 'Create branches and keep addresses, hours and features up to date.'
            : 'Keep your branch’s opening hours and details current.'
        }
        actions={
          isSuper ? (
            <button
              type="button"
              onClick={openCreate}
              className="rounded-lg bg-brown-900 px-4 py-2 text-sm font-semibold text-cream-50 hover:bg-brown-700 dark:bg-gold-500 dark:text-brown-900"
            >
              New branch
            </button>
          ) : undefined
        }
      />

      {isLoading ? (
        <TableSkeleton rows={3} cols={5} />
      ) : branches.length === 0 ? (
        <AdminEmpty title="No branches" description="Create the first branch to get started." />
      ) : (
        <TableShell>
          <thead>
            <tr>
              <Th>Branch</Th>
              <Th>Address</Th>
              <Th>Hours</Th>
              <Th>Features</Th>
              <Th>Status</Th>
              <Th className="text-right">Actions</Th>
            </tr>
          </thead>
          <tbody>
            {branches.map((branch) => (
              <tr key={branch.id} className="hover:bg-cream-50 dark:hover:bg-brown-800/50">
                <Td className="font-medium">
                  {branch.name.replace('Golden Crust – ', '')}
                  <span className="ml-2 font-mono text-2xs text-text-muted">{branch.slug}</span>
                </Td>
                <Td className="max-w-xs truncate text-text-muted">{branch.address}</Td>
                <Td className="whitespace-nowrap tabular-nums">
                  {branch.opens_at.slice(0, 5)}–{branch.closes_at.slice(0, 5)}
                </Td>
                <Td className="text-2xs text-text-muted">
                  {branch.features.slice(0, 3).join(' · ') || '—'}
                </Td>
                <Td>
                  {branch.is_active ? (
                    <Badge tone="bg-emerald-100 text-emerald-800 dark:bg-emerald-400/15 dark:text-emerald-200">
                      active
                    </Badge>
                  ) : (
                    <Badge tone="bg-red-100 text-red-700 dark:bg-red-400/15 dark:text-red-200">
                      closed
                    </Badge>
                  )}
                </Td>
                <Td>
                  <div className="flex justify-end">
                    <button
                      type="button"
                      onClick={() => openEdit(branch)}
                      className="rounded-lg border border-border px-2.5 py-1.5 text-2xs font-semibold hover:border-accent"
                    >
                      Edit
                    </button>
                  </div>
                </Td>
              </tr>
            ))}
          </tbody>
        </TableShell>
      )}

      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title={editing ? `Edit ${editing.name}` : 'New branch'}
      >
        <div className="space-y-4">
          <Field label="Name">
            <input
              className={inputClass}
              value={form.name}
              onChange={(event) => setForm({ ...form, name: event.target.value })}
            />
          </Field>
          <Field label="Address">
            <input
              className={inputClass}
              value={form.address}
              onChange={(event) => setForm({ ...form, address: event.target.value })}
            />
          </Field>
          <div className="grid grid-cols-2 gap-4">
            <Field label="Opens">
              <input
                type="time"
                className={inputClass}
                value={form.opens_at}
                onChange={(event) => setForm({ ...form, opens_at: event.target.value })}
              />
            </Field>
            <Field label="Closes">
              <input
                type="time"
                className={inputClass}
                value={form.closes_at}
                onChange={(event) => setForm({ ...form, closes_at: event.target.value })}
              />
            </Field>
          </div>
          <Field label="Phone">
            <input
              className={inputClass}
              value={form.phone}
              onChange={(event) => setForm({ ...form, phone: event.target.value })}
            />
          </Field>
          <Field label="Features" hint="Comma separated, e.g. dine-in, wifi.">
            <input
              className={inputClass}
              value={form.features}
              onChange={(event) => setForm({ ...form, features: event.target.value })}
            />
          </Field>
          {isSuper && (
            <label className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={form.is_active}
                onChange={(event) => setForm({ ...form, is_active: event.target.checked })}
                className="h-4 w-4 accent-[var(--color-accent)]"
              />
              Open and accepting orders
            </label>
          )}
        </div>

        <div className="mt-5 flex justify-end gap-2 border-t border-border pt-4">
          <button
            type="button"
            onClick={() => setOpen(false)}
            className="rounded-lg border border-border px-4 py-2 text-sm font-medium text-text-secondary"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={submit}
            disabled={save.isPending}
            className="rounded-lg bg-brown-900 px-4 py-2 text-sm font-semibold text-cream-50 disabled:opacity-50 dark:bg-gold-500 dark:text-brown-900"
          >
            {save.isPending ? 'Saving…' : 'Save branch'}
          </button>
        </div>
      </Modal>
    </>
  );
}

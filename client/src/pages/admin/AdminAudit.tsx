import { useState } from 'react';
import { clsx } from 'clsx';
import { useAuditLog } from '@/hooks/useAdmin';
import {
  AdminEmpty,
  Badge,
  PageHeader,
  Pagination,
  TableSkeleton,
  TableShell,
  Td,
  Th,
  inputClass,
  selectClass,
} from '@/components/admin/AdminKit';
import { SEO } from '@/components/ui/SEO';
import { formatDateTime } from '@/lib/adminFormat';

const ENTITIES = [
  'orders',
  'branch_inventory',
  'products',
  'categories',
  'branches',
  'profiles',
  'staff_assignments',
  'reviews',
  'contact_messages',
  'journal_posts',
  'product_branch_availability',
];

const ACTION_TONES: Record<string, string> = {
  create: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-400/15 dark:text-emerald-200',
  update: 'bg-blue-100 text-blue-800 dark:bg-blue-400/15 dark:text-blue-200',
  delete: 'bg-red-100 text-red-700 dark:bg-red-400/15 dark:text-red-200',
  cancel: 'bg-red-100 text-red-700 dark:bg-red-400/15 dark:text-red-200',
  plan: 'bg-amber-100 text-amber-800 dark:bg-amber-400/15 dark:text-amber-200',
};

function actionTone(action: string): string {
  const key = Object.keys(ACTION_TONES).find((part) => action.includes(part));
  return key ? ACTION_TONES[key] : 'bg-cream-100 text-text-secondary dark:bg-brown-700 dark:text-cream-100';
}

export default function AdminAudit() {
  const [page, setPage] = useState(1);
  const [entity, setEntity] = useState('');
  const [action, setAction] = useState('');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');

  const { data, isLoading } = useAuditLog({
    entity: entity || undefined,
    action: action || undefined,
    from: from || undefined,
    to: to || undefined,
    page,
    pageSize: 25,
  });

  const entries = data?.data ?? [];

  return (
    <>
      <SEO title="Audit log — Admin" noIndex />
      <PageHeader
        eyebrow="Accountability"
        title="Audit log"
        description="Who changed what, when, and the before/after state."
      />

      <div className="mb-4 flex flex-wrap items-end gap-2">
        <select
          aria-label="Filter by entity"
          value={entity}
          onChange={(event) => {
            setEntity(event.target.value);
            setPage(1);
          }}
          className={clsx(selectClass, 'w-auto')}
        >
          <option value="">All entities</option>
          {ENTITIES.map((value) => (
            <option key={value} value={value}>
              {value}
            </option>
          ))}
        </select>

        <input
          aria-label="Filter by action"
          placeholder="Action e.g. role.change"
          value={action}
          onChange={(event) => {
            setAction(event.target.value);
            setPage(1);
          }}
          className={clsx(inputClass, 'w-48')}
        />

        <div>
          <label className="sr-only" htmlFor="audit-from">
            From date
          </label>
          <input
            id="audit-from"
            type="date"
            value={from}
            onChange={(event) => {
              setFrom(event.target.value);
              setPage(1);
            }}
            className={clsx(inputClass, 'w-auto')}
          />
        </div>
        <div>
          <label className="sr-only" htmlFor="audit-to">
            To date
          </label>
          <input
            id="audit-to"
            type="date"
            value={to}
            onChange={(event) => {
              setTo(event.target.value);
              setPage(1);
            }}
            className={clsx(inputClass, 'w-auto')}
          />
        </div>
      </div>

      {isLoading ? (
        <TableSkeleton rows={8} cols={5} />
      ) : entries.length === 0 ? (
        <AdminEmpty
          title="No audit entries"
          description="Changes made through the dashboard will be recorded here."
        />
      ) : (
        <>
          <TableShell>
            <thead>
              <tr>
                <Th>When</Th>
                <Th>Who</Th>
                <Th>Action</Th>
                <Th>Entity</Th>
                <Th>Details</Th>
              </tr>
            </thead>
            <tbody>
              {entries.map((entry) => (
                <tr key={entry.id} className="align-top hover:bg-cream-50 dark:hover:bg-brown-800/50">
                  <Td className="whitespace-nowrap text-text-muted">
                    {formatDateTime(entry.created_at)}
                  </Td>
                  <Td>
                    <span className="block font-medium">
                      {entry.profiles?.full_name ?? entry.actor_id?.slice(0, 8) ?? 'System'}
                    </span>
                    {entry.profiles?.role && (
                      <span className="text-2xs capitalize text-text-muted">
                        {entry.profiles.role.replace('_', ' ')}
                      </span>
                    )}
                  </Td>
                  <Td>
                    <Badge tone={actionTone(entry.action)}>{entry.action}</Badge>
                  </Td>
                  <Td>
                    <span className="font-mono text-2xs">{entry.entity}</span>
                    {entry.entity_id && (
                      <span className="mt-0.5 block truncate font-mono text-2xs text-text-muted">
                        {entry.entity_id}
                      </span>
                    )}
                  </Td>
                  <Td>
                    <details className="text-2xs">
                      <summary className="cursor-pointer text-text-muted hover:text-text-primary">
                        before / after
                      </summary>
                      <pre className="mt-1 max-w-md overflow-x-auto rounded-lg bg-cream-100 p-2 text-2xs text-text-secondary dark:bg-brown-800">
                        {JSON.stringify({ before: entry.before, after: entry.after }, null, 2)}
                      </pre>
                    </details>
                  </Td>
                </tr>
              ))}
            </tbody>
          </TableShell>

          <Pagination
            page={data?.page ?? 1}
            pageSize={data?.pageSize ?? 25}
            total={data?.total ?? 0}
            onChange={setPage}
          />
        </>
      )}
    </>
  );
}

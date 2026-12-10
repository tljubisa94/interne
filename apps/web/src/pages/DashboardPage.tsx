import { ReactNode } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { RequestStatus } from '@ms-ta/shared';
import { RequestsApi } from '../api/endpoints';
import { EmptyState, Button } from '../components/ui';
import { RequestRow } from '../components/RequestRow';

export function DashboardPage() {
  const needsProposal = useQuery({
    queryKey: ['requests', 'incoming', 'SUBMITTED'],
    queryFn: () => RequestsApi.list({ direction: 'incoming', status: RequestStatus.SUBMITTED }),
  });
  const needsApproval = useQuery({
    queryKey: ['requests', 'outgoing', 'PROPOSED'],
    queryFn: () => RequestsApi.list({ direction: 'outgoing', status: RequestStatus.PROPOSED }),
  });
  const outgoing = useQuery({
    queryKey: ['requests', 'outgoing', 'all'],
    queryFn: () => RequestsApi.list({ direction: 'outgoing' }),
  });
  const incoming = useQuery({
    queryKey: ['requests', 'incoming', 'all'],
    queryFn: () => RequestsApi.list({ direction: 'incoming' }),
  });

  const recentDecisions = [...(outgoing.data ?? []), ...(incoming.data ?? [])]
    .filter((r) => r.decidedAt)
    .sort((a, b) => (a.decidedAt! < b.decidedAt! ? 1 : -1))
    .slice(0, 8);

  // Requests already surfaced above (needing a proposal or a decision) or
  // below (already decided) are excluded here so each request appears in
  // exactly one section — this list is just "still waiting on the other side".
  const outgoingWaiting = (outgoing.data ?? []).filter((r) => r.status === 'SUBMITTED');

  return (
    <div className="space-y-8">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-bold text-slate-800">Dashboard</h1>
        <Link to="/requests/new">
          <Button>Novi zahtev</Button>
        </Link>
      </div>

      <Section
        title="Čeka moju ponudu cene"
        description="Neko traži uslugu od tvog sektora."
        count={(needsProposal.data ?? []).length}
      >
        {(needsProposal.data ?? []).length === 0 ? (
          <EmptyState>Nema zahteva koji čekaju tvoju ponudu.</EmptyState>
        ) : (
          needsProposal.data!.map((r) => <RequestRow key={r.id} request={r} perspective="provider" />)
        )}
      </Section>

      <Section
        title="Čeka moje odobrenje"
        description="Predložena je cena za tvoj zahtev."
        count={(needsApproval.data ?? []).length}
      >
        {(needsApproval.data ?? []).length === 0 ? (
          <EmptyState>Nema predloga koji čekaju tvoju odluku.</EmptyState>
        ) : (
          needsApproval.data!.map((r) => <RequestRow key={r.id} request={r} perspective="requester" />)
        )}
      </Section>

      <Section
        title="Moji poslati zahtevi"
        description="Čekaju ponudu cene od drugog sektora."
        count={outgoingWaiting.length}
      >
        {outgoingWaiting.length === 0 ? (
          <EmptyState>Nema zahteva koji čekaju ponudu.</EmptyState>
        ) : (
          outgoingWaiting.map((r) => <RequestRow key={r.id} request={r} perspective="requester" />)
        )}
      </Section>

      <Section title="Nedavne odluke" count={recentDecisions.length}>
        {recentDecisions.length === 0 ? (
          <EmptyState>Još uvek nema odluka.</EmptyState>
        ) : (
          recentDecisions.map((r) => (
            <RequestRow
              key={r.id}
              request={r}
              perspective={outgoing.data?.some((o) => o.id === r.id) ? 'requester' : 'provider'}
            />
          ))
        )}
      </Section>
    </div>
  );
}

function Section({
  title,
  description,
  count,
  children,
}: {
  title: string;
  description?: string;
  count: number;
  children: ReactNode;
}) {
  const isEmpty = count === 0;
  return (
    <details
      open={!isEmpty}
      className="group rounded-xl border border-slate-200 bg-white shadow-sm"
    >
      <summary className="flex cursor-pointer select-none list-none items-center justify-between gap-4 px-5 py-4 [&::-webkit-details-marker]:hidden">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-sm font-semibold text-slate-800">{title}</h2>
            {count > 0 && (
              <span className="inline-flex min-w-[1.25rem] items-center justify-center rounded-full bg-brand-100 px-1.5 py-0.5 text-xs font-semibold text-brand-700">
                {count}
              </span>
            )}
          </div>
          {description && <p className="text-xs text-slate-400">{description}</p>}
        </div>
        <svg
          viewBox="0 0 20 20"
          fill="currentColor"
          className="h-4 w-4 shrink-0 text-slate-400 transition-transform group-open:rotate-180"
        >
          <path
            fillRule="evenodd"
            d="M5.23 7.21a.75.75 0 011.06.02L10 11.293l3.71-4.06a.75.75 0 111.08 1.04l-4.25 4.65a.75.75 0 01-1.08 0l-4.25-4.65a.75.75 0 01.02-1.06z"
            clipRule="evenodd"
          />
        </svg>
      </summary>
      <div className="border-t border-slate-100">{children}</div>
    </details>
  );
}

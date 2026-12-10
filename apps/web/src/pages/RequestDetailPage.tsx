import { useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { MONTH_NAMES } from '@ms-ta/shared';
import { RequestsApi } from '../api/endpoints';
import { useCurrentUser } from '../context/CurrentUserContext';
import { Card, CardHeader, CardBody, Button, StatusPill } from '../components/ui';
import { formatEUR, formatDate } from '../lib/format';

const eventLabels: Record<string, string> = {
  CREATED: 'Zahtev kreiran',
  PROPOSED: 'Predložena cena',
  APPROVED: 'Odobreno',
  REJECTED: 'Odbijeno',
  CANCELLED: 'Otkazano',
  COMMENT: 'Komentar',
};

export function RequestDetailPage() {
  const { id } = useParams<{ id: string }>();
  const { user } = useCurrentUser();
  const queryClient = useQueryClient();
  const [amount, setAmount] = useState('');

  const { data: request } = useQuery({
    queryKey: ['requests', id],
    queryFn: () => RequestsApi.get(id!),
    enabled: !!id,
  });
  const { data: events } = useQuery({
    queryKey: ['requests', id, 'events'],
    queryFn: () => RequestsApi.events(id!),
    enabled: !!id,
  });

  function invalidate() {
    queryClient.invalidateQueries({ queryKey: ['requests'] });
    queryClient.invalidateQueries({ queryKey: ['reports'] });
  }

  const proposeMutation = useMutation({
    mutationFn: () => RequestsApi.propose(id!, { amount: Number(amount) }),
    onSuccess: invalidate,
  });
  const approveMutation = useMutation({
    mutationFn: () => RequestsApi.approve(id!),
    onSuccess: invalidate,
  });
  const rejectMutation = useMutation({
    mutationFn: () => RequestsApi.reject(id!, {}),
    onSuccess: invalidate,
  });

  if (!request) return <div className="text-slate-400">Učitavanje...</div>;

  const isProvider = user?.assignments.some(
    (a) => a.companyId === request.providingCompanyId && a.sectorId === request.providingSectorId,
  );
  const isRequester = user?.assignments.some(
    (a) => a.companyId === request.requestingCompanyId && a.sectorId === request.requestingSectorId,
  );

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <Link to="/dashboard" className="text-sm text-brand-600 hover:underline">
        ← Nazad na dashboard
      </Link>

      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <h1 className="text-lg font-bold text-slate-800">Zahtev #{request.requestNumber}</h1>
            <StatusPill status={request.status} />
          </div>
        </CardHeader>
        <CardBody className="space-y-4">
          <div className="grid grid-cols-2 gap-4 text-sm">
            <div>
              <div className="text-xs uppercase text-slate-400">Traži uslugu (plaća)</div>
              <div className="font-medium text-slate-800">
                {request.requestingSector.name} · {request.requestingCompany.name}
              </div>
            </div>
            <div>
              <div className="text-xs uppercase text-slate-400">Pruža uslugu</div>
              <div className="font-medium text-slate-800">
                {request.providingSector.name} · {request.providingCompany.name}
              </div>
            </div>
            <div>
              <div className="text-xs uppercase text-slate-400">Period</div>
              <div className="font-medium text-slate-800">
                {MONTH_NAMES[request.month - 1]} {request.year}
              </div>
            </div>
            <div>
              <div className="text-xs uppercase text-slate-400">Predložena cena</div>
              <div className="font-medium text-slate-800">
                {request.proposedAmount ? formatEUR(request.proposedAmount) : '—'}
              </div>
            </div>
          </div>
          <div>
            <div className="text-xs uppercase text-slate-400">Detalji</div>
            <p className="mt-1 whitespace-pre-wrap text-sm text-slate-700">{request.description}</p>
          </div>
          {request.decisionNote && (
            <div>
              <div className="text-xs uppercase text-slate-400">Napomena uz odluku</div>
              <p className="mt-1 text-sm text-slate-700">{request.decisionNote}</p>
            </div>
          )}

          <div className="flex flex-wrap gap-2 border-t border-slate-100 pt-4">
            {isProvider && request.status === 'SUBMITTED' && (
              <form
                className="flex items-center gap-2"
                onSubmit={(e) => {
                  e.preventDefault();
                  proposeMutation.mutate();
                }}
              >
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  required
                  placeholder="Iznos u EUR"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  className="w-36 rounded-lg border border-slate-300 px-2 py-1.5 text-sm focus:border-brand-500 focus:outline-none"
                />
                <Button type="submit" disabled={proposeMutation.isPending}>
                  Predloži cenu
                </Button>
              </form>
            )}
            {isProvider && request.status === 'SUBMITTED' && (
              <Button variant="danger" onClick={() => rejectMutation.mutate()} disabled={rejectMutation.isPending}>
                Odbij zahtev
              </Button>
            )}
            {isRequester && request.status === 'SUBMITTED' && (
              <Button variant="ghost" onClick={() => rejectMutation.mutate()} disabled={rejectMutation.isPending}>
                Povuci zahtev
              </Button>
            )}
            {isRequester && request.status === 'PROPOSED' && (
              <>
                <Button variant="primary" onClick={() => approveMutation.mutate()} disabled={approveMutation.isPending}>
                  Odobri
                </Button>
                <Button variant="danger" onClick={() => rejectMutation.mutate()} disabled={rejectMutation.isPending}>
                  Odbij
                </Button>
              </>
            )}
          </div>
        </CardBody>
      </Card>

      <Card>
        <CardHeader>
          <h2 className="text-sm font-semibold text-slate-800">Istorija</h2>
        </CardHeader>
        <CardBody className="p-0">
          {(events ?? []).map((e) => (
            <div key={e.id} className="flex items-start justify-between border-b border-slate-100 px-5 py-3 last:border-0">
              <div>
                <div className="text-sm font-medium text-slate-800">{eventLabels[e.type] ?? e.type}</div>
                <div className="text-xs text-slate-400">{e.actorName}</div>
                {e.note && <div className="mt-1 text-sm text-slate-600">{e.note}</div>}
              </div>
              <div className="text-xs text-slate-400">{formatDate(e.createdAt)}</div>
            </div>
          ))}
        </CardBody>
      </Card>
    </div>
  );
}

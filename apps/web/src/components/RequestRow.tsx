import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { TransactionRequestDto, MONTH_NAMES } from '@ms-ta/shared';
import { RequestsApi } from '../api/endpoints';
import { Button, StatusPill } from './ui';
import { formatEUR } from '../lib/format';

interface Props {
  request: TransactionRequestDto;
  perspective: 'provider' | 'requester';
}

export function RequestRow({ request, perspective }: Props) {
  const queryClient = useQueryClient();
  const [amount, setAmount] = useState('');
  const [showProposeForm, setShowProposeForm] = useState(false);

  function invalidate() {
    queryClient.invalidateQueries({ queryKey: ['requests'] });
    queryClient.invalidateQueries({ queryKey: ['reports'] });
  }

  const proposeMutation = useMutation({
    mutationFn: () => RequestsApi.propose(request.id, { amount: Number(amount) }),
    onSuccess: () => {
      setShowProposeForm(false);
      invalidate();
    },
  });
  const approveMutation = useMutation({
    mutationFn: () => RequestsApi.approve(request.id),
    onSuccess: invalidate,
  });
  const rejectMutation = useMutation({
    mutationFn: () => RequestsApi.reject(request.id, {}),
    onSuccess: invalidate,
  });

  const canPropose = perspective === 'provider' && request.status === 'SUBMITTED';
  const canDecide = perspective === 'requester' && request.status === 'PROPOSED';
  const canDecline = perspective === 'provider' && request.status === 'SUBMITTED';
  const canCancel = perspective === 'requester' && request.status === 'SUBMITTED';

  return (
    <div className="flex flex-col gap-2 border-b border-slate-100 px-5 py-3 last:border-0">
      <div className="flex items-center justify-between gap-4">
        <Link to={`/requests/${request.id}`} className="min-w-0 flex-1">
          <div className="truncate text-sm font-medium text-slate-800">
            #{request.requestNumber} · {request.providingSector.name} ({request.providingCompany.code}) →{' '}
            {request.requestingSector.name} ({request.requestingCompany.code})
          </div>
          <div className="truncate text-xs text-slate-400">
            {MONTH_NAMES[request.month - 1]} {request.year} · {request.description}
          </div>
        </Link>
        <div className="flex items-center gap-3">
          {request.proposedAmount && (
            <span className="text-sm font-semibold text-slate-700">
              {formatEUR(request.proposedAmount)}
            </span>
          )}
          <StatusPill status={request.status} />
        </div>
      </div>

      {(canPropose || canDecide || canDecline || canCancel) && (
        <div className="flex flex-wrap items-center gap-2">
          {canPropose && !showProposeForm && (
            <Button variant="primary" onClick={() => setShowProposeForm(true)}>
              Predloži cenu
            </Button>
          )}
          {canPropose && showProposeForm && (
            <form
              className="flex items-center gap-2"
              onSubmit={(e) => {
                e.preventDefault();
                proposeMutation.mutate();
              }}
            >
              <input
                autoFocus
                type="number"
                min="0"
                step="0.01"
                required
                placeholder="Iznos u EUR"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                className="w-32 rounded-lg border border-slate-300 px-2 py-1.5 text-sm focus:border-brand-500 focus:outline-none"
              />
              <Button type="submit" disabled={proposeMutation.isPending}>
                Pošalji
              </Button>
              <Button type="button" variant="ghost" onClick={() => setShowProposeForm(false)}>
                Otkaži
              </Button>
            </form>
          )}
          {canDecide && (
            <>
              <Button variant="primary" onClick={() => approveMutation.mutate()} disabled={approveMutation.isPending}>
                Odobri
              </Button>
              <Button variant="danger" onClick={() => rejectMutation.mutate()} disabled={rejectMutation.isPending}>
                Odbij
              </Button>
            </>
          )}
          {canDecline && (
            <Button variant="danger" onClick={() => rejectMutation.mutate()} disabled={rejectMutation.isPending}>
              Odbij zahtev
            </Button>
          )}
          {canCancel && (
            <Button variant="ghost" onClick={() => rejectMutation.mutate()} disabled={rejectMutation.isPending}>
              Povuci zahtev
            </Button>
          )}
        </div>
      )}
    </div>
  );
}

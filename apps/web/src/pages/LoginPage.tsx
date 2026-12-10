import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import { AuthApi } from '../api/endpoints';
import { useCurrentUser } from '../context/CurrentUserContext';
import { Card, CardBody, CardHeader } from '../components/ui';

export function LoginPage() {
  const { signIn } = useCurrentUser();
  const navigate = useNavigate();
  const [search, setSearch] = useState('');
  const { data: users, isLoading } = useQuery({ queryKey: ['auth', 'users'], queryFn: AuthApi.listUsers });

  const filtered = (users ?? []).filter((u) =>
    `${u.name} ${u.email}`.toLowerCase().includes(search.toLowerCase()),
  );

  async function handleSelect(userId: string) {
    await signIn(userId);
    navigate('/');
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-50 px-4">
      <Card className="w-full max-w-lg">
        <CardHeader>
          <h1 className="text-lg font-bold text-brand-700">Milšped — Interne transakcije</h1>
          <p className="mt-1 text-sm text-slate-500">
            Prijava (privremeno rešenje — bez lozinke). Izaberite korisnika koga predstavljate.
          </p>
        </CardHeader>
        <CardBody>
          <input
            autoFocus
            placeholder="Pretraga po imenu ili emailu..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="mb-3 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-brand-500 focus:outline-none"
          />
          <div className="max-h-80 space-y-1 overflow-y-auto">
            {isLoading && <div className="py-6 text-center text-sm text-slate-400">Učitavanje...</div>}
            {filtered.map((u) => (
              <button
                key={u.id}
                onClick={() => handleSelect(u.id)}
                className="flex w-full items-center justify-between rounded-lg px-3 py-2 text-left text-sm hover:bg-brand-50"
              >
                <span>
                  <span className="font-medium text-slate-800">{u.name}</span>
                  <span className="ml-2 text-xs text-slate-400">{u.email}</span>
                </span>
                <span className="text-xs uppercase text-slate-400">{u.role}</span>
              </button>
            ))}
            {!isLoading && filtered.length === 0 && (
              <div className="py-6 text-center text-sm text-slate-400">Nema rezultata.</div>
            )}
          </div>
        </CardBody>
      </Card>
    </div>
  );
}

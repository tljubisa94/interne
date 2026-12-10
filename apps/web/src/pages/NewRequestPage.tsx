import { FormEvent, useMemo, useState } from 'react';
import { useQuery, useMutation } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import { MONTH_NAMES } from '@ms-ta/shared';
import { CompaniesApi, SectorsApi, RequestsApi } from '../api/endpoints';
import { useCurrentUser } from '../context/CurrentUserContext';
import { Card, CardHeader, CardBody, Button } from '../components/ui';

export function NewRequestPage() {
  const navigate = useNavigate();
  const { user } = useCurrentUser();
  const { data: companies } = useQuery({ queryKey: ['companies'], queryFn: CompaniesApi.list });
  const { data: sectors } = useQuery({ queryKey: ['sectors'], queryFn: SectorsApi.list });

  const myFirstAssignment = user?.assignments[0];
  const now = new Date();

  const [requestingCompanyId, setRequestingCompanyId] = useState(myFirstAssignment?.companyId ?? '');
  const [requestingSectorId, setRequestingSectorId] = useState(myFirstAssignment?.sectorId ?? '');
  const [providingCompanyId, setProvidingCompanyId] = useState('');
  const [providingSectorId, setProvidingSectorId] = useState('');
  const [year, setYear] = useState(now.getFullYear());
  const [month, setMonth] = useState(now.getMonth() + 1);
  const [description, setDescription] = useState('');
  const [error, setError] = useState<string | null>(null);

  const years = useMemo(() => {
    const y = now.getFullYear();
    return [y - 1, y, y + 1];
  }, [now]);

  const createMutation = useMutation({
    mutationFn: () =>
      RequestsApi.create({
        requestingCompanyId,
        requestingSectorId,
        providingCompanyId,
        providingSectorId,
        year,
        month,
        description,
      }),
    onSuccess: (request) => navigate(`/requests/${request.id}`),
    onError: (e: any) => setError(e.message ?? 'Došlo je do greške'),
  });

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    createMutation.mutate();
  }

  return (
    <div className="mx-auto max-w-2xl">
      <h1 className="mb-4 text-xl font-bold text-slate-800">Novi zahtev za uslugu</h1>
      <Card>
        <CardHeader>
          <p className="text-sm text-slate-500">
            Pošalji zahtev drugom sektoru da izvrši uslugu za tebe. Ne unosiš cenu — sektor koji
            prima zahtev će ti predložiti iznos, a ti ga potom odobravaš ili odbijaš.
          </p>
        </CardHeader>
        <CardBody>
          <form onSubmit={handleSubmit} className="space-y-5">
            <fieldset className="space-y-2">
              <legend className="text-sm font-semibold text-slate-700">Moj sektor (plaća uslugu)</legend>
              <div className="grid grid-cols-2 gap-3">
                <Select
                  label="Kompanija"
                  value={requestingCompanyId}
                  onChange={setRequestingCompanyId}
                  options={(companies ?? []).map((c) => ({ value: c.id, label: `${c.name} (${c.code})` }))}
                />
                <Select
                  label="Sektor"
                  value={requestingSectorId}
                  onChange={setRequestingSectorId}
                  options={(sectors ?? []).map((s) => ({ value: s.id, label: `${s.code} ${s.name}` }))}
                />
              </div>
            </fieldset>

            <fieldset className="space-y-2">
              <legend className="text-sm font-semibold text-slate-700">Sektor od koga tražim uslugu</legend>
              <div className="grid grid-cols-2 gap-3">
                <Select
                  label="Kompanija"
                  value={providingCompanyId}
                  onChange={setProvidingCompanyId}
                  options={(companies ?? []).map((c) => ({ value: c.id, label: `${c.name} (${c.code})` }))}
                />
                <Select
                  label="Sektor"
                  value={providingSectorId}
                  onChange={setProvidingSectorId}
                  options={(sectors ?? []).map((s) => ({ value: s.id, label: `${s.code} ${s.name}` }))}
                />
              </div>
            </fieldset>

            <div className="grid grid-cols-2 gap-3">
              <Select
                label="Mesec"
                value={String(month)}
                onChange={(v) => setMonth(Number(v))}
                options={MONTH_NAMES.map((m, i) => ({ value: String(i + 1), label: m }))}
              />
              <Select
                label="Godina"
                value={String(year)}
                onChange={(v) => setYear(Number(v))}
                options={years.map((y) => ({ value: String(y), label: String(y) }))}
              />
            </div>

            <div>
              <label className="mb-1 block text-sm font-medium text-slate-700">
                Detalji zahteva (brojevi pošiljki, opis usluge...)
              </label>
              <textarea
                required
                minLength={3}
                rows={4}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-brand-500 focus:outline-none"
                placeholder="Npr. carinjenje za pošiljke br. 12345, 12346..."
              />
            </div>

            {error && <p className="text-sm text-rose-600">{error}</p>}

            <Button type="submit" disabled={createMutation.isPending}>
              Pošalji zahtev
            </Button>
          </form>
        </CardBody>
      </Card>
    </div>
  );
}

function Select({
  label,
  value,
  onChange,
  options,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  options: { value: string; label: string }[];
}) {
  return (
    <label className="block text-sm">
      <span className="mb-1 block font-medium text-slate-700">{label}</span>
      <select
        required
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-brand-500 focus:outline-none"
      >
        <option value="" disabled>
          Izaberi...
        </option>
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
    </label>
  );
}

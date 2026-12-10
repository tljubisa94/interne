import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { CompaniesApi, ReportsApi } from '../api/endpoints';
import { useCurrentUser } from '../context/CurrentUserContext';
import { Card, CardBody, Button } from '../components/ui';

export function HomePage() {
  const { user } = useCurrentUser();
  const { data: companies } = useQuery({ queryKey: ['companies'], queryFn: CompaniesApi.list });
  const { data: summary } = useQuery({
    queryKey: ['reports', 'dashboard-summary'],
    queryFn: ReportsApi.dashboardSummary,
  });

  return (
    <div className="space-y-10">
      <section className="rounded-2xl bg-gradient-to-br from-brand-600 to-brand-800 px-8 py-12 text-white">
        <h1 className="text-3xl font-bold">Interne transakcije Milšped grupe</h1>
        <p className="mt-3 max-w-2xl text-brand-100">
          Dobrodošli, {user?.name}. Ovde sektori naručuju usluge jedni od drugih, predlažu cenu i
          odobravaju troškove — bez ručnog unosa u Excel. Svaka odobrena transakcija automatski
          ulazi u mesečni izveštaj.
        </p>
        <div className="mt-6 flex gap-3">
          <Link to="/requests/new">
            <Button variant="secondary" className="bg-white text-black hover:bg-brand-50">
              Novi zahtev
            </Button>
          </Link>
          <Link to="/dashboard">
            <Button variant="ghost" className="text-white hover:bg-white/10">
              Idi na dashboard
            </Button>
          </Link>
        </div>
      </section>

      {summary && (
        <section className="grid grid-cols-2 gap-4 md:grid-cols-4">
          <StatCard label="Čeka moju ponudu" value={summary.needsMyProposal} />
          <StatCard label="Čeka moje odobrenje" value={summary.needsMyApproval} />
          <StatCard label="Poslato, na čekanju" value={summary.outgoingPending} />
          <StatCard
            label="Odobreno ovog meseca"
            value={`${summary.approvedThisMonthAmount} €`}
            sub={`${summary.approvedThisMonth} transakcija`}
          />
        </section>
      )}

      <section>
        <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-slate-500">
          Kompanije u grupi
        </h2>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-6">
          {(companies ?? []).map((c) => (
            <Card key={c.id}>
              <CardBody className="text-center">
                <div className="text-xs font-semibold text-brand-600">{c.code}</div>
                <div className="mt-1 text-sm text-slate-700">{c.name}</div>
              </CardBody>
            </Card>
          ))}
        </div>
      </section>
    </div>
  );
}

function StatCard({ label, value, sub }: { label: string; value: string | number; sub?: string }) {
  return (
    <Card>
      <CardBody>
        <div className="text-xs font-medium uppercase tracking-wide text-slate-400">{label}</div>
        <div className="mt-1 text-2xl font-bold text-slate-800">{value}</div>
        {sub && <div className="text-xs text-slate-400">{sub}</div>}
      </CardBody>
    </Card>
  );
}

import { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { CompaniesApi, SectorsApi, ReportsApi } from '../api/endpoints';
import { Card, CardBody, Table, EmptyState } from '../components/ui';
import { formatEUR, formatAmountCell } from '../lib/format';

const MONTH_SHORT = ['Jan', 'Feb', 'Mar', 'Apr', 'Maj', 'Jun', 'Jul', 'Avg', 'Sep', 'Okt', 'Nov', 'Dec'];

export function MonthlyReportPage() {
  const now = new Date();
  const [year, setYear] = useState(now.getFullYear());
  const [companyId, setCompanyId] = useState('');
  const [sectorId, setSectorId] = useState('');

  const { data: companies } = useQuery({ queryKey: ['companies'], queryFn: CompaniesApi.list });
  const { data: sectors } = useQuery({ queryKey: ['sectors'], queryFn: SectorsApi.list });
  const { data: report, isLoading } = useQuery({
    queryKey: ['reports', 'monthly', year, companyId, sectorId],
    queryFn: () => ReportsApi.monthly({ year, companyId: companyId || undefined, sectorId: sectorId || undefined }),
  });

  const years = useMemo(() => {
    const y = now.getFullYear();
    return [y - 1, y, y + 1];
  }, [now]);

  const currentMonthIndex = year === now.getFullYear() ? now.getMonth() : -1;
  const activeMonths = report ? report.monthTotals.filter((t) => Number(t) !== 0).length : 0;

  return (
    <div className="space-y-6">
      <h1 className="text-xl font-bold text-slate-800">Mesečni izveštaj po sektorima</h1>

      <Card>
        <CardBody className="flex flex-wrap gap-4">
          <FilterSelect
            label="Godina"
            value={String(year)}
            onChange={(v) => setYear(Number(v))}
            options={years.map((y) => ({ value: String(y), label: String(y) }))}
          />
          <FilterSelect
            label="Kompanija"
            value={companyId}
            onChange={setCompanyId}
            allLabel="Sve kompanije"
            options={(companies ?? []).map((c) => ({ value: c.id, label: `${c.name} (${c.code})` }))}
          />
          <FilterSelect
            label="Sektor"
            value={sectorId}
            onChange={setSectorId}
            allLabel="Svi sektori"
            options={(sectors ?? []).map((s) => ({ value: s.id, label: `${s.code} ${s.name}` }))}
          />
        </CardBody>
      </Card>

      {!isLoading && report && report.rows.length > 0 && (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <StatCard label={`Ukupno za ${year}.`} value={formatEUR(report.grandTotal)} />
          <StatCard label="Sektorskih parova" value={String(report.rows.length)} />
          <StatCard label="Meseci sa prometom" value={`${activeMonths} / 12`} />
        </div>
      )}

      <Card>
        <CardBody className="p-0">
          {isLoading && <EmptyState>Učitavanje...</EmptyState>}
          {!isLoading && (!report || report.rows.length === 0) && (
            <EmptyState>Nema odobrenih transakcija za izabrane filtere.</EmptyState>
          )}
          {!isLoading && report && report.rows.length > 0 && (
            <>
              <div className="flex flex-wrap items-center gap-4 border-b border-slate-100 px-5 py-3 text-xs text-slate-500">
                <Legend swatchClass="bg-emerald-100 text-emerald-700" label="Pruža uslugu (prihod)" />
                <Legend swatchClass="bg-slate-200 text-slate-700" label="Traži i plaća (rashod)" />
                <span className="ml-auto text-slate-400">Iznosi u EUR</span>
              </div>
              <Table>
                <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
                  <tr>
                    <th className="sticky left-0 z-10 bg-slate-50 px-4 py-3 text-left">Sektorski par</th>
                    {MONTH_SHORT.map((m, idx) => (
                      <th
                        key={m}
                        className={`px-2 py-3 text-right ${
                          idx === currentMonthIndex ? 'bg-brand-50 text-brand-700' : ''
                        }`}
                      >
                        {m}
                      </th>
                    ))}
                    <th className="px-4 py-3 text-right">Ukupno</th>
                  </tr>
                </thead>
                <tbody>
                  {report.rows.map((row, i) => {
                    const rowBg = i % 2 === 1 ? 'bg-slate-50/60' : 'bg-white';
                    return (
                      <tr key={i} className={`group border-t border-slate-100 ${rowBg} hover:bg-brand-50/50`}>
                        <td className={`sticky left-0 z-10 bg-inherit px-4 py-2.5 group-hover:bg-brand-50/50`}>
                          <div className="flex items-center gap-1.5 whitespace-nowrap">
                            <SectorBadge tone="provider" code={row.providingSector.code} name={row.providingSector.name} />
                            <span className="text-slate-300">→</span>
                            <SectorBadge tone="payer" code={row.requestingSector.code} name={row.requestingSector.name} />
                          </div>
                        </td>
                        {row.amounts.map((a, idx) => (
                          <td
                            key={idx}
                            className={`px-2 py-2.5 text-right tabular-nums text-slate-600 ${
                              idx === currentMonthIndex ? 'bg-brand-50/50' : ''
                            } ${Number(a) === 0 ? 'text-slate-300' : ''}`}
                          >
                            {formatAmountCell(a)}
                          </td>
                        ))}
                        <td className="px-4 py-2.5 text-right font-semibold tabular-nums text-slate-800">
                          {formatEUR(row.total)}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
                <tfoot className="border-t-2 border-slate-200 bg-slate-100 font-semibold text-slate-800">
                  <tr>
                    <td className="sticky left-0 z-10 bg-slate-100 px-4 py-3">Ukupno</td>
                    {report.monthTotals.map((t, idx) => (
                      <td
                        key={idx}
                        className={`px-2 py-3 text-right tabular-nums ${
                          idx === currentMonthIndex ? 'bg-brand-100' : ''
                        }`}
                      >
                        {formatAmountCell(t)}
                      </td>
                    ))}
                    <td className="px-4 py-3 text-right">{formatEUR(report.grandTotal)}</td>
                  </tr>
                </tfoot>
              </Table>
            </>
          )}
        </CardBody>
      </Card>
    </div>
  );
}

function StatCard({ label, value }: { label: string; value: string }) {
  return (
    <Card>
      <CardBody>
        <div className="text-xs font-medium uppercase tracking-wide text-slate-400">{label}</div>
        <div className="mt-1 text-2xl font-bold text-slate-800">{value}</div>
      </CardBody>
    </Card>
  );
}

function Legend({ swatchClass, label }: { swatchClass: string; label: string }) {
  return (
    <span className="flex items-center gap-1.5">
      <span className={`inline-block h-2.5 w-2.5 rounded-sm ${swatchClass}`} />
      {label}
    </span>
  );
}

function SectorBadge({ tone, code, name }: { tone: 'provider' | 'payer'; code: number; name: string }) {
  const styles = tone === 'provider' ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-200 text-slate-700';
  return (
    <span className={`inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-medium ${styles}`}>
      <span className="font-mono text-[10px] opacity-70">{code}</span>
      {name}
    </span>
  );
}

function FilterSelect({
  label,
  value,
  onChange,
  options,
  allLabel,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  options: { value: string; label: string }[];
  allLabel?: string;
}) {
  return (
    <label className="text-sm">
      <span className="mb-1 block font-medium text-slate-700">{label}</span>
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-brand-500 focus:outline-none"
      >
        {allLabel && <option value="">{allLabel}</option>}
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
    </label>
  );
}

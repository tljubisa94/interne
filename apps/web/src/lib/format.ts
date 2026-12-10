export function formatEUR(amount: string | number): string {
  const n = typeof amount === 'string' ? Number(amount) : amount;
  return new Intl.NumberFormat('sr-RS', { minimumFractionDigits: 0, maximumFractionDigits: 2 }).format(n) + ' €';
}

export function formatAmountCell(amount: string | number): string {
  const n = typeof amount === 'string' ? Number(amount) : amount;
  if (n === 0) return '–';
  return new Intl.NumberFormat('sr-RS', { maximumFractionDigits: 2 }).format(n);
}

export function formatDate(iso: string): string {
  return new Intl.DateTimeFormat('sr-RS', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' }).format(
    new Date(iso),
  );
}

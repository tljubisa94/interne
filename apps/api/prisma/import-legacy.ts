/**
 * One-off import of the legacy "Interne transakcije" workbook's JAN..DEC
 * sheets into the Transaction ledger, as historical (isLegacyImport=true)
 * rows. Re-running this script is idempotent: it wipes all legacy rows and
 * reloads them from the workbook.
 *
 * Usage: ts-node prisma/import-legacy.ts [--file <path>] [--year <n>]
 */
import * as path from 'path';
import * as XLSX from 'xlsx';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

const MONTH_SHEETS: { sheet: string; month: number }[] = [
  { sheet: 'JAN', month: 1 },
  { sheet: 'FEB', month: 2 },
  { sheet: 'MAR', month: 3 },
  { sheet: 'APR', month: 4 },
  { sheet: 'MAJ', month: 5 },
  { sheet: 'JUN', month: 6 },
  { sheet: 'JUL', month: 7 },
  { sheet: 'AVG', month: 8 },
  { sheet: 'SEP', month: 9 },
  { sheet: 'OKT', month: 10 },
  { sheet: 'NOV', month: 11 },
  { sheet: 'DEC', month: 12 },
];

const COMPANY_COLUMNS: { code: string; amountCol: number; approvedCol: number }[] = [
  { code: 'SRB', amountCol: 5, approvedCol: 6 },
  { code: 'SLO', amountCol: 7, approvedCol: 8 },
  { code: 'HRV', amountCol: 9, approvedCol: 10 },
  { code: 'BIH', amountCol: 11, approvedCol: 12 },
  { code: 'CG', amountCol: 13, approvedCol: 14 },
  { code: 'ALB', amountCol: 15, approvedCol: 16 },
];

const PROVIDING_SECTOR_CODE_COL = 1;
const REQUESTING_SECTOR_CODE_COL = 3;
const DATA_START_ROW = 3; // 0-indexed; rows 0-2 are headers/totals

function parseArgs() {
  const args = process.argv.slice(2);
  let file = path.join(__dirname, '..', '..', '..', 'data', 'Interne transakcije - Milsped grupa 2026.xlsx');
  let year = 2026;
  for (let i = 0; i < args.length; i++) {
    if (args[i] === '--file') file = args[++i];
    if (args[i] === '--year') year = Number(args[++i]);
  }
  return { file, year };
}

async function main() {
  const { file, year } = parseArgs();
  console.log(`Reading workbook: ${file}`);
  const workbook = XLSX.readFile(file);

  const companies = await prisma.company.findMany();
  const companyIdByCode = new Map(companies.map((c) => [c.code, c.id]));
  const sectors = await prisma.sector.findMany();
  const sectorIdByCode = new Map(sectors.map((s) => [s.code, s.id]));

  const rowsToInsert: {
    providingCompanyId: string;
    providingSectorId: string;
    requestingCompanyId: string;
    requestingSectorId: string;
    year: number;
    month: number;
    amount: number;
    isLegacyImport: true;
  }[] = [];

  let skippedUnknownSector = 0;

  for (const { sheet, month } of MONTH_SHEETS) {
    const ws = workbook.Sheets[sheet];
    if (!ws) {
      console.warn(`Sheet ${sheet} not found, skipping`);
      continue;
    }
    const data: any[][] = XLSX.utils.sheet_to_json(ws, { header: 1, defval: '' });

    for (let i = DATA_START_ROW; i < data.length; i++) {
      const row = data[i];
      const providingCode = Number(row[PROVIDING_SECTOR_CODE_COL]);
      const requestingCode = Number(row[REQUESTING_SECTOR_CODE_COL]);
      if (!Number.isInteger(providingCode) || !Number.isInteger(requestingCode)) continue;

      const providingSectorId = sectorIdByCode.get(providingCode);
      const requestingSectorId = sectorIdByCode.get(requestingCode);
      if (!providingSectorId || !requestingSectorId) {
        skippedUnknownSector++;
        continue;
      }

      for (const { code, amountCol, approvedCol } of COMPANY_COLUMNS) {
        const approved = String(row[approvedCol]).trim().toUpperCase();
        if (approved !== 'DA') continue;
        const companyId = companyIdByCode.get(code);
        if (!companyId) continue;
        const amount = Number(row[amountCol]) || 0;

        rowsToInsert.push({
          providingCompanyId: companyId,
          providingSectorId,
          requestingCompanyId: companyId,
          requestingSectorId,
          year,
          month,
          amount,
          isLegacyImport: true,
        });
      }
    }
  }

  console.log(`Parsed ${rowsToInsert.length} approved historical rows for ${year} (skipped ${skippedUnknownSector} rows with unrecognized sector codes).`);

  await prisma.transaction.deleteMany({ where: { isLegacyImport: true, year } });
  if (rowsToInsert.length > 0) {
    await prisma.transaction.createMany({ data: rowsToInsert });
  }

  console.log(`Imported ${rowsToInsert.length} legacy transactions for ${year}.`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

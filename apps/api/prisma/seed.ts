import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

const COMPANIES: { code: string; name: string }[] = [
  { code: 'SRB', name: 'Srbija' },
  { code: 'SLO', name: 'Slovenija' },
  { code: 'HRV', name: 'Hrvatska' },
  { code: 'BIH', name: 'Bosna i Hercegovina' },
  { code: 'CG', name: 'Crna Gora' },
  { code: 'ALB', name: 'Albanija' },
];

const SECTORS: { code: number; name: string }[] = [
  { code: 112, name: 'CARINSKI' },
  { code: 113, name: 'MDT FTL' },
  { code: 114, name: 'MDT FLOTA' },
  { code: 115, name: 'GLS' },
  { code: 116, name: 'DOMAĆI TRANSPORT' },
  { code: 117, name: 'HLADNI LANAC' },
  { code: 122, name: 'SKLADIŠTA' },
  { code: 123, name: 'DISTRIBUCIJA' },
  { code: 124, name: 'LM SKLADIŠTENJE' },
  { code: 125, name: 'LM DISTRIBUCIJA' },
  { code: 126, name: 'KURIRSKA SLUŽBA' },
  { code: 132, name: 'AVIO TRANSPORT' },
  { code: 133, name: 'BRODSKI TRANSPORT' },
  { code: 134, name: 'ŽELEZNIČKI TRANSPORT' },
];

// Derived from the "ODOGOVORNE OSOBE" sheet: the Srbija columns map 1:1 per
// sector; the "Eksterna tržišta" column crams multiple countries into free
// text (e.g. "Helena Gromer (HRV), Jasmin Hamzić (BiH), Žiga Karačić") - names
// tagged with a country apply only to that company, untagged names are the
// fallback for whichever external companies aren't otherwise covered for
// that sector. This list is the resolved, best-effort result of that parse.
interface Assignment {
  sectorCode: number;
  companyCode: string;
  name: string;
  isBackup: boolean;
}

const ASSIGNMENTS: Assignment[] = [
  // 112 CARINSKI
  ...externalAndSrb(112, 'Igor Kovačević', 'Danijela Krstić', ['SLO', 'HRV', 'BIH', 'CG', 'ALB']),
  // 113 MDT FTL
  { sectorCode: 113, companyCode: 'SRB', name: 'Nataša Mešin', isBackup: false },
  { sectorCode: 113, companyCode: 'SRB', name: 'Neda Koroman', isBackup: true },
  { sectorCode: 113, companyCode: 'HRV', name: 'Helena Gromer', isBackup: false },
  { sectorCode: 113, companyCode: 'BIH', name: 'Jasmin Hamzić', isBackup: false },
  { sectorCode: 113, companyCode: 'SLO', name: 'Žiga Karačić', isBackup: false },
  { sectorCode: 113, companyCode: 'CG', name: 'Žiga Karačić', isBackup: false },
  { sectorCode: 113, companyCode: 'ALB', name: 'Žiga Karačić', isBackup: false },
  ...forCompanies(113, ['HRV', 'BIH', 'SLO', 'CG', 'ALB'], 'Miloš Kostić', true),
  // 114 MDT FLOTA
  { sectorCode: 114, companyCode: 'SRB', name: 'Vojkan Arsić', isBackup: false },
  { sectorCode: 114, companyCode: 'SRB', name: 'Tonislav Alavanja', isBackup: true },
  ...forCompanies(114, ['SLO', 'HRV', 'BIH', 'CG', 'ALB'], 'Miloš Kostić', false),
  ...forCompanies(114, ['SLO', 'HRV', 'BIH', 'CG', 'ALB'], 'Žiga Karačić', true),
  // 115 GLS
  ...externalAndSrb(115, 'Marko Milenković', 'Danica Obućina', ['SLO', 'HRV', 'BIH', 'CG', 'ALB']),
  // 116 DOMAĆI TRANSPORT (Serbia only)
  { sectorCode: 116, companyCode: 'SRB', name: 'Nenad Marinović', isBackup: false },
  { sectorCode: 116, companyCode: 'SRB', name: 'Marko Dilparić', isBackup: true },
  // 122 SKLADIŠTA
  { sectorCode: 122, companyCode: 'SRB', name: 'Jana Magovčević', isBackup: false },
  { sectorCode: 122, companyCode: 'SRB', name: 'Predrag Milenkov', isBackup: true },
  ...forCompanies(122, ['SLO', 'HRV', 'BIH', 'CG', 'ALB'], 'Predrag Milenkov', false),
  // 123 DISTRIBUCIJA
  { sectorCode: 123, companyCode: 'SRB', name: 'Marija Živković', isBackup: false },
  { sectorCode: 123, companyCode: 'SRB', name: 'Stevan Mladenović', isBackup: true },
  ...forCompanies(123, ['SLO', 'HRV', 'BIH', 'CG', 'ALB'], 'Filip Obradović', false),
  // 124 LM SKLADIŠTENJE (Serbia only)
  { sectorCode: 124, companyCode: 'SRB', name: 'Sunčica Vučinić', isBackup: false },
  { sectorCode: 124, companyCode: 'SRB', name: 'Boško Simić', isBackup: true },
  // 125 LM DISTRIBUCIJA (Serbia only)
  { sectorCode: 125, companyCode: 'SRB', name: 'Sunčica Vučinić', isBackup: false },
  { sectorCode: 125, companyCode: 'SRB', name: 'Boško Simić', isBackup: true },
  // 132 AVIO TRANSPORT
  { sectorCode: 132, companyCode: 'SRB', name: 'Nevena Novaković', isBackup: false },
  { sectorCode: 132, companyCode: 'SRB', name: 'Marija Kanazir', isBackup: true },
  { sectorCode: 132, companyCode: 'SLO', name: 'Gregor Grašić', isBackup: false },
  { sectorCode: 132, companyCode: 'HRV', name: 'Draženka Krizmanić', isBackup: false },
  // 133 BRODSKI TRANSPORT
  { sectorCode: 133, companyCode: 'SRB', name: 'Nevena Novaković', isBackup: false },
  { sectorCode: 133, companyCode: 'SRB', name: 'Marija Kanazir', isBackup: true },
  { sectorCode: 133, companyCode: 'SLO', name: 'Sara Loboda', isBackup: false },
  { sectorCode: 133, companyCode: 'HRV', name: 'Silvija Fuliga', isBackup: false },
  // 134 ŽELEZNIČKI TRANSPORT (Serbia only)
  { sectorCode: 134, companyCode: 'SRB', name: 'Nevena Novaković', isBackup: false },
  { sectorCode: 134, companyCode: 'SRB', name: 'Marija Kanazir', isBackup: true },
  // 117 HLADNI LANAC and 126 KURIRSKA SLUŽBA have no responsible person in
  // the source sheet - left unassigned, correctable later.
];

function forCompanies(sectorCode: number, companies: string[], name: string, isBackup: boolean): Assignment[] {
  return companies.map((companyCode) => ({ sectorCode, companyCode, name, isBackup }));
}

function externalAndSrb(
  sectorCode: number,
  primary: string,
  backup: string,
  externalCompanies: string[],
): Assignment[] {
  return [
    { sectorCode, companyCode: 'SRB', name: primary, isBackup: false },
    { sectorCode, companyCode: 'SRB', name: backup, isBackup: true },
    ...forCompanies(sectorCode, externalCompanies, primary, false),
    ...forCompanies(sectorCode, externalCompanies, backup, true),
  ];
}

function transliterate(input: string): string {
  const map: Record<string, string> = {
    č: 'c', ć: 'c', š: 's', ž: 'z', đ: 'dj',
    Č: 'c', Ć: 'c', Š: 's', Ž: 'z', Đ: 'dj',
  };
  return input.replace(/[čćšžđČĆŠŽĐ]/g, (ch) => map[ch] ?? ch);
}

function emailFor(name: string): string {
  const slug = transliterate(name)
    .toLowerCase()
    .trim()
    .replace(/[^a-z\s]/g, '')
    .split(/\s+/)
    .join('.');
  return `${slug}@milsped.rs`;
}

async function main() {
  console.log('Seeding companies...');
  const companyByCode = new Map<string, { id: string }>();
  for (const c of COMPANIES) {
    const company = await prisma.company.upsert({
      where: { code: c.code },
      update: { name: c.name },
      create: c,
    });
    companyByCode.set(c.code, company);
  }

  console.log('Seeding sectors...');
  const sectorByCode = new Map<number, { id: string }>();
  for (const s of SECTORS) {
    const sector = await prisma.sector.upsert({
      where: { code: s.code },
      update: { name: s.name },
      create: s,
    });
    sectorByCode.set(s.code, sector);
  }

  console.log('Seeding admin user...');
  await prisma.user.upsert({
    where: { email: 'admin@milsped.rs' },
    update: {},
    create: { name: 'System Administrator', email: 'admin@milsped.rs', role: 'ADMIN' },
  });

  console.log('Seeding responsible persons and sector assignments...');
  const uniqueNames = Array.from(new Set(ASSIGNMENTS.map((a) => a.name)));
  const userByName = new Map<string, { id: string }>();
  for (const name of uniqueNames) {
    const email = emailFor(name);
    const user = await prisma.user.upsert({
      where: { email },
      update: { name },
      create: { name, email, role: 'SECTOR_USER' },
    });
    userByName.set(name, user);
  }

  for (const a of ASSIGNMENTS) {
    const company = companyByCode.get(a.companyCode);
    const sector = sectorByCode.get(a.sectorCode);
    const user = userByName.get(a.name);
    if (!company || !sector || !user) continue;
    await prisma.sectorAssignment.upsert({
      where: {
        companyId_sectorId_userId: {
          companyId: company.id,
          sectorId: sector.id,
          userId: user.id,
        },
      },
      update: { isBackup: a.isBackup },
      create: {
        companyId: company.id,
        sectorId: sector.id,
        userId: user.id,
        isBackup: a.isBackup,
      },
    });
  }

  console.log(
    `Seeded ${COMPANIES.length} companies, ${SECTORS.length} sectors, ${uniqueNames.length + 1} users, ${ASSIGNMENTS.length} assignments.`,
  );
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
